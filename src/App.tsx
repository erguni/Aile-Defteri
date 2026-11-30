import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  PlusCircle,
  BookOpen,
  Search,
  Download,
  ChevronRight,
  Check,
  Settings,
  Edit3,
  Share2,
  Calendar,
  CreditCard,
} from 'lucide-react';
import {
  CategoryMeta,
  Expense,
  ExpenseCategory,
  FamilyMember,
  FamilySettings,
  INITIAL_CATEGORIES,
  INITIAL_EXPENSES,
  INITIAL_FAMILY_MEMBERS,
  INITIAL_FAMILY_SETTINGS,
  INITIAL_PAYMENT_METHODS,
  INITIAL_QUICK_PRESETS,
  INITIAL_RECURRING_BILLS,
  PaymentMethodMeta,
  QuickPreset,
  RecurringBill,
  THEME_OPTIONS,
  formatCurrency,
  formatDateTR,
  formatMonthYearTR,
} from './types';
import { ReceiptScannerPanel } from './components/ReceiptScannerPanel';
import { ManualExpensePanel } from './components/ManualExpensePanel';
import { ExpenseDetailDrawer } from './components/ExpenseDetailDrawer';
import { FamilySettingsPanel } from './components/FamilySettingsPanel';
import { PhoneInstallModal } from './components/PhoneInstallModal';
import { RecurringBillsCard } from './components/RecurringBillsCard';
import { SpendingTrendChart } from './components/SpendingTrendChart';
import { VoiceCommandCard } from './components/VoiceCommandCard';
import { usePWAInstall } from './hooks/usePWAInstall';

type ActiveTab = 'dashboard' | 'scanner' | 'manual' | 'family';

const STORAGE_KEY = 'aile_defteri_state_v2';

interface StoredLedgerState {
  expenses: Expense[];
  members: FamilyMember[];
  categories: CategoryMeta[];
  paymentMethods: PaymentMethodMeta[];
  quickPresets: QuickPreset[];
  recurringBills?: RecurringBill[];
  settings: FamilySettings;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [expenses, setExpenses] = useState<Expense[]>(INITIAL_EXPENSES);
  const [members, setMembers] = useState<FamilyMember[]>(INITIAL_FAMILY_MEMBERS);
  const [categories, setCategories] =
    useState<CategoryMeta[]>(INITIAL_CATEGORIES);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodMeta[]>(
    INITIAL_PAYMENT_METHODS
  );
  const [quickPresets, setQuickPresets] = useState<QuickPreset[]>(
    INITIAL_QUICK_PRESETS
  );
  const [recurringBills, setRecurringBills] = useState<RecurringBill[]>(
    INITIAL_RECURRING_BILLS
  );
  const [settings, setSettings] = useState<FamilySettings>(
    INITIAL_FAMILY_SETTINGS
  );
  const [isLoaded, setIsLoaded] = useState(false);

  // Never auto-open the phone installation modal on startup
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);

  // Clean up any leftover ?install=1 query param from older links/bookmarks
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.location.search.includes('install=')
    ) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // Ledger filtering & search
  const currentYearMonth = useMemo(
    () => new Date().toISOString().slice(0, 7),
    []
  );
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    ExpenseCategory | 'all'
  >('all');
  const [memberFilter, setMemberFilter] = useState<string>('all');
  const [entryFilter, setEntryFilter] = useState<
    'all' | 'photo' | 'manual' | 'voice'
  >('all');

  // Selected expense for detail drawer
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const { isInstallable, isInstalled, isInIframe, isIOS, install } =
    usePWAInstall();

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const applyLoadedState = (
    data: Partial<StoredLedgerState> & { monthlyBudget?: number }
  ) => {
    if (Array.isArray(data.expenses)) {
      setExpenses(data.expenses);
    }
    if (Array.isArray(data.members) && data.members.length > 0) {
      setMembers(data.members);
    }
    if (Array.isArray(data.categories) && data.categories.length > 0) {
      setCategories(data.categories);
    }
    if (Array.isArray(data.paymentMethods) && data.paymentMethods.length > 0) {
      setPaymentMethods(data.paymentMethods);
    }
    if (Array.isArray(data.quickPresets)) {
      setQuickPresets(data.quickPresets);
    }
    if (Array.isArray(data.recurringBills)) {
      setRecurringBills(data.recurringBills);
    }
    if (data.settings && typeof data.settings === 'object') {
      setSettings({
        ...INITIAL_FAMILY_SETTINGS,
        ...data.settings,
      });
    } else if (typeof data.monthlyBudget === 'number') {
      setSettings((prev) => ({ ...prev, monthlyBudget: data.monthlyBudget! }));
    }
  };

  // Load initial state exclusively from this device's private localStorage
  useEffect(() => {
    try {
      const localRaw =
        localStorage.getItem(STORAGE_KEY) ||
        localStorage.getItem('aile_defteri_state_v1');
      if (localRaw) {
        const parsed = JSON.parse(localRaw);
        applyLoadedState(parsed);
      }
    } catch {
      // Ignore storage read errors
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // Persist changes exclusively to this device's private localStorage
  useEffect(() => {
    if (!isLoaded) return;
    const payload: StoredLedgerState & { initialized: boolean } = {
      initialized: true,
      expenses,
      members,
      categories,
      paymentMethods,
      quickPresets,
      recurringBills,
      settings,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    expenses,
    members,
    categories,
    paymentMethods,
    quickPresets,
    recurringBills,
    settings,
    isLoaded,
  ]);

  const handleSaveExpenses = (newItems: Omit<Expense, 'id' | 'createdAt'>[]) => {
    const now = new Date().toISOString();
    const created: Expense[] = newItems.map((item, idx) => ({
      ...item,
      id: `exp-${Date.now()}-${idx}`,
      createdAt: now,
    }));
    setExpenses((prev) => [...created, ...prev]);
    setActiveTab('dashboard');
    showToast(
      created.length === 1
        ? `"${created[0].title}" (${formatCurrency(created[0].amount, settings.currencySymbol)}) hesap defterine eklendi.`
        : `${created.length} adet harcama kalemi hesap defterine eklendi.`
    );
  };

  const handlePayRecurringBill = (
    bill: RecurringBill,
    paidAmount: number,
    memberId: string
  ) => {
    const today = new Date().toISOString().split('T')[0];
    const targetMonth =
      monthFilter !== 'all' ? monthFilter : currentYearMonth;

    setRecurringBills((prev) =>
      prev.map((b) =>
        b.id === bill.id
          ? {
              ...b,
              estimatedAmount: paidAmount,
              lastPaidMonth: targetMonth,
            }
          : b
      )
    );

    const newExpense: Expense = {
      id: `exp-${Date.now()}`,
      title: bill.title,
      amount: paidAmount,
      category: bill.category,
      memberId,
      paymentMethod: bill.paymentMethod,
      date: today,
      createdAt: new Date().toISOString(),
      entryMethod: 'manual',
      note: `${formatMonthYearTR(targetMonth)} dönemi sabit fatura/aidat ödemesi`,
    };

    setExpenses((prev) => [newExpense, ...prev]);
    showToast(
      `"${bill.title}" (${formatCurrency(paidAmount, settings.currencySymbol)}) ödendi olarak işaretlendi ve deftere eklendi.`
    );
  };

  const handleUpdateExpense = (updated: Expense) => {
    setExpenses((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    setSelectedExpense(updated);
    showToast('Harcama kaydı güncellendi.');
  };

  const handleDeleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((item) => item.id !== id));
    showToast('Harcama kaydı silindi.');
  };

  const handleClearAllExpenses = () => {
    setExpenses([]);
    showToast('Tüm harcama kayıtları temizlendi. Defteriniz sıfırlandı.');
  };

  const handleResetToDefaults = () => {
    setExpenses(INITIAL_EXPENSES);
    setMembers(INITIAL_FAMILY_MEMBERS);
    setCategories(INITIAL_CATEGORIES);
    setPaymentMethods(INITIAL_PAYMENT_METHODS);
    setQuickPresets(INITIAL_QUICK_PRESETS);
    setRecurringBills(INITIAL_RECURRING_BILLS);
    setSettings(INITIAL_FAMILY_SETTINGS);
    showToast('Tüm ayarlar ve örnek veriler ilk kurulum haline döndürüldü.');
  };

  const handleExportCSV = () => {
    const headers = [
      'Tarih',
      'Harcama Adi',
      `Tutar (${settings.currencySymbol})`,
      'Kategori',
      'Aile Uyesi',
      'Odeme Yontemi',
      'Giris Turu',
      'Fis No',
      'Not',
    ];
    const rows = expenses.map((exp) => {
      const memberName =
        members.find((m) => m.id === exp.memberId)?.name || exp.memberId;
      const catLabel =
        categories.find((c) => c.id === exp.category)?.label || exp.category;
      const payLabel =
        paymentMethods.find((p) => p.id === exp.paymentMethod)?.label ||
        exp.paymentMethod;
      const methodLabel =
        exp.entryMethod === 'photo'
          ? 'Fotografli Fatura'
          : exp.entryMethod === 'voice'
            ? 'Sesli Komut'
            : 'El Ile Giris';
      return [
        exp.date,
        `"${exp.title.replace(/"/g, '""')}"`,
        exp.amount.toFixed(2),
        `"${catLabel}"`,
        `"${memberName}"`,
        `"${payLabel}"`,
        `"${methodLabel}"`,
        `"${exp.invoiceNumber || ''}"`,
        `"${(exp.note || '').replace(/"/g, '""')}"`,
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `aile-hesap-defteri-${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Hesap defteri Excel (CSV) dosyası olarak indirildi.');
  };

  const handleExportJSON = () => {
    const payload: StoredLedgerState = {
      expenses,
      members,
      categories,
      paymentMethods,
      quickPresets,
      recurringBills,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `aile-defteri-yedek-${new Date().toISOString().split('T')[0]}.json`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Tam yedek (.JSON) dosyası indirildi.');
  };

  const handleImportJSON = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        applyLoadedState(parsed);
        showToast('Yedek dosyası başarıyla yüklendi.');
      } catch {
        showToast('Yedek dosyası okunamadı. Geçerli bir JSON dosyası seçin.');
      }
    };
    reader.readAsText(file);
  };

  // Available months from expenses + current month
  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentYearMonth]);
    for (const exp of expenses) {
      if (exp.date && exp.date.length >= 7) {
        set.add(exp.date.slice(0, 7));
      }
    }
    return Array.from(set).sort().reverse();
  }, [expenses, currentYearMonth]);

  // Period-filtered expenses (by selected month or all)
  const periodExpenses = useMemo(() => {
    if (monthFilter === 'all') return expenses;
    return expenses.filter((exp) => exp.date.startsWith(monthFilter));
  }, [expenses, monthFilter]);

  // Filtered expenses (search + category + member + entryMethod)
  const filteredExpenses = useMemo(() => {
    return periodExpenses.filter((exp) => {
      if (categoryFilter !== 'all' && exp.category !== categoryFilter) {
        return false;
      }
      if (memberFilter !== 'all' && exp.memberId !== memberFilter) {
        return false;
      }
      if (entryFilter !== 'all' && exp.entryMethod !== entryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = exp.title.toLowerCase().includes(q);
        const inNote = exp.note?.toLowerCase().includes(q) || false;
        const inItems =
          exp.items?.some((it) => it.name.toLowerCase().includes(q)) || false;
        return inTitle || inNote || inItems;
      }
      return true;
    });
  }, [periodExpenses, categoryFilter, memberFilter, entryFilter, searchQuery]);

  // Summary metrics for the active period
  const totalSpent = useMemo(
    () => periodExpenses.reduce((sum, item) => sum + item.amount, 0),
    [periodExpenses]
  );

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, item) => sum + item.amount, 0),
    [filteredExpenses]
  );

  const remainingBudget = settings.monthlyBudget - totalSpent;
  const budgetPercent = Math.min(
    100,
    Math.round((totalSpent / Math.max(1, settings.monthlyBudget)) * 100)
  );

  // Category totals
  const categoryBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    for (const exp of periodExpenses) {
      map[exp.category] = (map[exp.category] || 0) + exp.amount;
    }
    return categories
      .map((cat) => ({
        ...cat,
        amount: map[cat.id] || 0,
        percent:
          totalSpent > 0
            ? Math.round(((map[cat.id] || 0) / totalSpent) * 100)
            : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [periodExpenses, categories, totalSpent]);

  // Member totals
  const memberBreakdown = useMemo(() => {
    const map: Record<string, { amount: number; count: number }> = {};
    for (const exp of periodExpenses) {
      if (!map[exp.memberId]) {
        map[exp.memberId] = { amount: 0, count: 0 };
      }
      map[exp.memberId].amount += exp.amount;
      map[exp.memberId].count += 1;
    }
    return members.map((m) => ({
      ...m,
      amount: map[m.id]?.amount || 0,
      count: map[m.id]?.count || 0,
      percent:
        totalSpent > 0
          ? Math.round(((map[m.id]?.amount || 0) / totalSpent) * 100)
          : 0,
    }));
  }, [periodExpenses, members, totalSpent]);

  // Payment method totals (e.g. Kredi Kartı Ekstre Takibi vs Nakit)
  const paymentBreakdown = useMemo(() => {
    const map: Record<string, { amount: number; count: number }> = {};
    for (const exp of periodExpenses) {
      if (!map[exp.paymentMethod]) {
        map[exp.paymentMethod] = { amount: 0, count: 0 };
      }
      map[exp.paymentMethod].amount += exp.amount;
      map[exp.paymentMethod].count += 1;
    }
    return paymentMethods.map((pm) => ({
      ...pm,
      amount: map[pm.id]?.amount || 0,
      count: map[pm.id]?.count || 0,
      percent:
        totalSpent > 0
          ? Math.round(((map[pm.id]?.amount || 0) / totalSpent) * 100)
          : 0,
    }));
  }, [periodExpenses, paymentMethods, totalSpent]);

  // Share WhatsApp Summary of the Family Ledger
  const handleShareWhatsAppSummary = () => {
    const periodLabel =
      monthFilter === 'all' ? 'Tüm Dönemler' : formatMonthYearTR(monthFilter);

    const catLines = categoryBreakdown
      .filter((c) => c.amount > 0)
      .map(
        (c) =>
          `• ${c.label}: ${formatCurrency(c.amount, settings.currencySymbol)}`
      )
      .join('\n');

    const memberLines = memberBreakdown
      .filter((m) => m.amount > 0)
      .map(
        (m) =>
          `• ${m.name}: ${formatCurrency(m.amount, settings.currencySymbol)} (${m.count} kayıt)`
      )
      .join('\n');

    const summaryText = [
      `*${settings.familyName} — ${periodLabel} Hesap Özeti*`,
      `Toplam Harcama: ${formatCurrency(totalSpent, settings.currencySymbol)}`,
      `Kalan Bütçe: ${formatCurrency(remainingBudget, settings.currencySymbol)} (Hedef: ${formatCurrency(settings.monthlyBudget, settings.currencySymbol)})`,
      catLines ? `\n*Kategoriler:*\n${catLines}` : '',
      memberLines ? `\n*Aile Üyeleri:*\n${memberLines}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const waUrl = `https://wa.me/?text=${encodeURIComponent(summaryText)}`;
    if (navigator.share) {
      navigator
        .share({
          title: `${settings.familyName} Hesap Özeti`,
          text: summaryText,
        })
        .catch(() => {});
    } else {
      navigator.clipboard
        ?.writeText(summaryText)
        .then(() => {
          showToast(
            'Aile hesap özeti panoya kopyalandı, WhatsApp veya mesajlara yapıştırabilirsiniz.'
          );
        })
        .catch(() => {});
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const activeBillMonth =
    monthFilter === 'all' ? currentYearMonth : monthFilter;

  return (
    <div
      data-theme={settings.themeId || 'emerald'}
      className="app-canvas min-h-screen flex flex-col text-slate-900 pb-20 md:pb-12"
    >
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-2xs px-4 sm:px-8 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('dashboard');
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          {settings.familyName}
        </a>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a
            href="#ozet"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('dashboard');
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeTab === 'dashboard'
                ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-emerald-600'
                : ''
            }`}
          >
            Hesap Defteri
          </a>
          <a
            href="#fatura-okut"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('scanner');
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeTab === 'scanner'
                ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-emerald-600'
                : ''
            }`}
          >
            Fotoğrafla Fatura Okut
          </a>
          <a
            href="#el-ile-ekle"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('manual');
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeTab === 'manual'
                ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-emerald-600'
                : ''
            }`}
          >
            El İle Harcama Gir
          </a>
          <a
            href="#aile-ayarlar"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('family');
            }}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1 ${
              activeTab === 'family'
                ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-emerald-600'
                : ''
            }`}
          >
            Aile & Ayarlar
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('scanner')}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            + Fatura / Harcama Ekle
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-4 left-4 sm:left-auto sm:w-96 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-xs font-medium">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        {/* Top Action & Summary Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-medium text-slate-500 truncate">
                {monthFilter === 'all'
                  ? 'Toplam Harcama'
                  : `${formatMonthYearTR(monthFilter)} Harcaması`}
              </span>
            </div>
            <span className="mt-1.5 block text-xl sm:text-2xl font-mono font-bold tabular-nums text-slate-900">
              {formatCurrency(totalSpent, settings.currencySymbol)}
            </span>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
              <span>{periodExpenses.length} kayıt</span>
              <span aria-hidden="true">·</span>
              <span>Bütçenin %{budgetPercent}&apos;i</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-medium text-slate-500">
                Kalan Aylık Bütçe
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('family')}
                className="text-[11px] font-medium text-emerald-700 hover:underline whitespace-nowrap shrink-0"
              >
                Düzenle
              </button>
            </div>
            <span
              className={`mt-1.5 block text-xl sm:text-2xl font-mono font-bold tabular-nums ${
                remainingBudget >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {formatCurrency(remainingBudget, settings.currencySymbol)}
            </span>
            <div className="mt-2 w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  remainingBudget >= 0 ? 'bg-emerald-600' : 'bg-rose-600'
                }`}
                style={{ width: `${budgetPercent}%` }}
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-medium text-slate-500">
                Dönem / Ay Seçimi
              </span>
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </div>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="Dönem seçimi"
              className="mt-1.5 w-full min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-semibold text-slate-900"
            >
              <option value="all">Tüm Zamanlar ({expenses.length} kayıt)</option>
              {availableMonths.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMonthYearTR(ym)}
                </option>
              ))}
            </select>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
              <span>Hedef: {formatCurrency(settings.monthlyBudget, settings.currencySymbol)}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">
                Hızlı Harcama Ekle
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('family')}
                className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Settings className="w-3 h-3" />
                <span>Ayarlar</span>
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('scanner')}
                className="min-h-[44px] px-2.5 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Camera className="w-3.5 h-3.5 shrink-0" />
                <span>Fiş Çek</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('manual')}
                className="min-h-[44px] px-2.5 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                <span>El İle Yaz</span>
              </button>
            </div>
          </div>
        </section>

        {/* Quick Background Theme Switcher Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-white/75 backdrop-blur-md border border-slate-200/80 text-xs">
          <span className="font-medium text-slate-600">
            Arka Plan Görünümü:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {THEME_OPTIONS.map((t) => {
              const isSelected = (settings.themeId || 'emerald') === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setSettings((prev) => ({ ...prev, themeId: t.id }));
                    showToast(`Arka plan "${t.name}" olarak değiştirildi.`);
                  }}
                  className={`min-h-[32px] px-3 py-1 rounded-lg font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                    isSelected
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white/90 text-slate-700 hover:bg-white border border-slate-200/80'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                    style={{ background: t.previewBg }}
                  />
                  <span>{t.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active View Switcher */}
        {activeTab === 'scanner' && (
          <ReceiptScannerPanel
            members={members}
            categories={categories}
            paymentMethods={paymentMethods}
            currencySymbol={settings.currencySymbol}
            onSaveExpenses={handleSaveExpenses}
            onSwitchToManual={() => setActiveTab('manual')}
            onOpenSettings={() => setActiveTab('family')}
          />
        )}

        {activeTab === 'manual' && (
          <ManualExpensePanel
            members={members}
            categories={categories}
            paymentMethods={paymentMethods}
            quickPresets={quickPresets}
            quickAmounts={settings.quickAmounts}
            currencySymbol={settings.currencySymbol}
            onSaveExpense={(exp) => handleSaveExpenses([exp])}
            onSwitchToScanner={() => setActiveTab('scanner')}
            onOpenSettings={() => setActiveTab('family')}
          />
        )}

        {activeTab === 'family' && (
          <FamilySettingsPanel
            settings={settings}
            onUpdateSettings={setSettings}
            members={members}
            onUpdateMembers={setMembers}
            categories={categories}
            onUpdateCategories={setCategories}
            paymentMethods={paymentMethods}
            onUpdatePaymentMethods={setPaymentMethods}
            quickPresets={quickPresets}
            onUpdateQuickPresets={setQuickPresets}
            memberBreakdown={memberBreakdown}
            onClearAllExpenses={handleClearAllExpenses}
            onResetToDefaults={handleResetToDefaults}
            onExportCSV={handleExportCSV}
            onExportJSON={handleExportJSON}
            onImportJSON={handleImportJSON}
            isInstallable={isInstallable}
            isInstalled={isInstalled}
            onInstallPWA={() => setIsInstallModalOpen(true)}
            onNotify={showToast}
          />
        )}

        {/* Main Dashboard View: Voice Command + Monthly Trend Chart + Ledger List + Recurring Bills */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Voice Command Bar: Say "Bugün markete 200 lira harcadım" to auto-save */}
            <VoiceCommandCard
              members={members}
              categories={categories}
              paymentMethods={paymentMethods}
              currencySymbol={settings.currencySymbol}
              onAutoSaveExpense={(exp) => handleSaveExpenses([exp])}
            />

            {/* Monthly Spending Trend Line Chart (Recharts) */}
            <SpendingTrendChart
              expenses={expenses}
              selectedMonth={monthFilter}
              currencySymbol={settings.currencySymbol}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left / Center 7 Columns: Interactive Family Expense Ledger */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {settings.ledgerSubtitle}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Kayıtlara dokunarak harcama adını, tutarını, kişisini ve fatura fotoğrafını düzenleyebilirsiniz.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={handleShareWhatsAppSummary}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Özeti Paylaş</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('family')}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Aile & Ayarlar</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Excel</span>
                  </button>
                </div>
              </div>

              {/* Search and Filters */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Harcama adı, fatura kurumu veya fiş ürünü ara..."
                      className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <select
                    value={memberFilter}
                    onChange={(e) => setMemberFilter(e.target.value)}
                    aria-label="Aile üyesine göre filtrele"
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700"
                  >
                    <option value="all">Tüm Aile Üyeleri</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={entryFilter}
                    onChange={(e) =>
                      setEntryFilter(
                        e.target.value as 'all' | 'photo' | 'manual' | 'voice'
                      )
                    }
                    aria-label="Giriş türüne göre filtrele"
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700"
                  >
                    <option value="all">Tüm Girişler</option>
                    <option value="photo">Fotoğraflı Fiş</option>
                    <option value="voice">Sesli Komut</option>
                    <option value="manual">El İle Giriş</option>
                  </select>
                </div>

                {/* Interactive Segmented Category Filter Controls */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('all')}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      categoryFilter === 'all'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Tümü ({periodExpenses.length})
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        categoryFilter === cat.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              {/* Expense Rows List (Zero-Pill Metadata Discipline) */}
              {filteredExpenses.length === 0 ? (
                <div className="py-12 px-4 text-center border border-dashed border-slate-200 rounded-2xl">
                  <p className="text-sm font-medium text-slate-700">
                    Seçili kriterlere uygun harcama kaydı bulunmuyor.
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Yeni bir harcama eklemek için fatura fotoğrafı çekebilir veya el ile giriş yapabilirsiniz.
                  </p>
                  <div className="mt-4 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('scanner')}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      Fotoğrafla Fatura Ekle
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('manual')}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      El İle Harcama Yaz
                    </button>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredExpenses.map((expense) => {
                    const cat = categories.find(
                      (c) => c.id === expense.category
                    ) || {
                      id: expense.category,
                      label: expense.category,
                      shortLabel: expense.category,
                    };
                    const memberName =
                      members.find((m) => m.id === expense.memberId)?.name ||
                      'Aile Üyesi';
                    const paymentLabel =
                      paymentMethods.find((p) => p.id === expense.paymentMethod)
                        ?.label || expense.paymentMethod;

                    return (
                      <button
                        key={expense.id}
                        type="button"
                        onClick={() => setSelectedExpense(expense)}
                        className="w-full py-4 px-2 hover:bg-slate-50 transition-colors flex items-center justify-between gap-4 text-left rounded-xl group"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-sm sm:text-base font-semibold text-slate-900 truncate group-hover:text-emerald-800 transition-colors">
                            {expense.title}
                          </div>

                          {/* Clean unboxed metadata with typographic separators */}
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                            <span className="font-medium text-slate-700">
                              {cat.label}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{memberName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDateTR(expense.date)}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {expense.entryMethod === 'photo'
                                ? 'Fotoğraflı Fatura'
                                : expense.entryMethod === 'voice'
                                  ? 'Sesli Komut'
                                  : 'El İle Giriş'}
                            </span>
                            {expense.items && expense.items.length > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{expense.items.length} kalem</span>
                              </>
                            )}
                          </div>

                          {expense.note && (
                            <p className="mt-1 text-xs text-slate-500 truncate">
                              {expense.note}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right">
                            <div className="text-base sm:text-lg font-mono font-bold tabular-nums text-slate-900">
                              {formatCurrency(
                                expense.amount,
                                settings.currencySymbol
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {paymentLabel} · Düzenle
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Filtered Subtotal Footer */}
              {filteredExpenses.length > 0 && (
                <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                  <span>
                    Listelenen {filteredExpenses.length} harcamanın toplamı
                  </span>
                  <span className="text-base font-mono font-bold tabular-nums text-slate-900">
                    {formatCurrency(filteredTotal, settings.currencySymbol)}
                  </span>
                </div>
              )}
            </div>

            {/* Right 5 Columns: Recurring Bills + Member/Category/Payment Breakdown */}
            <div className="lg:col-span-5 space-y-6">
              {/* 1. Monthly Recurring Bills & Dues Tracker */}
              <RecurringBillsCard
                bills={recurringBills}
                onUpdateBills={setRecurringBills}
                currentMonth={activeBillMonth}
                members={members}
                categories={categories}
                paymentMethods={paymentMethods}
                currencySymbol={settings.currencySymbol}
                onPayBill={handlePayRecurringBill}
              />

              {/* 2. Family Member Summary & Per-Person Balance */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-900">
                    Aile Üyeleri Harcama Payları
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('family')}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    İsimleri Değiştir / Ekle
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {memberBreakdown.map((m) => (
                    <div
                      key={m.id}
                      className="py-2.5 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-medium text-slate-800 block">
                          {m.name}
                        </span>
                        <span className="text-slate-400">
                          {m.role} · {m.count} harcama · %{m.percent}
                        </span>
                      </div>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 text-sm">
                        {formatCurrency(m.amount, settings.currencySymbol)}
                      </span>
                    </div>
                  ))}
                </div>

                {members.length > 1 && totalSpent > 0 && (
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>Kişi başı ortalama ({members.length} üye):</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-800">
                      {formatCurrency(
                        totalSpent / members.length,
                        settings.currencySymbol
                      )}
                    </span>
                  </div>
                )}
              </div>

              {/* 3. Category Distribution */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-slate-900">
                    Kategorilere Göre Hesap
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('family')}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Kategorileri Düzenle
                  </button>
                </div>

                <div className="space-y-3.5">
                  {categoryBreakdown.map((cat) => (
                    <div key={cat.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">
                          {cat.label}
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-slate-900">
                          {formatCurrency(cat.amount, settings.currencySymbol)}{' '}
                          <span className="text-slate-400 font-normal">
                            (%{cat.percent})
                          </span>
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${cat.barColor}`}
                          style={{
                            width: `${Math.max(cat.amount > 0 ? 4 : 0, cat.percent)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4. Payment Methods Summary (Credit Card Statement vs Cash vs Bank) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-slate-500" />
                    <h3 className="text-base font-semibold text-slate-900">
                      Kart & Ödeme Yöntemi Özeti
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('family')}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Düzenle
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {paymentBreakdown.map((pm) => (
                    <div
                      key={pm.id}
                      className="py-2.5 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-medium text-slate-800 block">
                          {pm.label}
                        </span>
                        <span className="text-slate-400">
                          {pm.count} işlem · %{pm.percent}
                        </span>
                      </div>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 text-sm">
                        {formatCurrency(pm.amount, settings.currencySymbol)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          </div>
        )}
      </main>

      {/* Expense Details & Receipt Viewer Drawer */}
      <ExpenseDetailDrawer
        expense={selectedExpense}
        members={members}
        categories={categories}
        paymentMethods={paymentMethods}
        currencySymbol={settings.currencySymbol}
        onClose={() => setSelectedExpense(null)}
        onUpdate={handleUpdateExpense}
        onDelete={handleDeleteExpense}
      />

      {/* Interactive Phone Installation Modal (Only opens when explicitly requested from Settings) */}
      <PhoneInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        familyName={settings.familyName}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isInIframe={isInIframe}
        isIOS={isIOS}
        onTriggerInstall={install}
        onNotify={showToast}
      />

      {/* Mobile Fixed Bottom Navigation Bar (Clean 4-Tab Thumb Ergonomics) */}
      <nav
        aria-label="Mobil Alt Menü"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 items-center h-16 px-2"
      >
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors ${
            activeTab === 'dashboard'
              ? 'text-emerald-700 font-semibold'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-5 h-5" />
          <span className="text-[11px] tracking-tight mt-1 whitespace-nowrap">
            Defter
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('scanner')}
          className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors ${
            activeTab === 'scanner'
              ? 'text-emerald-700 font-semibold'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Camera className="w-5 h-5" />
          <span className="text-[11px] tracking-tight mt-1 whitespace-nowrap">
            Fatura Çek
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('manual')}
          className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors ${
            activeTab === 'manual'
              ? 'text-emerald-700 font-semibold'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <PlusCircle className="w-5 h-5" />
          <span className="text-[11px] tracking-tight mt-1 whitespace-nowrap">
            El İle Gir
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('family')}
          className={`min-h-[48px] flex flex-col items-center justify-center rounded-xl transition-colors ${
            activeTab === 'family'
              ? 'text-emerald-700 font-semibold'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <Settings className="w-5 h-5" />
          <span className="text-[11px] tracking-tight mt-1 whitespace-nowrap">
            Aile & Ayarlar
          </span>
        </button>
      </nav>
    </div>
  );
}
