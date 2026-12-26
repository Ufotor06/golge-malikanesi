import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { RoomManager } from './game/roomManager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || (process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1');
const DIST_DIR = path.join(__dirname, 'dist');
const IMAGES_DIR = path.join(__dirname, 'public', 'images');
const HEARTBEAT_INTERVAL_MS = 25_000;

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/images', express.static(IMAGES_DIR, { maxAge: '1h' }));
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
}

app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, error: 'Uç nokta bulunamadı.' });
});

app.get('*', (req, res) => {
  if (req.path.startsWith('/images/')) {
    res.status(404).end();
    return;
  }
  const indexHtml = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexHtml)) {
    res.sendFile(indexHtml);
    return;
  }
  res.status(503).type('text/plain').send('Ön yüz henüz derlenmedi. "npm run build" çalıştırın.');
});

const server = http.createServer(app);
const wss = new WebSocketServer({
  server,
  path: '/ws',
  maxPayload: 64 * 1024,
});

const clients = new Map();

function sendJson(ws, message) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message));
  }
}

function broadcastRoomState(room) {
  if (!room) {
    return;
  }
  for (const [ws, meta] of clients.entries()) {
    if (meta.roomCode === room.code && ws.readyState === WebSocket.OPEN) {
      const state = roomManager.getClientState(room, meta.playerId);
      sendJson(ws, { type: 'state:update', state });
    }
  }
}

function broadcastRoomEvent(roomCode, event) {
  for (const [ws, meta] of clients.entries()) {
    if (meta.roomCode === roomCode && ws.readyState === WebSocket.OPEN) {
      sendJson(ws, event);
    }
  }
}

function hasOtherSocketForPlayer(roomCode, playerId, excludeWs) {
  for (const [ws, meta] of clients.entries()) {
    if (
      ws !== excludeWs &&
      meta.roomCode === roomCode &&
      meta.playerId === playerId &&
      ws.readyState === WebSocket.OPEN
    ) {
      return true;
    }
  }
  return false;
}

function detachSocketFromRoom(ws) {
  const meta = clients.get(ws);
  if (!meta || !meta.roomCode || !meta.playerId) {
    return;
  }
  const { roomCode, playerId } = meta;
  meta.roomCode = null;
  meta.playerId = null;

  if (!hasOtherSocketForPlayer(roomCode, playerId, ws)) {
    const room = roomManager.disconnectPlayer(roomCode, playerId);
    if (room) {
      broadcastRoomState(room);
    }
  }
}

const roomManager = new RoomManager({
  onRoomUpdate(room, event) {
    if (event?.toast) {
      broadcastRoomEvent(room.code, {
        type: 'toast',
        kind: event.toast.kind || 'info',
        message: event.toast.message,
      });
    }
    if (event?.sound) {
      broadcastRoomEvent(room.code, {
        type: 'sound',
        sound: event.sound,
      });
    }
    broadcastRoomState(room);
  },
});

function requireSession(ws) {
  const meta = clients.get(ws);
  if (!meta || !meta.roomCode || !meta.playerId) {
    sendJson(ws, { type: 'error', message: 'Önce bir odaya katılmalısınız.' });
    return null;
  }
  return meta;
}

function handleMessage(ws, raw) {
  let msg;
  try {
    msg = JSON.parse(raw.toString());
  } catch {
    sendJson(ws, { type: 'error', message: 'Geçersiz veri biçimi.' });
    return;
  }

  if (!msg || typeof msg.type !== 'string') {
    sendJson(ws, { type: 'error', message: 'Mesaj türü belirtilmedi.' });
    return;
  }

  const { type } = msg;
  const data = msg.payload && typeof msg.payload === 'object' ? msg.payload : msg;

  switch (type) {
    case 'room:create': {
      if(clients.get(ws)?.roomCode)return;
      const result = roomManager.createRoom({
        nickname: data.nickname,
        mode: data.mode,
        difficulty: data.difficulty,

      });
      if (!result.ok) {
        sendJson(ws, { type: 'error', message: result.error });
        return;
      }
      detachSocketFromRoom(ws);
      const meta = clients.get(ws);
      meta.roomCode = result.room.code;
      meta.playerId = result.player.id;

      const state = roomManager.getClientState(result.room, result.player.id);
      sendJson(ws, {
        type: 'joined',
        roomCode: result.room.code,
        playerId: result.player.id,
        resumeToken: result.player.resumeToken,
        nickname: result.player.nickname,
        reconnected: false,
        state,
      });
      sendJson(ws, {
        type: 'toast',
        kind: 'success',
        message: `Oda oluşturuldu: ${result.room.code}`,
      });
      return;
    }

    case 'room:join': {
      if(clients.get(ws)?.roomCode)return;
      const code = data.roomCode ?? data.code;
      const result = roomManager.joinRoom(code, {
        nickname: data.nickname,
        playerId: data.playerId,
        resumeToken:data.resumeToken,
      });
      if (!result.ok) {
        sendJson(ws, { type: 'error', message: result.error });
        return;
      }
      if(result.reconnected){
        for(const [prior,peer] of clients){
          if(prior!==ws && peer.roomCode===result.room.code && peer.playerId===result.player.id){
            peer.roomCode=null;peer.playerId=null;prior.close(4001,'Oturum taşındı');
          }
        }
      }
      detachSocketFromRoom(ws);
      const meta = clients.get(ws);
      meta.roomCode = result.room.code;
      meta.playerId = result.player.id;

      const state = roomManager.getClientState(result.room, result.player.id);
      sendJson(ws, {
        type: 'joined',
        roomCode: result.room.code,
        playerId: result.player.id,
        resumeToken: result.player.resumeToken,
        nickname: result.player.nickname,
        reconnected: Boolean(result.reconnected),
        state,
      });
      broadcastRoomState(result.room);
      return;
    }

    case 'room:leave': {
      const meta = clients.get(ws);
      if (meta && meta.roomCode && meta.playerId) {
        const { roomCode, playerId } = meta;
        meta.roomCode = null;
        meta.playerId = null;

        if (!hasOtherSocketForPlayer(roomCode, playerId, ws)) {
          const result = roomManager.leaveRoom(roomCode, playerId);
          if (result.ok && result.room) {
            broadcastRoomState(result.room);
            broadcastRoomEvent(result.room.code, {
              type: 'toast',
              kind: 'info',
              message: `${result.nickname} odadan ayrıldı.`,
            });
          }
        }
      }
      sendJson(ws, { type: 'left' });
      return;
    }

    case 'room:config': {
      const meta = requireSession(ws);
      if (!meta) return;
      const result = roomManager.configureRoom(meta.roomCode, meta.playerId, {
        mode: data.mode,
        difficulty: data.difficulty,
      });
      if (!result.ok) {
        sendJson(ws, { type: 'error', message: result.error });
        return;
      }
      broadcastRoomState(result.room);
      return;
    }

    case 'room:start': {
      const meta = requireSession(ws);
      if (!meta) return;
      const result = roomManager.startGame(meta.roomCode, meta.playerId);
      if (!result.ok) {
        sendJson(ws, { type: 'error', message: result.error });
        return;
      }
      broadcastRoomState(result.room);
      broadcastRoomEvent(result.room.code, {
        type: 'sound',
        sound: 'unlock',
      });
      broadcastRoomEvent(result.room.code, {
        type: 'toast',
        kind: 'info',
        message: 'Kaçış başladı! İpuçlarını not defterinde paylaşın.',
      });
      return;
    }

    case 'room:restart': {
      const meta = requireSession(ws);
      if (!meta) return;
      const result = roomManager.restartGame(meta.roomCode, meta.playerId);
      if (!result.ok) {
        sendJson(ws, { type: 'error', message: result.error });
        return;
      }
      broadcastRoomState(result.room);
      broadcastRoomEvent(result.room.code, {
        type: 'toast',
        kind: 'info',
        message: 'Oyun yeni bulmacalarla yeniden başlatıldı.',
      });
      return;
    }

    case 'room:toggle_emergency_switch': {
      const meta = requireSession(ws);
      if (!meta) return;
      const result = roomManager.toggleEmergencySwitch(
        meta.roomCode,
        meta.playerId,
        data.enabled
      );
      if (!result.ok) {
        sendJson(ws, { type: 'error', message: result.error });
        return;
      }
      broadcastRoomState(result.room);
      broadcastRoomEvent(result.room.code, {
        type: 'toast',
        kind: 'info',
        message: result.emergencySwitch
          ? 'Acil Oda Devri etkinleştirildi.'
          : 'Acil Oda Devri kapatıldı.',
      });
      return;
    }

    case 'puzzle:action': {
      const meta = requireSession(ws);
      if (!meta) return;
      const actionPayload =
        msg.payload && msg.payload.payload && typeof msg.payload.payload === 'object'
          ? msg.payload.payload
          : msg.actionPayload && typeof msg.actionPayload === 'object'
            ? msg.actionPayload
            : msg.payload && typeof msg.payload === 'object'
              ? msg.payload
              : data;
      const roomId = msg.roomId ?? data.roomId;
      const action = msg.action ?? data.action;

      const result = roomManager.handlePuzzleAction(meta.roomCode, meta.playerId, {
        roomId,
        action,
        payload: actionPayload,
      });

      if (!result.ok) {
        sendJson(ws, {
          type: 'error',
          message: result.error,
          action,
          roomId,
        });
        sendJson(ws, { type: 'sound', sound: result.sound || 'error' });
        if (result.timedOut && result.room) {
          broadcastRoomState(result.room);
        }
        return;
      }

      broadcastRoomState(result.room);
      broadcastRoomEvent(result.room.code, {
        type: 'sound',
        sound: result.sound || 'unlock',
      });
      broadcastRoomEvent(result.room.code, {
        type: 'toast',
        kind: 'success',
        message: result.message,
      });
      return;
    }

    case 'vent:send': {
      const meta = requireSession(ws);
      if (!meta) return;
      const result = roomManager.sendVentItem(meta.roomCode, meta.playerId, {
        itemId: data.itemId,
        fromRoom: data.fromRoom,
        toRoom: data.toRoom,
      });
      if (!result.ok) {
        sendJson(ws, { type: 'error', message: result.error });
        sendJson(ws, { type: 'sound', sound: result.sound || 'error' });
        if (result.room) {
          broadcastRoomState(result.room);
        }
        return;
      }
      broadcastRoomState(result.room);
      broadcastRoomEvent(result.room.code, { type: 'sound', sound: 'vent_send' });
      sendJson(ws, { type: 'toast', kind: 'info', message: result.message });
      return;
    }

    case 'vent:claim': {
      const meta = requireSession(ws);
      if (!meta) return;
      const result = roomManager.claimVentItem(meta.roomCode, meta.playerId, {
        transferId: data.transferId ?? data.id,
        itemId: data.itemId,
        roomId: data.roomId,
      });
      if (!result.ok) {
        sendJson(ws, { type: 'error', message: result.error });
        sendJson(ws, { type: 'sound', sound: result.sound || 'error' });
        if (result.room) {
          broadcastRoomState(result.room);
        }
        return;
      }
      broadcastRoomState(result.room);
      sendJson(ws, { type: 'sound', sound: 'dial' });
      sendJson(ws, { type: 'toast', kind: 'success', message: result.message });
      return;
    }

    case 'notebook:pin': {
      const meta = requireSession(ws);
      if (!meta) return;
      const result = roomManager.pinNotebookEntry(meta.roomCode, meta.playerId, {
        type: data.noteType ?? data.entryType ?? data.type,
        title: data.title,
        text: data.text,
        symbols: data.symbols,
        values: data.values,
      });
      if (!result.ok) {
        sendJson(ws, { type: 'error', message: result.error });
        return;
      }
      broadcastRoomState(result.room);
      broadcastRoomEvent(result.room.code, {
        type: 'toast',
        kind: 'info',
        message: `${result.entry.authorName} not defterine kayıt ekledi: ${result.entry.title}`,
      });
      return;
    }

    case 'case:inspect': {
      const meta = requireSession(ws);
      if (!meta) return;
      const result=roomManager.investigate(meta.roomCode,meta.playerId,data);
      if(!result.ok) return sendJson(ws,{type:'error',message:result.error});
      broadcastRoomState(result.room);
      broadcastRoomEvent(meta.roomCode,{type:'sound',sound:'unlock'});
      return;
    }
    case 'chat:send': {
      const meta = requireSession(ws);
      if (!meta) return;
      const result = roomManager.sendChatMessage(meta.roomCode, meta.playerId, {
        text: data.text,
        symbols: data.symbols,
      });
      if (!result.ok) {
        sendJson(ws, { type: 'error', message: result.error });
        return;
      }
      broadcastRoomState(result.room);
      return;
    }

    case 'hint:request': {
      const meta = requireSession(ws);
      if (!meta) return;
      const result = roomManager.requestHint(meta.roomCode, meta.playerId, data.tier);
      if (!result.ok) {
        sendJson(ws, { type: 'error', message: result.error });
        return;
      }
      broadcastRoomState(result.room);
      broadcastRoomEvent(result.room.code, {
        type: 'hint',
        hint: result.hint,
      });
      return;
    }

    default:
      sendJson(ws, { type: 'error', message: `Bilinmeyen mesaj türü: ${type}` });
  }
}

wss.on('connection', (ws) => {
  clients.set(ws, { roomCode: null, playerId: null, isAlive: true });

  ws.on('pong', () => {
    const meta = clients.get(ws);
    if (meta) {
      meta.isAlive = true;
    }
  });

  ws.on('message', (raw) => {
    handleMessage(ws, raw);
  });

  ws.on('close', () => {
    detachSocketFromRoom(ws);
    clients.delete(ws);
  });

  ws.on('error', () => {
    detachSocketFromRoom(ws);
    clients.delete(ws);
  });
});

const heartbeat = setInterval(() => {
  for (const [ws, meta] of clients.entries()) {
    if (!meta.isAlive) {
      ws.terminate();
      detachSocketFromRoom(ws);
      clients.delete(ws);
      continue;
    }
    meta.isAlive = false;
    ws.ping();
  }
}, HEARTBEAT_INTERVAL_MS);
heartbeat.unref?.();

function shutdown() {
  clearInterval(heartbeat);
  roomManager.destroy();
  wss.close(() => {
    server.close(() => {
      process.exit(0);
    });
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

server.listen(PORT, HOST, () => {
  console.log(`Gölge Malikanesi sunucusu hazır: http://localhost:${PORT}`);
});
