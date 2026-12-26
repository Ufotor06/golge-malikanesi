import React, { useState } from 'react';
import {Entrance} from './Entrance';
import {
  DIFFICULTY_META,
  type DifficultyKey,
  type GameMode,
  type GameStateSnapshot,
} from '../types/game';

interface LobbyProps {
  connected: boolean;
  connecting: boolean;
  state: GameStateSnapshot | null;
  nickname: string;
  onNicknameChange: (next: string) => void;
  onCreateRoom: (mode: GameMode, difficulty: DifficultyKey) => void;
  onJoinRoom: (code: string) => void;
  onConfigRoom: (mode: GameMode, difficulty: DifficultyKey) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  onOpenGuide: () => void;
  onOpenLeaderboard: () => void;
  muted: boolean;
  onToggleMute: () => void;
  authLabel: string | null;
}

const DIFFICULTY_KEYS: DifficultyKey[] = ['hard', 'standard', 'relaxed', 'endless'];

export const Lobby: React.FC<LobbyProps> = ({
  connected,
  connecting,
  state,
  nickname,
  onNicknameChange,
  onCreateRoom,
  onJoinRoom,
  onConfigRoom,
  onStartGame,
  onLeaveRoom,
  onOpenGuide,
  onOpenLeaderboard,
  muted,
  onToggleMute,
  authLabel,
}) => {
  const [selectedMode, setSelectedMode] = useState<GameMode>('coop');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyKey>('standard');
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [page,setPage]=useState<'home'|'join'|'create'>('home');

  const handleCopyCode = async () => {
    if (!state?.roomCode) return;
    try {
      await navigator.clipboard.writeText(state.roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) return;
    onCreateRoom(selectedMode, selectedDifficulty);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (!nickname.trim() || cleaned.length !== 6) return;
    onJoinRoom(cleaned);
  };

  const inWaitingRoom = Boolean(state && state.status === 'lobby');
  if(!inWaitingRoom && page==='home') return <Entrance {...{connected,muted,onToggleMute,onOpenGuide,onOpenLeaderboard}} choose={mode=>{
    if(mode!=='join')setSelectedMode(mode);
    setPage(mode==='join'?'join':'create');
  }}/>;

  return (
    <div className="lobby-page">
      <header className="lobby-topbar">
        <div className="lobby-brand-mark">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M12 2L4 7v10l8 5 8-5V7l-8-5Z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <span>1894 • Gölge Malikanesi</span>
        </div>
        <div className="lobby-topbar-actions">
          {authLabel && (
            <span className="topbar-code topbar-hide-sm" title="Oturum Açık">
              {authLabel}
            </span>
          )}
          <button
            id="btn-lobby-guide"
            type="button"
            className="btn btn-sm"
            onClick={onOpenGuide}
          >
            Nasıl Oynanır?
          </button>
          <button
            id="btn-lobby-leaderboard"
            type="button"
            className="btn btn-sm"
            onClick={onOpenLeaderboard}
          >
            Liderlik Tablosu
          </button>
          <button
            id="btn-lobby-mute"
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onToggleMute}
            aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
          >
            {muted ? 'Ses Kapalı' : 'Ses Açık'}
          </button>
        </div>
      </header>

      {!inWaitingRoom ? (
        <>
          <button className="btn" onClick={()=>setPage('home')}>‹ Ana menü</button>

          <div className="lobby-nickname-bar">
            <label htmlFor="input-nickname">Takma Adınız</label>
            <input
              id="input-nickname"
              type="text"
              className="field-input"
              maxLength={24}
              placeholder="Örn. Leyla, Selim, Arda"
              value={nickname}
              onChange={(e) => onNicknameChange(e.target.value)}
            />
            <div className="lobby-connection-note">
              <span
                className={`status-dot ${connected ? '' : connecting ? 'connecting' : 'offline'}`}
              />
              <span>
                {connected
                  ? 'Malikane hattı hazır'
                  : connecting
                  ? 'Bağlantı kuruluyor…'
                  : 'Bağlantı bekleniyor'}
              </span>
            </div>
          </div>

          <main className="lobby-panel">
            {page==='create' && <form id="form-create-room" className="lobby-card" onSubmit={handleCreateSubmit}>
              <div className="lobby-card-header">
                <h2 className="lobby-card-title">Yeni Oda Kur</h2>
                <span className="wax-badge">1–4 Oyuncu</span>
              </div>
              <p className="lobby-card-desc">
                Tek başınıza tüm odaları dolaşın ya da ekibinizle farklı kanatlara ayrılıp
                havalandırma hattından eşya paylaşın.
              </p>

              <div>
                <span className="field-label">Oyun Modu</span>
                <div className="mode-toggle">
                  <button
                    id="btn-mode-coop"
                    type="button"
                    className={`mode-option ${selectedMode === 'coop' ? 'active' : ''}`}
                    onClick={() => setSelectedMode('coop')}
                  >
                    <strong>Eşli (Co-op)</strong>
                    <span>Farklı odalar, canlı işbirliği</span>
                  </button>
                  <button
                    id="btn-mode-solo"
                    type="button"
                    className={`mode-option ${selectedMode === 'solo' ? 'active' : ''}`}
                    onClick={() => setSelectedMode('solo')}
                  >
                    <strong>Tek Kişilik</strong>
                    <span>Dört oda da size açık</span>
                  </button>
                </div>
              </div>

              <div>
                <span className="field-label">Süre ve Zorluk</span>
                <div className="difficulty-grid">
                  {DIFFICULTY_KEYS.map((key) => {
                    const meta = DIFFICULTY_META[key];
                    return (
                      <button
                        key={key}
                        id={`btn-difficulty-${key}`}
                        type="button"
                        className={`difficulty-btn ${selectedDifficulty === key ? 'active' : ''}`}
                        onClick={() => setSelectedDifficulty(key)}
                      >
                        <span>{meta.label}</span>
                        <span className="diff-time">{meta.secondsLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                id="btn-create-room"
                type="submit"
                className="btn btn-brass btn-lg btn-block"
                disabled={!connected || !nickname.trim()}
              >
                Malikane Odası Oluştur
              </button>
            </form>}

            {page==='join' && <form id="form-join-room" className="lobby-card" onSubmit={handleJoinSubmit}>
              <div className="lobby-card-header">
                <h2 className="lobby-card-title">Odaya Katıl</h2>
                <span className="verdigris-badge">6 Haneli Kod</span>
              </div>
              <p className="lobby-card-desc">
                Ekip arkadaşınızın paylaştığı 6 haneli oda kodunu girerek aynı malikane
                oturumuna bağlanın.
              </p>

              <div style={{ marginTop: '0.4rem' }}>
                <label className="field-label" htmlFor="input-room-code">
                  Oda Kodu
                </label>
                <input
                  id="input-room-code"
                  type="text"
                  className="field-input code-input"
                  maxLength={6}
                  placeholder="K7M4P9"
                  value={joinCode}
                  onChange={(e) =>
                    setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                  }
                />
              </div>

              <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                <p className="lobby-card-desc" style={{ fontSize: '0.8rem' }}>
                  2 kişilik oturumda oyuncular Kuzey/Batı ve Doğu/Alt kanatlara ayrılır.
                  3 veya 4 kişide odalar ayrıca paylaşılır.
                </p>
                <button
                  id="btn-join-room"
                  type="submit"
                  className="btn btn-verdigris btn-lg btn-block"
                  disabled={!connected || !nickname.trim() || joinCode.trim().length !== 6}
                >
                  Odaya Bağlan
                </button>
              </div>
            </form>}
          </main>
        </>
      ) : (
        state && (
          <section className="waiting-room-card" aria-label="Bekleme Odası">
            <div className="waiting-header">
              <div>
                <h1 className="lobby-card-title" style={{ fontSize: '1.55rem' }}>
                  Malikane Antresi
                </h1>
                <p className="lobby-card-desc">
                  Ekip tamamlandığında kurucu kapıları kilitleyip oyunu başlatabilir.
                </p>
              </div>
              <div className="room-code-plaque">
                <div>
                  <div className="room-code-label">Oda Kodu</div>
                  <div id="waiting-room-code" className="room-code-value">
                    {state.roomCode}
                  </div>
                </div>
                <button
                  id="btn-copy-room-code"
                  type="button"
                  className="btn btn-sm"
                  onClick={handleCopyCode}
                >
                  {copied ? 'Kopyalandı' : 'Kodu Kopyala'}
                </button>
              </div>
            </div>

            <div className="field-label">
              Katılan Oyuncular ({state.players.length}/{state.mode === 'solo' ? 1 : 4})
            </div>
            <div className="roster-list">
              {Array.from({ length: state.mode === 'solo' ? 1 : 4 }).map((_, idx) => {
                const player = state.players[idx];
                if (!player) {
                  return (
                    <div key={`empty-${idx}`} className="roster-slot empty">
                      <span>Boş Koltuk — Katılımcı bekleniyor</span>
                    </div>
                  );
                }
                return (
                  <div key={player.id} className="roster-slot filled">
                    <div>
                      <div className="roster-name">
                        <span
                          className={`status-dot ${player.connected ? '' : 'offline'}`}
                          title={player.connected ? 'Çevrimiçi' : 'Bağlantı koptu'}
                        />
                        <span>{player.nickname}</span>
                      </div>
                      <div className="roster-meta">
                        {player.isHost ? 'Oda Kurucusu' : 'Misafir Kaşif'}
                        {player.id === state.selfPlayerId ? ' • Siz' : ''}
                      </div>
                    </div>
                    {player.isHost && <span className="wax-badge">Kurucu</span>}
                  </div>
                );
              })}
            </div>

            <div className="waiting-config-row">
              <div className="waiting-config-item">
                <label className="field-label" htmlFor="select-waiting-mode">
                  Mod
                </label>
                <select
                  id="select-waiting-mode"
                  className="field-select"
                  value={state.mode}
                  disabled={!state.isHost}
                  onChange={(e) =>
                    onConfigRoom(e.target.value as GameMode, state.difficulty)
                  }
                >
                  <option value="coop">Eşli (Co-op)</option>
                  <option value="solo" disabled={state.players.length > 1}>
                    Tek Kişilik
                  </option>
                </select>
              </div>
              <div className="waiting-config-item">
                <label className="field-label" htmlFor="select-waiting-difficulty">
                  Süre Sınırı
                </label>
                <select
                  id="select-waiting-difficulty"
                  className="field-select"
                  value={state.difficulty}
                  disabled={!state.isHost}
                  onChange={(e) =>
                    onConfigRoom(state.mode, e.target.value as DifficultyKey)
                  }
                >
                  {DIFFICULTY_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {DIFFICULTY_META[key].label} ({DIFFICULTY_META[key].secondsLabel})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="waiting-footer">
              <button
                id="btn-leave-waiting"
                type="button"
                className="btn btn-ghost"
                onClick={onLeaveRoom}
              >
                Odadan Ayrıl
              </button>
              {state.isHost ? (
                <button
                  id="btn-start-game"
                  type="button"
                  className="btn btn-brass btn-lg"
                  onClick={onStartGame}
                >
                  Kaçış Oyununu Başlat
                </button>
              ) : (
                <span className="lobby-card-desc">
                  Kurucunun oyunu başlatması bekleniyor…
                </span>
              )}
            </div>
          </section>
        )
      )}
    </div>
  );
};
