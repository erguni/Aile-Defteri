import React, { useRef, useState, useEffect } from 'react';
import {
  Check,
  Camera,
  Plus,
  RotateCcw,
  Settings,
  Trash2,
  Mic,
  Square,
  RefreshCw,
} from 'lucide-react';
import {
  CategoryMeta,
  Expense,
  ExpenseCategory,
  ExpenseItem,
  FamilyMember,
  PaymentMethod,
  PaymentMethodMeta,
  QuickPreset,
  formatCurrency,
} from '../types';
import { processVoiceExpenseCommand } from '../utils/voiceParser';

interface ManualExpensePanelProps {
  members: FamilyMember[];
  categories: CategoryMeta[];
  paymentMethods: PaymentMethodMeta[];
  quickPresets: QuickPreset[];
  quickAmounts: number[];
  currencySymbol: string;
  onSaveExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
  onSwitchToScanner: () => void;
  onOpenSettings: () => void;
}

const SAMPLE_VOICE_COMMANDS = [
  'Bugün markete 200 lira harcadım',
  'Bugün marketten kredi kartıyla 640 lira peynir, süt ve yumurta aldık',
  'Babam nakit 185 lira fırından ekmek ve simit aldı',
  'Doğalgaz faturası 920 lira otomatik ödemeyle ödendi',
];

export const ManualExpensePanel: React.FC<ManualExpensePanelProps> = ({
  members,
  categories,
  paymentMethods,
  quickPresets,
  quickAmounts,
  currencySymbol,
  onSaveExpense,
  onSwitchToScanner,
  onOpenSettings,
}) => {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>(
    categories[0]?.id || 'market'
  );
  const [memberId, setMemberId] = useState<string>(members[0]?.id || 'anne');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    paymentMethods[0]?.id || 'kart'
  );
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<ExpenseItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Voice recording & speech recognition state
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);
  const [autoSaveOnVoice, setAutoSaveOnVoice] = useState(true);
  const [spokenSentence, setSpokenSentence] = useState('');
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const liveTranscriptRef = useRef<string>('');
  const silenceTimerRef = useRef<number | null>(null);
  const hasSubmittedSessionRef = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      if (silenceTimerRef.current) {
        window.clearTimeout(silenceTimerRef.current);
      }
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        mediaRecorderRef.current.stop();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const parseVoicePayload = async (options: {
    audioBase64?: string;
    mimeType?: string;
    transcriptText?: string;
  }) => {
    setIsProcessingVoice(true);
    setError(null);
    setVoiceFeedback(null);

    try {
      const data = await processVoiceExpenseCommand({
        ...options,
        categories,
        members,
        paymentMethods,
      });

      if (data.spokenText) {
        setSpokenSentence(data.spokenText);
      }

      const resolvedCategory =
        data.category && categories.some((c) => c.id === data.category)
          ? data.category
          : categories[0]?.id || 'market';
      const resolvedMember =
        data.memberId && members.some((m) => m.id === data.memberId)
          ? data.memberId
          : members[0]?.id || 'anne';
      const resolvedPayment =
        data.paymentMethod &&
        paymentMethods.some((p) => p.id === data.paymentMethod)
          ? data.paymentMethod
          : paymentMethods[0]?.id || 'kart';
      const resolvedDate =
        data.date || new Date().toISOString().split('T')[0];

      if (
        autoSaveOnVoice &&
        typeof data.totalAmount === 'number' &&
        !Number.isNaN(data.totalAmount) &&
        data.totalAmount > 0
      ) {
        onSaveExpense({
          title: data.merchantOrTitle || 'Sesli Harcama Kaydı',
          amount: data.totalAmount,
          category: resolvedCategory,
          memberId: resolvedMember,
          paymentMethod: resolvedPayment,
          date: resolvedDate,
          entryMethod: 'voice',
          note:
            data.summaryNote ||
            `Sesli komut: "${data.spokenText || options.transcriptText || ''}"`,
          items:
            Array.isArray(data.items) && data.items.length > 0
              ? data.items
              : undefined,
        });
        return;
      }

      if (data.merchantOrTitle) {
        setTitle(data.merchantOrTitle);
      }
      if (
        typeof data.totalAmount === 'number' &&
        !Number.isNaN(data.totalAmount) &&
        data.totalAmount > 0
      ) {
        setAmount(String(data.totalAmount));
      }
      setDate(resolvedDate);
      setCategory(resolvedCategory);
      setMemberId(resolvedMember);
      setPaymentMethod(resolvedPayment);
      if (data.summaryNote) {
        setNote(data.summaryNote);
      }
      if (Array.isArray(data.items) && data.items.length > 0) {
        setItems(data.items);
      }

      setVoiceFeedback(
        `Sesli harcama algılandı: "${data.merchantOrTitle || 'Harcama'}" — ${formatCurrency(Number(data.totalAmount) || 0, currencySymbol)}. Bilgileri kontrol edip kaydedebilirsiniz.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Sesli harcama anlaşılırken hata oluştu.'
      );
    } finally {
      setIsProcessingVoice(false);
    }
  };

  const stopVoiceRecording = () => {
    if (silenceTimerRef.current) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    setIsRecording(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop();
    } else if (liveTranscriptRef.current && !hasSubmittedSessionRef.current) {
      hasSubmittedSessionRef.current = true;
      parseVoicePayload({ transcriptText: liveTranscriptRef.current });
    }
  };

  const startVoiceRecording = async () => {
    setError(null);
    setVoiceFeedback(null);
    liveTranscriptRef.current = '';
    hasSubmittedSessionRef.current = false;

    const SpeechRecognitionCtor =
      (window as unknown as { SpeechRecognition?: new () => any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any })
        .webkitSpeechRecognition;

    let speechStarted = false;

    if (SpeechRecognitionCtor) {
      try {
        const recognition = new SpeechRecognitionCtor();
        recognition.lang = 'tr-TR';
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.onresult = (event: any) => {
          let transcript = '';
          let isFinal = false;
          for (let i = 0; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript + ' ';
            if (event.results[i].isFinal) {
              isFinal = true;
            }
          }
          liveTranscriptRef.current = transcript.trim();
          setSpokenSentence(liveTranscriptRef.current);

          if (silenceTimerRef.current) {
            window.clearTimeout(silenceTimerRef.current);
          }
          if (isFinal && liveTranscriptRef.current.length > 3) {
            silenceTimerRef.current = window.setTimeout(() => {
              stopVoiceRecording();
            }, 900);
          }
        };
        recognition.start();
        recognitionRef.current = recognition;
        speechStarted = true;
      } catch {
        // Ignore if SpeechRecognition fails
      }
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        if (hasSubmittedSessionRef.current) return;
        hasSubmittedSessionRef.current = true;

        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });

        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          parseVoicePayload({
            audioBase64: base64Audio,
            mimeType: recorder.mimeType || 'audio/webm',
            transcriptText: liveTranscriptRef.current || undefined,
          });
        };
        reader.readAsDataURL(audioBlob);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch {
      if (speechStarted) {
        setIsRecording(true);
      } else {
        setError(
          'Mikrofon izni alınamadı. Aşağıdaki kutuya sesli harcama cümlenizi yazabilir veya örnek sesli komutlardan birini seçebilirsiniz.'
        );
      }
    }
  };

  const handleQuickPreset = (preset: QuickPreset) => {
    setTitle(preset.title);
    if (categories.some((c) => c.id === preset.category)) {
      setCategory(preset.category);
    }
    if (paymentMethods.some((p) => p.id === preset.payment)) {
      setPaymentMethod(preset.payment);
    }
    setError(null);
  };

  const handleAddQuickAmount = (delta: number) => {
    const current = parseFloat(amount.replace(',', '.')) || 0;
    setAmount(String(current + delta));
    setError(null);
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, { name: '', quantity: 1, price: 0 }]);
  };

  const handleItemChange = (
    idx: number,
    field: keyof ExpenseItem,
    val: string
  ) => {
    setItems((prev) => {
      const next = [...prev];
      if (field === 'name') next[idx] = { ...next[idx], name: val };
      if (field === 'quantity')
        next[idx] = { ...next[idx], quantity: Math.max(1, Number(val) || 1) };
      if (field === 'price')
        next[idx] = {
          ...next[idx],
          price: Math.max(0, Number(val.replace(',', '.')) || 0),
        };
      return next;
    });
  };

  const handleRemoveItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const recalculateFromItems = () => {
    if (items.length === 0) return;
    const sum = items.reduce((acc, it) => acc + (Number(it.price) || 0), 0);
    setAmount(sum.toFixed(2));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount.replace(',', '.'));
    if (!title.trim()) {
      setError('Lütfen harcama adını girin (örn: Market Alışverişi).');
      return;
    }
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('Lütfen sıfırdan büyük bir harcama tutarı girin.');
      return;
    }

    const cleanItems = items.filter((it) => it.name.trim());

    onSaveExpense({
      title: title.trim(),
      amount: numericAmount,
      category,
      memberId,
      paymentMethod,
      date,
      entryMethod: spokenSentence ? 'voice' : 'manual',
      invoiceNumber: invoiceNumber.trim() || undefined,
      note: note.trim() || undefined,
      items: cleanItems.length > 0 ? cleanItems : undefined,
    });

    setTitle('');
    setAmount('');
    setInvoiceNumber('');
    setNote('');
    setItems([]);
    setSpokenSentence('');
    setVoiceFeedback(null);
    setError(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Sesli Komut veya El İle Harcama Girişi
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Mikrofona &ldquo;Bugün markete 200 lira harcadım&rdquo; diyerek otomatik kaydedin veya bilgileri el ile girin.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Kalıp & Kişileri Düzenle</span>
          </button>
          <button
            type="button"
            onClick={onSwitchToScanner}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Camera className="w-4 h-4 text-emerald-700" />
            <span>Fotoğrafla Okut</span>
          </button>
        </div>
      </div>

      {/* Voice Expense Entry Box */}
      <div className="mt-5 p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Sesli Komutla Harcama Ekle
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Örn: &ldquo;Bugün markete 200 lira harcadım&rdquo; dediğinizde harcama otomatik olarak deftere kaydedilir.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {/* Auto-save vs Fill Form Mode Switcher */}
            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
              <button
                type="button"
                onClick={() => setAutoSaveOnVoice(true)}
                className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  autoSaveOnVoice
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Otomatik Kaydet
              </button>
              <button
                type="button"
                onClick={() => setAutoSaveOnVoice(false)}
                className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  !autoSaveOnVoice
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Forma Doldur
              </button>
            </div>

            {!isRecording ? (
              <button
                type="button"
                disabled={isProcessingVoice}
                onClick={startVoiceRecording}
                className="min-h-[48px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Mic className="w-4 h-4 shrink-0" />
                <span>Mikrofonla Söyle</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopVoiceRecording}
                className="min-h-[48px] px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 animate-pulse"
              >
                <Square className="w-4 h-4 shrink-0" />
                <span>Kaydı Bitir ve {autoSaveOnVoice ? 'Kaydet' : 'Çözümle'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Spoken / Typed Natural Sentence Box */}
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={spokenSentence}
            onChange={(e) => setSpokenSentence(e.target.value)}
            placeholder={
              isRecording
                ? 'Dinleniyor... Lütfen harcamanızı söyleyin (örn: Bugün markete 200 lira harcadım)'
                : 'Konuştuğunuz cümle burada görünür (veya doğrudan yazıp çalıştırabilirsiniz)...'
            }
            className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
          <button
            type="button"
            disabled={isProcessingVoice || !spokenSentence.trim()}
            onClick={() =>
              parseVoicePayload({ transcriptText: spokenSentence.trim() })
            }
            className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-40"
          >
            {isProcessingVoice ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>İşleniyor...</span>
              </>
            ) : (
              <span>
                {autoSaveOnVoice ? 'Komutu Otomatik Kaydet' : 'Cümleden Doldur'}
              </span>
            )}
          </button>
        </div>

        {/* Sample Voice Commands for Instant Testing */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] text-slate-500 mr-1">
            Örnek Sesli Komut Dene:
          </span>
          {SAMPLE_VOICE_COMMANDS.map((cmd, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isProcessingVoice}
              onClick={() => {
                setSpokenSentence(cmd);
                parseVoicePayload({ transcriptText: cmd });
              }}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] text-slate-700 transition-colors text-left"
            >
              &ldquo;{cmd}&rdquo;
            </button>
          ))}
        </div>

        {voiceFeedback && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{voiceFeedback}</span>
          </div>
        )}
      </div>

      {/* Quick Expense Name Presets */}
      {quickPresets.length > 0 && (
        <div className="mt-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-500">
              Hızlı Harcama Adı Seçimi:
            </span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="text-xs text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
            >
              Bu Butonları Özelleştir
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {quickPresets.map((preset) => {
              const isSelected = title === preset.title;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleQuickPreset(preset)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {preset.title}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-7">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Harcama Adı *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder="İstediğiniz harcama adını yazın..."
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 text-base text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="sm:col-span-5">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Harcama Miktarı ({currencySymbol}) *
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              required
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError(null);
              }}
              placeholder="0.00"
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 text-lg font-mono font-semibold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
        </div>

        {/* Thumb-friendly Quick Amount Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 mr-1">Hızlı Tutar Ekle:</span>
          {quickAmounts.map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => handleAddQuickAmount(val)}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-mono font-semibold tabular-nums text-slate-800 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1"
            >
              <Plus className="w-3 h-3 text-emerald-600" />
              {val} {currencySymbol}
            </button>
          ))}
          {amount && (
            <button
              type="button"
              onClick={() => setAmount('')}
              className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Sıfırla
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Kategori
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Harcamayı Yapan Aile Üyesi
            </label>
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Ödeme Yöntemi
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              {paymentMethods.map((method) => (
                <option key={method.id} value={method.id}>
                  {method.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Harcama Tarihi
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Fiş / Fatura No (İsteğe Bağlı)
            </label>
            <input
              type="text"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="Örn: F-102"
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="sm:col-span-5">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Not / Detay (İsteğe Bağlı)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Örn: 2 damacana su, çocukların okul harçlığı vb."
              className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>
        </div>

        {/* Optional Sub-items in Manual/Voice Entry */}
        <div className="pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-600">
              Alt Kalemler / Ürün Detayları ({items.length})
            </span>
            <div className="flex items-center gap-3">
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={recalculateFromItems}
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
                >
                  Kalem Toplamını Tutara Yaz
                </button>
              )}
              <button
                type="button"
                onClick={handleAddItem}
                className="text-xs font-medium text-slate-700 hover:text-slate-900 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Alt Kalem Ekle</span>
              </button>
            </div>
          </div>

          {items.length > 0 && (
            <div className="mt-2.5 space-y-2">
              {items.map((it, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200"
                >
                  <input
                    type="text"
                    value={it.name}
                    onChange={(e) =>
                      handleItemChange(idx, 'name', e.target.value)
                    }
                    placeholder="Kalem adı"
                    className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                  />
                  <input
                    type="number"
                    min="1"
                    value={it.quantity}
                    onChange={(e) =>
                      handleItemChange(idx, 'quantity', e.target.value)
                    }
                    placeholder="Adet"
                    className="w-16 min-h-[38px] px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-mono tabular-nums text-center"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={it.price}
                    onChange={(e) =>
                      handleItemChange(idx, 'price', e.target.value)
                    }
                    placeholder="Fiyat"
                    className="w-24 min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-mono tabular-nums text-right"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    aria-label="Kalemi sil"
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="w-full min-h-[52px] px-6 py-3.5 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 active:scale-[0.99] transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Check className="w-5 h-5 text-emerald-400" />
            <span>
              Harcamayı Deftere Ekle
              {amount && !Number.isNaN(Number(amount)) && Number(amount) > 0
                ? ` (${formatCurrency(Number(amount), currencySymbol)})`
                : ''}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
