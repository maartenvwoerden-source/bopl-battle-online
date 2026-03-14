// ═══════════════════════════════════════════════════════
//  BOPL BATTLE — ONLINE SERVER
//  Run: npm install && node server.js
//  Then open: http://localhost:3000
// ═══════════════════════════════════════════════════════

const express = require('express');
const http    = require('http');
const { Server } = require('socket.io');
const path    = require('path');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, { cors: { origin: '*' } });

app.use(express.static(path.join(__dirname, 'public')));

// ── Constants ──────────────────────────────────────────
const TICK       = 1000 / 60;   // 60Hz server tick
const GRAVITY    = 1200;
const W          = 1280;        // logical world width
const H          = 720;         // logical world height

const ABILITIES = {
  dash:      { cd: 2.5 },
  grenade:   { cd: 3   },
  platform:  { cd: 4   },
  blink:     { cd: 3.5 },
  rocket:    { cd: 5   },
  blackhole: { cd: 7   },
  timestop:  { cd: 8   },
  gust:      { cd: 2.5 },
  spike:     { cd: 3   },
  bow:       { cd: 2   },
};

const PLAYER_COLORS = [
  { color:'#ff5577', darkColor:'#cc2244', name:'Player 1' },
  { color:'#44aaff', darkColor:'#1166cc', name:'Player 2' },
];

// ── Map generation (same logic as client) ─────────────
const MAP_THEMES = [
  { name:'Classic', sky:['#0a0520','#1a0a3e'], colors:['#224466','#335577','#336699','#4466aa'], floor:true  },
  { name:'Jungle',  sky:['#0a1a05','#0d2e10'], colors:['#1a4422','#226633','#228855','#33aa66'], floor:true  },
  { name:'Void',    sky:['#000000','#0a000a'], colors:['#550055','#660066','#770077','#990099'], floor:false },
  { name:'Desert',  sky:['#1a0a00','#2e1800'], colors:['#664422','#775533','#997755','#aa8866'], floor:true  },
  { name:'Sky',     sky:['#000a1a','#001a3a'], colors:['#224488','#335599','#3366aa','#4488cc'], floor:false },
  { name:'Inferno', sky:['#1a0505','#2e0a0a'], colors:['#882222','#993333','#aa4444','#dd5555'], floor:true  },
  { name:'Ice',     sky:['#050a1a','#0a1a3e'], colors:['#224466','#336688','#4488aa','#66aacc'], floor:true  },
  { name:'Swamp',   sky:['#050a00','#0a1a00'], colors:['#334422','#445533','#556644','#667755'], floor:false },
  { name:'Neon',    sky:['#050005','#0a000a'], colors:['#440044','#660066','#880088','#aa00aa'], floor:true  },
  { name:'Ocean',   sky:['#000a1a','#000a2e'], colors:['#003366','#004477','#005588','#0066aa'], floor:false },
];

const LAYOUTS = [
  (th) => {
    const c=th.colors; const p=[];
    p.push({x:W*.1,y:H*.78,w:W*.22,h:18,color:c[0]});
    p.push({x:W*.68,y:H*.78,w:W*.22,h:18,color:c[0]});
    p.push({x:W*.3,y:H*.60,w:W*.4,h:18,color:c[1]});
    p.push({x:W*.14,y:H*.43,w:W*.22,h:18,color:c[2]});
    p.push({x:W*.64,y:H*.43,w:W*.22,h:18,color:c[2]});
    p.push({x:W*.38,y:H*.25,w:W*.24,h:18,color:c[3]});
    if(th.floor) p.push({x:0,y:H*.92,w:W,h:40,color:c[0],floor:true});
    return p;
  },
  (th) => {
    const c=th.colors; const p=[];
    p.push({x:W*.42,y:H*.80,w:W*.16,h:18,color:c[0]});
    p.push({x:W*.42,y:H*.63,w:W*.16,h:18,color:c[1]});
    p.push({x:W*.42,y:H*.46,w:W*.16,h:18,color:c[2]});
    p.push({x:W*.42,y:H*.30,w:W*.16,h:18,color:c[3]});
    p.push({x:W*.05,y:H*.55,w:W*.28,h:18,color:c[1]});
    p.push({x:W*.67,y:H*.55,w:W*.28,h:18,color:c[1]});
    p.push({x:W*.05,y:H*.32,w:W*.20,h:18,color:c[2]});
    p.push({x:W*.75,y:H*.32,w:W*.20,h:18,color:c[2]});
    if(th.floor) p.push({x:0,y:H*.92,w:W,h:40,color:c[0],floor:true});
    return p;
  },
  (th) => {
    const c=th.colors; const p=[];
    if(th.floor) p.push({x:0,y:H*.90,w:W,h:18,color:c[0],floor:true});
    else         p.push({x:W*.05,y:H*.85,w:W*.9,h:18,color:c[0],spawn:true});
    p.push({x:W*.1,y:H*.70,w:W*.8,h:18,color:c[1]});
    p.push({x:W*.2,y:H*.54,w:W*.6,h:18,color:c[2]});
    p.push({x:W*.3,y:H*.38,w:W*.4,h:18,color:c[3]});
    p.push({x:W*.4,y:H*.22,w:W*.2,h:18,color:c[3]});
    return p;
  },
  (th) => {
    const c=th.colors; const p=[];
    p.push({x:W*.03,y:H*.65,w:W*.20,h:18,color:c[0],spawn:true});
    p.push({x:W*.77,y:H*.65,w:W*.20,h:18,color:c[0],spawn:true});
    p.push({x:W*.25,y:H*.48,w:W*.18,h:18,color:c[1]});
    p.push({x:W*.57,y:H*.48,w:W*.18,h:18,color:c[1]});
    p.push({x:W*.40,y:H*.70,w:W*.20,h:18,color:c[2]});
    p.push({x:W*.38,y:H*.30,w:W*.24,h:18,color:c[3]});
    p.push({x:W*.10,y:H*.28,w:W*.16,h:18,color:c[2]});
    p.push({x:W*.74,y:H*.28,w:W*.16,h:18,color:c[2]});
    if(th.floor) p.push({x:0,y:H*.92,w:W,h:40,color:c[0],floor:true});
    return p;
  },
  (th) => {
    const c=th.colors; const p=[];
    if(th.floor){
      p.push({x:0,y:H*.92,w:W*.32,h:18,color:c[0],floor:true});
      p.push({x:W*.68,y:H*.92,w:W*.32,h:18,color:c[0],floor:true});
    } else {
      p.push({x:W*.02,y:H*.80,w:W*.25,h:18,color:c[0],spawn:true});
      p.push({x:W*.73,y:H*.80,w:W*.25,h:18,color:c[0],spawn:true});
    }
    p.push({x:W*.18,y:H*.70,w:W*.18,h:18,color:c[1]});
    p.push({x:W*.64,y:H*.70,w:W*.18,h:18,color:c[1]});
    p.push({x:W*.38,y:H*.58,w:W*.14,h:18,color:c[2]});
    p.push({x:W*.10,y:H*.46,w:W*.22,h:18,color:c[1]});
    p.push({x:W*.68,y:H*.46,w:W*.22,h:18,color:c[1]});
    p.push({x:W*.35,y:H*.34,w:W*.14,h:18,color:c[3]});
    p.push({x:W*.52,y:H*.34,w:W*.14,h:18,color:c[3]});
    p.push({x:W*.40,y:H*.20,w:W*.20,h:18,color:c[3]});
    return p;
  },
];

function generateMap(index) {
  const th  = MAP_THEMES[index % MAP_THEMES.length];
  const lay = LAYOUTS[index % LAYOUTS.length];
  return { name: th.name, sky: th.sky, platforms: lay(th) };
}

function getSafeSpawns(plats) {
  const sp = plats.filter(p => p.spawn || p.floor);
  if (sp.length >= 2) {
    const s = [...sp].sort((a,b) => a.x - b.x);
    return [
      { x: s[0].x + s[0].w * 0.3, y: s[0].y - 40 },
      { x: s[s.length-1].x + s[s.length-1].w * 0.7, y: s[s.length-1].y - 40 },
    ];
  }
  const s2 = [...plats].filter(p => !p.floor).sort((a,b) => b.y - a.y);
  if (s2.length >= 2) return [
    { x: s2[0].x + s2[0].w * 0.5, y: s2[0].y - 40 },
    { x: s2[1].x + s2[1].w * 0.5, y: s2[1].y - 40 },
  ];
  return [{ x: W*0.25, y: H*0.5 }, { x: W*0.75, y: H*0.5 }];
}

// ── Room Manager ───────────────────────────────────────
const rooms = new Map(); // roomCode -> Room

function makeRoom(code) {
  return {
    code,
    phase: 'lobby',      // lobby | abilities | playing | roundEnd
    players: [],         // [{socket, idx, abilities, ...gameState}]
    state: null,         // full game state
    mapIndex: 0,
    scores: [0, 0],
    tickInterval: null,
    lastTick: Date.now(),
  };
}

function makePlayerState(idx, spawn, abIds) {
  return {
    idx,
    x: spawn.x, y: spawn.y,
    vx: 0, vy: 0,
    onGround: false, wasOnGround: false,
    alive: true,
    frozen: false, frozenTimer: 0,
    rocket: false, rocketTimer: 0,
    squish: 1, squishVel: 0,
    aimAngle: idx === 0 ? 0 : Math.PI,
    abIds,
    abCooldowns: [0, 0, 0],
    trail: [],
    // client inputs (received via socket)
    keys: { left:false, right:false, up:false },
    w: 38, h: 38,
    ...PLAYER_COLORS[idx],
  };
}

function initRound(room) {
  const map = generateMap(room.mapIndex);
  const spawns = getSafeSpawns(map.platforms);
  const state = {
    platforms: map.platforms,
    tempPlatforms: [],
    projectiles: [],
    spikes: [],
    blackHoles: [],
    effects: [],
    mapName: map.name,
    sky: map.sky,
  };

  room.players.forEach((p, i) => {
    const sp = spawns[i] || { x: W * (i === 0 ? 0.25 : 0.75), y: H * 0.5 };
    Object.assign(p, makePlayerState(i, sp, p.abilities || ['dash','grenade','bow']));
  });

  room.state = state;
  room.roundEndLock = false;
  return { map, state };
}

// ── Physics helpers ────────────────────────────────────
function lerp(a, b, t) { return a + (b - a) * t; }

function tickRoom(room) {
  const now  = Date.now();
  const dt   = Math.min((now - room.lastTick) / 1000, 0.05);
  room.lastTick = now;

  if (room.phase !== 'playing') return;
  const s = room.state;
  const ps = room.players;

  // ── cooldowns & timers ──
  ps.forEach(p => {
    p.abCooldowns = p.abCooldowns.map(c => Math.max(0, c - dt));
    if (p.frozen) { p.frozenTimer -= dt; if (p.frozenTimer <= 0) p.frozen = false; }
    if (p.rocket) { p.rocketTimer -= dt; if (p.rocketTimer <= 0) p.rocket = false; }
  });

  // ── black holes ──
  s.blackHoles.forEach(bh => {
    bh.timer -= dt;
    bh.r = 30 + (1 - bh.timer / bh.maxTimer) * 40;
    ps.forEach((p, pi) => {
      if (!p.alive) return;
      const dx = bh.x - p.x, dy = bh.y - p.y;
      const d  = Math.sqrt(dx*dx + dy*dy) || 1;
      if (d < 250) { p.vx += (dx/d)*(bh.strength/d)*dt*200; p.vy += (dy/d)*(bh.strength/d)*dt*200; }
      if (d < bh.r + 10) killPlayer(room, pi, '💀');
    });
    s.projectiles.forEach(pr => {
      const dx = bh.x - pr.x, dy = bh.y - pr.y;
      const d  = Math.sqrt(dx*dx + dy*dy) || 1;
      if (d < 200) { pr.vx += (dx/d)*2000*dt; pr.vy += (dy/d)*2000*dt; }
    });
  });
  s.blackHoles = s.blackHoles.filter(bh => bh.timer > 0);

  // ── players ──
  ps.forEach((p, pi) => {
    if (!p.alive || p.frozen) return;
    const spd = 350;
    if (p.keys.left)       p.vx = lerp(p.vx, -spd, 0.25);
    else if (p.keys.right) p.vx = lerp(p.vx,  spd, 0.25);
    else                   p.vx = lerp(p.vx,  0,   0.2);

    // aim
    let ax = p.keys.right ? 1 : p.keys.left ? -1 : 0;
    let ay = p.keys.up    ? -1 : 0;
    if (ax !== 0 || ay !== 0) p.aimAngle = Math.atan2(ay, ax);
    else if (p.vx >  50)      p.aimAngle = 0;
    else if (p.vx < -50)      p.aimAngle = Math.PI;

    if (p.keys.up && p.onGround) { p.vy = -750; p.squishVel = 0.3; }
    if (p.rocket) p.vy = lerp(p.vy, -600, 0.15);

    p.vy += GRAVITY * dt;
    p.x  += p.vx * dt;
    p.y  += p.vy * dt;

    p.squish = lerp(p.squish, 1, 0.2);
    if (p.squishVel) { p.squish -= p.squishVel; p.squishVel = lerp(p.squishVel, 0, 0.3); }

    p.trail.unshift({ x: p.x, y: p.y, a: 1 });
    if (p.trail.length > 12) p.trail.pop();
    p.trail.forEach((t, i) => t.a = 1 - i / p.trail.length);

    if (p.x < p.w/2)  { p.x = p.w/2;   p.vx =  Math.abs(p.vx) * 0.5; }
    if (p.x > W-p.w/2){ p.x = W-p.w/2; p.vx = -Math.abs(p.vx) * 0.5; }
    if (p.y > H + 80) killPlayer(room, pi, '💀');

    p.onGround = false;
    [...s.platforms, ...s.tempPlatforms].forEach(pl => {
      const pw = p.w/2, ph = p.h/2;
      if (p.x+pw > pl.x && p.x-pw < pl.x+pl.w) {
        if (p.y+ph > pl.y && p.y+ph < pl.y+pl.h + Math.abs(p.vy)*dt + 10 && p.vy >= 0) {
          p.y = pl.y - ph; p.vy = 0; p.onGround = true;
          if (!p.wasOnGround) p.squishVel = 0.2;
        }
      }
    });
    p.wasOnGround = p.onGround;
  });

  // ── temp platforms ──
  s.tempPlatforms.forEach(tp => tp.timer -= dt);
  s.tempPlatforms = s.tempPlatforms.filter(tp => tp.timer > 0);

  // ── projectiles ──
  const allPlats = [...s.platforms, ...s.tempPlatforms];
  s.projectiles.forEach(pr => {
    if (pr.frozen) return;
    pr.timer -= dt;
    if (pr.type === 'grenade') pr.vy += GRAVITY * dt;
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    allPlats.forEach(pl => {
      if (pr.x > pl.x && pr.x < pl.x+pl.w && pr.y > pl.y && pr.y < pl.y+pl.h+10 && pr.vy > 0) {
        if (pr.type === 'grenade') explode(room, pr.x, pr.y, 120);
        pr.timer = -1;
      }
    });
    ps.forEach((p, pi) => {
      if (!p.alive || pi === pr.owner) return;
      const dx = p.x - pr.x, dy = p.y - pr.y;
      if (Math.sqrt(dx*dx+dy*dy) < p.w/2 + pr.r) {
        if (pr.type === 'grenade') explode(room, pr.x, pr.y, 100);
        else killPlayer(room, pi, '🏹');
        pr.timer = -1;
      }
    });
  });
  s.projectiles = s.projectiles.filter(pr => pr.timer > 0);

  // ── spikes ──
  s.spikes.forEach(sp => {
    sp.timer -= dt; sp.x += sp.vx*dt; sp.y += sp.vy*dt; sp.vy += GRAVITY*0.3*dt;
    ps.forEach((p, pi) => {
      if (!p.alive || pi === sp.owner) return;
      const dx = p.x - sp.x, dy = p.y - sp.y;
      if (Math.sqrt(dx*dx+dy*dy) < p.w/2 + sp.r) killPlayer(room, pi, '⚡');
    });
  });
  s.spikes = s.spikes.filter(sp => sp.timer > 0);

  // ── effects ──
  s.effects.forEach(e => { e.timer -= dt; e.y -= 60*dt; e.scale += dt; if(e.vx){e.x+=e.vx/60;e.y+=e.vy/60;} });
  s.effects = s.effects.filter(e => e.timer > 0);

  // ── check win ──
  if (!room.roundEndLock) {
    const alive = ps.filter(p => p.alive);
    if (alive.length === 1) endRound(room, alive[0].idx);
    else if (alive.length === 0) endRound(room, -1);
  }

  // ── broadcast state ──
  broadcastState(room);
}

function explode(room, x, y, r) {
  const s = room.state;
  s.effects.push({ x, y, emoji:'💥', color:'#ff6644', timer:0.6, maxTimer:0.6, scale:0.5 });
  for (let i = 0; i < 8; i++) {
    const a = Math.random() * Math.PI * 2;
    s.effects.push({ x, y, emoji:'🔥', color:'#ff8800', timer:0.5, maxTimer:0.5, scale:0.6, vx:Math.cos(a)*200, vy:Math.sin(a)*200 });
  }
  room.players.forEach((p, pi) => {
    const dx = p.x-x, dy = p.y-y, d = Math.sqrt(dx*dx+dy*dy)||1;
    if (d < r + p.w/2) {
      if (d < 30) killPlayer(room, pi, '💥');
      else { p.vx += (dx/d)*(1-d/r)*1500; p.vy += (dy/d)*(1-d/r)*1500-200; }
    }
  });
}

function killPlayer(room, pi, emoji) {
  const p = room.players[pi];
  if (!p || !p.alive) return;
  p.alive = false;
  const s = room.state;
  s.effects.push({ x:p.x, y:p.y, emoji, color:p.color, timer:1, maxTimer:1, scale:0.5 });
  for (let i = 0; i < 6; i++) {
    const a = Math.random() * Math.PI * 2;
    s.effects.push({ x:p.x, y:p.y, emoji:'🫧', color:p.color, timer:0.8, maxTimer:0.8, scale:0.5, vx:Math.cos(a)*300, vy:Math.sin(a)*300-100 });
  }
}

function endRound(room, winnerIdx) {
  room.roundEndLock = true;
  room.phase = 'roundEnd';
  if (winnerIdx >= 0) room.scores[winnerIdx]++;

  const winnerName = winnerIdx >= 0 ? PLAYER_COLORS[winnerIdx].name : 'Gelijkspel';
  const winnerColor = winnerIdx >= 0 ? PLAYER_COLORS[winnerIdx].color : '#aaaaaa';

  io.to(room.code).emit('roundEnd', { winnerIdx, winnerName, winnerColor, scores: room.scores });

  if (room.tickInterval) { clearInterval(room.tickInterval); room.tickInterval = null; }

  setTimeout(() => {
    room.mapIndex++;
    startRound(room);
  }, 3000);
}

function startRound(room) {
  const { map } = initRound(room);
  room.phase = 'playing';
  room.lastTick = Date.now();

  io.to(room.code).emit('roundStart', {
    mapName: map.name,
    sky: map.sky,
    platforms: room.state.platforms,
    scores: room.scores,
    players: room.players.map(p => serializePlayer(p)),
  });

  room.tickInterval = setInterval(() => tickRoom(room), TICK);
}

function serializePlayer(p) {
  return {
    idx: p.idx, x: p.x, y: p.y, vx: p.vx, vy: p.vy,
    onGround: p.onGround, alive: p.alive,
    frozen: p.frozen, rocket: p.rocket,
    squish: p.squish, aimAngle: p.aimAngle,
    abIds: p.abIds, abCooldowns: p.abCooldowns,
    trail: p.trail, color: p.color, darkColor: p.darkColor, name: p.name,
  };
}

function broadcastState(room) {
  const s = room.state;
  io.to(room.code).emit('tick', {
    players:      room.players.map(p => serializePlayer(p)),
    projectiles:  s.projectiles,
    spikes:       s.spikes,
    blackHoles:   s.blackHoles,
    tempPlatforms:s.tempPlatforms,
    effects:      s.effects,
  });
}

// ── Ability handler ────────────────────────────────────
function handleAbility(room, pi, slot) {
  const p = room.players[pi];
  if (!p || !p.alive || p.frozen) return;
  if (p.abCooldowns[slot] > 0) return;

  const id = p.abIds[slot];
  const ab = ABILITIES[id];
  if (!ab) return;
  p.abCooldowns[slot] = ab.cd;

  const s = room.state;
  const angle = p.aimAngle;

  switch (id) {
    case 'dash': {
      const dir = p.keys.right ? 1 : p.keys.left ? -1 : (p.vx >= 0 ? 1 : -1);
      p.vx = dir * 900; p.vy = -150;
      s.effects.push({ x:p.x, y:p.y, emoji:'💨', color:p.color, timer:0.5, maxTimer:0.5, scale:0.5 });
      break;
    }
    case 'grenade':
      s.projectiles.push({ type:'grenade', x:p.x, y:p.y, vx:Math.cos(angle)*580, vy:Math.sin(angle)*580, r:12, timer:2.5, owner:pi, color:'#ff6644' });
      break;
    case 'bow':
      s.projectiles.push({ type:'arrow', x:p.x, y:p.y, vx:Math.cos(angle)*950, vy:Math.sin(angle)*950, r:6, timer:3, owner:pi, color:'#ffaa44' });
      break;
    case 'spike':
      s.spikes.push({ x:p.x, y:p.y, vx:Math.cos(angle)*720, vy:Math.sin(angle)*720, r:8, timer:2, owner:pi, color:'#ffee44' });
      break;
    case 'platform': {
      const py = p.y + p.h/2 + 6;
      s.tempPlatforms.push({ x:p.x-70, y:py, w:140, h:14, timer:5, maxTimer:5, color:'#44dd88aa' });
      s.effects.push({ x:p.x, y:py+7, emoji:'🟩', color:'#44dd88', timer:0.5, maxTimer:0.5, scale:0.5 });
      break;
    }
    case 'blink': {
      const dir = p.keys.right ? 1 : p.keys.left ? -1 : 1;
      p.x += dir * 180;
      s.effects.push({ x:p.x, y:p.y, emoji:'✨', color:'#ffdd00', timer:0.4, maxTimer:0.4, scale:0.5 });
      break;
    }
    case 'rocket':
      p.rocket = true; p.rocketTimer = 3; p.vy = -900;
      s.effects.push({ x:p.x, y:p.y, emoji:'🚀', color:'#ff8800', timer:0.3, maxTimer:0.3, scale:0.5 });
      break;
    case 'blackhole':
      s.blackHoles.push({ x:p.x, y:p.y-80, r:30, timer:4, maxTimer:4, owner:pi, strength:600 });
      s.effects.push({ x:p.x, y:p.y, emoji:'🕳️', color:'#aa44ff', timer:0.5, maxTimer:0.5, scale:0.5 });
      break;
    case 'timestop':
      room.players.forEach((op, oi) => { if (oi !== pi && op.alive) { op.frozen = true; op.frozenTimer = 2.5; } });
      s.projectiles.forEach(pr => pr.frozen = true);
      s.effects.push({ x:p.x, y:p.y, emoji:'⏱️', color:'#00ffee', timer:0.8, maxTimer:0.8, scale:0.5 });
      break;
    case 'gust':
      room.players.forEach((op, oi) => {
        if (oi === pi) return;
        const dx = op.x - p.x, dy = op.y - p.y, d = Math.sqrt(dx*dx+dy*dy)||1;
        if (d < 250) { op.vx += (dx/d)*1200; op.vy += (dy/d)*1200; }
      });
      s.effects.push({ x:p.x, y:p.y, emoji:'🌪️', color:'#aaddff', timer:0.6, maxTimer:0.6, scale:0.5 });
      break;
  }
}

// ── Socket.io events ───────────────────────────────────
io.on('connection', socket => {
  console.log('+ connect', socket.id);

  socket.on('createRoom', ({ abilities }) => {
    let code;
    do { code = Math.random().toString(36).slice(2,6).toUpperCase(); } while (rooms.has(code));
    const room = makeRoom(code);
    rooms.set(code, room);
    socket.join(code);
    socket.roomCode = code;
    socket.playerIdx = 0;

    const pEntry = { socket, idx: 0, abilities: abilities || ['dash','grenade','bow'] };
    room.players.push(pEntry);

    socket.emit('roomCreated', { code, playerIdx: 0 });
    console.log(`Room ${code} created by ${socket.id}`);
  });

  socket.on('joinRoom', ({ code, abilities }) => {
    const room = rooms.get(code.toUpperCase());
    if (!room) { socket.emit('error', 'Kamer niet gevonden'); return; }
    if (room.players.length >= 2) { socket.emit('error', 'Kamer is vol'); return; }
    if (room.phase !== 'lobby') { socket.emit('error', 'Spel al bezig'); return; }

    socket.join(code.toUpperCase());
    socket.roomCode = code.toUpperCase();
    socket.playerIdx = 1;

    const pEntry = { socket, idx: 1, abilities: abilities || ['dash','bow','gust'] };
    room.players.push(pEntry);

    socket.emit('roomJoined', { code: code.toUpperCase(), playerIdx: 1 });
    io.to(room.code).emit('playerReady', { playerCount: room.players.length });

    // Both players in → move to ability select
    if (room.players.length === 2) {
      room.phase = 'abilities';
      io.to(room.code).emit('bothConnected');
    }
    console.log(`Player 2 joined room ${room.code}`);
  });

  socket.on('abilitiesChosen', ({ abilities }) => {
    const room = rooms.get(socket.roomCode);
    if (!room) return;
    const p = room.players[socket.playerIdx];
    if (p) p.abilities = abilities;

    // Check if both players have submitted abilities
    const ready = room.players.filter(p => p.abilities).length;
    io.to(room.code).emit('abilityProgress', { ready, total: 2 });

    if (ready === 2) {
      setTimeout(() => startRound(room), 500);
    }
  });

  socket.on('input', ({ keys }) => {
    const room = rooms.get(socket.roomCode);
    if (!room || room.phase !== 'playing') return;
    const p = room.players[socket.playerIdx];
    if (p) p.keys = keys;
  });

  socket.on('useAbility', ({ slot }) => {
    const room = rooms.get(socket.roomCode);
    if (!room || room.phase !== 'playing') return;
    handleAbility(room, socket.playerIdx, slot);
  });

  socket.on('ping_', () => socket.emit('pong_'));

  socket.on('disconnect', () => {
    console.log('- disconnect', socket.id);
    const room = rooms.get(socket.roomCode);
    if (!room) return;
    if (room.tickInterval) { clearInterval(room.tickInterval); room.tickInterval = null; }
    io.to(room.code).emit('playerLeft', { idx: socket.playerIdx });
    rooms.delete(room.code);
  });
});

// ── Start ──────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`\n🎮 BOPL BATTLE running on http://localhost:${PORT}\n`));
