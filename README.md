# Gombička a Drevko

Kooperatívna 3D hra pre dva telefóny (Three.js, WebRTC cez PeerJS).

- `npm run dev` spustí hru aj pre telefóny v rovnakej Wi-Fi (port 5173, v Claude 5190)
- `npm run build` pripraví `dist/` na nahratie na ľubovoľný statický hosting s HTTPS
- Počítač: WASD, medzerník skok, E schopnosť, F srdiečko, Q prepnutie (sólo)
- Testy (treba bežiaci server na porte 5190): `node test/solve.mjs`, `node test/net.mjs`, `node test/restart.mjs`
