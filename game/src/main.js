// Senja Antariksa — boot, game loop, click dispatch, keyboard shortcuts,
// and the ?shot= staging used to take the entry's screenshots.
'use strict';

/** The canvas and its 2D context. */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

/** View transform: scale + offset mapping VIEW space onto the canvas. */
let viewScale = 1;
let viewOX = 0;
let viewOY = 0;

/** The live game state. */
let state = null;
/** Seconds since boot, driving orbit drift and twinkles. */
let timeSec = 0;
/** Hotspots from the last drawn frame. */
let hotspots = [];
/** Toast message shown briefly after an action (also the action's result). */
let toast = { text: '', until: 0 };

/** Fit the canvas to the window and recompute the view transform. */
function resizeCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
  viewScale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  viewOX = (canvas.width - VIEW_W * viewScale) / 2;
  viewOY = (canvas.height - VIEW_H * viewScale) / 2;
}

/** Convert canvas pixel coordinates into VIEW space. */
function toView(x, y) {
  return { x: (x - viewOX) / viewScale, y: (y - viewOY) / viewScale };
}

/** Show a short message above the log panel. */
function showToast(text) {
  toast = { text, until: timeSec + 2.6 };
}

/** Stage a deterministic scene for a screenshot (?shot=...&seed=...). */
function stageShot(shot, seed) {
  const s = newGame(seed);
  s.overlay = null;
  if (shot === 'start') {
    s.overlay = 'title';
    return s;
  }
  if (shot === 'play') {
    s.sol = 14;
    s.credits = 640;
    s.fuel = 55;
    s.ore = 18;
    s.data = 3;
    s.relics = 2;
    s.hull = 82;
    s.charted = { merapi: true, samudra: true, rimba: true, pasir: true };
    s.mined = { merapi: 2, samudra: 1, rimba: 1 };
    s.relicFound = { rimba: true, pasir: true };
    s.relicsCollected = ['Piringan Bintang (Rimba)', 'Kompas Antik (Pasir)'];
    s.dockedAt = 'rimba';
    s.ship = { mode: 'docked', body: 'rimba' };
    s.selected = 'kabut';
    s.upgrades = { mesin: 1, kargo: 1, pemindai: 1, perisai: 0 };
    s.log = [
      'Sol 9 — Pindai Rimba: Peta Rimba lengkap. +1 data survei (dijual 40 kredit). Pemindai menangkap sinyal kuno — ada relik di sini.',
      'Sol 10 — Jelajah Rimba: RELIK DITEMUKAN: Piringan Bintang di Rimba! (1/6)',
      'Sol 11 — Tambang Merapi: +5 bijih.',
      'Sol 12 — Badai surya: Gelombang partikel menghantam lambung. Lambung −12.',
      'Sol 13 — Pindai Pasir: Peta Pasir lengkap. Pemindai menangkap sinyal kuno — ada relik di sini.',
      'Sol 13 — Jelajah Pasir: RELIK DITEMUKAN: Kompas Antik di Pasir! (2/6)',
      'Sol 14 — Tiba di Rimba. Kanopi hijau sejauh mata memandang.',
      'Sol 14 — Kabut menanti: raksasa gas kaya bahan bakar, 1 sol lagi.',
    ];
    return s;
  }
  if (shot === 'trade') {
    s.sol = 18;
    s.credits = 310;
    s.fuel = 30;
    s.ore = 24;
    s.data = 2;
    s.relics = 3;
    s.hull = 91;
    s.charted = { merapi: true, samudra: true, rimba: true, pasir: true, es: true };
    s.mined = { merapi: 2, samudra: 1 };
    s.relicFound = { rimba: true, pasir: true, karang: true };
    s.relicsCollected = ['Piringan Bintang (Rimba)', 'Kompas Antik (Pasir)', 'Lentera Void (Karang)'];
    s.dockedAt = 'pelita';
    s.ship = { mode: 'docked', body: 'pelita' };
    s.selected = 'pelita';
    s.upgrades = { mesin: 1, kargo: 2, pemindai: 1, perisai: 1 };
    s.log = [
      'Sol 15 — Tambang Es: +3 bijih, +8 bahan bakar.',
      'Sol 16 — Kapal karam: Bangkai kapal penambang melayang tanpa daya. +60 kredit, +4 bijih.',
      'Sol 17 — Jelajah Karang: RELIK DITEMUKAN: Lentera Void di Karang! (3/6)',
      'Sol 18 — Tiba di Stasiun Pelita. Pasar terapung sistem Senja.',
      'Sol 18 — Saatnya jual bijih, isi bahan bakar, dan perbaiki lambung.',
    ];
    return s;
  }
  if (shot === 'end') {
    s.sol = 31;
    s.credits = 2840;
    s.fuel = 41;
    s.ore = 12;
    s.data = 2;
    s.relics = 5;
    s.hull = 74;
    s.charted = { merapi: true, samudra: true, rimba: true, pasir: true, es: true, kabut: true, karang: true };
    s.relicsCollected = [
      'Piringan Bintang (Rimba)', 'Kompas Antik (Pasir)', 'Lentera Void (Karang)',
      'Peta Rasi Hilang (Rimba)', 'Gelang Orbit (Pasir)',
    ];
    s.dockedAt = 'pelita';
    s.ship = { mode: 'docked', body: 'pelita' };
    s.selected = 'pelita';
    s.upgrades = { mesin: 2, kargo: 2, pemindai: 2, perisai: 1 };
    s.ending = {
      reason: 'time', score: 7262, grade: 'A', title: 'Penjelajah Agung',
      relics: 5, charted: 7, worlds: 7,
      credits: 2840, ore: 12, data: 2, hull: 74,
      relicsCollected: s.relicsCollected.slice(),
    };
    s.overlay = 'end';
    s.log = [
      'Sol 28 — Jelajah Pasir: RELIK DITEMUKAN: Gelang Orbit di Pasir! (5/6)',
      'Sol 29 — Tiba di Stasiun Pelita. Pasar terapung sistem Senja.',
      'Sol 30 — Jual 12 bijih di Stasiun Pelita: +144 kredit.',
      'Sol 30 — Ekspedisi Senja kembali ke pelabuhan.',
    ];
    return s;
  }
  return s;
}

/** Run one button / hotspot action by id. */
function runAction(id) {
  if (!state) return;
  const body = bodyById(state.selected);
  if (id === 'start') {
    state.overlay = null;
    clearSave();
    state = newGame(Date.now() % 2147483647);
    state.overlay = null;
    addLog(state, 'Ekspedisi baru dimulai. Semoga bintang berpihak.');
    sfx.click(state);
    return;
  }
  if (id === 'continue') {
    const saved = loadGame();
    if (saved) state = saved;
    sfx.click(state);
    return;
  }
  if (id === 'help-open' || id === 'help') {
    state.overlay = 'help';
    sfx.click(state);
    return;
  }
  if (id === 'help-close') {
    state.overlay = null;
    sfx.click(state);
    return;
  }
  if (id === 'mute') {
    state.muted = !state.muted;
    if (!state.muted) sfx.click(state);
    return;
  }
  if (id === 'new') {
    clearSave();
    state = newGame(Date.now() % 2147483647);
    state.overlay = 'title';
    return;
  }
  if (id === 'restart') {
    clearSave();
    state = newGame(Date.now() % 2147483647);
    state.overlay = null;
    sfx.fanfare(state);
    return;
  }
  if (id === 'travel') {
    if (!state.dockedAt) return;
    const blocked = travelBlocked(state, state.selected, timeSec);
    if (blocked) { showToast(blocked); return; }
    startTravel(state, state.selected, timeSec);
    return;
  }
  if (id === 'scan') { showToast(scanWorld(state)); return; }
  if (id === 'mine') { showToast(mineWorld(state)); return; }
  if (id === 'explore') { showToast(exploreWorld(state)); return; }
  if (id === 'sell-ore') { showToast(sellOre(state)); return; }
  if (id === 'sell-data') { showToast(sellData(state)); return; }
  if (id === 'buy-fuel') { showToast(buyFuel(state, 20)); return; }
  if (id === 'repair') { showToast(repairHull(state)); return; }
  if (id === 'rest') { showToast(restAtStation(state)); return; }
  if (id.startsWith('upgrade:')) { showToast(buyUpgrade(state, id.slice(8))); return; }
  if (id.startsWith('body:')) {
    state.selected = id.slice(5);
    sfx.click(state);
    return;
  }
}

/** Click handler: find the topmost hotspot under the pointer (view space). */
function onCanvasClick(px, py) {
  const v = toView(px, py);
  // Walk hotspots back to front so panels win over the map beneath them.
  for (let i = hotspots.length - 1; i >= 0; i--) {
    const h = hotspots[i];
    if (insideRect(v.x, v.y, h)) {
      runAction(h.id);
      return;
    }
  }
}

/** Keyboard shortcuts for the docked body's actions. */
function onKeys() {
  for (const key of drainKeys()) {
    if (!state) continue;
    if (state.overlay === 'title' && (key === 'Enter' || key === ' ')) {
      runAction('start');
      continue;
    }
    if (state.overlay === 'help' && (key === 'Escape' || key === 'Enter')) {
      runAction('help-close');
      continue;
    }
    if (key === 'Escape' && state.overlay === 'help') { runAction('help-close'); continue; }
    if (key === 'h' || key === 'H') {
      state.overlay = state.overlay === 'help' ? null : 'help';
      continue;
    }
    if (key === 'm' || key === 'M') { runAction('mute'); continue; }
    if (state.overlay || state.ending || state.ship.mode !== 'docked' || !state.dockedAt) continue;
    const body = bodyById(state.dockedAt);
    if (!body) continue;
    if (key === '1' && body.kind === 'planet') showToast(scanWorld(state));
    if (key === '2' && body.kind === 'planet') showToast(mineWorld(state));
    if (key === '3' && body.kind === 'planet') showToast(exploreWorld(state));
    if (key === '4' && body.trade) showToast(sellOre(state));
  }
}

/** Advance the ship's transit; dock when it lands. */
function updateShip(dt) {
  if (!state || state.ship.mode !== 'transit') return;
  state.ship.t += dt / state.ship.dur;
  if (state.ship.t >= 1) {
    arrive(state);
    if (state.ending) sfx.fanfare(state);
  }
}

/** Draw the toast line above the log panel. */
function drawToast() {
  if (timeSec > toast.until || !toast.text) return;
  ctx.save();
  ctx.font = 'bold 14px system-ui, sans-serif';
  const w = ctx.measureText(toast.text).width + 28;
  const x = LAYOUT.log.x + (LAYOUT.log.w - w) / 2;
  const y = LAYOUT.log.y - 34;
  roundRect(ctx, x, y, w, 26, 13);
  ctx.fillStyle = 'rgba(10, 15, 32, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#c77f1a';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(toast.text, x + w / 2, y + 14);
  ctx.restore();
}

/** One frame: input, update, draw. */
let lastNow = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - lastNow) / 1000 || 0.016);
  lastNow = now;
  timeSec += dt;
  onKeys();
  updateShip(dt);
  // Refresh the VIEW-space pointer for hover checks this frame.
  const vp = toView(pointer.x, pointer.y);
  viewPointer.x = vp.x;
  viewPointer.y = vp.y;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewScale, 0, 0, viewScale, viewOX, viewOY);
  hotspots = drawGame(ctx, state, timeSec);
  drawToast();
  requestAnimationFrame(frame);
}

/** Boot: read the query, build or stage the state, start the loop. */
function boot() {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = parseInt(params.get('seed') || '7', 10);
  if (shot) {
    state = stageShot(shot, Number.isFinite(seed) ? seed : 7);
    window.__senjaShot = shot;
  } else {
    const saved = loadGame();
    state = saved && !saved.ending ? saved : newGame(Date.now() % 2147483647);
    if (saved && saved.ending) state.overlay = 'end';
    else if (!saved) state.overlay = 'title';
  }
  attachInput(canvas, onCanvasClick);
  requestAnimationFrame(frame);
}

boot();
