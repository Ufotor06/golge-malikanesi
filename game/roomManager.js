import {createLocks,projectLocks} from './wing.js';
import crypto from 'node:crypto';
import {
  DIFFICULTY_SECONDS,
  ITEMS,
  ROOM_IDS, ORIGINAL_ROOMS,
  ROOM_META,
  SYMBOL_IDS,
  applyPuzzleAction,
  assignRoomsForPlayers,
  computeProgressiveHint,
  createInitialGateProgress,
  createInitialRoomInventories,
  createInitialSolvedState,
  generateSessionPuzzles,
  getEffectiveAccessibleRooms,
} from './puzzles.js';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const riddles=[
  'Gündüz gölgeleri uzatıp kısaltırım. Gözlerini benden sakın.',
  'Kendi ışığım yok, geceleri Güneş’ten ödünç alırım.',
  'Bir zamanlar kanadım vardı. Şimdi mürekkeple iz bırakırım.',
  'İki kolum var, hiçbir şeyi tutamam. Durursam vakti unutursun.'
];
const MAX_PLAYERS = 4;
const alibis = [
  'Saat 23.00’te keman çalan kişi balo salonunda sahnedeydi.',
  'Beyaz önlüklü misafir saat 23.00’te yaralı seyisi tedavi ediyordu.',
  'Saat 23.00’te bahçede gül budayan kişiyi bekçi gördü.',
  'Saat 23.00’te mutfakta ekmek yoğuran kişinin iki tanığı var.',
  'Saat 23.00’te tuvaline son fırça darbesini vuran kişi atölyedeydi.'
];
const MAX_NOTEBOOK_ENTRIES = 50;
const MAX_CHAT_ENTRIES = 100;
const DEFAULT_VENT_DELAY_MS = 1200;
const DEFAULT_STALE_ROOM_MS = 2 * 60 * 60 * 1000;
const DEFAULT_CLEANUP_INTERVAL_MS = 60 * 1000;
const DEFAULT_TIMER_INTERVAL_MS = 1000;
const VALID_MODES = ['solo', 'coop'];
const VALID_DIFFICULTIES = Object.keys(DIFFICULTY_SECONDS);
const VALID_NOTE_TYPES = ['note', 'symbols', 'potion', 'valves', 'books', 'clock', 'code'];

function sanitizeText(value, maxLen) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizeMultilineText(value, maxLen) {
  return String(value ?? '').trim().slice(0, maxLen);
}

function sanitizeSymbols(symbols) {
  if (!Array.isArray(symbols)) {
    return undefined;
  }
  const filtered = symbols.filter((s) => typeof s === 'string' && SYMBOL_IDS.includes(s)).slice(0, 8);
  return filtered.length > 0 ? filtered : undefined;
}

function sanitizeValues(values) {
  if (values === undefined || values === null) {
    return undefined;
  }
  try {
    const serialized = JSON.stringify(values);
    if (!serialized || serialized.length > 1000) {
      return undefined;
    }
    return JSON.parse(serialized);
  } catch {
    return undefined;
  }
}

export class RoomManager {
  constructor({
    ventDelayMs = DEFAULT_VENT_DELAY_MS,
    staleRoomMs = DEFAULT_STALE_ROOM_MS,
    cleanupIntervalMs = DEFAULT_CLEANUP_INTERVAL_MS,
    timerIntervalMs = DEFAULT_TIMER_INTERVAL_MS,
    onRoomUpdate = null,
    rng = Math.random,
  } = {}) {
    this.rooms = new Map();
    this.ventDelayMs = ventDelayMs;
    this.staleRoomMs = staleRoomMs;
    this.onRoomUpdate = onRoomUpdate;
    this.rng = rng;
    this.ventTimers = new Map();

    this.cleanupTimer = setInterval(() => this.cleanupStaleRooms(), cleanupIntervalMs);
    this.cleanupTimer.unref?.();

    this.tickTimer = setInterval(() => this.checkAllTimers(), timerIntervalMs);
    this.tickTimer.unref?.();
  }

  destroy() {
    clearInterval(this.cleanupTimer);
    clearInterval(this.tickTimer);
    for (const timer of this.ventTimers.values()) {
      clearTimeout(timer);
    }
    this.ventTimers.clear();
  }

  generateRoomCode() {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      let code = '';
      for (let i = 0; i < 6; i += 1) {
        const idx = Math.floor(this.rng() * ROOM_CODE_ALPHABET.length);
        code += ROOM_CODE_ALPHABET[idx];
      }
      if (!this.rooms.has(code)) {
        return code;
      }
    }
    throw new Error('Benzersiz oda kodu üretilemedi.');
  }

  normalizeCode(code) {
    return String(code ?? '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6);
  }

  getRoom(code) {
    return this.rooms.get(this.normalizeCode(code)) || null;
  }

  touch(room) {
    room.lastActivityAt = Date.now();
  }

  addSystemMessage(room, text) {
    const entry = {
      id: crypto.randomUUID(),
      authorId: 'system',
      authorName: 'Malikane',
      text: sanitizeText(text, 300),
      createdAt: Date.now(),
      system: true,
    };
    room.chat.push(entry);
    if (room.chat.length > MAX_CHAT_ENTRIES) {
      room.chat = room.chat.slice(-MAX_CHAT_ENTRIES);
    }
    return entry;
  }

  createRoom({ nickname, mode = 'coop', difficulty = 'standard' } = {}) {
    const cleanName = sanitizeText(nickname, 24);
    if (!cleanName) {
      return { ok: false, error: 'Lütfen bir takma ad girin.' };
    }

    const safeMode = VALID_MODES.includes(mode) ? mode : 'coop';
    const safeDifficulty = VALID_DIFFICULTIES.includes(difficulty) ? difficulty : 'standard';
    const code = this.generateRoomCode();
    const id = crypto.randomUUID();
    const now = Date.now();

    const hostPlayer = {
      id,
      resumeToken: crypto.randomUUID(),
      nickname: cleanName,
      isHost: true,
      connected: true,
      assignedRooms: [...ROOM_IDS],
      joinedAt: now,
      lastSeenAt: now,
    };

    const room = {
      code,
      status: 'lobby',
      mode: safeMode,
      difficulty: safeDifficulty,
      timeLimitSeconds: DIFFICULTY_SECONDS[safeDifficulty],
      startedAt: null,
      endsAt: null,
      completedAt: null,
      durationSeconds: null,
      createdAt: now,
      lastActivityAt: now,
      emergencySwitch: false,
      hintsUsed: 0,
      hintsRequestedKeys: new Set(),
      lastHint: null,
      itemsTransferred: 0,
      players: [hostPlayer],
      puzzles: generateSessionPuzzles(this.rng),
      solved: createInitialSolvedState(),
      gateProgress: createInitialGateProgress(),
      roomInventories: createInitialRoomInventories(),
      ventInbox: createInitialRoomInventories(),
      inTransit: [],
      notebook: [],
      chat: [],
    };

    this.addSystemMessage(
      room,
      `${cleanName} Gölge Malikanesinde yeni bir oturum açtı (Kod: ${code}).`
    );
    this.rooms.set(code, room);

    return { ok: true, room, player: hostPlayer };
  }

  joinRoom(code, { nickname, playerId, resumeToken } = {}) {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false, error: 'Oda bulunamadı. 6 haneli kodu kontrol edin.' };
    }

    this.checkRoomTimer(room);
    const cleanName = sanitizeText(nickname, 24);
    const requestedId = playerId ? sanitizeText(playerId, 64) : '';
    const now = Date.now();

    if (requestedId) {
      const existing = room.players.find((p) => p.id === requestedId);
      if (!existing || !resumeToken || resumeToken!==existing.resumeToken)
        return {ok:false,error:'Oturum doğrulanamadı.'};
      if (existing) {
        existing.connected = true;
        if(room.players.every(p=>p.connected))room.emergencySwitch=false;
        existing.lastSeenAt = now;
        if (cleanName) {
          existing.nickname = cleanName;
        }
        this.touch(room);
        this.addSystemMessage(room, `${existing.nickname} malikaneye yeniden bağlandı.`);
        return { ok: true, room, player: existing, reconnected: true };
      }
    }

    if (!cleanName) {
      return { ok: false, error: 'Lütfen bir takma ad girin.' };
    }
    if (room.status !== 'lobby') {
      return { ok: false, error: 'Bu odadaki oyun zaten başlamış.' };
    }
    if (room.mode === 'solo' && room.players.length >= 1) {
      return { ok: false, error: 'Bu oda tek kişilik modda oluşturulmuş.' };
    }
    if (room.players.length >= MAX_PLAYERS) {
      return { ok: false, error: 'Bu oda dolu (en fazla 4 oyuncu katılabilir).' };
    }

    const id = crypto.randomUUID();
    const player = {
      id,
      resumeToken: crypto.randomUUID(),
      nickname: cleanName,
      isHost: false,
      connected: true,
      assignedRooms: [],
      joinedAt: now,
      lastSeenAt: now,
    };

    room.players.push(player);
    this.touch(room);
    this.addSystemMessage(room, `${cleanName} ekibe katıldı.`);

    return { ok: true, room, player, reconnected: false };
  }

  disconnectPlayer(code, playerId) {
    const room = this.getRoom(code);
    if (!room) {
      return null;
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      return null;
    }
    player.connected = false;
    if(!room.players.some(p=>p.connected))room.offlineAt=Date.now();
    player.lastSeenAt = Date.now();
    this.touch(room);
    return room;
  }

  leaveRoom(code, playerId) {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false };
    }
    const idx = room.players.findIndex((p) => p.id === playerId);
    if (idx === -1) {
      return { ok: false };
    }
    const leaving = room.players[idx];

    if (room.status === 'lobby') {
      room.players.splice(idx, 1);
      if (room.players.length === 0) {
        this.clearRoomVentTimers(room.code);
        this.rooms.delete(room.code);
        return { ok: true, room: null, deleted: true, nickname: leaving.nickname };
      }
      if (leaving.isHost) {
        room.players[0].isHost = true;
        this.addSystemMessage(
          room,
          `${leaving.nickname} odadan ayrıldı. Yeni oda kurucusu: ${room.players[0].nickname}.`
        );
      } else {
        this.addSystemMessage(room, `${leaving.nickname} odadan ayrıldı.`);
      }
      this.touch(room);
      return { ok: true, room, deleted: false, nickname: leaving.nickname };
    }

    if (room.players.length <= 1) {
      this.clearRoomVentTimers(room.code);
      this.rooms.delete(room.code);
      return { ok: true, room: null, deleted: true, nickname: leaving.nickname };
    }

    leaving.connected = false;
    leaving.lastSeenAt = Date.now();
    if (leaving.isHost) {
      const nextHost = room.players.find((p) => p.id !== leaving.id && p.connected);
      if (nextHost) {
        leaving.isHost = false;
        nextHost.isHost = true;
        this.addSystemMessage(
          room,
          `${leaving.nickname} oyundan ayrıldı. Yeni kurucu: ${nextHost.nickname}.`
        );
      } else {
        this.addSystemMessage(room, `${leaving.nickname} oyundan ayrıldı.`);
      }
    } else {
      this.addSystemMessage(room, `${leaving.nickname} oyundan ayrıldı.`);
    }
    this.touch(room);
    return { ok: true, room, deleted: false, nickname: leaving.nickname };
  }

  getHostCheck(room, playerId) {
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      return { ok: false, error: 'Oyuncu oturumu bulunamadı.' };
    }
    if (!player.isHost) {
      return { ok: false, error: 'Bu işlem yalnızca oda kurucusu tarafından yapılabilir.' };
    }
    return { ok: true, player };
  }

  configureRoom(code, playerId, { mode, difficulty } = {}) {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false, error: 'Oda bulunamadı.' };
    }
    const check = this.getHostCheck(room, playerId);
    if (!check.ok) {
      return check;
    }
    if (room.status !== 'lobby') {
      return { ok: false, error: 'Oyun başladıktan sonra oda ayarları değiştirilemez.' };
    }

    if (mode !== undefined) {
      if (!VALID_MODES.includes(mode)) {
        return { ok: false, error: 'Geçersiz oyun modu.' };
      }
      if (mode === 'solo' && room.players.length > 1) {
        return {
          ok: false,
          error: 'Tek kişilik mod için odada yalnızca bir oyuncu olmalıdır.',
        };
      }
      room.mode = mode;
    }

    if (difficulty !== undefined) {
      if (!VALID_DIFFICULTIES.includes(difficulty)) {
        return { ok: false, error: 'Geçersiz zorluk derecesi.' };
      }
      room.difficulty = difficulty;
      room.timeLimitSeconds = DIFFICULTY_SECONDS[difficulty];
    }

    this.touch(room);
    return { ok: true, room };
  }

  resetSessionFields(room) {
    this.clearRoomVentTimers(room.code);
    const now = Date.now();
    const last=room.locks ? room.puzzles : (this.previousPuzzles ?? room.puzzles);
    room.puzzles = generateSessionPuzzles(this.rng);
    const next=room.puzzles;
    for(const field of ['safeSymbols','potionRecipe','bookOrder','valveTargets']){
      const a=next[field];
      if(a.join()===last[field].join())a.push(a.shift());
    }
    if(next.clockTime.hour===last.clockTime.hour && next.clockTime.minute===last.clockTime.minute)
      next.clockTime.hour=next.clockTime.hour%12+1;
    for(const part of ['finalCodePart1','finalCodePart2']){
      if(next[part]===last[part])next[part]=String(10+(Number(next[part])-9)%90);
    }
    next.finalCode=next.finalCodePart1+next.finalCodePart2;
    this.previousPuzzles=next;
    room.locks=createLocks(this.rng,room.locks ?? this.previousLocks);
    this.previousLocks=room.locks.map(({answer})=>({answer}));
    room.solved = createInitialSolvedState();
    const deck = [0,1,2,3,4], faces=[0,1,2,3];
    const take=pool=>pool.splice(Math.floor(this.rng()*pool.length),1)[0];
    const order=ORIGINAL_ROOMS.map(()=>take(deck));
    const lastCulprit=room.mystery?.culprit ?? this.lastCulprit;
    if(deck[0]===lastCulprit)[deck[0],order[0]]=[order[0],deck[0]];
    this.lastCulprit=deck[0];
    room.mystery={found:{},solved:false,order,culprit:deck[0],faces:ORIGINAL_ROOMS.map(()=>take(faces))};
    room.gateProgress = createInitialGateProgress();
    room.roomInventories = createInitialRoomInventories();
    room.ventInbox = createInitialRoomInventories();
    room.inTransit = [];
    room.hintsUsed = 0;
    room.hintsRequestedKeys = new Set();
    room.lastHint = null;
    room.itemsTransferred = 0;
    room.emergencySwitch = false;
    room.notebook = [];
    room.timeLimitSeconds = DIFFICULTY_SECONDS[room.difficulty] ?? 9000;
    room.startedAt = now;
    room.endsAt = room.timeLimitSeconds > 0 ? now + room.timeLimitSeconds * 1000 : null;
    room.completedAt = null;
    room.durationSeconds = null;
    room.status = 'playing';

    const assignment = assignRoomsForPlayers(room.players, room.mode);
    for (const player of room.players) {
      player.assignedRooms = assignment[player.id] || [];
    }
    this.touch(room);
  }

  startGame(code, playerId) {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false, error: 'Oda bulunamadı.' };
    }
    const check = this.getHostCheck(room, playerId);
    if (!check.ok) {
      return check;
    }
    if (room.status !== 'lobby') {
      return { ok: false, error: 'Oyun zaten başlatılmış.' };
    }

    this.resetSessionFields(room);
    this.addSystemMessage(
      room,
      'Ağır malikane kapısı arkanızdan kilitlendi! Çıkmak için ipuçlarını paylaşın.'
    );
    return { ok: true, room };
  }

  restartGame(code, playerId) {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false, error: 'Oda bulunamadı.' };
    }
    const check = this.getHostCheck(room, playerId);
    if (!check.ok) {
      return check;
    }

    room.chat = [];
    this.resetSessionFields(room);
    this.addSystemMessage(
      room,
      'Malikanenin mekanizmaları yeniden kuruldu. Yeni bir kaçış başladı!'
    );
    return { ok: true, room };
  }

  toggleEmergencySwitch(code, playerId, enabled) {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false, error: 'Oda bulunamadı.' };
    }
    const coordinator=room.players.find(p=>p.connected && p.isHost) ?? room.players.find(p=>p.connected);
    if(!coordinator || coordinator.id!==playerId || room.status!=='playing')
      return {ok:false,error:'Acil devir için etkin oda yöneticisi gerekli.'};

    if(!room.emergencySwitch && room.players.every(p=>p.connected))
      return {ok:false,error:'Acil devir yalnızca bağlantısı kopmuş oyuncular için kullanılabilir.'};
    room.emergencySwitch = typeof enabled === 'boolean' ? enabled : !room.emergencySwitch;
    this.touch(room);
    this.addSystemMessage(
      room,
      room.emergencySwitch
        ? 'Acil Oda Devri açıldı: Çevrimdışı oyuncuların odaları paylaşıldı.'
        : 'Acil Oda Devri kapatıldı: Herkes atanan odalarına döndü.'
    );
    return { ok: true, room, emergencySwitch: room.emergencySwitch };
  }

  handlePuzzleAction(code, playerId, { roomId, action, payload } = {}) {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false, error: 'Oda bulunamadı.', sound: 'error' };
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player?.connected) {
      return { ok: false, error: 'Oyuncu oturumu bulunamadı.', sound: 'error' };
    }

    if (this.checkRoomTimer(room)) {
      return {
        ok: false,
        error: 'Süre doldu! Malikane mühürlendi.',
        sound: 'error',
        room,
        timedOut: true,
      };
    }

    player.lastSeenAt = Date.now();
    this.touch(room);
    const result = applyPuzzleAction(room, player, roomId, action, payload);

    if (result.ok && result.message) {
      this.addSystemMessage(room, `${player.nickname}: ${result.message}`);
    }

    return { ...result, room };
  }

  sendVentItem(code, playerId, { itemId, fromRoom, toRoom } = {}) {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false, error: 'Oda bulunamadı.', sound: 'error' };
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      return { ok: false, error: 'Oyuncu oturumu bulunamadı.', sound: 'error' };
    }
    if (this.checkRoomTimer(room)) {
      return { ok: false, error: 'Süre doldu! Havalandırma kilitli.', sound: 'error', room };
    }
    if (room.status !== 'playing') {
      return { ok: false, error: 'Oyun şu anda aktif değil.', sound: 'error' };
    }
    if (!ROOM_IDS.includes(fromRoom) || !ROOM_IDS.includes(toRoom)) {
      return { ok: false, error: 'Geçersiz havalandırma odası seçildi.', sound: 'error' };
    }
    if (fromRoom === toRoom) {
      return { ok: false, error: 'Eşya aynı odaya gönderilemez.', sound: 'error' };
    }
    const accessible = getEffectiveAccessibleRooms(room, player);
    if (!accessible.includes(fromRoom)) {
      return {
        ok: false,
        error: `${ROOM_META[fromRoom].name} odasından eşya gönderme yetkiniz yok.`,
        sound: 'error',
      };
    }
    if (!itemId || !ITEMS[itemId]) {
      return { ok: false, error: 'Geçersiz eşya.', sound: 'error' };
    }
    const inv = room.roomInventories[fromRoom];
    const idx = inv.indexOf(itemId);
    if (idx === -1) {
      return {
        ok: false,
        error: `${ITEMS[itemId].name} ${ROOM_META[fromRoom].name} envanterinde bulunmuyor.`,
        sound: 'error',
      };
    }

    inv.splice(idx, 1);
    const now = Date.now();
    const transferId = crypto.randomUUID();
    const transitEntry = {
      id: transferId,
      itemId,
      fromRoom,
      toRoom,
      sentBy: player.id,
      sentByName: player.nickname,
      sentAt: now,
      arrivesAt: now + this.ventDelayMs,
    };

    room.inTransit.push(transitEntry);
    this.touch(room);

    const timer = setTimeout(() => {
      this.ventTimers.delete(transferId);
      this.completeVentTransfer(room.code, transferId);
    }, this.ventDelayMs);
    timer.unref?.();
    this.ventTimers.set(transferId, timer);

    return {
      ok: true,
      room,
      transitEntry,
      sound: 'vent_send',
      message: `${ITEMS[itemId].name}, ${ROOM_META[toRoom].name} odasına havalandırmadan gönderildi.`,
    };
  }

  completeVentTransfer(code, transferId) {
    const room = this.getRoom(code);
    if (!room) {
      return null;
    }
    const idx = room.inTransit.findIndex((entry) => entry.id === transferId);
    if (idx === -1) {
      return null;
    }
    const [entry] = room.inTransit.splice(idx, 1);
    const arrivedEntry = {
      id: entry.id,
      itemId: entry.itemId,
      fromRoom: entry.fromRoom,
      toRoom: entry.toRoom,
      sentByName: entry.sentByName,
      arrivedAt: Date.now(),
    };
    room.ventInbox[entry.toRoom].push(arrivedEntry);
    this.touch(room);

    this.onRoomUpdate?.(room, {
      type: 'vent_arrived',
      transfer: arrivedEntry,
      sound: 'vent_arrive',
      toast: {
        kind: 'info',
        message: `${ITEMS[entry.itemId].name} havalandırmadan ${ROOM_META[entry.toRoom].name} odasına ulaştı!`,
      },
    });
    return arrivedEntry;
  }

  clearRoomVentTimers(code) {
    const room = this.getRoom(code);
    if (!room) {
      return;
    }
    for (const entry of room.inTransit) {
      const timer = this.ventTimers.get(entry.id);
      if (timer) {
        clearTimeout(timer);
        this.ventTimers.delete(entry.id);
      }
    }
  }

  claimVentItem(code, playerId, { transferId, roomId, itemId } = {}) {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false, error: 'Oda bulunamadı.', sound: 'error' };
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      return { ok: false, error: 'Oyuncu oturumu bulunamadı.', sound: 'error' };
    }
    if (this.checkRoomTimer(room)) {
      return { ok: false, error: 'Süre doldu! Havalandırma kilitli.', sound: 'error', room };
    }
    if (room.status !== 'playing') {
      return { ok: false, error: 'Oyun şu anda aktif değil.', sound: 'error' };
    }
    if (!ROOM_IDS.includes(roomId)) {
      return { ok: false, error: 'Geçersiz oda seçildi.', sound: 'error' };
    }
    const accessible = getEffectiveAccessibleRooms(room, player);
    if (!accessible.includes(roomId)) {
      return {
        ok: false,
        error: `${ROOM_META[roomId].name} havalandırma kapağına erişim yetkiniz yok.`,
        sound: 'error',
      };
    }

    const inbox = room.ventInbox[roomId];
    const idx = inbox.findIndex((entry) =>
      transferId ? entry.id === transferId : entry.itemId === itemId
    );
    if (idx === -1) {
      return { ok: false, error: 'Bu eşya havalandırma çekmecesinde bulunamadı.', sound: 'error' };
    }

    const [entry] = inbox.splice(idx, 1);
    if (!room.roomInventories[roomId].includes(entry.itemId)) {
      room.roomInventories[roomId].push(entry.itemId);
    }
    room.itemsTransferred += 1;
    this.touch(room);

    return {
      ok: true,
      room,
      itemId: entry.itemId,
      roomId,
      sound: 'dial',
      message: `${ITEMS[entry.itemId].name}, ${ROOM_META[roomId].name} envanterine eklendi.`,
    };
  }

  pinNotebookEntry(code, playerId, { type = 'note', title, text, symbols, values } = {}) {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false, error: 'Oda bulunamadı.' };
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      return { ok: false, error: 'Oyuncu oturumu bulunamadı.' };
    }

    const cleanTitle = sanitizeText(title, 80);
    if (!cleanTitle) {
      return { ok: false, error: 'Not başlığı boş bırakılamaz.' };
    }

    const entry = {
      id: crypto.randomUUID(),
      authorId: player.id,
      authorName: player.nickname,
      type: VALID_NOTE_TYPES.includes(type) ? type : 'note',
      title: cleanTitle,
      createdAt: Date.now(),
    };

    const cleanText = text !== undefined ? sanitizeMultilineText(text, 500) : '';
    if (cleanText) {
      entry.text = cleanText;
    }
    const cleanSymbols = sanitizeSymbols(symbols);
    if (cleanSymbols) {
      entry.symbols = cleanSymbols;
    }
    const cleanValues = sanitizeValues(values);
    if (cleanValues !== undefined) {
      entry.values = cleanValues;
    }

    room.notebook.push(entry);
    if (room.notebook.length > MAX_NOTEBOOK_ENTRIES) {
      room.notebook = room.notebook.slice(-MAX_NOTEBOOK_ENTRIES);
    }
    this.touch(room);
    return { ok: true, room, entry };
  }

  investigate(code, playerId, { roomId, face, suspect }) {
    const room = this.getRoom(code);
    const player = room?.players.find(p=>p.id===playerId);
    if(room)this.checkRoomTimer(room);
    if (!player?.connected || room.status!=='playing') return {ok:false,error:'Vaka açık değil.'};
    const m = room.mystery;
    if (m.solved) return {ok:true,room};
    if (suspect !== undefined) {
      if(Object.keys(m.found).length!==4) return {ok:false,error:'Dört ifade de gerekli.'};
      if(suspect!==m.culprit) return {ok:false,error:'Bu kişinin mazereti var. İfadeleri tekrar oku.'};
      m.solved=true;
      this.addSystemMessage(room,player.nickname+' kayıp mühür vakasını çözdü!');
    } else {
      const index=ORIGINAL_ROOMS.indexOf(roomId);
      if(index<0 || !getEffectiveAccessibleRooms(room,player).includes(roomId))
        return {ok:false,error:'Bu oda başka bir dedektifte.'};
      if(face!==m.faces[index]) return {ok:false,error:'Mühür açılmadı. Başka bir simge dene.'};
      if(!m.found[roomId]){
        m.found[roomId]=alibis[m.order[index]];
        this.addSystemMessage(room,player.nickname+' bir tanık ifadesi buldu: '+m.found[roomId]);
      }
    }
    this.touch(room);
    return {ok:true,room};
  }

  sendChatMessage(code, playerId, { text, symbols } = {}) {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false, error: 'Oda bulunamadı.' };
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      return { ok: false, error: 'Oyuncu oturumu bulunamadı.' };
    }

    const cleanText = sanitizeText(text, 400);
    const cleanSymbols = sanitizeSymbols(symbols);
    if (!cleanText && !cleanSymbols) {
      return { ok: false, error: 'Boş mesaj gönderilemez.' };
    }

    const entry = {
      id: crypto.randomUUID(),
      authorId: player.id,
      authorName: player.nickname,
      text: cleanText,
      createdAt: Date.now(),
      system: false,
    };
    if (cleanSymbols) {
      entry.symbols = cleanSymbols;
    }

    room.chat.push(entry);
    if (room.chat.length > MAX_CHAT_ENTRIES) {
      room.chat = room.chat.slice(-MAX_CHAT_ENTRIES);
    }
    this.touch(room);
    return { ok: true, room, entry };
  }

  requestHint(code, playerId, tier = 1) {
    const room = this.getRoom(code);
    if (!room) {
      return { ok: false, error: 'Oda bulunamadı.' };
    }
    const player = room.players.find((p) => p.id === playerId);
    if (!player) {
      return { ok: false, error: 'Oyuncu oturumu bulunamadı.' };
    }
    if (room.status !== 'playing') {
      return { ok: false, error: 'İpucu yalnızca aktif oyun sırasında istenebilir.' };
    }

    const hint = computeProgressiveHint(room, tier);
    const key = `${hint.stepKey}:${hint.tier}`;
    if (!room.hintsRequestedKeys.has(key)) {
      room.hintsRequestedKeys.add(key);
      room.hintsUsed += 1;
    }
    room.lastHint = {
      ...hint,
      requestedBy: player.nickname,
      createdAt: Date.now(),
    };
    this.touch(room);
    this.addSystemMessage(
      room,
      `${player.nickname} bir ipucu istedi (Kademe ${hint.tier}): ${hint.title}.`
    );

    return { ok: true, room, hint: room.lastHint };
  }

  checkRoomTimer(room) {
    if (
      room &&
      room.status === 'playing' &&
      room.endsAt !== null &&
      Date.now() >= room.endsAt
    ) {
      room.status = 'timeout';
      room.completedAt = Date.now();
      room.durationSeconds = room.timeLimitSeconds;
      this.touch(room);
      this.addSystemMessage(
        room,
        'Büyük saat gece yarısını vurdu! Süre doldu ve malikane kapıları mühürlendi.'
      );
      return true;
    }
    return false;
  }

  checkAllTimers() {
    for (const room of this.rooms.values()) {
      if (this.checkRoomTimer(room)) {
        this.onRoomUpdate?.(room, {
          type: 'timeout',
          sound: 'error',
          toast: {
            kind: 'error',
            message: 'Süre doldu! Gölge Malikanesinin kapıları mühürlendi.',
          },
        });
      }
    }
  }

  cleanupStaleRooms() {
    const cutoff = Date.now() - this.staleRoomMs;
    for (const [code, room] of this.rooms.entries()) {
      if (!room.players.some(p=>p.connected) && Math.max(room.offlineAt||0,room.lastActivityAt) < cutoff) {
        this.clearRoomVentTimers(code);
        this.rooms.delete(code);
      }
    }
  }

  getClientState(roomOrCode, playerId) {
    const room = typeof roomOrCode === 'string' ? this.getRoom(roomOrCode) : roomOrCode;
    if (!room) {
      return null;
    }
    this.checkRoomTimer(room);

    const player = room.players.find((p) => p.id === playerId) || null;
    const accessibleRooms = getEffectiveAccessibleRooms(room, player);

    const clues = {};
    if (room.status !== 'lobby') {
      if (accessibleRooms.includes('library')) {
        clues.wallSymbols = [...room.puzzles.safeSymbols];
        if (room.solved.bookshelf) {
          clues.finalCodePart1 = room.puzzles.finalCodePart1;
        }
      }
      if (accessibleRooms.includes('conservatory')) {
        if (room.solved.parchmentRevealed) {
          clues.potionRecipe = [...room.puzzles.potionRecipe];
          clues.valveTargets = [...room.puzzles.valveTargets];
        }
      }
      if (accessibleRooms.includes('cellar')) {
        if (room.solved.rustedChest) {
          clues.bookOrder = [...room.puzzles.bookOrder];
        }
        if (room.solved.valves) {
          clues.clockTime = { ...room.puzzles.clockTime };
        }
      }
      if (accessibleRooms.includes('study')) {
        if (room.solved.clock) {
          clues.finalCodePart2 = room.puzzles.finalCodePart2;
        }
      }
    }

    return {
      roomCode: room.code,
      status: room.status,
      mode: room.mode,
      difficulty: room.difficulty,
      timeLimitSeconds: room.timeLimitSeconds,
      startedAt: room.startedAt,
      endsAt: room.endsAt,
      completedAt: room.completedAt,
      durationSeconds: room.durationSeconds,
      serverNow: Date.now(),
      emergencySwitch: room.emergencySwitch,
      hintsUsed: room.hintsUsed,
      itemsTransferred: room.itemsTransferred,
      selfPlayerId: player ? player.id : null,
      isHost: Boolean(player?.isHost),
      accessibleRooms,
      players: room.players.map((p) => ({
        id: p.id,
        nickname: p.nickname,
        isHost: p.isHost,
        connected: p.connected,
        assignedRooms: [...(p.assignedRooms || [])],
      })),
      roomMeta: ROOM_META,
      itemsMeta: ITEMS,
      solved: { ...room.solved },
      locks:projectLocks(room.locks,accessibleRooms),
      riddles:room.mystery?Object.fromEntries(ORIGINAL_ROOMS.flatMap((id,i)=>accessibleRooms.includes(id)?[[id,riddles[room.mystery.faces[i]]]]:[])):{},
      mystery:room.mystery && {found:{...room.mystery.found},answer:room.mystery.solved?room.mystery.culprit:null},
      gateProgress: {
        crestsInserted: [...room.gateProgress.crestsInserted],
        handleAttached: room.gateProgress.handleAttached,
      },
      roomInventories:Object.fromEntries(ROOM_IDS.map(id=>[id,[...room.roomInventories[id]]])),
      ventInbox:Object.fromEntries(ROOM_IDS.map(id=>[id,room.ventInbox[id].map(e=>({...e}))])),
      inTransit: room.inTransit.map((e) => ({ ...e })),
      clues,
      notebook: room.notebook.map((e) => ({ ...e })),
      chat: room.chat.map((e) => ({ ...e })),
      lastHint: room.lastHint ? { ...room.lastHint } : null,
    };
  }
}
