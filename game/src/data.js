// Dragon Kite Regatta — data: 12 circuits, 144 named bends, 8 racers,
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
  {
    id: 'pasar', name: 'Pasar Apung', sub: 'Floating Market · golden dawn',
    sky: 0xffe3a3, fog: 0xffe9c4, water: 0x2a8a7a, bank: 0x8a6a3a, accent: 0xe94f3d,
    biome: 'market dawn', ground: 0xc2a86a, hill: 0x9a8a5a, leaf: [0x8a6a3a,0xc27a3a,0x57a773], sun: 0xfff0c0, sunPos: [150,70,30],
    points: [[0,-132],[64,-120],[110,-70],[84,-14],[124,40],[78,92],[20,124],[-48,108],[-104,66],[-88,4],[-122,-52],[-60,-112]],
    bends: ['Gerbang Pasar','Tikungan Perahu Sayur','Sikut Tawar-Menawar','Belokan Buah Naga','Jembatan Timbangan','Pusaran Kopi','Lengkung Rempah','Muara Dagang','Tikungan Keranjang','Sikut Penjaga Pasar','Belokan Subuh','Garis Pasar Apung'],
  },
  {
    id: 'bakau', name: 'Hutan Bakau', sub: 'Mangrove Maze · dusk teal',
    sky: 0x7ab8a8, fog: 0x9ac8b8, water: 0x0e5a5e, bank: 0x2e5a44, accent: 0xffcf4d,
    biome: 'mangrove dusk', ground: 0x3a7a5a, hill: 0x2a5a44, leaf: [0x1e4a34,0x2e6b4a,0x6aa87a], sun: 0xd8f0d0, sunPos: [-60,110,-80],
    points: [[0,-146],[52,-104],[96,-118],[88,-52],[132,-8],[92,44],[118,102],[44,124],[-6,84],[-62,122],[-118,74],[-84,10],[-124,-44],[-70,-96],[-30,-128]],
    bends: ['Mulut Bakau','Sikut Akar','Belokan Kepiting','Tikungan Lumpur','Jembatan Akar','Pusaran Pasang','Lengkung Kunang','Sikut Burung Bangau','Belokan Senja Hijau','Tikungan Jaring','Lorong Bakau','Gerbang Hutan'],
  },
  {
    id: 'tanjung', name: 'Tanjung Ombak', sub: 'Wave Cape · sea turquoise',
    sky: 0xbfeef2, fog: 0xd8f4f2, water: 0x1493b8, bank: 0xe0d0a0, accent: 0x2f7fd0,
    biome: 'sea cape', ground: 0xd8c898, hill: 0x7ab8a8, leaf: [0x2f8f57,0xe8d8a0,0x57b8a8], sun: 0xffffff, sunPos: [80,160,90],
    points: [[0,-162],[88,-138],[150,-72],[118,0],[158,72],[92,140],[4,152],[-84,128],[-146,62],[-116,-16],[-152,-88],[-76,-146]],
    bends: ['Gerbang Tanjung','Tikungan Ombak Putih','Belokan Karang','Sikut Mercusuar','Lengkung Pasir','Pusaran Arus','Jembatan Nelayan','Belokan Angin Laut','Tikungan Perahu Layar','Sikut Bui Merah','Lengkung Horizon','Garis Tanjung'],
  },
  {
    id: 'teh', name: 'Kebun Teh', sub: 'Tea Hills · misty morning',
    sky: 0xd8ecd8, fog: 0xe4f2e0, water: 0x3a9a8a, bank: 0x4a8a4a, accent: 0xe88bb0,
    biome: 'tea mist', ground: 0x7ab87a, hill: 0x5a9a6a, leaf: [0x3a7a4a,0x7ac47f,0xe8b8c8], sun: 0xfff6dd, sunPos: [30,140,-60],
    points: [[0,-138],[70,-126],[52,-66],[104,-34],[76,22],[120,74],[58,122],[0,92],[-52,128],[-108,82],[-76,20],[-120,-30],[-84,-88],[-38,-118]],
    bends: ['Gerbang Kebun','Tikungan Pucuk Teh','Belokan Kabut','Sikut Pemetik','Jembatan Bambu Muda','Pusaran Embun','Lengkung Terasering','Muara Kecil Teh','Tikungan Keranjang Teh','Sikut Penjaga Kebun','Belokan Pagi','Garis Kebun Teh'],
  },
  {
    id: 'kotatua', name: 'Kanal Kota Tua', sub: 'Old Town Canal · violet dusk',
    sky: 0xc8a8e0, fog: 0xdcc4ec, water: 0x3a5a8a, bank: 0x6a5a7a, accent: 0xffcf4d,
    biome: 'old town dusk', ground: 0x8a7a9a, hill: 0x6a5a8a, leaf: [0x4a5a6a,0x7a6a9a,0xe8a13a], sun: 0xffe0b8, sunPos: [-120,60,40],
    points: [[0,-128],[62,-116],[104,-64],[80,-8],[118,44],[72,94],[14,122],[-50,104],[-102,60],[-84,-2],[-116,-54],[-56,-108]],
    bends: ['Gerbang Kota Tua','Tikungan Gudang Tua','Sikut Jembatan Angkat','Belokan Museum','Jembatan Merah Bata','Pusaran Kanal','Lengkung Lentera Gas','Muara Pelabuhan Tua','Tikungan Sepeda Ontel','Sikut Penjaga Kanal','Belokan Senja Ungu','Garis Kota Tua'],
  },
  {
    id: 'kawah', name: 'Kawah Belerang', sub: 'Sulfur Crater · yellow steam',
    sky: 0xf2e3a0, fog: 0xf6ecc0, water: 0x7ab84a, bank: 0xb8a84a, accent: 0xe86a2a,
    biome: 'sulfur steam', ground: 0xc8b86a, hill: 0xa89a5a, leaf: [0x8a9a4a,0xd8c86a,0xe86a2a], sun: 0xfff6c8, sunPos: [60,150,-30],
    points: [[0,-142],[66,-110],[48,-54],[102,-24],[74,32],[122,84],[52,130],[-14,96],[-68,134],[-122,84],[-88,22],[-128,-36],[-76,-92],[-32,-124]],
    bends: ['Gerbang Kawah','Tikungan Asap Kuning','Belokan Belerang','Sikut Penambang','Jembatan Uap','Pusaran Kawah','Lengkung Panas Bumi','Muara Asam','Tikungan Keranjang Belerang','Sikut Penjaga Kawah','Belokan Kabut Kuning','Garis Kawah'],
  },
  {
    id: 'pasirhitam', name: 'Pantai Pasir Hitam', sub: 'Black Sand Beach · slate sea',
    sky: 0xa8c8d8, fog: 0xc4dce8, water: 0x1a6a8a, bank: 0x3a3f44, accent: 0xe84393,
    biome: 'black sand', ground: 0x5a6068, hill: 0x4a5a5e, leaf: [0x2e6b4a,0x57a773,0xe88bb0], sun: 0xfff1cf, sunPos: [110,120,70],
    points: [[0,-156],[84,-132],[146,-66],[112,4],[152,74],[88,138],[0,148],[-82,124],[-142,56],[-110,-18],[-146,-84],[-72,-140]],
    bends: ['Gerbang Pasir Hitam','Tikungan Ombak Gelap','Belokan Batu Karang','Sikut Mercusuar Kecil','Lengkung Pasir Basah','Pusaran Arus Selatan','Jembatan Dermaga','Belokan Nelayan Pagi','Tikungan Perahu Cadik','Sikut Bui Hitam','Lengkung Horizon Kelabu','Garis Pasir Hitam'],
  },
  {
    id: 'terjun', name: 'Air Terjun Pelangi', sub: 'Rainbow Falls · mist spray',
    sky: 0xc4ecf2, fog: 0xe0f4f2, water: 0x2ab8a8, bank: 0x3f9e6e, accent: 0x7b4fd0,
    biome: 'rainbow mist', ground: 0x8fce8f, hill: 0x5aa87a, leaf: [0x2f8f57,0xe84393,0xffcf4d], sun: 0xffffff, sunPos: [-80,140,80],
    points: [[0,-148],[58,-120],[102,-124],[94,-58],[138,-12],[96,42],[124,100],[48,128],[-4,88],[-60,126],[-116,76],[-82,12],[-122,-46],[-68,-98],[-28,-130]],
    bends: ['Gerbang Terjun','Tikungan Kabut Air','Belokan Pelangi','Sikut Batu Licin','Jembatan Tali','Pusaran Kolam','Lengkung Percikan','Muara Jernih','Tikungan Daun Lebar','Sikut Penjaga Terjun','Belokan Embun Pagi','Garis Pelangi'],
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
  ['all-circuits','Twelve Rivers','Race every circuit'],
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
// track hazards, CTR-style disturbers in festival dress: exploding drum
// barrels (spin once), whirlpools (drag you sideways), and river crocs
// that swim across the racing line on a timer
const TRAPS = [
  { type: 'barrel', u: 0.21, lat: 0 }, { type: 'barrel', u: 0.58, lat: -3 },
  { type: 'barrel', u: 0.83, lat: 3 }, { type: 'barrel', u: 0.955, lat: -4.6 },
  { type: 'whirlpool', u: 0.34, lat: 2.6 }, { type: 'whirlpool', u: 0.68, lat: -2.6 },
  { type: 'croc', u: 0.45, lat: 0 }, { type: 'croc', u: 0.975, lat: 0 },
];
const BOOST_PADS = [
  { u: 0.08, lat: -3.4 }, { u: 0.28, lat: 3.4 }, { u: 0.47, lat: 0 },
  { u: 0.72, lat: -3.4 }, { u: 0.88, lat: 3.4 }, { u: 0.948, lat: 3.2 },
];
