// Dragon Kite Regatta — data: 4 circuits, 48 named bends, 8 racers,
// 6 festival items, 4 kites, 32 feats. Everything scale-claimed lives here.
'use strict';

const CIRCUITS = [
  {
    id: 'lentera', name: 'Sungai Lentera', sub: 'Lantern River · gentle opener',
    sky: 0xaee6dd, fog: 0xcdf0e2, water: 0x1a9a8c, bank: 0x3f9e6e, accent: 0xe94f3d,
    biome: 'lantern noon', ground: 0x8fce8f, hill: 0x6fb98a, leaf: [0x2f8f57,0x57a773,0xe88bb0], sun: 0xfff1cf, sunPos: [90,130,50],
    points: [[0,-150],[70,-138],[118,-92],[104,-30],[128,34],[92,96],[30,132],[-42,124],[-104,84],[-126,16],[-98,-58],[-52,-122]],
    bends: ['Gerbang Lentera','Tikungan Perahu Kertas','Sikut Bambu Kuning','Belokan Pasar Malam','Jembatan Merah','Pusaran Kembang','Lengkung Genderang','Muara Kecil','Tikungan Layangan Putus','Sikut Penjaga Sungai','Belokan Fajar','Garis Festival'],
  },
  {
    id: 'bambu', name: 'Kanal Bambu', sub: 'Bamboo Canal · tight and twisty',
    sky: 0x9fd8b4, fog: 0xbfe3c8, water: 0x0e6e5c, bank: 0x1e6b3c, accent: 0xe8a13a,
    biome: 'bamboo shade', ground: 0x4d9a5f, hill: 0x2e7d4f, leaf: [0x14532d,0x2f8f57,0x7bc47f], sun: 0xeaffd0, sunPos: [40,150,20],
    points: [[0,-140],[58,-128],[44,-74],[96,-44],[70,6],[116,52],[62,104],[8,76],[-38,116],[-96,88],[-70,28],[-118,-18],[-76,-72],[-96,-122],[-40,-104]],
    bends: ['Mulut Kanal','Sikut Bambu Rapat','Belokan Rumpun','Tikungan Pancing','Jembatan Bambu','Lengkung Kabut','Pusaran Daun','Sikut Penebang','Belokan Sunyi','Tikungan Arus Balik','Lorong Hijau','Gerbang Bambu'],
  },
  {
    id: 'muara', name: 'Muara Naga', sub: 'Dragon Estuary · fast and wide',
    sky: 0xffb26b, fog: 0xffcf9e, water: 0x146b8a, bank: 0x7a7a3a, accent: 0xe84393,
    biome: 'estuary sunset', ground: 0xa8a05e, hill: 0x8a7a4a, leaf: [0x5a7a3a,0x8a9a4a,0xe86a4a], sun: 0xffd9a0, sunPos: [-140,55,60],
    points: [[0,-168],[96,-150],[158,-84],[132,-6],[168,66],[104,138],[16,158],[-78,136],[-150,78],[-128,-8],[-162,-84],[-84,-148]],
    bends: ['Mulut Naga','Tikungan Sisik Emas','Belokan Pasang','Sikut Ombak Kecil','Lengkung Karang','Pusaran Muara','Jembatan Pasang Surut','Belokan Nelayan','Tikungan Angin Laut','Sikut Perahu Layar','Lengkung Senja','Gerbang Muara'],
  },
  {
    id: 'kembang', name: 'Danau Kembang', sub: 'Blossom Lake · festival final',
    sky: 0xf9c6e0, fog: 0xf6d9ec, water: 0x5a6fd0, bank: 0x7ab87a, accent: 0x7b4fd0,
    biome: 'blossom dawn', ground: 0xa8d8a0, hill: 0x8ab8a8, leaf: [0xe88bb0,0xf2b8d0,0x57a773], sun: 0xffe3ec, sunPos: [120,80,-40],
    points: [[0,-146],[76,-120],[58,-58],[112,-22],[84,44],[126,96],[52,140],[-16,104],[-70,142],[-126,92],[-88,30],[-130,-34],[-78,-96],[-34,-128]],
    bends: ['Gerbang Kembang','Tikungan Kelopak','Belokan Teratai','Sikut Lebah','Lengkung Pelangi','Pusaran Bunga','Jembatan Kembang Api','Belokan Pengantin','Tikungan Hujan Kelopak','Sikut Danau Tenang','Lengkung Bulan','Garis Kembang'],
  },
];

const RACERS = [
  { name: 'YOU',   hull: 0xc73e2e, accent: 0xe84393, kite: 0xe84393, kite2: 0xffcf4d, skill: 1.0,  temper: 'the string-cutter' },
  { name: 'BIMO',  hull: 0xe8a13a, accent: 0xc73e2e, kite: 0x7b4fd0, kite2: 0x7fe0c3, skill: 0.985, temper: 'front-runner' },
  { name: 'RAKA',  hull: 0x2f7fd0, accent: 0xe94f3d, kite: 0x2f7fd0, kite2: 0xfff3d6, skill: 0.975, temper: 'aggressive cutter' },
  { name: 'SARI',  hull: 0x7b4fd0, accent: 0x7fe0c3, kite: 0xe94f3d, kite2: 0xffcf4d, skill: 0.965, temper: 'racing-line artist' },
  { name: 'DEWI',  hull: 0x2fa36b, accent: 0xffcf4d, kite: 0xffcf4d, kite2: 0xe84393, skill: 0.955, temper: 'wind reader' },
  { name: 'JOKO',  hull: 0xe94f3d, accent: 0x173f3a, kite: 0x173f3a, kite2: 0xffcf4d, skill: 0.945, temper: 'shortcut gambler' },
  { name: 'LALA',  hull: 0xe84393, accent: 0xfff3d6, kite: 0x7fe0c3, kite2: 0xe94f3d, skill: 0.935, temper: 'item hoarder' },
  { name: 'PAK RT',hull: 0x5b7a99, accent: 0xffcf4d, kite: 0xfff3d6, kite2: 0x2f7fd0, skill: 0.925, temper: 'never spins twice' },
];

const ITEMS = [
  { id: 'cutter', name: 'KITE CUTTER', hint: 'line up, cut their string!', color: '#e94f3d',
    desc: 'Sever the kite string of the racer ahead. They spin once, their boost becomes yours.' },
  { id: 'gust', name: 'WIND GUST', hint: 'instant boost', color: '#2f7fd0',
    desc: 'A festival gust fills your kite: strong boost for 2.5 seconds.' },
  { id: 'shield', name: 'LANTERN SHIELD', hint: 'blocks one hit', color: '#e8a13a',
    desc: 'A ring of lanterns guards your string. Blocks one cutter, ink or anchor.' },
  { id: 'drum', name: 'DRUM SURGE', hint: 'boost + brief guard', color: '#7b4fd0',
    desc: 'The drum crew surges: boost plus two seconds of guard.' },
  { id: 'ink', name: 'INK SPLASH', hint: 'slows the pack ahead', color: '#173f3a',
    desc: 'Squid ink over the racers just ahead: they slow and wobble.' },
  { id: 'anchor', name: 'ANCHOR DROP', hint: 'trap behind you', color: '#5b7a99',
    desc: 'Drop a festival anchor behind you. Whoever hits it spins once.' },
];

const KITES = [
  { id: 'gelasan', name: 'Gelasan Classic', speed: 3, grip: 3, tough: 3,
    desc: 'Balanced glass-coated string. The festival standard.' },
  { id: 'elang', name: 'Elang Swift', speed: 5, grip: 2, tough: 2,
    desc: 'Fastest pull in the sky, nervous in corners.' },
  { id: 'benteng', name: 'Benteng Guard', speed: 2, grip: 3, tough: 5,
    desc: 'Heavy frame. Cutters need two hits on your string.' },
  { id: 'sutra', name: 'Sutra Dancer', speed: 3, grip: 5, tough: 2,
    desc: 'Silk steering: drift charges twice as fast.' },
];

const FEATS = [
  ['first-cut','First Cut','Cut a rival kite string'],
  ['triple-cut','Triple Cutter','Cut 3 strings in one race'],
  ['boost-thief','Boost Thief','Steal boost while in last place'],
  ['photo-finish','Photo Finish','Win by less than one second'],
  ['podium','Festival Podium','Finish in the top 3'],
  ['champion','Regatta Champion','Win a race'],
  ['cup-winner','Cup Winner','Win the Festival Cup'],
  ['clean-race','Clean String','Finish without being cut'],
  ['comeback','Comeback Kite','Go from 8th to 1st in one race'],
  ['drift-spark','Drift Spark','Release a tier-1 drift boost'],
  ['drift-flame','Drift Flame','Release a tier-2 drift boost'],
  ['wind-rider','Wind Rider','Gain wind boost for a full lap'],
  ['shortcut','Canal Shortcut','Take the golden-buoy shortcut'],
  ['item-ace','Lantern Ace','Pick up 6 lanterns in one race'],
  ['shield-save','Shield Save','Block a hit with Lantern Shield'],
  ['anchor-hit','Anchor Trouble','Spin a rival with your anchor'],
  ['ink-master','Ink Master','Splash 2 racers with one ink'],
  ['start-boost','Drum Start','Nail the start boost'],
  ['lap-record','Lap Record','Set a lap under 32 seconds'],
  ['all-circuits','Four Rivers','Race every circuit'],
  ['all-kites','Kite Collector','Race with every kite'],
  ['bend-reader','Bend Reader','Pass 12 named bends in a race'],
  ['close-call','Close Call','Survive a cutter with Benteng Guard'],
  ['spin-once','Spin Once','Recover from a spin and podium'],
  ['item-comeback','Lantern Comeback','Use a cutter from 7th or 8th'],
  ['gust-chain','Gust Chain','Chain gust into drift boost'],
  ['leader-lap','Leader Lap','Lead a whole lap'],
  ['last-lap','Last-Lap Cut','Cut a string on the final lap'],
  ['no-items','Bare Hands','Podium without using an item'],
  ['festival','Festival Regular','Finish 5 races'],
  ['century','Century','Reach 100 km/h'],
  ['string-master','String Master','Unlock 16 other feats'],
].map(([id, name, desc]) => ({ id, name, desc }));

const ITEM_ROWS_U = [0.16, 0.40, 0.64, 0.96];
const SHORTCUT_U = [0.53, 0.66];
// boost pads on the water: gold drum pads, drive over to surge
const BOOST_PADS = [
  { u: 0.08, lat: -3.4 }, { u: 0.28, lat: 3.4 }, { u: 0.47, lat: 0 },
  { u: 0.72, lat: -3.4 }, { u: 0.88, lat: 3.4 }, { u: 0.948, lat: 3.2 },
];
