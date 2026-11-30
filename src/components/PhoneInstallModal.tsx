import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Smartphone,
  X,
  Check,
  Copy,
  Share2,
  ExternalLink,
  QrCode,
  MoreVertical,
  Download,
} from 'lucide-react';

interface PhoneInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  familyName: string;
  isInstallable: boolean;
  isInstalled: boolean;
  isInIframe: boolean;
  isIOS: boolean;
  onTriggerInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onNotify: (msg: string) => void;
}

export const PhoneInstallModal: React.FC<PhoneInstallModalProps> = ({
  isOpen,
  onClose,
  familyName,
  isInstallable,
  isInstalled,
  isInIframe,
  isIOS,
  onTriggerInstall,
  onNotify,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [showManualHighlight, setShowManualHighlight] = useState(false);

  // Always default to the live working origin (baseOrigin) so it never hits an unprovisioned 404 URL
  const baseOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';
  const sharedOrigin = baseOrigin.includes('https://ais-dev-')
    ? baseOrigin.replace('https://ais-dev-', 'https://ais-pre-')
    : baseOrigin;

  const [useSharedUrl, setUseSharedUrl] = useState(false);
  const activeOrigin = useSharedUrl ? sharedOrigin : baseOrigin;
  const installUrl = activeOrigin;

  useEffect(() => {
    if (!isOpen || !installUrl) return;
    QRCode.toDataURL(installUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [isOpen, installUrl]);

  if (!isOpen) return null;

  const handleDirectInstallClick = async () => {
    const result = await onTriggerInstall();
    if (result === 'accepted') {
      onNotify(`${familyName} telefonunuzun ana ekranına yüklendi!`);
      onClose();
    } else if (result === 'unavailable') {
      setShowManualHighlight(true);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(installUrl);
      setCopied(true);
      onNotify('Çalışan uygulama bağlantısı panoya kopyalandı.');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      onNotify('Bağlantıyı kopyalamak için adres kutusunu seçebilirsiniz.');
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${familyName} — Aile Hesap Defteri`,
          text: `${familyName} aile içi harcama ve fatura takip uygulamasını buradan açabilirsiniz:`,
          url: installUrl,
        });
      } catch {
        // User cancelled share
      }
    } else {
      handleCopyLink();
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `${familyName} Aile İçi Hesap Defteri uygulamasını açmak için bağlantıya dokunun: ${installUrl}`
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-2xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Grab Handle for Mobile */}
        <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto mb-4 sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {familyName} Uygulamasını Telefona Yükle & Paylaş
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Android telefonunuza doğrudan buradan kurabilir veya çalışan bağlantıyı gönderebilirsiniz.
              </p>
            </div>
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

        <div className="mt-5 space-y-5">
          {/* Already Installed State */}
          {isInstalled && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-900 text-sm font-medium">
              <Check className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>
                Uygulama şu an telefonunuzda yüklü ve tam ekran modunda çalışıyor!
              </span>
            </div>
          )}

          {/* METHOD 1: Direct One-Tap Install on Current Device */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 text-white space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-emerald-400">
                YÖNTEM 1 · ŞU AN TELEFONDAN GİRİYORSANIZ
              </span>
            </div>

            <h3 className="text-base font-semibold">
              Doğrudan Bu Cihazın Ana Ekranına Kurun
            </h3>

            {isInstallable ? (
              <button
                type="button"
                onClick={handleDirectInstallClick}
                className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2.5 shadow-sm"
              >
                <Download className="w-5 h-5 shrink-0" />
                <span>Şimdi Telefonuma Yükle (Tek Dokunuş)</span>
              </button>
            ) : isInIframe ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Şu an önizleme penceresi içindesiniz. Android&apos;in otomatik yükleme penceresini açmak için önce aşağıdaki butona basarak uygulamayı tam ekran sekmede açın:
                </p>
                <a
                  href={baseOrigin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2.5"
                >
                  <ExternalLink className="w-5 h-5 shrink-0" />
                  <span>Tam Ekran Kurulum Penceresinde Aç ve Yükle</span>
                </a>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleDirectInstallClick}
                className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2.5"
              >
                <Download className="w-5 h-5 shrink-0" />
                <span>Telefonuma Yükle</span>
              </button>
            )}

            {/* Step-by-step Android Chrome Menu Fallback */}
            <div
              className={`p-3.5 rounded-xl border transition-colors ${
                showManualHighlight
                  ? 'bg-emerald-950/90 border-emerald-400 text-white'
                  : 'bg-slate-800/90 border-slate-700 text-slate-200'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300 mb-1.5">
                <MoreVertical className="w-4 h-4 shrink-0" />
                <span>
                  {isIOS
                    ? 'iPhone / Safari Kurulumu (2 Saniye):'
                    : 'Android Chrome Menüden Hızlı Kurulum (2 Saniye):'}
                </span>
              </div>
              {isIOS ? (
                <ol className="text-xs space-y-1 text-slate-200 list-decimal list-inside">
                  <li>
                    Alt çubuktaki <strong>Paylaş</strong> simgesine dokunun.
                  </li>
                  <li>
                    <strong>Ana Ekrana Ekle</strong> seçeneğine dokunun.
                  </li>
                </ol>
              ) : (
                <ol className="text-xs space-y-1 text-slate-200 list-decimal list-inside">
                  <li>
                    Tarayıcının sağ üst köşesindeki <strong>⋮ (Üç Nokta)</strong> menüsüne dokunun.
                  </li>
                  <li>
                    Açılan menüde <strong>&ldquo;Uygulamayı yükle&rdquo;</strong> veya <strong>&ldquo;Ana ekrana ekle&rdquo;</strong> seçeneğine basın.
                  </li>
                </ol>
              )}
            </div>
          </div>

          {/* METHOD 2: QR Code & WhatsApp / Link Transfer */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 p-4 sm:p-5 rounded-2xl border border-slate-200 bg-slate-50">
            {/* QR Code Box */}
            <div className="sm:col-span-5 flex flex-col items-center justify-center bg-white p-4 rounded-xl border border-slate-200 text-center">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 mb-2">
                <QrCode className="w-4 h-4 text-emerald-600" />
                <span>Telefon Kamerasıyla Okutun</span>
              </div>
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="Telefona yükleme karekodu"
                  referrerPolicy="no-referrer"
                  className="w-44 h-44 object-contain"
                />
              ) : (
                <div className="w-44 h-44 flex items-center justify-center text-xs text-slate-400">
                  Karekod hazırlanıyor...
                </div>
              )}
              <span className="text-[11px] text-slate-500 mt-2">
                Android telefonunuzun kamerasını bu karekoda tutun
              </span>
            </div>

            {/* Link & WhatsApp Transfer */}
            <div className="sm:col-span-7 flex flex-col justify-between space-y-4">
              <div>
                <span className="text-xs font-semibold text-emerald-700">
                  YÖNTEM 2 · WHATSAPP VEYA KAREKOD İLE GÖNDERİN
                </span>
                <h3 className="text-base font-semibold text-slate-900 mt-1">
                  Çalışan Ana Bağlantıyı Gönderin
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Hata vermemesi için doğrudan çalışan <strong>Ana Bağlantı</strong> seçili hale getirildi. Her telefonun verisi yalnızca kendi cihaz hafızasında tutulur.
                </p>
              </div>

              {/* URL Selector if ais-dev vs ais-pre exists */}
              {baseOrigin !== sharedOrigin && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-lg text-xs">
                    <button
                      type="button"
                      onClick={() => setUseSharedUrl(false)}
                      className={`flex-1 py-1.5 px-2 rounded-md font-medium transition-colors ${
                        !useSharedUrl
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Ana Bağlantı (Önerilen - Aktif)
                    </button>
                    <button
                      type="button"
                      onClick={() => setUseSharedUrl(true)}
                      className={`flex-1 py-1.5 px-2 rounded-md font-medium transition-colors ${
                        useSharedUrl
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Paylaşım Bağlantısı (ais-pre)
                    </button>
                  </div>
                  {useSharedUrl && (
                    <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      Not: <strong>ais-pre</strong> bağlantısının başka kişilerde açılması için önce AI Studio ekranının sağ üst köşesindeki <strong>Share (Paylaş)</strong> veya <strong>Deploy</strong> butonundan paylaşımın açılmış olması gerekir; aksi halde &ldquo;Page not found&rdquo; verir.
                    </p>
                  )}
                </div>
              )}

              {/* Direct URL Copy Input */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={installUrl}
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                  className="flex-1 min-w-0 min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-mono text-slate-700"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Kopyalandı</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Kopyala</span>
                    </>
                  )}
                </button>
              </div>

              {/* Action Buttons: WhatsApp & Native Share */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Share2 className="w-4 h-4" />
                  <span>WhatsApp ile Telefona Gönder</span>
                </a>

                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Bağlantıyı Paylaş</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
