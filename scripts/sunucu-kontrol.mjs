// Yayındaki sunucuyu dener: 4 oyuncu girer, 5. oyuncu reddedilir, oyun başlar.
// Kullanım: npm run kontrol -- https://oyun-adresi
// Node.js 22+ yeterli, paket kurmak gerekmez.
const base = new URL(process.argv[2] ?? 'http://localhost:8080');
const wsUrl = new URL('/ws', base);
wsUrl.protocol = base.protocol === 'https:' ? 'wss:' : 'ws:';

const players = [];
let failed = false;

function check(label, ok, detail = '') {
  console.log(`${ok ? '[TAMAM]' : '[HATA] '} ${label}${detail ? ` (${detail})` : ''}`);
  if (!ok) failed = true;
}

async function until(test, label, ms = 15_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (test()) return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`${label}: ${ms / 1000} saniyede cevap gelmedi`);
}

async function connect() {
  const socket = new WebSocket(wsUrl);
  const player = { socket, state: null, code: null, errors: [] };
  player.send = (type, data = {}) => socket.send(JSON.stringify({ type, ...data }));
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.type === 'joined') player.code = message.roomCode;
    if (message.type === 'error') player.errors.push(message.message);
    if (message.state) player.state = message.state;
  });
  players.push(player);
  await until(() => socket.readyState === WebSocket.OPEN, 'WebSocket bağlantısı');
  return player;
}

try {
  // Uyuyan sunucunun açılması zaman alabilir.
  const health = await fetch(new URL('/api/health', base), { signal: AbortSignal.timeout(90_000) });
  check('Sunucu açık', health.ok, `HTTP ${health.status}`);

  const page = await (await fetch(base, { signal: AbortSignal.timeout(20_000) })).text();
  check('Oyun sayfası derlenmiş', page.includes('/assets/'));

  const host = await connect();
  host.send('room:create', { nickname: 'Kontrol 1', mode: 'coop', difficulty: 'endless' });
  await until(() => host.code, 'Oda kurma');

  for (let i = 2; i <= 4; i += 1) {
    const guest = await connect();
    guest.send('room:join', { nickname: `Kontrol ${i}`, roomCode: host.code });
    await until(() => guest.code || guest.errors.length, `${i}. oyuncunun girişi`);
  }
  check('4 oyuncu aynı odada', players.every((p) => p.code === host.code));

  const fifth = await connect();
  fifth.send('room:join', { nickname: 'Kontrol 5', roomCode: host.code });
  await until(() => fifth.code || fifth.errors.length, '5. oyuncunun reddi');
  check('5. oyuncu reddedildi', !fifth.code);

  host.send('room:start');
  const four = players.slice(0, 4);
  await until(() => four.every((p) => p.state?.status === 'playing'), 'Oyunun başlaması');
  const locks = host.state.locks?.length ?? 0;
  check('8 odalı yeni sürüm yayında', locks === 16, `${locks} kanat kilidi`);
} catch (error) {
  check('Kontrol tamamlanamadı', false, error.message);
} finally {
  // Deneme odası sunucuda kalmasın.
  for (const player of players) {
    if (player.code && player.socket.readyState === WebSocket.OPEN) player.send('room:leave');
  }
  await new Promise((resolve) => setTimeout(resolve, 500));
  for (const player of players) player.socket.close();
}

console.log(failed ? '\nSorun var, yukarıdaki HATA satırlarına bak.' : '\nHer şey hazır, linki paylaşabilirsin.');
process.exitCode = failed ? 1 : 0;
