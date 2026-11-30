export type ExpenseCategory = string;

export type PaymentMethod = string;

export interface ExpenseItem {
  name: string;
  quantity: number;
  price: number;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  memberId: string;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  createdAt: string;
  entryMethod: 'manual' | 'photo' | 'voice';
  note?: string;
  invoiceNumber?: string;
  items?: ExpenseItem[];
  receiptImage?: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  role: string;
}

export interface CategoryMeta {
  id: string;
  label: string;
  shortLabel: string;
  colorClass: string;
  barColor: string;
}

export interface PaymentMethodMeta {
  id: string;
  label: string;
}

export interface QuickPreset {
  id: string;
  title: string;
  category: string;
  payment: string;
}

export interface RecurringBill {
  id: string;
  title: string;
  estimatedAmount: number;
  dueDay: number; // 1..31
  category: string;
  paymentMethod: string;
  lastPaidMonth?: string; // YYYY-MM (e.g. '2026-10')
}

export type AppThemeId = 'emerald' | 'ocean' | 'sunset' | 'royal' | 'warm-paper';

export interface FamilySettings {
  familyName: string;
  ledgerSubtitle: string;
  currencySymbol: string;
  monthlyBudget: number;
  quickAmounts: number[];
  themeId?: AppThemeId;
}

export const THEME_OPTIONS: Array<{
  id: AppThemeId;
  name: string;
  subtitle: string;
  previewBg: string;
  previewAccent: string;
}> = [
  {
    id: 'emerald',
    name: 'Zümrüt & Sıcak Krem',
    subtitle: 'Ferah zümrüt yeşili ışık geçişli sıcak krem arka plan',
    previewBg: 'linear-gradient(135deg, #ecfdf5 0%, #f5f3ef 50%, #fef3c7 100%)',
    previewAccent: '#059669',
  },
  {
    id: 'ocean',
    name: 'Boğaziçi Mavisi',
    subtitle: 'Ferah deniz ve gökyüzü mavisi yumuşak arka plan',
    previewBg: 'linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 50%, #ccfbf1 100%)',
    previewAccent: '#0284c7',
  },
  {
    id: 'sunset',
    name: 'Sıcak Kehribar & Kum',
    subtitle: 'Güneşli kum beji ve sıcak kehribar tonları',
    previewBg: 'linear-gradient(135deg, #fef3c7 0%, #fffbeb 50%, #ffedd5 100%)',
    previewAccent: '#d97706',
  },
  {
    id: 'royal',
    name: 'İndigo & İnci',
    subtitle: 'Modern çivit mavisi ve yumuşak inci beyazı',
    previewBg: 'linear-gradient(135deg, #e0e7ff 0%, #f8fafc 50%, #ede9fe 100%)',
    previewAccent: '#4f46e5',
  },
  {
    id: 'warm-paper',
    name: 'Klasik Defter Yaprağı',
    subtitle: 'Göz yormayan sıcak fildişi hesap defteri dokusu',
    previewBg: 'linear-gradient(135deg, #f5f0e6 0%, #faf8f5 50%, #ede6d6 100%)',
    previewAccent: '#0f172a',
  },
];

export interface ScannedReceiptResult {
  merchantOrTitle: string;
  totalAmount: number;
  date: string;
  category: string;
  paymentMethod: string;
  invoiceNumber?: string;
  summaryNote: string;
  items: ExpenseItem[];
}

export const COLOR_OPTIONS: Array<{
  name: string;
  colorClass: string;
  barColor: string;
}> = [
  {
    name: 'Zümrüt Yeşili',
    colorClass: 'text-emerald-700 bg-emerald-50',
    barColor: 'bg-emerald-600',
  },
  {
    name: 'Okyanus Mavisi',
    colorClass: 'text-blue-700 bg-blue-50',
    barColor: 'bg-blue-600',
  },
  {
    name: 'Kehribar Sarısı',
    colorClass: 'text-amber-700 bg-amber-50',
    barColor: 'bg-amber-600',
  },
  {
    name: 'Çivit Mavisi',
    colorClass: 'text-indigo-700 bg-indigo-50',
    barColor: 'bg-indigo-600',
  },
  {
    name: 'Mor',
    colorClass: 'text-purple-700 bg-purple-50',
    barColor: 'bg-purple-600',
  },
  {
    name: 'Gül Kırmızısı',
    colorClass: 'text-rose-700 bg-rose-50',
    barColor: 'bg-rose-600',
  },
  {
    name: 'Camgöbeği',
    colorClass: 'text-cyan-700 bg-cyan-50',
    barColor: 'bg-cyan-600',
  },
  {
    name: 'Koyu Gri',
    colorClass: 'text-slate-700 bg-slate-100',
    barColor: 'bg-slate-600',
  },
];

export const INITIAL_CATEGORIES: CategoryMeta[] = [
  {
    id: 'market',
    label: 'Market & Gıda',
    shortLabel: 'Market',
    colorClass: 'text-emerald-700 bg-emerald-50',
    barColor: 'bg-emerald-600',
  },
  {
    id: 'fatura',
    label: 'Fatura & Aidat',
    shortLabel: 'Fatura',
    colorClass: 'text-blue-700 bg-blue-50',
    barColor: 'bg-blue-600',
  },
  {
    id: 'ev',
    label: 'Ev & Mutfak',
    shortLabel: 'Ev',
    colorClass: 'text-amber-700 bg-amber-50',
    barColor: 'bg-amber-600',
  },
  {
    id: 'ulasim',
    label: 'Ulaşım & Yakıt',
    shortLabel: 'Ulaşım',
    colorClass: 'text-indigo-700 bg-indigo-50',
    barColor: 'bg-indigo-600',
  },
  {
    id: 'egitim',
    label: 'Eğitim & Çocuk',
    shortLabel: 'Eğitim',
    colorClass: 'text-purple-700 bg-purple-50',
    barColor: 'bg-purple-600',
  },
  {
    id: 'saglik',
    label: 'Sağlık & Eczane',
    shortLabel: 'Sağlık',
    colorClass: 'text-rose-700 bg-rose-50',
    barColor: 'bg-rose-600',
  },
  {
    id: 'diger',
    label: 'Diğer Harcamalar',
    shortLabel: 'Diğer',
    colorClass: 'text-slate-700 bg-slate-100',
    barColor: 'bg-slate-600',
  },
];

export const INITIAL_PAYMENT_METHODS: PaymentMethodMeta[] = [
  { id: 'kart', label: 'Kredi / Banka Kartı' },
  { id: 'nakit', label: 'Nakit' },
  { id: 'havale', label: 'EFT / Otomatik Ödeme' },
];

export const INITIAL_QUICK_PRESETS: QuickPreset[] = [
  { id: 'p-1', title: 'Market Alışverişi', category: 'market', payment: 'kart' },
  { id: 'p-2', title: 'Fırın & Ekmek', category: 'market', payment: 'nakit' },
  { id: 'p-3', title: 'Semt Pazarı Alışverişi', category: 'market', payment: 'nakit' },
  { id: 'p-4', title: 'Elektrik Faturası', category: 'fatura', payment: 'havale' },
  { id: 'p-5', title: 'Su Faturası', category: 'fatura', payment: 'havale' },
  { id: 'p-6', title: 'Doğalgaz Faturası', category: 'fatura', payment: 'havale' },
  { id: 'p-7', title: 'İnternet & Telefon Faturası', category: 'fatura', payment: 'kart' },
  { id: 'p-8', title: 'Apartman Aidatı', category: 'fatura', payment: 'havale' },
  { id: 'p-9', title: 'Akaryakıt / Ulaşım', category: 'ulasim', payment: 'kart' },
  { id: 'p-10', title: 'Okul & Kırtasiye', category: 'egitim', payment: 'kart' },
  { id: 'p-11', title: 'Eczane / Sağlık', category: 'saglik', payment: 'kart' },
];

export const INITIAL_RECURRING_BILLS: RecurringBill[] = [
  {
    id: 'bill-1',
    title: 'Elektrik Faturası',
    estimatedAmount: 685,
    dueDay: 15,
    category: 'fatura',
    paymentMethod: 'havale',
  },
  {
    id: 'bill-2',
    title: 'Su Faturası',
    estimatedAmount: 392,
    dueDay: 18,
    category: 'fatura',
    paymentMethod: 'kart',
  },
  {
    id: 'bill-3',
    title: 'Doğalgaz Faturası',
    estimatedAmount: 950,
    dueDay: 22,
    category: 'fatura',
    paymentMethod: 'havale',
  },
  {
    id: 'bill-4',
    title: 'Ev İnterneti & Telefon',
    estimatedAmount: 490,
    dueDay: 25,
    category: 'fatura',
    paymentMethod: 'kart',
  },
  {
    id: 'bill-5',
    title: 'Apartman Aidatı',
    estimatedAmount: 1200,
    dueDay: 5,
    category: 'fatura',
    paymentMethod: 'havale',
  },
];

export const INITIAL_FAMILY_SETTINGS: FamilySettings = {
  familyName: 'AileDefteri',
  ledgerSubtitle: 'Aile İçi Hesap ve Harcama Defteri',
  currencySymbol: '₺',
  monthlyBudget: 25000,
  quickAmounts: [50, 100, 250, 500, 1000],
  themeId: 'emerald',
};

export const INITIAL_FAMILY_MEMBERS: FamilyMember[] = [
  { id: 'anne', name: 'Anne', role: 'Ebeveyn' },
  { id: 'baba', name: 'Baba', role: 'Ebeveyn' },
  { id: 'ortak', name: 'Ortak Ev Hesabı', role: 'Aile Bütçesi' },
  { id: 'cocuk', name: 'Çocuk', role: 'Aile Üyesi' },
];

export const INITIAL_EXPENSES: Expense[] = [];

export function formatCurrency(amount: number, symbol = '₺'): string {
  const formattedNumber = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${symbol}${formattedNumber}`;
}

export function formatDateTR(dateStr: string): string {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    if (!year || !month || !day) return dateStr;
    const date = new Date(year, month - 1, day);
    return new Intl.DateTimeFormat('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return dateStr;
  }
}

export function formatMonthYearTR(yearMonth: string): string {
  try {
    const [year, month] = yearMonth.split('-').map(Number);
    if (!year || !month) return yearMonth;
    const date = new Date(year, month - 1, 1);
    return new Intl.DateTimeFormat('tr-TR', {
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return yearMonth;
  }
}
