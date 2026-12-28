import { Scene } from './scene/scene.js';
const q = new URLSearchParams(location.search); const c = document.querySelector('canvas');
const s = new Scene(c, { base: '../out/', dpr: +(q.get('dpr') || 1), mobile: q.has('m') }); window.S = s; s.fige = true;
s.charger().then(() => { const w = innerWidth, h = innerHeight; s.placerEnseigne(w > h ? { x: w * .07, y: h * .15, w: w * .40 } : { x: w * .08, y: h * .12, w: w * .80 });
  window.voir = (v, t = 2, z = null) => { s.t = t; s.salutT = z === 'salut' ? t - 1 : -9; if (z === 'salut') z = null; s.s = s.cible = v; s.zone = z; s.exo = z || 'repos'; s.exoK = 1; for (const n of ['nuque', 'epaule', 'coude', 'dos', 'bassin', 'genou', 'cheville']) s.zk[n] = z === n ? 1 : 0; s.zkAv = { nuque: 1, epaule: 1, coude: 1, dos: 1, bassin: 1, genou: 1, cheville: 1 }; s.maj(1); s.r.render(s.scene, s.cam); return s.r.info.render; }; window.pret = true; }).catch((e) => { console.error(e); window.erreur = String(e.stack || e); });
