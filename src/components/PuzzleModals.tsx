import React, { useState } from 'react';
import { manorAudio } from '../lib/audio';
import {
  BOOK_META,
  FlaskIcon,
  ItemBadgeIcon,
  ManorSymbolIcon,
  POTION_META,
  SYMBOL_LABELS,
  SYMBOL_ORDER,
} from '../lib/symbols';
import type {
  BookId,
  GameStateSnapshot,
  HotspotId,
  ItemId,
  NotebookType,
  PotionId,
  RoomId,
  SymbolId,
} from '../types/game';

const POTION_LIST: PotionId[] = ['emerald', 'amber', 'ruby', 'sapphire', 'obsidian'];
const BOOK_LIST: BookId[] = ['crimson', 'emerald', 'navy', 'gold'];
const CREST_LIST: ItemId[] = ['crest_sun', 'crest_moon', 'crest_star'];

interface PuzzleModalsProps {
  hotspot: HotspotId | null;
  activeRoom: RoomId;
  state: GameStateSnapshot;
  feedback: { ok: boolean; message: string } | null;
  onClose: () => void;
  onPuzzleAction: (roomId: RoomId, action: string, payload?: Record<string, unknown>) => void;
  onPinNote: (entry: {
    type: NotebookType;
    title: string;
    text?: string;
    symbols?: SymbolId[];
    values?: unknown;
  }) => void;
}

export const PuzzleModals: React.FC<PuzzleModalsProps> = ({
  hotspot,
  activeRoom,
  state,
  feedback,
  onClose,
  onPuzzleAction,
  onPinNote,
}) => {
  // Kasa (4 sembol yuvası)
  const [safeIndices, setSafeIndices] = useState<[number, number, number, number]>([0, 1, 2, 3]);
  // İmbik (3 şişe seçimi)
  const [selectedFlasks, setSelectedFlasks] = useState<PotionId[]>([]);
  // Buhar vanaları (1..6)
  const [valveLevels, setValveLevels] = useState<[number, number, number]>([1, 1, 1]);
  // Kitaplık (4 kitap sırası)
  const [bookSelection, setBookSelection] = useState<BookId[]>([]);
  // Sarkaçlı saat
  const [clockHour, setClockHour] = useState<number>(12);
  const [clockMinute, setClockMinute] = useState<number>(0);
  // Çıkış kapısı şifre tuş takımı
  const [gateCode, setGateCode] = useState<string>('');

  if (!hotspot || hotspot === 'vent') return null;

  const inventory = state.roomInventories[activeRoom] || [];

  const renderFeedback = () =>
    feedback ? (
      <div className={`puzzle-feedback ${feedback.ok ? 'ok' : 'err'}`} role="alert">
        {feedback.message}
      </div>
    ) : null;

  const wrapModal = (title: string, subtitle: string, body: React.ReactNode, footer?: React.ReactNode, wide = false) => (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`modal-frame ${wide ? 'wide' : ''}`}>
        <div className="modal-header">
          <div>
            <h3>{title}</h3>
            <p className="modal-header-sub">{subtitle}</p>
          </div>
          <button
            id="btn-close-puzzle-modal"
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
          >
            Kapat
          </button>
        </div>
        <div className="modal-body">
          {body}
          {renderFeedback()}
        </div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );

  // 1) Kütüphane — Duvar Sembolleri
  if (hotspot === 'wall_symbols') {
    const symbols = state.clues.wallSymbols || [];
    return wrapModal(
      'Taş Kabartma Sembolleri',
      'Kütüphane • Sol Duvar',
      <>
        <p className="modal-intro">
          Eski taş duvara kazınmış dört simya işareti sırasıyla parlıyor. Çalışma
          Odasındaki pirinç kasanın kadranlarıyla birebir eşleşiyor olabilirler.
        </p>
        <div className="symbol-frieze">
          {symbols.map((sym, idx) => (
            <div key={`${sym}-${idx}`} className="symbol-tablet">
              <span className="symbol-tablet-order">{idx + 1}. Sembol</span>
              <ManorSymbolIcon id={sym} size={42} />
              <span className="symbol-tablet-name">{SYMBOL_LABELS[sym]}</span>
            </div>
          ))}
        </div>
      </>,
      <>
        <button
          id="btn-pin-wall-symbols"
          type="button"
          className="btn btn-brass"
          onClick={() => {
            manorAudio.playDialClick();
            onPinNote({
              type: 'symbols',
              title: 'Kütüphane Duvar Sembolleri',
              text: symbols.map((s) => SYMBOL_LABELS[s]).join(' → '),
              symbols,
            });
          }}
        >
          Ortak Not Defterine İğnele
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Tamam
        </button>
      </>
    );
  }

  // 2) Çalışma Odası — Pirinç Kasa
  if (hotspot === 'safe') {
    const isSolved = state.solved.safe;
    const cycleSlot = (slotIdx: number, delta: number) => {
      manorAudio.playDialClick();
      setSafeIndices((prev) => {
        const next = [...prev] as [number, number, number, number];
        next[slotIdx] = (next[slotIdx] + delta + SYMBOL_ORDER.length) % SYMBOL_ORDER.length;
        return next;
      });
    };

    const selectedSymbols = safeIndices.map((i) => SYMBOL_ORDER[i]);

    return wrapModal(
      'Pirinç Kasa',
      'Çalışma Odası • Dörtlü Sembol Kilidi',
      <>
        {isSolved ? (
          <div className="revealed-code-banner">
            <div>
              <strong>Kasa Açık</strong>
              <div style={{ fontSize: '0.84rem', marginTop: '0.2rem' }}>
                İçinden <em>Kırmızı Mercek</em> ve <em>Güneş Arması</em> alındı.
                Merceği havalandırmayla Laboratuvara, Armayı Mahzene gönderin.
              </div>
            </div>
          </div>
        ) : (
          <>
            <p className="modal-intro">
              Kasanın dört döner pirinç halkasını Kütüphane duvarındaki doğru simge
              sırasına getirip kilidi çevirin.
            </p>
            <div className="safe-slots">
              {safeIndices.map((symIdx, slotIdx) => {
                const sym = SYMBOL_ORDER[symIdx];
                return (
                  <div key={slotIdx} className="safe-slot-dial">
                    <button
                      id={`btn-safe-up-${slotIdx}`}
                      type="button"
                      className="safe-dial-btn"
                      onClick={() => cycleSlot(slotIdx, -1)}
                      aria-label={`${slotIdx + 1}. kadran yukarı`}
                    >
                      ▲
                    </button>
                    <div className="safe-dial-face">
                      <ManorSymbolIcon id={sym} size={34} />
                    </div>
                    <span className="safe-dial-label">{SYMBOL_LABELS[sym]}</span>
                    <button
                      id={`btn-safe-down-${slotIdx}`}
                      type="button"
                      className="safe-dial-btn"
                      onClick={() => cycleSlot(slotIdx, 1)}
                      aria-label={`${slotIdx + 1}. kadran aşağı`}
                    >
                      ▼
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </>,
      !isSolved ? (
        <button
          id="btn-submit-safe"
          type="button"
          className="btn btn-brass"
          onClick={() => onPuzzleAction('study', 'solve_safe', { symbols: selectedSymbols })}
        >
          Kilidi Aç
        </button>
      ) : undefined
    );
  }

  // 3) Laboratuvar — Kırmızı Mercekli Parşömen
  if (hotspot === 'parchment') {
    const revealed = state.solved.parchmentRevealed;
    const hasLens = inventory.includes('red_lens');
    const recipe = state.clues.potionRecipe || [];
    const valves = state.clues.valveTargets || [];

    return wrapModal(
      'Gizli Parşömen',
      'Laboratuvar • Kırmızı Mürekkep Şifresi',
      <>
        <div className={`parchment-card parchment-stage ${revealed ? 'lens-active' : ''}`}>
          {!revealed ? (
            <div className="parchment-obscured">
              <p style={{ margin: '0 0 0.6rem', fontSize: '0.96rem' }}>
                Parşömen yüzeyinde yalnızca karmaşık kırmızı çizgiler görünüyor.
                Gizli yazıyı okumak için optik bir <strong>Kırmızı Mercek</strong> gerekiyor.
              </p>
              <p style={{ margin: 0, fontSize: '0.82rem' }}>
                {hasLens
                  ? 'Envanterinizde Kırmızı Mercek hazır! Aşağıdaki düğmeyle üzerine tutun.'
                  : 'Mercek henüz bu odanın envanterinde değil. Çalışma Odasından havalandırmayla isteyin.'}
              </p>
            </div>
          ) : (
            <>
              <h4 style={{ margin: 0, fontSize: '1rem' }}>
                Kırmızı Mercek Altında Ortaya Çıkan Not
              </h4>
              <div className="clue-grid-2">
                <div className="clue-subbox">
                  <h4>İmbik Karışım Sırası</h4>
                  <div className="potion-recipe-row">
                    {recipe.map((p, idx) => (
                      <span key={`${p}-${idx}`} className="potion-pill">
                        <span style={{ opacity: 0.7 }}>{idx + 1}.</span>
                        <span
                          className="potion-swatch"
                          style={{ background: POTION_META[p].color }}
                        />
                        <span>{POTION_META[p].label}</span>
                      </span>
                    ))}
                  </div>
                </div>
                <div className="clue-subbox">
                  <h4>Mahzen Vana Basınçları</h4>
                  <div className="valve-clue-row">
                    {valves.map((v, idx) => (
                      <div key={idx} className="valve-clue-badge">
                        <small>{idx + 1}. Vana</small>
                        <strong>{v}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </>,
      <>
        {!revealed ? (
          <button
            id="btn-use-red-lens"
            type="button"
            className="btn btn-burgundy"
            disabled={!hasLens}
            onClick={() => onPuzzleAction('conservatory', 'use_red_lens')}
          >
            Kırmızı Merceği Uygula
          </button>
        ) : (
          <>
            <button
              id="btn-pin-potion"
              type="button"
              className="btn btn-sm"
              onClick={() => {
                manorAudio.playDialClick();
                onPinNote({
                  type: 'potion',
                  title: 'İksir Karışım Sırası',
                  text: recipe.map((p, i) => `${i + 1}. ${POTION_META[p].label}`).join(' → '),
                  values: recipe,
                });
              }}
            >
              İksir Sırasını İğnele
            </button>
            <button
              id="btn-pin-valves"
              type="button"
              className="btn btn-brass btn-sm"
              onClick={() => {
                manorAudio.playDialClick();
                onPinNote({
                  type: 'valves',
                  title: 'Mahzen Vana Basınçları',
                  text: `1. Vana: ${valves[0]}  •  2. Vana: ${valves[1]}  •  3. Vana: ${valves[2]}`,
                  values: valves,
                });
              }}
            >
              Vana Değerlerini İğnele
            </button>
          </>
        )}
      </>,
      true
    );
  }

  // 4) Laboratuvar — Bakır İmbik (5 şişe)
  if (hotspot === 'alembic') {
    const isSolved = state.solved.alembic;
    const toggleFlask = (id: PotionId) => {
      manorAudio.playGlassClink();
      setSelectedFlasks((prev) => {
        if (prev.includes(id)) {
          return prev.filter((item) => item !== id);
        }
        if (prev.length >= 3) return prev;
        return [...prev, id];
      });
    };

    return wrapModal(
      'Bakır İmbik ve Şişe Rafı',
      'Laboratuvar • 3 Şişelik Damıtma',
      <>
        {isSolved ? (
          <div className="revealed-code-banner">
            <div>
              <strong>Damıtma Tamamlandı</strong>
              <div style={{ fontSize: '0.84rem', marginTop: '0.2rem' }}>
                <em>Asit Çözücü</em> ve <em>Ay Arması</em> hazır. Her ikisini de
                havalandırmayla Mahzene gönderebilirsiniz.
              </div>
            </div>
          </div>
        ) : (
          <>
            <p className="modal-intro">
              Üç farklı şişeyi doğru sırayla bakır imbiğe ekleyin. Şişelere tıklayarak
              hazneye koyabilir veya çıkarabilirsiniz.
            </p>
            <div className="flask-shelf">
              {POTION_LIST.map((pId) => {
                const selectedIdx = selectedFlasks.indexOf(pId);
                return (
                  <button
                    key={pId}
                    id={`btn-flask-${pId}`}
                    type="button"
                    className={`flask-btn ${selectedIdx !== -1 ? 'selected' : ''}`}
                    onClick={() => toggleFlask(pId)}
                  >
                    <FlaskIcon id={pId} size={38} />
                    <span className="flask-label">{POTION_META[pId].label}</span>
                    {selectedIdx !== -1 && (
                      <span className="wax-badge">{selectedIdx + 1}. Sıra</span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="alembic-tray">
              <div className="alembic-slots">
                {[0, 1, 2].map((idx) => {
                  const chosen = selectedFlasks[idx];
                  return (
                    <span key={idx} className={`alembic-slot ${chosen ? 'filled' : ''}`}>
                      {chosen ? (
                        <>
                          <span
                            className="potion-swatch"
                            style={{ background: POTION_META[chosen].color }}
                          />
                          <span>{POTION_META[chosen].label.split(' ')[0]}</span>
                        </>
                      ) : (
                        `${idx + 1}. Damla`
                      )}
                    </span>
                  );
                })}
              </div>
              <button
                id="btn-clear-alembic"
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  manorAudio.playDialClick();
                  setSelectedFlasks([]);
                }}
              >
                Temizle
              </button>
            </div>
          </>
        )}
      </>,
      !isSolved ? (
        <button
          id="btn-brew-potion"
          type="button"
          className="btn btn-brass"
          disabled={selectedFlasks.length !== 3}
          onClick={() =>
            onPuzzleAction('conservatory', 'brew_potion', { bottles: selectedFlasks })
          }
        >
          Karışımı Damıt
        </button>
      ) : undefined,
      true
    );
  }

  // 5) Mahzen — Paslı Demir Sandık
  if (hotspot === 'rusted_chest') {
    const isSolved = state.solved.rustedChest;
    const hasAcid = inventory.includes('acid_solvent');
    const bookOrder = state.clues.bookOrder || [];

    return wrapModal(
      'Paslı Demir Sandık',
      'Mahzen • Zincirli Hazine Sandığı',
      <>
        {!isSolved ? (
          <div className="chest-illustration">
            <p className="modal-intro" style={{ marginBottom: '0.6rem' }}>
              Sandığın kapağı kalın, paslanmış demir zincirlerle mühürlenmiş. Kırmak
              imkansız; güçlü bir <strong>Asit Çözücü</strong> zincirleri eritebilir.
            </p>
            <p style={{ margin: 0, fontSize: '0.84rem', color: hasAcid ? '#67ad97' : '#b5a48b' }}>
              {hasAcid
                ? 'Asit Çözücü envanterinizde hazır.'
                : 'Önce Laboratuvarda damıtma yapıp Asit Çözücüyü havalandırmayla Mahzene getirin.'}
            </p>
          </div>
        ) : (
          <div className="parchment-card" style={{ padding: '1.15rem' }}>
            <h4 style={{ margin: '0 0 0.45rem' }}>Sandıktan Çıkanlar</h4>
            <p style={{ margin: '0 0 0.65rem', fontSize: '0.88rem' }}>
              <strong>Saat Anahtarı</strong> Mahzen envanterine eklendi (Çalışma Odasındaki
              sarkaçlı saate gönderin). İç kapakta ise Kütüphane kitaplık sırası yazılı:
            </p>
            <div className="book-order-strip">
              {bookOrder.map((bId, idx) => (
                <span
                  key={bId}
                  className="book-spine-chip"
                  style={{ background: BOOK_META[bId].bg }}
                >
                  <strong>{idx + 1}.</strong> {BOOK_META[bId].label}
                </span>
              ))}
            </div>
          </div>
        )}
      </>,
      <>
        {!isSolved ? (
          <button
            id="btn-open-rusted-chest"
            type="button"
            className="btn btn-verdigris"
            disabled={!hasAcid}
            onClick={() => onPuzzleAction('cellar', 'open_rusted_chest')}
          >
            Asit Çözücü Dök
          </button>
        ) : (
          <button
            id="btn-pin-book-order"
            type="button"
            className="btn btn-brass"
            onClick={() => {
              manorAudio.playDialClick();
              onPinNote({
                type: 'books',
                title: 'Kitaplık Cilt Sırası',
                text: bookOrder.map((b, i) => `${i + 1}. ${BOOK_META[b].label}`).join(' → '),
                values: bookOrder,
              });
            }}
          >
            Kitap Sırasını İğnele
          </button>
        )}
      </>
    );
  }

  // 6) Mahzen — Buhar Basınç Vanaları
  if (hotspot === 'valves') {
    const isSolved = state.solved.valves;
    const clockTime = state.clues.clockTime;
    const adjustValve = (idx: number, delta: number) => {
      manorAudio.playValveTurn();
      setValveLevels((prev) => {
        const next = [...prev] as [number, number, number];
        next[idx] = Math.max(1, Math.min(6, next[idx] + delta));
        return next;
      });
    };

    const clockLabel = clockTime
      ? `${String(clockTime.hour).padStart(2, '0')}:${String(clockTime.minute).padStart(2, '0')}`
      : '';

    return wrapModal(
      'Buhar Basınç Vanaları',
      'Mahzen • Batı Duvarı Boru Hattı',
      <>
        {isSolved && clockTime ? (
          <div className="revealed-code-banner">
            <div>
              <div style={{ fontSize: '0.82rem' }}>
                Basınç dengelendi! Taş duvardaki gaz lambası yandı ve saat kabartması
                görünür oldu:
              </div>
              <strong style={{ display: 'block', marginTop: '0.25rem' }}>{clockLabel}</strong>
            </div>
            <button
              id="btn-pin-clock-time"
              type="button"
              className="btn btn-brass btn-sm"
              onClick={() => {
                manorAudio.playDialClick();
                onPinNote({
                  type: 'clock',
                  title: 'Sarkaçlı Saat Hedefi',
                  text: `Büyük saat ${clockLabel} konumuna kurulmalı.`,
                  values: clockTime,
                });
              }}
            >
              Saati İğnele
            </button>
          </div>
        ) : (
          <>
            <p className="modal-intro">
              Üç pirinç vanayı Laboratuvardaki kırmızı mercekli parşömende yazan
              basınç kademelerine (1–6) ayarlayıp uygulayın.
            </p>
            <div className="valves-grid">
              {valveLevels.map((lvl, idx) => (
                <div key={idx} className="valve-unit">
                  <span className="field-label" style={{ margin: 0 }}>
                    {idx + 1}. Vana
                  </span>
                  <div
                    className="valve-wheel"
                    style={{ transform: `rotate(${(lvl - 1) * 48}deg)` }}
                  >
                    <div className="valve-spoke" />
                    <div className="valve-spoke" />
                    <div
                      className="valve-hub"
                      style={{ transform: `rotate(-${(lvl - 1) * 48}deg)` }}
                    >
                      {lvl}
                    </div>
                  </div>
                  <div className="valve-controls">
                    <button
                      id={`btn-valve-dec-${idx}`}
                      type="button"
                      className="btn btn-sm"
                      disabled={lvl <= 1}
                      onClick={() => adjustValve(idx, -1)}
                    >
                      −
                    </button>
                    <button
                      id={`btn-valve-inc-${idx}`}
                      type="button"
                      className="btn btn-sm"
                      disabled={lvl >= 6}
                      onClick={() => adjustValve(idx, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </>,
      !isSolved ? (
        <button
          id="btn-submit-valves"
          type="button"
          className="btn btn-brass"
          onClick={() => onPuzzleAction('cellar', 'set_valves', { levels: valveLevels })}
        >
          Basıncı Dengele
        </button>
      ) : undefined
    );
  }

  // 7) Kütüphane — Etkileşimli Kitaplık
  if (hotspot === 'bookshelf') {
    const isSolved = state.solved.bookshelf;
    const part1 = state.clues.finalCodePart1;

    const handleBookClick = (bId: BookId) => {
      manorAudio.playDialClick();
      setBookSelection((prev) => {
        if (prev.includes(bId)) return prev.filter((item) => item !== bId);
        return [...prev, bId];
      });
    };

    return wrapModal(
      'Maun Kitaplık',
      'Kütüphane • Dört Mühürlü Cilt',
      <>
        {isSolved && part1 ? (
          <div className="revealed-code-banner">
            <div>
              <div style={{ fontSize: '0.84rem' }}>
                Gizli bölme açıldı! <em>Yıldız Arması</em> envanterinize eklendi.
                Çıkış şifresinin ilk iki hanesi:
              </div>
              <strong style={{ display: 'block', marginTop: '0.25rem' }}>{part1} __</strong>
            </div>
            <button
              id="btn-pin-code-part1"
              type="button"
              className="btn btn-brass btn-sm"
              onClick={() => {
                manorAudio.playDialClick();
                onPinNote({
                  type: 'code',
                  title: 'Çıkış Şifresi (İlk İki Hane)',
                  text: `Kütüphaneden bulunan ilk bölüm: ${part1}`,
                  values: { part: 1, code: part1 },
                });
              }}
            >
              Şifreyi İğnele
            </button>
          </div>
        ) : (
          <>
            <p className="modal-intro">
              Mahzendeki paslı sandıkta bulunan sıraya göre dört deri ciltli kitabı
              çekip gizli bölmeyi açın.
            </p>
            <div className="bookshelf-row">
              {BOOK_LIST.map((bId) => {
                const meta = BOOK_META[bId];
                const idx = bookSelection.indexOf(bId);
                return (
                  <button
                    key={bId}
                    id={`btn-book-${bId}`}
                    type="button"
                    className={`book-volume-btn ${idx !== -1 ? 'selected' : ''}`}
                    style={{ background: meta.bg }}
                    onClick={() => handleBookClick(bId)}
                  >
                    <span
                      style={{
                        width: '100%',
                        height: '3px',
                        background: meta.stripe,
                        opacity: 0.85,
                      }}
                    />
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}>
                      {idx !== -1 && <span className="book-order-badge">{idx + 1}</span>}
                      <span className="book-title">{meta.label}</span>
                      <span style={{ fontSize: '0.7rem', opacity: 0.78 }}>{meta.subtitle}</span>
                    </div>
                    <span
                      style={{
                        width: '100%',
                        height: '3px',
                        background: meta.stripe,
                        opacity: 0.85,
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </>
        )}
      </>,
      !isSolved ? (
        <>
          <button
            id="btn-reset-books"
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setBookSelection([])}
          >
            Sıfırla
          </button>
          <button
            id="btn-submit-books"
            type="button"
            className="btn btn-brass"
            disabled={bookSelection.length !== 4}
            onClick={() => onPuzzleAction('library', 'solve_bookshelf', { books: bookSelection })}
          >
            Bölmeyi Aç
          </button>
        </>
      ) : undefined
    );
  }

  // 8) Çalışma Odası — Sarkaçlı Saat
  if (hotspot === 'clock') {
    const isSolved = state.solved.clock;
    const hasKey = inventory.includes('clock_key');
    const part2 = state.clues.finalCodePart2;
    const hourAngle = ((clockHour % 12) + clockMinute / 60) * 30;
    const minuteAngle = clockMinute * 6;
    const formatted = `${String(clockHour).padStart(2, '0')}:${String(clockMinute).padStart(2, '0')}`;

    return wrapModal(
      'Büyük Sarkaçlı Saat',
      'Çalışma Odası • Kurmalı Mekanizma',
      <>
        {isSolved && part2 ? (
          <div className="revealed-code-banner">
            <div>
              <div style={{ fontSize: '0.84rem' }}>
                Saat çanı yankılandı! <em>Gümüş Kapı Kolu</em> envanterinize eklendi.
                Çıkış şifresinin son iki hanesi:
              </div>
              <strong style={{ display: 'block', marginTop: '0.25rem' }}>__ {part2}</strong>
            </div>
            <button
              id="btn-pin-code-part2"
              type="button"
              className="btn btn-brass btn-sm"
              onClick={() => {
                manorAudio.playDialClick();
                onPinNote({
                  type: 'code',
                  title: 'Çıkış Şifresi (Son İki Hane)',
                  text: `Çalışma Odasından bulunan son bölüm: ${part2}`,
                  values: { part: 2, code: part2 },
                });
              }}
            >
              Şifreyi İğnele
            </button>
          </div>
        ) : (
          <div className="clock-layout">
            <div className="clock-face-wrap">
              <svg width="200" height="200" viewBox="0 0 200 200" aria-label={`Saat ${formatted}`}>
                <circle cx="100" cy="100" r="92" fill="#18120c" stroke="#c89643" strokeWidth="5" />
                <circle cx="100" cy="100" r="82" fill="#efe4cf" stroke="#8a6429" strokeWidth="2" />
                {Array.from({ length: 12 }).map((_, i) => {
                  const angle = (i * 30 - 90) * (Math.PI / 180);
                  const x1 = 100 + Math.cos(angle) * 68;
                  const y1 = 100 + Math.sin(angle) * 68;
                  const x2 = 100 + Math.cos(angle) * 77;
                  const y2 = 100 + Math.sin(angle) * 77;
                  const tx = 100 + Math.cos(angle) * 56;
                  const ty = 100 + Math.sin(angle) * 56 + 4;
                  const label = i === 0 ? 12 : i;
                  return (
                    <g key={i}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#261b12" strokeWidth={i % 3 === 0 ? 3 : 1.5} />
                      <text
                        x={tx}
                        y={ty}
                        textAnchor="middle"
                        fill="#261b12"
                        fontSize="12"
                        fontFamily="Cinzel, Georgia, serif"
                        fontWeight="700"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}
                {/* Akrep */}
                <line
                  x1="100"
                  y1="100"
                  x2="100"
                  y2="54"
                  stroke="#261b12"
                  strokeWidth="5"
                  strokeLinecap="round"
                  transform={`rotate(${hourAngle} 100 100)`}
                />
                {/* Yelkovan */}
                <line
                  x1="100"
                  y1="100"
                  x2="100"
                  y2="36"
                  stroke="#8f2d38"
                  strokeWidth="3"
                  strokeLinecap="round"
                  transform={`rotate(${minuteAngle} 100 100)`}
                />
                <circle cx="100" cy="100" r="6" fill="#c89643" stroke="#261b12" strokeWidth="2" />
              </svg>
            </div>
            <div className="clock-controls">
              <div className="clock-readout">{formatted}</div>
              <div className="slider-row">
                <label htmlFor="range-clock-hour">
                  <span>Saat (Akrep)</span>
                  <strong>{clockHour}</strong>
                </label>
                <input
                  id="range-clock-hour"
                  type="range"
                  min={1}
                  max={12}
                  step={1}
                  value={clockHour}
                  onChange={(e) => {
                    manorAudio.playDialClick();
                    setClockHour(Number(e.target.value));
                  }}
                />
              </div>
              <div className="slider-row">
                <label htmlFor="range-clock-minute">
                  <span>Dakika (Yelkovan)</span>
                  <strong>{String(clockMinute).padStart(2, '0')}</strong>
                </label>
                <input
                  id="range-clock-minute"
                  type="range"
                  min={0}
                  max={55}
                  step={5}
                  value={clockMinute}
                  onChange={(e) => {
                    manorAudio.playDialClick();
                    setClockMinute(Number(e.target.value));
                  }}
                />
              </div>
              <p className="modal-intro" style={{ fontSize: '0.82rem' }}>
                {hasKey
                  ? 'Saat Anahtarı envanterinizde hazır. Mahzen kabartmasındaki saati ayarlayıp kurun.'
                  : 'Saati kurmak için önce Mahzendeki sandıktan çıkan Saat Anahtarını bu odaya gönderin.'}
              </p>
            </div>
          </div>
        )}
      </>,
      !isSolved ? (
        <button
          id="btn-submit-clock"
          type="button"
          className="btn btn-brass"
          disabled={!hasKey}
          onClick={() =>
            onPuzzleAction('study', 'solve_clock', { hour: clockHour, minute: clockMinute })
          }
        >
          Anahtarla Kur ve Çalıştır
        </button>
      ) : undefined
    );
  }

  // 9) Mahzen — Büyük Çıkış Kapısı
  const { crestsInserted, handleAttached } = state.gateProgress;
  const readyForCode = crestsInserted.length === 3 && handleAttached;

  const appendDigit = (digit: string) => {
    manorAudio.playDialClick();
    setGateCode((prev) => (prev.length >= 4 ? prev : prev + digit));
  };

  return wrapModal(
    'Büyük Çıkış Kapısı',
    'Mahzen • Son Mühür ve Şifre Kilidi',
    <>
      <p className="modal-intro">
        Üç armayı yuvalarına yerleştirin, gümüş kapı kolunu takın ve ardından
        Kanat kilitleri: {state.locks.filter(l=>l.done).length}/{state.locks.length}. Tüm kilitleri açıp Kütüphane ile Çalışma Odasından elde edilen 4 haneli pirinç şifreyi girin.
      </p>

      <div className="gate-sockets">
        {CREST_LIST.map((crestId) => {
          const inserted = crestsInserted.includes(crestId);
          const inInv = inventory.includes(crestId);
          const meta = state.itemsMeta[crestId];
          return (
            <div key={crestId} className={`gate-socket ${inserted ? 'filled' : ''}`}>
              <ItemBadgeIcon id={crestId} size={26} />
              <span className="gate-socket-title">{meta?.name ?? crestId}</span>
              {inserted ? (
                <span className="verdigris-badge">Takıldı</span>
              ) : (
                <button
                  id={`btn-gate-insert-${crestId}`}
                  type="button"
                  className="btn btn-sm btn-brass"
                  disabled={!inInv}
                  onClick={() => onPuzzleAction('cellar', 'gate_insert_item', { itemId: crestId })}
                >
                  {inInv ? 'Yerleştir' : 'Eksik'}
                </button>
              )}
            </div>
          );
        })}

        <div className={`gate-socket ${handleAttached ? 'filled' : ''}`}>
          <ItemBadgeIcon id="silver_handle" size={26} />
          <span className="gate-socket-title">Gümüş Kapı Kolu</span>
          {handleAttached ? (
            <span className="verdigris-badge">Takıldı</span>
          ) : (
            <button
              id="btn-gate-insert-silver_handle"
              type="button"
              className="btn btn-sm btn-brass"
              disabled={!inventory.includes('silver_handle')}
              onClick={() =>
                onPuzzleAction('cellar', 'gate_insert_item', { itemId: 'silver_handle' })
              }
            >
              {inventory.includes('silver_handle') ? 'Tak' : 'Eksik'}
            </button>
          )}
        </div>
      </div>

      <div className="keypad-wrap">
        <div id="gate-keypad-screen" className="keypad-screen">
          {gateCode.padEnd(4, '•')}
        </div>
        <div className="keypad-grid">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Sil', '0', 'Aç'].map((key) => (
            <button
              key={key}
              id={`btn-keypad-${key === 'Sil' ? 'clear' : key === 'Aç' ? 'submit' : key}`}
              type="button"
              className={`keypad-key ${key === 'Aç' ? 'btn-brass' : ''}`}
              disabled={key === 'Aç' && (!readyForCode || gateCode.length !== 4)}
              onClick={() => {
                if (key === 'Sil') {
                  manorAudio.playDialClick();
                  setGateCode((prev) => prev.slice(0, -1));
                } else if (key === 'Aç') {
                  onPuzzleAction('cellar', 'gate_submit_code', { code: gateCode });
                } else {
                  appendDigit(key);
                }
              }}
            >
              {key}
            </button>
          ))}
        </div>
        {!readyForCode && (
          <p className="modal-intro" style={{ textAlign: 'center', fontSize: '0.8rem' }}>
            Şifre kilidi, üç arma ve gümüş kapı kolu takıldığında etkinleşir.
          </p>
        )}
      </div>
    </>,
    undefined,
    true
  );
};
