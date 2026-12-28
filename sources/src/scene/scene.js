// Mise en scène : le mannequin accompagne la lecture d'une étape à l'autre.
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { uniforms, NOCC, directionSoleil, eclairer } from './lumiere.js';
import { chargerDecor } from './decor.js';
import { Mannequin, meler, creerBallon, creerBebe, V, Q } from './mannequin.js';
import * as P from './postures.js';
import enseigne from '../../out/enseigne.json';

const { lisse } = P, { min, max, abs, PI, sin, cos, exp, round, floor } = Math;
const mix = (a, b, t) => a + (b - a) * t;
// arrêts : x du mannequin dans la pièce, puis cadrages paysage et portrait
// d distance, cy hauteur caméra, ly hauteur visée, fx fy position du sujet à l'écran, dx décalage du sujet cadré
const ARRETS = [
  { n: 'accueil', x: 0, L: { d: 7.0, cy: 1.34, ly: 1.16, fx: .705, fy: .50, dx: .05 }, P: { d: 7.4, cy: 1.35, ly: .98, fx: .5, fy: .47, dx: .05 } },
  { n: 'zones', x: 6, L: { d: 5.9, cy: 1.20, ly: .94, fx: .56, fy: .51, dx: 0 }, P: { d: 8.9, cy: 1.2, ly: .93, fx: .5, fy: .365, dx: 0 } },
  { n: 'grossesse', x: 12, L: { d: 5.4, cy: 1.12, ly: .86, fx: .32, fy: .53, dx: .1 }, P: { d: 6.6, cy: 1.15, ly: .78, fx: .5, fy: .31, dx: .1 } },
  { n: 'naissance', x: 12, L: { d: 4.7, cy: 1.22, ly: 1.05, fx: .32, fy: .50, dx: .05 }, P: { d: 6.2, cy: 1.25, ly: .97, fx: .5, fy: .31, dx: .05 } },
  { n: 'sport', x: 12, L: { d: 5.8, cy: 1.15, ly: .92, fx: .32, fy: .52, dx: .25 }, P: { d: 7.2, cy: 1.15, ly: .90, fx: .5, fy: .31, dx: .25 } },
  { n: 'bilan', x: 18, L: { d: 6.0, cy: 1.35, ly: .96, fx: .67, fy: .51, dx: -.30 }, P: { d: 7.6, cy: 1.35, ly: .95, fx: .5, fy: .31, dx: -.35 } },
  { n: 'traitement', x: 18, L: { d: 5.8, cy: 1.75, ly: .92, fx: .67, fy: .50, dx: 0 }, P: { d: 8.3, cy: 1.8, ly: .95, fx: .5, fy: .31, dx: 0 } },
  { n: 'exercices', x: 18, L: { d: 6.9, cy: 1.55, ly: .70, fx: .67, fy: .50, dx: .30 }, P: { d: 8.6, cy: 1.55, ly: .72, fx: .5, fy: .31, dx: -.15 } },
  { n: 'contact', x: 24, L: { d: 6.6, cy: 1.30, ly: 1.10, fx: .72, fy: .50, dx: .62 }, P: { d: 8.8, cy: 1.3, ly: 1.02, fx: .5, fy: .29, dx: .50 } },
];
const DERNIER = ARRETS.length - 1;
export const ZONES = { nuque: ['cou'], epaule: ['epauleG'], coude: ['coudeG', 'poignetG'], dos: ['taille'], bassin: ['hancheG', 'hancheD'], genou: ['genouG', 'genouD'], cheville: ['chevilleG', 'chevilleD'] };
const PASTILLE = { nuque: 'cou', epaule: 'epauleG', coude: 'coudeG', dos: 'taille', bassin: 'hancheD', genou: 'genouD', cheville: 'chevilleG' };

export class Scene {
  constructor(canvas, { base = 'scene/', calme = false, mobile = false, dpr = null } = {}) {
    this.canvas = canvas; this.base = base; this.calme = calme; this.mobile = mobile;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1.0; r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = true; r.setClearColor('#CFA598');
    this.dprMax = dpr || min(window.devicePixelRatio || 1, 2); this.dpr = dpr || min(this.dprMax, 1.5);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(27, 1, .5, 60);
    this.s = 0; this.cible = 0; this.t = 2; this.souris = new THREE.Vector2(); this.sourisL = new THREE.Vector2(); this.zone = null; this.zk = {}; this.exo = 'repos'; this.exoK = 0; this.angle = 0; this.angleV = 0; this.glisse = false; this.sens = 1; this.rebondT = -9; this.salutT = -9; this.framboise = new THREE.Color('#A3195B'); this.ms = 16; this.mesures = 0; this.dernier = 0;
  }
  async charger() {
    const pm = new THREE.PMREMGenerator(this.r); const hdr = await new HDRLoader().loadAsync(this.base + 'reflets.hdr'); this.scene.environmentIntensity = 1; hdr.mapping = THREE.EquirectangularReflectionMapping; const env = pm.fromEquirectangular(hdr).texture; hdr.dispose();
    this.scene.add(await chargerDecor(this.base, env));
    const so = this.soleil = new THREE.DirectionalLight('#FFEFDB', 4.2); so.castShadow = true; const m = this.mobile ? 1024 : 2048; so.shadow.mapSize.set(m, m); const c = so.shadow.camera; c.left = -3.1; c.right = 3.1; c.top = 2.7; c.bottom = -2.3; c.near = 1; c.far = 16; so.shadow.radius = this.mobile ? 2.2 : 3.4; so.shadow.bias = -.0006; so.shadow.normalBias = .012; this.scene.add(so, so.target);
    this.A = new Mannequin(env, '#D99C8C'); this.B = new Mannequin(env, '#A3195B'); this.scene.add(this.A.g, this.B.g);
    this.ballons = [creerBallon(env), creerBallon(env)]; this.ballons[0].position.set(0, .3, 0); this.ballons[1].position.set(12, .3, 0); this.scene.add(...this.ballons);
    this.bebe = creerBebe(env); this.scene.add(this.bebe);
    const mt = eclairer(new THREE.MeshStandardMaterial({ color: '#2B3036', roughness: .45, envMap: env, envMapIntensity: 1 }), { cle: 'enseigne' });
    this.lettres = new THREE.Group(); const formes = [];
    for (const g of enseigne.glyphes) { const sp = new THREE.ShapePath(); for (const k of g) { if (k[0] === 'M') sp.moveTo(k[1], k[2]); else if (k[0] === 'L') sp.lineTo(k[1], k[2]); else if (k[0] === 'Q') sp.quadraticCurveTo(k[1], k[2], k[3], k[4]); } formes.push(...sp.toShapes(false)); }
    const lg = new THREE.ExtrudeGeometry(formes, { depth: 26, bevelEnabled: true, bevelThickness: 3, bevelSize: 2, bevelSegments: 2, curveSegments: 10 }); lg.translate(-enseigne.x0, -enseigne.y1, 0); const lm = new THREE.Mesh(lg, mt); lm.castShadow = lm.receiveShadow = true; lm.frustumCulled = false; this.lettres.add(lm); this.scene.add(this.lettres);
    this.taille(); this.maj(0); await this.r.compileAsync(this.scene, this.cam); this.pret = true; return this;
  }
  taille() {
    const w = this.w = this.canvas.clientWidth || innerWidth, h = this.h = this.canvas.clientHeight || innerHeight; this.portrait = w / h < .95; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; if (this.rectNom) this.placerEnseigne(this.rectNom); this.sale = true;
  }
  /** Fait coïncider l'enseigne avec le titre de la page (rectangle en pixels, page en haut). */
  placerEnseigne(q) {
    this.rectNom = q; this.cadrer(0, true); this.cam.updateMatrixWorld(); const z = -1.70 + .004;
    const pt = (x, y) => { const v = V((x / this.w) * 2 - 1, 1 - (y / this.h) * 2, .5).unproject(this.cam); const d = v.sub(this.cam.position); return this.cam.position.clone().addScaledVector(d, (z - this.cam.position.z) / d.z); };
    const a = pt(q.x, q.y), b = pt(q.x + q.w, q.y); const k = (b.x - a.x) / (enseigne.x1 - enseigne.x0); this.lettres.position.set(a.x, a.y, z); this.lettres.scale.set(k, k, k * 1.25); this.sale = true;
  }
  cadre(s) {
    const m = this.portrait ? 'P' : 'L', i = min(DERNIER, max(0, floor(s))), j = min(DERNIER, i + 1), f = s - i, a = ARRETS[i][m], b = ARRETS[j][m]; const e = lisse(0, 1, f), o = {}; for (const k in a) o[k] = mix(a[k], b[k], e);
    if (ARRETS[i].x !== ARRETS[j].x) { const k = lisse(0, .3, f) * (1 - lisse(.7, 1, f)); o.d = mix(o.d, max(a.d, b.d) + .15, k); o.fx = mix(o.fx, .5, k * .8); o.dx *= 1 - k; }
    // écran très large ou étroit : on garde le sujet entier
    const asp = this.w / this.h; if (!this.portrait && asp < 1.45) { o.d *= 1 + (1.45 - asp) * .75; } if (this.portrait && asp < .56) o.d *= 1 + (.56 - asp) * 1.6; return o;
  }
  cadrer(s, fixe) {
    const o = this.cadre(s), x = this.xSujet(s) + o.dx, c = this.cam, px = fixe ? 0 : this.sourisL.x * .22, py = fixe ? 0 : this.sourisL.y * .10;
    c.position.set(x + px, o.cy - py, o.d); c.lookAt(x, o.ly, -.1); c.setViewOffset(this.w, this.h, (.5 - o.fx) * this.w, (.5 - o.fy) * this.h, this.w, this.h); c.updateProjectionMatrix();
  }
  xSujet(s) { const i = min(DERNIER, max(0, floor(s))), j = min(DERNIER, i + 1), f = s - i; return mix(ARRETS[i].x, ARRETS[j].x, lisse(.02, .98, f) * .35 + min(1, max(0, (f - .06) / .88)) * .65); }
  poseArret(i, t) {
    switch (i) {
      case 0: { const u = t - this.salutT; const sal = lisse(0, .5, u) * (1 - lisse(2.6, 3.2, u)); return P.assis(t, sal, this.rebond(t)); }
      case 1: return this.exoK < 1 && this.exoPrec ? meler(P.EXOS[this.exoPrec](t), P.EXOS[this.exo](t), lisse(0, 1, this.exoK)) : P.EXOS[this.exo](t);
      case 2: return P.enceinte(t); case 3: return P.berce(t); case 4: return P.course(t);
      case 5: return P.bordTable(t); case 6: return P.ventreTable(t); case 7: return P.pont(t); default: return P.salue(t, 'D');
    }
  }
  poseLucie(i, t) { return i <= 5 ? P.ecoute(t) : i === 6 ? P.soigne(t) : i === 7 ? P.observe(t) : P.salue(t + .9, 'G'); }
  rebond(t) { const u = t - this.rebondT; return u < 0 || u > 2.4 ? 0 : -.075 * sin(u * 9.5) * exp(-u * 2.1); }
  /** Un passage par une posture intermédiaire évite de traverser la table. */
  enPlace(i, j, f, t) {
    if (i === 5) { const m = { ...P.ventreTable(t), p: V(.05, 1.02, -.62), q: Q().slerpQuaternions(Q(), P.ventreTable(t).q, .55), pG: V(.55, .95, -.35), pD: V(.45, .90, -.45) }; return f < .5 ? meler(P.bordTable(t), m, lisse(0, .5, f)) : meler(m, P.ventreTable(t), lisse(.5, 1, f)); }
    if (i === 6) { const m = { ...P.debout(t), p: V(.05, .926, .30), pG: V(.14, .075, .31), pD: V(-.05, .075, .30) }; return f < .5 ? meler(P.ventreTable(t), m, lisse(0, .5, f)) : meler(m, P.pont(t), lisse(.5, 1, f)); }
    return meler(this.poseArret(i, t), this.poseArret(j, t), lisse(.12, .88, f));
  }
  maj(dt) {
    const t = this.t, s = this.s, i = min(DERNIER, max(0, floor(s + 1e-6))), j = min(DERNIER, i + 1), f = min(1, max(0, s - i));
    const A = this.A, B = this.B; let o, x = ARRETS[i].x, z = 0, yaw = 0, y = 0; const socle = (n) => (n === 1 ? .07 : 0);
    const deplace = ARRETS[i].x !== ARRETS[j].x && f > 0;
    let ww = 0;
    if (deplace) {
      ww = lisse(.0, .15, f) * (1 - lisse(.85, 1, f)); x = mix(ARRETS[i].x, ARRETS[j].x, min(1, max(0, (f - .06) / .88))); const dir = this.sens; const pas = P.marche(x * dir);
      o = f < .5 ? meler(this.poseArret(i, t), pas, ww) : meler(this.poseArret(j, t), pas, ww); if (i === 1) { o.ventre = lisse(.25, .9, f); } if (j === 1 && f < .5) o.ventre = 0; yaw = dir * PI / 2 * ww; z = .34 * ww; y = f < .5 ? socle(i) * (1 - lisse(.05, .14, f)) : socle(j) * lisse(.86, .95, f);
    } else { o = f > 0 ? this.enPlace(i, j, f, t) : this.poseArret(i, t); y = socle(i); }
    // regard vers le curseur
    const reg = (i === 0 && f < .3) || (i === DERNIER) || (i === 1 && f < .1 && this.exo === 'repos') ? 1 - lisse(0, .3, f) : 0; if (reg > 0) o.tete = [o.tete[0] - this.sourisL.y * .28 * reg, o.tete[1] + (this.sourisL.x * .62 - (this.portrait ? 0 : .10)) * reg, o.tete[2]];
    const az = s > .5 && s < 1.5 ? this.angle * (1 - min(1, abs(s - 1) * 4)) : 0;
    A.g.position.set(x, y, z); A.g.rotation.y = yaw + az; A.poser(o); A.g.updateMatrixWorld(true);
    // ballons
    for (const [k, b] of this.ballons.entries()) { const assisLa = k === 0 ? (s < .5 ? 1 - lisse(0, .12, s) : 0) : (s > 1.5 && s < 3 ? lisse(1.9, 2, min(s, 2)) * (1 - lisse(2.1, 2.7, s)) : 0); const bas = k === 0 ? 0 : 12; const e = mix(1, max(.80, min(1.02, (o.p.y - .092) / .65)), assisLa); b.scale.set(1 / Math.sqrt(e), e, 1 / Math.sqrt(e)); let bx = bas, bz = 0; if (assisLa > 0) { bx += (o.p.x) * .55 * assisLa; bz += o.p.z * .55 * assisLa; b.rotation.z = -o.p.x * 1.4 * assisLa; } if (k === 1) { const r = lisse(2.35, 3, s); bx -= .95 * r; bz -= .55 * r; b.rotation.z = r * 2.9 + b.rotation.z * (1 - r); } b.position.set(bx, .325 * e, bz); }
    // nouveau-né : dans les bras, puis sur le tapis
    const nb = lisse(2.55, 2.95, s) * (1 - lisse(4.55, 4.75, s)); this.bebe.visible = nb > .01;
    if (nb > .01) { const pt = V(.045, .165, .215), qt = A.p.torse.getWorldQuaternion(Q()); const bras = pt.applyQuaternion(qt).add(A.p.torse.getWorldPosition(V())); const qb = qt.clone().multiply(Q().setFromEuler(new THREE.Euler(-.75, .15, -1.28, 'YXZ'))); const sol = s > 3.42 ? 1 : 0, ech = sol ? lisse(3.44, 3.75, s) : 1 - lisse(3.10, 3.38, s); const pose = V(12.85, .115, .30), y_ = V(.96, .24, 0).normalize(), x_ = V().crossVectors(y_, V(-.25, .90, .42)).normalize(), qs = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x_, y_, V().crossVectors(x_, y_))); this.bebe.position.copy(sol ? pose : bras); this.bebe.quaternion.copy(sol ? qs : qb); this.bebe.visible = nb * ech > .01; this.bebe.scale.setScalar(max(.001, .92 * nb * ech)); }
    // Lucie
    const lv = s > 4.02; B.visible(lv);
    if (lv) {
      let lx, lz, ly = 0, q, l; const st = [null, null, null, null, null, [-.92, .02, .85], [-.05, -1.36, 0], [1.34, .28, -.80], [1.02, -.12, -.12]];
      if (s < 5) { const p = st[5]; [lx, lz, q] = p; lx += 18; l = P.ecoute(t); }
      else if (deplace && i === 7) { const a = st[7], b = st[8], dir = this.sens; lx = mix(18 + a[0], 24 + b[0], min(1, max(0, (f - .06) / .88))); lz = mix(mix(a[1], b[1], f), -.35, ww); l = f < .5 ? meler(P.observe(t), P.marche(lx * dir), ww) : meler(this.poseLucie(8, t), P.marche(lx * dir), ww); q = mix(f < .5 ? a[2] : b[2], dir * PI / 2, ww); }
      else { const a = st[i], b = st[j] || a, e = lisse(.1, .9, f); // elle contourne la table
        let ax = a[0], azz = a[1]; if (f > 0 && i < 7) { const c = i === 5 ? [-1.32, -.85] : [1.62, -.85]; const u = 1 - e; ax = u * u * a[0] + 2 * u * e * c[0] + e * e * b[0]; azz = u * u * a[1] + 2 * u * e * c[1] + e * e * b[1]; } lx = ARRETS[i].x + ax; lz = azz; q = mix(a[2], b[2], e); l = f > 0 ? meler(this.poseLucie(i, t), this.poseLucie(j, t), e) : this.poseLucie(i, t); }
      B.g.position.set(lx, ly, lz); B.g.rotation.y = q; B.poser(l); B.g.updateMatrixWorld(true);
    }
    // teinte de l'articulation choisie
    for (const n in ZONES) { const but = this.zone === n && s > .8 && s < 1.2 ? 1 : 0; this.zk[n] = mix(this.zk[n] || 0, but, this.calme ? 1 : 1 - exp(-dt * 9)); }
    for (const n in ZONES) if (this.zk[n] > .001 || this.zkAv?.[n] > .001) A.teinter(ZONES[n], this.framboise, this.zk[n]); this.zkAv = { ...this.zk };
    // ombres de contact
    let k = 0; const U = uniforms.uOcc.value; const mets = (m) => { for (const q of m.occ) { if (k >= NOCC) break; const v = V(q.x, q.y, q.z).applyMatrix4(m.g.matrixWorld); U[k++].set(v.x, v.y, v.z, q.w); } };
    mets(A); if (lv) mets(B); const bl = this.ballons[s < 1.5 ? 0 : 1]; if (s < 5) U[k++].set(bl.position.x, bl.position.y, bl.position.z, .31); if (nb > .01) { const p = this.bebe.position; U[k++].set(p.x, p.y, p.z, .085); } uniforms.uNocc.value = k; uniforms.uTemps.value = t;
    // caméra et soleil suivent
    this.cadrer(s); const cx = this.xSujet(s) + this.cadre(s).dx * .5; this.soleil.target.position.set(cx, .8, -.5); this.soleil.position.copy(this.soleil.target.position).addScaledVector(directionSoleil, 8);
  }
  choisir(z) { if (z === this.zone) return; this.zone = z; this.exoPrec = this.exo; this.exo = z || 'repos'; this.exoK = 0; this.sale = true; }
  /** Position à l'écran des articulations cliquables. */
  pastilles() { const o = {}; const v = V(); for (const n in PASTILLE) { this.A.joint(PASTILLE[n], v); v.project(this.cam); o[n] = { x: (v.x * .5 + .5) * this.w, y: (-v.y * .5 + .5) * this.h }; } return o; }
  /** De combien de pixels le mur du fond a glissé depuis l'accueil. */
  decalageMur() { const q = this.rectNom; if (!q || !this.lettres) return 0; const v = this.lettres.position.clone().project(this.cam); return (v.x * .5 + .5) * this.w - q.x; }
  ecranBallon() { const b = this.ballons[0].position; const v = V(b.x, b.y, b.z).project(this.cam), w = V(b.x + .33, b.y, b.z).project(this.cam); return { x: (v.x * .5 + .5) * this.w, y: (-v.y * .5 + .5) * this.h, r: abs(w.x - v.x) * .5 * this.w }; }
  image(now) {
    const dt = min(.05, max(0, (now - this.dernier) / 1000 || .016)); this.dernier = now; if (!this.calme) this.t += dt;
    // progression amortie : le mannequin marche, il ne se téléporte que pour les grands sauts
    let e = this.cible - this.s; if (this.calme) { this.s = round(this.cible); } else { if (abs(e) > 1.6) { this.s = this.cible - Math.sign(e) * 1.0; e = this.cible - this.s; } const v = e * (1 - exp(-dt * 6.5)); const vm = dt * 1.9; this.s += max(-vm, min(vm, v)); if (abs(this.cible - this.s) < .0004) this.s = this.cible; if (abs(e) > .004) this.sensB = Math.sign(e); }
    this.sens = mix(this.sens, this.sensB || 1, 1 - exp(-dt * 10)); if (abs(this.sens) > .995) this.sens = Math.sign(this.sens);
    this.sourisL.lerp(this.souris, 1 - exp(-dt * 5)); this.exoK = min(1, this.exoK + dt * (this.calme ? 99 : 2.4));
    if (!this.glisse) { this.angle += this.angleV * dt; this.angleV *= exp(-dt * 3); }
    this.maj(dt); this.r.render(this.scene, this.cam);
    if (!this.fige) { // la définition s'adapte à la machine : fluide d'abord, plus fin si elle suit
      this.ms = mix(this.ms, dt * 1000, .08); if (++this.mesures > 45) { this.mesures = 0;
        if (this.ms > 23 && this.dpr > .75) { this.dpr = max(.75, this.dpr * max(.6, min(.88, Math.sqrt(19 / this.ms)))); this.baisse = true; this.ms = 16; this.taille(); this.maj(0); this.r.render(this.scene, this.cam); }
        else if (!this.baisse && this.ms < 17.4 && this.dpr < this.dprMax) { this.dpr = min(this.dprMax, this.dpr + .25); this.taille(); this.maj(0); this.r.render(this.scene, this.cam); } } }
  }
}
// Rendu des couleurs : contraste doux, hautes lumières préservées, teintes du cabinet respectées.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 c ) {
  c*=toneMappingExposure; float l=dot(c,vec3(.2126,.7152,.0722)); const float a=.62; vec3 h=a+(1.-a)*(1.-exp(-(c-a)/(1.-a))); vec3 r=mix(c,h,step(a,c)); float lh=l<a?l:a+(1.-a)*(1.-exp(-(l-a)/(1.-a))); vec3 t=c*(lh/max(l,1e-4)); r=mix(r,min(t,vec3(1.)),.35); return clamp(r,0.,1.); }`);
