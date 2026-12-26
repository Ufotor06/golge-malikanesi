import React, { useEffect, useState } from 'react';
import {
  ItemBadgeIcon,
  ManorSymbolIcon,
  SYMBOL_LABELS,
  SYMBOL_ORDER,
} from '../lib/symbols';
import type { ItemId, SymbolId } from '../types/game';

export const GUIDE_SEEN_KEY = 'golge_malikanesi_guide_seen';

export function hasSeenTutorial(): boolean {
  try {
    return window.localStorage.getItem(GUIDE_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markTutorialSeen(): void {
  try {
    window.localStorage.setItem(GUIDE_SEEN_KEY, '1');
  } catch {
    // Depolama erişilemiyorsa sessizce geç
  }
}

interface TutorialModalProps {
  open: boolean;
  onClose: () => void;
  initialStep?: number;
}

const TOTAL_STEPS = 5;
const SAMPLE_SYMBOLS: SymbolId[] = ['moon', 'sun', 'scales', 'key'];
const VENT_SAMPLE_ITEMS: { id: ItemId; label: string }[] = [
  { id: 'red_lens', label: 'Kırmızı Mercek' },
  { id: 'acid_solvent', label: 'Asit Çözücü' },
  { id: 'clock_key', label: 'Saat Anahtarı' },
  { id: 'crest_sun', label: 'Güneş Arması' },
  { id: 'crest_moon', label: 'Ay Arması' },
  { id: 'crest_star', label: 'Yıldız Arması' },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({
  open,
  onClose,
  initialStep = 0,
}) => {
  const [step, setStep] = useState<number>(initialStep);

  useEffect(() => {
    if (open) {
      const clamped = Math.max(0, Math.min(TOTAL_STEPS - 1, initialStep));
      setStep(clamped);
    }
  }, [open, initialStep]);

  const handleClose = () => {
    markTutorialSeen();
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      } else if (e.key === 'ArrowRight') {
        setStep((prev) => Math.min(TOTAL_STEPS - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setStep((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isFirst = step === 0;
  const isLast = step === TOTAL_STEPS - 1;

  const renderSlide = () => {
    switch (step) {
      case 0:
        return (
          <>
            <div className="tutorial-visual-stage tutorial-split-visual">
              <div className="tutorial-split-pane">
                <img
                  src="./images/room_library.png"
                  alt="Kütüphane — Duvar sembolleri"
                  className="tutorial-stage-img"
                />
                <div className="tutorial-callout-dot" style={{ left: '23%', top: '41%' }}>
                  <span className="tutorial-callout-ring" />
                  <span className="tutorial-callout-tag">Taş Kabartma</span>
                </div>
                <span className="tutorial-pane-badge">Kütüphane</span>
              </div>

              <div className="tutorial-split-arrow" aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14" />
                  <path d="m13 6 6 6-6 6" />
                </svg>
              </div>

              <div className="tutorial-split-pane">
                <img
                  src="./images/room_study.png"
                  alt="Çalışma Odası — Pirinç kasa"
                  className="tutorial-stage-img"
                />
                <div className="tutorial-callout-dot" style={{ left: '32%', top: '67%' }}>
                  <span className="tutorial-callout-ring" />
                  <span className="tutorial-callout-tag">Pirinç Kasa</span>
                </div>
                <span className="tutorial-pane-badge">Çalışma Odası</span>
              </div>

              <div className="tutorial-overlay-strip parchment">
                <span className="tutorial-strip-label">Örnek Şifre Sırası:</span>
                <div className="tutorial-chip-row">
                  {SAMPLE_SYMBOLS.map((sym) => (
                    <span key={sym} className="notebook-symbol-chip">
                      <ManorSymbolIcon id={sym} size={15} />
                      <span>{SYMBOL_LABELS[sym]}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="tutorial-copy">
              <h4 className="tutorial-step-title">Farklı Odalar, Ortak Gizem</h4>
              <p className="tutorial-step-text">
                Her oyuncu malikanenin farklı odalarında kilitli başlar. Senin odandaki duvarda duran
                semboller, arkadaşının odasındaki kasanın şifresidir. Tek kişilik (Solo) modda üst
                sekmelerden sekiz odaya da geçiş yapabilirsin. İlk dört odadaki kayıtları diğer kanatlardaki kilitlerle eşleştir. Rakamları not defterine iğnele; kuralı kilidin sahibi görecek.
              </p>
            </div>
          </>
        );

      case 1:
        return (
          <>
            <div className="tutorial-visual-stage">
              <img
                src="./images/room_conservatory.png"
                alt="Laboratuvar — Etkileşimli bulmaca noktaları"
                className="tutorial-stage-img"
              />
              <div className="tutorial-callout-dot" style={{ left: '20%', top: '72%' }}>
                <span className="tutorial-callout-ring" />
                <span className="tutorial-callout-tag">Gizli Parşömen</span>
              </div>
              <div className="tutorial-callout-dot solved" style={{ left: '61%', top: '56%' }}>
                <span className="tutorial-callout-ring" />
                <span className="tutorial-callout-tag">Bakır İmbik</span>
              </div>
              <div className="tutorial-callout-dot alert" style={{ left: '84%', top: '74%' }}>
                <span className="tutorial-callout-ring" />
                <span className="tutorial-callout-tag">Havalandırma</span>
              </div>
            </div>

            <div className="tutorial-legend-row">
              <span className="tutorial-legend-pill">
                <i className="legend-dot brass" />
                İncelenebilir Nesne
              </span>
              <span className="tutorial-legend-pill">
                <i className="legend-dot verdigris" />
                Çözülmüş Bulmaca
              </span>
              <span className="tutorial-legend-pill">
                <i className="legend-dot burgundy" />
                Havalandırmadan Eşya Geldi
              </span>
            </div>

            <div className="tutorial-copy">
              <h4 className="tutorial-step-title">Odaları İncele ve Bulmacaları Çöz</h4>
              <p className="tutorial-step-text">
                Sahnedeki işaretli nesnelere tıklayarak yakınlaştırılmış kilit, kadran, imbik ve saat
                panellerini aç. Bulduğun eşyalar odanın alt envanter çubuğuna eklenir.
              </p>
            </div>
          </>
        );

      case 2:
        return (
          <>
            <div className="tutorial-visual-stage">
              <img
                src="./images/guide_ventilation.png"
                alt="Pirinç havalandırma kapağı ve eşya kapsülü"
                className="tutorial-stage-img"
              />
              <div className="tutorial-overlay-strip dark">
                <span className="tutorial-strip-label light">Aktarılabilen Eşyalar:</span>
                <div className="tutorial-chip-row">
                  {VENT_SAMPLE_ITEMS.map((item) => (
                    <span key={item.id} className="tutorial-item-chip">
                      <ItemBadgeIcon id={item.id} size={14} />
                      <span>{item.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="tutorial-copy">
              <h4 className="tutorial-step-title">Havalandırma Boşluğundan Eşya Gönder</h4>
              <p className="tutorial-step-text">
                Odandaki <strong>Havalandırma</strong> kapağını aç, envanterinden bir eşya ve hedef
                odayı seçerek arkadaşına gönder. Eşya karşı odaya ulaştığında arkadaşın{' '}
                <strong>“Teslim Al”</strong> düğmesiyle envanterine alabilir.
              </p>
            </div>
          </>
        );

      case 3:
        return (
          <>
            <div className="tutorial-visual-stage">
              <img
                src="./images/guide_notebook.png"
                alt="Simya sembollü dedektif not defteri ve gaz lambası"
                className="tutorial-stage-img"
              />
              <div className="tutorial-overlay-strip parchment">
                <span className="tutorial-strip-label">Hızlı Semboller:</span>
                <div className="tutorial-chip-row icons-only">
                  {SYMBOL_ORDER.map((sym) => (
                    <span key={sym} className="tutorial-mini-symbol" title={SYMBOL_LABELS[sym]}>
                      <ManorSymbolIcon id={sym} size={16} />
                    </span>
                  ))}
                </div>
                <span className="verdigris-badge">Ortak Not Defterine İğnele</span>
              </div>
            </div>

            <div className="tutorial-copy">
              <h4 className="tutorial-step-title">
                Ortak Not Defteri, Sembollü Sohbet ve İpuçları
              </h4>
              <p className="tutorial-step-text">
                İncelediğin duvar sembollerini, iksir tariflerini veya vana sayılarını tek tıkla{' '}
                <strong>Ortak Not Defteri</strong>ne iğneleyip ekiple paylaş. Sohbetteki sembol
                çubuğuyla şekilleri tarif etmeden gönder; takılırsan üst çubuktaki{' '}
                <strong>3 kademeli İpucu</strong> defterini kullan.
              </p>
            </div>
          </>
        );

      default:
        return (
          <>
            <div className="tutorial-visual-stage">
              <img
                src="./images/room_cellar.png"
                alt="Mahzen — Buhar vanaları, paslı sandık ve büyük çıkış kapısı"
                className="tutorial-stage-img"
              />
              <div className="tutorial-callout-dot" style={{ left: '14%', top: '47%' }}>
                <span className="tutorial-callout-ring" />
                <span className="tutorial-callout-tag">Buhar Vanaları</span>
              </div>
              <div className="tutorial-callout-dot" style={{ left: '29%', top: '72%' }}>
                <span className="tutorial-callout-ring" />
                <span className="tutorial-callout-tag">Paslı Sandık</span>
              </div>
              <div className="tutorial-callout-dot alert" style={{ left: '66%', top: '48%' }}>
                <span className="tutorial-callout-ring" />
                <span className="tutorial-callout-tag">Büyük Çıkış Kapısı</span>
              </div>

              <div className="tutorial-overlay-strip dark">
                <span className="tutorial-strip-label light">Kaçış Kontrolü:</span>
                <div className="tutorial-chip-row">
                  <span className="tutorial-item-chip">3 Arma (Güneş · Ay · Yıldız)</span>
                  <span className="tutorial-item-chip">+</span>
                  <span className="tutorial-item-chip">Gümüş Kulp</span>
                  <span className="tutorial-item-chip">+</span>
                  <span className="tutorial-item-chip">4 Haneli Şifre</span>
                </div>
              </div>
            </div>

            <div className="tutorial-copy">
              <h4 className="tutorial-step-title">3 Arma, Gümüş Kulp ve Kaçış Kapısı</h4>
              <p className="tutorial-step-text">
                Dört yeni kanattaki 16 kilidi aç. Ardından <strong>Güneş, Ay ve Yıldız Armaları</strong> ile{' '}
                <strong>Gümüş Kulp</strong>u Mahzen&apos;de topla, iki yarıdan oluşan 4 haneli
                şifreyi gir ve kapıyı aç! İstediğin an üst çubuktaki <strong>Rehber</strong> veya{' '}
                <strong>Çıkış</strong> düğmelerini kullanabilirsin.
              </p>
            </div>
          </>
        );
    }
  };

  return (
    <div
      id="modal-tutorial"
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Kaşif Rehberi — Nasıl Oynanır?"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="modal-frame tutorial-frame">
        <div className="modal-header">
          <div className="tutorial-header-meta">
            <h3>Kaşif Rehberi — Nasıl Oynanır?</h3>
            <p className="modal-header-sub">Adım {step + 1} / {TOTAL_STEPS}</p>
          </div>
          <button
            id="btn-skip-guide-top"
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleClose}
          >
            Rehberi Geç
          </button>
        </div>

        <div className="modal-body tutorial-body">
          {renderSlide()}

          <div className="tutorial-steps-bar" role="tablist" aria-label="Rehber Adımları">
            {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
              <button
                key={idx}
                id={`btn-guide-step-${idx + 1}`}
                type="button"
                role="tab"
                aria-selected={step === idx}
                aria-label={`${idx + 1}. Adım`}
                className={`tutorial-step-dot ${step === idx ? 'active' : idx < step ? 'done' : ''}`}
                onClick={() => setStep(idx)}
              />
            ))}
          </div>

          <div className="tutorial-footer">
            <button
              id="btn-skip-guide"
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleClose}
            >
              Rehberi Geç
            </button>

            <div className="tutorial-nav-actions">
              <button
                id="btn-guide-prev"
                type="button"
                className="btn btn-sm"
                disabled={isFirst}
                onClick={() => setStep((prev) => Math.max(0, prev - 1))}
              >
                Önceki
              </button>
              {isLast ? (
                <button
                  id="btn-finish-guide"
                  type="button"
                  className="btn btn-brass btn-sm"
                  onClick={handleClose}
                >
                  Anladım, Başlayalım
                </button>
              ) : (
                <button
                  id="btn-guide-next"
                  type="button"
                  className="btn btn-brass btn-sm"
                  onClick={() => setStep((prev) => Math.min(TOTAL_STEPS - 1, prev + 1))}
                >
                  Sonraki
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
