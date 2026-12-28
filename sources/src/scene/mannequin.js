// Mannequin d'artiste articulé : pièces tournées en chêne, billes laquées aux articulations, cinématique inverse pour bras et jambes.
import * as THREE from 'three';
import { eclairer } from './lumiere.js';
import { CHENE_CLAIR, CHENE_FONCE } from './decor.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const UP = V(0, 1, 0);

/** Profil tourné lissé : points [y, rayon], puis écrasement elliptique et déformation optionnelle. */
function tourne(pts, { sx = 1, sz = 1, seg = 40, n = 40, def } = {}) {
  if (pts[0][0] > pts[pts.length - 1][0]) pts = [...pts].reverse(); // toujours de bas en haut : normales vers l'extérieur
  const c = new THREE.CatmullRomCurve3(pts.map(([y, r]) => V(r, y, 0)), false, 'centripetal');
  const p = c.getPoints(n).map((q) => new THREE.Vector2(Math.max(0, q.x), q.y)); p[0].x = 0; p[p.length - 1].x = 0;
  const g = new THREE.LatheGeometry(p, seg); const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const w = V().fromBufferAttribute(a, i); w.x *= sx; w.z *= sz; if (def) def(w); a.setXYZ(i, w.x, w.y, w.z); }
  g.computeVertexNormals(); // recoud la couture du tour
  const no = g.attributes.normal, m = p.length; for (let j = 0; j < m; j++) { const s = V().fromBufferAttribute(no, j).add(V().fromBufferAttribute(no, seg * m + j)).normalize(); no.setXYZ(j, s.x, s.y, s.z); no.setXYZ(seg * m + j, s.x, s.y, s.z); }
  g.deleteAttribute('uv'); return g;
}
const membre = (l, r0, r1, r2, o) => tourne([[-.012, 0], [-.014, r0 * .55], [-.030, r0 * .92], [-l * .28, r1], [-l * .62, (r1 + r2) / 2 * .98], [-l + .034, r2], [-l + .014, r2 * .62], [-l + .012, 0]], o);
const G = {};
function geometries() {
  if (G.tete) return G;
  G.tete = tourne([[-.128, 0], [-.126, .026], [-.105, .055], [-.055, .083], [.01, .098], [.07, .094], [.115, .066], [.137, .030], [.141, 0]], { sx: .90, sz: 1.04, def: (w) => { if (w.z > 0) w.z *= 1 - .10 * Math.max(0, w.y / .14); if (w.y < 0) w.z += .012 * (-w.y / .128); } });
  G.cou = tourne([[0, 0], [.002, .030], [.02, .031], [.052, .029], [.07, .031], [.072, 0]], { seg: 24 });
  G.torse = tourne([[.050, 0], [.052, .058], [.075, .100], [.14, .124], [.215, .143], [.280, .146], [.322, .118], [.345, .066], [.350, .030], [.351, 0]], { sx: 1.04, sz: .74, def: (w) => { if (w.z > 0) w.z *= 1.05 + .10 * Math.sin(Math.min(1, Math.max(0, (w.y - .1) / .22)) * Math.PI); } });
  G.bassin = tourne([[.078, 0], [.076, .060], [.058, .112], [.012, .143], [-.045, .150], [-.092, .128], [-.112, .080], [-.116, 0]], { sx: 1.04, sz: .76, def: (w) => { if (w.z < 0) w.z *= 1.10; } });
  G.ventre = tourne([[.175, 0], [.170, .045], [.135, .098], [.06, .138], [-.02, .146], [-.09, .118], [-.140, .055], [-.150, 0]], { seg: 48 });
  G.cuisse = membre(.40, .066, .074, .046, { sz: 1.06 }); G.tibia = membre(.40, .043, .053, .030, { def: (w) => { if (w.z < 0) w.z *= 1 + .16 * Math.exp(-(((w.y + .12) / .09) ** 2)); } });
  G.bras = membre(.27, .040, .043, .031, {}); G.avant = membre(.25, .031, .036, .022, {});
  // main : paume et doigts groupés, pouce à part, comme les mannequins de dessin
  G.main = tourne([[-.010, 0], [-.012, .014], [-.03, .026], [-.07, .036], [-.105, .033], [-.140, .025], [-.168, .013], [-.176, 0]], { sx: .40, sz: 1.06, seg: 28, def: (w) => { const t = Math.max(0, (-w.y - .08) / .1); w.x -= .022 * t * t; } });
  G.pouce = tourne([[.004, 0], [.002, .009], [-.02, .0125], [-.045, .0105], [-.062, .005], [-.064, 0]], { seg: 16, n: 18 });
  G.pied = (() => { const g = new THREE.SphereGeometry(1, 36, 24); const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const w = V().fromBufferAttribute(a, i); const t = (w.z + 1) / 2; let x = w.x * (.034 + .014 * Math.sin(Math.min(1, t * 1.05) * Math.PI * .72)), y = w.y * (.036 - .016 * t), z = w.z * .118 + .058; y += .036 - .010 * t; y = Math.max(y, .004); if (t < .5) y += (.5 - t) * .030 * Math.max(0, w.y); a.setXYZ(i, x, y - .072, z); } g.computeVertexNormals(); g.deleteAttribute('uv'); return g; })();
  G.bille = new THREE.SphereGeometry(1, 28, 20); G.bille.deleteAttribute('uv');
  return G;
}
let graine = 1;
export function matBois(env, ton = 1) {
  const u = { uGraine: { value: (graine += 1.37) % 17 } };
  return eclairer(new THREE.MeshStandardMaterial({ color: new THREE.Color(ton, ton, ton), roughness: .5, envMap: env, envMapIntensity: 1.22 }), { uniforms: u, decl: 'uniform float uGraine;', cle: 'boism', couleur: `diffuseColor.rgb*=bois(vPO,uGraine,${CHENE_CLAIR},${CHENE_FONCE});`, rugosite: 'roughnessFactor=.44+.14*bruit(vPO*vec3(60.,4.,60.));' });
}
export const matLaque = (env, coul, r = .30) => eclairer(new THREE.MeshStandardMaterial({ color: new THREE.Color(coul), roughness: r, envMap: env, envMapIntensity: 1.4 }), { cle: 'laque' });

const JOINTS = ['cou', 'taille', 'epauleG', 'epauleD', 'coudeG', 'coudeD', 'poignetG', 'poignetD', 'hancheG', 'hancheD', 'genouG', 'genouD', 'chevilleG', 'chevilleD'];
const RAYON = { cou: .034, taille: .070, epaule: .049, coude: .036, poignet: .0245, hanche: .069, genou: .0465, cheville: .0325 };

export class Mannequin {
  constructor(env, coulJoint) {
    const g = geometries(); this.g = new THREE.Group(); this.p = {}; this.j = {}; this.monde = {};
    const piece = (n, geo) => { const m = new THREE.Mesh(geo, matBois(env)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.g.add(m); this.p[n] = m; return m; };
    for (const n of ['tete', 'cou', 'torse', 'bassin', 'ventre']) piece(n, g[n]);
    for (const c of ['G', 'D']) { piece('cuisse' + c, g.cuisse); piece('tibia' + c, g.tibia); piece('pied' + c, g.pied); piece('bras' + c, g.bras); piece('avant' + c, g.avant); piece('main' + c, g.main); piece('pouce' + c, g.pouce); }
    for (const n of JOINTS) { const m = new THREE.Mesh(g.bille, matLaque(env, coulJoint)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const r = RAYON[n.replace(/[GD]$/, '')]; m.scale.setScalar(r); m.userData.r = r; this.g.add(m); this.j[n] = m; }
    this.coulJoint = new THREE.Color(coulJoint); this.occ = Array.from({ length: 19 }, () => new THREE.Vector4(0, -50, 0, .01));
  }
  /** Colore l'articulation choisie (0 à 1). */
  teinter(noms, coul, k) { for (const n of noms) { const m = this.j[n]; m.material.color.copy(this.coulJoint).lerp(coul, k); m.scale.setScalar(m.userData.r * (1 + .16 * k)); } }
  poser(o) {
    const P = this.p, J = this.j; const qb = o.q, Pb = o.p;
    const qt = Q().copy(qb).multiply(Q().setFromEuler(new THREE.Euler(...o.dos))); const qh = Q().copy(qt).multiply(Q().setFromEuler(new THREE.Euler(...o.tete, 'YXZ')));
    const b = (v) => v.applyQuaternion(qb).add(Pb); const taille = b(V(0, .098, 0)); const c = (v) => v.applyQuaternion(qt).add(taille);
    this.versTorse = (v) => v.clone().sub(taille).applyQuaternion(qt.clone().invert());
    P.bassin.position.copy(Pb); P.bassin.quaternion.copy(qb); J.taille.position.copy(taille);
    P.torse.position.copy(taille); P.torse.quaternion.copy(qt); const s = 1 + .012 * (o.souffle || 0); P.torse.scale.set(s, 1, 1 + .03 * (o.souffle || 0));
    const cou = c(V(0, .345, -.008)); P.cou.position.copy(cou); const qc = qt.clone().slerp(qh, .5); P.cou.quaternion.copy(qc); const hc = V(0, .062, 0).applyQuaternion(qc).add(cou); J.cou.position.copy(hc);
    const tete = V(0, .138, .012).applyQuaternion(qh).add(hc); P.tete.position.copy(tete); P.tete.quaternion.copy(qh);
    const vt = o.ventre || 0; P.ventre.visible = vt > .02; const k = .55 + .45 * vt; P.ventre.scale.set(k, k, k * 1.04); P.ventre.position.copy(c(V(0, .040 * vt, -.03 + .098 * vt))); P.ventre.quaternion.copy(qt);
    let i = 0; const occ = (p, r) => { this.occ[i++].set(p.x, p.y, p.z, r); }; const mil = (a, d, t) => a.clone().lerp(d, t);
    occ(tete, .095); occ(c(V(0, .22, .0)), .135); occ(vt > .1 ? P.ventre.position : c(V(0, .08, 0)), .10 + .045 * vt); occ(b(V(0, -.02, 0)), .125);
    for (const [cote, sg] of [['G', 1], ['D', -1]]) {
      // jambe
      const h = b(V(sg * .094, -.072, .006)); const ch = o['p' + cote]; const [gen, chev] = ik(h, ch, .40, .40, o['g' + cote]);
      J['hanche' + cote].position.copy(h); J['genou' + cote].position.copy(gen); J['cheville' + cote].position.copy(chev);
      segment(P['cuisse' + cote], h, gen, o['g' + cote]); segment(P['tibia' + cote], gen, chev, o['g' + cote]); P['pied' + cote].position.copy(chev); P['pied' + cote].quaternion.copy(o['r' + cote]);
      occ(mil(h, gen, .3), .068); occ(mil(h, gen, .85), .052); occ(mil(gen, chev, .4), .046); occ(V(0, -.035, .07).applyQuaternion(o['r' + cote]).add(chev), .046);
      // bras : cible et coude exprimés dans le repère du torse
      const e = c(V(sg * .184, .293, 0)); const m = c(o['m' + cote].clone()); const pole = o['c' + cote].clone().applyQuaternion(qt); const [cd, po] = ik(e, m, .27, .25, pole);
      J['epaule' + cote].position.copy(e); J['coude' + cote].position.copy(cd); J['poignet' + cote].position.copy(po); segment(P['bras' + cote], e, cd, pole); segment(P['avant' + cote], cd, po, pole);
      // main : suit l'avant-bras, puis s'oriente vers la direction demandée
      const dir = V().subVectors(po, cd).normalize(); const w = o['d' + cote + 'w'] || 0; if (w > 0) dir.lerp(o['d' + cote].clone().applyQuaternion(qt), w).normalize();
      const pa = (o['n' + cote] ? o['n' + cote].clone() : V(-sg, 0, 0)).applyQuaternion(qt); // direction de la paume
      const y = dir.clone().negate(), x = pa.sub(y.clone().multiplyScalar(pa.dot(y))).normalize().negate(), z = V().crossVectors(x, y); const qm = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      P['main' + cote].position.copy(po); P['main' + cote].quaternion.copy(qm); const sp = z.dot(V(0, 0, 1).applyQuaternion(qt)) >= 0 ? 1 : -1;
      P['pouce' + cote].position.copy(V(-.004, -.034, .024 * sp).applyQuaternion(qm).add(po)); P['pouce' + cote].quaternion.copy(qm).multiply(Q().setFromEuler(new THREE.Euler(-sp * .55, 0, .15)));
      occ(mil(e, cd, .55), .044); occ(mil(cd, po, .5), .036); occ(V(0, -.08, 0).applyQuaternion(qm).add(po), .038);
    }
    if (i < this.occ.length) for (; i < this.occ.length; i++) this.occ[i].set(0, -50, 0, .01);
  }
  visible(v) { this.g.visible = v; }
  joint(n, out) { return this.j[n].getWorldPosition(out); }
}
function ik(a, cible, l1, l2, pole) {
  const d = V().subVectors(cible, a); let L = d.length(); const max = (l1 + l2) * .9985, min = Math.abs(l1 - l2) + .03; const n = L > 1e-5 ? d.clone().divideScalar(L) : V(0, -1, 0); L = Math.min(max, Math.max(min, L));
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); const u = pole.clone().sub(n.clone().multiplyScalar(pole.dot(n))); if (u.lengthSq() < 1e-6) u.set(0, 0, 1); u.normalize();
  return [a.clone().addScaledVector(n, x).addScaledVector(u, h), a.clone().addScaledVector(n, L)];
}
const M4 = new THREE.Matrix4();
function segment(m, a, b, avant) {
  const y = V().subVectors(a, b).normalize(), z = avant.clone().sub(y.clone().multiplyScalar(avant.dot(y))); if (z.lengthSq() < 1e-6) z.set(1, 0, 0); z.normalize(); const x = V().crossVectors(y, z);
  m.position.copy(a); m.quaternion.setFromRotationMatrix(M4.makeBasis(x, y, z));
}

/** Mélange deux postures. */
export function meler(a, b, w) {
  if (w <= 0) return a; if (w >= 1) return b; const o = {};
  for (const k in b) {
    const x = a[k], y = b[k];
    if (y === undefined) continue; if (x === undefined) { o[k] = y; continue; }
    if (typeof y === 'number') o[k] = x + (y - x) * w; else if (Array.isArray(y)) o[k] = y.map((n, i) => (x[i] || 0) + (n - (x[i] || 0)) * w); else if (y.isQuaternion) o[k] = x.clone().slerp(y, w); else o[k] = x.clone().lerp(y, w);
  }
  for (const k in a) if (!(k in o)) o[k] = a[k]; return o;
}

/** Ballon de gym : fines stries, s'écrase sous le poids. */
export function creerBallon(env) {
  const pts = []; const R = .325; for (let i = 0; i <= 160; i++) { const t = (i / 160) * Math.PI; const s = Math.sin(t) > .16 ? .0016 * Math.pow(Math.abs(Math.cos(t * 26)), 14) : 0; pts.push(new THREE.Vector2(Math.sin(t) * (R + s), -Math.cos(t) * (R + s))); }
  const g = new THREE.LatheGeometry(pts, 72); g.deleteAttribute('uv'); const m = new THREE.Mesh(g, matLaque(env, '#A3195B', .34)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.R = R; return m;
}
/** Nouveau-né emmailloté. */
export function creerBebe(env) {
  const g = new THREE.Group(); const drap = eclairer(new THREE.MeshStandardMaterial({ color: '#F6EFE8', roughness: 1, envMap: env, envMapIntensity: 1.22 }), { cle: 'drap', normale: '', couleur: 'float pl_=sin((vPO.y+vPO.x*.55)*95.+sin(vPO.z*30.))*.5+.5; diffuseColor.rgb*=.90+.10*smoothstep(.0,.35,pl_);' });
  const corps = new THREE.Mesh(tourne([[-.20, 0], [-.196, .030], [-.15, .054], [-.06, .080], [.04, .084], [.10, .066], [.128, .042], [.135, 0]], { sz: .92 }), drap);
  const capuche = new THREE.Mesh(tourne([[.095, .055], [.13, .066], [.18, .070], [.225, .052], [.25, .018], [.253, 0]], { sz: .95, def: (w) => { w.z -= .010; if (w.z > .012) w.z = .012 + (w.z - .012) * .12; } }), drap);
  const tete = new THREE.Mesh(tourne([[-.060, 0], [-.057, .020], [-.03, .046], [.01, .056], [.04, .046], [.057, .018], [.06, 0]], {}), matBois(env)); tete.position.set(0, .165, .012);
  for (const m of [corps, capuche, tete]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); } return g;
}
export { V, Q, UP };
