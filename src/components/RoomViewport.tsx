import React, { useMemo } from 'react';
import {CaseFile} from './CaseFile';
import { ItemBadgeIcon } from '../lib/symbols';
import {
  ROOM_ORDER,
  formatDuration,
  type GameStateSnapshot,
  type HotspotId,
  type RoomId,
} from '../types/game';

interface HotspotDef {
  id: HotspotId;
  label: string;
  x: number;
  y: number;
  isSolved?: (state: GameStateSnapshot) => boolean;
}

// Koordinatlar üretilen 16:9 oda çizimlerindeki gerçek nesne konumlarına göre hizalandı (#6)
const ROOM_HOTSPOTS: Record<RoomId, HotspotDef[]> = {
  library: [
    { id: 'wall_symbols', label: 'Taş Kabartma', x: 23, y: 41 },
    {
      id: 'bookshelf',
      label: 'Kitaplık',
      x: 64,
      y: 46,
      isSolved: (s) => s.solved.bookshelf,
    },
    { id: 'vent', label: 'Havalandırma', x: 88, y: 78 },
  ],
  study: [
    {
      id: 'safe',
      label: 'Pirinç Kasa',
      x: 32,
      y: 67,
      isSolved: (s) => s.solved.safe,
    },
    {
      id: 'clock',
      label: 'Sarkaçlı Saat',
      x: 64,
      y: 49,
      isSolved: (s) => s.solved.clock,
    },
    { id: 'vent', label: 'Havalandırma', x: 88, y: 74 },
  ],
  conservatory: [
    {
      id: 'parchment',
      label: 'Gizli Parşömen',
      x: 20,
      y: 72,
      isSolved: (s) => s.solved.parchmentRevealed,
    },
    {
      id: 'alembic',
      label: 'Bakır İmbik',
      x: 61,
      y: 56,
      isSolved: (s) => s.solved.alembic,
    },
    { id: 'vent', label: 'Havalandırma', x: 87, y: 74 },
  ],
  cellar: [
    {
      id: 'valves',
      label: 'Buhar Vanaları',
      x: 13,
      y: 47,
      isSolved: (s) => s.solved.valves,
    },
    {
      id: 'rusted_chest',
      label: 'Paslı Sandık',
      x: 29,
      y: 78,
      isSolved: (s) => s.solved.rustedChest,
    },
    {
      id: 'exit_gate',
      label: 'Büyük Çıkış Kapısı',
      x: 66,
      y: 50,
      isSolved: (s) => s.solved.exitGate,
    },
    { id: 'vent', label: 'Havalandırma', x: 85, y: 66 },
  ],
};

interface GameTopBarProps {
  state: GameStateSnapshot;
  remainingSeconds: number | null;
  onOpenGuide: () => void;
  onOpenHint: () => void;
  onToggleEmergency: () => void;
  muted: boolean;
  onToggleMute: () => void;
  panelOpen: boolean;
  onTogglePanel: () => void;
  onOpenLeaderboard: () => void;
  onLeaveGame: () => void;
}

export const RoomViewport: React.FC<GameTopBarProps> = ({
  state,
  remainingSeconds,
  onOpenGuide,
  onOpenHint,
  onToggleEmergency,
  muted,
  onToggleMute,
  panelOpen,
  onTogglePanel,
  onOpenLeaderboard,
  onLeaveGame,
}) => {
  const solvedCount = useMemo(() => {
    const flags = [
      state.solved.safe,
      state.solved.parchmentRevealed,
      state.solved.alembic,
      state.solved.rustedChest,
      state.solved.valves,
      state.solved.bookshelf,
      state.solved.clock,
      state.solved.exitGate,
    ];
    return flags.filter(Boolean).length;
  }, [state.solved]);

  const timerTone =
    remainingSeconds === null
      ? ''
      : remainingSeconds <= 60
      ? 'crimson'
      : remainingSeconds <= 300
      ? 'amber'
      : '';

  return (
    <header className="game-topbar">
      <div className="topbar-left">
        <h1 className="topbar-brand">Gölge Malikanesi</h1>
        <span className="topbar-code topbar-hide-sm">{state.roomCode}</span>
      </div>

      <div className="topbar-center">
        <div id="game-timer" className={`timer-display ${timerTone}`} aria-live="polite">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          <span>
            {state.timeLimitSeconds === 0
              ? 'SÜRESİZ'
              : formatDuration(remainingSeconds ?? state.timeLimitSeconds)}
          </span>
        </div>
        <span className="room-progress-pill topbar-hide-sm">
          İlerleme: <strong>{solvedCount}/8</strong>
        </span>
      </div>

      <div className="topbar-right">
        {state.isHost && state.mode === 'coop' && (
          <button
            id="btn-emergency-switch"
            type="button"
            className={`emergency-toggle ${state.emergencySwitch ? 'active' : ''}`}
            onClick={onToggleEmergency}
            title="Bir oyuncu ayrılırsa herkesin tüm odalara erişmesini sağlar"
          >
            <span>{state.emergencySwitch ? 'Acil Devir: Açık' : 'Acil Oda Devri'}</span>
          </button>
        )}
        <button
          id="btn-open-guide"
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onOpenGuide}
          title="Nasıl Oynanır? — Kaşif Rehberi"
        >
          Rehber
        </button>
        <button
          id="btn-open-hint"
          type="button"
          className="btn btn-sm"
          onClick={onOpenHint}
        >
          İpucu ({state.hintsUsed})
        </button>
        <button
          id="btn-game-leaderboard"
          type="button"
          className="btn btn-ghost btn-sm topbar-hide-sm"
          onClick={onOpenLeaderboard}
        >
          Skorlar
        </button>
        <button
          id="btn-toggle-mute"
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onToggleMute}
          aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
        >
          {muted ? 'Sessiz' : 'Ses'}
        </button>
        <button
          id="btn-toggle-panel"
          type="button"
          className="btn btn-ghost btn-sm topbar-hide-sm"
          onClick={onTogglePanel}
        >
          {panelOpen ? 'Paneli Gizle' : 'Notlar & Sohbet'}
        </button>
        <button
          id="btn-leave-game"
          type="button"
          className="btn btn-burgundy btn-sm"
          onClick={onLeaveGame}
          title="Oyundan çık ve ana lobiye dön"
        >
          Çıkış
        </button>
      </div>
    </header>
  );
};

interface RoomSceneProps {
  inspect:(data:Record<string,unknown>)=>void;
  state: GameStateSnapshot;
  activeRoom: RoomId;
  onSelectRoom: (roomId: RoomId) => void;
  onOpenHotspot: (hotspot: HotspotId) => void;
  onOpenVent: () => void;
}

export const RoomScene: React.FC<RoomSceneProps> = ({
  inspect,
  state,
  activeRoom,
  onSelectRoom,
  onOpenHotspot,
  onOpenVent,
}) => {
  const roomMeta = state.roomMeta[activeRoom];
  const hotspots = ROOM_HOTSPOTS[activeRoom];
  const inventory = state.roomInventories[activeRoom] || [];
  const incomingInActive = (state.ventInbox[activeRoom] || []).length;
  const transitCount = state.inTransit.length;

  return (
    <>
      <div className="room-switcher" role="tablist" aria-label="Odalar">
        <div className="room-tabs">
          {ROOM_ORDER.map((rid) => {
            const meta = state.roomMeta[rid];
            const canAccess = state.accessibleRooms.includes(rid);
            const inboxCount = (state.ventInbox[rid] || []).length;
            const occupants = state.players
              .filter((p) => p.assignedRooms.includes(rid))
              .map((p) => p.nickname)
              .join(', ');
            return (
              <button
                key={rid}
                id={`tab-room-${rid}`}
                role="tab"
                type="button"
                aria-selected={activeRoom === rid}
                disabled={!canAccess}
                className={`room-tab ${activeRoom === rid ? 'active' : ''} ${
                  canAccess ? '' : 'locked'
                }`}
                onClick={() => canAccess && onSelectRoom(rid)}
                title={
                  canAccess
                    ? meta.subtitle
                    : `Bu oda şu an ${occupants || 'başka bir oyuncuda'}`
                }
              >
                <span>{meta.name}</span>
                {!canAccess && (
                  <span style={{ fontSize: '0.7rem', opacity: 0.8 }}>
                    ({occupants || 'Kilitli'})
                  </span>
                )}
                {canAccess && inboxCount > 0 && (
                  <span className="room-tab-pulse" aria-label={`${inboxCount} gelen eşya`} />
                )}
              </button>
            );
          })}
        </div>
        {state.emergencySwitch && (
          <span className="wax-badge">Acil Oda Devri Etkin</span>
        )}
      </div>

      <div id="room-viewport" className="viewport-frame" key={activeRoom}
        onPointerMove={e=>{
          const el=e.currentTarget,r=el.getBoundingClientRect();
          const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
          el.style.setProperty('--beam',x*100+'% '+y*100+'%');
          el.style.setProperty('--tilt','perspective(900px) rotateY('+((x-.5)*-3)+'deg) rotateX('+((y-.5)*3)+'deg) scale(1.04)');
        }} onPointerLeave={e=>e.currentTarget.removeAttribute('style')}>
        <img
          src={roomMeta.image.replace(/^\//,'')}
          alt={`${roomMeta.name} — ${roomMeta.subtitle}`}
          className="viewport-image"
          draggable={false}
        />
        <div className="viewport-vignette" />
        <div className="motes" aria-hidden>{Array.from({length:30},(_,i)=><i key={i} style={{left:(i*23.6%100)+'%',top:(i*43.1%100)+'%',animationDelay:-i*.73+'s'}}/>)}</div>
        {state.mystery && <CaseFile room={activeRoom} mystery={state.mystery} inspect={inspect}/>}
        <div className="viewport-room-caption">
          <h2>{roomMeta.name}</h2>
          <p>{roomMeta.subtitle}</p>
        </div>

        {hotspots.map((hs) => {
          const solved = hs.isSolved ? hs.isSolved(state) : false;
          const isVent = hs.id === 'vent';
          const ventAlert = isVent && incomingInActive > 0;
          return (
            <button
              key={hs.id}
              id={`hotspot-${activeRoom}-${hs.id}`}
              type="button"
              className={`hotspot-btn ${solved ? 'solved' : ''} ${
                ventAlert ? 'vent-incoming' : ''
              }`}
              style={{ left: `${hs.x}%`, top: `${hs.y}%` }}
              onClick={() => (isVent ? onOpenVent() : onOpenHotspot(hs.id))}
            >
              <span className="hotspot-dot" />
              <span>{hs.label}</span>
              {solved && !isVent && (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              )}
              {isVent && incomingInActive > 0 && (
                <span className="hotspot-count">{incomingInActive}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="inventory-dock">
        <div className="inventory-group">
          <span className="inventory-label">{roomMeta.name} Envanteri</span>
          <div className="inventory-items">
            {inventory.length === 0 ? (
              <span className="inventory-empty">Bu odada henüz taşınabilir eşya yok.</span>
            ) : (
              inventory.map((itemId) => {
                const item = state.itemsMeta[itemId];
                return (
                  <span
                    key={itemId}
                    id={`inv-item-${itemId}`}
                    className="inventory-chip"
                    title={item?.description}
                  >
                    <ItemBadgeIcon id={itemId} size={16} />
                    <span>{item?.name ?? itemId}</span>
                  </span>
                );
              })
            )}
          </div>
        </div>
        <div className="dock-vent-actions">
          {transitCount > 0 && (
            <span className="topbar-code">Yolda: {transitCount}</span>
          )}
          <button
            id="btn-open-vent-dock"
            type="button"
            className={`btn btn-sm ${incomingInActive > 0 ? 'btn-brass' : ''}`}
            onClick={onOpenVent}
          >
            {incomingInActive > 0
              ? `Havalandırma (${incomingInActive} Gelen)`
              : 'Havalandırma Hattı'}
          </button>
        </div>
      </div>
    </>
  );
};
