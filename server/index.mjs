import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT || 3009);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SAVES_DIR = path.resolve(__dirname, '../data/saves');
fs.mkdirSync(SAVES_DIR, { recursive: true });

function slotFilePath(slotId) {
  return path.join(SAVES_DIR, `slot-${slotId}.json`);
}

function parseSlotId(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 4 ? n : null;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 5 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : null);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

const MARKET_ITEMS = [
  'carrot',
  'lettuce',
  'tomato',
  'potato',
  'corn',
  'strawberry',
  'pepper',
  'blueberry',
  'broccoli',
  'pumpkin',
  'eggplant',
  'watermelon',
  'egg',
  'wool',
  'milk',
  'truffle',
  'apple',
  'orange',
  'cherry',
  'cheese',
  'strawberry_pie',
];

const GOLD_RUSH_POOL = [
  {
    title: 'Royal Pie Contest',
    requirements: [
      { itemType: 'crop', id: 'carrot', qty: 4 },
      { itemType: 'crop', id: 'tomato', qty: 3 },
    ],
    rewardCoins: 420,
    rewardXp: 45,
  },
  {
    title: 'County Corn Feast',
    requirements: [
      { itemType: 'crop', id: 'corn', qty: 3 },
      { itemType: 'crop', id: 'carrot', qty: 4 },
    ],
    rewardCoins: 620,
    rewardXp: 60,
  },
  {
    title: 'Garden Salad Rush',
    requirements: [
      { itemType: 'crop', id: 'lettuce', qty: 4 },
      { itemType: 'crop', id: 'tomato', qty: 3 },
    ],
    rewardCoins: 480,
    rewardXp: 50,
  },
  {
    title: 'Harvest Stew Pot',
    requirements: [
      { itemType: 'crop', id: 'potato', qty: 3 },
      { itemType: 'crop', id: 'carrot', qty: 4 },
    ],
    rewardCoins: 540,
    rewardXp: 55,
  },
  {
    title: 'Berry Jam Express',
    requirements: [
      { itemType: 'crop', id: 'strawberry', qty: 3 },
      { itemType: 'crop', id: 'tomato', qty: 2 },
    ],
    rewardCoins: 780,
    rewardXp: 70,
  },
  {
    title: 'Harvest Market Crate',
    requirements: [
      { itemType: 'crop', id: 'carrot', qty: 6 },
      { itemType: 'crop', id: 'corn', qty: 2 },
    ],
    rewardCoins: 540,
    rewardXp: 55,
  },
  {
    title: 'Blueberry Baker Rush',
    requirements: [
      { itemType: 'crop', id: 'blueberry', qty: 2 },
      { itemType: 'crop', id: 'strawberry', qty: 2 },
    ],
    rewardCoins: 980,
    rewardXp: 85,
  },
  {
    title: 'Grand Pumpkin Prize',
    requirements: [
      { itemType: 'crop', id: 'pumpkin', qty: 2 },
      { itemType: 'crop', id: 'corn', qty: 2 },
    ],
    rewardCoins: 1200,
    rewardXp: 100,
  },
];

const BULLETIN_TITLES = [
  'Shared Valley Harvest Rush',
  'PvP Farmers Market Boom',
  'County Fair Price Surge',
  'Rival Trade Bulletin',
];

const rooms = new Map();
let nextClientId = 1;
let nextGoldRushId = 1;

function makeCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += letters[Math.floor(Math.random() * letters.length)];
  }
  return rooms.has(code) ? makeCode() : code;
}

function makeBulletin(forcedSurplus = null) {
  const shuffled = [...MARKET_ITEMS].sort(() => Math.random() - 0.5);
  const surplusId = forcedSurplus || shuffled[2];
  const boomingIds = shuffled.filter((id) => id !== surplusId).slice(0, 2);
  return {
    title: BULLETIN_TITLES[Math.floor(Math.random() * BULLETIN_TITLES.length)],
    boomingIds,
    surplusId,
    expiresAt: Date.now() + 180_000,
  };
}

function makeGoldRushOrder(elapsedMin = 0) {
  const maxIdx = Math.min(GOLD_RUSH_POOL.length, elapsedMin < 5 ? 4 : GOLD_RUSH_POOL.length);
  const pick = GOLD_RUSH_POOL[Math.floor(Math.random() * maxIdx)];
  return {
    id: ++nextGoldRushId,
    title: pick.title,
    requirements: pick.requirements,
    rewardCoins: pick.rewardCoins,
    rewardXp: pick.rewardXp,
    expiresAt: Date.now() + 150_000,
  };
}

function send(ws, msg) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcast(room, msg) {
  const payload = JSON.stringify(msg);
  for (const p of room.players.values()) {
    if (p.ws && p.ws.readyState === 1) {
      p.ws.send(payload);
    }
  }
}

function serializeRoom(room) {
  const players = Array.from(room.players.values())
    .map((p) => ({
      id: p.id,
      name: p.name,
      farmName: p.farmName,
      isHost: p.id === room.hostId,
      isAi: Boolean(p.isAi),
      coins: p.coins,
      totalEarned: p.totalEarned,
      totalHarvested: p.totalHarvested,
      goldRushWins: p.goldRushWins,
      level: p.level,
    }))
    .sort((a, b) => b.totalEarned - a.totalEarned || b.coins - a.coins);

  return {
    code: room.code,
    status: room.status,
    durationMinutes: room.durationMinutes,
    pranksEnabled: room.pranksEnabled,
    includeAiRival: room.includeAiRival,
    hostId: room.hostId,
    startedAt: room.startedAt,
    endsAt: room.endsAt,
    marketBulletin: room.marketBulletin,
    goldRushOrder: room.goldRushOrder,
    players,
  };
}

function broadcastOpenRooms(wss) {
  const open = [];
  for (const r of rooms.values()) {
    if (r.status === 'waiting') {
      open.push({
        code: r.code,
        hostName: r.players.get(r.hostId)?.name || 'Host',
        playerCount: r.players.size,
        durationMinutes: r.durationMinutes,
        pranksEnabled: r.pranksEnabled,
      });
    }
  }
  const payload = JSON.stringify({ type: 'rooms_list', rooms: open });
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(payload);
    }
  }
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/health') {
    sendJson(res, 200, { ok: true, rooms: rooms.size, syncEnabled: true });
    return;
  }

  // Cross-Device HomeLab Save Sync REST API
  if (urlPath === '/api/saves' && req.method === 'GET') {
    const slots = [];
    for (let i = 1; i <= 4; i++) {
      const fp = slotFilePath(i);
      if (!fs.existsSync(fp)) {
        slots.push(null);
        continue;
      }
      try {
        const parsed = JSON.parse(fs.readFileSync(fp, 'utf8'));
        if (!parsed || !parsed.farmer) {
          slots.push(null);
          continue;
        }
        slots.push({
          slotId: i,
          farmName: parsed.farmer.farmName,
          farmerName: parsed.farmer.name,
          worldSize: [24, 36, 48, 64, 96, 128].includes(parsed.worldSize) ? parsed.worldSize : 24,
          coins: parsed.coins || 0,
          xp: parsed.xp || 0,
          savedAt: parsed.savedAt || 0,
        });
      } catch {
        slots.push(null);
      }
    }
    sendJson(res, 200, { slots });
    return;
  }

  const slotMatch = urlPath.match(/^\/api\/saves\/([1-4])$/);
  if (slotMatch) {
    const slotId = parseSlotId(slotMatch[1]);
    if (!slotId) {
      sendJson(res, 400, { error: 'Invalid slot ID' });
      return;
    }
    const fp = slotFilePath(slotId);

    if (req.method === 'GET') {
      if (!fs.existsSync(fp)) {
        sendJson(res, 404, { error: 'Empty slot' });
        return;
      }
      try {
        const data = JSON.parse(fs.readFileSync(fp, 'utf8'));
        sendJson(res, 200, data);
      } catch {
        sendJson(res, 500, { error: 'Corrupt save file' });
      }
      return;
    }

    if (req.method === 'PUT') {
      try {
        const payload = await readJsonBody(req);
        if (!payload || !payload.farmer) {
          sendJson(res, 400, { error: 'Invalid save payload' });
          return;
        }
        const savedAt = Number(payload.savedAt) || Date.now();
        const toWrite = { ...payload, savedAt };
        const tmpPath = `${fp}.tmp`;
        fs.writeFileSync(tmpPath, JSON.stringify(toWrite), 'utf8');
        fs.renameSync(tmpPath, fp);
        sendJson(res, 200, { ok: true, slotId, savedAt });
      } catch (err) {
        sendJson(res, 500, { error: err instanceof Error ? err.message : 'Save failed' });
      }
      return;
    }

    if (req.method === 'DELETE') {
      try {
        if (fs.existsSync(fp)) fs.unlinkSync(fp);
        sendJson(res, 200, { ok: true, slotId });
      } catch {
        sendJson(res, 500, { error: 'Delete failed' });
      }
      return;
    }
  }

  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Sunny Acres Harvest Rush PvP & Save Sync Server');
});

const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
  const clientId = `p_${nextClientId++}`;
  let currentRoom = null;

  send(ws, { type: 'welcome', clientId });
  broadcastOpenRooms(wss);

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }

    if (msg.type === 'list_rooms') {
      broadcastOpenRooms(wss);
      return;
    }

    if (msg.type === 'create_room') {
      const code = makeCode();
      const durationMinutes = [10, 20, 30].includes(Number(msg.durationMinutes))
        ? Number(msg.durationMinutes)
        : 30;
      const room = {
        code,
        hostId: clientId,
        status: 'waiting',
        durationMinutes,
        pranksEnabled: msg.pranksEnabled !== false,
        includeAiRival: Boolean(msg.includeAiRival),
        startedAt: null,
        endsAt: null,
        marketBulletin: makeBulletin(),
        marketSalesVolume: {},
        goldRushOrder: null,
        players: new Map(),
      };
      room.players.set(clientId, {
        id: clientId,
        ws,
        name: String(msg.farmerName || 'Sunny').slice(0, 18),
        farmName: String(msg.farmName || 'Sunny Acres').slice(0, 24),
        isAi: false,
        coins: 100,
        totalEarned: 0,
        totalHarvested: 0,
        goldRushWins: 0,
        level: 1,
      });
      if (room.includeAiRival) {
        room.players.set('ai_barnaby', {
          id: 'ai_barnaby',
          ws: null,
          name: 'Rival Barnaby 🤖',
          farmName: 'Ironwood Acres',
          isAi: true,
          coins: 100,
          totalEarned: 0,
          totalHarvested: 0,
          goldRushWins: 0,
          level: 1,
          slowedUntil: 0,
        });
      }
      rooms.set(code, room);
      currentRoom = room;
      send(ws, { type: 'room_joined', room: serializeRoom(room) });
      broadcastOpenRooms(wss);
      return;
    }

    if (msg.type === 'join_room') {
      const code = String(msg.code || '').trim().toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        send(ws, { type: 'error', message: `Room "${code}" not found.` });
        return;
      }
      if (room.status !== 'waiting') {
        send(ws, { type: 'error', message: `Room "${code}" has already started.` });
        return;
      }
      room.players.set(clientId, {
        id: clientId,
        ws,
        name: String(msg.farmerName || 'Farmer').slice(0, 18),
        farmName: String(msg.farmName || 'Meadow Farm').slice(0, 24),
        isAi: false,
        coins: 100,
        totalEarned: 0,
        totalHarvested: 0,
        goldRushWins: 0,
        level: 1,
      });
      currentRoom = room;
      send(ws, { type: 'room_joined', room: serializeRoom(room) });
      broadcast(room, { type: 'room_update', room: serializeRoom(room) });
      broadcastOpenRooms(wss);
      return;
    }

    if (!currentRoom) return;

    if (msg.type === 'start_match') {
      if (currentRoom.hostId !== clientId || currentRoom.status !== 'waiting') return;
      currentRoom.status = 'playing';
      currentRoom.startedAt = Date.now();
      currentRoom.endsAt = currentRoom.startedAt + currentRoom.durationMinutes * 60_000;
      currentRoom.marketBulletin = makeBulletin();
      currentRoom.goldRushOrder = makeGoldRushOrder(0);
      broadcast(currentRoom, { type: 'match_started', room: serializeRoom(currentRoom) });
      broadcastOpenRooms(wss);
      return;
    }

    if (msg.type === 'update_profile') {
      const p = currentRoom.players.get(clientId);
      if (!p) return;
      if (msg.farmerName) p.name = String(msg.farmerName).slice(0, 18);
      if (msg.farmName) p.farmName = String(msg.farmName).slice(0, 24);
      broadcast(currentRoom, { type: 'room_update', room: serializeRoom(currentRoom) });
      return;
    }

    if (msg.type === 'update_stats' && currentRoom.status === 'playing') {
      const p = currentRoom.players.get(clientId);
      if (!p) return;
      p.coins = Number(msg.coins) || 0;
      p.totalEarned = Number(msg.totalEarned) || 0;
      p.totalHarvested = Number(msg.totalHarvested) || 0;
      p.level = Number(msg.level) || 1;
      broadcast(currentRoom, { type: 'room_update', room: serializeRoom(currentRoom) });
      return;
    }

    if (msg.type === 'market_sale' && currentRoom.status === 'playing') {
      const itemId = String(msg.itemId || '');
      const qty = Math.max(1, Number(msg.qty) || 1);
      if (!itemId) return;
      const nextVol = (currentRoom.marketSalesVolume[itemId] || 0) + qty;
      currentRoom.marketSalesVolume[itemId] = nextVol;
      // If players flood the shared market with >= 8 units of one item, it dips to -20% Surplus!
      if (nextVol >= 8 && currentRoom.marketBulletin.surplusId !== itemId) {
        currentRoom.marketSalesVolume[itemId] = 0;
        currentRoom.marketBulletin = makeBulletin(itemId);
        const seller = currentRoom.players.get(clientId)?.name || 'A rival';
        broadcast(currentRoom, {
          type: 'event_toast',
          text: `📉 ${seller} flooded the market! Prices just shifted!`,
        });
        broadcast(currentRoom, { type: 'room_update', room: serializeRoom(currentRoom) });
      }
      return;
    }

    if (msg.type === 'claim_gold_rush' && currentRoom.status === 'playing') {
      const order = currentRoom.goldRushOrder;
      if (!order || order.id !== msg.orderId) {
        send(ws, { type: 'event_toast', text: 'Too late — another farmer claimed that Gold Rush!' });
        return;
      }
      const p = currentRoom.players.get(clientId);
      if (!p) return;
      p.goldRushWins += 1;
      const isFrenzy = currentRoom.endsAt && currentRoom.endsAt - Date.now() <= 120_000;
      const finalCoins = isFrenzy ? order.rewardCoins * 2 : order.rewardCoins;
      const elapsedMin = (Date.now() - currentRoom.startedAt) / 60_000;
      currentRoom.goldRushOrder = makeGoldRushOrder(elapsedMin);
      send(ws, {
        type: 'gold_rush_awarded',
        orderId: order.id,
        rewardCoins: finalCoins,
        rewardXp: order.rewardXp,
        title: order.title,
      });
      broadcast(currentRoom, {
        type: 'event_toast',
        text: `⚡ ${p.name} claimed "${order.title}" (+${finalCoins} 🪙${isFrenzy ? ' FRENZY 2×!' : ''})!`,
      });
      broadcast(currentRoom, { type: 'room_update', room: serializeRoom(currentRoom) });
      return;
    }

    if (msg.type === 'send_prank' && currentRoom.status === 'playing' && currentRoom.pranksEnabled) {
      const sender = currentRoom.players.get(clientId);
      const target = currentRoom.players.get(String(msg.targetId || ''));
      const prankType = ['crows', 'gopher', 'storm_cloud', 'gate_caper'].includes(msg.prankType)
        ? msg.prankType
        : 'crows';
      if (!sender || !target || target.id === sender.id) return;

      const prankLabels = {
        crows: 'a flock of 3 pesky crows 🐦‍⬛',
        gopher: 'a sneaky whack-a-mole gopher 🦝',
        storm_cloud: 'a grumpy muddy storm cloud ⛈️',
        gate_caper: 'the Great Gate Caper (all gates flung open!) 🚪',
      };

      if (target.isAi) {
        target.slowedUntil = Date.now() + 28_000;
        broadcast(currentRoom, {
          type: 'event_toast',
          text: `${sender.name} hit ${target.name} with ${prankLabels[prankType]} (slowed 28s)!`,
        });
      } else {
        send(target.ws, {
          type: 'prank_received',
          fromName: sender.name,
          prankType,
          crowCount: prankType === 'crows' ? 3 : undefined,
        });
        broadcast(currentRoom, {
          type: 'event_toast',
          text: `${sender.name} hit ${target.name} with ${prankLabels[prankType]}!`,
        });
      }
      return;
    }

    if (msg.type === 'leave_room') {
      if (currentRoom) {
        currentRoom.players.delete(clientId);
        const humansLeft = Array.from(currentRoom.players.values()).filter((p) => !p.isAi).length;
        if (humansLeft === 0) {
          rooms.delete(currentRoom.code);
        } else {
          if (currentRoom.hostId === clientId) {
            const nextHost = Array.from(currentRoom.players.values()).find((p) => !p.isAi);
            if (nextHost) currentRoom.hostId = nextHost.id;
          }
          broadcast(currentRoom, { type: 'room_update', room: serializeRoom(currentRoom) });
        }
        currentRoom = null;
        broadcastOpenRooms(wss);
      }
    }
  });

  ws.on('close', () => {
    if (currentRoom) {
      currentRoom.players.delete(clientId);
      const humansLeft = Array.from(currentRoom.players.values()).filter((p) => !p.isAi).length;
      if (humansLeft === 0) {
        rooms.delete(currentRoom.code);
      } else {
        if (currentRoom.hostId === clientId) {
          const nextHost = Array.from(currentRoom.players.values()).find((p) => !p.isAi);
          if (nextHost) currentRoom.hostId = nextHost.id;
        }
        broadcast(currentRoom, { type: 'room_update', room: serializeRoom(currentRoom) });
      }
      broadcastOpenRooms(wss);
    }
  });
});

// Server heartbeat every 2 seconds: end finished matches, rotate bulletins/orders, and tick AI Rival!
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    if (room.status !== 'playing') continue;

    if (room.endsAt && now >= room.endsAt) {
      room.status = 'finished';
      broadcast(room, { type: 'match_ended', room: serializeRoom(room) });
      continue;
    }

    let dirty = false;
    if (room.marketBulletin && room.marketBulletin.expiresAt <= now) {
      room.marketBulletin = makeBulletin();
      room.marketSalesVolume = {};
      dirty = true;
    }

    if (room.goldRushOrder && room.goldRushOrder.expiresAt <= now) {
      const elapsedMin = (now - room.startedAt) / 60_000;
      room.goldRushOrder = makeGoldRushOrder(elapsedMin);
      dirty = true;
    }

    // Tick AI Rival Farmer if present
    const ai = room.players.get('ai_barnaby');
    if (ai) {
      const slowed = ai.slowedUntil && now < ai.slowedUntil;
      const elapsedMin = Math.max(0.5, (now - room.startedAt) / 60_000);
      const gainChance = slowed ? 0.2 : 0.45;
      if (Math.random() < gainChance) {
        const gain = Math.round((18 + elapsedMin * 11) * (0.7 + Math.random() * 0.6));
        ai.totalEarned += gain;
        ai.coins += Math.round(gain * 0.65);
        ai.totalHarvested += 1;
        ai.level = Math.max(1, 1 + Math.floor(ai.totalHarvested / 8));
        dirty = true;
      }
      // Small chance AI sends a playful prank if enabled
      if (room.pranksEnabled && !slowed && Math.random() < 0.015) {
        const humans = Array.from(room.players.values()).filter((p) => !p.isAi);
        if (humans.length > 0) {
          const target = humans[Math.floor(Math.random() * humans.length)];
          const aiPranks = ['crows', 'gopher', 'storm_cloud'];
          const pick = aiPranks[Math.floor(Math.random() * aiPranks.length)];
          send(target.ws, {
            type: 'prank_received',
            fromName: ai.name,
            prankType: pick,
            crowCount: pick === 'crows' ? 2 : undefined,
          });
          broadcast(room, {
            type: 'event_toast',
            text: `😈 ${ai.name} sent a ${pick.replace('_', ' ')} prank to ${target.name}'s farm!`,
          });
        }
      }
    }

    if (dirty) {
      broadcast(room, { type: 'room_update', room: serializeRoom(room) });
    }
  }
}, 2000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Sunny Acres PvP server listening on 0.0.0.0:${PORT}`);
});
