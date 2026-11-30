import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = 3000;

app.use(express.json({ limit: '15mb' }));

function getAiClient() {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Scan Receipt / Invoice photo with Gemini 3.8 Flash
app.post('/api/scan-receipt', async (req, res) => {
  try {
    const { imageBase64, mimeType } = req.body as {
      imageBase64?: string;
      mimeType?: string;
    };

    if (!imageBase64) {
      res.status(400).json({ error: 'Lütfen bir fatura veya fiş fotoğrafı yükleyin.' });
      return;
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    const resolvedMimeType = mimeType || 'image/jpeg';

    const ai = getAiClient();
    const todayStr = new Date().toISOString().split('T')[0];

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: resolvedMimeType,
              data: cleanBase64,
            },
          },
          {
            text:
              `Bu görsel bir Türkiye harcama fişi, market kasa fişi, restoran adisyonu veya elektrik/su/doğalgaz/internet faturasıdır. ` +
              `Görseldeki bilgileri dikkatlice oku ve aile hesap defterine kaydedilecek şekilde Türkçe olarak çıkar. ` +
              `Eğer tarih okunamıyorsa bugünün tarihini (${todayStr}) kullan. ` +
              `Toplam tutarı (TOPLAM / ÖDENECEK TUTAR / GENEL TOPLAM) sayı (number) olarak dön. ` +
              `Fişteki ürün veya hizmet kalemlerini de tek tek isim, adet ve fiyat olarak listele.`,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            merchantOrTitle: {
              type: Type.STRING,
              description: 'Harcama adı, mağaza, market veya fatura kurumu (örn: Migros Market Alışverişi, İSKİ Su Faturası)',
            },
            totalAmount: {
              type: Type.NUMBER,
              description: 'Fiş veya faturanın genel toplam harcama miktarı (TL cinsinden sayı, örn: 485.50)',
            },
            date: {
              type: Type.STRING,
              description: 'Fiş veya fatura tarihi YYYY-MM-DD formatında (örn: 2026-10-10)',
            },
            category: {
              type: Type.STRING,
              description: 'Kategori kodu: market, fatura, ulasim, egitim, saglik, ev, diger değerlerinden biri',
            },
            paymentMethod: {
              type: Type.STRING,
              description: 'Ödeme yöntemi: kart, nakit veya havale',
            },
            invoiceNumber: {
              type: Type.STRING,
              description: 'Fiş no veya abone/fatura numarası (varsa, yoksa boş string)',
            },
            summaryNote: {
              type: Type.STRING,
              description: 'Fiş veya faturanın kısa Türkçe özeti (örn: 5 kalem mutfak alışverişi veya Ekim ayı elektrik faturası)',
            },
            items: {
              type: Type.ARRAY,
              description: 'Fiş veya faturada yer alan alt kalemlerin listesi',
              items: {
                type: Type.OBJECT,
                properties: {
                  name: {
                    type: Type.STRING,
                    description: 'Ürün veya hizmet kalemi adı',
                  },
                  quantity: {
                    type: Type.NUMBER,
                    description: 'Adet veya miktar (varsayılan 1)',
                  },
                  price: {
                    type: Type.NUMBER,
                    description: 'Bu kalemin toplam fiyatı (TL)',
                  },
                },
                required: ['name', 'quantity', 'price'],
              },
            },
          },
          required: [
            'merchantOrTitle',
            'totalAmount',
            'date',
            'category',
            'paymentMethod',
            'summaryNote',
            'items',
          ],
        },
      },
    });

    const text = response.text;
    if (!text) {
      res.status(500).json({ error: 'Fatura bilgileri okunamadı. Lütfen daha net bir fotoğraf deneyin.' });
      return;
    }

    const parsed = JSON.parse(text.trim());
    res.json(parsed);
  } catch (error) {
    console.error('Receipt scan error:', error);
    const message =
      error instanceof Error
        ? error.message
        : 'Fatura okunurken bir hata oluştu. Lütfen tekrar deneyin.';
    res.status(500).json({ error: message });
  }
});

// Parse Voice / Audio or Spoken Text Expense with Gemini
app.post('/api/voice-expense', async (req, res) => {
  try {
    const {
      audioBase64,
      mimeType,
      transcriptText,
      categories = [],
      members = [],
      paymentMethods = [],
    } = req.body as {
      audioBase64?: string;
      mimeType?: string;
      transcriptText?: string;
      categories?: Array<{ id: string; label: string }>;
      members?: Array<{ id: string; name: string }>;
      paymentMethods?: Array<{ id: string; label: string }>;
    };

    if (!audioBase64 && !transcriptText) {
      res.status(400).json({
        error: 'Lütfen sesli harcama kaydı yapın veya harcama cümlesini girin.',
      });
      return;
    }

    const ai = getAiClient();
    const todayStr = new Date().toISOString().split('T')[0];

    let resolvedTranscript = transcriptText?.trim() || '';

    // Step 1: If audioBase64 is provided without transcriptText, transcribe using gemini-3.5-transcribe
    if (audioBase64 && !resolvedTranscript) {
      const cleanAudio = audioBase64.replace(
        /^data:audio\/[a-zA-Z0-9+.;=-]+;base64,/,
        ''
      );
      const audioMime = (mimeType || 'audio/webm').split(';')[0];

      const transcriptionResponse = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: audioMime,
                data: cleanAudio,
              },
            },
            {
              text: 'Bu Türkçe ses kaydını kelimesi kelimesine metne dönüştür. Sadece konuşulan Türkçe metni döndür.',
            },
          ],
        },
      });

      resolvedTranscript = transcriptionResponse.text?.trim() || '';
    }

    const categoriesPrompt = categories
      .map((c) => `${c.id} (${c.label})`)
      .join(', ');
    const membersPrompt = members
      .map((m) => `${m.id} (${m.name})`)
      .join(', ');
    const paymentsPrompt = paymentMethods
      .map((p) => `${p.id} (${p.label})`)
      .join(', ');

    const extractionParts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (audioBase64 && !resolvedTranscript) {
      const cleanAudio = audioBase64.replace(
        /^data:audio\/[a-zA-Z0-9+.;=-]+;base64,/,
        ''
      );
      const audioMime = (mimeType || 'audio/webm').split(';')[0];
      extractionParts.push({
        inlineData: {
          mimeType: audioMime,
          data: cleanAudio,
        },
      });
    }

    extractionParts.push({
      text:
        `Aşağıdaki Türkçe sesli harcama ifadesini analiz et ve aile hesap defteri kaydına dönüştür.\n` +
        `Kullanıcının söylediği ifade: "${resolvedTranscript || 'Ses kaydındaki ifade'}"\n` +
        `Bugünün tarihi: ${todayStr}\n` +
        `Mevcut Kategoriler (id ve ad): ${categoriesPrompt || 'market, fatura, ev, ulasim, egitim, saglik, diger'}\n` +
        `Mevcut Aile Üyeleri (id ve ad): ${membersPrompt || 'anne, baba, ortak, cocuk'}\n` +
        `Mevcut Ödeme Yöntemleri (id ve ad): ${paymentsPrompt || 'kart, nakit, havale'}\n` +
        `Kurallar:\n` +
        `- Harcama adını (merchantOrTitle) temiz ve anlaşılır bir başlık yap (örn: "Market Alışverişi", "Doğalgaz Faturası", "Fırın & Ekmek").\n` +
        `- Toplam tutarı (totalAmount) sayı olarak çıkar. Birden fazla kalem ve fiyat söylendiyse kalemleri items dizisine ekle ve toplamını totalAmount'a yaz.\n` +
        `- Kategori, aile üyesi ve ödeme yöntemini mevcut id listelerinden en uygun olanıyla eşleştir.`,
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: { parts: extractionParts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            spokenText: {
              type: Type.STRING,
              description: 'Algılanan Türkçe harcama cümlesi',
            },
            merchantOrTitle: {
              type: Type.STRING,
              description: 'Harcama başlığı (örn: Market Alışverişi, Fırın & Ekmek)',
            },
            totalAmount: {
              type: Type.NUMBER,
              description: 'Toplam harcama miktarı (sayı)',
            },
            date: {
              type: Type.STRING,
              description: 'Harcama tarihi YYYY-MM-DD',
            },
            category: {
              type: Type.STRING,
              description: 'Eşleşen kategori ID değeri',
            },
            memberId: {
              type: Type.STRING,
              description: 'Eşleşen aile üyesi ID değeri',
            },
            paymentMethod: {
              type: Type.STRING,
              description: 'Eşleşen ödeme yöntemi ID değeri',
            },
            summaryNote: {
              type: Type.STRING,
              description: 'Varsa ek açıklama veya sesli not özeti',
            },
            items: {
              type: Type.ARRAY,
              description: 'Söylenen alt kalemler listesi',
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  quantity: { type: Type.NUMBER },
                  price: { type: Type.NUMBER },
                },
                required: ['name', 'quantity', 'price'],
              },
            },
          },
          required: [
            'spokenText',
            'merchantOrTitle',
            'totalAmount',
            'date',
            'category',
            'memberId',
            'paymentMethod',
            'summaryNote',
            'items',
          ],
        },
      },
    });

    const text = response.text;
    if (!text) {
      res.status(500).json({
        error: 'Sesli harcama anlaşılamadı. Lütfen tekrar söyleyin.',
      });
      return;
    }

    const parsed = JSON.parse(text.trim());
    res.json(parsed);
  } catch (error) {
    console.error('Voice expense error:', error);
    const message =
      error instanceof Error
        ? error.message
        : 'Sesli harcama işlenirken bir hata oluştu.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AileDefteri server running on http://localhost:${PORT}`);
  });
}

startServer();
