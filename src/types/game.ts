export type RoomId = 'library' | 'study' | 'conservatory' | 'cellar' | 'observatory' | 'music' | 'gallery' | 'workshop';

export type SymbolId =
  | 'moon'
  | 'sun'
  | 'scales'
  | 'key'
  | 'owl'
  | 'hourglass'
  | 'serpent'
  | 'crown';

export type PotionId = 'emerald' | 'amber' | 'ruby' | 'sapphire' | 'obsidian';

export type BookId = 'crimson' | 'emerald' | 'navy' | 'gold';

export type ItemId =
  | 'red_lens'
  | 'crest_sun'
  | 'acid_solvent'
  | 'crest_moon'
  | 'clock_key'
  | 'crest_star'
  | 'silver_handle';

export type GameMode = 'solo' | 'coop';

export type DifficultyKey = 'hard' | 'standard' | 'relaxed' | 'endless';

export type GameStatus = 'lobby' | 'playing' | 'escaped' | 'timeout';

export type HotspotId =
  | 'wall_symbols'
  | 'bookshelf'
  | 'safe'
  | 'clock'
  | 'parchment'
  | 'alembic'
  | 'valves'
  | 'rusted_chest'
  | 'exit_gate'
  | 'vent';

export interface RoomMeta {
  id: RoomId;
  name: string;
  subtitle: string;
  wing: 'A' | 'B';
  image: string;
}

export interface ItemMeta {
  id: ItemId;
  name: string;
  description: string;
  usableIn: RoomId;
  consumable: boolean;
}

export interface PlayerInfo {
  id: string;
  nickname: string;
  isHost: boolean;
  connected: boolean;
  assignedRooms: RoomId[];
}

export interface SolvedState {
  safe: boolean;
  parchmentRevealed: boolean;
  alembic: boolean;
  rustedChest: boolean;
  valves: boolean;
  bookshelf: boolean;
  clock: boolean;
  exitGate: boolean;
}

export interface GateProgress {
  crestsInserted: ItemId[];
  handleAttached: boolean;
}

export interface VentInboxEntry {
  id: string;
  itemId: ItemId;
  fromRoom: RoomId;
  toRoom: RoomId;
  sentByName: string;
  arrivedAt: number;
}

export interface VentTransitEntry {
  id: string;
  itemId: ItemId;
  fromRoom: RoomId;
  toRoom: RoomId;
  sentBy: string;
  sentByName: string;
  sentAt: number;
  arrivesAt: number;
}

export interface ClockTime {
  hour: number;
  minute: number;
}

export interface CluesProjection {
  wallSymbols?: SymbolId[];
  potionRecipe?: PotionId[];
  valveTargets?: number[];
  bookOrder?: BookId[];
  clockTime?: ClockTime;
  finalCodePart1?: string;
  finalCodePart2?: string;
}

export type NotebookType =
  | 'note'
  | 'symbols'
  | 'potion'
  | 'valves'
  | 'books'
  | 'clock'
  | 'code';

export interface NotebookEntry {
  id: string;
  authorId: string;
  authorName: string;
  type: NotebookType;
  title: string;
  text?: string;
  symbols?: SymbolId[];
  values?: unknown;
  createdAt: number;
}

export interface ChatEntry {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  symbols?: SymbolId[];
  createdAt: number;
  system?: boolean;
}

export interface HintPayload {
  title: string;
  message: string;
  tier: 1 | 2 | 3;
  stepKey: string;
  requestedBy?: string;
  createdAt?: number;
}

export interface Seal {
  id:string; title:string; source:RoomId; target:RoomId;
  digits?:number[]; rule?:string; done:boolean;
}
export interface GameStateSnapshot {
  locks:Seal[];
  riddles:Partial<Record<RoomId,string>>;
  mystery?:{found:Partial<Record<RoomId,string>>,answer:number|null};
  roomCode: string;
  status: GameStatus;
  mode: GameMode;
  difficulty: DifficultyKey;
  timeLimitSeconds: number;
  startedAt: number | null;
  endsAt: number | null;
  completedAt: number | null;
  durationSeconds: number | null;
  serverNow: number;
  emergencySwitch: boolean;
  hintsUsed: number;
  itemsTransferred: number;
  selfPlayerId: string | null;
  isHost: boolean;
  accessibleRooms: RoomId[];
  players: PlayerInfo[];
  roomMeta: Record<RoomId, RoomMeta>;
  itemsMeta: Record<ItemId, ItemMeta>;
  solved: SolvedState;
  gateProgress: GateProgress;
  roomInventories: Record<RoomId, ItemId[]>;
  ventInbox: Record<RoomId, VentInboxEntry[]>;
  inTransit: VentTransitEntry[];
  clues: CluesProjection;
  notebook: NotebookEntry[];
  chat: ChatEntry[];
  lastHint: HintPayload | null;
}

export interface ToastItem {
  id: string;
  kind: 'info' | 'success' | 'error';
  message: string;
}

export interface StoredSession {
  resumeToken:string;
  roomCode: string;
  playerId: string;
  nickname: string;
}

export const ROOM_ORDER: RoomId[] = ['library', 'study', 'conservatory', 'cellar','observatory','music','gallery','workshop'];

export const DIFFICULTY_META: Record<
  DifficultyKey,
  { label: string; secondsLabel: string; seconds: number }
> = {
  hard: { label: 'Zor', secondsLabel: '90 dk', seconds: 5400 },
  standard: { label: 'Standart', secondsLabel: '150 dk', seconds: 9000 },
  relaxed: { label: 'Rahat', secondsLabel: '180 dk', seconds: 10800 },
  endless: { label: 'Süresiz', secondsLabel: '∞', seconds: 0 },
};

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
