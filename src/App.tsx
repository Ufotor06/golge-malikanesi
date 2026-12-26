import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { HintModal } from './components/HintModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { Lobby } from './components/Lobby';
import { PuzzleModals } from './components/PuzzleModals';
import { RoomScene, RoomViewport } from './components/RoomViewport';
import { SidePanel } from './components/SidePanel';
import {
  TutorialModal,
  markTutorialSeen,
} from './components/TutorialModal';
import { VentilationModal } from './components/VentilationModal';
import { VictoryModal } from './components/VictoryModal';
import { manorAudio } from './lib/audio';
import { observeAuth } from './lib/firebase';
import {
  ManorWsClient,
  clearStoredSession,
  loadStoredSession,
} from './lib/wsClient';
import type {
  DifficultyKey,
  GameMode,
  GameStateSnapshot,
  HotspotId,
  ItemId,
  NotebookType,
  RoomId,
  SymbolId,
  ToastItem,
} from './types/game';

const NICKNAME_KEY = 'golge_malikanesi_nickname';

function loadInitialNickname(): string {
  const session = loadStoredSession();
  if (session?.nickname) return session.nickname;
  try {
    return window.localStorage.getItem(NICKNAME_KEY) || '';
  } catch {
    return '';
  }
}

export const App: React.FC = () => {
  const [connStatus, setConnStatus] = useState<'connecting' | 'connected' | 'offline'>('connecting');
  const [state, setState] = useState<GameStateSnapshot | null>(null);
  const [nickname, setNickname] = useState<string>(loadInitialNickname);
  const [activeRoom, setActiveRoom] = useState<RoomId>('library');
  const [activeHotspot, setActiveHotspot] = useState<HotspotId | null>(null);
  const [ventOpen, setVentOpen] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileTab, setMobileTab] = useState<'room' | 'side'>('room');
  const [muted, setMuted] = useState<boolean>(manorAudio.isMuted());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [puzzleFeedback, setPuzzleFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const clientRef = useRef<ManorWsClient | null>(null);
  const clockOffsetRef = useRef<number>(0);
  const lastTickSecondRef = useRef<number | null>(null);

  const pushToast = useCallback((kind: 'info' | 'success' | 'error', message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, kind, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const syncRoomSelection = useCallback((nextState: GameStateSnapshot) => {
    clockOffsetRef.current = nextState.serverNow - Date.now();
    setState(nextState);
    if (nextState.accessibleRooms.length > 0) {
      setActiveRoom((current) =>
        nextState.accessibleRooms.includes(current)
          ? current
          : nextState.accessibleRooms[0]
      );
    }
  }, []);

  useEffect(() => {
    const unsub = observeAuth((nextUser) => {
      setUser(nextUser);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const client = new ManorWsClient({
      onStatusChange: setConnStatus,
      onJoined: ({ state: joinedState, reconnected }) => {
        syncRoomSelection(joinedState);
        if(reconnected)try{
          const last=sessionStorage.getItem('active:'+joinedState.roomCode) as RoomId;
          if(joinedState.accessibleRooms.includes(last))setActiveRoom(last);
        }catch{/* Yalnız bellekte devam et. */}
        if (reconnected) {
          pushToast('info', 'Oturumunuza yeniden bağlanıldı.');
        }
      },
      onStateUpdate: (nextState) => {
        syncRoomSelection(nextState);
      },
      onToast: (toast) => {
        pushToast(toast.kind, toast.message);
        if (toast.kind === 'success') {
          setPuzzleFeedback({ ok: true, message: toast.message });
        }
      },
      onSound: (soundKey) => {
        manorAudio.playByKey(soundKey);
      },
      onHint: () => {
        setHintOpen(true);
      },
      onError: (err) => {
        pushToast('error', err.message);
        if (err.action) {
          setPuzzleFeedback({ ok: false, message: err.message });
        }
        // Yeniden bağlanmaya çalışılan eski oda bulunamadıysa oturumu temizle
        if (/oda bulunamadı|oturum doğrulanamadı|oturum başka/i.test(err.message)) {
          clearStoredSession();
          setState(null);
        }
      },
    });
    clientRef.current = client;
    client.connect();
    return () => {
      client.disconnect();
      clientRef.current = null;
    };
  }, [pushToast, syncRoomSelection]);

  // Sunucu saatine göre geri sayım ve son 60 saniyede tik sesi
  useEffect(() => {
    if (!state || state.status !== 'playing' || state.endsAt === null) {
      setRemainingSeconds(null);
      lastTickSecondRef.current = null;
      return;
    }

    const updateTick = () => {
      const serverNowEst = Date.now() + clockOffsetRef.current;
      const secs = Math.max(0, Math.ceil((state.endsAt! - serverNowEst) / 1000));
      setRemainingSeconds(secs);
      if (secs > 0 && secs <= 60 && lastTickSecondRef.current !== secs) {
        lastTickSecondRef.current = secs;
        manorAudio.playTick();
      }
    };

    updateTick();
    const timer = window.setInterval(updateTick, 500);
    return () => window.clearInterval(timer);
  }, [state?.status, state?.endsAt]);

  const handleNicknameChange = (next: string) => {
    setNickname(next);
    try {
      window.localStorage.setItem(NICKNAME_KEY, next);
    } catch {
      // Yoksay
    }
  };

  const handleToggleMute = () => {
    const nextMuted = manorAudio.toggleMute();
    setMuted(nextMuted);
  };

  const handleCreateRoom = (mode: GameMode, difficulty: DifficultyKey) => {
    const trimmed = nickname.trim();
    if (!trimmed) {
      pushToast('error', 'Lütfen önce bir takma ad girin.');
      return;
    }
    clientRef.current?.send('room:create', { nickname: trimmed, mode, difficulty });
  };

  const handleJoinRoom = (code: string) => {
    const trimmed = nickname.trim();
    if (!trimmed) {
      pushToast('error', 'Lütfen önce bir takma ad girin.');
      return;
    }
    clientRef.current?.send('room:join', { roomCode: code, nickname: trimmed });
  };

  const handleConfigRoom = (mode: GameMode, difficulty: DifficultyKey) => {
    clientRef.current?.send('room:config', { mode, difficulty });
  };

  const handleStartGame = () => {
    clientRef.current?.send('room:start');
  };

  const handleRestartGame = () => {
    setActiveHotspot(null);
    setVentOpen(false);
    setPuzzleFeedback(null);
    clientRef.current?.send('room:restart');
  };

  const handleLeaveRoom = () => {
    clientRef.current?.send('room:leave');
    clearStoredSession();
    setState(null);
    setActiveHotspot(null);
    setVentOpen(false);
    setHintOpen(false);
    setConfirmLeaveOpen(false);
    setPuzzleFeedback(null);
    setMobileTab('room');
  };

  const handleToggleEmergency = () => {
    clientRef.current?.send('room:toggle_emergency_switch');
  };

  const handleOpenHotspot = (hotspot: HotspotId) => {
    manorAudio.playDialClick();
    setPuzzleFeedback(null);
    setActiveHotspot(hotspot);
  };

  const handlePuzzleAction = (
    roomId: RoomId,
    action: string,
    payload: Record<string, unknown> = {}
  ) => {
    setPuzzleFeedback(null);
    clientRef.current?.send('puzzle:action', { roomId, action, payload });
  };

  const handleSendVent = (itemId: ItemId, fromRoom: RoomId, toRoom: RoomId) => {
    clientRef.current?.send('vent:send', { itemId, fromRoom, toRoom });
  };

  const handleClaimVent = (transferId: string, roomId: RoomId) => {
    clientRef.current?.send('vent:claim', { transferId, roomId });
  };

  const handlePinNote = (entry: {
    type: NotebookType;
    title: string;
    text?: string;
    symbols?: SymbolId[];
    values?: unknown;
  }) => {
    clientRef.current?.send('notebook:pin', {
      noteType: entry.type,
      title: entry.title,
      text: entry.text,
      symbols: entry.symbols,
      values: entry.values,
    });
  };

  const handleSendChat = (text: string, symbols?: SymbolId[]) => {
    clientRef.current?.send('chat:send', { text, symbols });
  };

  const handleRequestHint = (tier: 1 | 2 | 3) => {
    clientRef.current?.send('hint:request', { tier });
  };

  const authLabel = user?.displayName || user?.email || null;
  const inGame = Boolean(state && state.status !== 'lobby');

  return (
    <div className="app-shell">
      {!inGame ? (
        <Lobby
          connected={connStatus === 'connected'}
          connecting={connStatus === 'connecting'}
          state={state}
          nickname={nickname}
          onNicknameChange={handleNicknameChange}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onConfigRoom={handleConfigRoom}
          onStartGame={handleStartGame}
          onLeaveRoom={handleLeaveRoom}
          onOpenGuide={() => setGuideOpen(true)}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          muted={muted}
          onToggleMute={handleToggleMute}
          authLabel={authLabel}
        />
      ) : (
        state && (
          <div className="game-shell">
            <RoomViewport
              state={state}
              remainingSeconds={remainingSeconds}
              onOpenGuide={() => setGuideOpen(true)}
              onOpenHint={() => setHintOpen(true)}
              onToggleEmergency={handleToggleEmergency}
              muted={muted}
              onToggleMute={handleToggleMute}
              panelOpen={panelOpen}
              onTogglePanel={() => setPanelOpen((p) => !p)}
              onOpenLeaderboard={() => setLeaderboardOpen(true)}
              onLeaveGame={() => setConfirmLeaveOpen(true)}
            />

            <div className={`game-workspace ${panelOpen ? '' : 'panel-collapsed'}`}>
              <main className={`game-main ${mobileTab !== 'room' ? 'mobile-hidden' : ''}`}>
                <RoomScene
                  solve={handlePuzzleAction}
                  pin={handlePinNote}
                  inspect={data=>clientRef.current?.send('case:inspect',data)}
                  state={state}
                  activeRoom={activeRoom}
                  onSelectRoom={(rid) => {
                    manorAudio.playDialClick();
                    try{sessionStorage.setItem('active:'+state.roomCode,rid)}catch{/* Depolama kapalı. */}
                    setActiveRoom(rid);
                  }}
                  onOpenHotspot={handleOpenHotspot}
                  onOpenVent={() => {
                    manorAudio.playDialClick();
                    setVentOpen(true);
                  }}
                />
              </main>

              <SidePanel
                state={state}
                visible={panelOpen}
                mobileHidden={mobileTab !== 'side'}
                onPinNote={handlePinNote}
                onSendChat={handleSendChat}
              />
            </div>

            <nav className="mobile-tabs" aria-label="Mobil Görünüm Sekmeleri">
              <button
                id="btn-mobile-tab-room"
                type="button"
                className={mobileTab === 'room' ? 'active' : ''}
                onClick={() => setMobileTab('room')}
              >
                Oda Sahnesi
              </button>
              <button
                id="btn-mobile-tab-side"
                type="button"
                className={mobileTab === 'side' ? 'active' : ''}
                onClick={() => setMobileTab('side')}
              >
                Not Defteri & Sohbet
              </button>
            </nav>

            <PuzzleModals
              key={`puzzles-${state.roomCode}-${state.startedAt ?? 0}`}
              hotspot={activeHotspot}
              activeRoom={activeRoom}
              state={state}
              feedback={puzzleFeedback}
              onClose={() => {
                setActiveHotspot(null);
                setPuzzleFeedback(null);
              }}
              onPuzzleAction={handlePuzzleAction}
              onPinNote={handlePinNote}
            />

            <VentilationModal
              open={ventOpen}
              activeRoom={activeRoom}
              state={state}
              onClose={() => setVentOpen(false)}
              onSendItem={handleSendVent}
              onClaimItem={handleClaimVent}
            />

            <HintModal
              open={hintOpen}
              lastHint={state.lastHint}
              hintsUsed={state.hintsUsed}
              onClose={() => setHintOpen(false)}
              onRequestHint={handleRequestHint}
            />

            <VictoryModal
              key={`victory-${state.roomCode}-${state.startedAt ?? 0}`}
              state={state}
              user={user}
              onRestart={handleRestartGame}
              onOpenLeaderboard={() => setLeaderboardOpen(true)}
              onLeaveRoom={handleLeaveRoom}
            />

            {confirmLeaveOpen && (
              <div
                id="modal-confirm-leave"
                className="modal-backdrop"
                role="dialog"
                aria-modal="true"
                aria-label="Oyundan Çıkış Onayı"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setConfirmLeaveOpen(false);
                }}
              >
                <div className="modal-frame narrow">
                  <div className="modal-header">
                    <div>
                      <h3>Oyundan Çıkılsın mı?</h3>
                    </div>
                  </div>
                  <div className="modal-body">
                    <p className="modal-intro">
                      {state.mode === 'solo'
                        ? 'Ana lobiye döndüğünüzde mevcut oturum sonlandırılacaktır.'
                        : 'Odadan ayrılıp ana lobiye döneceksiniz. Diğer ekip üyeleri oyuna devam edebilir.'}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <button
                        id="btn-cancel-leave"
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => setConfirmLeaveOpen(false)}
                      >
                        Oyuna Devam Et
                      </button>
                      <button
                        id="btn-confirm-leave"
                        type="button"
                        className="btn btn-burgundy"
                        onClick={handleLeaveRoom}
                      >
                        Lobiye Dön
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      )}

      <LeaderboardModal
        open={leaderboardOpen}
        user={user}
        onClose={() => setLeaderboardOpen(false)}
      />

      <TutorialModal
        open={guideOpen}
        onClose={() => {
          markTutorialSeen();
          setGuideOpen(false);
        }}
      />

      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast-item ${t.kind}`}>
              {t.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export default App;
