import React, { useEffect, useRef, useState } from 'react';
import { ManorSymbolIcon, SYMBOL_LABELS, SYMBOL_ORDER } from '../lib/symbols';
import type { GameStateSnapshot, NotebookType, SymbolId } from '../types/game';

interface SidePanelProps {
  state: GameStateSnapshot;
  visible: boolean;
  mobileHidden: boolean;
  onPinNote: (entry: { type: NotebookType; title: string; text?: string; symbols?: SymbolId[] }) => void;
  onSendChat: (text: string, symbols?: SymbolId[]) => void;
}

export const SidePanel: React.FC<SidePanelProps> = ({
  state,
  visible,
  mobileHidden,
  onPinNote,
  onSendChat,
}) => {
  const [tab, setTab] = useState<'notebook' | 'chat'>('notebook');
  const [noteText, setNoteText] = useState('');
  const [chatText, setChatText] = useState('');
  const [queuedSymbols, setQueuedSymbols] = useState<SymbolId[]>([]);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (tab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [state.chat.length, tab]);

  if (!visible && mobileHidden) {
    return <aside className="side-panel mobile-hidden" aria-hidden="true" />;
  }

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (!trimmed) return;
    onPinNote({
      type: 'note',
      title: 'Kaşif Notu',
      text: trimmed,
    });
    setNoteText('');
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed && queuedSymbols.length === 0) return;
    onSendChat(trimmed, queuedSymbols.length > 0 ? queuedSymbols : undefined);
    setChatText('');
    setQueuedSymbols([]);
  };

  const handleQueueSymbol = (sym: SymbolId) => {
    setQueuedSymbols((prev) => (prev.length >= 6 ? prev : [...prev, sym]));
  };

  return (
    <aside
      className={`side-panel ${mobileHidden ? 'mobile-hidden' : ''}`}
      aria-label="Ortak Not Defteri ve Sohbet"
    >
      <div className="side-panel-tabs" role="tablist">
        <button
          id="tab-panel-notebook"
          role="tab"
          type="button"
          aria-selected={tab === 'notebook'}
          className={`side-tab-btn ${tab === 'notebook' ? 'active' : ''}`}
          onClick={() => setTab('notebook')}
        >
          Ortak Not Defteri ({state.notebook.length})
        </button>
        <button
          id="tab-panel-chat"
          role="tab"
          type="button"
          aria-selected={tab === 'chat'}
          className={`side-tab-btn ${tab === 'chat' ? 'active' : ''}`}
          onClick={() => setTab('chat')}
        >
          Canlı Sohbet ({state.chat.length})
        </button>
      </div>

      {tab === 'notebook' ? (
        <>
          <div className="side-panel-body">
            {state.notebook.length === 0 ? (
              <p className="modal-intro" style={{ fontSize: '0.84rem', textAlign: 'center', marginTop: '1rem' }}>
                Henüz iğnelenmiş bir ipucu yok. Odalarda bulduğunuz sembol, vana,
                kitap veya saat şifrelerini tüm ekip için buraya kaydedin.
              </p>
            ) : (
              state.notebook.map((entry) => (
                <article key={entry.id} className="notebook-entry">
                  <div className="notebook-entry-head">
                    <span className="notebook-entry-title">{entry.title}</span>
                    <span className="notebook-entry-author">{entry.authorName}</span>
                  </div>
                  {entry.type === 'code' && entry.text && (
                    <div className="notebook-code-chip">{entry.text}</div>
                  )}
                  {entry.type !== 'code' && entry.text && (
                    <p className="notebook-entry-text">{entry.text}</p>
                  )}
                  {entry.symbols && entry.symbols.length > 0 && (
                    <div className="notebook-symbols-row">
                      {entry.symbols.map((sym, idx) => (
                        <span key={`${sym}-${idx}`} className="notebook-symbol-chip">
                          <ManorSymbolIcon id={sym} size={15} />
                          <span>{SYMBOL_LABELS[sym]}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
          <form className="side-panel-footer" onSubmit={handleAddNote}>
            <div className="chat-input-row">
              <input
                id="input-notebook-note"
                type="text"
                className="field-input"
                maxLength={240}
                placeholder="Ekibe kısa bir not bırak…"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
              <button
                id="btn-add-notebook-note"
                type="submit"
                className="btn btn-brass btn-sm"
                disabled={!noteText.trim()}
              >
                İğnele
              </button>
            </div>
          </form>
        </>
      ) : (
        <>
          <div className="side-panel-body">
            {state.chat.map((msg) => {
              const isSelf = msg.authorId === state.selfPlayerId;
              return (
                <div
                  key={msg.id}
                  className={`chat-message ${msg.system ? 'system' : isSelf ? 'self' : ''}`}
                >
                  <div className="chat-meta">
                    <span className="chat-author">{msg.authorName}</span>
                    <span>
                      {new Date(msg.createdAt).toLocaleTimeString('tr-TR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  {msg.text && <p className="chat-text">{msg.text}</p>}
                  {msg.symbols && msg.symbols.length > 0 && (
                    <div className="chat-symbols-sent">
                      {msg.symbols.map((sym, idx) => (
                        <span key={`${sym}-${idx}`} className="inventory-chip" title={SYMBOL_LABELS[sym]}>
                          <ManorSymbolIcon id={sym} size={15} />
                          <span>{SYMBOL_LABELS[sym]}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={chatEndRef} />
          </div>

          <form className="side-panel-footer" onSubmit={handleSendChat}>
            {queuedSymbols.length > 0 && (
              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
                {queuedSymbols.map((sym, idx) => (
                  <button
                    key={`${sym}-${idx}`}
                    type="button"
                    className="inventory-chip"
                    style={{ cursor: 'pointer', padding: '0.2rem 0.45rem' }}
                    onClick={() =>
                      setQueuedSymbols((prev) => prev.filter((_, i) => i !== idx))
                    }
                    title="Çıkarmak için tıklayın"
                  >
                    <ManorSymbolIcon id={sym} size={13} />
                    <span>{SYMBOL_LABELS[sym]}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="symbol-toolbar" aria-label="Hızlı Sembol Ekle">
              {SYMBOL_ORDER.map((sym) => (
                <button
                  key={sym}
                  id={`btn-chat-sym-${sym}`}
                  type="button"
                  className="symbol-quick-btn"
                  title={`${SYMBOL_LABELS[sym]} ekle`}
                  onClick={() => handleQueueSymbol(sym)}
                >
                  <ManorSymbolIcon id={sym} size={16} />
                </button>
              ))}
            </div>
            <div className="chat-input-row">
              <input
                id="input-chat-message"
                type="text"
                className="field-input"
                maxLength={400}
                placeholder="Mesaj yazın…"
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
              />
              <button
                id="btn-send-chat"
                type="submit"
                className="btn btn-brass btn-sm"
                disabled={!chatText.trim() && queuedSymbols.length === 0}
              >
                Gönder
              </button>
            </div>
          </form>
        </>
      )}
    </aside>
  );
};
