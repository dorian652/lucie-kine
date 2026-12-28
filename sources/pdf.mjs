// PDF de l'aspect du site sur PC (captures réelles, 1920 x 1080)
import { execSync } from 'child_process'; import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire('/usr/')(execSync('npm root -g').toString().trim() + '/playwright'); const T = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; fs.readFile('dist' + u, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }).listen(8128);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); await p.goto('http://localhost:8128/'); await p.waitForFunction('document.documentElement.classList.contains("trois")', null, { timeout: 120000 }); await p.addStyleTag({ content: 'html{scroll-behavior:auto!important}.commandes{display:none!important}' });
await p.evaluate(() => { window.__scene.fige = true; window.__scene.dpr = 1.5; window.__scene.taille(); });
const V = [['0', 2.6, 'salut'], ['640'], ['#mouvement', 2.5, 'genou'], ['.pas:0'], ['.pas:1'], ['.pas:2', 2.1], ['.pas:3'], ['.pas:4'], ['.pas:5', 3], ['#lucie'], ['.galerie-160'], ['#tarifs', 0, 'bim'], ['#rendez-vous'], ['#rendez-vous', 0, 'agenda'], ['#questions', 0, 'faq'], ['#contact', 2.2]]; let i = 0;
for (const [q, t = 2, x] of V) {
  await p.evaluate(([q, x]) => { if (x === 'genou') document.querySelector('.zones-liste [data-zone=genou]').click(); if (x === 'agenda') { document.querySelector('#t-age').click(); document.querySelector('#agenda .heures button:not([disabled])').click(); } if (x === 'bim') { document.querySelector('[name=lieu][value=domicile]').checked = true; document.querySelector('#nb').value = 12; document.querySelector('#nb').dispatchEvent(new Event('input', { bubbles: true })); } if (x === 'faq') document.querySelectorAll('.faq details')[3].open = true;
    let y; if (/^\d+$/.test(q)) y = +q; else { const m = q.match(/^\.pas:(\d)/), k = q.match(/^(.*?)(-\d+)$/), e = m ? document.querySelectorAll('.pas')[+m[1]] : document.querySelector(k && !document.querySelector(q) ? k[1] : q), r = e.getBoundingClientRect(); y = r.top + scrollY + (m ? (r.height - innerHeight) / 2 : 0) + (k && !m && !document.querySelector(q) ? +k[2] : 0); } scrollTo(0, y); }, [q, x]);
  await p.waitForTimeout(500); await p.evaluate(([t, x]) => { const s = window.__scene; s.s = s.cible; s.exoK = 1; if (t) s.t = t; s.salutT = x === 'salut' ? s.t - 1 : -9; s.calme = true; s.zk = {}; }, [t, x]); await p.evaluate(() => { const s = window.__scene, f = s.cible; Object.defineProperty(s, 'cible', { get: () => f, set: () => {}, configurable: true }); Math.round_ = Math.round; const o = s.image; s.image = function () { this.s = f; this.maj(1); this.r.render(this.scene, this.cam); }; window.__o = o; }); await p.waitForTimeout(2600); await p.screenshot({ path: `test/pdf${String(i++).padStart(2, '0')}.png` }); await p.evaluate(() => { const s = window.__scene; delete s.image; const c = s.s; delete s.cible; s.cible = c; s.calme = false; });
}
await b.close(); srv.close(); execSync(`bl/bin/python -c "
from PIL import Image
import glob
I=[Image.open(f).convert('RGB') for f in sorted(glob.glob('test/pdf??.png'))]
I[0].save('Site-Lucie-Delhaye-version-PC.pdf',save_all=True,append_images=I[1:],resolution=144,quality=90)
c=Image.new('RGB',(1920,1080))
for i,a in enumerate(I): c.paste(a.resize((480,270),Image.LANCZOS),((i%4)*480,(i//4)*270))
c.save('test/planche.png')"`); console.log(i, 'pages', (fs.statSync('Site-Lucie-Delhaye-version-PC.pdf').size / 1048576).toFixed(1), 'Mo');
