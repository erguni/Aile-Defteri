import React, { useState } from 'react';
import {
  Check,
  Plus,
  Trash2,
  Edit3,
  Calendar,
  X,
} from 'lucide-react';
import {
  CategoryMeta,
  Expense,
  FamilyMember,
  PaymentMethodMeta,
  RecurringBill,
  formatCurrency,
} from '../types';

interface RecurringBillsCardProps {
  bills: RecurringBill[];
  onUpdateBills: (next: RecurringBill[]) => void;
  currentMonth: string; // YYYY-MM
  members: FamilyMember[];
  categories: CategoryMeta[];
  paymentMethods: PaymentMethodMeta[];
  currencySymbol: string;
  onPayBill: (
    bill: RecurringBill,
    paidAmount: number,
    memberId: string
  ) => void;
}

export const RecurringBillsCard: React.FC<RecurringBillsCardProps> = ({
  bills,
  onUpdateBills,
  currentMonth,
  members,
  categories,
  paymentMethods,
  currencySymbol,
  onPayBill,
}) => {
  // Paying bill modal/inline state
  const [payingBillId, setPayingBillId] = useState<string | null>(null);
  const [payAmountInput, setPayAmountInput] = useState('');
  const [payMemberId, setPayMemberId] = useState(members[0]?.id || 'baba');

  // Editing bill inline state
  const [editingBillId, setEditingBillId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editDueDay, setEditDueDay] = useState('15');

  // Adding new recurring bill state
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newDueDay, setNewDueDay] = useState('15');
  const [newCategory, setNewCategory] = useState(
    categories.find((c) => c.id === 'fatura')?.id ||
      categories[0]?.id ||
      'fatura'
  );
  const [newPayment, setNewPayment] = useState(
    paymentMethods[0]?.id || 'havale'
  );

  const paidCount = bills.filter(
    (b) => b.lastPaidMonth === currentMonth
  ).length;

  const startPay = (bill: RecurringBill) => {
    setPayingBillId(bill.id);
    setPayAmountInput(String(bill.estimatedAmount));
    setPayMemberId(members[0]?.id || 'baba');
    setEditingBillId(null);
  };

  const confirmPay = (bill: RecurringBill) => {
    const val = parseFloat(payAmountInput.replace(',', '.'));
    if (Number.isNaN(val) || val <= 0) return;
    onPayBill(bill, val, payMemberId);
    setPayingBillId(null);
  };

  const toggleUnpaid = (billId: string) => {
    onUpdateBills(
      bills.map((b) =>
        b.id === billId ? { ...b, lastPaidMonth: undefined } : b
      )
    );
  };

  const startEdit = (bill: RecurringBill) => {
    setEditingBillId(bill.id);
    setEditTitle(bill.title);
    setEditAmount(String(bill.estimatedAmount));
    setEditDueDay(String(bill.dueDay));
    setPayingBillId(null);
  };

  const saveEdit = (billId: string) => {
    if (!editTitle.trim()) return;
    const est = parseFloat(editAmount.replace(',', '.')) || 0;
    const day = Math.min(31, Math.max(1, parseInt(editDueDay, 10) || 15));
    onUpdateBills(
      bills.map((b) =>
        b.id === billId
          ? {
              ...b,
              title: editTitle.trim(),
              estimatedAmount: est,
              dueDay: day,
            }
          : b
      )
    );
    setEditingBillId(null);
  };

  const handleDelete = (billId: string) => {
    onUpdateBills(bills.filter((b) => b.id !== billId));
  };

  const handleAddBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const est = parseFloat(newAmount.replace(',', '.')) || 0;
    const day = Math.min(31, Math.max(1, parseInt(newDueDay, 10) || 15));
    const nextBill: RecurringBill = {
      id: `bill-${Date.now()}`,
      title: newTitle.trim(),
      estimatedAmount: est,
      dueDay: day,
      category: newCategory,
      paymentMethod: newPayment,
    };
    onUpdateBills([...bills, nextBill]);
    setNewTitle('');
    setNewAmount('');
    setIsAdding(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Aylık Sabit Faturalar & Aidat Takibi
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Bu ay {paidCount} / {bills.length} sabit ödeme tamamlandı
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAdding((v) => !v)}
          className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Sabit Fatura Ekle</span>
        </button>
      </div>

      {/* Add New Recurring Bill Form */}
      {isAdding && (
        <form
          onSubmit={handleAddBill}
          className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              Yeni Aylık Sabit Ödeme / Fatura Tanımla
            </span>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Fatura / Ödeme adı (örn: Kira, Doğalgaz)"
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
            />
            <div className="flex gap-2">
              <input
                type="number"
                step="1"
                min="0"
                required
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                placeholder={`Tahmini Tutar (${currencySymbol})`}
                className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono tabular-nums text-slate-900"
              />
              <input
                type="number"
                min="1"
                max="31"
                value={newDueDay}
                onChange={(e) => setNewDueDay(e.target.value)}
                placeholder="Gün (1-31)"
                title="Her ayın son ödeme günü"
                className="w-20 min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono tabular-nums text-center text-slate-900"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <select
              value={newPayment}
              onChange={(e) => setNewPayment(e.target.value)}
              className="min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs"
            >
              {paymentMethods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            Sabit Faturayı Kaydet
          </button>
        </form>
      )}

      {/* Bills List */}
      <div className="divide-y divide-slate-100">
        {bills.map((bill) => {
          const isPaid = bill.lastPaidMonth === currentMonth;
          const isPaying = payingBillId === bill.id;
          const isEditing = editingBillId === bill.id;

          return (
            <div key={bill.id} className="py-3 first:pt-1 last:pb-0 space-y-2.5">
              {isEditing ? (
                <div className="space-y-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-medium"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                      placeholder="Tutar"
                      className="flex-1 min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-mono"
                    />
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={editDueDay}
                      onChange={(e) => setEditDueDay(e.target.value)}
                      placeholder="Gün"
                      className="w-16 min-h-[36px] px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-mono text-center"
                    />
                    <button
                      type="button"
                      onClick={() => saveEdit(bill.id)}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      Kaydet
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingBillId(null)}
                      className="min-h-[36px] px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 text-xs"
                    >
                      İptal
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-sm font-medium truncate ${
                          isPaid
                            ? 'text-slate-500 line-through'
                            : 'text-slate-900'
                        }`}
                      >
                        {bill.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                      <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>Her ayın {bill.dueDay}. günü</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        ~{formatCurrency(bill.estimatedAmount, currencySymbol)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          isPaid
                            ? 'text-emerald-700 font-semibold'
                            : 'text-amber-700 font-semibold'
                        }
                      >
                        {isPaid ? 'Ödendi' : 'Bekliyor'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!isPaid ? (
                      <button
                        type="button"
                        onClick={() => startPay(bill)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        Ödendi İşle
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleUnpaid(bill.id)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-medium transition-colors whitespace-nowrap"
                      >
                        Geri Al
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => startEdit(bill)}
                      aria-label="Düzenle"
                      className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(bill.id)}
                      aria-label="Sil"
                      className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Quick Pay Confirmation Box */}
              {isPaying && (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5">
                  <div className="text-xs font-semibold text-emerald-950">
                    {bill.title} ödemesini hesap defterine kaydet:
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-0.5">
                        Ödenen Tutar ({currencySymbol})
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={payAmountInput}
                        onChange={(e) => setPayAmountInput(e.target.value)}
                        className="w-full min-h-[38px] px-2.5 py-1 rounded-lg border border-emerald-300 bg-white text-xs font-mono font-semibold tabular-nums text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-0.5">
                        Ödeyen Aile Üyesi
                      </label>
                      <select
                        value={payMemberId}
                        onChange={(e) => setPayMemberId(e.target.value)}
                        className="w-full min-h-[38px] px-2 py-1 rounded-lg border border-emerald-300 bg-white text-xs text-slate-900"
                      >
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPayingBillId(null)}
                      className="min-h-[36px] px-3 py-1 rounded-lg bg-white text-slate-600 text-xs font-medium border border-slate-200"
                    >
                      Vazgeç
                    </button>
                    <button
                      type="button"
                      onClick={() => confirmPay(bill)}
                      className="min-h-[36px] px-3.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Ödendi İşaretle ve Deftere Ekle</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
