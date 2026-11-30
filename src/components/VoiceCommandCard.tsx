import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  RefreshCw,
  Check,
  AlertCircle,
  Volume2,
} from 'lucide-react';
import {
  CategoryMeta,
  Expense,
  FamilyMember,
  PaymentMethodMeta,
  formatCurrency,
  formatDateTR,
} from '../types';
import { processVoiceExpenseCommand } from '../utils/voiceParser';

interface VoiceCommandCardProps {
  members: FamilyMember[];
  categories: CategoryMeta[];
  paymentMethods: PaymentMethodMeta[];
  currencySymbol: string;
  onAutoSaveExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
}

const QUICK_VOICE_EXAMPLES = [
  'Bugün markete 200 lira harcadım',
  'Babam fırından nakit 120 lira ekmek aldı',
  'Elektrik faturası 680 lira otomatik ödemeyle ödendi',
  'Çocukların kırtasiye alışverişine kartla 450 lira verdim',
];

export const VoiceCommandCard: React.FC<VoiceCommandCardProps> = ({
  members,
  categories,
  paymentMethods,
  currencySymbol,
  onAutoSaveExpense,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [lastSavedSummary, setLastSavedSummary] = useState<{
    title: string;
    amount: number;
    categoryLabel: string;
    memberName: string;
    date: string;
    spoken: string;
  } | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<any>(null);
  const liveTranscriptRef = useRef<string>('');
  const silenceTimerRef = useRef<number | null>(null);
  const hasSubmittedCurrentSessionRef = useRef<boolean>(false);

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

  const executeVoiceSave = async (options: {
    audioBase64?: string;
    mimeType?: string;
    transcriptText?: string;
  }) => {
    setIsProcessing(true);
    setError(null);

    try {
      const parsed = await processVoiceExpenseCommand({
        ...options,
        categories,
        members,
        paymentMethods,
      });

      if (parsed.spokenText) {
        setSpokenText(parsed.spokenText);
      }

      if (!parsed.totalAmount || parsed.totalAmount <= 0) {
        setError(
          `Konuşulan ifade ("${parsed.spokenText || options.transcriptText || ''}") içinde harcama tutarı bulunamadı. Lütfen "Bugün markete 200 lira harcadım" gibi tutar belirterek söyleyin.`
        );
        return;
      }

      const validCategory = categories.some((c) => c.id === parsed.category)
        ? parsed.category
        : categories[0]?.id || 'market';
      const validMember = members.some((m) => m.id === parsed.memberId)
        ? parsed.memberId
        : members[0]?.id || 'anne';
      const validPayment = paymentMethods.some(
        (p) => p.id === parsed.paymentMethod
      )
        ? parsed.paymentMethod
        : paymentMethods[0]?.id || 'kart';
      const validDate =
        parsed.date || new Date().toISOString().split('T')[0];

      const newExpense: Omit<Expense, 'id' | 'createdAt'> = {
        title: parsed.merchantOrTitle || 'Sesli Harcama Kaydı',
        amount: parsed.totalAmount,
        category: validCategory,
        memberId: validMember,
        paymentMethod: validPayment,
        date: validDate,
        entryMethod: 'voice',
        note:
          parsed.summaryNote ||
          `Sesli komut: "${parsed.spokenText || options.transcriptText || ''}"`,
        items:
          Array.isArray(parsed.items) && parsed.items.length > 0
            ? parsed.items
            : undefined,
      };

      onAutoSaveExpense(newExpense);

      const catLabel =
        categories.find((c) => c.id === validCategory)?.label || validCategory;
      const memberName =
        members.find((m) => m.id === validMember)?.name || validMember;

      setLastSavedSummary({
        title: newExpense.title,
        amount: newExpense.amount,
        categoryLabel: catLabel,
        memberName,
        date: validDate,
        spoken: parsed.spokenText || options.transcriptText || '',
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Sesli komut işlenirken bir hata oluştu.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const stopVoiceRecordingAndSave = () => {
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
    } else if (
      liveTranscriptRef.current &&
      !hasSubmittedCurrentSessionRef.current
    ) {
      hasSubmittedCurrentSessionRef.current = true;
      executeVoiceSave({ transcriptText: liveTranscriptRef.current });
    }
  };

  const startVoiceRecording = async () => {
    setError(null);
    setLastSavedSummary(null);
    setSpokenText('');
    liveTranscriptRef.current = '';
    hasSubmittedCurrentSessionRef.current = false;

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
          setSpokenText(liveTranscriptRef.current);

          if (silenceTimerRef.current) {
            window.clearTimeout(silenceTimerRef.current);
          }

          // Auto-stop and save shortly after final speech result is detected
          if (isFinal && liveTranscriptRef.current.length > 3) {
            silenceTimerRef.current = window.setTimeout(() => {
              stopVoiceRecordingAndSave();
            }, 900);
          } else if (liveTranscriptRef.current.length > 5) {
            silenceTimerRef.current = window.setTimeout(() => {
              stopVoiceRecordingAndSave();
            }, 2200);
          }
        };

        recognition.start();
        recognitionRef.current = recognition;
        speechStarted = true;
      } catch {
        // Fallback to MediaRecorder only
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
        if (hasSubmittedCurrentSessionRef.current) return;
        hasSubmittedCurrentSessionRef.current = true;

        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });

        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          executeVoiceSave({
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
          'Tarayıcı mikrofon izni veremedi. Aşağıdaki kutuya sesli komutunuzu yazabilir veya örnek komut butonlarına dokunarak test edebilirsiniz.'
        );
      }
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <h2 className="text-base sm:text-lg font-semibold text-slate-900">
              Sesli Komut ile Otomatik Harcama Kaydı
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Mikrofona basıp{' '}
            <strong className="text-slate-900 font-semibold">
              &ldquo;Bugün markete 200 lira harcadım&rdquo;
            </strong>{' '}
            demeniz yeterli; harcama adı, tutarı ve kategorisi otomatik olarak deftere kaydedilir.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {!isRecording ? (
            <button
              type="button"
              disabled={isProcessing}
              onClick={startVoiceRecording}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50 shadow-xs"
            >
              <Mic className="w-4 h-4 shrink-0" />
              <span>Mikrofonla Söyle & Otomatik Kaydet</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopVoiceRecordingAndSave}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 animate-pulse"
            >
              <Square className="w-4 h-4 shrink-0" />
              <span>Dinleniyor... Bitir ve Kaydet</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Transcript / Direct Voice Command Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!spokenText.trim() || isProcessing) return;
          executeVoiceSave({ transcriptText: spokenText.trim() });
        }}
        className="flex flex-col sm:flex-row gap-2"
      >
        <input
          type="text"
          value={spokenText}
          onChange={(e) => setSpokenText(e.target.value)}
          placeholder={
            isRecording
              ? 'Dinleniyor... Örn: "Bugün markete 200 lira harcadım" deyin'
              : 'Mikrofonla söylediğiniz cümle burada görünür veya doğrudan yazıp otomatik kaydedebilirsiniz...'
          }
          className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
        />
        <button
          type="submit"
          disabled={isProcessing || !spokenText.trim()}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-40"
        >
          {isProcessing ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>Kaydediliyor...</span>
            </>
          ) : (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span>Komutu Otomatik Kaydet</span>
            </>
          )}
        </button>
      </form>

      {/* One-Tap Voice Command Examples */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-slate-500 mr-1">
          Tek Dokunuşla Sesli Komutu Dene:
        </span>
        {QUICK_VOICE_EXAMPLES.map((cmd, idx) => (
          <button
            key={idx}
            type="button"
            disabled={isProcessing}
            onClick={() => {
              setSpokenText(cmd);
              executeVoiceSave({ transcriptText: cmd });
            }}
            className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-[11px] font-medium text-slate-700 transition-colors text-left"
          >
            &ldquo;{cmd}&rdquo;
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {lastSavedSummary && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-start sm:items-center gap-2 text-emerald-900">
            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-semibold">
                Otomatik Kaydedildi: {lastSavedSummary.title} —{' '}
                <span className="font-mono font-bold tabular-nums">
                  {formatCurrency(lastSavedSummary.amount, currencySymbol)}
                </span>
              </span>
              <span className="block sm:inline sm:ml-2 text-emerald-700">
                ({lastSavedSummary.categoryLabel} · {lastSavedSummary.memberName} ·{' '}
                {formatDateTR(lastSavedSummary.date)})
              </span>
            </div>
          </div>
          <span className="text-[11px] text-emerald-700 italic">
            &ldquo;{lastSavedSummary.spoken}&rdquo;
          </span>
        </div>
      )}
    </div>
  );
};
