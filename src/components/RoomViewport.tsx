import React, { useMemo } from 'react';
import {createPortal} from 'react-dom';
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
  observatory:[{id:'vent',label:'Havalandırma',x:83,y:82}],
  gallery:[{id:'vent',label:'Havalandırma',x:83,y:82}],
  workshop:[{id:'vent',label:'Havalandırma',x:83,y:82}],
  music:[{id:'vent',label:'Havalandırma',x:83,y:82}],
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
          İlerleme: <strong>{solvedCount+state.locks.filter(l=>l.done).length}/{8+state.locks.length}</strong>
        </span>
      </div>

      <div className="topbar-right">
        {state.mode === 'coop' && state.players.some(p=>!p.connected) &&
          (state.isHost || (!state.players.some(p=>p.isHost && p.connected) &&
            state.players.find(p=>p.connected)?.id===state.selfPlayerId)) && (
          <button
            id="btn-emergency-switch"
            type="button"
            className={`emergency-toggle ${state.emergencySwitch ? 'active' : ''}`}
            onClick={onToggleEmergency}
            title="Bağlantısı kopan oyuncuların odalarını paylaşır"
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

const positions:Partial<Record<RoomId,number[][]>>={
  observatory:[[24,38],[57,64],[57,34],[16,70]],
  music:[[20,54],[49,40],[73,34],[43,72]],
  gallery:[[17,49],[49,37],[83,42],[48,71]],
  workshop:[[26,30],[45,63],[73,42],[17,58]]
};

interface RoomSceneProps {
  solve:(room:RoomId,action:string,payload:Record<string,unknown>)=>void;
  pin:(entry:{type:'code',title:string,text:string})=>void;
  inspect:(data:Record<string,unknown>)=>void;
  state: GameStateSnapshot;
  activeRoom: RoomId;
  onSelectRoom: (roomId: RoomId) => void;
  onOpenHotspot: (hotspot: HotspotId) => void;
  onOpenVent: () => void;
}

export const RoomScene: React.FC<RoomSceneProps> = ({
  inspect,solve,pin,
  state,
  activeRoom,
  onSelectRoom,
  onOpenHotspot,
  onOpenVent,
}) => {
  const roomMeta = state.roomMeta[activeRoom];
  const hotspots = ROOM_HOTSPOTS[activeRoom];
  const [chosen,select]=React.useState('');
  const [input,typeCode]=React.useState('');
  const local=state.locks.filter(l=>l.target===activeRoom);
  const records=state.locks.filter(l=>l.source===activeRoom && l.digits);
  const selected=local.find(l=>l.id===chosen);
  const owner=(room:RoomId)=>state.players.find(p=>p.assignedRooms.includes(room))?.nickname;
  React.useEffect(()=>{select('');typeCode('')},[activeRoom,state.startedAt]);
  React.useEffect(()=>{
    const close=(e:KeyboardEvent)=>{if(e.key==='Escape')select('')};
    window.addEventListener('keydown',close);
    return ()=>window.removeEventListener('keydown',close);
  },[]);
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
        {local.map((l,i)=>{
          const [x,y]=positions[activeRoom]![i];
          return <button key={l.id} id={l.id} className={'hotspot-btn seal '+(l.done?'solved':'')}
            style={{left:x+'%',top:y+'%'}} onClick={()=>{select(l.id);typeCode('')}}>
            <span className="hotspot-dot"/>{l.title}{l.done?' ✓':''}</button>
        })}
        {state.mystery && state.riddles[activeRoom] && <CaseFile room={activeRoom} riddle={state.riddles[activeRoom]!} mystery={state.mystery} inspect={inspect}/>}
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

      {selected && createPortal(<div className="modal-backdrop" onClick={()=>select('')}>
        <section className="dossier" role="dialog" aria-modal="true" aria-label={selected.title} onClick={e=>e.stopPropagation()}>
          <button className="btn" onClick={()=>select('')} style={{float:'right'}}>Kapat</button>
          <small>KANAT KİLİDİ · {local.filter(l=>l.done).length}/4</small>
          <h2>{selected.title}</h2>
          {selected.done?<strong>Kilit açıldı.</strong>:<>
            <p>Kayıt: {state.roomMeta[selected.source].name} · {owner(selected.source)}</p>
            <blockquote>{selected.rule}</blockquote>
            {state.notebook.filter(n=>n.title===selected.title).slice(-1).map(n=><p key={n.id}>Ortak not: {n.text}</p>)}
            <form onSubmit={e=>{e.preventDefault();solve(activeRoom,'solve_seal',{id:selected.id,code:input})}}>
              <input autoFocus className="field-input code-input" aria-label="Dört haneli yanıt" maxLength={4} inputMode="numeric" placeholder="····" value={input} onChange={e=>typeCode(e.target.value.replace(/\D/g,''))}/>
              <button className="btn btn-brass" disabled={input.length!==4} style={{marginTop:14}}>Kilidi dene</button>
            </form></>}
        </section>
      </div>,document.body)}
      {records.length>0&&<section className="register">
        <strong>Kanat kayıtları</strong> · Kaydı ekibinle paylaşmak için seç.
        <div>{records.map(l=><button key={l.id} className="btn btn-sm" title={owner(l.target)}
          onClick={()=>pin({type:'code',title:l.title,text:state.roomMeta[l.target].name+' · '+l.digits!.join(' · ')})}>
          <span>{l.done?'✓ ':''}{l.title}</span><b>{l.digits!.join(' ')}</b>
        </button>)}</div>
      </section>}
      {local.length>0&&<div className="register">Kanat kilitleri · {local.filter(l=>l.done).length}/4 açık. Bir nesne seç, kayıtları diğer odadaki arkadaşından iste veya ortak notlara bak.</div>}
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
