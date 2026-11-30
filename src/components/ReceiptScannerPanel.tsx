import React, { useRef, useState, useEffect } from 'react';
import {
  Camera,
  Upload,
  Check,
  RefreshCw,
  AlertCircle,
  Plus,
  Trash2,
  FileText,
  X,
} from 'lucide-react';
import {
  CategoryMeta,
  Expense,
  ExpenseCategory,
  ExpenseItem,
  FamilyMember,
  PaymentMethod,
  PaymentMethodMeta,
  ScannedReceiptResult,
  formatCurrency,
} from '../types';
import {
  compressImageFile,
  generateSampleReceiptImage,
  SampleReceiptType,
} from '../utils/sampleReceipts';

interface ReceiptScannerPanelProps {
  members: FamilyMember[];
  categories: CategoryMeta[];
  paymentMethods: PaymentMethodMeta[];
  currencySymbol: string;
  onSaveExpenses: (newExpenses: Omit<Expense, 'id' | 'createdAt'>[]) => void;
  onSwitchToManual?: () => void;
  onOpenSettings?: () => void;
}

export const ReceiptScannerPanel: React.FC<ReceiptScannerPanelProps> = ({
  members,
  categories,
  paymentMethods,
  currencySymbol,
  onSaveExpenses,
  onSwitchToManual,
  onOpenSettings,
}) => {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Live WebRTC Camera state
  const [isLiveCameraOpen, setIsLiveCameraOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);

  // Editable form state populated by Gemini OCR
  const [hasScannedData, setHasScannedData] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState<ExpenseCategory>(
    categories[0]?.id || 'market'
  );
  const [memberId, setMemberId] = useState<string>(members[0]?.id || 'anne');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    paymentMethods[0]?.id || 'kart'
  );
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [note, setNote] = useState('');
  const [items, setItems] = useState<ExpenseItem[]>([]);

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraStream]);

  const stopLiveCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setIsLiveCameraOpen(false);
  };

  const startLiveCamera = async () => {
    setScanError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
        audio: false,
      });
      setCameraStream(stream);
      setIsLiveCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);
    } catch {
      cameraInputRef.current?.click();
    }
  };

  const captureFromLiveCamera = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 960;
    canvas.height = video.videoHeight || 1280;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    stopLiveCamera();
    processReceiptBase64(dataUrl, 'image/jpeg', dataUrl);
  };

  const processReceiptBase64 = async (
    base64Data: string,
    mimeType: string,
    thumbnailUrl: string
  ) => {
    setIsScanning(true);
    setScanError(null);
    setPreviewImage(thumbnailUrl);
    setHasScannedData(false);

    try {
      const response = await fetch('/api/scan-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64Data, mimeType }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Fiş veya fatura okunamadı.');
      }

      const result = data as ScannedReceiptResult;
      const matchedCategory = categories.find((c) => c.id === result.category);
      const resolvedCategory = matchedCategory
        ? matchedCategory.id
        : categories[0]?.id || 'market';

      const matchedPayment = paymentMethods.find(
        (p) => p.id === result.paymentMethod
      );
      const resolvedPayment = matchedPayment
        ? matchedPayment.id
        : paymentMethods[0]?.id || 'kart';

      setTitle(result.merchantOrTitle || 'Fatura / Fiş Harcaması');
      setAmount(
        typeof result.totalAmount === 'number' &&
          !Number.isNaN(result.totalAmount)
          ? String(result.totalAmount)
          : ''
      );
      setDate(result.date || new Date().toISOString().split('T')[0]);
      setCategory(resolvedCategory);
      setPaymentMethod(resolvedPayment);
      setInvoiceNumber(result.invoiceNumber || '');
      setNote(result.summaryNote || '');
      setItems(Array.isArray(result.items) ? result.items : []);
      setHasScannedData(true);
    } catch (err) {
      setScanError(
        err instanceof Error
          ? err.message
          : 'Fotoğraftan harcama bilgisi okunamadı. Bilgileri aşağıdan el ile tamamlayabilirsiniz.'
      );
      setTitle('Fotoğraflı Fatura / Fiş');
      setHasScannedData(true);
    } finally {
      setIsScanning(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      await processReceiptBase64(
        compressed.base64,
        compressed.mimeType,
        compressed.thumbnail
      );
    } catch (err) {
      setScanError(
        err instanceof Error ? err.message : 'Fotoğraf işlenirken hata oluştu.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleSampleTest = async (type: SampleReceiptType) => {
    const sample = generateSampleReceiptImage(type);
    await processReceiptBase64(sample.base64, sample.mimeType, sample.thumbnail);
  };

  const handleItemChange = (
    index: number,
    field: keyof ExpenseItem,
    value: string
  ) => {
    setItems((prev) => {
      const next = [...prev];
      if (field === 'name') {
        next[index] = { ...next[index], name: value };
      } else if (field === 'quantity') {
        next[index] = {
          ...next[index],
          quantity: Math.max(1, Number(value) || 1),
        };
      } else if (field === 'price') {
        next[index] = {
          ...next[index],
          price: Math.max(0, Number(value.replace(',', '.')) || 0),
        };
      }
      return next;
    });
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, { name: 'Yeni Kalem', quantity: 1, price: 0 }]);
  };

  const recalculateTotalFromItems = () => {
    if (items.length === 0) return;
    const sum = items.reduce((acc, item) => acc + (Number(item.price) || 0), 0);
    setAmount(sum.toFixed(2));
  };

  const handleSaveSingleExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount.replace(',', '.'));
    if (!title.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setScanError('Lütfen geçerli bir harcama adı ve harcama miktarı girin.');
      return;
    }

    onSaveExpenses([
      {
        title: title.trim(),
        amount: numericAmount,
        category,
        memberId,
        paymentMethod,
        date,
        entryMethod: 'photo',
        invoiceNumber: invoiceNumber.trim() || undefined,
        note: note.trim() || undefined,
        items: items.length > 0 ? items : undefined,
        receiptImage: previewImage || undefined,
      },
    ]);

    setPreviewImage(null);
    setHasScannedData(false);
    setTitle('');
    setAmount('');
    setItems([]);
  };

  const handleSaveSeparateItems = () => {
    const validItems = items.filter((it) => it.name.trim() && it.price > 0);
    if (validItems.length === 0) return;

    const batch: Omit<Expense, 'id' | 'createdAt'>[] = validItems.map((it) => ({
      title: `${title.trim() ? title.trim() + ' — ' : ''}${it.name.trim()}`,
      amount: Number(it.price),
      category,
      memberId,
      paymentMethod,
      date,
      entryMethod: 'photo',
      invoiceNumber: invoiceNumber.trim() || undefined,
      note: `${title.trim()} fişinden ayrı kalem olarak eklendi`,
      receiptImage: previewImage || undefined,
    }));

    onSaveExpenses(batch);
    setPreviewImage(null);
    setHasScannedData(false);
    setTitle('');
    setAmount('');
    setItems([]);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Fotoğraf ile Fatura & Fiş Okutma
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Telefon kamerasıyla faturanın veya market fişinin fotoğrafını çekin; okunan her bilgiyi kaydetmeden önce dilediğiniz gibi değiştirebilirsiniz.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto">
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 underline underline-offset-4 whitespace-nowrap shrink-0 min-h-[44px] px-2"
            >
              Kişi / Kategori Düzenle
            </button>
          )}
          {onSwitchToManual && (
            <button
              type="button"
              onClick={onSwitchToManual}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 whitespace-nowrap shrink-0 min-h-[44px] px-2"
            >
              El İle Girişe Geç
            </button>
          )}
        </div>
      </div>

      {/* Hidden Native File Inputs for Android Camera & Gallery */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Live Camera Viewfinder Modal/Box */}
      {isLiveCameraOpen && (
        <div className="mt-5 rounded-2xl overflow-hidden bg-slate-950 relative">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full max-h-[420px] object-cover"
          />
          <div className="p-4 bg-slate-900 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={stopLiveCamera}
              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-slate-800 text-slate-200 text-sm font-medium hover:bg-slate-700 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" />
              İptal
            </button>
            <button
              type="button"
              onClick={captureFromLiveCamera}
              className="px-6 py-2.5 min-h-[48px] rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Camera className="w-4 h-4" />
              Fotoğrafı Çek ve Oku
            </button>
          </div>
        </div>
      )}

      {/* Primary Camera & Upload Actions */}
      {!isLiveCameraOpen && (
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            disabled={isScanning}
            onClick={() => cameraInputRef.current?.click()}
            className="min-h-[56px] px-4 py-3.5 rounded-xl bg-slate-900 text-white font-medium text-sm hover:bg-slate-800 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Camera className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>Telefon Kamerasıyla Çek</span>
          </button>

          <button
            type="button"
            disabled={isScanning}
            onClick={startLiveCamera}
            className="min-h-[56px] px-4 py-3.5 rounded-xl bg-emerald-700 text-white font-medium text-sm hover:bg-emerald-600 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Camera className="w-5 h-5 shrink-0" />
            <span>Canlı Kamera Vizörü</span>
          </button>

          <button
            type="button"
            disabled={isScanning}
            onClick={() => galleryInputRef.current?.click()}
            className="min-h-[56px] px-4 py-3.5 rounded-xl bg-slate-100 text-slate-800 font-medium text-sm hover:bg-slate-200 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Upload className="w-5 h-5 text-slate-600 shrink-0" />
            <span>Galeriden Fatura Seç</span>
          </button>
        </div>
      )}

      {/* Instant Sample Receipt Test Bar */}
      <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-500">
          Hemen denemek için örnek bir fiş/fatura fotoğrafı okutun:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isScanning}
            onClick={() => handleSampleTest('market')}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            Örnek Market Fişi
          </button>
          <button
            type="button"
            disabled={isScanning}
            onClick={() => handleSampleTest('elektrik')}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            Örnek Elektrik Faturası
          </button>
          <button
            type="button"
            disabled={isScanning}
            onClick={() => handleSampleTest('eczane')}
            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            Örnek Eczane Fişi
          </button>
        </div>
      </div>

      {/* Scanning Loading State */}
      {isScanning && (
        <div className="mt-6 py-10 px-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center justify-center text-center">
          <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin mb-3" />
          <p className="text-base font-semibold text-slate-900">
            Fatura / Fiş Fotoğrafı Okunuyor...
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-md">
            Görseldeki mağaza/kurum adı, harcama kalemleri ve genel toplam tutar çıkarılıyor.
          </p>
        </div>
      )}

      {/* Error Banner */}
      {scanError && (
        <div className="mt-5 p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-800 text-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">{scanError}</div>
        </div>
      )}

      {/* Extracted Receipt Form & Preview */}
      {hasScannedData && !isScanning && (
        <form
          onSubmit={handleSaveSingleExpense}
          className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          {/* Left column: Receipt Photo Preview */}
          <div className="lg:col-span-4 flex flex-col gap-3">
            <div className="text-xs font-medium text-slate-500">
              Çekilen Fatura / Fiş Görseli
            </div>
            {previewImage ? (
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={previewImage}
                  alt="Çekilen fatura veya fiş fotoğrafı"
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[380px] object-contain mx-auto"
                />
              </div>
            ) : (
              <div className="h-48 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-400 text-xs">
                Görsel önizlemesi yok
              </div>
            )}
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Fotoğrafı Yeniden Çek
            </button>
          </div>

          {/* Right column: Extracted Expense Fields */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Okunan Harcama Bilgileri
              </h3>
              <span className="text-xs text-emerald-700 font-medium">
                Tüm alanları değiştirebilirsiniz
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Harcama Adı (Mağaza / Fatura Kurumu)
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Örn: BİM Market Alışverişi"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Harcama Miktarı ({currencySymbol})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-base font-mono font-semibold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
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
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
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
                  Fatura / Fiş Tarihi
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Ödeme Yöntemi
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  {paymentMethods.map((method) => (
                    <option key={method.id} value={method.id}>
                      {method.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Fiş / Fatura No
                </label>
                <input
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="İsteğe bağlı"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Açıklama / Fiş Notu
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="İsteğe bağlı not"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>

            {/* Extracted Receipt Line Items */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">
                  Fişteki Ürün / Hizmet Kalemleri ({items.length})
                </span>
                <div className="flex items-center gap-2">
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={recalculateTotalFromItems}
                      className="text-xs font-medium text-emerald-700 hover:text-emerald-800 underline underline-offset-2 whitespace-nowrap shrink-0"
                    >
                      Kalemleri Topla
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Kalem Ekle
                  </button>
                </div>
              </div>

              {items.length > 0 && (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200"
                    >
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) =>
                          handleItemChange(idx, 'name', e.target.value)
                        }
                        placeholder="Ürün / Kalem adı"
                        className="flex-1 min-w-0 min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                      />
                      <input
                        type="number"
                        step="1"
                        min="1"
                        value={item.quantity}
                        onChange={(e) =>
                          handleItemChange(idx, 'quantity', e.target.value)
                        }
                        placeholder="Adet"
                        className="w-16 min-h-[38px] px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-mono tabular-nums text-center text-slate-900"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={item.price}
                        onChange={(e) =>
                          handleItemChange(idx, 'price', e.target.value)
                        }
                        placeholder="Tutar"
                        className="w-24 min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-mono tabular-nums text-right text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        aria-label="Kalemi sil"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Save Buttons */}
            <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="submit"
                className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 active:scale-[0.99] transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Check className="w-4 h-4 text-emerald-400" />
                <span>
                  Hesap Defterine Kaydet (
                  {amount && !Number.isNaN(Number(amount))
                    ? formatCurrency(Number(amount), currencySymbol)
                    : `${currencySymbol}0,00`}
                  )
                </span>
              </button>

              {items.length > 1 && (
                <button
                  type="button"
                  onClick={handleSaveSeparateItems}
                  className="min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-700 font-medium text-xs hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <FileText className="w-4 h-4 text-slate-500" />
                  <span>{items.length} Kalemi Ayrı Ayrı Kaydet</span>
                </button>
              )}
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
