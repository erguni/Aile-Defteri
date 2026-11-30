import React, { useRef, useState } from 'react';
import {
  Check,
  Edit3,
  Plus,
  Trash2,
  UserPlus,
  Download,
  Upload,
  Smartphone,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  AppThemeId,
  CategoryMeta,
  COLOR_OPTIONS,
  FamilyMember,
  FamilySettings,
  PaymentMethodMeta,
  QuickPreset,
  THEME_OPTIONS,
  formatCurrency,
} from '../types';

interface FamilySettingsPanelProps {
  settings: FamilySettings;
  onUpdateSettings: (next: FamilySettings) => void;
  members: FamilyMember[];
  onUpdateMembers: (next: FamilyMember[]) => void;
  categories: CategoryMeta[];
  onUpdateCategories: (next: CategoryMeta[]) => void;
  paymentMethods: PaymentMethodMeta[];
  onUpdatePaymentMethods: (next: PaymentMethodMeta[]) => void;
  quickPresets: QuickPreset[];
  onUpdateQuickPresets: (next: QuickPreset[]) => void;
  memberBreakdown: Array<
    FamilyMember & { amount: number; count: number; percent: number }
  >;
  onClearAllExpenses: () => void;
  onResetToDefaults: () => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstallPWA: () => void;
  onNotify: (msg: string) => void;
}

export const FamilySettingsPanel: React.FC<FamilySettingsPanelProps> = ({
  settings,
  onUpdateSettings,
  members,
  onUpdateMembers,
  categories,
  onUpdateCategories,
  paymentMethods,
  onUpdatePaymentMethods,
  quickPresets,
  onUpdateQuickPresets,
  memberBreakdown,
  onClearAllExpenses,
  onResetToDefaults,
  onExportCSV,
  onExportJSON,
  onImportJSON,
  isInstallable,
  isInstalled,
  onInstallPWA,
  onNotify,
}) => {
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  // 1. General Family & Budget Form State
  const [familyName, setFamilyName] = useState(settings.familyName);
  const [ledgerSubtitle, setLedgerSubtitle] = useState(settings.ledgerSubtitle);
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol);
  const [monthlyBudget, setMonthlyBudget] = useState(
    String(settings.monthlyBudget)
  );
  const [quickAmountsStr, setQuickAmountsStr] = useState(
    settings.quickAmounts.join(', ')
  );

  // 2. Family Member Editing State
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editMemberName, setEditMemberName] = useState('');
  const [editMemberRole, setEditMemberRole] = useState('');
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState('Aile Üyesi');

  // 3. Category Editing State
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null
  );
  const [editCatLabel, setEditCatLabel] = useState('');
  const [editCatShort, setEditCatShort] = useState('');
  const [editCatColorIdx, setEditCatColorIdx] = useState(0);

  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatShort, setNewCatShort] = useState('');
  const [newCatColorIdx, setNewCatColorIdx] = useState(0);

  // 4. Payment Method Editing State
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [editPaymentLabel, setEditPaymentLabel] = useState('');
  const [newPaymentLabel, setNewPaymentLabel] = useState('');

  // 5. Quick Presets Editing State
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editPresetTitle, setEditPresetTitle] = useState('');
  const [editPresetCategory, setEditPresetCategory] = useState(
    categories[0]?.id || 'market'
  );
  const [editPresetPayment, setEditPresetPayment] = useState(
    paymentMethods[0]?.id || 'kart'
  );

  const [newPresetTitle, setNewPresetTitle] = useState('');
  const [newPresetCategory, setNewPresetCategory] = useState(
    categories[0]?.id || 'market'
  );
  const [newPresetPayment, setNewPresetPayment] = useState(
    paymentMethods[0]?.id || 'kart'
  );

  // 6. Confirmations for destructive actions
  const [confirmClearExpenses, setConfirmClearExpenses] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [showAndroidGuide, setShowAndroidGuide] = useState(false);

  // Save General Family Settings
  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedBudget = parseFloat(monthlyBudget.replace(',', '.')) || 25000;
    const parsedQuickAmounts = quickAmountsStr
      .split(',')
      .map((s) => parseFloat(s.trim()))
      .filter((n) => !Number.isNaN(n) && n > 0);

    onUpdateSettings({
      ...settings,
      familyName: familyName.trim() || 'AileDefteri',
      ledgerSubtitle:
        ledgerSubtitle.trim() || 'Aile İçi Hesap ve Harcama Defteri',
      currencySymbol: currencySymbol.trim() || '₺',
      monthlyBudget: parsedBudget,
      quickAmounts:
        parsedQuickAmounts.length > 0
          ? parsedQuickAmounts
          : [50, 100, 250, 500, 1000],
    });
    onNotify('Aile bilgileri, bütçe ve para birimi kaydedildi.');
  };

  const handleSelectTheme = (themeId: AppThemeId, themeName: string) => {
    onUpdateSettings({
      ...settings,
      themeId,
    });
    onNotify(`Arka plan teması "${themeName}" olarak değiştirildi.`);
  };

  // Member Handlers
  const startEditMember = (m: FamilyMember) => {
    setEditingMemberId(m.id);
    setEditMemberName(m.name);
    setEditMemberRole(m.role);
  };

  const saveEditMember = (id: string) => {
    if (!editMemberName.trim()) return;
    onUpdateMembers(
      members.map((m) =>
        m.id === id
          ? {
              ...m,
              name: editMemberName.trim(),
              role: editMemberRole.trim() || 'Aile Üyesi',
            }
          : m
      )
    );
    setEditingMemberId(null);
    onNotify('Aile üyesi bilgileri güncellendi.');
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    const id = `uye-${Date.now()}`;
    onUpdateMembers([
      ...members,
      {
        id,
        name: newMemberName.trim(),
        role: newMemberRole.trim() || 'Aile Üyesi',
      },
    ]);
    setNewMemberName('');
    setNewMemberRole('Aile Üyesi');
    onNotify(`${newMemberName.trim()} aile listesine eklendi.`);
  };

  const handleDeleteMember = (id: string) => {
    if (members.length <= 1) {
      onNotify('En az bir aile üyesi kalmalıdır.');
      return;
    }
    onUpdateMembers(members.filter((m) => m.id !== id));
    onNotify('Aile üyesi silindi.');
  };

  // Category Handlers
  const startEditCategory = (cat: CategoryMeta) => {
    setEditingCategoryId(cat.id);
    setEditCatLabel(cat.label);
    setEditCatShort(cat.shortLabel);
    const idx = COLOR_OPTIONS.findIndex((c) => c.barColor === cat.barColor);
    setEditCatColorIdx(idx >= 0 ? idx : 0);
  };

  const saveEditCategory = (id: string) => {
    if (!editCatLabel.trim()) return;
    const chosenColor = COLOR_OPTIONS[editCatColorIdx] || COLOR_OPTIONS[0];
    onUpdateCategories(
      categories.map((c) =>
        c.id === id
          ? {
              ...c,
              label: editCatLabel.trim(),
              shortLabel:
                editCatShort.trim() || editCatLabel.trim().split(' ')[0],
              colorClass: chosenColor.colorClass,
              barColor: chosenColor.barColor,
            }
          : c
      )
    );
    setEditingCategoryId(null);
    onNotify('Kategori güncellendi.');
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatLabel.trim()) return;
    const chosenColor = COLOR_OPTIONS[newCatColorIdx] || COLOR_OPTIONS[0];
    const id = `kat-${Date.now()}`;
    onUpdateCategories([
      ...categories,
      {
        id,
        label: newCatLabel.trim(),
        shortLabel: newCatShort.trim() || newCatLabel.trim().split(' ')[0],
        colorClass: chosenColor.colorClass,
        barColor: chosenColor.barColor,
      },
    ]);
    setNewCatLabel('');
    setNewCatShort('');
    onNotify(`"${newCatLabel.trim()}" kategorisi eklendi.`);
  };

  const handleDeleteCategory = (id: string) => {
    if (categories.length <= 1) {
      onNotify('En az bir kategori bulunmalıdır.');
      return;
    }
    onUpdateCategories(categories.filter((c) => c.id !== id));
    onNotify('Kategori silindi.');
  };

  // Payment Method Handlers
  const startEditPayment = (pm: PaymentMethodMeta) => {
    setEditingPaymentId(pm.id);
    setEditPaymentLabel(pm.label);
  };

  const saveEditPayment = (id: string) => {
    if (!editPaymentLabel.trim()) return;
    onUpdatePaymentMethods(
      paymentMethods.map((p) =>
        p.id === id ? { ...p, label: editPaymentLabel.trim() } : p
      )
    );
    setEditingPaymentId(null);
    onNotify('Ödeme yöntemi güncellendi.');
  };

  const handleAddPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPaymentLabel.trim()) return;
    const id = `odeme-${Date.now()}`;
    onUpdatePaymentMethods([
      ...paymentMethods,
      { id, label: newPaymentLabel.trim() },
    ]);
    setNewPaymentLabel('');
    onNotify(`"${newPaymentLabel.trim()}" ödeme yöntemi eklendi.`);
  };

  const handleDeletePayment = (id: string) => {
    if (paymentMethods.length <= 1) {
      onNotify('En az bir ödeme yöntemi bulunmalıdır.');
      return;
    }
    onUpdatePaymentMethods(paymentMethods.filter((p) => p.id !== id));
    onNotify('Ödeme yöntemi silindi.');
  };

  // Quick Presets Handlers
  const startEditPreset = (pr: QuickPreset) => {
    setEditingPresetId(pr.id);
    setEditPresetTitle(pr.title);
    setEditPresetCategory(pr.category);
    setEditPresetPayment(pr.payment);
  };

  const saveEditPreset = (id: string) => {
    if (!editPresetTitle.trim()) return;
    onUpdateQuickPresets(
      quickPresets.map((p) =>
        p.id === id
          ? {
              ...p,
              title: editPresetTitle.trim(),
              category: editPresetCategory,
              payment: editPresetPayment,
            }
          : p
      )
    );
    setEditingPresetId(null);
    onNotify('Hızlı harcama kalıbı güncellendi.');
  };

  const handleAddPreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPresetTitle.trim()) return;
    const id = `preset-${Date.now()}`;
    onUpdateQuickPresets([
      ...quickPresets,
      {
        id,
        title: newPresetTitle.trim(),
        category: newPresetCategory,
        payment: newPresetPayment,
      },
    ]);
    setNewPresetTitle('');
    onNotify(`"${newPresetTitle.trim()}" hızlı seçim kalıbı eklendi.`);
  };

  const handleDeletePreset = (id: string) => {
    onUpdateQuickPresets(quickPresets.filter((p) => p.id !== id));
    onNotify('Hızlı harcama kalıbı silindi.');
  };

  return (
    <div className="space-y-6">
      {/* Theme & Background Selector Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="pb-3 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">
            Arka Plan & Görünüm Teması
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Uygulamanın arka plan dokusunu ve renk atmosferini tek dokunuşla değiştirebilirsiniz.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {THEME_OPTIONS.map((t) => {
            const isSelected = (settings.themeId || 'emerald') === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTheme(t.id, t.name)}
                className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? 'border-slate-900 ring-2 ring-slate-900/15 bg-slate-50/80'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div
                  className="w-full h-11 rounded-lg border border-black/5 flex items-center justify-end px-2.5"
                  style={{ background: t.previewBg }}
                >
                  {isSelected && (
                    <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-xs font-semibold text-slate-900 block">
                    {t.name}
                  </span>
                  <span className="text-[11px] text-slate-500 leading-snug block mt-0.5">
                    {t.subtitle}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 1: Family Name, Budget & Currency */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">
            1. Aile Bilgileri, Defter Başlığı ve Bütçe Ayarları
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Uygulamanın adını (örn: Yılmaz Ailesi), aylık hedef bütçenizi, para birimini ve hızlı tutar butonlarını dilediğiniz gibi değiştirin.
          </p>
        </div>

        <form onSubmit={handleSaveGeneral} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Aile / Uygulama Adı
              </label>
              <input
                type="text"
                required
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                placeholder="Örn: Yılmaz Ailesi"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Defter Alt Başlığı
              </label>
              <input
                type="text"
                value={ledgerSubtitle}
                onChange={(e) => setLedgerSubtitle(e.target.value)}
                placeholder="Örn: Ev ve Mutfak Hesap Defteri"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Aylık Hedef Bütçe
              </label>
              <input
                type="number"
                step="100"
                min="0"
                required
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono font-semibold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Para Birimi Sembolü
              </label>
              <input
                type="text"
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                placeholder="₺, €, $ vb."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-8">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                El İle Girişteki Hızlı Tutar Ekleme Butonları (Virgülle ayırın)
              </label>
              <input
                type="text"
                value={quickAmountsStr}
                onChange={(e) => setQuickAmountsStr(e.target.value)}
                placeholder="50, 100, 250, 500, 1000"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div className="sm:col-span-4">
              <button
                type="submit"
                className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Aile ve Bütçe Bilgilerini Kaydet</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Section 2: Family Members (Inline Edit, Add, Delete) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">
            2. Aile Üyelerini Düzenle / Ekle / Sil
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Mevcut aile üyelerinin isimlerini ve rollerini değiştirmek için yanlarındaki <strong>Düzenle</strong> butonuna dokunun veya yeni birey ekleyin.
          </p>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {memberBreakdown.map((m) => {
            const isEditing = editingMemberId === m.id;
            return (
              <div
                key={m.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
              >
                {isEditing ? (
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] text-slate-500 mb-0.5">
                        Üye Adı
                      </label>
                      <input
                        type="text"
                        value={editMemberName}
                        onChange={(e) => setEditMemberName(e.target.value)}
                        placeholder="Örn: Ahmet (Baba)"
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] text-slate-500 mb-0.5">
                        Rolü / Açıklama
                      </label>
                      <input
                        type="text"
                        value={editMemberRole}
                        onChange={(e) => setEditMemberRole(e.target.value)}
                        placeholder="Örn: Ebeveyn"
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 text-sm text-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-3 flex items-end gap-2 pt-3 sm:pt-0">
                      <button
                        type="button"
                        onClick={() => saveEditMember(m.id)}
                        className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 flex items-center justify-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Kaydet</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingMemberId(null)}
                        className="min-h-[40px] px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200"
                      >
                        İptal
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {m.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                        <span>{m.role}</span>
                        <span aria-hidden="true">·</span>
                        <span>{m.count} harcama kaydı</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Toplam:{' '}
                          <strong className="font-mono tabular-nums text-slate-800">
                            {formatCurrency(m.amount, settings.currencySymbol)}
                          </strong>{' '}
                          (%{m.percent})
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => startEditMember(m)}
                        className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>İsmi / Rolü Değiştir</span>
                      </button>
                      {members.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteMember(m.id)}
                          aria-label={`${m.name} sil`}
                          className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Add New Member Form */}
        <form
          onSubmit={handleAddMember}
          className="pt-2 grid grid-cols-1 sm:grid-cols-12 gap-3"
        >
          <div className="sm:col-span-5">
            <input
              type="text"
              required
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              placeholder="Yeni aile üyesi adı (örn: Mustafa - Baba)"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
            />
          </div>
          <div className="sm:col-span-4">
            <input
              type="text"
              value={newMemberRole}
              onChange={(e) => setNewMemberRole(e.target.value)}
              placeholder="Rolü (örn: Ebeveyn, Çocuk, Ortak)"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>Yeni Aile Üyesi Ekle</span>
            </button>
          </div>
        </form>
      </div>

      {/* Section 3: Categories & Payment Methods Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Categories Customization */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-lg font-semibold text-slate-900">
              3. Harcama Kategorilerini Özelleştir
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Kategorilerin isimlerini ve renklerini değiştirebilir veya kendi ailenize özel yeni kategori (Kira, Taksit, Pazar vb.) ekleyebilirsiniz.
            </p>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {categories.map((cat) => {
              const isEditing = editingCategoryId === cat.id;
              return (
                <div
                  key={cat.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                >
                  {isEditing ? (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={editCatLabel}
                        onChange={(e) => setEditCatLabel(e.target.value)}
                        placeholder="Kategori adı"
                        className="sm:col-span-4 min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-medium"
                      />
                      <input
                        type="text"
                        value={editCatShort}
                        onChange={(e) => setEditCatShort(e.target.value)}
                        placeholder="Kısa ad"
                        className="sm:col-span-3 min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                      />
                      <select
                        value={editCatColorIdx}
                        onChange={(e) =>
                          setEditCatColorIdx(Number(e.target.value))
                        }
                        className="sm:col-span-3 min-h-[38px] px-2 py-1 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        {COLOR_OPTIONS.map((c, idx) => (
                          <option key={c.name} value={idx}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <div className="sm:col-span-2 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => saveEditCategory(cat.id)}
                          className="min-h-[38px] px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                        >
                          Kaydet
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCategoryId(null)}
                          className="min-h-[38px] px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-3 h-3 rounded-sm shrink-0 ${cat.barColor}`}
                        />
                        <div>
                          <span className="text-sm font-medium text-slate-900">
                            {cat.label}
                          </span>
                          <span className="text-xs text-slate-400 ml-2">
                            (Kısa: {cat.shortLabel})
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => startEditCategory(cat)}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Düzenle</span>
                        </button>
                        {categories.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat.id)}
                            aria-label={`${cat.label} sil`}
                            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddCategory}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2"
          >
            <input
              type="text"
              required
              value={newCatLabel}
              onChange={(e) => setNewCatLabel(e.target.value)}
              placeholder="Yeni kategori adı (örn: Kira & Aidat)"
              className="sm:col-span-5 min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
            />
            <input
              type="text"
              value={newCatShort}
              onChange={(e) => setNewCatShort(e.target.value)}
              placeholder="Kısa ad (örn: Kira)"
              className="sm:col-span-3 min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
            />
            <select
              value={newCatColorIdx}
              onChange={(e) => setNewCatColorIdx(Number(e.target.value))}
              className="sm:col-span-2 min-h-[42px] px-2 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              {COLOR_OPTIONS.map((c, idx) => (
                <option key={c.name} value={idx}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="sm:col-span-2 min-h-[42px] px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ekle</span>
            </button>
          </form>
        </div>

        {/* Payment Methods Customization */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-lg font-semibold text-slate-900">
              4. Ödeme Yöntemleri / Kartlar
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Kullandığınız banka kartlarını, kredi kartlarını veya nakit kasasını isimlendirin.
            </p>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {paymentMethods.map((pm) => {
              const isEditing = editingPaymentId === pm.id;
              return (
                <div
                  key={pm.id}
                  className="p-3.5 flex items-center justify-between gap-2 bg-white"
                >
                  {isEditing ? (
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={editPaymentLabel}
                        onChange={(e) => setEditPaymentLabel(e.target.value)}
                        className="flex-1 min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => saveEditPayment(pm.id)}
                        className="min-h-[38px] px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Kaydet
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPaymentId(null)}
                        className="min-h-[38px] px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs"
                      >
                        İptal
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-sm font-medium text-slate-900">
                        {pm.label}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEditPayment(pm)}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Düzenle</span>
                        </button>
                        {paymentMethods.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeletePayment(pm.id)}
                            aria-label={`${pm.label} sil`}
                            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAddPayment} className="flex gap-2 pt-2">
            <input
              type="text"
              required
              value={newPaymentLabel}
              onChange={(e) => setNewPaymentLabel(e.target.value)}
              placeholder="Yeni ödeme yöntemi (örn: Maaş Kartı)"
              className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ekle</span>
            </button>
          </form>
        </div>
      </div>

      {/* Section 5: Quick Presets Customization */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">
            5. El İle Girişteki Hızlı Harcama Kalıplarını Düzenle
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            &ldquo;El İle Harcama Gir&rdquo; ekranında çıkan hazır kısayol butonlarını kendi ailenizin sık yaptığı harcamalara göre değiştirin.
          </p>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {quickPresets.map((pr) => {
            const isEditing = editingPresetId === pr.id;
            const catLabel =
              categories.find((c) => c.id === pr.category)?.label || pr.category;
            const payLabel =
              paymentMethods.find((p) => p.id === pr.payment)?.label ||
              pr.payment;

            return (
              <div
                key={pr.id}
                className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white"
              >
                {isEditing ? (
                  <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={editPresetTitle}
                      onChange={(e) => setEditPresetTitle(e.target.value)}
                      className="sm:col-span-5 min-h-[38px] px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-medium"
                    />
                    <select
                      value={editPresetCategory}
                      onChange={(e) => setEditPresetCategory(e.target.value)}
                      className="sm:col-span-3 min-h-[38px] px-2 py-1 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={editPresetPayment}
                      onChange={(e) => setEditPresetPayment(e.target.value)}
                      className="sm:col-span-2 min-h-[38px] px-2 py-1 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      {paymentMethods.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                    <div className="sm:col-span-2 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => saveEditPreset(pr.id)}
                        className="min-h-[38px] px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Kaydet
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingPresetId(null)}
                        className="min-h-[38px] px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs"
                      >
                        İptal
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <span className="text-sm font-medium text-slate-900">
                        {pr.title}
                      </span>
                      <span className="text-xs text-slate-500 ml-2">
                        ({catLabel} · {payLabel})
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => startEditPreset(pr)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Düzenle</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePreset(pr.id)}
                        aria-label={`${pr.title} sil`}
                        className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleAddPreset}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2"
        >
          <input
            type="text"
            required
            value={newPresetTitle}
            onChange={(e) => setNewPresetTitle(e.target.value)}
            placeholder="Yeni hazır harcama adı (örn: Kreş Ücreti, Damacana Su)"
            className="sm:col-span-5 min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900"
          />
          <select
            value={newPresetCategory}
            onChange={(e) => setNewPresetCategory(e.target.value)}
            className="sm:col-span-3 min-h-[42px] px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={newPresetPayment}
            onChange={(e) => setNewPresetPayment(e.target.value)}
            className="sm:col-span-2 min-h-[42px] px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          >
            {paymentMethods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="sm:col-span-2 min-h-[42px] px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-1 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Kalıp Ekle</span>
          </button>
        </form>
      </div>

      {/* Section 6: Data Reset, Backup & Android Installation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            6. Veri Yedekleme, Sıfırlama ve Temizleme
          </h2>
          <p className="text-sm text-slate-600">
            Başlangıçtaki örnek harcamaları tek dokunuşla silip sıfırdan kendi defterinize başlayabilir veya verilerinizi yedekleyebilirsiniz.
          </p>

          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportJSON(file);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={onExportCSV}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Excel (CSV) Olarak İndir</span>
            </button>

            <button
              type="button"
              onClick={onExportJSON}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4 text-slate-600" />
              <span>Tam Yedek İndir (.JSON)</span>
            </button>

            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4 text-slate-600" />
              <span>Yedek Dosyası Yükle</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
            {!confirmClearExpenses ? (
              <button
                type="button"
                onClick={() => setConfirmClearExpenses(true)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-4 h-4" />
                <span>Tüm Harcama Kayıtlarını Temizle (Sıfırdan Başla)</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-rose-50 p-2 rounded-xl border border-rose-200">
                <span className="text-xs font-semibold text-rose-800 px-2">
                  Tüm harcamalar silinsin mi?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAllExpenses();
                    setConfirmClearExpenses(false);
                  }}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                >
                  Evet, Temizle
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearExpenses(false)}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-white text-slate-700 text-xs font-medium"
                >
                  Vazgeç
                </button>
              </div>
            )}

            {!confirmResetAll ? (
              <button
                type="button"
                onClick={() => setConfirmResetAll(true)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                <span>İlk Kurulum Ayarlarına Dön</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-slate-100 p-2 rounded-xl border border-slate-300">
                <span className="text-xs font-semibold text-slate-800 px-2">
                  Varsayılan ayarlara dönülsün mü?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetToDefaults();
                    setConfirmResetAll(false);
                  }}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                >
                  Evet, Sıfırla
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetAll(false)}
                  className="min-h-[36px] px-3 py-1 rounded-lg bg-white text-slate-700 text-xs font-medium"
                >
                  Vazgeç
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Android Home Screen Installation */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Android Telefona Uygulama Olarak Kurulum
            </h2>
            <Smartphone className="w-5 h-5 text-emerald-600 shrink-0" />
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Bu hesap defterini Android telefonunuzun ana ekranına ekleyerek tam ekran mobil uygulama olarak kullanabilir, karekod okutabilir veya arka kamerayla doğrudan fatura/fiş çekebilirsiniz.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onInstallPWA}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Smartphone className="w-4 h-4" />
              <span>Telefona Yükle (Karekod & Tek Tuş)</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAndroidGuide((v) => !v)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-medium hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              {showAndroidGuide
                ? 'Kurulum Adımlarını Gizle'
                : 'Hızlı Kurulum Adımları'}
            </button>
          </div>

          {showAndroidGuide && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
              <p className="font-semibold text-slate-900">
                Android Chrome Üzerinden Ana Ekrana Ekleme:
              </p>
              <p>
                1. Android telefonunuzda Chrome sağ üst köşesindeki üç nokta (⋮) menüsüne dokunun.
              </p>
              <p>
                2. &ldquo;Uygulamayı yükle&rdquo; veya &ldquo;Ana ekrana ekle&rdquo; seçeneğine basın.
              </p>
              <p>
                3. Artık telefonunuzun ana ekranından tek dokunuşla açıp harcama girebilirsiniz.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
