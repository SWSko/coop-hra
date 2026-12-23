// Levely a minihry. Každý riadok je úsek a jeho nastavenie.
import { T } from './themes.js';
import './themes2.js';
const F = { flip: 1 };
export const LEVELS = [
  { name: 'Dielňa', theme: T.dielna, story: 'Dve hračky zabudnuté v dielni sa chcú dostať domov. Cestu im stráži zošívačka Cvakoš.', end: 'Cvakoš zaspal a dvere do záhrady sú otvorené.', segs: [
    ['desk'], ['swing', { n: 3 }], ['climb'], ['lanes', { obs: ['w', 'f', 'l', 'f'] }], ['course', { n: 7, kinds: ['still', 'bob'] }], ['ride', { ev: ['s', 'j', 'h', 's', 'h', 'j', 's'] }], ['dark', { rooms: 3 }], ['tower', { n: 3 }], ['code', { rounds: 2 }], ['lanes', { obs: ['b', 'f', 'w', 'l'], ...F }], ['roll', { n: 1 }],
    ['chase', { ev: ['g', 'u', 's', 'g', 'h', 'u', 'g'] }], ['boss', { model: 'cvakos', p2: 'ring', name: 'Cvakoš', hp: 4, attacks: ['hop', 'charge', 'volley'], alt: false }]] },
  { name: 'Záhrada', theme: T.zahrada, story: 'Tráva je tu vyššia ako dom. Drevko má striekačku, Gombička dáždnik, ktorý ju nesie vo vetre.', end: 'Slizoš sa schoval do ulity. Cez pootvorené okno vonia kuchyňa.', segs: [
    ['course', { n: 8, kinds: ['still', 'slide'] }], ['timed', { n: 4 }], ['wind', { n: 3 }], ['ride', { ev: ['j', 's', 'h', 'j', 's', 'j', 'h'] }], ['lanes', { obs: ['b', 'f', 'b', 'f', 'w'] }], ['roll', { n: 2 }], ['swing', { n: 4 }], ['tower', { n: 2 }], ['timed', { n: 5, ...F }], ['wind', { n: 4 }],
    ['swarm', { style: 'slimak' }], ['boss', { model: 'slizos', p2: 'minis', mini: 'slimak', name: 'Slizoš', hp: 4, attacks: ['volley', 'charge', 'sweep'] }]] },
  { name: 'Kuchyňa', theme: T.kuchyna, story: 'Horúca lyžica topí ľad, ľadová drží veci na mieste. A hriankovač má zlú náladu.', end: 'Chrumko vychladol a pustil vás k potrubiu do kúpeľne.', segs: [
    ['timed', { n: 5 }], ['lanes', { obs: ['b', 'l', 'f', 'b'], ...F }], ['climb'], ['roll', { n: 2 }], ['code', { rounds: 3 }], ['course', { n: 9, kinds: ['bob', 'fall', 'still'] }], ['ride', { ev: ['s', 's', 'h', 'j', 'h', 's', 'j'] }], ['swing', { n: 4, ...F }], ['tower', { n: 3 }],
    ['bounce', { n: 8 }], ['boss', { model: 'chrumko', p2: 'line', name: 'Chrumko', hp: 5, attacks: ['rain', 'hop', 'volley'], mode: 'sh' }]] },
  { name: 'Kúpeľňa', theme: T.kupelna, story: 'Všade samá voda a pena. Bublifuk praská zátarasy, harpúna pritiahne, čo treba.', end: 'Žblnk odtiekol a zobral so sebou aj všetku vodu.', segs: [
    ['ride', { ev: ['j', 'j', 's', 'h', 's', 'j', 'h'] }], ['timed', { n: 5, ...F }], ['tower', { n: 3 }], ['lanes', { obs: ['f', 'l', 'f', 'b', 'w'] }], ['course', { n: 9, kinds: ['bob', 'slide'] }], ['code', { rounds: 3, ...F }], ['swing', { n: 5 }], ['roll', { n: 2, ...F }], ['ride', { ev: ['s', 'h', 'j', 's', 'h'], ...F }],
    ['swarm', { style: 'bublina', waves: [[4, 1], [5, 2], [5, 2]] }], ['boss', { model: 'zblnk', p2: 'pie', name: 'Žblnk', hp: 5, attacks: ['sweep', 'dive', 'volley'] }]] },
  { name: 'Práčovňa', theme: T.pracovna, story: 'Bielizeň visí ako opona a jeden kôš jazdí po šnúre. Práčka Žmýkala sa práve rozkrúca.', end: 'Žmýkala dožmýkala. Čerstvo voňaví idete ďalej.', segs: [
    ['swing', { n: 4 }], ['lanes', { obs: ['l', 'f', 'b', 'w', 'f'], ...F }], ['climb', F], ['tower', { n: 3 }], ['ride', { ev: ['h', 's', 'j', 'h', 's', 's', 'j'] }], ['roll', { n: 2 }], ['timed', { n: 6 }], ['course', { n: 8, kinds: ['fall', 'bob'] }], ['dark', { rooms: 3 }],
    ['chase', { ev: ['u', 'g', 'h', 's', 'g', 'u', 'h', 'g'] }], ['boss', { model: 'zmykala', p2: 'ring', name: 'Žmýkala', hp: 5, attacks: ['charge', 'sweep', 'rain'], mode: 'sh' }]] },
  { name: 'Knižnica', theme: T.kniznica, story: 'V knihách ožívajú príbehy. Atrament ich píše, guma maže a Knihožrút ich všetky chce zjesť.', end: 'Knihožrút má plné brucho a číta si rozprávku na dobrú noc.', segs: [
    ['climb'], ['code', { rounds: 3 }], ['course', { n: 9, kinds: ['slide', 'fall'] }], ['timed', { n: 6, ...F }], ['dark', { rooms: 3 }], ['lanes', { obs: ['w', 'b', 'f', 'l', 'f'] }], ['tower', { n: 3 }], ['swing', { n: 4, ...F }], ['ride', { ev: ['s', 'j', 'h', 'j', 's', 'h', 's'] }],
    ['swarm', { style: 'atrament', waves: [[4, 2], [5, 2], [6, 3]], ...F }], ['boss', { model: 'knihozrut', p2: 'line', name: 'Knihožrút', hp: 5, attacks: ['dive', 'rain', 'volley'] }]] },
  { name: 'Detská izba', theme: T.detska, story: 'Raj pre hračky, ale vládne tu kráľ Šaško. Kto sa mu nepáči, letí z krabice.', end: 'Šaško vám odovzdal korunu. Zostáva už len strecha.', segs: [
    ['ride', { ev: ['j', 's', 'j', 'h', 's', 'h', 'j', 's'] }], ['roll', { n: 3 }], ['lanes', { obs: ['f', 'b', 'l', 'f', 'b'], ...F }], ['swing', { n: 5 }], ['course', { n: 10, kinds: ['slide', 'bob', 'fall'] }], ['tower', { n: 4 }], ['code', { rounds: 4 }], ['timed', { n: 6 }],
    ['chase', { ev: ['g', 'h', 'u', 's', 'g', 'u', 's', 'h', 'g'], ...F }], ['boss', { model: 'sasko', p2: 'pie', name: 'Kráľ Šaško', hp: 6, attacks: ['hop', 'sweep', 'dive', 'volley'], mode: 'sh' }]] },
  { name: 'Strecha v noci', theme: T.strecha, story: 'Domov je už na dohľad, hneď za komínmi. Havran Krak však nikoho nepustí.', end: 'Krak vás odniesol až k oknu. Ste doma! Ale izba je prázdna. Rodina sa presťahovala a na hračky zabudla. Na povale možno ostala stopa.', segs: [
    ['wind', { n: 4 }], ['swing', { n: 5 }], ['lanes', { obs: ['w', 'f', 'l', 'b', 'f'] }], ['timed', { n: 7 }], ['ride', { ev: ['s', 'j', 'h', 's', 'j', 'h', 's', 'h'] }], ['course', { n: 10, kinds: ['slide', 'fall', 'bob'] }], ['tower', { n: 3 }], ['roll', { n: 2, ...F }], ['wind', { n: 4, ...F }],
    ['bounce', { n: 12 }], ['boss', { model: 'krak', p2: 'minis', mini: 'vrana', name: 'Krak', hp: 6, attacks: ['dive', 'charge', 'rain', 'sweep', 'volley'] }]] },
  { name: 'Povala', theme: T.povala, story: 'Na povale je tma a prach. Kto má baterku, svieti druhému na cestu. V rohu niekto pletie sieť.', end: 'Nitka rozmotala pavučinu a našla v nej pohľadnicu: Náš nový dom stojí za mestom, za snehom a za traťou.', segs: [
    ['light', { n: 6 }], ['lanes', { obs: ['l', 'f', 'w', 'b', 'f'] }], ['course', { n: 9, kinds: ['bob', 'still', 'fall'] }], ['dark', { rooms: 3 }], ['swing', { n: 4 }], ['light', { n: 8, ...F }], ['tower', { n: 3 }], ['code', { rounds: 3 }], ['light', { n: 9 }],
    ['swarm', { style: 'pavucik', waves: [[4, 1], [5, 2], [6, 2]], ...F }], ['boss', { model: 'pavucica', p2: 'line', name: 'Nitka', hp: 6, attacks: ['hop', 'volley', 'sweep', 'rain'] }]] },
  { name: 'Zasnežený dvor', theme: T.dvor, story: 'Vonku napadol sneh. Dole kopcom sa ide na saniach a riadiť ich musíte obaja naraz.', end: 'Mrzút sa roztopil od radosti. Spoza plota sa ozýva píšťala vláčika.', segs: [
    ['course', { n: 9, kinds: ['still', 'slide', 'bob'] }], ['sled', {}], ['lanes', { obs: ['w', 'b', 'f', 'l', 'f'], ...F }], ['timed', { n: 6 }], ['wind', { n: 4 }], ['climb'], ['sled', { ev: ['t', 'j', 's', 't', 't', 'j', 's', 't', 'j', 't', 't', 's', 't'], gap: 16, ...F }], ['roll', { n: 2 }], ['swing', { n: 5, ...F }],
    ['swarm', { style: 'sneh', waves: [[4, 1], [5, 2], [6, 3]] }], ['boss', { model: 'mrzut', tall: 1.4, p2: 'minis', mini: 'sneh', name: 'Mrzút', hp: 6, attacks: ['volley', 'rain', 'charge', 'sweep'], mode: 'sh' }]] },
  { name: 'Vláčik', theme: T.vlak, story: 'Naskočili ste na vlak do nového domova. Rušeň Fučko však čiernych pasažierov neznáša.', end: 'Fučko vychladol a sľúbil, že vás odvezie až na konečnú. Cesta domov pokračuje!', segs: [
    ['lanes', { obs: ['f', 'l', 'b', 'f', 'w'] }], ['train', {}], ['swing', { n: 4 }], ['course', { n: 10, rise: 0, kinds: ['slide', 'fall', 'still'] }], ['code', { rounds: 3, ...F }], ['train', { ev: ['L', 'low', 'sw', 'gate', 'R', 'low', 'sw', 'L', 'gate', 'low', 'R', 'sw'], ...F }], ['timed', { n: 6 }], ['ride', { ev: ['s', 'j', 'h', 'j', 's', 'h', 's', 'j'] }], ['roll', { n: 2, ...F }],
    ['swarm', { style: 'uhlik', waves: [[4, 2], [5, 2], [6, 3]], ...F }], ['boss', { model: 'fucko', p2: 'line', name: 'Fučko', hp: 7, attacks: ['charge', 'volley', 'sweep', 'rain'] }]] },
];
export const GAMES = [
  { name: 'Zber gombíkov', need: 3, theme: T.detska, text: 'Kto za minútu nazbiera viac', segs: [['arena', { mode: 'collect' }]] },
  { name: 'Vybíjaná', need: 8, theme: T.kupelna, text: 'Kto dlhšie vydrží uhýbať', segs: [['arena', { mode: 'dodge' }]] },
  { name: 'Preteky', need: 15, theme: T.dielna, text: 'Kto bude prvý v cieli', segs: [['course', { n: 9, kinds: ['still', 'bob', 'slide'] }], ['roll', { n: 1, race: 1 }], ['course', { n: 9, kinds: ['fall', 'slide'] }], ['finish']] },
];
export const defOf = (i) => (i >= 100 ? GAMES[i - 100] : LEVELS[i]);
