// Senja Antariksa — everything drawn: the starfield, the map, the ship,
// the HUD, the log, the side panel and the title / help / ending screens.
'use strict';

/** Cached starfield per seed so the sky never shimmers between frames. */
let starCache = { seed: null, stars: [] };

/** 140 background stars for one seed. */
function starfield(seed) {
  if (starCache.seed === seed) return starCache.stars;
  const rng = makeRng('sky-' + seed);
  const stars = [];
  for (let i = 0; i < 140; i++) {
    stars.push({
      x: rng.range(0, VIEW_W), y: rng.range(0, VIEW_H),
      r: rng.range(0.5, 1.8), a: rng.range(0.25, 0.9),
      tw: rng.range(0.5, 2.5),
    });
  }
  starCache = { seed, stars };
  return stars;
}

/** Round-rect path helper. */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Pointer position in VIEW space, refreshed every frame by main.js. */
const viewPointer = { x: -100, y: -100 };

/** Draw a button, register its hotspot, return its rect. */
function drawButton(ctx, hot, id, x, y, w, h, label, opts) {
  const o = opts || {};
  const hover = insideRect(viewPointer.x, viewPointer.y, { x, y, w, h });
  ctx.save();
  roundRect(ctx, x, y, w, h, 8);
  ctx.fillStyle = o.disabled ? '#2a2f3a' : hover ? '#3b6ea5' : (o.accent ? '#c77f1a' : '#24344d');
  ctx.fill();
  ctx.strokeStyle = o.disabled ? '#3a4152' : '#5b7fa6';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = o.disabled ? '#6b7280' : '#f2f6ff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
  if (!o.disabled) hot.push({ id, x, y, w, h });
  return { x, y, w, h };
}

/** Small label/value pair used across the HUD. */
function drawStat(ctx, x, y, label, value, color) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#8fa3c0';
  ctx.fillText(label, x, y);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = color || '#f2f6ff';
  ctx.fillText(value, x, y + 19);
  ctx.restore();
}

/** A horizontal bar (fuel, hull) with a label. */
function drawBar(ctx, x, y, w, h, frac, fill, label) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 4);
  ctx.fillStyle = '#1a2233';
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 0) {
    roundRect(ctx, x, y, fw, h, 4);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = '#3a4763';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#e8eefc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

/** The whole frame. Returns the hotspot list for this frame. */
function drawGame(ctx, state, timeSec) {
  const hot = [];
  drawSky(ctx, state, timeSec);
  drawMap(ctx, state, timeSec, hot);
  drawHud(ctx, state, hot);
  drawLogPanel(ctx, state);
  drawSidePanel(ctx, state, timeSec, hot);
  if (state.overlay === 'title') drawTitle(ctx, state, hot);
  else if (state.overlay === 'help') drawHelp(ctx, state, hot);
  else if (state.overlay === 'end' && state.ending) drawEnding(ctx, state, hot);
  return hot;
}

/** Deep-space gradient, stars, and a faint nebula wash. */
function drawSky(ctx, state, timeSec) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#070b1d');
  grad.addColorStop(0.55, '#0b1030');
  grad.addColorStop(1, '#120e2a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Nebula blobs.
  ctx.save();
  ctx.globalAlpha = 0.10;
  const nebulae = [
    { x: 200, y: 180, r: 220, c: '#7c3aed' },
    { x: 1050, y: 620, r: 260, c: '#0ea5e9' },
    { x: 700, y: 120, r: 180, c: '#db2777' },
  ];
  for (const n of nebulae) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Twinkling stars.
  for (const s of starfield(state.seed)) {
    ctx.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(timeSec * s.tw + s.x));
    ctx.fillStyle = '#dbeafe';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Star, orbits, bodies, route preview and the ship. */
function drawMap(ctx, state, timeSec, hot) {
  const map = LAYOUT.map;
  ctx.save();
  roundRect(ctx, map.x, map.y, map.w, map.h, 12);
  ctx.fillStyle = 'rgba(8, 12, 28, 0.55)';
  ctx.fill();
  ctx.strokeStyle = '#263354';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.clip();

  // Orbit rings.
  ctx.strokeStyle = 'rgba(120, 140, 190, 0.22)';
  for (const body of BODIES) {
    ctx.beginPath();
    ctx.ellipse(LAYOUT.star.x, LAYOUT.star.y, body.orbit, body.orbit * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The star, with a slow pulsing glow.
  const pulse = 1 + 0.04 * Math.sin(timeSec * 1.4);
  const glow = ctx.createRadialGradient(
    LAYOUT.star.x, LAYOUT.star.y, 0, LAYOUT.star.x, LAYOUT.star.y, STAR.radius * 3.2 * pulse);
  glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
  glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(LAYOUT.star.x, LAYOUT.star.y, STAR.radius * 3.2 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = STAR.core;
  ctx.beginPath();
  ctx.arc(LAYOUT.star.x, LAYOUT.star.y, STAR.radius * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = STAR.color;
  ctx.beginPath();
  ctx.arc(LAYOUT.star.x, LAYOUT.star.y, STAR.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4a00';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SENJA', LAYOUT.star.x, LAYOUT.star.y + STAR.radius + 18);

  // Route preview to the selected body.
  if (state.selected && state.selected !== state.dockedAt && state.ship.mode === 'docked') {
    const from = shipPosition(state, timeSec);
    const to = bodyPosition(bodyById(state.selected), timeSec);
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    ctx.restore();
    const cost = travelCost(state, state.dockedAt, state.selected, timeSec);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('−' + cost + ' bahan bakar · 1 sol', (from.x + to.x) / 2, (from.y + to.y) / 2 - 30);
  }

  // Bodies.
  for (const body of BODIES) {
    drawBody(ctx, state, body, timeSec, hot);
  }

  // The ship.
  drawShip(ctx, state, timeSec);
  ctx.restore();

  // Map caption.
  ctx.fillStyle = '#8fa3c0';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('PETA BINTANG — SISTEM SENJA', map.x + 12, map.y + 18);
  ctx.textAlign = 'right';
  ctx.fillText('Klik dunia untuk memilih · klik TERBANG untuk berangkat', map.x + map.w - 12, map.y + 18);
}

/** One planet or station on the map, with its label and markers. */
function drawBody(ctx, state, body, timeSec, hot) {
  const pos = bodyPosition(body, timeSec);
  const isSelected = state.selected === body.id;
  const isDocked = state.dockedAt === body.id;
  const hover = insideCircle(viewPointer.x, viewPointer.y, pos.x, pos.y, body.size + 10);

  if (isSelected) {
    ctx.save();
    ctx.strokeStyle = '#f5c542';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, body.size + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (body.kind === 'station') {
    // A ring station: rotating spokes.
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(timeSec * 0.25);
    ctx.strokeStyle = body.colors[0];
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, body.size, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = body.colors[1];
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const a = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(a) * body.size, Math.sin(a) * body.size);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = body.colors[2];
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // A planet: banded sphere with a terminator shadow.
    const g = ctx.createRadialGradient(
      pos.x - body.size * 0.35, pos.y - body.size * 0.35, body.size * 0.1,
      pos.x, pos.y, body.size);
    g.addColorStop(0, body.colors[2]);
    g.addColorStop(0.45, body.colors[0]);
    g.addColorStop(1, body.colors[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, body.size, 0, Math.PI * 2);
    ctx.fill();
    // Bands for the gas giant.
    if (body.id === 'kabut') {
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 3;
      for (const off of [-8, 0, 8]) {
        ctx.beginPath();
        ctx.moveTo(pos.x - body.size, pos.y + off);
        ctx.lineTo(pos.x + body.size, pos.y + off);
        ctx.stroke();
      }
      ctx.restore();
    }
    // Night side.
    ctx.fillStyle = 'rgba(4, 6, 18, 0.35)';
    ctx.beginPath();
    ctx.arc(pos.x + body.size * 0.25, pos.y + body.size * 0.2, body.size * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  // Markers: charted check, mined-out pick, relic sparkle.
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  let markX = pos.x + body.size + 4;
  const markY = pos.y - body.size - 2;
  if (state.charted[body.id]) {
    ctx.fillStyle = '#4ade80';
    ctx.fillText('✓', markX, markY);
    markX += 13;
  }
  if (body.relic && !state.relicFound[body.id]) {
    ctx.fillStyle = '#f5c542';
    ctx.fillText('◆', markX, markY);
  }

  // Label.
  ctx.font = (isSelected || hover ? 'bold 13px' : '12px') + ' system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = isDocked ? '#fde68a' : '#dbe4f5';
  ctx.fillText(body.name + (isDocked ? ' ⚓' : ''), pos.x, pos.y + body.size + 15);

  hot.push({ id: 'body:' + body.id, x: pos.x - body.size - 10, y: pos.y - body.size - 10, w: (body.size + 10) * 2, h: (body.size + 10) * 2 });
}

/** The player's ship: a dart with a thruster flame while in transit. */
function drawShip(ctx, state, timeSec) {
  const pos = shipPosition(state, timeSec);
  const heading = pos.heading !== undefined ? pos.heading : -Math.PI / 2 + Math.sin(timeSec * 1.5) * 0.12;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(heading + Math.PI / 2);
  if (state.ship.mode === 'transit') {
    // Thruster flame, flickering.
    const flame = 10 + Math.random() * 6;
    const fg = ctx.createLinearGradient(0, 8, 0, 8 + flame);
    fg.addColorStop(0, '#fde68a');
    fg.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-4, 8);
    ctx.lineTo(0, 8 + flame);
    ctx.lineTo(4, 8);
    ctx.closePath();
    ctx.fill();
  }
  // Hull.
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(8, 8);
  ctx.lineTo(0, 4);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.arc(0, -2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Top bar: sol, credits, fuel, ore, data, relics, hull, score. */
function drawHud(ctx, state, hot) {
  ctx.save();
  roundRect(ctx, 16, 8, VIEW_W - 32, 44, 10);
  ctx.fillStyle = 'rgba(10, 15, 32, 0.85)';
  ctx.fill();
  ctx.strokeStyle = '#263354';
  ctx.stroke();

  drawStat(ctx, 32, 22, 'SOL', state.sol + ' / ' + CAMPAIGN_SOLS, state.sol > CAMPAIGN_SOLS - 5 ? '#f87171' : '#f2f6ff');
  drawStat(ctx, 130, 22, 'KREDIT', '◈ ' + state.credits, '#f5c542');
  drawStat(ctx, 250, 22, 'BIJIH', state.ore + ' / ' + state.oreMax, '#d6a55c');
  drawStat(ctx, 350, 22, 'DATA', String(state.data), '#7dd3fc');
  drawStat(ctx, 420, 22, 'RELIK', state.relics + ' / ' + RELIC_GOAL, '#c084fc');
  drawBar(ctx, 520, 20, 130, 20, state.fuel / state.fuelMax, '#f97316', 'BBM ' + state.fuel + '/' + state.fuelMax);
  drawBar(ctx, 670, 20, 130, 20, state.hull / 100, state.hull < 30 ? '#ef4444' : '#34c759', 'LAMBUNG ' + state.hull + '%');
  drawStat(ctx, 830, 22, 'SKOR', String(computeScore(state)), '#4ade80');

  drawButton(ctx, hot, 'help', 1000, 16, 76, 28, 'Bantuan', {});
  drawButton(ctx, hot, 'mute', 1084, 16, 76, 28, state.muted ? 'Suara ✕' : 'Suara ✓', {});
  drawButton(ctx, hot, 'new', 1168, 16, 76, 28, 'Baru', {});
  ctx.restore();
}

/** Captain's log, bottom-left: the last entries of what was found. */
function drawLogPanel(ctx, state) {
  const log = LAYOUT.log;
  ctx.save();
  roundRect(ctx, log.x, log.y, log.w, log.h, 12);
  ctx.fillStyle = 'rgba(8, 12, 28, 0.6)';
  ctx.fill();
  ctx.strokeStyle = '#263354';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#8fa3c0';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LOG KAPTEN — APA YANG DITEMUKAN', log.x + 14, log.y + 20);
  ctx.font = '13px system-ui, sans-serif';
  const lines = state.log.slice(-8);
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? '#f2f6ff' : '#aebdd8';
    ctx.fillText(line, log.x + 14, log.y + 44 + i * 21);
  });
  if (state.relicsCollected.length > 0) {
    ctx.fillStyle = '#c084fc';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('Relik: ' + state.relicsCollected.join(' · '), log.x + 14, log.y + log.h - 12);
  }
  ctx.restore();
}

/** Right panel: the selected body's card and its actions. */
function drawSidePanel(ctx, state, timeSec, hot) {
  const p = LAYOUT.panel;
  ctx.save();
  roundRect(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fillStyle = 'rgba(10, 15, 32, 0.85)';
  ctx.fill();
  ctx.strokeStyle = '#263354';
  ctx.lineWidth = 1;
  ctx.stroke();

  const body = bodyById(state.selected) || bodyById(state.dockedAt);
  let y = p.y + 18;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fa3c0';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('DESTINASI', p.x + 16, y);
  y += 26;
  ctx.fillStyle = '#f2f6ff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(body.name, p.x + 16, y);
  y += 22;
  ctx.fillStyle = '#8fa3c0';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(body.sub, p.x + 16, y);
  y += 26;

  // Status chips.
  const chips = [];
  if (body.kind === 'planet') {
    if (state.charted[body.id]) chips.push(['✓ Terpetakan', '#4ade80']);
    if (body.ore) chips.push(['Bijih +' + body.ore, '#d6a55c']);
    if (body.fuel) chips.push(['Bahan bakar +' + body.fuel, '#f97316']);
    if (body.relic && !state.relicFound[body.id]) chips.push(['◆ Sinyal relik', '#c084fc']);
    if (state.relicFound[body.id]) chips.push(['◆ Relik ditemukan', '#4ade80']);
    const mined = state.mined[body.id] || 0;
    if (mined > 0) chips.push(['Ditambang ' + mined + '/3', '#8fa3c0']);
  } else if (body.trade) {
    chips.push(['Jual bijih ' + PRICES.oreSell + ' kr', '#f5c542']);
    chips.push(['Bahan bakar ' + PRICES.fuelBuy + ' kr', '#f97316']);
  } else if (body.upgrade) {
    chips.push(['Galangan kapal', '#c084fc']);
  }
  let cx = p.x + 16;
  for (const [text, color] of chips) {
    ctx.font = 'bold 11px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 16;
    if (cx + w > p.x + p.w - 16) { cx = p.x + 16; y += 26; }
    roundRect(ctx, cx, y - 13, w, 20, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillText(text, cx + 8, y + 1);
    cx += w + 8;
  }
  y += 22;

  // Blurb, wrapped.
  ctx.fillStyle = '#c3cee2';
  ctx.font = '13px system-ui, sans-serif';
  const words = body.blurb.split(' ');
  let line = '';
  for (const word of words) {
    if (ctx.measureText(line + word).width > p.w - 32) {
      ctx.fillText(line, p.x + 16, y);
      y += 19;
      line = '';
    }
    line += word + ' ';
  }
  ctx.fillText(line, p.x + 16, y);
  y += 26;

  // Travel button when the body is not where the ship is.
  if (body.id !== state.dockedAt && state.ship.mode === 'docked') {
    const blocked = travelBlocked(state, body.id, timeSec);
    const cost = travelCost(state, state.dockedAt, body.id, timeSec);
    drawButton(ctx, hot, 'travel', p.x + 16, y, p.w - 32, 38,
      blocked ? blocked : 'TERBANG KE ' + body.name.toUpperCase() + '  (−' + cost + ' bahan bakar)',
      { accent: true, disabled: !!blocked });
    y += 52;
  } else if (state.ship.mode === 'transit') {
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('Kapal sedang dalam perjalanan…', p.x + 16, y + 10);
    y += 40;
  } else {
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('⚓ Kapal berlabuh di sini.', p.x + 16, y + 10);
    y += 40;
  }

  // Actions for the docked body.
  if (state.dockedAt === body.id && state.ship.mode === 'docked' && !state.ending) {
    y = drawBodyActions(ctx, state, body, p, y, hot);
  }

  // Upgrades summary, always visible at the panel's foot.
  y = p.y + p.h - 118;
  ctx.fillStyle = '#8fa3c0';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('KAPAL — NUSA-7 “SENJA”', p.x + 16, y);
  y += 20;
  ctx.font = '12px system-ui, sans-serif';
  for (const upg of UPGRADES) {
    const lvl = state.upgrades[upg.id];
    ctx.fillStyle = '#c3cee2';
    ctx.fillText(upg.icon + ' ' + upg.name, p.x + 16, y);
    ctx.fillStyle = '#f5c542';
    ctx.textAlign = 'right';
    ctx.fillText('Tk. ' + lvl + ' / ' + upg.max, p.x + p.w - 16, y);
    ctx.textAlign = 'left';
    y += 18;
  }
  ctx.restore();
}

/** Action buttons for the body the ship is docked at. */
function drawBodyActions(ctx, state, body, p, y, hot) {
  const bw = p.w - 32;
  if (body.kind === 'planet') {
    drawButton(ctx, hot, 'scan', p.x + 16, y, bw, 36, 'PINDAI  (1) — petakan dunia ini', {});
    y += 44;
    drawButton(ctx, hot, 'mine', p.x + 16, y, bw, 36, 'TAMBANG  (2) — 5 bahan bakar, 1 sol', {});
    y += 44;
    drawButton(ctx, hot, 'explore', p.x + 16, y, bw, 36, 'JELAJAHI  (3) — cari relik & temuan', {});
    y += 44;
    ctx.fillStyle = '#8fa3c0';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Setiap aksi memakan waktu. Jelajahi dunia relik', p.x + 16, y + 4);
    ctx.fillText('untuk menemukan 6 relik kuno.', p.x + 16, y + 22);
    y += 40;
  } else if (body.trade) {
    drawButton(ctx, hot, 'sell-ore', p.x + 16, y, bw, 36, 'JUAL BIJIH  (4) — ' + state.ore + ' × ' + PRICES.oreSell + ' kr', {});
    y += 44;
    drawButton(ctx, hot, 'sell-data', p.x + 16, y, bw, 36, 'JUAL DATA — ' + state.data + ' × ' + PRICES.scanData + ' kr', {});
    y += 44;
    drawButton(ctx, hot, 'buy-fuel', p.x + 16, y, bw, 36, 'ISI BAHAN BAKAR — ' + PRICES.fuelBuy + ' kr/satuan', {});
    y += 44;
    drawButton(ctx, hot, 'repair', p.x + 16, y, bw, 36, 'PERBAIKI LAMBUNG — ' + PRICES.hullRepair + ' kr/%', {});
    y += 44;
    drawButton(ctx, hot, 'rest', p.x + 16, y, bw, 36, 'ISTIRAHAT — 1 sol, lambung +4%', {});
    y += 44;
  } else if (body.upgrade) {
    for (const upg of UPGRADES) {
      const lvl = state.upgrades[upg.id];
      const maxed = lvl >= upg.max;
      const label = maxed
        ? upg.icon + ' ' + upg.name + ' — MAKSIMUM'
        : upg.icon + ' ' + upg.name + ' Tk.' + (lvl + 1) + ' — ' + upg.costs[lvl] + ' kr';
      drawButton(ctx, hot, 'upgrade:' + upg.id, p.x + 16, y, bw, 36, label, { disabled: maxed });
      y += 44;
    }
    ctx.fillStyle = '#8fa3c0';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('Mesin irit bahan bakar · Kargo muat lebih banyak', p.x + 16, y + 4);
    ctx.fillText('Pemindai menemukan relik · Perisai menahan bahaya', p.x + 16, y + 22);
    y += 40;
  }
  return y;
}

/** Dim the scene behind an overlay panel. */
function dim(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

/** Title screen. */
function drawTitle(ctx, state, hot) {
  dim(ctx);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5c542';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('E K S P E D I S I   ·   3 0   S O L', VIEW_W / 2, 210);
  ctx.fillStyle = '#f2f6ff';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('SENJA ANTARIKSA', VIEW_W / 2, 290);
  ctx.fillStyle = '#c3cee2';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Jelajahi sistem Senja. Petakan dunianya, tambang bijihnya,', VIEW_W / 2, 330);
  ctx.fillText('dan temukan 6 relik kuno sebelum Sol 30 berakhir.', VIEW_W / 2, 356);
  const cx = VIEW_W / 2 - 150;
  drawButton(ctx, hot, 'start', cx, 400, 300, 46, 'MULAI EKSPEDISI', { accent: true });
  const saved = loadGame();
  if (saved && !saved.ending) {
    drawButton(ctx, hot, 'continue', cx, 458, 300, 46, 'LANJUTKAN (Sol ' + saved.sol + ')', {});
  }
  drawButton(ctx, hot, 'help-open', cx, saved && !saved.ending ? 516 : 458, 300, 46, 'CARA BERMAIN', {});
  ctx.fillStyle = '#8fa3c0';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Kapal NUSA-7 “Senja” · Mouse + keyboard · Suara: M', VIEW_W / 2, 620);
  ctx.restore();
}

/** Help screen. */
function drawHelp(ctx, state, hot) {
  dim(ctx);
  ctx.save();
  roundRect(ctx, VIEW_W / 2 - 360, 130, 720, 480, 14);
  ctx.fillStyle = '#0d1428';
  ctx.fill();
  ctx.strokeStyle = '#3a4763';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2f6ff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Cara Bermain', VIEW_W / 2 - 330, 180);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#c3cee2';
  let y = 220;
  for (const line of HELP_LINES) {
    const words = line.split(' ');
    let row = '';
    for (const word of words) {
      if (ctx.measureText(row + word).width > 660) {
        ctx.fillText(row, VIEW_W / 2 - 330, y);
        y += 24;
        row = '';
      }
      row += word + ' ';
    }
    ctx.fillText(row, VIEW_W / 2 - 330, y);
    y += 30;
  }
  drawButton(ctx, hot, 'help-close', VIEW_W / 2 - 100, 540, 200, 42, 'MENGERTI', { accent: true });
  ctx.restore();
}

/** Campaign-end screen with the grade and the expedition's numbers. */
function drawEnding(ctx, state, hot) {
  dim(ctx);
  const e = state.ending;
  ctx.save();
  roundRect(ctx, VIEW_W / 2 - 330, 110, 660, 540, 14);
  ctx.fillStyle = '#0d1428';
  ctx.fill();
  ctx.strokeStyle = '#c77f1a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5c542';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(e.reason === 'hull' ? 'EKSPEDISI TAMAT — LAMBUNG HANCUR' : 'EKSPEDISI SELESAI', VIEW_W / 2, 160);
  ctx.fillStyle = '#f2f6ff';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText(e.grade, VIEW_W / 2, 260);
  ctx.fillStyle = '#f5c542';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(e.title, VIEW_W / 2, 296);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#c3cee2';
  const rows = [
    ['Skor akhir', String(e.score)],
    ['Relik ditemukan', e.relics + ' / ' + RELIC_GOAL],
    ['Dunia terpetakan', e.charted + ' / ' + e.worlds],
    ['Kredit akhir', String(e.credits)],
    ['Bijih di kargo', String(e.ore)],
    ['Data survei', String(e.data)],
    ['Lambung tersisa', e.hull + '%'],
  ];
  let y = 340;
  for (const [label, value] of rows) {
    ctx.textAlign = 'left';
    ctx.fillText(label, VIEW_W / 2 - 220, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f2f6ff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(value, VIEW_W / 2 + 220, y);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#c3cee2';
    y += 28;
  }
  if (e.relicsCollected && e.relicsCollected.length > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#c084fc';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Relik: ' + e.relicsCollected.join(' · '), VIEW_W / 2, y + 6);
  }
  drawButton(ctx, hot, 'restart', VIEW_W / 2 - 150, 580, 300, 44, 'EKSPEDISI BARU', { accent: true });
  ctx.restore();
}
