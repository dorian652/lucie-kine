const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const BASE = document.documentElement.dataset.base || window.__BASE__ || '';
const euro = (n) => n.toFixed(2).replace('.', ',') + '\u00a0€';
const fr = (s) => s.replace(/ ([:;?!»])/g, '\u00a0$1');
const doux = matchMedia('(prefers-reduced-motion:reduce)');

/* ---------- en-tête ---------- */
const tete = $('#tete'), menu = $('#menu'), bm = $('#bouton-menu');
const fermer = () => { menu.classList.remove('ouvert'); bm.setAttribute('aria-expanded', 'false'); };
bm.addEventListener('click', () => { const o = menu.classList.toggle('ouvert'); bm.setAttribute('aria-expanded', o); tete.classList.toggle('posee', o || scrollY > 40); });
menu.addEventListener('click', (e) => { if (e.target.closest('a')) fermer(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('ouvert')) { fermer(); bm.focus(); } });
const liens = $$('#menu a[href^="#"]').filter((a) => !a.classList.contains('btn')); const cibles = liens.map((a) => $(a.getAttribute('href'))); const horsMenu = [$('#rendez-vous'), $('#contact')];

/* ---------- zones du corps ---------- */
const ZONES = {
  nuque: ['Nuque', 'Torticolis, raideurs, tensions liées au travail sur écran, maux de tête qui partent du cou.'],
  epaule: ['Épaule', 'Tendinite, épaule qui se bloque, luxation, reprise du mouvement après une opération.'],
  coude: ['Coude et main', 'Tennis elbow, poignet douloureux, canal carpien, suites d\'une fracture ou d\'un plâtre.'],
  dos: ['Dos', 'Lumbago, sciatique, hernie discale, douleurs qui reviennent. On soulage, puis on renforce.'],
  bassin: ['Bassin', 'Périnée, fuites urinaires, douleurs du bassin, hanche raide ou opérée. C\'est ma spécialité.', '<a href="#naissance">Avant et après la naissance</a>'],
  genou: ['Genou', 'Entorse, ligaments, ménisque, arthrose, prothèse. Le mannequin fait des squats, un exercice classique.'],
  cheville: ['Cheville et pied', 'Entorse, tendon d\'Achille, plante du pied douloureuse, équilibre à retrouver.'],
};
const fiche = $('#zone-fiche'), accueilFiche = fiche.innerHTML, bz = $$('#zones button'); let zone = null, scene = null;
const past = $('#pastilles'); for (const z in ZONES) { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.dataset.zone = z; past.append(b); }
function choisir(z) {
  zone = z === zone ? null : z; bz.forEach((b) => b.setAttribute('aria-pressed', b.dataset.zone === zone)); $$('button', past).forEach((b) => b.classList.toggle('choisie', b.dataset.zone === zone));
  if (zone) { const [t, x, l] = ZONES[zone]; fiche.innerHTML = `<h3>${t}</h3><p>${fr(x)} <span class="conf">exemples à confirmer</span></p>${l ? `<p>${l}</p>` : ''}<p><a class="btn" href="#rendez-vous">Prendre rendez-vous</a></p>`; const b = bz.find((q) => q.dataset.zone === zone), li = b.parentElement; if (li.scrollWidth > li.clientWidth) li.scrollTo({ left: b.offsetLeft - (li.clientWidth - b.offsetWidth) / 2, behavior: doux.matches ? 'auto' : 'smooth' }); } else fiche.innerHTML = accueilFiche;
  scene?.choisir(zone);
}
[...bz, ...$$('button', past)].forEach((b) => b.addEventListener('click', () => choisir(b.dataset.zone)));

/* ---------- tarifs INAMI au 1er janvier 2027 (circulaire OA 2026/348) ---------- */
const T = {
  courante: { max: 18, cabinet: { h: 32.27, tm: [6.25, 2.5] }, domicile: { h: 35.5, tm: [6.25, 2.5], dep: [4.13, 4.13] }, note: 'Au-delà de 18 séances par an, le remboursement diminue.' },
  perinatale: { max: 9, cabinet: { h: 32.27, tm: [6.25, 2.5] }, domicile: { h: 35.5, tm: [6.25, 2.5], dep: null }, note: 'Neuf séances au maximum par grossesse.' },
  lourde: { max: 60, cabinet: { h: 32.27, tm: [3.88, 1.38] }, domicile: { h: 35.5, tm: [3.88, 1.38], dep: [3.09, 1.44] }, note: 'La liste E regroupe des maladies graves reconnues par l\'INAMI. L\'accord du médecin-conseil est nécessaire.' },
};
const nb = $('#nb');
function calculer() {
  const s = T[$('[name=soin]:checked').value], lieu = $('[name=lieu]:checked').value, k = $('#bim').checked ? 1 : 0, l = s[lieu]; nb.max = s.max; const n = Math.min(+nb.value, s.max); const DEP = 4.13;
  const dep = l.dep ? l.dep[k] : 0, vous = l.tm[k] + dep, tot = l.h + (l.dep ? DEP : 0), mut = tot - vous; $('#nb-val').textContent = n; nb.style.setProperty('--p', ((n - 1) / (s.max - 1)) * 100 + '%');
  $('#prix').textContent = euro(vous); $('#barre-vous').style.width = (vous / tot) * 100 + '%'; $('#leg-vous').textContent = fr('Vous : ') + euro(vous); $('#leg-mut').textContent = fr('Mutualité : ') + euro(mut);
  const L = [['Honoraire de la séance', euro(l.h)]]; if (l.dep) L.push(['Frais de déplacement', euro(DEP)], ['Dont à votre charge', `${euro(l.tm[k])} + ${euro(dep)}`]); L.push([n > 1 ? `Pour ${n} séances, vous payez` : 'Pour une séance, vous payez', euro(vous * n)]); $('#lignes').innerHTML = L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('#ticket-note').textContent = s.note + (lieu === 'domicile' && !l.dep ? ' Des frais de déplacement s\'ajoutent à domicile.' : '');
}
$('#tarifs').addEventListener('input', calculer); calculer();

/* ---------- demande de rendez-vous ---------- */
const form = $('#p-msg'); const liste = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ou ' + a[a.length - 1]);
let texte = '';
function message() {
  const f = new FormData(form), nom = (f.get('prenom') || '').trim(), m = f.get('motif'), j = f.getAll('jour'), t = f.getAll('moment');
  texte = `Bonjour Lucie, ${nom ? `je m'appelle ${nom} et ` : ''}je voudrais prendre rendez-vous ${f.get('ou')}${m ? ` pour ${m}` : ''}. ${j.length || t.length ? `Je suis disponible ${[liste(j.map((x) => 'le ' + x)), liste(t)].filter(Boolean).join(', ')}. ` : ''}Merci !`;
  $('#apercu').textContent = texte; const e = encodeURIComponent(texte); $('#env-sms').href = `sms:+32476435054?&body=${e}`; $('#env-mail').href = `mailto:lucie.delhaye@hotmail.com?subject=${encodeURIComponent('Demande de rendez-vous')}&body=${e}`;
}
form.addEventListener('input', message); form.addEventListener('submit', (e) => e.preventDefault()); message();
$('#copier').addEventListener('click', async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(texte); b.textContent = 'Texte copié'; } catch { const r = document.createRange(); r.selectNodeContents($('#apercu')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Texte sélectionné'; } setTimeout(() => { b.textContent = 'Copier le texte'; }, 2400); });
const onglets = $$('[role=tab]'); const onglet = (t, foc) => { onglets.forEach((o) => { const a = o === t; o.setAttribute('aria-selected', a); o.tabIndex = a ? 0 : -1; $('#' + o.getAttribute('aria-controls')).hidden = !a; }); if (foc) t.focus(); };
onglets.forEach((t, i) => { t.addEventListener('click', () => onglet(t)); t.addEventListener('keydown', (e) => { if (['ArrowRight', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); onglet(onglets[(i + 1) % 2], true); } }); });

/* ---------- agenda de démonstration ---------- */
(() => {
  const el = $('#agenda'), J = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'], JL = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], M = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const paques = (a) => { const c = Math.floor(a / 100), n = a % 19, k = Math.floor((c - 17) / 25); let i = c - Math.floor(c / 4) - Math.floor((c - k) / 3) + 19 * n + 15; i %= 30; i -= Math.floor(i / 28) * (1 - Math.floor(i / 28) * Math.floor(29 / (i + 1)) * Math.floor((21 - n) / 11)); let j = a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4); j %= 7; const l = i - j, m = 3 + Math.floor((l + 40) / 44); return new Date(a, m - 1, l + 28 - 31 * Math.floor(m / 4)); };
  const ferie = (d) => { if (['1/1', '1/5', '21/7', '15/8', '1/11', '11/11', '25/12'].includes(`${d.getDate()}/${d.getMonth() + 1}`)) return true; const p = paques(d.getFullYear()); return [1, 39, 50].some((n) => { const q = new Date(p); q.setDate(q.getDate() + n); return q.toDateString() === d.toDateString(); }); };
  const lundi = new Date(); lundi.setHours(0, 0, 0, 0); const jr = lundi.getDay(); lundi.setDate(lundi.getDate() + (jr === 0 ? 1 : jr === 6 ? 2 : 1 - jr)); const auj = new Date(); auj.setHours(23, 59, 0, 0);
  const heures = []; for (let h = 8.5; h <= 18; h += .5) if (h < 12 || h > 13) heures.push(h); const hh = (h) => `${Math.floor(h)}h${h % 1 ? '30' : '00'}`;
  const pris = (d, i) => (d.getDate() * 37 + d.getMonth() * 11 + i * 53) % 100 % 5 < 2 || (d.getDay() === 3 && heures[i] > 13);
  let sem = 0, jour = null, heure = null;
  const semaine = () => Array.from({ length: 5 }, (_, i) => { const d = new Date(lundi); d.setDate(d.getDate() + sem * 7 + i); return d; }); const libre = (d) => d > auj && !ferie(d);
  while (!semaine().some(libre)) sem++; const min = sem;
  function rendre(foc) {
    const s = semaine(); if (!jour || !s.some((d) => +d === +jour)) { jour = s.find(libre) || null; heure = null; }
    el.innerHTML = `<div class="agenda-nav"><span>${s[0].getDate()}${s[0].getMonth() !== s[4].getMonth() ? ' ' + M[s[0].getMonth()] : ''} au ${s[4].getDate()} ${M[s[4].getMonth()]} ${s[4].getFullYear()}</span><div><button type="button" data-s="-1" aria-label="Semaine précédente"${sem <= min ? ' disabled' : ''}>‹</button><button type="button" data-s="1" aria-label="Semaine suivante"${sem >= min + 4 ? ' disabled' : ''}>›</button></div></div>
      <div class="jours">${s.map((d) => `<button type="button" data-j="${+d}" aria-pressed="${jour && +d === +jour}"${libre(d) ? '' : ' disabled'} aria-label="${JL[d.getDay()]} ${d.getDate()} ${M[d.getMonth()]}">${J[d.getDay()]}<b>${d.getDate()}</b></button>`).join('')}</div>
      <div class="heures">${jour ? heures.map((h, i) => `<button type="button" data-h="${h}" aria-pressed="${heure === h}"${pris(jour, i) ? ' disabled' : ''}>${hh(h)}</button>`).join('') : '<p>Aucun créneau cette semaine.</p>'}</div>
      <div class="agenda-fin"><p>${heure ? `${JL[jour.getDay()][0].toUpperCase() + JL[jour.getDay()].slice(1)} ${jour.getDate()} ${M[jour.getMonth()]} à ${hh(heure)}` : 'Choisissez une heure.'}</p><button type="button" class="btn" data-ok${heure ? '' : ' disabled'}>Réserver ce créneau</button></div>`;
    if (foc) $(foc, el)?.focus();
  }
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.s) { sem += +d.s; jour = null; rendre(`[data-s="${d.s}"]:not([disabled])`); } else if (d.j) { jour = new Date(+d.j); heure = null; rendre(`[data-j="${d.j}"]`); } else if (d.h) { heure = +d.h; rendre(`[data-h="${d.h}"]`); }
    else if ('ok' in d) { el.innerHTML = `<h3 tabindex="-1">C'est noté pour le ${JL[jour.getDay()]} ${jour.getDate()} ${M[jour.getMonth()]} à ${hh(heure)}.</h3><p>Avec un vrai agenda, le patient recevrait une confirmation par e-mail, puis un rappel la veille. Ici, rien n'a été enregistré.</p><p><button type="button" class="btn clair" data-re>Choisir un autre créneau</button></p>`; $('h3', el).focus(); } else if ('re' in d) { heure = null; rendre('[aria-pressed=true]'); }
  });
  rendre();
})();

/* ---------- réglages de la maquette ---------- */
const CLE = 'maquette-lucie-v3'; let reg = {}; try { reg = JSON.parse(localStorage.getItem(CLE) || '{}') || {}; } catch { reg = {}; }
const maq = $('#maq'), mp = $('#maq-panneau'); maq.addEventListener('click', () => { mp.hidden = !mp.hidden; maq.setAttribute('aria-expanded', !mp.hidden); });
function regler(k, v) { if (k === 'conf') document.body.classList.toggle('sans-conf', !v); else if (k === 'trois') { if (v) lancer(); else arreter(); } else { $$(`[data-opt="${k}"]`).forEach((e) => { e.hidden = !v; }); if (k === 'agenda' && !v) onglet(onglets[0]); } mesurer(); }

/* ---------- la visite : défilement -> position dans la pièce ---------- */
let H = innerHeight, reperes = [], papier = [0, 0], portrait = false; const boite = $('#scene'), acc = $('#accueil-cadre'), accT = $('.accueil-texte'), rectNom = $('#nom');
const haut = (e) => e.getBoundingClientRect().top + scrollY;
function mesurer() {
  H = boite.clientHeight || innerHeight; portrait = innerWidth / H < .95; const r = [[0, 0], [H * .05, 0]], m = $('#mouvement'), mt = haut(m); r.push([mt - H * .02, 1], [mt + m.offsetHeight - H, 1]);
  for (const p of $$('.pas')) { const t = haut(p), h = p.offsetHeight, c = portrait ? t + h - H : t + h / 2 - H / 2, a = +p.dataset.arret; r.push([c - H * (portrait ? .22 : .16), a], [c + H * (portrait ? .10 : .20), a]); }
  const pa = $('.papier'); papier = [haut(pa), haut(pa) + pa.offsetHeight]; const ct = haut($('#contact')); r.push([ct - H, 7.38], [ct - H * .04, 8]);
  for (let i = 1; i < r.length; i++) r[i][0] = Math.max(r[i][0], r[i - 1][0] + 1); reperes = r;
}
const ou = (y) => { for (let i = 1; i < reperes.length; i++) if (y <= reperes[i][0]) { const [a, s] = reperes[i - 1], [b, t] = reperes[i]; return s + (t - s) * Math.max(0, (y - a) / (b - a)); } return 8; };
function entete() { tete.classList.toggle('posee', scrollY > 40 || menu.classList.contains('ouvert')); let k = -1; cibles.forEach((c, i) => { if (c && !c.hidden && c.getBoundingClientRect().top < H * .45) k = i; }); const rk = (e) => e.getBoundingClientRect().top; if (k >= 0) for (const e of horsMenu) if (rk(e) < H * .45 && rk(e) > rk(cibles[k])) k = -1; liens.forEach((l, i) => (i === k ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'))); }
addEventListener('scroll', entete, { passive: true });

/* ---------- 3D ---------- */
let boucle = 0, chargement = null; const pause = $('#pause'), ballon = $('#ballon'), poignee = $('#poignee');
const gl = () => { try { const c = document.createElement('canvas').getContext('webgl2'); return !!c; } catch { return false; } };
const economie = navigator.connection?.saveData;
function nomSurMur() { if (!scene) return; const t = acc.style.transform, u = rectNom.style.transform; acc.style.transform = rectNom.style.transform = 'none'; const q = rectNom.getBoundingClientRect(), c = $('.accueil .colle').getBoundingClientRect(); scene.placerEnseigne({ x: q.left, y: q.top - c.top, w: q.width, h: q.height }); acc.style.transform = t; rectNom.style.transform = u; }
function dimensions() { mesurer(); if (scene) { scene.taille(); nomSurMur(); if (boucle) { scene.maj(0); scene.r.render(scene.scene, scene.cam); } } }
async function lancer() {
  if (scene) { document.documentElement.classList.add('trois'); demarrer(); return; } if (chargement || !gl()) { if (!chargement) images(); return; }
  try {
    chargement = import('./scene/scene.js'); const { Scene } = await chargement; const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 800;
    const s = new Scene($('#toile'), { base: BASE + 'scene/', calme: doux.matches, mobile }); await s.charger(); scene = s; window.__scene = s; dimensions(); s.choisir(zone); s.s = s.cible = ou(scrollY); s.salutT = s.t + .5; if (!$('[data-cle=trois]').checked) return;
    s.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); arreter(); }); document.documentElement.classList.add('trois'); pause.hidden = false; pause.setAttribute('aria-pressed', doux.matches); demarrer();
  } catch (e) { console.warn('3D indisponible, images fixes utilisées', e); chargement = null; images(); }
}
function arreter() { cancelAnimationFrame(boucle); boucle = 0; document.documentElement.classList.remove('trois'); pause.hidden = true; ballon.hidden = true; past.hidden = true; acc.style.transform = accT.style.transform = ''; images(); }
function demarrer() { if (!boucle) { pause.hidden = false; boucle = requestAnimationFrame(image); } }
function image(now) {
  boucle = requestAnimationFrame(image); const y = scrollY; const cache = y >= papier[0] && y + H <= papier[1]; if (pause.hidden !== cache) pause.hidden = cache; if (cache || document.hidden) return;
  scene.cible = ou(y); scene.image(now); const s = scene.s;
  // le titre reste fixé au mur : il sort de l'écran avec lui
  if (s < 1.2) {
    const v = s < .002 && !scene.souris.x ? 0 : scene.decalageMur(), tr = (e, x, y) => { const t = Math.abs(x) + Math.abs(y) < .05 ? '' : `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)`; if (e.style.transform !== t) e.style.transform = t; };
    if (portrait) { tr(rectNom, v, 0); tr(accT, 0, Math.min(1, s * 5) * (accT.offsetHeight + 4)); tr(acc, 0, 0); } else { tr(acc, v, 0); tr(rectNom, 0, 0); tr(accT, 0, 0); }
    acc.style.visibility = s > .8 ? 'hidden' : '';
  }
  const b = s < .05; if (ballon.hidden === b) ballon.hidden = !b; if (b) { const q = scene.ecranBallon(); ballon.style.width = ballon.style.height = q.r * 2 + 'px'; ballon.style.transform = `translate(${q.x - q.r}px,${q.y - q.r}px)`; }
  const pz = s > .93 && s < 1.07; if (past.hidden === pz) past.hidden = !pz; if (pz) { const q = scene.pastilles(); for (const e of past.children) { const p = q[e.dataset.zone]; e.style.transform = `translate(${p.x}px,${p.y}px)`; } }
}
ballon.addEventListener('click', () => { if (scene) { scene.rebondT = scene.t; } });
pause.addEventListener('click', () => { const p = !scene.calme; scene.calme = p; pause.setAttribute('aria-pressed', p); $('#pause-txt').textContent = p ? 'Relancer l\'animation' : 'Mettre l\'animation en pause'; });
addEventListener('pointermove', (e) => { if (scene && e.pointerType === 'mouse') scene.souris.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); }, { passive: true });
{ let x0 = 0, a0 = 0, t0 = 0, xp = 0; poignee.addEventListener('pointerdown', (e) => { if (!scene) return; poignee.setPointerCapture(e.pointerId); x0 = xp = e.clientX; a0 = scene.angle; t0 = performance.now(); scene.glisse = true; scene.angleV = 0; poignee.classList.add('saisie'); });
  poignee.addEventListener('pointermove', (e) => { if (!scene?.glisse) return; scene.angle = a0 + (e.clientX - x0) * .011; const t = performance.now(); if (t > t0) scene.angleV = Math.max(-5, Math.min(5, ((e.clientX - xp) * .011) / ((t - t0) / 1000))); xp = e.clientX; t0 = t; });
  const fin = () => { if (scene) { scene.glisse = false; if (performance.now() - t0 > 90) scene.angleV = 0; } poignee.classList.remove('saisie'); }; poignee.addEventListener('pointerup', fin); poignee.addEventListener('pointercancel', fin); }

/* sans 3D : les mêmes vues, en images fixes, qui se succèdent en fondu */
let obs = null, cote = 'a'; function images() { if (obs) return; const vue = () => (innerWidth / innerHeight < .95 ? 'p' : 'l'); const mettre = (n) => { const u = `url(${new URL(`${BASE}vues/${vue()}${n}.webp`, document.baseURI).href})`; if (boite.dataset.n === String(n)) return; boite.dataset.n = n; cote = cote === 'a' ? 'b' : 'a'; boite.style.setProperty('--fond-' + cote, u); boite.classList.toggle('b', cote === 'b'); }; obs = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && mettre(e.target.dataset.fond)), { rootMargin: '-49% 0px -49% 0px' }); $$('[data-fond]').forEach((e) => obs.observe(e)); }

for (const c of $$('[data-cle]')) { const k = c.dataset.cle; if (k in reg) c.checked = !!reg[k]; c.addEventListener('change', () => { reg[k] = c.checked; try { localStorage.setItem(CLE, JSON.stringify(reg)); } catch { /* navigation privée */ } regler(k, c.checked); }); if (!c.checked && k !== 'trois') regler(k, false); }
mesurer(); entete(); let attente = 0; const plusTard = () => { clearTimeout(attente); attente = setTimeout(dimensions, 80); }; addEventListener('resize', plusTard); new ResizeObserver(plusTard).observe(document.querySelector('main')); document.fonts?.ready.then(plusTard);
if ($('[data-cle=trois]').checked && !economie) (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(() => lancer(), { timeout: 400 }); else images();
