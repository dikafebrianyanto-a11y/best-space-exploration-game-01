// Senja Antariksa — the world: where bodies sit on the map, what travel
// costs, and what happens when the ship scans, mines, explores or trades.
'use strict';

/** Look a body up by id. */
function bodyById(id) {
  for (const body of BODIES) {
    if (body.id === id) return body;
  }
  return null;
}

/** Current position of a body on the map (it drifts along its orbit). */
function bodyPosition(body, timeSec) {
  const angle = body.angle + body.speed * timeSec;
  return {
    x: LAYOUT.star.x + Math.cos(angle) * body.orbit,
    y: LAYOUT.star.y + Math.sin(angle) * body.orbit * 0.62,
  };
}

/** Position of the ship right now (docked, or mid-transit). */
function shipPosition(state, timeSec) {
  const ship = state.ship;
  if (ship.mode === 'docked') {
    const body = bodyById(ship.body);
    const pos = bodyPosition(body, timeSec);
    // Parked just off the body's edge, bobbing gently.
    return { x: pos.x + body.size + 14, y: pos.y - body.size - 6 + Math.sin(timeSec * 2) * 2 };
  }
  const from = bodyPosition(bodyById(ship.from), timeSec);
  const to = bodyPosition(bodyById(ship.to), timeSec);
  const t = ship.t;
  // A curved hop: lerp plus a lift away from the star mid-flight.
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const lift = 46 * Math.sin(t * Math.PI);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  return {
    x: from.x + dx * t - (dy / len) * lift,
    y: from.y + dy * t + (dx / len) * lift,
    heading: Math.atan2(dy, dx),
  };
}

/** Fuel a jump between two bodies costs, after the engine discount. */
function travelCost(state, fromId, toId, timeSec) {
  const from = bodyPosition(bodyById(fromId), timeSec);
  const to = bodyPosition(bodyById(toId), timeSec);
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  const discount = 1 - 0.15 * state.upgrades.mesin;
  return Math.max(FUEL_MIN, Math.ceil(dist * FUEL_PER_PX * discount));
}

/** Can the ship jump to this body right now? Returns a reason or null. */
function travelBlocked(state, bodyId, timeSec) {
  if (state.ending) return 'Ekspedisi sudah berakhir.';
  if (state.ship.mode === 'transit') return 'Kapal sedang dalam perjalanan.';
  if (bodyId === state.dockedAt) return 'Kapal sudah berada di sini.';
  const cost = travelCost(state, state.dockedAt, bodyId, timeSec);
  if (state.fuel < cost) return 'Bahan bakar tidak cukup (' + cost + ' dibutuhkan).';
  return null;
}

/** Start a jump. Assumes travelBlocked returned null. */
function startTravel(state, bodyId, timeSec) {
  const cost = travelCost(state, state.dockedAt, bodyId, timeSec);
  const fromBody = bodyById(state.dockedAt);
  const toBody = bodyById(bodyId);
  state.fuel -= cost;
  state.ship = { mode: 'transit', from: state.dockedAt, to: bodyId, t: 0, dur: 1.6 };
  state.dockedAt = null;
  state.selected = bodyId;
  addLog(state, 'Berangkat dari ' + fromBody.name + ' menuju ' + toBody.name + ' (−' + cost + ' bahan bakar).');
  sfx.thrust(state);
}

/** Finish a jump: dock, spend the sol, maybe roll a travel event. */
function arrive(state) {
  const ship = state.ship;
  const body = bodyById(ship.to);
  state.ship = { mode: 'docked', body: ship.to };
  state.dockedAt = ship.to;
  state.selected = ship.to;
  advanceSol(state, TRAVEL_SOLS);
  if (state.ending) return;
  addLog(state, 'Tiba di ' + body.name + '. ' + body.blurb);
  sfx.dock(state);
  if (state.rng.chance(TRAVEL_EVENT_CHANCE)) {
    triggerTravelEvent(state);
  }
  saveGame(state);
}

/** Roll and apply one travel event. */
function triggerTravelEvent(state) {
  const event = state.rng.weighted(TRAVEL_EVENTS);
  const delta = event.apply(state);
  applyDelta(state, delta);
  addLog(state, event.title + ': ' + event.text + ' ' + (delta.msg || ''));
  if (delta.hull && delta.hull < 0) sfx.alarm(state);
  else sfx.coin(state);
  if (state.hull <= 0 && !state.ending) finishCampaign(state, 'hull');
}

/** Scan the docked world: chart it, find survey data, reveal relic hints. */
function scanWorld(state) {
  const body = bodyById(state.dockedAt);
  if (!body || body.kind === 'station') return 'Tidak ada yang bisa dipindai di stasiun.';
  if (state.charted[body.id]) return body.name + ' sudah terpetakan.';
  state.charted[body.id] = true;
  state.data += 1;
  let msg = 'Peta ' + body.name + ' lengkap. +1 data survei (dijual 40 kredit).';
  if (body.relic && !state.relicFound[body.id]) {
    msg += ' Pemindai menangkap sinyal kuno — ada relik di sini.';
  }
  addLog(state, 'Pindai ' + body.name + ': ' + msg);
  sfx.coin(state);
  saveGame(state);
  return msg;
}

/** Mine the docked world for ore or fuel. */
function mineWorld(state) {
  const body = bodyById(state.dockedAt);
  if (!body || body.kind === 'station') return 'Tidak ada tambang di stasiun.';
  if (state.fuel < 5) return 'Butuh 5 bahan bakar untuk menjalankan bor.';
  const minedTimes = state.mined[body.id] || 0;
  if (minedTimes >= 3) return 'Deposit ' + body.name + ' sudah habis ditambang.';
  state.fuel -= 5;
  state.mined[body.id] = minedTimes + 1;
  const oreGain = body.ore > 0 ? state.rng.int(2, 2 + body.ore) : 0;
  const fuelGain = body.fuel > 0 ? state.rng.int(4, 4 + body.fuel * 2) : 0;
  let msg;
  if (oreGain > 0 && fuelGain > 0) {
    applyDelta(state, { ore: oreGain, fuel: fuelGain });
    msg = 'Tambang ' + body.name + ': +' + oreGain + ' bijih, +' + fuelGain + ' bahan bakar.';
  } else if (oreGain > 0) {
    applyDelta(state, { ore: oreGain });
    msg = 'Tambang ' + body.name + ': +' + oreGain + ' bijih.';
  } else if (fuelGain > 0) {
    applyDelta(state, { fuel: fuelGain });
    msg = 'Tambang ' + body.name + ': +' + fuelGain + ' bahan bakar.';
  } else {
    msg = 'Bor berputar kosong — deposit ' + body.name + ' sudah menipis.';
  }
  advanceSol(state, 1);
  if (!state.ending) addLog(state, msg);
  sfx.coin(state);
  saveGame(state);
  return msg;
}

/** Explore the docked world on foot: relics, finds, or hazards. */
function exploreWorld(state) {
  const body = bodyById(state.dockedAt);
  if (!body || body.kind === 'station') return 'Tidak ada yang bisa dijelajahi di stasiun.';
  if (state.fuel < 3) return 'Butuh 3 bahan bakar untuk tim darat.';
  state.fuel -= 3;
  const relicChance = RELIC_BASE_CHANCE + 0.15 * state.upgrades.pemindai;
  let msg;
  if (body.relic && !state.relicFound[body.id] && state.rng.chance(relicChance)) {
    const name = RELIC_NAMES[state.relics % RELIC_NAMES.length];
    state.relicFound[body.id] = true;
    state.relics += 1;
    state.relicsCollected.push(name + ' (' + body.name + ')');
    msg = 'RELİK DITEMUKAN: ' + name + ' di ' + body.name + '! (' + state.relics + '/' + RELIC_GOAL + ')';
    sfx.relic(state);
  } else if (state.rng.chance(EXPLORE_HAZARD_CHANCE)) {
    const dmg = Math.round(state.rng.int(6, 12) * (1 - 0.35 * state.upgrades.perisai));
    applyDelta(state, { hull: -dmg });
    msg = 'Jelajah ' + body.name + ': longsor / radiasi! Lambung −' + dmg + '.';
    sfx.alarm(state);
  } else {
    const found = state.rng.pick([
      { credits: 45, text: 'kapsul suplai lama berisi 45 kredit' },
      { ore: 3, text: 'urat bijih terbuka: +3 bijih' },
      { data: 1, text: 'tablet data kuno: +1 data survei' },
      { fuel: 8, text: 'kantong gas terperangkap: +8 bahan bakar' },
    ]);
    applyDelta(state, found);
    msg = 'Jelajah ' + body.name + ': ' + found.text + '.';
    sfx.coin(state);
  }
  advanceSol(state, 1);
  if (!state.ending) {
    addLog(state, msg);
    if (state.hull <= 0) finishCampaign(state, 'hull');
  }
  saveGame(state);
  return msg;
}

/** Sell all ore at the trading station. */
function sellOre(state) {
  if (state.ore <= 0) return 'Tidak ada bijih untuk dijual.';
  const earned = state.ore * PRICES.oreSell;
  addLog(state, 'Jual ' + state.ore + ' bijih di Stasiun Pelita: +' + earned + ' kredit.');
  state.credits += earned;
  state.ore = 0;
  sfx.coin(state);
  saveGame(state);
  return 'Terjual: +' + earned + ' kredit.';
}

/** Sell all survey data at the trading station. */
function sellData(state) {
  if (state.data <= 0) return 'Tidak ada data survei untuk dijual.';
  const earned = state.data * PRICES.scanData;
  addLog(state, 'Jual ' + state.data + ' data survei: +' + earned + ' kredit.');
  state.credits += earned;
  state.data = 0;
  sfx.coin(state);
  saveGame(state);
  return 'Terjual: +' + earned + ' kredit.';
}

/** Buy as much fuel as fits (and as the wallet allows). */
function buyFuel(state, amount) {
  const space = state.fuelMax - state.fuel;
  const want = Math.min(amount, space);
  if (want <= 0) return 'Tangki sudah penuh.';
  const afford = Math.floor(state.credits / PRICES.fuelBuy);
  const buy = Math.min(want, afford);
  if (buy <= 0) return 'Kredit tidak cukup untuk membeli bahan bakar.';
  state.credits -= buy * PRICES.fuelBuy;
  state.fuel += buy;
  addLog(state, 'Beli ' + buy + ' bahan bakar: −' + buy * PRICES.fuelBuy + ' kredit.');
  sfx.coin(state);
  saveGame(state);
  return 'Tangki terisi +' + buy + '.';
}

/** Repair hull at the trading station. */
function repairHull(state) {
  if (state.hull >= 100) return 'Lambung sudah utuh.';
  const missing = 100 - state.hull;
  const afford = Math.floor(state.credits / PRICES.hullRepair);
  const fix = Math.min(missing, afford);
  if (fix <= 0) return 'Kredit tidak cukup untuk perbaikan.';
  state.credits -= fix * PRICES.hullRepair;
  state.hull += fix;
  addLog(state, 'Perbaiki lambung +' + fix + '%: −' + fix * PRICES.hullRepair + ' kredit.');
  sfx.coin(state);
  saveGame(state);
  return 'Lambung diperbaiki +' + fix + '%.';
}

/** Buy one level of an upgrade at the shipyard station. */
function buyUpgrade(state, upgradeId) {
  const upg = UPGRADES.find((u) => u.id === upgradeId);
  if (!upg) return 'Suku cadang tidak dikenal.';
  const level = state.upgrades[upgradeId];
  if (level >= upg.max) return upg.name + ' sudah di tingkat maksimum.';
  const cost = upg.costs[level];
  if (state.credits < cost) return 'Butuh ' + cost + ' kredit untuk ' + upg.name + ' Tk.' + (level + 1) + '.';
  state.credits -= cost;
  state.upgrades[upgradeId] = level + 1;
  addLog(state, 'Pasang ' + upg.name + ' Tk.' + (level + 1) + ' di Stasiun Cakrawala: −' + cost + ' kredit.');
  sfx.coin(state);
  saveGame(state);
  return upg.name + ' kini Tk.' + (level + 1) + '.';
}

/** Rest one sol at the docked station: small hull patch, time passes. */
function restAtStation(state) {
  advanceSol(state, 1);
  if (state.ending) return 'Ekspedisi berakhir.';
  applyDelta(state, { hull: 4 });
  addLog(state, 'Istirahat di stasiun. Kru memperbaiki lambung (+4%) selagi Sol berganti.');
  saveGame(state);
  return 'Istirahat selesai. Lambung +4%.';
}
