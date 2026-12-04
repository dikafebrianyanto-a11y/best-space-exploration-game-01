// Senja Antariksa — configuration: the Senja star system, its worlds,
// ship upgrades, prices and the events that can happen out there.
// Every name, colour and number below is original to this game.
'use strict';

/** Canvas the game lays itself out for; the page scales it to the window. */
const VIEW_W = 1280;
const VIEW_H = 800;

/** Campaign length in sols. */
const CAMPAIGN_SOLS = 30;
/** Relics needed to call the expedition a triumph. */
const RELIC_GOAL = 6;

/** Layout of the play screen, in VIEW_W x VIEW_H space. */
const LAYOUT = {
  hudH: 56,
  map: { x: 16, y: 64, w: 888, h: 496 },
  log: { x: 16, y: 568, w: 888, h: 224 },
  panel: { x: 920, y: 64, w: 344, h: 728 },
  star: { x: 460, y: 312 },
};

/** The star at the middle of the map. */
const STAR = { name: 'Senja', color: '#ffb347', core: '#ffe9a8', radius: 34 };

/**
 * Every body worth reaching. orbit = distance from the star in px,
 * angle = starting angle in radians, speed = radians per second of drift,
 * size = drawn radius, yields = what a mining run brings home,
 * relic = whether an ancient relic can be found here.
 */
const BODIES = [
  {
    id: 'merapi', name: 'Merapi', kind: 'planet', sub: 'Dunia vulkanik',
    orbit: 72, angle: 0.6, speed: 0.020, size: 13,
    colors: ['#ff6b35', '#7a1f0d', '#ffb347'],
    ore: 3, fuel: 0, relic: false,
    blurb: 'Lautan lava dan basal hitam. Bijih logam menumpuk di dataran beku.',
  },
  {
    id: 'samudra', name: 'Samudra', kind: 'planet', sub: 'Dunia samudra',
    orbit: 104, angle: 2.4, speed: 0.015, size: 15,
    colors: ['#2b9fd8', '#0b3d66', '#7dd3fc'],
    ore: 0, fuel: 3, relic: false,
    blurb: 'Satu samudra tanpa daratan. Hidrogen mudah disuling dari uapnya.',
  },
  {
    id: 'pelita', name: 'Stasiun Pelita', kind: 'station', sub: 'Pelabuhan dagang',
    orbit: 128, angle: 4.2, speed: 0.010, size: 12,
    colors: ['#f5c542', '#8a6d1b', '#fff3b0'],
    ore: 0, fuel: 0, relic: false, trade: true,
    blurb: 'Pasar terapung sistem Senja. Jual bijih, isi bahan bakar, perbaiki lambung.',
  },
  {
    id: 'rimba', name: 'Rimba', kind: 'planet', sub: 'Dunia hutan',
    orbit: 150, angle: 5.4, speed: 0.012, size: 17,
    colors: ['#34c759', '#0d5c2e', '#a7f3c7'],
    ore: 1, fuel: 1, relic: true,
    blurb: 'Kanopi hijau sejauh mata memandang. Sinyal kuno berdenyut dari bawah hutan.',
  },
  {
    id: 'pasir', name: 'Pasir', kind: 'planet', sub: 'Dunia gurun',
    orbit: 180, angle: 1.5, speed: 0.010, size: 14,
    colors: ['#e8b04b', '#8a5a1b', '#fde68a'],
    ore: 2, fuel: 0, relic: true,
    blurb: 'Bukit pasir dan reruntuhan. Para penjelajah lama meninggalkan jejak di sini.',
  },
  {
    id: 'cakrawala', name: 'Stasiun Cakrawala', kind: 'station', sub: 'Galangan & riset',
    orbit: 204, angle: 3.3, speed: 0.008, size: 12,
    colors: ['#c084fc', '#5b21b6', '#e9d5ff'],
    ore: 0, fuel: 0, relic: false, upgrade: true,
    blurb: 'Galangan orbital. Pasang mesin, kargo, pemindai dan perisai baru di sini.',
  },
  {
    id: 'es', name: 'Es', kind: 'planet', sub: 'Dunia es',
    orbit: 226, angle: 0.2, speed: 0.008, size: 14,
    colors: ['#bae6fd', '#155e75', '#ffffff'],
    ore: 1, fuel: 2, relic: false,
    blurb: 'Gletser setinggi gunung. Es airnya diolah jadi bahan bakar dan oksigen.',
  },
  {
    id: 'kabut', name: 'Kabut', kind: 'planet', sub: 'Raksasa gas',
    orbit: 250, angle: 4.9, speed: 0.006, size: 24,
    colors: ['#f59e0b', '#92400e', '#fcd34d'],
    ore: 0, fuel: 4, relic: false,
    blurb: 'Awan amonia berputar lambat. Tangki diisi dari atmosfer atasnya.',
  },
  {
    id: 'karang', name: 'Karang', kind: 'planet', sub: 'Sabuk karang',
    orbit: 272, angle: 2.9, speed: 0.007, size: 11,
    colors: ['#a8a29e', '#44403c', '#e7e5e4'],
    ore: 3, fuel: 0, relic: true,
    blurb: 'Pecahan batuan purba. Bijih murni — dan sesuatu yang terkubur di dalamnya.',
  },
];

/** Ship upgrades. Each has 3 levels; cost is per level, effect stacks. */
const UPGRADES = [
  {
    id: 'mesin', name: 'Mesin Ion', icon: '◈',
    desc: 'Bahan bakar perjalanan −15% per tingkat.',
    costs: [120, 220, 340], max: 3,
  },
  {
    id: 'kargo', name: 'Kargo Besar', icon: '▣',
    desc: 'Kapasitas bijih +20 per tingkat.',
    costs: [100, 190, 300], max: 3,
  },
  {
    id: 'pemindai', name: 'Pemindai Dalam', icon: '◎',
    desc: 'Peluang relik saat menjelajah +15% per tingkat.',
    costs: [140, 240, 360], max: 3,
  },
  {
    id: 'perisai', name: 'Perisai Magnet', icon: '⛨',
    desc: 'Kerusakan bahaya −35% per tingkat.',
    costs: [130, 230, 350], max: 3,
  },
];

/** Prices at the trading station, in credits. */
const PRICES = {
  oreSell: 12,      // per unit of ore sold
  fuelBuy: 8,       // per unit of fuel bought
  fuelSell: 4,      // per unit of fuel sold back
  hullRepair: 5,    // per point of hull restored
  scanData: 40,     // credits for selling one survey data set
};

/** Starting loadout of a fresh expedition. */
const START_STATE = {
  sol: 1,
  credits: 150,
  fuel: 60,
  fuelMax: 80,
  ore: 0,
  oreMax: 30,
  relics: 0,
  hull: 100,
  data: 0,
  dockedAt: 'pelita',
  upgrades: { mesin: 0, kargo: 0, pemindai: 0, perisai: 0 },
};

/** Travel fuel cost: base per pixel of distance, before engine discount. */
const FUEL_PER_PX = 0.055;
/** Minimum fuel any jump costs. */
const FUEL_MIN = 4;
/** Sols a jump takes. */
const TRAVEL_SOLS = 1;

/** Chance an event fires on arrival after a jump (0..1). */
const TRAVEL_EVENT_CHANCE = 0.28;
/** Chance an exploration run finds a relic, before scanner bonus. */
const RELIC_BASE_CHANCE = 0.22;
/** Chance an exploration run hits a hazard instead of a find. */
const EXPLORE_HAZARD_CHANCE = 0.22;

/** Travel events, rolled on arrival. weight = relative likelihood. */
const TRAVEL_EVENTS = [
  {
    id: 'derelict', weight: 3,
    title: 'Kapal karam',
    text: 'Bangkai kapal penambang melayang tanpa daya. Tim evakuasi membawa pulang muatannya.',
    apply: (s) => ({ credits: 60, ore: 4, msg: '+60 kredit, +4 bijih dari bangkai itu' }),
  },
  {
    id: 'storm', weight: 3,
    title: 'Badai surya',
    text: 'Gelombang partikel menghantam lambung. Perisai berderak menahan sengatannya.',
    apply: (s) => {
      const dmg = Math.round(12 * (1 - 0.35 * s.upgrades.perisai));
      return { hull: -dmg, msg: 'Badai surya: lambung −' + dmg };
    },
  },
  {
    id: 'trader', weight: 2,
    title: 'Pedagang keliling',
    text: 'Sebuah tongkang dagang menawar: bahan bakar murah, dibayar tunai.',
    apply: (s) => ({ fuel: 15, credits: -25, msg: 'Beli 15 bahan bakar seharga 25 kredit' }),
  },
  {
    id: 'asteroid', weight: 2,
    title: 'Hujan asteroid',
    text: 'Batu-batu kecil menghujani haluan. Untungnya hanya goresan di pelat luar.',
    apply: (s) => {
      const dmg = Math.round(8 * (1 - 0.35 * s.upgrades.perisai));
      return { hull: -dmg, ore: 2, msg: 'Hujan asteroid: lambung −' + dmg + ', +2 bijih dari pecahannya' };
    },
  },
];

/** Exploration finds on relic worlds that still hold one. */
const RELIC_NAMES = [
  'Piringan Bintang', 'Kompas Antik', 'Lentera Void',
  'Peta Rasi Hilang', 'Gelang Orbit', 'Kunci Gerbang',
];

/** Grade bands for the final score. */
const GRADES = [
  { min: 9000, grade: 'S', title: 'Legenda Senja' },
  { min: 7000, grade: 'A', title: 'Penjelajah Agung' },
  { min: 5000, grade: 'B', title: 'Penjelajah Andal' },
  { min: 3000, grade: 'C', title: 'Penjelajah Muda' },
  { min: 0, grade: 'D', title: 'Pemula Antariksa' },
];

/** Short help text shown on the title screen and the help panel. */
const HELP_LINES = [
  'Klik sebuah planet atau stasiun untuk terbang ke sana — perjalanan memakan bahan bakar dan 1 sol.',
  'Di planet: PINDAI untuk memetakan, TAMBANG untuk bijih, JELAJAHI untuk mencari relik dan data.',
  'Di stasiun: DAGANG untuk jual bijih dan isi bahan bakar, TINGKATKAN untuk memasang suku cadang.',
  'Kumpulkan 6 relik dan petakan semua dunia sebelum Sol 30 berakhir. Lambung 0% = ekspedisi tamat.',
  'Tombol: 1 Pindai · 2 Tambang · 3 Jelajahi · 4 Dagang · M suara · H bantuan',
];
