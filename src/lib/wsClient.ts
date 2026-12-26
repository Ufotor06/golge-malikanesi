import type { GameStateSnapshot, HintPayload, StoredSession } from '../types/game';

let fallback:StoredSession|null=null;
const SESSION_KEY = 'golge_malikanesi_session';

export function loadStoredSession(): StoredSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (
      typeof parsed.roomCode === 'string' &&
      typeof parsed.resumeToken === 'string' &&
      typeof parsed.playerId === 'string' &&
      typeof parsed.nickname === 'string'
    ) {
      return {
        roomCode: parsed.roomCode,
        playerId: parsed.playerId,
        resumeToken:parsed.resumeToken,
        nickname: parsed.nickname,
      };
    }
    return null;
  } catch {
    return fallback;
  }
}

export function saveStoredSession(session: StoredSession): void {
  try {
    fallback=session;
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Depolama kullanılamıyorsa sessizce geç
  }
}

export function clearStoredSession(): void {
  try {
    fallback=null;
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Yoksay
  }
}

export interface ServerEvents {
  onStatusChange: (status: 'connecting' | 'connected' | 'offline') => void;
  onJoined: (payload: {
    roomCode: string;
    playerId: string;
    nickname: string;
    reconnected: boolean;
    state: GameStateSnapshot;
  }) => void;
  onStateUpdate: (state: GameStateSnapshot) => void;
  onToast: (toast: { kind: 'success' | 'info' | 'error'; message: string }) => void;
  onSound: (soundKey: string) => void;
  onHint: (hint: HintPayload) => void;
  onError: (err: { message: string; action?: string; roomId?: string }) => void;
}

export class ManorWsClient {
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempt = 0;
  private closedByClient = false;
  private events: ServerEvents;

  constructor(events: ServerEvents) {
    this.events = events;
  }

  public connect(): void {
    this.closedByClient = false;
    this.openSocket();
  }

  public disconnect(): void {
    this.closedByClient = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  private buildUrl(): string {
    const base = (window as any).__WS_BASE__;
    if(base && !base.startsWith('__PORT_')){
      const url = new URL(base.replace(/^\//,'').replace(/\/$/,'')+'/ws', document.baseURI);
      url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
      return url.href;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  private openSocket(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.events.onStatusChange('connecting');
    const socket = new WebSocket(this.buildUrl());
    this.ws = socket;

    socket.onopen = () => {
      this.reconnectAttempt = 0;
      this.events.onStatusChange('connected');
      const saved = loadStoredSession();
      if (saved) {
        this.send('room:join', {
          roomCode: saved.roomCode,
          playerId: saved.playerId,
          resumeToken:saved.resumeToken,
          nickname: saved.nickname,
        });
      }
    };

    socket.onmessage = (event) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(event.data)) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = String(msg.type || '');
      switch (type) {
        case 'joined': {
          const roomCode = String(msg.roomCode || '');
          const playerId = String(msg.playerId || '');
          const nickname = String(msg.nickname || '');
          const state = msg.state as GameStateSnapshot;
          if (roomCode && playerId) {
            saveStoredSession({ roomCode, playerId, nickname, resumeToken:String(msg.resumeToken||'') });
          }
          this.events.onJoined({
            roomCode,
            playerId,
            nickname,
            reconnected: Boolean(msg.reconnected),
            state,
          });
          break;
        }
        case 'state:update':
          if (msg.state) {
            this.events.onStateUpdate(msg.state as GameStateSnapshot);
          }
          break;
        case 'toast':
          if (typeof msg.message === 'string') {
            const kind =
              msg.kind === 'success' || msg.kind === 'error' ? msg.kind : 'info';
            this.events.onToast({ kind, message: msg.message });
          }
          break;
        case 'sound':
          if (typeof msg.sound === 'string') {
            this.events.onSound(msg.sound);
          }
          break;
        case 'hint':
          if (msg.hint) {
            this.events.onHint(msg.hint as HintPayload);
          }
          break;
        case 'error':
          this.events.onError({
            message: typeof msg.message === 'string' ? msg.message : 'İşlem başarısız.',
            action: typeof msg.action === 'string' ? msg.action : undefined,
            roomId: typeof msg.roomId === 'string' ? msg.roomId : undefined,
          });
          break;
        case 'left':
          break;
        default:
          break;
      }
    };

    socket.onclose = event => {
      if(event.code===4001){
        this.closedByClient=true;
        clearStoredSession();
        this.events.onError({message:'Oturum başka sekmeye taşındı.'});
      }
      if (this.ws === socket) {
        this.ws = null;
      }
      this.events.onStatusChange('offline');
      if (!this.closedByClient) {
        const delay = Math.min(8000, 800 * Math.pow(1.6, this.reconnectAttempt));
        this.reconnectAttempt += 1;
        this.reconnectTimer = window.setTimeout(() => this.openSocket(), delay);
      }
    };

    socket.onerror = () => {
      // onclose yeniden bağlanmayı yönetir
    };
  }

  public send(type: string, data: Record<string, unknown> = {}): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    try {
      this.ws.send(JSON.stringify({ ...data, type }));
      return true;
    } catch {
      return false;
    }
  }
}
