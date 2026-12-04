// Senja Antariksa — game state: a fresh expedition, the captain's log,
// scoring, grades, and saving the campaign to the browser.
'use strict';

/** Build a brand-new expedition state. */
function newGame(seed) {
  const rng = makeRng(seed || (Date.now() % 2147483647));
  const state = {
    seed: seed || 0,
    sol: START_STATE.sol,
    credits: START_STATE.credits,
    fuel: START_STATE.fuel,
    fuelMax: START_STATE.fuelMax,
    ore: START_STATE.ore,
    oreMax: START_STATE.oreMax,
    relics: START_STATE.relics,
    hull: START_STATE.hull,
    data: START_STATE.data,
    dockedAt: START_STATE.dockedAt,
    upgrades: { mesin: 0, kargo: 0, pemindai: 0, perisai: 0 },
    // Per-body progress: charted, mined-out, relic found.
    charted: {},
    mined: {},
    relicFound: {},
    relicsCollected: [],
    log: [],
    // Ship position: { mode: 'docked' | 'transit', body, from, to, t, dur }
    ship: { mode: 'docked', body: 'pelita' },
    // Which overlay is open: null | 'title' | 'help' | 'trade' | 'upgrade' | 'end'
    overlay: 'title',
    // End-of-campaign summary, filled when the campaign closes.
    ending: null,
    muted: false,
    selected: 'pelita',
    rng,
  };
  addLog(state, 'Ekspedisi Senja berangkat dari Stasiun Pelita. 6 relik menanti di luar sana.');
  addLog(state, 'Peta bintang terbuka. Pilih sebuah dunia dan terbanglah.');
  return state;
}

/** Append a line to the captain's log, newest last, capped at 40 lines. */
function addLog(state, text) {
  state.log.push('Sol ' + state.sol + ' — ' + text);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

/** Current score: credits, ore value, relics, charted worlds, hull bonus. */
function computeScore(state) {
  const chartedCount = Object.keys(state.charted).length;
  return (
    state.credits +
    state.ore * PRICES.oreSell +
    state.relics * 600 +
    state.data * 40 +
    chartedCount * 150 +
    Math.max(0, state.hull) * 2
  );
}

/** Grade band for a final score. */
function gradeFor(score) {
  for (const band of GRADES) {
    if (score >= band.min) return band;
  }
  return GRADES[GRADES.length - 1];
}

/** Is the campaign over? Either the sols ran out or the hull gave way. */
function campaignOver(state) {
  return state.sol > CAMPAIGN_SOLS || state.hull <= 0;
}

/** Close the campaign and fill in the ending summary. */
function finishCampaign(state, reason) {
  const score = computeScore(state);
  const band = gradeFor(score);
  state.ending = {
    reason,
    score,
    grade: band.grade,
    title: band.title,
    relics: state.relics,
    charted: Object.keys(state.charted).length,
    worlds: BODIES.filter((b) => b.kind === 'planet').length,
    credits: state.credits,
    ore: state.ore,
    data: state.data,
    hull: Math.max(0, state.hull),
    relicsCollected: state.relicsCollected.slice(),
  };
  state.overlay = 'end';
  if (reason === 'hull') {
    addLog(state, 'Lambung kapal hancur. Ekspedisi berakhir di tengah kehampaan.');
  } else {
    addLog(state, 'Sol 30 berakhir. Ekspedisi Senja kembali ke pelabuhan.');
  }
  saveGame(state);
}

/** Advance one sol; if the campaign ends, close it. */
function advanceSol(state, count) {
  state.sol += count || 1;
  if (state.sol > CAMPAIGN_SOLS && !state.ending) {
    finishCampaign(state, 'time');
  }
}

/** Apply a small bundle of resource changes and clamp everything legal. */
function applyDelta(state, delta) {
  if (delta.credits) state.credits = Math.max(0, state.credits + delta.credits);
  if (delta.fuel) state.fuel = Math.max(0, Math.min(state.fuelMax, state.fuel + delta.fuel));
  if (delta.ore) state.ore = Math.max(0, Math.min(state.oreMax, state.ore + delta.ore));
  if (delta.hull) state.hull = Math.max(0, Math.min(100, state.hull + delta.hull));
  if (delta.relics) state.relics += delta.relics;
  if (delta.data) state.data = Math.max(0, state.data + delta.data);
}

/** Persist the campaign (log and rng excluded) in localStorage. */
function saveGame(state) {
  try {
    const snap = {
      sol: state.sol, credits: state.credits, fuel: state.fuel, fuelMax: state.fuelMax,
      ore: state.ore, oreMax: state.oreMax, relics: state.relics, hull: state.hull,
      data: state.data, dockedAt: state.dockedAt, upgrades: state.upgrades,
      charted: state.charted, mined: state.mined, relicFound: state.relicFound,
      relicsCollected: state.relicsCollected, log: state.log, ending: state.ending,
    };
    localStorage.setItem('senja-antariksa-save', JSON.stringify(snap));
  } catch (err) {
    // Storage may be unavailable (private mode, file://) — the game plays on.
  }
}

/** Load a saved campaign, or null when there is none. */
function loadGame() {
  try {
    const raw = localStorage.getItem('senja-antariksa-save');
    if (!raw) return null;
    const snap = JSON.parse(raw);
    if (!snap || typeof snap.sol !== 'number') return null;
    const state = newGame(7);
    Object.assign(state, snap);
    state.ship = { mode: 'docked', body: snap.dockedAt || 'pelita' };
    state.overlay = snap.ending ? 'end' : null;
    state.selected = snap.dockedAt || 'pelita';
    return state;
  } catch (err) {
    return null;
  }
}

/** Wipe the saved campaign. */
function clearSave() {
  try {
    localStorage.removeItem('senja-antariksa-save');
  } catch (err) {
    // Nothing to wipe.
  }
}
