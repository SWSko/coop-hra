// Osem levelov a minihry. Každý riadok je úsek a jeho nastavenie.
import { T } from './themes.js';
const F = { flip: 1 };
export const LEVELS = [
  { name: 'Dielňa', theme: T.dielna, story: 'Dve hračky zabudnuté v dielni sa chcú dostať domov. Cestu im stráži zošívačka Cvakoš.', end: 'Cvakoš zaspal a dvere do záhrady sú otvorené.', segs: [
    ['desk'], ['swing', { n: 3 }], ['climb'], ['lanes', { obs: ['w', 'f', 'l', 'f'] }], ['course', { n: 7, kinds: ['still', 'bob'] }], ['ride', { ev: ['s', 'j', 'h', 's', 'h', 'j', 's'] }], ['dark', { rooms: 3 }], ['tower', { n: 3 }], ['code', { rounds: 2 }], ['lanes', { obs: ['b', 'f', 'w', 'l'], ...F }], ['roll', { n: 1 }],
    ['boss', { model: 'cvakos', name: 'Cvakoš', hp: 4, attacks: ['hop', 'charge', 'volley'], alt: false }]] },
  { name: 'Záhrada', theme: T.zahrada, story: 'Tráva je tu vyššia ako dom. Drevko má striekačku, Gombička dáždnik, ktorý ju nesie vo vetre.', end: 'Slizoš sa schoval do ulity. Cez pootvorené okno vonia kuchyňa.', segs: [
    ['course', { n: 8, kinds: ['still', 'slide'] }], ['timed', { n: 4 }], ['wind', { n: 3 }], ['ride', { ev: ['j', 's', 'h', 'j', 's', 'j', 'h'] }], ['lanes', { obs: ['b', 'f', 'b', 'f', 'w'] }], ['roll', { n: 2 }], ['swing', { n: 4 }], ['tower', { n: 2 }], ['timed', { n: 5, ...F }], ['wind', { n: 4 }],
    ['boss', { model: 'slizos', name: 'Slizoš', hp: 4, attacks: ['volley', 'charge', 'sweep'] }]] },
  { name: 'Kuchyňa', theme: T.kuchyna, story: 'Horúca lyžica topí ľad, ľadová drží veci na mieste. A hriankovač má zlú náladu.', end: 'Chrumko vychladol a pustil vás k potrubiu do kúpeľne.', segs: [
    ['timed', { n: 5 }], ['lanes', { obs: ['b', 'l', 'f', 'b'], ...F }], ['climb'], ['roll', { n: 2 }], ['code', { rounds: 3 }], ['course', { n: 9, kinds: ['bob', 'fall', 'still'] }], ['ride', { ev: ['s', 's', 'h', 'j', 'h', 's', 'j'] }], ['swing', { n: 4, ...F }], ['tower', { n: 3 }],
    ['boss', { model: 'chrumko', name: 'Chrumko', hp: 5, attacks: ['rain', 'hop', 'volley'], mode: 'sh' }]] },
  { name: 'Kúpeľňa', theme: T.kupelna, story: 'Všade samá voda a pena. Bublifuk praská zátarasy, harpúna pritiahne, čo treba.', end: 'Žblnk odtiekol a zobral so sebou aj všetku vodu.', segs: [
    ['ride', { ev: ['j', 'j', 's', 'h', 's', 'j', 'h'] }], ['timed', { n: 5, ...F }], ['tower', { n: 3 }], ['lanes', { obs: ['f', 'l', 'f', 'b', 'w'] }], ['course', { n: 9, kinds: ['bob', 'slide'] }], ['code', { rounds: 3, ...F }], ['swing', { n: 5 }], ['roll', { n: 2, ...F }], ['ride', { ev: ['s', 'h', 'j', 's', 'h'], ...F }],
    ['boss', { model: 'zblnk', name: 'Žblnk', hp: 5, attacks: ['sweep', 'dive', 'volley'] }]] },
  { name: 'Práčovňa', theme: T.pracovna, story: 'Bielizeň visí ako opona a jeden kôš jazdí po šnúre. Práčka Žmýkala sa práve rozkrúca.', end: 'Žmýkala dožmýkala. Čerstvo voňaví idete ďalej.', segs: [
    ['swing', { n: 4 }], ['lanes', { obs: ['l', 'f', 'b', 'w', 'f'], ...F }], ['climb', F], ['tower', { n: 3 }], ['ride', { ev: ['h', 's', 'j', 'h', 's', 's', 'j'] }], ['roll', { n: 2 }], ['timed', { n: 6 }], ['course', { n: 8, kinds: ['fall', 'bob'] }], ['dark', { rooms: 3 }],
    ['boss', { model: 'zmykala', name: 'Žmýkala', hp: 5, attacks: ['charge', 'sweep', 'rain'], mode: 'sh' }]] },
  { name: 'Knižnica', theme: T.kniznica, story: 'V knihách ožívajú príbehy. Atrament ich píše, guma maže a Knihožrút ich všetky chce zjesť.', end: 'Knihožrút má plné brucho a číta si rozprávku na dobrú noc.', segs: [
    ['climb'], ['code', { rounds: 3 }], ['course', { n: 9, kinds: ['slide', 'fall'] }], ['timed', { n: 6, ...F }], ['dark', { rooms: 3 }], ['lanes', { obs: ['w', 'b', 'f', 'l', 'f'] }], ['tower', { n: 3 }], ['swing', { n: 4, ...F }], ['ride', { ev: ['s', 'j', 'h', 'j', 's', 'h', 's'] }],
    ['boss', { model: 'knihozrut', name: 'Knihožrút', hp: 5, attacks: ['dive', 'rain', 'volley'] }]] },
  { name: 'Detská izba', theme: T.detska, story: 'Raj pre hračky, ale vládne tu kráľ Šaško. Kto sa mu nepáči, letí z krabice.', end: 'Šaško vám odovzdal korunu. Zostáva už len strecha.', segs: [
    ['ride', { ev: ['j', 's', 'j', 'h', 's', 'h', 'j', 's'] }], ['roll', { n: 3 }], ['lanes', { obs: ['f', 'b', 'l', 'f', 'b'], ...F }], ['swing', { n: 5 }], ['course', { n: 10, kinds: ['slide', 'bob', 'fall'] }], ['tower', { n: 4 }], ['code', { rounds: 4 }], ['timed', { n: 6 }],
    ['boss', { model: 'sasko', name: 'Kráľ Šaško', hp: 6, attacks: ['hop', 'sweep', 'dive', 'volley'], mode: 'sh' }]] },
  { name: 'Strecha v noci', theme: T.strecha, story: 'Domov je už na dohľad, hneď za komínmi. Havran Krak však nikoho nepustí.', end: 'Krak vás odniesol až k oknu. Gombička a Drevko sú konečne doma, spolu.', segs: [
    ['wind', { n: 4 }], ['swing', { n: 5 }], ['lanes', { obs: ['w', 'f', 'l', 'b', 'f'] }], ['timed', { n: 7 }], ['ride', { ev: ['s', 'j', 'h', 's', 'j', 'h', 's', 'h'] }], ['course', { n: 10, kinds: ['slide', 'fall', 'bob'] }], ['tower', { n: 3 }], ['roll', { n: 2, ...F }], ['wind', { n: 4, ...F }],
    ['boss', { model: 'krak', name: 'Krak', hp: 6, attacks: ['dive', 'charge', 'rain', 'sweep', 'volley'] }]] },
];
export const GAMES = [
  { name: 'Zber gombíkov', need: 3, theme: T.detska, text: 'Kto za minútu nazbiera viac', segs: [['arena', { mode: 'collect' }]] },
  { name: 'Vybíjaná', need: 8, theme: T.kupelna, text: 'Kto dlhšie vydrží uhýbať', segs: [['arena', { mode: 'dodge' }]] },
  { name: 'Preteky', need: 15, theme: T.dielna, text: 'Kto bude prvý v cieli', segs: [['course', { n: 9, kinds: ['still', 'bob', 'slide'] }], ['roll', { n: 1, race: 1 }], ['course', { n: 9, kinds: ['fall', 'slide'] }], ['finish']] },
];
export const defOf = (i) => (i >= 100 ? GAMES[i - 100] : LEVELS[i]);
