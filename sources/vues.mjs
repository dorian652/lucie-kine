// Images fixes de la visite : attente avant la 3D, repli sans 3D, aperçu de partage
import { execSync } from 'child_process'; import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/usr/')(execSync('npm root -g').toString().trim() + '/playwright'); execSync('npx esbuild src/essai.js --bundle --outfile=test/essai.js --loader:.json=json --log-level=error');
const srv = http.createServer((q, r) => fs.readFile('.' + decodeURIComponent(q.url.split('?')[0]), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' }[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d); })).listen(8127);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); fs.mkdirSync('vues', { recursive: true });
const T = [2, 2.2, 2, 3, 2.1, 2, 2, 3, 2];
for (const [n, w, h] of [['l', 1600, 1000], ['p', 780, 1560]]) { const p = await b.newPage({ viewport: { width: w / 2, height: h / 2 }, deviceScaleFactor: 1 }); await p.goto('http://localhost:8127/test/essai.html?dpr=2'); await p.waitForFunction('window.pret'); for (let i = 0; i < 9; i++) { await p.evaluate(([i, t]) => { S.lettres.visible = false; voir(i, t); }, [i, T[i]]); const u = await p.evaluate(([i, t]) => { S.r.render(S.scene, S.cam); return S.canvas.toDataURL('image/png'); }, [i, T[i]]); fs.writeFileSync(`test/_${n}${i}.png`, Buffer.from(u.split(',')[1], 'base64')); } await p.close(); }
{ const p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto('http://localhost:8127/test/essai.html?dpr=1'); await p.waitForFunction('window.pret'); const u = await p.evaluate(() => { voir(0, 2, 'salut'); S.placerEnseigne({ x: 80, y: 120, w: 520 }); S.maj(0); S.r.render(S.scene, S.cam); return S.canvas.toDataURL('image/png'); }); fs.writeFileSync('test/_partage.png', Buffer.from(u.split(',')[1], 'base64')); }
await b.close(); srv.close(); execSync(`bl/bin/python -c "
from PIL import Image
for n in 'lp':
    for i in range(9): Image.open(f'test/_{n}{i}.png').convert('RGB').save(f'vues/{n}{i}.webp',quality=80,method=6)
Image.open('test/_partage.png').convert('RGB').save('vues/partage.jpg',quality=88)
"`);
