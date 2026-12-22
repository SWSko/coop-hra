// Rýchla skúška bez siete: obaja automatickí hráči prejdú celý level.
import { chromium } from 'playwright-core'; import { readFileSync } from 'fs';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 480, height: 230 } });
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => /boot|rror/.test(m.text()) && console.log(m.text().slice(0, 500)));
await p.goto('http://localhost:5190/?test&noao'); await p.waitForFunction(() => window.__g, null, { timeout: 25000 }); await p.addScriptTag({ content: readFileSync(new URL('./bot.js', import.meta.url), 'utf8') });
console.log(await p.evaluate(async () => { document.querySelector('#solo').click(); document.querySelector('.who .g').click(); const g = window.__g; g.renderer.setAnimationLoop(null); g.bot = true; g.solo = false; const D = makeBot('d'), G = makeBot('g'); const log = []; let ds = '', gs = '', n = 0, a, c; 
  try { do { a = D.next(); c = G.next(); g.tick(1 / 60); n++; if (g.chars.d.stage !== ds) log.push((n / 60).toFixed(0) + 's D ' + (ds = g.chars.d.stage)); if (g.chars.g.stage !== gs) log.push((n / 60).toFixed(0) + 's G ' + (gs = g.chars.g.stage)); } while (!(a.done && c.done) && n < 60 * 500); for (let k = 0; k < 200; k++) g.tick(1 / 60); } catch (e) { log.push('CHYBA ' + e.message + ' W ' + JSON.stringify(g.W)); }
  return log.join('\n') + '\nvyhra ' + g.W.won + ' čas ' + g.W.time.toFixed(0) + ' pády pri hojdaní ' + g.chars.g.tries; }));
await b.close();
