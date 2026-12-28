// Fabrique le site : dist/ (GitHub Pages) et fragment/ (page Claude). Usage : node build.mjs
import { build, transform } from 'esbuild'; import fs from 'fs'; import path from 'path';
const D = 'dist', A = D + '/assets'; fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(A + '/scene', { recursive: true }); for (const d of ['fonts', 'photos', 'vues']) fs.mkdirSync(`${A}/${d}`, { recursive: true });
const r = await build({ entryPoints: { app: 'src/app.js' }, bundle: true, splitting: true, format: 'esm', outdir: A, entryNames: '[name]-[hash]', chunkNames: '3d-[hash]', minify: true, target: 'es2021', metafile: true, legalComments: 'none', loader: { '.json': 'json' } });
const app = Object.keys(r.metafile.outputs).find((f) => /app-/.test(f)).replace(D + '/', '');
for (const f of ['cabinet.bin', 'lumiere.webp', 'reflets.hdr']) fs.copyFileSync('out/' + f, `${A}/scene/${f}`);
const F = 'node_modules/@fontsource-variable/'; fs.copyFileSync(F + 'jost/files/jost-latin-wght-normal.woff2', A + '/fonts/jost.woff2'); fs.copyFileSync(F + 'nunito-sans/files/nunito-sans-latin-wght-normal.woff2', A + '/fonts/nunito-sans.woff2'); fs.copyFileSync(F + 'jost/LICENSE', A + '/fonts/OFL-jost.txt'); fs.copyFileSync(F + 'nunito-sans/LICENSE', A + '/fonts/OFL-nunito-sans.txt');
for (const f of fs.readdirSync('photos').filter((f) => f.endsWith('.webp'))) fs.copyFileSync('photos/' + f, `${A}/photos/${f}`); if (fs.existsSync('vues')) for (const f of fs.readdirSync('vues')) fs.copyFileSync('vues/' + f, `${A}/vues/${f}`);
const e = JSON.parse(fs.readFileSync('out/enseigne.json')); const d = e.glyphes.map((g) => g.map((k) => k[0] + k.slice(1).map((v, i) => +(i % 2 ? e.y1 - v : v - e.x0).toFixed(1)).join(' ')).join('') + 'Z').join('');
const nom = `<svg viewBox="0 0 ${Math.round(e.x1 - e.x0)} ${e.y1 - e.y0}" aria-hidden="true"><path d="${d}"/></svg>`;
const base = 'assets/'; const sub = (s) => s.replaceAll('{{BASE}}', base).replace('{{NOM}}', nom);
const typo = (s) => s.replace(/ ([:;?!»€])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); // espaces insécables à la française
const css = (await transform(sub(fs.readFileSync('src/style.css', 'utf8')), { loader: 'css', minify: true })).code.trim(); const page = sub(typo(fs.readFileSync('src/page.html', 'utf8'))).trim();
const site = 'https://dorian652.github.io/lucie-kine/', titre = 'Lucie Delhaye, kinésithérapeute à Écaussinnes', desc = 'Kinésithérapeute conventionnée à Écaussinnes : kinésithérapie générale, rééducation périnéale, suivi avant et après la naissance. Au cabinet ou à domicile.';
const fav = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><radialGradient id="g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#E35A9A"/><stop offset=".55" stop-color="#A3195B"/><stop offset="1" stop-color="#6E0D3C"/></radialGradient></defs><circle cx="16" cy="16" r="15" fill="url(#g)"/></svg>');
const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'MedicalBusiness', name: 'Lucie Delhaye, kinésithérapeute', url: site, telephone: '+32476435054', medicalSpecialty: 'Physiotherapy', areaServed: 'Écaussinnes', image: site + base + 'vues/partage.jpg' });
fs.writeFileSync(D + '/index.html', `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<!-- Maquette : à retirer à la mise en ligne définitive, avec robots.txt -->
<meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${titre}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="#CFA598">
<meta property="og:type" content="website"><meta property="og:locale" content="fr_BE"><meta property="og:title" content="${titre}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${site}"><meta property="og:image" content="${site + base}vues/partage.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${fav}">
<link rel="preload" href="${base}fonts/jost.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${base}vues/l0.webp" as="image" media="(min-aspect-ratio:95/100)"><link rel="preload" href="${base}vues/p0.webp" as="image" media="(max-aspect-ratio:95/100)">
<style>${css}</style>
<script>window.__BASE__=${JSON.stringify(base)}</script>
<script type="application/ld+json">${ld}</script>
</head>
<body>
${page}
<script type="module" src="${app}"></script>
</body>
</html>
`);
fs.writeFileSync(D + '/robots.txt', 'User-agent: *\nDisallow: /\n'); fs.writeFileSync(D + '/.nojekyll', '');
fs.mkdirSync('fragment', { recursive: true }); fs.writeFileSync('fragment/index.html', `<title>Lucie Delhaye, kinésithérapeute</title>\n<style>:root{padding:0!important}${css}</style>\n<script>window.__BASE__=${JSON.stringify(base)}</script>\n${page}\n<script type="module" src="${app}"></script>\n`);
let tot = 0; const w = (p) => fs.readdirSync(p, { withFileTypes: true }).forEach((f) => { const q = path.join(p, f.name); if (f.isDirectory()) w(q); else { const s = fs.statSync(q).size; tot += s; if (/\.(js|html|woff2|bin|hdr)$|lumiere/.test(q)) console.log((s / 1024).toFixed(0).padStart(6), 'Ko', q); } }); w(D); console.log('total', (tot / 1048576).toFixed(2), 'Mo');
