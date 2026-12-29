// Voedingswaarden per 100 g: [kcal, eiwit, koolhydraten, vet]. Afgeronde gemiddelden, geen merkwaarden.
// unit: gewicht van één stuk; zulke ingrediënten worden op hele stuks afgerond.
const F = (name, n, group, unit) => ({ name, n, group, unit });
export const FOODS = {
  haver: F('havermout', [370, 13, 59, 7], 'Droog'),
  muesli: F('muesli', [380, 10, 62, 8], 'Droog'),
  melk: F('volle melk', [64, 3.3, 4.7, 3.6], 'Zuivel'),
  choco: F('chocolademelk', [75, 3.4, 10, 2], 'Zuivel'),
  skyr: F('skyr', [63, 11, 4, 0.2], 'Zuivel'),
  plattekaas: F('halfvolle platte kaas', [75, 8, 4, 3], 'Zuivel'),
  cottage: F('cottage cheese', [100, 12, 2.5, 4.5], 'Zuivel'),
  kaas: F('jonge kaas', [370, 25, 0, 30], 'Zuivel'),
  feta: F('feta', [265, 16, 1, 21], 'Zuivel'),
  ei: F('eieren', [140, 12.5, 1, 10], 'Zuivel', 55),
  brood: F('volkorenbrood', [240, 10, 41, 3], 'Brood', 35),
  wrap: F('volkoren wraps', [310, 8, 52, 7], 'Brood', 60),
  banaan: F('bananen', [90, 1.1, 20, 0.3], 'Groente & fruit', 120),
  appel: F('appels', [54, 0.3, 12, 0.2], 'Groente & fruit', 150),
  bessen: F('diepvriesfruit', [45, 1, 9, 0.3], 'Diepvries'),
  avocado: F('avocado', [180, 2, 2, 17], 'Groente & fruit'),
  tomaat: F('tomaten', [20, 0.9, 3, 0.2], 'Groente & fruit'),
  sla: F('voorgesneden slamix', [17, 1.3, 1.5, 0.3], 'Groente & fruit'),
  wok: F('diepvries wokgroenten', [40, 2, 6, 0.3], 'Diepvries'),
  broccoli: F('diepvries broccoli', [32, 3, 3, 0.4], 'Diepvries'),
  spinazie: F('diepvries spinazie', [25, 2.8, 1.5, 0.4], 'Diepvries'),
  pinda: F('pindakaas', [620, 25, 14, 50], 'Droog'),
  noten: F('gemengde noten', [620, 18, 12, 56], 'Droog'),
  rozijn: F('rozijnen', [305, 3, 70, 0.5], 'Droog'),
  honing: F('honing', [320, 0, 80, 0], 'Droog'),
  rijst: F('voorgekookte rijst', [150, 3.3, 31, 1.5], 'Droog'),
  pasta: F('volkoren pasta (droog)', [350, 13, 66, 2.3], 'Droog'),
  couscous: F('couscous (droog)', [360, 12.5, 70, 2], 'Droog'),
  gnocchi: F('gnocchi', [160, 4, 33, 0.5], 'Koeling'),
  krieltjes: F('voorgekookte krieltjes', [85, 2, 17, 0.5], 'Koeling'),
  kip: F('gegaarde kipreepjes', [120, 25, 1, 2], 'Vlees & vis'),
  kipbeleg: F('kipfilet (beleg)', [105, 21, 1.5, 1.5], 'Vlees & vis'),
  gehakt: F('mager rundsgehakt', [175, 20, 0, 10], 'Vlees & vis'),
  zalm: F('zalmfilet', [205, 20, 0, 14], 'Vlees & vis'),
  tonijn: F('tonijn in water', [110, 25, 0, 1], 'Droog'),
  hummus: F('hummus', [270, 7.5, 12, 20], 'Koeling'),
  pesto: F('pesto', [450, 5, 5, 45], 'Droog'),
  bonen: F('kidneybonen (blik)', [95, 6.5, 13, 0.6], 'Droog'),
  linzen: F('linzen (blik)', [110, 8, 16, 0.5], 'Droog'),
  mais: F('maïs (blik)', [85, 3, 15, 1.5], 'Droog'),
  passata: F('tomatensaus', [55, 1.5, 8, 1.8], 'Droog'),
  woksaus: F('woksaus', [110, 1.5, 24, 0.5], 'Droog'),
  olie: F('olijfolie', [884, 0, 0, 100], 'Droog'),
};

const M = (name, min, how, items) => ({ name, min, how, items });
export const SLOTS = [
  { id: 'ontbijt', label: 'Ontbijt', time: '08:00' },
  { id: 'snack1', label: 'Tussendoor', time: '10:30' },
  { id: 'lunch', label: 'Lunch', time: '12:30' },
  { id: 'snack2', label: 'Tussendoor', time: '16:00' },
  { id: 'diner', label: 'Avondeten', time: '19:00' },
  { id: 'avond', label: 'Voor het slapen', time: '21:30' },
];
export const MEALS = {
  ontbijt: [
    M('Overnight oats met banaan en pindakaas', 3, 'Meng alles de avond ervoor in een bokaal en zet in de koelkast.', { haver: 80, melk: 250, skyr: 100, banaan: 120, pinda: 20 }),
    M('Boterhammen met ei en kaas', 7, 'Bak de eieren en leg ze met de kaas op het brood.', { brood: 105, ei: 110, kaas: 30, olie: 5, melk: 250 }),
    M('Skyr met muesli en rood fruit', 2, 'Laat het fruit ’s nachts ontdooien en meng.', { skyr: 250, muesli: 90, bessen: 100, noten: 20 }),
    M('Drinkontbijt', 3, 'Alles in de blender. Handig als je ’s morgens weinig honger hebt.', { haver: 70, melk: 350, banaan: 120, skyr: 100, pinda: 20 }),
    M('Warme havermout met appel en rozijnen', 4, 'Drie minuten in de microgolf en roer de skyr erdoor.', { haver: 80, melk: 300, appel: 150, rozijn: 20, skyr: 100, noten: 15 }),
  ],
  snack1: [
    M('Banaan en noten', 0, 'Niets klaar te maken.', { banaan: 120, noten: 35 }),
    M('Boterhammen met pindakaas', 2, 'Smeren en klaar.', { brood: 70, pinda: 30 }),
    M('Platte kaas met muesli', 1, 'Mengen in een kom.', { plattekaas: 200, muesli: 45 }),
    M('Chocolademelk en een appel', 0, 'Niets klaar te maken.', { choco: 330, appel: 150 }),
  ],
  lunch: [
    M('Wraps met kip en hummus', 5, 'Beleg de wraps, voeg sla toe en rol op.', { wrap: 120, kip: 120, hummus: 50, sla: 50, tomaat: 80 }),
    M('Boterhammen met tonijn en avocado', 5, 'Prak de avocado en meng met de tonijn.', { brood: 140, tonijn: 110, avocado: 70, tomaat: 80 }),
    M('Rijstsalade met kip en maïs', 4, 'Meng koud. Je kunt dit goed meenemen.', { rijst: 250, kip: 130, mais: 80, tomaat: 100, olie: 10 }),
    M('Boterhammen met kip en kaas', 3, 'Beleggen en klaar, met wat tomaat erbij.', { brood: 140, kipbeleg: 80, kaas: 40, tomaat: 100 }),
    M('Couscous met feta en linzen', 7, 'Giet kokend water op de couscous, wacht 5 minuten en meng.', { couscous: 80, feta: 50, linzen: 130, tomaat: 100, kip: 60 }),
  ],
  snack2: [
    M('Skyr met honing en noten', 1, 'Mengen in een kom.', { skyr: 200, honing: 20, noten: 30 }),
    M('Boterhammen met kip', 2, 'Beleggen en klaar.', { brood: 105, kipbeleg: 60, appel: 150 }),
    M('Melkshake met banaan', 3, 'Alles in de blender.', { melk: 350, banaan: 120, pinda: 15 }),
    M('Muesli met melk', 1, 'In een kom gieten.', { muesli: 60, melk: 250 }),
  ],
  // Elk avondgerecht komt twee dagen na elkaar: één keer koken, twee keer eten.
  diner: [
    M('Pasta met gehakt en spinazie', 15, 'Bak het gehakt, voeg saus en spinazie toe en meng met de pasta.', { pasta: 110, gehakt: 150, passata: 150, spinazie: 120 }),
    M('Kipwok met rijst', 8, 'Bak de groenten, voeg kip, saus en rijst toe.', { rijst: 280, kip: 160, wok: 220, woksaus: 50, olie: 10 }),
    M('Snelle chili met rijst', 12, 'Bak het gehakt en laat alles 8 minuten pruttelen.', { gehakt: 130, bonen: 120, mais: 60, passata: 150, rijst: 220 }),
    M('Zalm met krieltjes en broccoli', 15, 'Alles op één ovenplaat, 15 minuten op 200 °C. Kook broccoli apart als je die zachter wilt.', { zalm: 150, krieltjes: 350, broccoli: 200, olie: 8 }),
    M('Gnocchi met kip en pesto', 8, 'Bak de gnocchi, voeg kip, spinazie en pesto toe.', { gnocchi: 330, kip: 140, pesto: 30, spinazie: 120 }),
    M('Burritobowl', 7, 'Warm alles op en stapel het in een kom.', { rijst: 260, kip: 130, bonen: 100, mais: 60, avocado: 60, tomaat: 100 }),
  ],
  avond: [
    M('Platte kaas met rood fruit', 1, 'Mengen in een kom.', { plattekaas: 250, bessen: 80, honing: 10 }),
    M('Cottage cheese op brood', 2, 'Smeren en klaar.', { cottage: 120, brood: 70 }),
    M('Skyr met muesli', 1, 'Mengen in een kom.', { skyr: 200, muesli: 35 }),
  ],
};

const X = (id, name, lo, hi, inc, cue, o = {}) => ({ id, name, lo, hi, inc, cue, ...o });
// inc: gewichtssprong in kg. unit 's' = seconden zonder gewicht.
export const WORKOUTS = {
  A: { name: 'Full body A', ex: [
    X('legpress', 'Leg press', 8, 12, 5, 'Voeten op schouderbreedte. Zak tot je knieën 90° zijn en strek ze niet volledig op slot.'),
    X('chestpress', 'Chest press (machine)', 8, 12, 2.5, 'Handvatten op borsthoogte, schouderbladen naar achter tegen de rugleuning.'),
    X('row', 'Seated cable row', 8, 12, 2.5, 'Rechte rug. Trek je ellebogen langs je lichaam naar achter.'),
    X('legcurl', 'Leg curl', 10, 15, 2.5, 'Buig gecontroleerd en laat in drie tellen zakken.'),
    X('lateral', 'Lateral raise (dumbbells)', 10, 15, 1, 'Licht gebogen armen, hef tot schouderhoogte zonder te zwaaien. Kilo’s per dumbbell.'),
    X('plank', 'Plank', 25, 60, 0, 'Span buik en billen aan en houd je lichaam in één rechte lijn.', { unit: 's' }),
  ] },
  B: { name: 'Full body B', ex: [
    X('goblet', 'Goblet squat', 8, 12, 2, 'Houd één dumbbell tegen je borst. Zak tussen je heupen, hielen op de grond.'),
    X('pulldown', 'Lat pulldown', 8, 12, 2.5, 'Trek de stang naar je bovenborst, borst vooruit.'),
    X('incline', 'Incline dumbbell press', 8, 12, 2, 'Bank op 30°. Laat de dumbbells tot naast je borst zakken. Kilo’s per dumbbell.'),
    X('rdl', 'Romanian deadlift (dumbbells)', 8, 12, 2, 'Duw je heupen naar achter met een rechte rug tot je rek voelt in je hamstrings. Kilo’s per dumbbell.'),
    X('curl', 'Biceps curl (dumbbells)', 10, 15, 1, 'Ellebogen tegen je zij. Kilo’s per dumbbell.'),
    X('pushdown', 'Triceps pushdown', 10, 15, 2.5, 'Ellebogen tegen je zij, strek volledig uit.'),
  ] },
};

// Vervangers voor dezelfde spiergroep. bw = zonder gewicht, draw = welke tekening.
export const ALTS = {
  legpress: [
    X('smith', 'Squat in de Smith machine', 8, 12, 2.5, 'Stang op je bovenrug, voeten iets naar voor. Zak rustig tot je dijen bijna evenwijdig zijn met de grond.', { draw: 'smith' }),
    X('split', 'Split squat (dumbbells)', 8, 12, 1, 'Grote stap, zak recht naar beneden. Tel de herhalingen per been, kilo’s per dumbbell.', { draw: 'split' })],
  chestpress: [
    X('bench', 'Dumbbell bench press', 8, 12, 2, 'Lig plat, laat de dumbbells tot naast je borst zakken en duw omhoog. Kilo’s per dumbbell.', { draw: 'bench' }),
    X('pushup', 'Push-up', 6, 20, 0, 'Lichaam in één rechte lijn. Te zwaar? Zet je handen op een bank.', { bw: true, draw: 'pushup' })],
  row: [
    X('dbrow', 'Dumbbell row met één arm', 8, 12, 2, 'Steun met je vrije hand op een bank en trek je elleboog naar je heup. Tel per arm.', { draw: 'dbrow' }),
    X('machrow', 'Roeimachine met borststeun', 8, 12, 2.5, 'Borst tegen het kussen, trek je ellebogen naar achter.', { draw: 'row' })],
  legcurl: [
    X('lyingcurl', 'Liggende leg curl', 10, 15, 2.5, 'Heupen in de bank gedrukt, hielen naar je billen.', { draw: 'lyingcurl' }),
    X('bridge', 'Glute bridge', 10, 20, 0, 'Duw vanuit je hielen je heupen omhoog en knijp je billen samen.', { bw: true, draw: 'bridge' })],
  lateral: [
    X('cablelat', 'Lateral raise (kabel)', 10, 15, 1.25, 'Kabel laag, hef opzij tot schouderhoogte. Tel per arm.', { draw: 'lateral' }),
    X('ohp', 'Shoulder press (machine)', 8, 12, 2.5, 'Rug tegen de leuning, duw recht omhoog. Niet doen bij schouderpijn.', { draw: 'ohp' })],
  plank: [
    X('kneeplank', 'Plank op je knieën', 25, 60, 0, 'Zoals een plank, met je knieën op de grond. Houd je rug recht.', { unit: 's', draw: 'kneeplank' }),
    X('deadbug', 'Dead bug', 6, 12, 0, 'Onderrug tegen de grond. Strek je arm en het andere been, wissel dan van kant. Tel per kant.', { bw: true, draw: 'deadbug' })],
  goblet: [
    X('boxsquat', 'Box squat met dumbbell', 8, 12, 2, 'Zak tot je de bank licht raakt en sta weer op. Zo ga je nooit te diep.', { draw: 'boxsquat' }),
    X('stepup', 'Step-up (dumbbells)', 8, 12, 1, 'Zet je hele voet op de bank en duw jezelf omhoog. Tel per been, kilo’s per dumbbell.', { draw: 'stepup' })],
  pulldown: [
    X('closepull', 'Lat pulldown, smalle greep', 8, 12, 2.5, 'Trek de greep naar je bovenborst, ellebogen langs je lichaam.', { draw: 'pulldown' }),
    X('straightarm', 'Straight-arm pulldown (kabel)', 10, 15, 2.5, 'Houd je armen bijna gestrekt en trek de stang naar je dijen.', { draw: 'straightarm' })],
  incline: [
    X('incmach', 'Incline chest press (machine)', 8, 12, 2.5, 'Schouderbladen tegen de leuning, duw schuin omhoog.', { draw: 'chestpress' }),
    X('pushup', 'Push-up', 6, 20, 0, 'Lichaam in één rechte lijn. Te zwaar? Zet je handen op een bank.', { bw: true, draw: 'pushup' })],
  rdl: [
    X('backext', 'Back extension', 8, 15, 0, 'Buig vanuit je heupen en kom omhoog tot je lichaam één lijn is, niet verder.', { bw: true, draw: 'backext' }),
    X('hipthrust', 'Hip thrust (machine)', 8, 12, 5, 'Duw je heupen omhoog tot je romp vlak is, kin naar je borst.', { draw: 'bridge' })],
  curl: [
    X('cablecurl', 'Biceps curl (kabel)', 10, 15, 1.25, 'Ellebogen stil tegen je zij.', { draw: 'curl' }),
    X('hammer', 'Hammer curl (dumbbells)', 10, 15, 1, 'Duimen naar boven, ellebogen stil. Kilo’s per dumbbell.', { draw: 'curl' })],
  pushdown: [
    X('rope', 'Triceps pushdown met touw', 10, 15, 1.25, 'Ellebogen stil, duw het touw onderaan uit elkaar.', { draw: 'pushdown' }),
    X('ohtri', 'Overhead triceps extension', 10, 15, 1, 'Eén dumbbell met twee handen achter je hoofd, strek je armen omhoog.', { draw: 'ohtri' })],
};
export const allEx = () => [...new Map([...Object.values(WORKOUTS).flatMap((w) => w.ex), ...Object.values(ALTS).flat()].map((e) => [e.id, e])).values()];

// Ruwe schattingen voor een gewone portie: [naam, kcal, eiwit in g].
export const QUICK = [
  ['Frietjes met snack', 1000, 25], ['Burger met frietjes', 1100, 40], ['Pizza', 950, 38], ['Pasta op restaurant', 850, 35], ['Durum of kebab', 900, 45],
  ['Sushi', 650, 30], ['Belegd broodje', 550, 25], ['Warme maaltijd thuis', 700, 35], ['Koek of gebak', 350, 5], ['Klein tussendoortje', 200, 5],
];
// Vlotte opties voor weken waarin veel eten moeilijk gaat.
export const LIQUID = { ontbijt: 'Drinkontbijt', snack2: 'Melkshake met banaan' };
