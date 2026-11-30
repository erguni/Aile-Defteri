import React, { useRef, useState } from 'react';
import {
  X,
  Trash2,
  Check,
  Edit3,
  Plus,
  Upload,
} from 'lucide-react';
import {
  CategoryMeta,
  Expense,
  ExpenseCategory,
  ExpenseItem,
  FamilyMember,
  PaymentMethod,
  PaymentMethodMeta,
  formatCurrency,
  formatDateTR,
} from '../types';
import { compressImageFile } from '../utils/sampleReceipts';

interface ExpenseDetailDrawerProps {
  expense: Expense | null;
  members: FamilyMember[];
  categories: CategoryMeta[];
  paymentMethods: PaymentMethodMeta[];
  currencySymbol: string;
  onClose: () => void;
  onUpdate: (updated: Expense) => void;
  onDelete: (id: string) => void;
}

export const ExpenseDetailDrawer: React.FC<ExpenseDetailDrawerProps> = ({
  expense,
  members,
  categories,
  paymentMethods,
  currencySymbol,
  onClose,
  onUpdate,
  onDelete,
}) => {
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const [title, setTitle] = useState(expense?.title || '');
  const [amount, setAmount] = useState(expense ? String(expense.amount) : '');
  const [category, setCategory] = useState<ExpenseCategory>(
    expense?.category || categories[0]?.id || 'market'
  );
  const [memberId, setMemberId] = useState(expense?.memberId || 'anne');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    expense?.paymentMethod || paymentMethods[0]?.id || 'kart'
  );
  const [date, setDate] = useState(expense?.date || '');
  const [entryMethod, setEntryMethod] = useState<'manual' | 'photo' | 'voice'>(
    expense?.entryMethod || 'manual'
  );
  const [invoiceNumber, setInvoiceNumber] = useState(
    expense?.invoiceNumber || ''
  );
  const [note, setNote] = useState(expense?.note || '');
  const [items, setItems] = useState<ExpenseItem[]>(expense?.items || []);
  const [receiptImage, setReceiptImage] = useState<string | undefined>(
    expense?.receiptImage
  );

  React.useEffect(() => {
    if (expense) {
      setIsEditing(false);
      setTitle(expense.title);
      setAmount(String(expense.amount));
      setCategory(expense.category);
      setMemberId(expense.memberId);
      setPaymentMethod(expense.paymentMethod);
      setDate(expense.date);
      setEntryMethod(expense.entryMethod);
      setInvoiceNumber(expense.invoiceNumber || '');
      setNote(expense.note || '');
      setItems(expense.items ? [...expense.items] : []);
      setReceiptImage(expense.receiptImage);
    }
  }, [expense]);

  if (!expense) return null;

  const memberName =
    members.find((m) => m.id === expense.memberId)?.name || 'Aile Üyesi';
  const catMeta = categories.find((c) => c.id === expense.category) || {
    id: expense.category,
    label: expense.category,
    shortLabel: expense.category,
    colorClass: 'text-slate-700 bg-slate-100',
    barColor: 'bg-slate-600',
  };
  const paymentLabel =
    paymentMethods.find((p) => p.id === expense.paymentMethod)?.label ||
    expense.paymentMethod;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setReceiptImage(compressed.thumbnail);
      setEntryMethod('photo');
    } catch {
      // ignore
    } finally {
      e.target.value = '';
    }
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

  const handleAddItem = () => {
    setItems((prev) => [...prev, { name: 'Yeni Kalem', quantity: 1, price: 0 }]);
  };

  const handleRemoveItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const recalculateTotalFromItems = () => {
    if (items.length === 0) return;
    const sum = items.reduce((acc, it) => acc + (Number(it.price) || 0), 0);
    setAmount(sum.toFixed(2));
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount.replace(',', '.'));
    if (!title.trim() || Number.isNaN(numericAmount) || numericAmount <= 0)
      return;

    const cleanItems = items.filter((it) => it.name.trim());

    onUpdate({
      ...expense,
      title: title.trim(),
      amount: numericAmount,
      category,
      memberId,
      paymentMethod,
      date,
      entryMethod,
      invoiceNumber: invoiceNumber.trim() || undefined,
      note: note.trim() || undefined,
      items: cleanItems.length > 0 ? cleanItems : undefined,
      receiptImage,
    });
    setIsEditing(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-2xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Sheet Grab Handle */}
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{catMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span>{formatDateTR(expense.date)}</span>
              <span aria-hidden="true">·</span>
              <span>
                {expense.entryMethod === 'photo'
                  ? 'Fotoğraf ile Fatura'
                  : expense.entryMethod === 'voice'
                    ? 'Sesli Komut'
                    : 'El İle Giriş'}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mt-1">
              {expense.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isEditing ? (
          <div className="mt-5 space-y-5">
            <div className="flex items-baseline justify-between py-3 px-4 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-xs font-medium text-slate-500">
                Toplam Harcama Tutarı
              </span>
              <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                {formatCurrency(expense.amount, currencySymbol)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="block text-xs text-slate-500">
                  Harcamayı Yapan
                </span>
                <span className="font-medium text-slate-900 mt-0.5 block">
                  {memberName}
                </span>
              </div>
              <div>
                <span className="block text-xs text-slate-500">
                  Ödeme Yöntemi
                </span>
                <span className="font-medium text-slate-900 mt-0.5 block">
                  {paymentLabel}
                </span>
              </div>
              {expense.invoiceNumber && (
                <div>
                  <span className="block text-xs text-slate-500">
                    Fiş / Fatura No
                  </span>
                  <span className="font-mono text-xs text-slate-800 mt-0.5 block">
                    {expense.invoiceNumber}
                  </span>
                </div>
              )}
              {expense.note && (
                <div className="col-span-2">
                  <span className="block text-xs text-slate-500">Açıklama</span>
                  <span className="text-slate-700 mt-0.5 block">
                    {expense.note}
                  </span>
                </div>
              )}
            </div>

            {/* Line Items from Scanned Receipt */}
            {expense.items && expense.items.length > 0 && (
              <div className="pt-3 border-t border-slate-100">
                <h4 className="text-xs font-semibold text-slate-700 mb-2.5">
                  Fatura / Fiş Alt Kalemleri ({expense.items.length})
                </h4>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {expense.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-3.5 py-2.5 text-xs bg-white"
                    >
                      <span className="text-slate-800 font-medium">
                        {item.name}
                        {item.quantity > 1 ? ` (${item.quantity} adet)` : ''}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900">
                        {formatCurrency(item.price, currencySymbol)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Attached Receipt Image */}
            {expense.receiptImage && (
              <div className="pt-3 border-t border-slate-100">
                <h4 className="text-xs font-semibold text-slate-700 mb-2">
                  Fatura / Fiş Fotoğrafı
                </h4>
                <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                  <img
                    src={expense.receiptImage}
                    alt={expense.title}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-72 object-contain mx-auto"
                  />
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  onDelete(expense.id);
                  onClose();
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                <span>Kaydı Sil</span>
              </button>

              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Edit3 className="w-4 h-4" />
                <span>Tüm Bilgileri Düzenle</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveEdit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Harcama Adı
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Harcama Miktarı ({currencySymbol})
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono font-semibold tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tarih
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Aile Üyesi
                </label>
                <select
                  value={memberId}
                  onChange={(e) => setMemberId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ödeme Yöntemi
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {paymentMethods.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Fiş / Fatura No
                </label>
                <input
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="İsteğe bağlı"
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Açıklama / Not
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
              />
            </div>

            {/* Editable Sub-Items */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-700">
                  Alt Kalemler ({items.length})
                </span>
                <div className="flex items-center gap-3">
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={recalculateTotalFromItems}
                      className="text-xs font-medium text-emerald-700 underline"
                    >
                      Kalemleri Topla
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-xs font-medium text-slate-700 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Kalem Ekle
                  </button>
                </div>
              </div>

              {items.length > 0 && (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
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
                        placeholder="Ürün adı"
                        className="flex-1 min-w-0 min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="number"
                        min="1"
                        value={it.quantity}
                        onChange={(e) =>
                          handleItemChange(idx, 'quantity', e.target.value)
                        }
                        className="w-14 min-h-[36px] px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-mono text-center"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={it.price}
                        onChange={(e) =>
                          handleItemChange(idx, 'price', e.target.value)
                        }
                        className="w-24 min-h-[36px] px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-mono text-right"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Editable Receipt Photo */}
            <div className="pt-2 border-t border-slate-100">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700">
                  Fatura / Fiş Görseli
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="min-h-[36px] px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 flex items-center gap-1"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{receiptImage ? 'Görseli Değiştir' : 'Görsel Ekle'}</span>
                  </button>
                  {receiptImage && (
                    <button
                      type="button"
                      onClick={() => setReceiptImage(undefined)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-medium"
                    >
                      Görseli Kaldır
                    </button>
                  )}
                </div>
              </div>
              {receiptImage && (
                <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                  <img
                    src={receiptImage}
                    alt="Fatura görseli"
                    referrerPolicy="no-referrer"
                    className="w-full max-h-40 object-contain mx-auto"
                  />
                </div>
              )}
            </div>

            <div className="pt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Check className="w-4 h-4 text-emerald-400" />
                Değişiklikleri Kaydet
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
