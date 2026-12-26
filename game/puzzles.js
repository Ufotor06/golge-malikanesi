export const ORIGINAL_ROOMS = ['library', 'study', 'conservatory', 'cellar'];

export const ROOM_IDS = [...ORIGINAL_ROOMS,'observatory','music','gallery','workshop'];
export const ROOM_META = {
  observatory:{id:'observatory',name:'Rasathane',subtitle:'Kuzey Kulesi · Gök haritaları',wing:'A',image:'/images/room_observatory.webp'},
  music:{id:'music',name:'Müzik Salonu',subtitle:'Doğu Kanadı · Unutulmuş beste',wing:'B',image:'/images/room_music.webp'},
  gallery:{id:'gallery',name:'Galeri',subtitle:'Batı Kanadı · Sessiz tanıklar',wing:'A',image:'/images/room_gallery.webp'},
  workshop:{id:'workshop',name:'Atölye',subtitle:'Alt Kat · Buhar makineleri',wing:'B',image:'/images/room_workshop.webp'},
  library: {
    id: 'library',
    name: 'Kütüphane',
    subtitle: 'Kuzey Kanadı — Kadim Raf ve Taş Kabartma',
    wing: 'A',
    image: '/images/room_library.png',
  },
  study: {
    id: 'study',
    name: 'Çalışma Odası',
    subtitle: 'Doğu Kanadı — Saatçinin Kasası ve Sarkaçlı Saat',
    wing: 'B',
    image: '/images/room_study.png',
  },
  conservatory: {
    id: 'conservatory',
    name: 'Laboratuvar',
    subtitle: 'Batı Kanadı — Simyacının Cam Serası ve İmbik',
    wing: 'A',
    image: '/images/room_conservatory.png',
  },
  cellar: {
    id: 'cellar',
    name: 'Mahzen',
    subtitle: 'Alt Kat — Buhar Vanaları ve Büyük Çıkış Kapısı',
    wing: 'B',
    image: '/images/room_cellar.png',
  },
};

export const SYMBOL_IDS = [
  'moon',
  'sun',
  'scales',
  'key',
  'owl',
  'hourglass',
  'serpent',
  'crown',
];

export const SYMBOL_LABELS = {
  moon: 'Hilal',
  sun: 'Güneş',
  scales: 'Terazi',
  key: 'Anahtar',
  owl: 'Baykuş',
  hourglass: 'Kum Saati',
  serpent: 'Yılan',
  crown: 'Taç',
};

export const POTION_IDS = ['emerald', 'amber', 'ruby', 'sapphire', 'obsidian'];

export const POTION_LABELS = {
  emerald: 'Zümrüt Yeşili',
  amber: 'Kehribar Sarısı',
  ruby: 'Yakut Kırmızısı',
  sapphire: 'Safir Mavisi',
  obsidian: 'Obsidyen Siyahı',
};

export const BOOK_IDS = ['crimson', 'emerald', 'navy', 'gold'];

export const BOOK_LABELS = {
  crimson: 'Kızıl',
  emerald: 'Zümrüt',
  navy: 'Lacivert',
  gold: 'Altın',
};

export const DIFFICULTY_SECONDS = {
  hard: 5400,
  standard: 9000,
  relaxed: 10800,
  endless: 0,
};

export const CREST_ITEMS = ['crest_sun', 'crest_moon', 'crest_star'];
export const GATE_ITEMS = ['crest_sun', 'crest_moon', 'crest_star', 'silver_handle'];

export const ITEMS = {
  red_lens: {
    id: 'red_lens',
    name: 'Kırmızı Mercek',
    description:
      'Solmuş parşömendeki gizli simya mürekkebini ortaya çıkaran yakut renkli optik mercek.',
    usableIn: 'conservatory',
    consumable: false,
  },
  crest_sun: {
    id: 'crest_sun',
    name: 'Güneş Arması',
    description:
      'Büyük Çıkış Kapısındaki üç yuvadan birine ait antik pirinç güneş kabartması.',
    usableIn: 'cellar',
    consumable: true,
  },
  acid_solvent: {
    id: 'acid_solvent',
    name: 'Asit Çözücü',
    description:
      'Paslı demir zincirleri hızla eriten güçlü simya karışımı.',
    usableIn: 'cellar',
    consumable: true,
  },
  crest_moon: {
    id: 'crest_moon',
    name: 'Ay Arması',
    description:
      'Büyük Çıkış Kapısındaki üç yuvadan birine ait gümüşi ay kabartması.',
    usableIn: 'cellar',
    consumable: true,
  },
  clock_key: {
    id: 'clock_key',
    name: 'Saat Anahtarı',
    description:
      'Çalışma Odasındaki büyük sarkaçlı saatin mekanizmasını kuran işlemeli pirinç anahtar.',
    usableIn: 'study',
    consumable: false,
  },
  crest_star: {
    id: 'crest_star',
    name: 'Yıldız Arması',
    description:
      'Büyük Çıkış Kapısındaki üç yuvadan birine ait dökme yıldız kabartması.',
    usableIn: 'cellar',
    consumable: true,
  },
  silver_handle: {
    id: 'silver_handle',
    name: 'Gümüş Kapı Kolu',
    description:
      'Büyük Çıkış Kapısının kilit düzeneğine oturan zarif gümüş kapı kolu.',
    usableIn: 'cellar',
    consumable: true,
  },
};

function shuffle(items, rng) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randomInt(min, maxInclusive, rng) {
  return min + Math.floor(rng() * (maxInclusive - min + 1));
}

function arraysEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

function formatClock(clockTime) {
  const hh = String(clockTime.hour).padStart(2, '0');
  const mm = String(clockTime.minute).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function createInitialSolvedState() {
  return {
    safe: false,
    parchmentRevealed: false,
    alembic: false,
    rustedChest: false,
    valves: false,
    bookshelf: false,
    clock: false,
    exitGate: false,
  };
}

export function createInitialGateProgress() {
  return {
    crestsInserted: [],
    handleAttached: false,
  };
}

export function createInitialRoomInventories() {
  return Object.fromEntries(ROOM_IDS.map(id=>[id,[]]));
}

export function generateSessionPuzzles(rng = Math.random) {
  const safeSymbols = shuffle(SYMBOL_IDS, rng).slice(0, 4);
  const potionRecipe = shuffle(POTION_IDS, rng).slice(0, 3);

  let valveTargets = [
    randomInt(1, 6, rng),
    randomInt(1, 6, rng),
    randomInt(1, 6, rng),
  ];
  let guard = 0;
  while (
    valveTargets[0] === valveTargets[1] &&
    valveTargets[1] === valveTargets[2] &&
    guard < 20
  ) {
    valveTargets = [
      randomInt(1, 6, rng),
      randomInt(1, 6, rng),
      randomInt(1, 6, rng),
    ];
    guard += 1;
  }
  if (valveTargets[0] === valveTargets[1] && valveTargets[1] === valveTargets[2]) {
    valveTargets[2] = valveTargets[2] === 6 ? 5 : valveTargets[2] + 1;
  }

  const bookOrder = shuffle(BOOK_IDS, rng);
  const clockTime = {
    hour: randomInt(1, 12, rng),
    minute: randomInt(0, 11, rng) * 5,
  };
  const finalCodePart1 = String(randomInt(10, 99, rng));
  const finalCodePart2 = String(randomInt(10, 99, rng));

  return {
    safeSymbols,
    potionRecipe,
    valveTargets,
    bookOrder,
    clockTime,
    finalCodePart1,
    finalCodePart2,
    finalCode: `${finalCodePart1}${finalCodePart2}`,
  };
}

export function assignRoomsForPlayers(players, mode = 'coop') {
  const assignment = {};
  if (!Array.isArray(players) || players.length === 0) {
    return assignment;
  }

  const ids = players.map((player) => (typeof player === 'string' ? player : player.id));

  if (mode === 'solo' || ids.length === 1) {
    for (const id of ids) {
      assignment[id] = [...ROOM_IDS];
    }
    return assignment;
  }

  const layout = {
    2:[[0,2,4,6],[1,3,5,7]],
    3:[[0,2,4],[1,3,5],[6,7]],
    4:[[0,4],[1,5],[2,6],[3,7]]
  }[ids.length];
  ids.forEach((id,i)=>{assignment[id]=layout[i].map(n=>ROOM_IDS[n])});
  return assignment;
}

export function getEffectiveAccessibleRooms(room, player) {
  if (!room || !player) {
    return [];
  }
  if (
    room.mode === 'solo' ||

    (Array.isArray(room.players) && room.players.length <= 1)
  ) {
    return [...ROOM_IDS];
  }
  if(room.emergencySwitch){
    return ROOM_IDS.filter(id=>player.assignedRooms.includes(id) ||
      room.players.some(p=>!p.connected && p.assignedRooms.includes(id)));
  }
  return Array.isArray(player.assignedRooms) ? [...player.assignedRooms] : [];
}

function addItemOnce(inventory, itemId) {
  if (!inventory.includes(itemId)) {
    inventory.push(itemId);
  }
}

function removeItem(inventory, itemId) {
  const idx = inventory.indexOf(itemId);
  if (idx === -1) {
    return false;
  }
  inventory.splice(idx, 1);
  return true;
}

export function applyPuzzleAction(room, player, roomId, action, payload = {}) {
  if (!room || room.status !== 'playing') {
    return { ok: false, error: 'Oyun şu anda aktif değil.', sound: 'error' };
  }
  if (!ROOM_IDS.includes(roomId)) {
    return { ok: false, error: 'Geçersiz oda seçildi.', sound: 'error' };
  }
  const accessible = getEffectiveAccessibleRooms(room, player);
  if (!accessible.includes(roomId)) {
    return {
      ok: false,
      error: `${ROOM_META[roomId].name} odasına erişim yetkiniz yok.`,
      sound: 'error',
    };
  }

  const { solved, puzzles, roomInventories, gateProgress } = room;
  const inv = roomInventories[roomId];

  switch (action) {
    case 'solve_seal': {
      const lock=room.locks.find(l=>l.id===payload.id && l.target===roomId);
      if(!lock || lock.done) return {ok:false,error:'Kilit burada değil veya zaten açık.'};
      if(typeof payload.code!=='string'||payload.code!==lock.answer)
        return {ok:false,error:'Mekanizma dönmedi. Kayıt sırasını ve kuralı kontrol et.'};
      lock.done=true;
      return {ok:true,solvedKey:lock.id,sound:'unlock',message:lock.title+' açıldı. Kanat kilitleri: '+room.locks.filter(l=>l.done).length+'/'+room.locks.length};
    }
    case 'solve_safe': {
      if (roomId !== 'study') {
        return { ok: false, error: 'Pirinç kasa yalnızca Çalışma Odasında bulunur.', sound: 'error' };
      }
      if (solved.safe) {
        return { ok: false, error: 'Pirinç kasa zaten açıldı.', sound: 'error' };
      }
      const symbols = Array.isArray(payload.symbols) ? payload.symbols : [];
      if (symbols.length !== 4 || !arraysEqual(symbols, puzzles.safeSymbols)) {
        return {
          ok: false,
          error: 'Kasa kadranındaki sembol sırası hatalı. Kilit yerinden oynamadı.',
          sound: 'error',
        };
      }
      solved.safe = true;
      addItemOnce(roomInventories.study, 'red_lens');
      addItemOnce(roomInventories.study, 'crest_sun');
      return {
        ok: true,
        solvedKey: 'safe',
        itemsGained: ['red_lens', 'crest_sun'],
        sound: 'unlock',
        message: 'Pirinç kasa açıldı! Kırmızı Mercek ve Güneş Arması elde edildi.',
      };
    }

    case 'use_red_lens': {
      if (roomId !== 'conservatory') {
        return {
          ok: false,
          error: 'Gizli parşömen yalnızca Laboratuvarda incelenebilir.',
          sound: 'error',
        };
      }
      if (solved.parchmentRevealed) {
        return { ok: false, error: 'Parşömendeki gizli yazı zaten açığa çıkarıldı.', sound: 'error' };
      }
      if (!inv.includes('red_lens')) {
        return {
          ok: false,
          error: 'Parşömeni okumak için Laboratuvar envanterinde Kırmızı Mercek bulunmalı.',
          sound: 'error',
        };
      }
      solved.parchmentRevealed = true;
      return {
        ok: true,
        solvedKey: 'parchmentRevealed',
        reveal: ['potionRecipe', 'valveTargets'],
        sound: 'glass',
        message:
          'Kırmızı Mercek kızıl mürekkebi ortaya çıkardı! İksir tarifi ve buhar vana şeması artık görünür.',
      };
    }

    case 'brew_potion': {
      if (roomId !== 'conservatory') {
        return {
          ok: false,
          error: 'İmbik yalnızca Laboratuvarda kullanılabilir.',
          sound: 'error',
        };
      }
      if (solved.alembic) {
        return { ok: false, error: 'İmbik karışımı zaten başarıyla damıtıldı.', sound: 'error' };
      }
      if (!solved.parchmentRevealed) {
        return {
          ok: false,
          error: 'Önce parşömendeki gizli tarifi Kırmızı Mercek ile ortaya çıkarmalısınız.',
          sound: 'error',
        };
      }
      const bottles = Array.isArray(payload.bottles) ? payload.bottles : [];
      if (bottles.length !== 3 || !arraysEqual(bottles, puzzles.potionRecipe)) {
        return {
          ok: false,
          error: 'İmbikten siyah duman yükseldi! Şişe sırası tarifle uyuşmuyor.',
          sound: 'error',
        };
      }
      solved.alembic = true;
      addItemOnce(roomInventories.conservatory, 'acid_solvent');
      addItemOnce(roomInventories.conservatory, 'crest_moon');
      return {
        ok: true,
        solvedKey: 'alembic',
        itemsGained: ['acid_solvent', 'crest_moon'],
        sound: 'glass',
        message: 'Damıtma tamamlandı! Asit Çözücü ve Ay Arması elde edildi.',
      };
    }

    case 'open_rusted_chest': {
      if (roomId !== 'cellar') {
        return {
          ok: false,
          error: 'Paslı demir sandık yalnızca Mahzende bulunur.',
          sound: 'error',
        };
      }
      if (solved.rustedChest) {
        return { ok: false, error: 'Paslı sandık zaten açıldı.', sound: 'error' };
      }
      if (!inv.includes('acid_solvent')) {
        return {
          ok: false,
          error: 'Zincirleri eritmek için Mahzen envanterinde Asit Çözücü bulunmalı.',
          sound: 'error',
        };
      }
      removeItem(inv, 'acid_solvent');
      solved.rustedChest = true;
      addItemOnce(roomInventories.cellar, 'clock_key');
      return {
        ok: true,
        solvedKey: 'rustedChest',
        itemConsumed: 'acid_solvent',
        itemsGained: ['clock_key'],
        reveal: ['bookOrder'],
        sound: 'acid',
        message:
          'Asit paslı zincirleri eritti! Sandıktan Saat Anahtarı ve gizli kitap sıralaması çıktı.',
      };
    }

    case 'set_valves': {
      if (roomId !== 'cellar') {
        return {
          ok: false,
          error: 'Buhar vanaları yalnızca Mahzende bulunur.',
          sound: 'error',
        };
      }
      if (solved.valves) {
        return { ok: false, error: 'Buhar vanaları zaten dengelendi.', sound: 'error' };
      }
      if(!solved.parchmentRevealed)return {ok:false,error:'Önce gizli parşömeni okuyun.'};
      const rawLevels = Array.isArray(payload.levels) ? payload.levels : [];
      if (rawLevels.length !== 3) {
        return { ok: false, error: 'Üç vana seviyesi de ayarlanmalıdır.', sound: 'error' };
      }
      const levels = rawLevels.map((val) => Number(val));
      const allValid = levels.every((val) => Number.isInteger(val) && val >= 1 && val <= 6);
      if (!allValid || !arraysEqual(levels, puzzles.valveTargets)) {
        return {
          ok: false,
          error: 'Buhar basıncı dengesiz. Duvardaki gaz lambası yanmadı.',
          sound: 'error',
        };
      }
      solved.valves = true;
      return {
        ok: true,
        solvedKey: 'valves',
        reveal: ['clockTime'],
        sound: 'valve',
        message:
          'Buhar vanaları dengelendi! Yanan gaz lambası duvardaki saat kabartmasını aydınlattı.',
      };
    }

    case 'solve_bookshelf': {
      if (roomId !== 'library') {
        return {
          ok: false,
          error: 'Gizli kitaplık yalnızca Kütüphanede bulunur.',
          sound: 'error',
        };
      }
      if (solved.bookshelf) {
        return { ok: false, error: 'Gizli bölme zaten açıldı.', sound: 'error' };
      }
      if(!solved.rustedChest)return {ok:false,error:'Önce paslı sandığı açın.'};
      const books = Array.isArray(payload.books) ? payload.books : [];
      if (books.length !== 4 || !arraysEqual(books, puzzles.bookOrder)) {
        return {
          ok: false,
          error: 'Ciltler doğru sırada çekilmedi. Raf mekanizması kilitli kaldı.',
          sound: 'error',
        };
      }
      solved.bookshelf = true;
      addItemOnce(roomInventories.library, 'crest_star');
      return {
        ok: true,
        solvedKey: 'bookshelf',
        itemsGained: ['crest_star'],
        reveal: ['finalCodePart1'],
        sound: 'unlock',
        message:
          'Gizli raf kayarak açıldı! Yıldız Arması ve çıkış şifresinin ilk iki hanesi bulundu.',
      };
    }

    case 'solve_clock': {
      if (roomId !== 'study') {
        return {
          ok: false,
          error: 'Sarkaçlı saat yalnızca Çalışma Odasında bulunur.',
          sound: 'error',
        };
      }
      if (solved.clock) {
        return { ok: false, error: 'Sarkaçlı saat zaten kuruldu.', sound: 'error' };
      }
      if (!inv.includes('clock_key')) {
        return {
          ok: false,
          error: 'Saati kurmak için Çalışma Odası envanterinde Saat Anahtarı bulunmalı.',
          sound: 'error',
        };
      }
      if(!solved.valves)return {ok:false,error:'Önce vanaları dengeleyin.'};
      const hour = Number(payload.hour);
      const minute = Number(payload.minute);
      if (
        !Number.isInteger(hour) ||
        !Number.isInteger(minute) ||
        hour !== puzzles.clockTime.hour ||
        minute !== puzzles.clockTime.minute
      ) {
        return {
          ok: false,
          error: 'Akrep ve yelkovan doğru zamanı göstermiyor. Saat çalmadı.',
          sound: 'error',
        };
      }
      solved.clock = true;
      addItemOnce(roomInventories.study, 'silver_handle');
      return {
        ok: true,
        solvedKey: 'clock',
        itemsGained: ['silver_handle'],
        reveal: ['finalCodePart2'],
        sound: 'chime',
        message:
          'Sarkaçlı saat derinden çaldı! Gümüş Kapı Kolu ve çıkış şifresinin son iki hanesi açığa çıktı.',
      };
    }

    case 'gate_insert_item': {
      if (roomId !== 'cellar') {
        return {
          ok: false,
          error: 'Büyük Çıkış Kapısı yalnızca Mahzende bulunur.',
          sound: 'error',
        };
      }
      const itemId = String(payload.itemId || '');
      if (!GATE_ITEMS.includes(itemId)) {
        return {
          ok: false,
          error: 'Bu eşya çıkış kapısına yerleştirilemez.',
          sound: 'error',
        };
      }
      if (!inv.includes(itemId)) {
        return {
          ok: false,
          error: `${ITEMS[itemId].name} şu anda Mahzen envanterinde bulunmuyor.`,
          sound: 'error',
        };
      }
      if (itemId === 'silver_handle') {
        if (gateProgress.handleAttached) {
          return { ok: false, error: 'Gümüş Kapı Kolu zaten takılı.', sound: 'error' };
        }
        removeItem(inv, itemId);
        gateProgress.handleAttached = true;
        return {
          ok: true,
          itemConsumed: itemId,
          sound: 'unlock',
          message: 'Gümüş Kapı Kolu kilit düzeneğine sağlamca oturdu!',
        };
      }
      if (gateProgress.crestsInserted.includes(itemId)) {
        return { ok: false, error: `${ITEMS[itemId].name} zaten yerine yerleştirilmiş.`, sound: 'error' };
      }
      removeItem(inv, itemId);
      gateProgress.crestsInserted.push(itemId);
      return {
        ok: true,
        itemConsumed: itemId,
        sound: 'unlock',
        message: `${ITEMS[itemId].name} kapı yuvasına yerleştirildi!`,
      };
    }

    case 'gate_submit_code': {
      if (roomId !== 'cellar') {
        return {
          ok: false,
          error: 'Büyük Çıkış Kapısı yalnızca Mahzende bulunur.',
          sound: 'error',
        };
      }
      if (solved.exitGate) {
        return { ok: false, error: 'Büyük Çıkış Kapısı zaten açıldı.', sound: 'error' };
      }
      const allCrests = CREST_ITEMS.every((crest) => gateProgress.crestsInserted.includes(crest));
      if (!allCrests || !gateProgress.handleAttached) {
        return {
          ok: false,
          error: 'Şifreyi onaylamadan önce üç arma ve Gümüş Kapı Kolu kapıya takılmalıdır.',
          sound: 'error',
        };
      }
      if(!solved.bookshelf || !solved.clock || room.locks.some(l=>!l.done))
        return {ok:false,error:'Önce iki şifre parçasını bulun ve yeni kanatlardaki tüm kilitleri açın.'};
      const code = String(payload.code ?? '').trim();
      if (code !== puzzles.finalCode) {
        return {
          ok: false,
          error: 'Dört haneli çıkış şifresi hatalı. Kilit yerinden oynamadı.',
          sound: 'error',
        };
      }
      const now = Date.now();
      solved.exitGate = true;
      room.status = 'escaped';
      room.completedAt = now;
      room.durationSeconds = Math.max(1, Math.round((now - (room.startedAt || now)) / 1000));
      return {
        ok: true,
        solvedKey: 'exitGate',
        escaped: true,
        sound: 'victory',
        message: 'Mühürler çözüldü! Gölge Malikanesinden başarıyla kaçtınız!',
      };
    }

    default:
      return { ok: false, error: 'Bilinmeyen bulmaca eylemi.', sound: 'error' };
  }
}

function findItemLocation(room, itemId) {
  for (const rId of ROOM_IDS) {
    if (room.roomInventories[rId]?.includes(itemId)) {
      return { location: 'inventory', roomId: rId };
    }
  }
  for (const rId of ROOM_IDS) {
    if (room.ventInbox[rId]?.some((entry) => entry.itemId === itemId)) {
      return { location: 'inbox', roomId: rId };
    }
  }
  const transit = room.inTransit?.find((entry) => entry.itemId === itemId);
  if (transit) {
    return { location: 'transit', roomId: transit.toRoom, fromRoom: transit.fromRoom };
  }
  return null;
}

function makeTransferHint(itemId, loc, targetRoom, tier) {
  const itemName = ITEMS[itemId].name;
  const targetName = ROOM_META[targetRoom].name;
  if (loc.location === 'transit') {
    return {
      stepKey: `transfer_${itemId}`,
      tier,
      title: 'Havalandırma Borusunda Eşya Var',
      message:
        tier === 1
          ? `Havalandırma hattında ilerleyen bir parça var; ulaşmasını bekleyin.`
          : `${itemName} şu anda ${ROOM_META[loc.roomId].name} odasına doğru yolda. Vardığında teslim alın.`,
    };
  }
  if (loc.location === 'inbox') {
    const locName = ROOM_META[loc.roomId].name;
    return {
      stepKey: `claim_${itemId}`,
      tier,
      title: 'Havalandırma Çekmecesini Kontrol Edin',
      message:
        tier === 1
          ? `${locName} odasının havalandırma kapağında bekleyen bir eşya bulunuyor.`
          : tier === 2
            ? `${locName} odasındaki havalandırma çekmecesinden ${itemName} eşyasını teslim alın.`
            : `${locName} → Havalandırma → "${itemName}" için Teslim Al düğmesine basın${loc.roomId !== targetRoom ? `, ardından ${targetName} odasına gönderin.` : '.'}`,
    };
  }
  const sourceName = ROOM_META[loc.roomId].name;
  return {
    stepKey: `transfer_${itemId}`,
    tier,
    title: 'Eşya Aktarımı Gerekli',
    message:
      tier === 1
        ? `Başka bir odada bulunan bir araç, ${targetName} odasındaki kilidi açmak için gerekiyor.`
        : tier === 2
          ? `${sourceName} odasındaki ${itemName} eşyasını havalandırma sistemiyle ${targetName} odasına gönderin.`
          : `${sourceName} → Havalandırma → ${itemName} seçip hedef olarak ${targetName} odasını seçerek gönderin ve teslim alın.`,
  };
}

export function computeProgressiveHint(room, rawTier = 1) {
  const tier = Math.max(1, Math.min(3, Math.floor(Number(rawTier) || 1)));
  const { solved, puzzles, roomInventories, gateProgress } = room;

  if (!solved.safe) {
    return {
      stepKey: 'safe',
      tier,
      title: 'Taş Kabartma ve Pirinç Kasa',
      message:
        tier === 1
          ? 'Kütüphane duvarındaki kadim simgeler, başka bir odadaki çelik mekanizmanın anahtarı olabilir.'
          : tier === 2
            ? 'Kütüphanedeki duvar sembollerini soldan sağa not edin ve Çalışma Odasındaki pirinç kasa kadranına aynı sırayla girin.'
            : 'Kütüphane: Taş Kabartma’daki dört işareti not defterine ekleyin. Kasada soldan sağa eşleyin.',
    };
  }

  if (!solved.parchmentRevealed) {
    const loc = findItemLocation(room, 'red_lens');
    if (loc && !(loc.location === 'inventory' && loc.roomId === 'conservatory')) {
      return makeTransferHint('red_lens', loc, 'conservatory', tier);
    }
    return {
      stepKey: 'parchment_use',
      tier,
      title: 'Görünmez Simya Mürekkebi',
      message:
        tier === 1
          ? 'Laboratuvardaki solmuş parşömen sıradan ışık altında sırrını vermiyor.'
          : tier === 2
            ? 'Laboratuvardaki parşömeni açın ve Kırmızı Merceği kullanarak gizli tarifi ortaya çıkarın.'
            : 'Laboratuvar → Parşömen → "Kırmızı Merceği Kullan" düğmesine tıklayın.',
    };
  }

  if (!solved.alembic) {
    return {
      stepKey: 'alembic',
      tier,
      title: 'Simya İmbiği',
      message:
        tier === 1
          ? 'Parşömende beliren renk sırası, imbikte damıtılacak doğru karışımı gösteriyor.'
          : tier === 2
            ? 'Laboratuvardaki imbik panelinde şişeleri parşömendeki sırayla seçip damıtın.'
            : 'Parşömendeki renklerin ilkinden başlayın; imbikte her renkten bir şişe seçin.',
    };
  }

  if (!solved.rustedChest) {
    const loc = findItemLocation(room, 'acid_solvent');
    if (loc && !(loc.location === 'inventory' && loc.roomId === 'cellar')) {
      return makeTransferHint('acid_solvent', loc, 'cellar', tier);
    }
    return {
      stepKey: 'rusted_chest_open',
      tier,
      title: 'Paslı Zincirli Sandık',
      message:
        tier === 1
          ? 'Mahzendeki sandık sıradan güçle açılmayacak kadar paslanmış.'
          : tier === 2
            ? 'Mahzende paslı sandığı açıp Asit Çözücü kullanarak zincirleri eritin.'
            : 'Mahzen → Paslı Sandık → "Asit Çözücü Kullan" düğmesine tıklayın.',
    };
  }

  if (!solved.valves) {
    return {
      stepKey: 'valves',
      tier,
      title: 'Buhar Vanaları',
      message:
        tier === 1
          ? 'Laboratuvardaki parşömende borulara ve seviyelere dair çizimler yer alıyor.'
          : tier === 2
            ? 'Laboratuvarda görünen üç vana değerini Mahzendeki buhar vanalarına aynı sırayla uygulayın.'
            : 'Parşömendeki ilk değer soldaki vanaya, ikinci ortadakine, sonuncu sağdakine ait.',
    };
  }

  if (!solved.bookshelf) {
    return {
      stepKey: 'bookshelf',
      tier,
      title: 'Gizli Kitaplık Bölmesi',
      message:
        tier === 1
          ? 'Mahzendeki sandıktan çıkan not, Kütüphanedeki ciltlerle ilgili olmalı.'
          : tier === 2
            ? 'Mahzende açığa çıkan kitap sıralamasını Kütüphanedeki kitaplıkta aynı sırayla çekin.'
            : 'Sandığın içindeki notu paylaşın; kitaplıkta renkleri notun ilk satırından itibaren seçin.',
    };
  }

  if (!solved.clock) {
    const loc = findItemLocation(room, 'clock_key');
    if (loc && !(loc.location === 'inventory' && loc.roomId === 'study')) {
      return makeTransferHint('clock_key', loc, 'study', tier);
    }
    return {
      stepKey: 'clock',
      tier,
      title: 'Sarkaçlı Saat',
      message:
        tier === 1
          ? 'Mahzende gaz lambasının aydınlattığı kabartma, zamanı gösteriyor olabilir.'
          : tier === 2
            ? 'Saat Anahtarını Çalışma Odasında kullanarak saati Mahzende görünen zamana ayarlayın.'
            : 'Mahzen vana panelindeki saati okuyun. Kısa kol saati, uzun kol beş dakikalık adımları gösterir.',
    };
  }

  for (const itemId of GATE_ITEMS) {
    const isInserted =
      itemId === 'silver_handle'
        ? gateProgress.handleAttached
        : gateProgress.crestsInserted.includes(itemId);
    if (!isInserted) {
      if (roomInventories.cellar.includes(itemId)) {
        return {
          stepKey: `gate_insert_${itemId}`,
          tier,
          title: 'Çıkış Kapısı Parçası Hazır',
          message:
            tier === 1
              ? 'Mahzendeki büyük kapıda hâlâ eksik bir yuva veya kol bulunuyor.'
              : tier === 2
                ? `${ITEMS[itemId].name} Mahzen envanterinde bekliyor; çıkış kapısına yerleştirin.`
                : `Mahzen → Büyük Çıkış Kapısı → "${ITEMS[itemId].name}" parçasını yuvasına takın.`,
        };
      }
      const loc = findItemLocation(room, itemId);
      if (loc) {
        return makeTransferHint(itemId, loc, 'cellar', tier);
      }
    }
  }

  const pending=room.locks.find(l=>!l.done);
  if(pending)return {
    stepKey:pending.id,tier,title:pending.title,
    message:tier===1?'Yeni kanatlarda hâlâ kapalı kilitler var.':
      ROOM_META[pending.source].name+' kayıtlarını '+ROOM_META[pending.target].name+' odasına iletin.'+(tier===3?' Aynı adlı kaydı not defterine iğneleyin. Kilidin kuralını bu dört değere uygulayın. Baştaki sıfırları koruyun.':'')
  };
  return {
    stepKey: 'exit_gate',
    tier,
    title: 'Dört Haneli Çıkış Şifresi',
    message:
      tier === 1
        ? 'İki farklı odada ortaya çıkan ikişer haneli sayıları birleştirin.'
        : tier === 2
          ? 'Kütüphanedeki ilk iki hane ile Çalışma Odasındaki son iki haneyi sırayla birleştirip çıkış kapısına girin.'
          : 'Kitaplık ve saat panellerindeki iki parçayı, önce kitaplık gelecek biçimde yan yana yazın.',
  };
}
