export interface CompressedImageResult {
  base64: string;
  mimeType: string;
  thumbnail: string;
}

/**
 * Compresses and resizes a camera photo or gallery image so Android 12MP+ photos
 * upload quickly and cleanly to the server-side Gemini endpoint.
 */
export async function compressImageFile(file: File): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Görsel yüklenemedi.'));
      img.onload = () => {
        // High-res version for OCR (max 1400px)
        const maxOcrDim = 1400;
        let ocrW = img.width;
        let ocrH = img.height;
        if (ocrW > maxOcrDim || ocrH > maxOcrDim) {
          if (ocrW > ocrH) {
            ocrH = Math.round((ocrH * maxOcrDim) / ocrW);
            ocrW = maxOcrDim;
          } else {
            ocrW = Math.round((ocrW * maxOcrDim) / ocrH);
            ocrH = maxOcrDim;
          }
        }
        const ocrCanvas = document.createElement('canvas');
        ocrCanvas.width = ocrW;
        ocrCanvas.height = ocrH;
        const ocrCtx = ocrCanvas.getContext('2d');
        if (!ocrCtx) {
          reject(new Error('Canvas başlatılamadı.'));
          return;
        }
        ocrCtx.fillStyle = '#ffffff';
        ocrCtx.fillRect(0, 0, ocrW, ocrH);
        ocrCtx.drawImage(img, 0, 0, ocrW, ocrH);
        const ocrDataUrl = ocrCanvas.toDataURL('image/jpeg', 0.86);

        // Compact thumbnail for ledger persistence (max 480px)
        const maxThumbDim = 480;
        let thumbW = img.width;
        let thumbH = img.height;
        if (thumbW > maxThumbDim || thumbH > maxThumbDim) {
          if (thumbW > thumbH) {
            thumbH = Math.round((thumbH * maxThumbDim) / thumbW);
            thumbW = maxThumbDim;
          } else {
            thumbW = Math.round((thumbW * maxThumbDim) / thumbH);
            thumbH = maxThumbDim;
          }
        }
        const thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = thumbW;
        thumbCanvas.height = thumbH;
        const thumbCtx = thumbCanvas.getContext('2d');
        if (thumbCtx) {
          thumbCtx.fillStyle = '#ffffff';
          thumbCtx.fillRect(0, 0, thumbW, thumbH);
          thumbCtx.drawImage(img, 0, 0, thumbW, thumbH);
        }
        const thumbDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);

        resolve({
          base64: ocrDataUrl,
          mimeType: 'image/jpeg',
          thumbnail: thumbDataUrl,
        });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export type SampleReceiptType = 'market' | 'elektrik' | 'eczane';

/**
 * Generates a realistic Turkish receipt/invoice image on a canvas so users
 * can test the Gemini Vision receipt scanner immediately on any device.
 */
export function generateSampleReceiptImage(type: SampleReceiptType): CompressedImageResult {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 860;
  const ctx = canvas.getContext('2d')!;

  // Paper background
  ctx.fillStyle = '#fdfcf7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle paper border
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

  ctx.fillStyle = '#0f172a';
  const today = new Date().toISOString().split('T')[0];

  if (type === 'market') {
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BİM BİRLEŞİK MAĞAZALAR A.Ş.', 320, 80);

    ctx.font = '18px monospace';
    ctx.fillText('KADIKÖY MERKEZ ŞUBESİ - İSTANBUL', 320, 115);
    ctx.fillText(`TARİH: ${today}   SAAT: 18:42`, 320, 150);
    ctx.fillText('FİŞ NO: 0149', 320, 180);

    ctx.textAlign = 'left';
    ctx.fillText('------------------------------------------', 50, 215);
    ctx.font = 'bold 19px monospace';
    ctx.fillText('ÜRÜN ADI                   KDV     TUTAR', 50, 245);
    ctx.font = '18px monospace';
    ctx.fillText('------------------------------------------', 50, 270);

    const items = [
      ['DOST SÜT 1 LİTRE (2 ADET)', '%1', '69,00 TL'],
      ['BİNVEZİR KAŞAR PEYNİR 600G', '%1', '189,50 TL'],
      ['EFSANE OSMANCIK PİRİNÇ 2.5KG', '%1', '142,00 TL'],
      ['SÖKE UN 2 KG', '%1', '54,50 TL'],
      ['ORGANİK YUMURTA 10LU', '%1', '68,00 TL'],
      ['SOLO KAĞIT HAVLU 8Lİ', '%20', '112,00 TL'],
    ];

    let y = 310;
    for (const [name, kdv, price] of items) {
      ctx.textAlign = 'left';
      ctx.fillText(name, 50, y);
      ctx.fillText(kdv, 395, y);
      ctx.textAlign = 'right';
      ctx.fillText(price, 590, y);
      y += 45;
    }

    ctx.textAlign = 'left';
    ctx.fillText('------------------------------------------', 50, y + 10);

    ctx.font = 'bold 26px monospace';
    ctx.fillText('TOPLAM', 50, y + 55);
    ctx.textAlign = 'right';
    ctx.fillText('635,00 TL', 590, y + 55);

    ctx.font = '19px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ÖDEME: KREDİ KARTI (TEMASSIZ)', 50, y + 105);
    ctx.fillText('İYİ GÜNLER DİLERİZ', 50, y + 145);
  } else if (type === 'elektrik') {
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ENERJİSA / AYEDAŞ ELEKTRİK FATURASI', 320, 80);

    ctx.font = '18px monospace';
    ctx.fillText('ABONE GRUBU: MESKEN (KONUT)', 320, 115);
    ctx.fillText(`FATURA TARİHİ: ${today}`, 320, 150);
    ctx.fillText('FATURA NO: EYA20260098412', 320, 180);

    ctx.textAlign = 'left';
    ctx.fillText('------------------------------------------', 50, 215);
    ctx.font = 'bold 19px monospace';
    ctx.fillText('AÇIKLAMA                           TUTAR', 50, 245);
    ctx.font = '18px monospace';
    ctx.fillText('------------------------------------------', 50, 270);

    const items = [
      ['Gündüz Tüketim (180 kWh)', '412,40 TL'],
      ['Puant / Gece Tüketim (95 kWh)', '218,60 TL'],
      ['Dağıtım Bedeli', '164,00 TL'],
      ['Enerji Fonu & BTV & KDV (%10)', '90,00 TL'],
    ];

    let y = 315;
    for (const [name, price] of items) {
      ctx.textAlign = 'left';
      ctx.fillText(name, 50, y);
      ctx.textAlign = 'right';
      ctx.fillText(price, 590, y);
      y += 50;
    }

    ctx.textAlign = 'left';
    ctx.fillText('------------------------------------------', 50, y + 10);

    ctx.font = 'bold 26px monospace';
    ctx.fillText('ÖDENECEK TUTAR', 50, y + 60);
    ctx.textAlign = 'right';
    ctx.fillText('885,00 TL', 590, y + 60);

    ctx.font = '18px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ÖDEME YÖNTEMİ: BANKA OTOMATİK ÖDEME', 50, y + 110);
  } else {
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ŞİFA ECZANESİ PERAKENDE FİŞİ', 320, 80);

    ctx.font = '18px monospace';
    ctx.fillText(`TARİH: ${today}   SAAT: 14:15`, 320, 125);
    ctx.fillText('FİŞ NO: 0074', 320, 160);

    ctx.textAlign = 'left';
    ctx.fillText('------------------------------------------', 50, 200);
    const items = [
      ['C VİTAMİNİ TAKVİYE 30 TABLET', '260,00 TL'],
      ['ÇOCUK ATEŞ ÖLÇER DİJİTAL', '195,00 TL'],
      ['BOĞAZ PASTİLİ OKALİPTÜS', '85,00 TL'],
    ];
    let y = 250;
    for (const [name, price] of items) {
      ctx.textAlign = 'left';
      ctx.fillText(name, 50, y);
      ctx.textAlign = 'right';
      ctx.fillText(price, 590, y);
      y += 50;
    }
    ctx.textAlign = 'left';
    ctx.fillText('------------------------------------------', 50, y + 10);
    ctx.font = 'bold 26px monospace';
    ctx.fillText('TOPLAM', 50, y + 60);
    ctx.textAlign = 'right';
    ctx.fillText('540,00 TL', 590, y + 60);
    ctx.font = '18px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ÖDEME: KREDİ KARTI', 50, y + 110);
  }

  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  return {
    base64: dataUrl,
    mimeType: 'image/jpeg',
    thumbnail: dataUrl,
  };
}
