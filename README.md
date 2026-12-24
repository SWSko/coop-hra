# Gombička a Drevko

Kooperatívna 3D hra pre dva telefóny (Three.js, WebRTC cez PeerJS).

- `npm run dev` spustí hru aj pre telefóny v rovnakej Wi-Fi (port 5173, v Claude 5190)
- Hra: https://swsko.github.io/coop-hra/ (zverejní sa sama po každom nahratí do `main`)
- `npm run build` pripraví `dist/` na nahratie na ľubovoľný statický hosting s HTTPS
- Počítač: WASD, medzerník skok, E schopnosť, F srdiečko, Q prepnutie (sólo)
- Pätnásť levelov, každý má desať vlastných úloh a vlastný záver: `src/l1*.js` až `src/l15*.js`, zoznam v `src/levels.js`, spoločné kamene úloh v `src/u.js` a `src/stol.js`
- Prostredia (`src/themes*.js`), scénky (`src/cine.js`), minihry (`src/minis.js`), obchod a ukladanie postupu v telefóne (`src/save.js`)
- Po každej zmene obsahu zvýšte `VER` v `src/main.js`; hra podľa nej upozorní na rôzne verzie v telefónoch
- Testy (treba bežiaci server na porte 5190, púšťajte ich po jednom):
  - `node test/solve.mjs <level 0-14> [od] [po]`: automatickí hráči prejdú level
  - `node test/net.mjs <level> [od] [po] [vypadok]`: dvaja hráči cez internet
  - `node test/flow.mjs [1|2|3] [priečinok]`: uloženie, obchod, minihra | zdvihnutie, výhra | spoločný útok, Ťažká, náprstky
  - `node test/scena.mjs <priečinok> <level>`: scénky, `node test/chvila.mjs <priečinok> <level> <úsek> [sekundy]`: zábery z hry
  - `node test/look.mjs <priečinok> <level>`: zábery, `node test/perf.mjs <level>`: výkon, `node test/pamat.mjs`: pamäť
  - `node test/start.mjs [level…]`: štart a záchytné body, `node test/tris.mjs <level>`: zložitosť scény
  - `node test/bossy.mjs <priečinok> <level>`: boss zblízka, `node test/mini.mjs <priečinok> <100-105>`: minihra, `node test/ladi.mjs <level> [od] [sekundy]`: stopa hráčov
  - `node test/zavazie.mjs [level…]`: závažie v uličkách pustí hráča len s pomocou druhého
  - `node test/sam.mjs <level> <úseky…>`: hra pre jedného, `node test/viditelne.mjs [level…]`: skryté veci sú naozaj skryté
  - `node test/ostrost.mjs`: ostrosť obrazu po zaseknutí
  - `node test/touch.mjs <priečinok>`: dotyk, `node test/prod.mjs`: zostavená hra
