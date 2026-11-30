import {
  CategoryMeta,
  ExpenseItem,
  FamilyMember,
  PaymentMethodMeta,
} from '../types';

export interface ParsedVoiceExpense {
  spokenText: string;
  merchantOrTitle: string;
  totalAmount: number;
  date: string;
  category: string;
  memberId: string;
  paymentMethod: string;
  summaryNote: string;
  items: ExpenseItem[];
}

/**
 * Converts Turkish number words (e.g. "iki yüz lira", "üç yüz elli") into digits
 * so spoken phrases work whether transcribed as "200" or "iki yüz".
 */
function normalizeTurkishNumbers(input: string): string {
  let text = input.toLowerCase();

  const wordReplacements: Array<[RegExp, string]> = [
    [/\biki\s*yüz\s*elli\b/g, '250'],
    [/\büç\s*yüz\s*elli\b/g, '350'],
    [/\bdört\s*yüz\s*elli\b/g, '450'],
    [/\bbeş\s*yüz\s*elli\b/g, '550'],
    [/\bbin\s*beş\s*yüz\b/g, '1500'],
    [/\biki\s*bin\b/g, '2000'],
    [/\büç\s*bin\b/g, '3000'],
    [/\bdört\s*bin\b/g, '4000'],
    [/\bbeş\s*bin\b/g, '5000'],
    [/\bbin\b/g, '1000'],
    [/\bdokuz\s*yüz\b/g, '900'],
    [/\bsekiz\s*yüz\b/g, '800'],
    [/\byedi\s*yüz\b/g, '700'],
    [/\baltı\s*yüz\b/g, '600'],
    [/\bbeş\s*yüz\b/g, '500'],
    [/\bdört\s*yüz\b/g, '400'],
    [/\büç\s*yüz\b/g, '300'],
    [/\biki\s*yüz\b/g, '200'],
    [/\byüz\s*elli\b/g, '150'],
    [/\byüz\s*yirmi\b/g, '120'],
    [/\byüz\b/g, '100'],
    [/\bdoksan\b/g, '90'],
    [/\bseksen\b/g, '80'],
    [/\byetmiş\b/g, '70'],
    [/\baltmış\b/g, '60'],
    [/\belli\b/g, '50'],
    [/\bkırk\b/g, '40'],
    [/\botuz\b/g, '30'],
    [/\byirmi\b/g, '20'],
    [/\bon\b/g, '10'],
  ];

  for (const [regex, val] of wordReplacements) {
    text = text.replace(regex, val);
  }
  return text;
}

/**
 * Local fallback parser for Turkish voice commands such as:
 * "Bugün markete 200 lira harcadım"
 * "Elektrik faturası 680 TL ödendi"
 * "Babam fırından nakit 120 lira ekmek aldı"
 */
export function parseTurkishVoiceCommandLocally(
  rawText: string,
  categories: CategoryMeta[],
  members: FamilyMember[],
  paymentMethods: PaymentMethodMeta[]
): ParsedVoiceExpense {
  const cleaned = rawText.trim();
  const normalized = normalizeTurkishNumbers(cleaned);
  const lower = normalized.toLocaleLowerCase('tr-TR');

  // 1. Date detection ("dün", "evvelsi gün", default today)
  const now = new Date();
  if (/\bdün\b/i.test(lower)) {
    now.setDate(now.getDate() - 1);
  } else if (/önceki gün|evvelsi gün/i.test(lower)) {
    now.setDate(now.getDate() - 2);
  }
  const dateStr = now.toISOString().split('T')[0];

  // 2. Amount extraction (look for number before lira / tl / ₺, or any number)
  let totalAmount = 0;
  const currencyMatch = normalized.match(
    /(\d+(?:[.,]\d+)?)\s*(?:tl|lira|türk lirası|₺)/i
  );
  if (currencyMatch) {
    totalAmount = parseFloat(currencyMatch[1].replace(',', '.')) || 0;
  } else {
    const allNumbers = normalized.match(/\d+(?:[.,]\d+)?/g);
    if (allNumbers && allNumbers.length > 0) {
      const nums = allNumbers
        .map((n) => parseFloat(n.replace(',', '.')))
        .filter((n) => !Number.isNaN(n) && n > 0);
      if (nums.length > 0) {
        totalAmount = Math.max(...nums);
      }
    }
  }

  // 3. Category detection
  let category = categories[0]?.id || 'market';
  if (
    /market|migros|bim|a101|şok|carrefour|gıda|pazar|manav|kasap|fırın|ekmek|süt|peynir|mutfak/.test(
      lower
    )
  ) {
    category =
      categories.find((c) => c.id === 'market')?.id || categories[0]?.id || 'market';
  } else if (
    /fatura|elektrik|su\b|doğalgaz|internet|telefon|aidat|kira/.test(lower)
  ) {
    category =
      categories.find((c) => c.id === 'fatura')?.id || categories[0]?.id || 'fatura';
  } else if (/benzin|mazot|yakıt|akaryakıt|otobüs|taksi|ulaşım|metro/.test(lower)) {
    category =
      categories.find((c) => c.id === 'ulasim')?.id || categories[0]?.id || 'ulasim';
  } else if (/okul|kırtasiye|kitap|eğitim|kurs|harçlık/.test(lower)) {
    category =
      categories.find((c) => c.id === 'egitim')?.id || categories[0]?.id || 'egitim';
  } else if (/eczane|ilaç|doktor|hastane|sağlık|muayene/.test(lower)) {
    category =
      categories.find((c) => c.id === 'saglik')?.id || categories[0]?.id || 'saglik';
  } else if (/ev\b|temizlik|mobilya|tamir|tadilat/.test(lower)) {
    category =
      categories.find((c) => c.id === 'ev')?.id || categories[0]?.id || 'ev';
  }

  // 4. Member detection
  let memberId = members[0]?.id || 'anne';
  for (const m of members) {
    const firstWord = m.name.split(/[\s(]+/)[0].toLocaleLowerCase('tr-TR');
    if (firstWord && lower.includes(firstWord)) {
      memberId = m.id;
      break;
    }
  }
  if (/babam|baba/.test(lower)) {
    const found = members.find(
      (m) =>
        m.id.includes('baba') ||
        m.name.toLocaleLowerCase('tr-TR').includes('baba')
    );
    if (found) memberId = found.id;
  } else if (/annem|anne/.test(lower)) {
    const found = members.find(
      (m) =>
        m.id.includes('anne') ||
        m.name.toLocaleLowerCase('tr-TR').includes('anne')
    );
    if (found) memberId = found.id;
  } else if (/çocuk|kızım|oğlum/.test(lower)) {
    const found = members.find(
      (m) =>
        m.id.includes('cocuk') ||
        m.name.toLocaleLowerCase('tr-TR').includes('çocuk')
    );
    if (found) memberId = found.id;
  }

  // 5. Payment method detection
  let paymentMethod = paymentMethods[0]?.id || 'kart';
  if (/nakit|peşin/.test(lower)) {
    paymentMethod =
      paymentMethods.find((p) => p.id === 'nakit')?.id || paymentMethod;
  } else if (/havale|eft|otomatik ödeme|banka/.test(lower)) {
    paymentMethod =
      paymentMethods.find((p) => p.id === 'havale')?.id || paymentMethod;
  } else if (/kart|kredi kartı|banka kartı/.test(lower)) {
    paymentMethod =
      paymentMethods.find((p) => p.id === 'kart')?.id || paymentMethod;
  }

  // 6. Clean Merchant / Expense Title extraction
  let merchantOrTitle = 'Market Alışverişi';
  if (/markete|marketten|market\b/.test(lower)) {
    merchantOrTitle = 'Market Alışverişi';
  } else if (/fırın|ekmek|simit/.test(lower)) {
    merchantOrTitle = 'Fırın & Ekmek';
  } else if (/pazar|manav|sebze|meyve/.test(lower)) {
    merchantOrTitle = 'Semt Pazarı & Manav';
  } else if (/elektrik/.test(lower)) {
    merchantOrTitle = 'Elektrik Faturası';
  } else if (/doğalgaz/.test(lower)) {
    merchantOrTitle = 'Doğalgaz Faturası';
  } else if (/\bsu faturası|\bsuya\b/.test(lower)) {
    merchantOrTitle = 'Su Faturası';
  } else if (/internet/.test(lower)) {
    merchantOrTitle = 'İnternet Faturası';
  } else if (/aidat/.test(lower)) {
    merchantOrTitle = 'Apartman Aidatı';
  } else if (/benzin|mazot|yakıt|akaryakıt/.test(lower)) {
    merchantOrTitle = 'Akaryakıt & Ulaşım';
  } else if (/eczane|ilaç/.test(lower)) {
    merchantOrTitle = 'Eczane & İlaç Harcaması';
  } else if (/kırtasiye|okul|kitap/.test(lower)) {
    merchantOrTitle = 'Okul & Kırtasiye';
  } else {
    // Strip common filler words & amounts to form a clean title
    const stripped = cleaned
      .replace(/\b(bugün|dün|sabah|akşam|az önce|toplam)\b/gi, '')
      .replace(/(\d+(?:[.,]\d+)?)\s*(?:tl|lira|türk lirası|₺)?/gi, '')
      .replace(
        /\b(harcadım|harcadık|ödedim|ödedik|ödendi|aldım|aldık|verdim|verdik|tuttu|nakit|kredi kartıyla|kartla)\b/gi,
        ''
      )
      .replace(/\s+/g, ' ')
      .trim();

    if (stripped.length >= 2) {
      merchantOrTitle =
        stripped.charAt(0).toLocaleUpperCase('tr-TR') + stripped.slice(1);
    } else {
      merchantOrTitle = 'Sesli Harcama Kaydı';
    }
  }

  return {
    spokenText: cleaned,
    merchantOrTitle,
    totalAmount,
    date: dateStr,
    category,
    memberId,
    paymentMethod,
    summaryNote: `Sesli komut: "${cleaned}"`,
    items: [],
  };
}

export async function processVoiceExpenseCommand(options: {
  audioBase64?: string;
  mimeType?: string;
  transcriptText?: string;
  categories: CategoryMeta[];
  members: FamilyMember[];
  paymentMethods: PaymentMethodMeta[];
}): Promise<ParsedVoiceExpense> {
  try {
    const response = await fetch('/api/voice-expense', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64: options.audioBase64,
        mimeType: options.mimeType,
        transcriptText: options.transcriptText,
        categories: options.categories.map((c) => ({
          id: c.id,
          label: c.label,
        })),
        members: options.members.map((m) => ({ id: m.id, name: m.name })),
        paymentMethods: options.paymentMethods.map((p) => ({
          id: p.id,
          label: p.label,
        })),
      }),
    });

    const data = await response.json();
    if (response.ok && data && typeof data.totalAmount === 'number') {
      // If Gemini returned 0 amount but we have transcriptText, check local fallback
      if (data.totalAmount <= 0 && (options.transcriptText || data.spokenText)) {
        const local = parseTurkishVoiceCommandLocally(
          options.transcriptText || data.spokenText,
          options.categories,
          options.members,
          options.paymentMethods
        );
        if (local.totalAmount > 0) {
          return {
            ...data,
            totalAmount: local.totalAmount,
            merchantOrTitle: data.merchantOrTitle || local.merchantOrTitle,
          };
        }
      }
      return data as ParsedVoiceExpense;
    }

    if (options.transcriptText) {
      return parseTurkishVoiceCommandLocally(
        options.transcriptText,
        options.categories,
        options.members,
        options.paymentMethods
      );
    }

    throw new Error(data?.error || 'Sesli komut anlaşılamadı.');
  } catch (err) {
    if (options.transcriptText) {
      return parseTurkishVoiceCommandLocally(
        options.transcriptText,
        options.categories,
        options.members,
        options.paymentMethods
      );
    }
    throw err;
  }
}
