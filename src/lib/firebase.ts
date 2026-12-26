import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { DifficultyKey, GameMode } from '../types/game';

type FirebaseAppletConfig = {
  apiKey?: string;
  appId?: string;
  authDomain?: string;
  messagingSenderId?: string;
  projectId?: string;
  storageBucket?: string;
  firestoreDatabaseId?: string;
};

const configModules = import.meta.glob('../../firebase-applet-config.json', {
  eager: true,
  import: 'default',
}) as Record<string, FirebaseAppletConfig>;

const firebaseConfig = Object.values(configModules)[0] ?? null;
const hasValidConfig = Boolean(
  firebaseConfig &&
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.startsWith('YOUR_') &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.startsWith('YOUR_')
);

const app = hasValidConfig ? initializeApp(firebaseConfig!) : null;
export const db = app
  ? firebaseConfig?.firestoreDatabaseId
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app)
  : null;
export const auth = app ? getAuth(app) : null;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: { providerId?: string | null; email?: string | null }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const u = auth?.currentUser ?? null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid,
      email: u?.email,
      emailVerified: u?.emailVerified,
      isAnonymous: u?.isAnonymous,
      tenantId: u?.tenantId,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface EscapeRecord {
  id: string;
  ownerId: string;
  teamName: string;
  playerNames: string[];
  playerCount: number;
  mode: GameMode;
  difficulty: DifficultyKey;
  durationSeconds: number;
  timeLimitSeconds: number;
  hintsUsed: number;
  itemsTransferred: number;
  isPublic: boolean;
  completedAtMs: number;
}

export interface EscapeRecordInput {
  teamName: string;
  playerNames: string[];
  playerCount: number;
  mode: GameMode;
  difficulty: DifficultyKey;
  durationSeconds: number;
  timeLimitSeconds: number;
  hintsUsed: number;
  itemsTransferred: number;
  isPublic: boolean;
}

export function getStandaloneBrowserUrl(): string {
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url.toString();
}

export function isEmbeddedContext(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export interface SignInResult {
  user: User | null;
  needsExternalBrowser: boolean;
  errorMessage?: string;
}

const POPUP_FALLBACK_CODES = new Set([
  'auth/popup-blocked',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/unauthorized-domain',
]);

export async function signInWithGoogle(): Promise<SignInResult> {
  if (!auth) {
    return {
      user: null,
      needsExternalBrowser: false,
      errorMessage: 'Skor tablosu için firebase-applet-config.json yapılandırması eklenmelidir.',
    };
  }

  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return {
      user: null,
      needsExternalBrowser: false,
      errorMessage: 'Giriş için adres localhost olarak güncelleniyor.',
    };
  }

  try {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(auth, provider);
    return { user: cred.user, needsExternalBrowser: false };
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    const needsFallback = POPUP_FALLBACK_CODES.has(code) || isEmbeddedContext();
    let errorMessage = 'Google ile giriş tamamlanamadı. Lütfen yeniden deneyin.';
    if (code === 'auth/unauthorized-domain') {
      errorMessage = 'Bu adres henüz giriş için yetkilendirilmemiş. Tarayıcıda açıp yeniden deneyin.';
    } else if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
      errorMessage = 'Giriş penceresi engellendi. Aşağıdaki bağlantı ile yeni sekmede açın.';
    } else if (code === 'auth/popup-closed-by-user') {
      errorMessage = 'Giriş penceresi kapatıldı. Dilerseniz yeniden deneyin veya tarayıcıda açın.';
    }
    return { user: null, needsExternalBrowser: needsFallback, errorMessage };
  }
}

export async function signOutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function observeAuth(callback: (user: User | null) => void): Unsubscribe {
  if (!auth) {
    callback(null);
    return () => undefined;
  }
  return onAuthStateChanged(auth, callback);
}

function clampInt(val: number, min: number, max: number): number {
  const rounded = Math.round(Number.isFinite(val) ? val : min);
  return Math.max(min, Math.min(max, rounded));
}

function mapDocToRecord(id: string, data: Record<string, unknown>): EscapeRecord {
  const completedAt = data.completedAt;
  let completedAtMs = 0;
  if (completedAt instanceof Timestamp) {
    completedAtMs = completedAt.toMillis();
  } else if (typeof completedAt === 'number') {
    completedAtMs = completedAt;
  }
  return {
    id,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    teamName: typeof data.teamName === 'string' ? data.teamName : 'İsimsiz Ekip',
    playerNames: Array.isArray(data.playerNames)
      ? data.playerNames.filter((x): x is string => typeof x === 'string')
      : [],
    playerCount: typeof data.playerCount === 'number' ? data.playerCount : 1,
    mode: data.mode === 'solo' ? 'solo' : 'coop',
    difficulty:
      data.difficulty === 'hard' ||
      data.difficulty === 'standard' ||
      data.difficulty === 'relaxed' ||
      data.difficulty === 'endless'
        ? data.difficulty
        : 'standard',
    durationSeconds: typeof data.durationSeconds === 'number' ? data.durationSeconds : 0,
    timeLimitSeconds: typeof data.timeLimitSeconds === 'number' ? data.timeLimitSeconds : 0,
    hintsUsed: typeof data.hintsUsed === 'number' ? data.hintsUsed : 0,
    itemsTransferred: typeof data.itemsTransferred === 'number' ? data.itemsTransferred : 0,
    isPublic: Boolean(data.isPublic),
    completedAtMs,
  };
}

/**
 * Tek alanlı where + limit(50) kullanır; birleşik dizin gerekmez.
 * auth.currentUser null ise veya yapılandırma yoksa hiçbir sorgu başlatılmaz.
 */
export function subscribePublicLeaderboard(
  onData: (records: EscapeRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!auth || !db || !auth.currentUser) {
    onData([]);
    return () => undefined;
  }
  const q = query(
    collection(db, 'escape_records'),
    where('isPublic', '==', true),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapDocToRecord(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.durationSeconds - b.durationSeconds || b.completedAtMs - a.completedAtMs);
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'escape_records');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribePersonalRecords(
  ownerId: string,
  onData: (records: EscapeRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!auth || !db || !auth.currentUser || auth.currentUser.uid !== ownerId) {
    onData([]);
    return () => undefined;
  }
  const q = query(
    collection(db, 'escape_records'),
    where('ownerId', '==', ownerId),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapDocToRecord(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.completedAtMs - a.completedAtMs || a.durationSeconds - b.durationSeconds);
      onData(items);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'escape_records');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveEscapeRecord(input: EscapeRecordInput): Promise<string> {
  if (!auth || !db) {
    throw new Error('Skor tablosu için firebase-applet-config.json yapılandırması eklenmelidir.');
  }
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Kayıt oluşturmak için önce Google ile giriş yapmalısınız.');
  }

  const trimmedTeam = input.teamName.trim();
  if (trimmedTeam.length < 2 || trimmedTeam.length > 40) {
    throw new Error('Ekip adı 2 ile 40 karakter arasında olmalıdır.');
  }

  const cleanPlayers = input.playerNames
    .map((n) => n.trim().slice(0, 24))
    .filter((n) => n.length >= 1)
    .slice(0, 4);

  if (cleanPlayers.length === 0) {
    throw new Error('En az bir oyuncu adı gereklidir.');
  }

  const docData = {
    ownerId: user.uid,
    teamName: trimmedTeam,
    playerNames: cleanPlayers,
    playerCount: clampInt(cleanPlayers.length, 1, 4),
    mode: input.mode === 'solo' ? 'solo' : 'coop',
    difficulty: input.difficulty,
    durationSeconds: clampInt(input.durationSeconds, 10, 86400),
    timeLimitSeconds: clampInt(input.timeLimitSeconds, 0, 10800),
    hintsUsed: clampInt(input.hintsUsed, 0, 128),
    itemsTransferred: clampInt(input.itemsTransferred, 0, 100),
    isPublic: Boolean(input.isPublic),
    completedAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, 'escape_records'), docData);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'escape_records');
  }
}

export async function updateEscapeRecord(
  recordId: string,
  patch: { teamName?: string; isPublic?: boolean }
): Promise<void> {
  if (!auth || !db) {
    throw new Error('Skor tablosu için firebase-applet-config.json yapılandırması eklenmelidir.');
  }
  if (!auth.currentUser) {
    throw new Error('Güncelleme için önce Google ile giriş yapmalısınız.');
  }
  const updateBody: { teamName?: string; isPublic?: boolean } = {};
  if (patch.teamName !== undefined) {
    const trimmed = patch.teamName.trim();
    if (trimmed.length < 2 || trimmed.length > 40) {
      throw new Error('Ekip adı 2 ile 40 karakter arasında olmalıdır.');
    }
    updateBody.teamName = trimmed;
  }
  if (patch.isPublic !== undefined) {
    updateBody.isPublic = Boolean(patch.isPublic);
  }
  const path = `escape_records/${recordId}`;
  try {
    await updateDoc(doc(db, 'escape_records', recordId), updateBody);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteEscapeRecord(recordId: string): Promise<void> {
  if (!auth || !db) {
    throw new Error('Skor tablosu için firebase-applet-config.json yapılandırması eklenmelidir.');
  }
  if (!auth.currentUser) {
    throw new Error('Silme işlemi için önce Google ile giriş yapmalısınız.');
  }
  const path = `escape_records/${recordId}`;
  try {
    await deleteDoc(doc(db, 'escape_records', recordId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
