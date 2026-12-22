// Dragon Kite Regatta — race logic: spline-space kart physics, 7 AI rivals,
// kite-cutting items, per-lap wind with forecast, feats, cup, staged shots.
'use strict';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const fmtTime = s => {
  if (!isFinite(s) || s == null) return '--';
  const m = Math.floor(s / 60), sec = s - m * 60;
  return `${m}:${sec.toFixed(1).padStart(4, '0')}`;
};
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('gl').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 700);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const sfx = new Sfx();
let circuitIdx = 0, kiteIdx = 0, cupMode = false, cupPoints = {}, cupRound = 0;
let world = null, racers = [], anchors = [];
let state = 'menu'; // menu | countdown | racing | paused | results
let raceTime = 0, countT = 0, goAt = 0, bannerT = 0, bendT = 0, lastBend = -1;
let windByLap = [0, 0, 0], newlyUnlocked = [];
let camPos = new THREE.Vector3(0, 26, 60), camLook = new THREE.Vector3();
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyE' && state === 'racing') useItem(racers[0]);
  if (e.code === 'KeyR' && state === 'racing') resetPlayer();
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  if (e.code === 'Enter' && state === 'menu') startRace(false);
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('pointerdown', () => sfx.ensure(), { once: true });

// ---------- feats persistence ----------
const store = {
  get feats() { try { return JSON.parse(localStorage.getItem('dkr-feats') || '{}'); } catch { return {}; } },
  set feats(v) { try { localStorage.setItem('dkr-feats', JSON.stringify(v)); } catch {} },
  get meta() { try { return JSON.parse(localStorage.getItem('dkr-meta') || '{}'); } catch { return {}; } },
  set meta(v) { try { localStorage.setItem('dkr-meta', JSON.stringify(v)); } catch {} },
};
function unlock(id) {
  const f = store.feats;
  if (f[id]) return;
  f[id] = Date.now(); store.feats = f;
  newlyUnlocked.push(FEATS.find(x => x.id === id));
  if (Object.keys(f).length >= 17) unlock('string-master');
  refreshFeatsBtn();
}
function refreshFeatsBtn() {
  $('featsBtn').textContent = `FEATS ${Object.keys(store.feats).length}/32`;
}

// ---------- scene setup ----------
function loadCircuit(idx) {
  if (world) scene.remove(world.group);
  for (const r of racers) { scene.remove(r.view.kart, r.view.kite, r.view.string); }
  for (const a of anchors) scene.remove(a.mesh);
  anchors = [];
  const circuit = CIRCUITS[idx];
  world = buildCircuit(scene, circuit);
  racers = RACERS.map((def, i) => {
    const view = makeKart(def);
    scene.add(view.kart, view.kite, view.string);
    return {
      def, view, isPlayer: i === 0,
      dist: -8 - Math.floor(i / 2) * 8, lat: (i % 2 ? 3.4 : -3.4),
      latVel: 0, speed: 0, lap: 1, prevLap: 1, item: null,
      boostT: 0, spinT: 0, slowT: 0, shield: false, shieldT: 0,
      kiteAlive: true, kiteT: 0, kiteVel: new THREE.Vector3(), kiteHits: 0,
      finished: false, finishTime: null, aiItemT: 6 + Math.random() * 8,
      aiLat: 0, aiLatT: 0, driftCharge: 0, drifting: false, yaw: 0,
      cuts: 0, pickups: 0, usedItem: false, wasCut: false, minPos: 8, maxPos: 8,
      lapStart: 0, bestLap: null, windLapTime: 0, pos: i + 1,
    };
  });
  $('mapCap').textContent = circuit.name.toUpperCase();
  drawMinimapBase();
  placeAll(0);
}

function racerPose(r) {
  const u = ((r.dist / world.length) % 1 + 1) % 1;
  return { u, ...world.at(u, r.lat) };
}

function placeAll(t) {
  for (const r of racers) {
    const { pos, heading } = racerPose(r);
    const bob = Math.sin(t * 7 + r.dist * 0.12) * 0.07 * clamp(r.speed / 20, 0, 1);
    r.view.kart.position.set(pos.x, pos.y + 0.12 + bob, pos.z);
    let yaw = heading + r.yaw;
    if (r.spinT > 0) yaw += (1.25 - r.spinT) * Math.PI * 2 / 1.25;
    r.view.kart.rotation.set(0, yaw, clamp(-r.latVel * 0.012, -0.22, 0.22));
    for (const w of r.view.wheels) w.rotation.x += r.speed * 0.016 / 0.62;
    r.view.flame.visible = r.boostT > 0;
    if (r.view.flame.visible) r.view.flame.scale.set(1, 1, 0.8 + Math.random() * 0.55);
    r.view.shield.visible = r.shield || r.shieldT > 0;
    if (r.view.shield.visible) r.view.shield.rotation.z = t * 2.4;
    r.view.plate.visible = !r.isPlayer;
    // kite above-behind, swaying with wind; detached kite flies off
    if (r.kiteAlive) {
      const back = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
      const side = new THREE.Vector3(-back.z, 0, back.x);
      const wind = windByLap[clamp(r.lap, 1, 3) - 1] || 0;
      const kp = pos.clone()
        .addScaledVector(back, -6 - r.speed * 0.04)
        .addScaledVector(side, Math.sin(t * 1.3 + r.def.name.length) * 1.6 + wind * 3.2 + (racers.indexOf(r) - 3.5) * 1.1);
      kp.y = pos.y + (r.isPlayer ? 8.7 : 10.2) + Math.sin(t * 1.7 + r.dist * 0.05) * 0.8;
      if (r.view.kite.position.lengthSq() < 1) r.view.kite.position.copy(kp);
      else r.view.kite.position.lerp(kp, 0.22);
      r.view.kite.rotation.set(-0.32, heading + Math.PI, Math.sin(t * 1.9) * 0.16 + wind * 0.2);
      const a = new THREE.Vector3(pos.x, pos.y + 2.9, pos.z);
      const b = r.view.kite.position.clone(); b.y -= 2.4;
      const mid = a.clone().add(b).multiplyScalar(0.5);
      r.view.string.position.copy(mid);
      r.view.string.scale.set(1, a.distanceTo(b), 1);
      r.view.string.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      r.view.string.visible = true;
    } else {
      r.view.string.visible = false;
    }
  }
}

// ---------- HUD ----------
function setHudVisible(v) {
  for (const id of ['lapBox','windBox','logo','posList','mapBox','speedBox','itemBox','scaleStrip','sysBtns'])
    $(id).style.display = v ? '' : 'none';
}
function showBanner(text, dur = 1.8, isHtml = false) {
  if (isHtml) $('banner').innerHTML = text; else $('banner').textContent = text;
  $('banner').classList.add('show');
  bannerT = dur;
}
function showBend(text) {
  $('bendToast').textContent = text;
  $('bendToast').classList.add('show');
  bendT = 2.2;
}
const windName = w => w === 0 ? 'CALM' : (w > 0 ? 'EAST' : 'WEST');
function updateHUD() {
  const me = racers[0];
  $('lapTxt').textContent = `LAP ${clamp(me.lap, 1, 3)}/3`;
  $('posTxt').textContent = `P${me.pos}/8`;
  $('timeTxt').textContent = `${fmtTime(raceTime)} · best ${fmtTime(me.bestLap)}`;
  const w = windByLap[clamp(me.lap, 1, 3) - 1] || 0;
  $('windTxt').textContent = `WIND LAP ${clamp(me.lap, 1, 3)}: ${windName(w)}`;
  const next = me.lap < 3 ? windByLap[me.lap] : null;
  $('windNext').textContent = next == null
    ? 'final lap — hold your string!'
    : `next lap: ${windName(next)}${next ? ` · ${next > 0 ? 'right' : 'left'} lane +boost` : ''}`;
  const kmh = me.speed * 2.6;
  $('speedTxt').textContent = Math.round(kmh);
  $('needle').style.transform = `rotate(${-120 + clamp(kmh, 0, 120) * 2}deg)`;
  $('gearTxt').textContent = kmh < 18 ? 1 : kmh < 38 ? 2 : kmh < 58 ? 3 : kmh < 80 ? 4 : 5;
  $('brakeLamp').classList.toggle('on', !!(keys.KeyS || keys.ArrowDown));
  const item = ITEMS.find(i => i.id === me.item);
  $('itemIcon').innerHTML = item ? ITEM_ICONS[item.id] : '';
  $('itemName').textContent = item ? item.name : 'bag empty';
  $('itemName').style.color = item ? '#fff' : '#ffe3ae';
  $('itemHint').textContent = item ? item.hint : 'grab a lantern';
  $('posList').innerHTML = [...racers].sort((a, b) => a.pos - b.pos).map(r =>
    `<div class="${r.isPlayer ? 'me' : ''}"><span class="dot" style="background:#${r.def.hull.toString(16).padStart(6, '0')}"></span>${r.pos}. ${r.def.name}${r.finished ? ' ✓' : ''}</div>`).join('');
  drawMinimapDots();
}
let mapBase = null;
function drawMinimapBase() {
  const c = $('minimap'), ctx = c.getContext('2d');
  const pts = [];
  for (let i = 0; i < 90; i++) pts.push(world.curve.getPointAt(i / 90));
  const xs = pts.map(p => p.x), zs = pts.map(p => p.z);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const sx = v => 8 + (v - minX) / (maxX - minX) * (c.width - 16);
  const sz = v => 6 + (v - minZ) / (maxZ - minZ) * (c.height - 12);
  mapBase = { pts, sx, sz };
}
function drawMinimapDots() {
  if (!mapBase) return;
  const c = $('minimap'), ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#7fe0c3'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  ctx.beginPath();
  mapBase.pts.forEach((p, i) => i ? ctx.lineTo(mapBase.sx(p.x), mapBase.sz(p.z)) : ctx.moveTo(mapBase.sx(p.x), mapBase.sz(p.z)));
  ctx.closePath(); ctx.stroke();
  for (const r of racers) {
    const { pos } = racerPose(r);
    ctx.fillStyle = r.isPlayer ? '#e84393' : '#c73e2e';
    ctx.beginPath(); ctx.arc(mapBase.sx(pos.x), mapBase.sz(pos.z), r.isPlayer ? 5 : 3.4, 0, 7); ctx.fill();
    if (r.isPlayer) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
  }
}


// Item shapes: each item has a drawn form, shown big on pickup and kept
// visible in the lantern bag until used.
const ITEM_ICONS = {
  cutter: '<svg viewBox="0 0 48 48"><path d="M24 4 L38 20 L24 34 L10 20 Z" fill="#e84393" stroke="#173f3a" stroke-width="2.5"/><path d="M24 4 L38 20 L24 20 Z" fill="#ffcf4d"/><path d="M14 36 L34 44 M34 36 L14 44" stroke="#fff3d6" stroke-width="3.4" stroke-linecap="round"/><circle cx="13" cy="35" r="3.4" fill="none" stroke="#173f3a" stroke-width="2.4"/><circle cx="35" cy="35" r="3.4" fill="none" stroke="#173f3a" stroke-width="2.4"/></svg>',
  gust: '<svg viewBox="0 0 48 48"><path d="M6 16 H30 a7 7 0 1 0 -7 -7" fill="none" stroke="#7fe0c3" stroke-width="4.4" stroke-linecap="round"/><path d="M4 26 H38 a7 7 0 1 1 -7 7" fill="none" stroke="#fff3d6" stroke-width="4.4" stroke-linecap="round"/><path d="M8 37 H26" fill="none" stroke="#2f7fd0" stroke-width="4.4" stroke-linecap="round"/></svg>',
  shield: '<svg viewBox="0 0 48 48"><ellipse cx="24" cy="24" rx="14" ry="17" fill="#ffcf4d" stroke="#c73e2e" stroke-width="3"/><path d="M12 16 H36 M11 24 H37 M12 32 H36" stroke="#c73e2e" stroke-width="2.4"/><rect x="19" y="3" width="10" height="5" rx="2" fill="#7a4a21"/><rect x="19" y="40" width="10" height="5" rx="2" fill="#7a4a21"/></svg>',
  drum: '<svg viewBox="0 0 48 48"><ellipse cx="24" cy="13" rx="16" ry="6" fill="#fff3d6" stroke="#173f3a" stroke-width="2.5"/><path d="M8 13 V34 a16 6 0 0 0 32 0 V13" fill="#c73e2e" stroke="#173f3a" stroke-width="2.5"/><path d="M10 22 L24 31 L38 22 M10 31 L24 22 L38 31" fill="none" stroke="#ffcf4d" stroke-width="2.4"/><path d="M12 4 L20 11 M36 4 L28 11" stroke="#7a4a21" stroke-width="3.4" stroke-linecap="round"/></svg>',
  ink: '<svg viewBox="0 0 48 48"><path d="M24 4 C24 4 10 22 10 31 a14 13 0 0 0 28 0 C38 22 24 4 24 4 Z" fill="#22302e" stroke="#7fe0c3" stroke-width="2.5"/><circle cx="19" cy="30" r="3.4" fill="#7fe0c3"/><circle cx="29" cy="36" r="2.2" fill="#e84393"/></svg>',
  anchor: '<svg viewBox="0 0 48 48"><circle cx="24" cy="9" r="5" fill="none" stroke="#ffcf4d" stroke-width="3.4"/><path d="M24 14 V40 M12 22 H36" stroke="#dfe9f2" stroke-width="4.4" stroke-linecap="round"/><path d="M8 32 a16 13 0 0 0 32 0 M8 32 l-2 -7 M8 32 l8 -2 M40 32 l2 -7 M40 32 l-8 -2" fill="none" stroke="#dfe9f2" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

// ---------- items ----------
function grantItem(r) {
  // comeback weighting: trailing racers draw stronger items
  const pool = r.pos >= 6
    ? ['cutter','cutter','gust','drum','ink','shield']
    : r.pos >= 4
      ? ['cutter','gust','shield','drum','ink','anchor']
      : ['gust','shield','anchor','ink','cutter','drum'];
  r.item = pool[Math.floor(Math.random() * pool.length)];
  r.pickups++;
  if (r.isPlayer) {
    sfx.pickup();
    const item = ITEMS.find(i => i.id === r.item);
    showBanner(`<span class="bIcon">${ITEM_ICONS[item.id]}</span>${item.name}!`, 1.4, true);
    if (r.pickups >= 6) unlock('item-ace');
  }
}
function nearestAhead(r, maxGap) {
  let best = null, bestGap = 1e9;
  for (const o of racers) {
    if (o === r || o.finished) continue;
    const gap = o.dist - r.dist;
    if (gap > 2 && gap < maxGap && gap < bestGap) { best = o; bestGap = gap; }
  }
  return best;
}
function hitRacer(victim, attacker, kind) {
  if (victim.shield || victim.shieldT > 0) {
    victim.shield = false; victim.shieldT = 0;
    if (victim.isPlayer) { sfx.shield(); showBanner('SHIELD SAVED YOUR STRING!', 1.5); unlock('shield-save'); }
    if (attacker && attacker.isPlayer) showBanner(`${victim.def.name} BLOCKED IT!`, 1.3);
    return false;
  }
  if (kind === 'cutter' && victim.isPlayer && KITES[kiteIdx].tough >= 5 && victim.kiteHits === 0) {
    victim.kiteHits++;
    showBanner('BENTENG HELD! One more hit breaks it', 1.6);
    unlock('close-call'); sfx.shield();
    return false;
  }
  victim.spinT = 1.25;
  victim.speed *= 0.32;
  victim.boostT = 0;
  if (kind === 'cutter') {
    victim.wasCut = true;
    victim.kiteAlive = false; victim.kiteT = 6; victim.kiteHits = 0;
    const { heading } = racerPose(victim);
    victim.kiteVel.set(Math.sin(heading + 2.2) * 9, 7, Math.cos(heading + 2.2) * 9);
  }
  if (victim.isPlayer) { sfx.cutHurt(); showBanner(kind === 'cutter' ? 'YOUR STRING IS CUT!' : 'SPUN OUT!', 1.7); }
  return true;
}
function useItem(r) {
  if (!r.item || r.finished || r.spinT > 0) return;
  const id = r.item; r.item = null; r.usedItem = true;
  if (id === 'cutter') {
    const target = nearestAhead(r, 52);
    if (!target) {
      if (r.isPlayer) { showBanner('NO RIVAL IN CUTTING RANGE', 1.2); r.item = 'cutter'; r.usedItem = false; }
      return;
    }
    const wasLast = r.pos === 8, latePos = r.pos >= 7;
    if (hitRacer(target, r, 'cutter')) {
      r.cuts++;
      r.boostT = Math.max(r.boostT, 2.6); // stolen boost
      if (r.isPlayer) {
        sfx.cut();
        showBanner(`KITE CUT! ${target.def.name}'S BOOST IS YOURS`, 1.9);
        unlock('first-cut');
        if (r.cuts >= 3) unlock('triple-cut');
        if (wasLast) unlock('boost-thief');
        if (latePos) unlock('item-comeback');
        if (r.lap === 3) unlock('last-lap');
      } else if (target.isPlayer) {
        showBanner(`${r.def.name} CUT YOUR STRING!`, 1.7);
      }
    }
  } else if (id === 'gust') {
    r.boostT = Math.max(r.boostT, 2.5);
    if (r.isPlayer) { sfx.boost(); showBanner('WIND GUST!', 1.1); if (r.drifting) unlock('gust-chain'); }
  } else if (id === 'shield') {
    r.shield = true;
    if (r.isPlayer) { sfx.shield(); showBanner('LANTERN SHIELD UP', 1.1); }
  } else if (id === 'drum') {
    r.boostT = Math.max(r.boostT, 2.2); r.shieldT = 2;
    if (r.isPlayer) { sfx.drum(true); sfx.boost(); showBanner('DRUM SURGE!', 1.1); }
  } else if (id === 'ink') {
    let hits = 0;
    for (const o of racers) {
      const gap = o.dist - r.dist;
      if (o !== r && gap > 0 && gap < 62 && !o.finished) {
        if (o.shield || o.shieldT > 0) { hitRacer(o, r, 'ink'); }
        else { o.slowT = 2.6; o.speed *= 0.55; hits++; }
      }
    }
    if (r.isPlayer) { sfx.ink(); showBanner(hits ? `INK SPLASH! ${hits} SLOWED` : 'INK SPLASH!', 1.3); if (hits >= 2) unlock('ink-master'); }
  } else if (id === 'anchor') {
    const mesh = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.22, 8, 18),
      new THREE.MeshLambertMaterial({ color: 0x5b7a99 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.7; mesh.add(ring);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.6, 8),
      new THREE.MeshLambertMaterial({ color: 0x22302e }));
    post.position.y = 0.8; mesh.add(post);
    const a = world.at(((r.dist / world.length) % 1 + 1) % 1, r.lat, 0);
    mesh.position.copy(a.pos);
    scene.add(mesh);
    anchors.push({ dist: r.dist - 4, lat: r.lat, owner: r, mesh, life: 22 });
    if (r.isPlayer) { sfx.anchor(); showBanner('ANCHOR DROPPED', 1.0); }
  }
}
function toggleMute() {
  sfx.ensure(); sfx.muted = !sfx.muted;
  $('muteBtn').textContent = sfx.muted ? '✕' : '♪';
  showBanner(sfx.muted ? 'MUTED' : 'SOUND ON', 0.9);
}
function togglePause() {
  if (state !== 'racing' && state !== 'paused') return;
  state = state === 'racing' ? 'paused' : 'racing';
  $('pauseOverlay').classList.toggle('hidden', state !== 'paused');
  $('pauseBtn').textContent = state === 'paused' ? '▶' : '❚❚';
  if (state === 'paused') sfx.setEngine(0, false);
}
function resetPlayer() {
  const me = racers[0];
  me.lat = 0; me.latVel = 0; me.speed = Math.min(me.speed, 12);
  showBanner('BACK ON THE RIVER', 0.9);
}

// ---------- race flow ----------
function startRace(cup) {
  sfx.ensure(); sfx.ui();
  cupMode = cup;
  if (cup) { cupPoints = {}; cupRound = 0; circuitIdx = 0; loadCircuit(0); }
  newlyUnlocked = [];
  windByLap = [0, [-1, 0, 1][Math.floor(Math.random() * 3)], [-1, 1][Math.floor(Math.random() * 2)]];
  for (const r of racers) {
    const i = racers.indexOf(r);
    Object.assign(r, {
      dist: -8 - Math.floor(i / 2) * 8, lat: i % 2 ? 3.4 : -3.4, latVel: 0, speed: 0,
      lap: 1, prevLap: 1, item: null, boostT: 0, spinT: 0, slowT: 0, shield: false, shieldT: 0,
      kiteAlive: true, kiteT: 0, kiteHits: 0, finished: false, finishTime: null,
      cuts: 0, pickups: 0, usedItem: false, wasCut: false, minPos: 8, maxPos: 1,
      lapStart: 0, bestLap: null, windLapTime: 0, driftCharge: 0, drifting: false, yaw: 0,
      aiItemT: 7 + Math.random() * 8,
    });
    r.view.kite.visible = true;
  }
  for (const l of world.itemLanterns) { l.userData.takenLap = -1; l.visible = true; }
  for (const a of anchors) scene.remove(a.mesh);
  anchors = [];
  raceTime = 0; lastBend = -1;
  $('menu').classList.add('hidden');
  $('results').classList.add('hidden');
  setHudVisible(true);
  state = 'countdown'; countT = 3.6; goAt = 0;
  const meta = store.meta;
  meta.circuits = { ...(meta.circuits || {}), [CIRCUITS[circuitIdx].id]: 1 };
  meta.kites = { ...(meta.kites || {}), [KITES[kiteIdx].id]: 1 };
  store.meta = meta;
  if (Object.keys(meta.circuits).length >= 4) unlock('all-circuits');
  if (Object.keys(meta.kites).length >= 4) unlock('all-kites');
  updatePositions(); updateHUD();
}
function finishRace() {
  state = 'results';
  const me = racers[0];
  const order = [...racers].sort((a, b) => a.pos - b.pos);
  if (cupMode) {
    const pts = [10, 8, 6, 5, 4, 3, 2, 1];
    order.forEach((r, i) => { cupPoints[r.def.name] = (cupPoints[r.def.name] || 0) + pts[i]; });
  }
  // feats
  if (me.pos <= 3) unlock('podium');
  if (me.pos === 1) {
    unlock('champion');
    const second = order[1];
    if (second && second.finishTime && me.finishTime && second.finishTime - me.finishTime < 1) unlock('photo-finish');
  }
  if (!me.wasCut) unlock('clean-race');
  if (me.minPos === 8 && me.pos === 1) unlock('comeback');
  if (me.pos <= 3 && me.wasCut) unlock('spin-once');
  if (me.pos <= 3 && !me.usedItem) unlock('no-items');
  const meta = store.meta; meta.races = (meta.races || 0) + 1; store.meta = meta;
  if (meta.races >= 5) unlock('festival');
  const cupDone = cupMode && cupRound >= 3;
  if (cupDone) {
    const champ = Object.entries(cupPoints).sort((a, b) => b[1] - a[1])[0];
    if (champ[0] === 'YOU') unlock('cup-winner');
  }
  sfx.finish(me.pos <= 3);
  $('resTitle').textContent = cupDone ? 'CUP RESULT!' : me.pos === 1 ? 'CHAMPION!' : `FINISH P${me.pos}`;
  $('resTag').textContent = cupMode
    ? `Festival Cup race ${cupRound + 1}/4 · ${CIRCUITS[circuitIdx].name} · your time ${fmtTime(me.finishTime)}`
    : `${CIRCUITS[circuitIdx].name} · your time ${fmtTime(me.finishTime)} · best lap ${fmtTime(me.bestLap)} · cuts ${me.cuts}`;
  $('resTable').innerHTML = '<tr><th>#</th><th>Racer</th><th>Time</th>' + (cupMode ? '<th>Cup pts</th>' : '') + '</tr>' +
    order.map(r => `<tr class="${r.isPlayer ? 'me' : ''}"><td>${r.pos}</td><td>${r.def.name}</td>
      <td>${r.finishTime ? fmtTime(r.finishTime) : '+' + Math.round((3 * world.length - r.dist)) + 'm'}</td>
      ${cupMode ? `<td>${cupPoints[r.def.name] || 0}</td>` : ''}</tr>`).join('');
  $('resFeats').innerHTML = newlyUnlocked.length
    ? '★ New feats: ' + newlyUnlocked.map(f => `<b>${f.name}</b>`).join(' · ')
    : 'No new feats this race — the string master keeps watching.';
  $('againBtn').textContent = cupMode && !cupDone ? 'NEXT CUP RACE' : 'RACE AGAIN';
  $('results').classList.remove('hidden');
  setHudVisible(false);
}
function updatePositions() {
  const sorted = [...racers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.dist - a.dist;
  });
  sorted.forEach((r, i) => {
    r.pos = i + 1;
    r.minPos = Math.max(r.minPos === 8 && raceTime < 2 ? 8 : r.minPos, r.pos);
    if (raceTime > 3) r.minPos = Math.max(r.minPos, r.pos);
    r.maxPos = Math.min(r.maxPos, r.pos);
  });
}

// ---------- per-racer update ----------
function idealLat(u) {
  const a = world.curve.getTangentAt(u), b = world.curve.getTangentAt((u + 0.012) % 1);
  const turn = a.x * b.z - a.z * b.x; // signed curvature proxy
  return clamp(turn * 260, -5.2, 5.2);
}
function updateRacer(r, dt) {
  const kite = KITES[kiteIdx];
  const u = ((r.dist / world.length) % 1 + 1) % 1;
  const wind = windByLap[clamp(r.lap, 1, 3) - 1] || 0;
  let maxSpeed = r.isPlayer ? 30.5 + kite.speed * 0.75 : 27.5 + r.def.skill * 3.4;
  if (!r.isPlayer) {
    const gap = racers[0].dist - r.dist;
    maxSpeed *= clamp(1 + gap * 0.00045, 0.945, 1.055); // gentle rubber band
  }
  if (r.boostT > 0) { maxSpeed += 9.5; r.boostT -= dt; }
  if (r.slowT > 0) { maxSpeed *= 0.55; r.slowT -= dt; }
  if (r.shieldT > 0) r.shieldT -= dt;
  const inShortcut = u > SHORTCUT_U[0] && u < SHORTCUT_U[1] && r.lat > TRACK_HALF && r.lat < TRACK_HALF + 4.2;
  const offTrack = Math.abs(r.lat) > TRACK_HALF && !inShortcut;
  if (inShortcut) {
    maxSpeed += 3.2;
    if (r.isPlayer && state === 'racing') unlock('shortcut');
  }
  if (offTrack) maxSpeed *= 0.52;
  // racing line + wind lane bonuses
  const line = idealLat(u);
  if (Math.abs(r.lat - line) < 1.7 && r.speed > 18) maxSpeed += 1.5;
  if (wind !== 0 && Math.sign(r.lat) === wind && Math.abs(r.lat) > 2.4) {
    maxSpeed += 1.9;
    if (r.isPlayer) { r.windLapTime += dt; if (r.windLapTime > 14) unlock('wind-rider'); }
  }
  if (r.spinT > 0) {
    r.spinT -= dt;
    r.speed = Math.max(4, r.speed - 26 * dt);
  } else if (r.isPlayer && state === 'racing') {
    const up = keys.KeyW || keys.ArrowUp, down = keys.KeyS || keys.ArrowDown;
    const left = keys.KeyA || keys.ArrowLeft, right = keys.KeyD || keys.ArrowRight;
    const steer = (right ? 1 : 0) - (left ? 1 : 0);
    const wantDrift = (keys.Space || keys.ShiftLeft || keys.ShiftRight) && steer !== 0 && r.speed > 17;
    if (wantDrift) {
      r.drifting = true;
      r.driftCharge += dt * (kite.grip >= 5 ? 1.9 : 1);
      r.latVel += steer * 30 * dt;
      r.speed = Math.max(r.speed - 3.2 * dt, maxSpeed * 0.82);
    } else {
      if (r.drifting && r.driftCharge > 0.5) {
        const tier2 = r.driftCharge > 1.12;
        r.boostT = Math.max(r.boostT, tier2 ? 1.9 : 1.05);
        sfx.boost();
        showBanner(tier2 ? 'DRIFT FLAME BOOST!' : 'DRIFT BOOST!', 0.95);
        unlock(tier2 ? 'drift-flame' : 'drift-spark');
      }
      r.drifting = false; r.driftCharge = 0;
      r.latVel += steer * (15 + kite.grip * 2.2) * dt;
    }
    r.yaw = lerp(r.yaw, steer * (r.drifting ? 0.5 : 0.3), 1 - Math.pow(0.001, dt));
    if (up) r.speed += (r.boostT > 0 ? 17 : 12.5) * dt;
    else r.speed -= 4.5 * dt;
    if (down) r.speed -= 32 * dt; // brake: firm, gear drops with speed
  } else if (!r.isPlayer && state === 'racing') {
    r.aiLatT -= dt;
    if (r.aiLatT <= 0) {
      r.aiLatT = 1.6 + Math.random() * 2.4;
      const seekItem = !r.item && Math.random() < 0.55;
      r.aiLat = seekItem ? [-4.2, 0, 4.2][Math.floor(Math.random() * 3)]
        : clamp(line + (Math.random() - 0.5) * 5.5, -6.4, 6.4);
      if (r.def.name === 'JOKO' && u > 0.44 && u < 0.53) r.aiLat = TRACK_HALF + 2;
    }
    const steerAI = clamp((r.aiLat - r.lat) * 0.55, -1, 1);
    r.latVel += steerAI * 17 * dt;
    r.yaw = lerp(r.yaw, steerAI * 0.32, 1 - Math.pow(0.001, dt));
    r.speed += 11.5 * dt;
    // AI item use
    r.aiItemT -= dt;
    if (r.item && r.aiItemT <= 0) {
      r.aiItemT = 5 + Math.random() * 7;
      if (r.item === 'cutter' && !nearestAhead(r, 52)) { /* hold it */ }
      else if (Math.random() < 0.82) useItem(r);
    }
  }
  // wind pushes sideways; banks push back
  r.latVel += wind * 1.15 * dt;
  r.latVel *= Math.pow(0.12, dt);
  r.lat += r.latVel * dt;
  if (Math.abs(r.lat) > TRACK_HALF + 5.2) {
    r.lat = Math.sign(r.lat) * (TRACK_HALF + 5.2);
    r.latVel *= -0.25;
    if (r.isPlayer) r.speed *= 0.985;
  }
  r.speed = clamp(r.speed, 0, maxSpeed + (r.boostT > 0 ? 4 : 0));
  if (r.isPlayer && r.speed * 2.6 >= 100) unlock('century');
  const prevDist = r.dist;
  r.dist += r.speed * dt;
  // lap + finish
  const newLap = clamp(Math.floor(r.dist / world.length) + 1, 1, 4);
  if (newLap > r.prevLap && r.dist > 0) {
    const lapTime = raceTime - r.lapStart;
    if (r.prevLap >= 1 && lapTime > 8) {
      r.bestLap = r.bestLap == null ? lapTime : Math.min(r.bestLap, lapTime);
      if (r.isPlayer && lapTime < 32) unlock('lap-record');
    }
    r.lapStart = raceTime;
    r.windLapTime = 0;
    if (r.isPlayer && newLap <= 3) {
      sfx.lap(newLap === 3);
      showBanner(newLap === 3 ? 'FINAL LAP!' : `LAP ${newLap}!`, 1.5);
      if (windByLap[newLap - 1] !== 0) sfx.wind();
    }
    if (r.isPlayer && r.pos === 1 && newLap === 3) unlock('leader-lap');
  }
  r.prevLap = newLap;
  r.lap = clamp(newLap, 1, 3);
  if (!r.finished && r.dist >= 3 * world.length) {
    r.finished = true; r.finishTime = raceTime;
    if (r.isPlayer) setTimeout(() => { if (state === 'racing') finishRace(); }, 900);
  }
  // item lantern pickup (crossing a row this lap)
  if (!r.item && !r.finished) {
    for (const l of world.itemLanterns) {
      const rowDist = (r.lap - 1) * world.length + l.userData.u * world.length;
      if (prevDist < rowDist && r.dist >= rowDist && Math.abs(r.lat - l.userData.lat) < 2.1
          && l.userData.takenLap !== r.lap) {
        l.userData.takenLap = r.lap; l.visible = false;
        grantItem(r);
        break;
      }
    }
  }
  // boost pads: surge on contact, short per-racer cooldown
  r.padCd = Math.max(0, (r.padCd || 0) - dt);
  if (!r.finished && r.padCd <= 0 && r.spinT <= 0) {
    for (const pad of BOOST_PADS) {
      const padDist = (r.lap - 1) * world.length + pad.u * world.length;
      if (prevDist < padDist && r.dist >= padDist && Math.abs(r.lat - pad.lat) < 2.5) {
        r.boostT = Math.max(r.boostT, 1.5);
        r.padCd = 2.5;
        if (r.isPlayer) { sfx.boost(); showBanner('DRUM PAD BOOST!', 0.9); }
        break;
      }
    }
  }
  // track hazards: barrels and crocs spin you once, whirlpools drag
  r.trapCd = Math.max(0, (r.trapCd || 0) - dt);
  if (!r.finished && r.spinT <= 0 && world.traps) {
    for (const trap of world.traps) {
      const trapDist = (r.lap - 1) * world.length + trap.u * world.length;
      if (trap.type === 'whirlpool') {
        if (Math.abs(r.dist - trapDist) < 7 && Math.abs(r.lat - trap.lat) < 3.4) {
          r.latVel += Math.sign(trap.lat - r.lat || 1) * 13 * dt;
          r.speed = Math.max(r.speed - 9 * dt, 9);
          if (r.isPlayer && r.trapCd <= 0) { showBanner('WHIRLPOOL!', 0.8); r.trapCd = 2.5; }
        }
      } else if (trap.cd <= 0 && prevDist < trapDist && r.dist >= trapDist &&
                 Math.abs(r.lat - trap.curLat) < 2.3) {
        if (trap.type === 'barrel') { trap.cd = 9; trap.mesh.visible = false; }
        if (hitRacer(r, null, 'trap') && r.isPlayer) {
          sfx.spin();
          showBanner(trap.type === 'barrel' ? 'DRUM BARREL BOOM!' : 'CROC GOT YOU!', 1.4);
        }
      }
    }
  }
  // anchor traps
  for (const a of anchors) {
    if (a.owner !== r && prevDist < a.dist && r.dist >= a.dist && Math.abs(r.lat - a.lat) < 2) {
      a.life = 0;
      if (hitRacer(r, a.owner, 'anchor') && a.owner.isPlayer) {
        showBanner(`ANCHOR GOT ${r.def.name}!`, 1.4); unlock('anchor-hit');
      }
    }
  }
  // detached kite flies off, then a fresh one rises
  if (!r.kiteAlive) {
    r.kiteT -= dt;
    r.view.kite.position.addScaledVector(r.kiteVel, dt);
    r.kiteVel.y -= 3.2 * dt;
    r.view.kite.rotation.z += dt * 3.4;
    r.view.kite.rotation.x += dt * 1.8;
    if (r.kiteT <= 0) { r.kiteAlive = true; }
  }
}
function kartCollisions() {
  for (let i = 0; i < racers.length; i++) for (let j = i + 1; j < racers.length; j++) {
    const a = racers[i], b = racers[j];
    const dd = a.dist - b.dist, dl = a.lat - b.lat;
    if (Math.abs(dd) < 4.4 && Math.abs(dl) < 2.3) {
      const push = (2.3 - Math.abs(dl)) * 2.6 * Math.sign(dl || 1);
      a.latVel += push; b.latVel -= push;
      const slower = a.speed < b.speed ? a : b;
      slower.speed *= 0.992;
    }
  }
}

// ---------- menu ----------
function buildMenu() {
  const hex = n => '#' + n.toString(16).padStart(6, '0');
  const trackMap = (c) => {
    const xs = c.points.map(p => p[0]), zs = c.points.map(p => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minZ = Math.min(...zs), maxZ = Math.max(...zs);
    const pts = c.points.map(([x, z]) =>
      `${(6 + (x - minX) / (maxX - minX) * 88).toFixed(1)},${(5 + (z - minZ) / (maxZ - minZ) * 44).toFixed(1)}`).join(' ');
    return `<svg viewBox="0 0 100 54" class="trackMap" aria-label="${c.name} circuit map">
      <polygon points="${pts}" fill="none" stroke="${hex(c.bank)}" stroke-width="7" stroke-linejoin="round"/>
      <polygon points="${pts}" fill="none" stroke="${hex(c.water)}" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="${pts.split(' ')[0].split(',')[0]}" cy="${pts.split(' ')[0].split(',')[1]}" r="3" fill="#fff3d6" stroke="#c73e2e" stroke-width="1.6"/>
    </svg>`;
  };
  $('circuitGrid').innerHTML = CIRCUITS.map((c, i) => `
    <div class="card ${i === circuitIdx ? 'sel' : ''}" data-circuit="${i}">
      <div class="stagePreview" style="background:linear-gradient(180deg,${hex(c.sky)} 0 52%,${hex(c.ground)} 52% 100%)">${trackMap(c)}</div>
      <b>${c.name}</b>${c.sub}<br>12 named bends · 3 laps
    </div>`).join('');
  $('kiteGrid').innerHTML = KITES.map((k, i) => `
    <div class="card ${i === kiteIdx ? 'sel' : ''}" data-kite="${i}">
      <b>${k.name}</b>${k.desc}
      ${[['Speed', k.speed], ['Grip', k.grip], ['Tough', k.tough]].map(([n, v]) =>
        `<div class="stat"><span>${n}</span><span>${v}/5</span></div><div class="bar"><i style="width:${v * 20}%"></i></div>`).join('')}
    </div>`).join('');
  document.querySelectorAll('[data-circuit]').forEach(el => el.onclick = () => {
    circuitIdx = +el.dataset.circuit; sfx.ensure(); sfx.ui();
    loadCircuit(circuitIdx); buildMenu();
  });
  document.querySelectorAll('[data-kite]').forEach(el => el.onclick = () => {
    kiteIdx = +el.dataset.kite; sfx.ensure(); sfx.ui(); buildMenu();
  });
  refreshFeatsBtn();
}
$('pauseBtn').onclick = () => { sfx.ensure(); togglePause(); };
$('muteBtn').onclick = () => toggleMute();
$('resumeBtn').onclick = () => togglePause();
$('quitBtn').onclick = () => {
  $('pauseOverlay').classList.add('hidden');
  $('pauseBtn').textContent = '❚❚';
  state = 'menu'; cupMode = false; setHudVisible(false);
  $('results').classList.add('hidden');
  $('menu').classList.remove('hidden');
  loadCircuit(circuitIdx); buildMenu();
};
$('startBtn').onclick = () => startRace(false);
$('cupBtn').onclick = () => startRace(true);
$('featsBtn').onclick = () => {
  const f = store.feats;
  $('featsTitle').textContent = `FEATS ${Object.keys(f).length}/32`;
  $('featsGrid').innerHTML = FEATS.map(x => `
    <div class="feat ${f[x.id] ? '' : 'locked'}"><b>${f[x.id] ? '<span class="medal">★</span> ' : ''}${x.name}</b>${x.desc}</div>`).join('');
  $('menu').classList.add('hidden');
  $('featsScreen').classList.remove('hidden');
};
$('featsBack').onclick = () => {
  $('featsScreen').classList.add('hidden');
  $('menu').classList.remove('hidden');
};
$('againBtn').onclick = () => {
  if (cupMode && cupRound < 3) {
    cupRound++; circuitIdx = cupRound;
    loadCircuit(circuitIdx); buildMenu();
    const keep = cupPoints;
    startRace(false); cupMode = true; cupPoints = keep;
  } else startRace(cupMode);
};
$('menuBtn').onclick = () => {
  state = 'menu'; cupMode = false; setHudVisible(false);
  $('results').classList.add('hidden');
  $('menu').classList.remove('hidden');
  loadCircuit(circuitIdx); buildMenu();
};

// ---------- staged screenshots (real renders of this code) ----------
function stageShot(kind) {
  $('menu').classList.add('hidden');
  if (kind === 'items') {
    $('menu').classList.remove('hidden');
    setHudVisible(false);
    state = 'menu';
    return;
  }
  state = 'racing'; raceTime = 83.4;
  setHudVisible(true);
  windByLap = [0, 1, -1];
  const L = world.length;
  const set = (i, dist, lat, speed, item) => Object.assign(racers[i],
    { dist, lat, speed, item, lap: 2, prevLap: 2, bestLap: 58.2 });
  if (kind === 'cover') {
    set(0, L * 1.93, -2.6, 31, 'cutter');
    set(2, L * 1.93 + 17, 2.8, 29, null);      // RAKA ahead, just cut
    set(1, L * 1.93 + 38, -1.2, 30, null);     // BIMO leading
    set(3, L * 1.93 - 14, 4.6, 28, null);      // SARI behind
    set(4, L * 1.93 - 30, -5, 27, null);
    set(5, L * 1.93 - 44, 3.6, 29, null);
    set(6, L * 1.93 - 58, 1.5, 26, null);
    set(7, L * 1.93 - 72, -3.5, 25, null);
    racers[0].boostT = 2.2; racers[0].cuts = 1;
    hitRacer(racers[2], racers[0], 'cutter');
    racers[2].spinT = 0.9;
    showBanner("KITE CUT! RAKA'S BOOST IS YOURS", 99);
  } else if (kind === 'wind') {
    circuitIdx = 2; loadCircuit(2); // Muara Naga sunset biome
    raceTime = 121.7;
    const L2 = world.length;
    set(0, L2 * 2.58, 4.8, 33, 'cutter');
    set(1, L2 * 2.58 + 13, 1.8, 30, null);
    set(2, L2 * 2.58 + 30, -3.4, 29, null);
    set(3, L2 * 2.58 - 12, -4.4, 28, 'gust');
    set(4, L2 * 2.58 - 26, 2.2, 27, null);
    set(5, L2 * 2.58 - 54, 4.4, 29, null);
    set(6, L2 * 2.58 - 42, -1.6, 26, null);
    set(7, L2 * 2.58 - 58, 3.8, 25, null);
    racers.forEach(r => { r.lap = 3; r.prevLap = 3; });
    racers[0].boostT = 1.6; racers[0].shield = true;
    showBanner('FINAL LAP — WIND: WEST', 99);
  } else if (kind === 'results') {
    const times = { YOU: 176.4, BIMO: 174.9, RAKA: 178.2, SARI: 181.0, DEWI: 183.5, JOKO: 186.1, LALA: 189.8, 'PAK RT': 193.2 };
    racers.forEach(r => {
      r.dist = 3 * L + 10; r.finished = true;
      r.finishTime = times[r.def.name]; r.lap = 3;
    });
    racers[0].bestLap = 57.8; racers[0].cuts = 3;
    newlyUnlocked = [FEATS[0], FEATS[1], FEATS[4]];
    updatePositions();
    state = 'results';
    $('resTitle').textContent = 'FINISH P2';
    $('resTag').textContent = `${CIRCUITS[circuitIdx].name} · your time ${fmtTime(176.4)} · best lap ${fmtTime(57.8)} · cuts 3`;
    $('resTable').innerHTML = '<tr><th>#</th><th>Racer</th><th>Time</th></tr>' +
      [...racers].sort((a, b) => a.pos - b.pos).map(r =>
        `<tr class="${r.isPlayer ? 'me' : ''}"><td>${r.pos}</td><td>${r.def.name}</td><td>${fmtTime(r.finishTime)}</td></tr>`).join('');
    $('resFeats').innerHTML = '★ New feats: <b>First Cut</b> · <b>Triple Cutter</b> · <b>Festival Podium</b>';
    $('results').classList.remove('hidden');
    setHudVisible(false);
  }
  updatePositions(); updateHUD(); placeAll(4.2);
}

// ---------- main loop ----------
let last = performance.now(), menuOrbit = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = clamp((now - last) / 1000, 0, 0.08);
  last = now;
  const t = now / 1000;
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('show'); }
  if (bendT > 0) { bendT -= dt; if (bendT <= 0) $('bendToast').classList.remove('show'); }

  if (state === 'countdown') {
    countT -= dt;
    const n = Math.ceil(countT - 0.6);
    const el = $('count');
    if (countT > 0.6) {
      el.textContent = n; el.classList.add('show');
      if (el.dataset.n != n) { el.dataset.n = n; sfx.ensure(); sfx.count(false); }
    } else if (countT > 0) {
      el.textContent = 'GO!'; el.classList.add('show');
      if (el.dataset.n !== 'go') {
        el.dataset.n = 'go'; sfx.count(true);
        if (keys.KeyW || keys.ArrowUp) {
          racers[0].boostT = 1.4; racers[0].speed = 9;
          showBanner('DRUM START BOOST!', 1.2); unlock('start-boost');
        }
      }
    } else {
      el.classList.remove('show'); el.dataset.n = '';
      state = 'racing'; raceTime = 0;
      racers.forEach(r => { r.lapStart = 0; });
    }
    placeAll(t);
  } else if (state === 'racing' && !SHOT) {
    raceTime += dt;
    for (const r of racers) if (!r.finished || r.speed > 6) updateRacer(r, dt);
    kartCollisions();
    updatePositions();
    // bend name toast
    const me = racers[0];
    const bendIdx = Math.floor((((me.dist / world.length) % 1) + 1) % 1 * 12);
    if (bendIdx !== lastBend && me.dist > 0) {
      lastBend = bendIdx;
      showBend(CIRCUITS[circuitIdx].bends[bendIdx]);
    }
    // item lanterns bob + respawn next lap
    for (const l of world.itemLanterns) {
      l.position.y = l.userData.baseY + Math.sin(t * 2.6 + l.userData.phase) * 0.28;
      l.rotation.y = t * 1.8 + l.userData.phase;
      if (!l.visible && me.lap > l.userData.takenLap) l.visible = true;
    }
    for (const trap of world.traps || []) {
      trap.cd = Math.max(0, trap.cd - dt);
      if (trap.type === 'barrel') {
        trap.mesh.visible = trap.cd <= 0;
        trap.mesh.position.y = world.at(trap.u, trap.lat).pos.y + Math.sin(t * 2.2 + trap.phase) * 0.14;
        trap.mesh.rotation.y += dt * 0.7;
      } else if (trap.type === 'whirlpool') {
        trap.mesh.rotation.y -= dt * 2.6;
      } else {
        trap.curLat = Math.sin(t * 0.42 + trap.phase) * 5.4;
        const a = world.at(trap.u, trap.curLat);
        trap.mesh.position.copy(a.pos);
        trap.mesh.position.y += Math.sin(t * 2.8 + trap.phase) * 0.1;
        trap.mesh.rotation.y = a.heading + (Math.cos(t * 0.42 + trap.phase) > 0 ? Math.PI / 2 : -Math.PI / 2);
      }
    }
    for (const a of anchors) {
      a.life -= dt;
      a.mesh.rotation.y = t * 1.4;
      if (a.life <= 0) scene.remove(a.mesh);
    }
    anchors = anchors.filter(a => a.life > 0);
    placeAll(t);
    updateHUD();
    sfx.setEngine(clamp(me.speed / 40, 0, 1), me.boostT > 0);
    sfx.tickBeat(dt, true, clamp(me.speed / 40, 0, 1));
    if (racers.every(r => r.finished) && state === 'racing') finishRace();
  } else if (state === 'menu' || state === 'results') {
    menuOrbit += dt * 0.07;
    placeAll(t);
    for (const l of world.itemLanterns) {
      l.position.y = l.userData.baseY + Math.sin(t * 2.6 + l.userData.phase) * 0.28;
      l.rotation.y = t * 1.8 + l.userData.phase;
    }
    sfx.setEngine(0, false);
  }

  // camera: chase behind player, orbit on menu
  if (state === 'menu') {
    const c = world.at(0.985, 0).pos;
    camera.position.set(c.x + Math.sin(menuOrbit) * 34, 15, c.z + Math.cos(menuOrbit) * 34);
    camera.lookAt(c.x, 2.5, c.z);
    camera.fov = lerp(camera.fov, 58, 0.05); camera.updateProjectionMatrix();
  } else {
    const me = racers[0];
    const { pos, heading } = racerPose(me);
    const back = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
    const want = pos.clone().addScaledVector(back, -12.5).add(new THREE.Vector3(0, 6.1, 0));
    camPos.lerp(want, 1 - Math.pow(0.0001, dt));
    camera.position.copy(camPos);
    const look = pos.clone().addScaledVector(back, 15).add(new THREE.Vector3(0, 2.0, 0));
    camLook.lerp(look, 1 - Math.pow(0.00001, dt));
    camera.lookAt(camLook);
    const targetFov = me.boostT > 0 ? 70 : 62;
    camera.fov = lerp(camera.fov, targetFov, 1 - Math.pow(0.01, dt));
    camera.updateProjectionMatrix();
  }
  renderer.render(scene, camera);
}

// playtest hook: lets the maker's smoke test read race state headlessly
window.__dkr = {
  get state() { return state; },
  get me() { const r = racers[0]; return { dist: r.dist, speed: r.speed, lap: r.lap, pos: r.pos, item: r.item, cuts: r.cuts }; },
  get field() { return racers.map(r => ({ name: r.def.name, dist: Math.round(r.dist), pos: r.pos })); },
  start: () => startRace(false),
};

loadCircuit(0);
buildMenu();
setHudVisible(false);
if (SHOT) stageShot(SHOT);
updateHUD();
requestAnimationFrame(frame);
