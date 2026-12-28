// Postures et exercices. Repère : la personne regarde vers +z, sa gauche est +x. Mains et coudes dans le repère du torse.
import * as THREE from 'three';
import { V, Q } from './mannequin.js';
const { sin, cos, PI, max, min, abs } = Math;
const eu = (x, y, z, o = 'YXZ') => Q().setFromEuler(new THREE.Euler(x, y, z, o));
const base3 = (x, y, z) => Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(...x), V(...y), V(...z)));
const lisse = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export { lisse };

export function debout(t = 0) {
  const r = sin(t * 1.5);
  return { p: V(0, .926 + .002 * r, 0), q: Q(), dos: [.02, 0, .008 * sin(t * .7)], tete: [0, 0, 0], ventre: 0, souffle: r, pG: V(.092, .075, .01), pD: V(-.092, .075, -.01), rG: eu(0, .16, 0), rD: eu(0, -.16, 0), gG: V(.12, 0, 1), gD: V(-.12, 0, 1),
    mG: V(.268, -.19 + .003 * r, .055), mD: V(-.268, -.19 + .003 * r, .055), cG: V(.35, 0, -1), cD: V(-.35, 0, -1), nG: V(-1, 0, .15), nD: V(1, 0, .15), dG: V(0, -1, .1), dD: V(0, -1, .1), dGw: .3, dDw: .3 };
}
const avec = (o, m) => Object.assign(o, m);
const HANCHES = () => ({ mG: V(.185, -.055, .055), mD: V(-.185, -.055, .055), cG: V(1, 0, -.55), cD: V(-1, 0, -.55), nG: V(-.75, 0, -.65), nD: V(.75, 0, -.65), dG: V(-.45, -.45, .75), dD: V(.45, -.45, .75), dGw: 1, dDw: 1 });

export function assis(t, salut = 0, rebond = 0) {
  const b = sin(t * 2.1) * .016 + rebond, r = sin(t * 1.4);
  const o = avec(debout(t), { p: V(.012 * sin(t * 1.05), .705 + b, 0), q: eu(-.04, 0, .02 * sin(t * 1.05)), dos: [.07 - b * .6, 0, -.03 * sin(t * 1.05)], pG: V(.19, .075, .40), pD: V(-.17, .075, .44), rG: eu(0, .26, 0), rD: eu(0, -.22, 0), gG: V(.45, .3, 1), gD: V(-.4, .3, 1),
    mG: V(.175, -.055 - b, .31), mD: V(-.165, -.05 - b, .33), cG: V(.8, -.1, -.5), cD: V(-.8, -.1, -.5), nG: V(-.1, -1, .1), nD: V(.1, -1, .1), dG: V(-.1, -.25, 1), dD: V(.1, -.25, 1), dGw: 1, dDw: 1, souffle: r });
  if (salut > 0) { const w = sin(t * 8.5) * .9; const s = { mD: V(-.40 + .035 * w, .50, .13), cD: V(-.75, -.8, -.1), nD: V(0, .05, 1), dD: V(-.10 + .30 * w, 1, .05), dDw: 1 }; for (const k in s) o[k] = typeof s[k] === 'number' ? s[k] : o[k].clone().lerp(s[k], salut); o.tete = [0, 0, .10 * salut]; }
  return o;
}
/** Marche calée sur la distance : le pied posé ne glisse jamais. d = distance parcourue vers l'avant. */
export function marche(d, vif = 1) {
  const L = 1.22, f = d / L, A = .6 * L / 2; const pied = (dec) => { let u = f + dec; u -= Math.floor(u); if (u < .6) { const a = u / .6; const pit = a < .14 ? -.30 * (1 - a / .14) : a > .72 ? .62 * lisse(.72, 1, a) : 0; return { z: A - 2 * A * a, y: .075 + (pit > 0 ? .115 * sin(pit) : .035 * abs(pit)), pit }; } const a = (u - .6) / .4; const e = a * a * (3 - 2 * a); return { z: -A + 2 * A * e, y: .075 + .105 * sin(PI * a) + .062 * (1 - a) ** 2, pit: .62 * (1 - a) ** 2 - .30 * a ** 2 - .15 * sin(PI * a) }; };
  const g = pied(0), dr = pied(.5), w = 2 * PI * f, s = cos(w), av = .5 * L * .42;
  return avec(debout(0), { p: V(.018 * sin(w), .898 - .016 * cos(2 * w), .01), q: eu(.035, -.10 * s, .03 * sin(w)), dos: [.03, .19 * s, -.035 * sin(w)], tete: [-.02, -.09 * s, 0], pG: V(.075, g.y, g.z), pD: V(-.075, dr.y, dr.z), rG: eu(g.pit, .06, 0), rD: eu(dr.pit, -.06, 0), gG: V(.06, 0, 1), gD: V(-.06, 0, 1),
    mG: V(.245, -.175 + .05 * abs(s), .05 - av * s * vif), mD: V(-.245, -.175 + .05 * abs(s), .05 + av * s * vif), cG: V(.25, -.1, -1), cD: V(-.25, -.1, -1) });
}
// ---- exercices par zone ----
const va = (t, v = 1) => .5 - .5 * cos(t * v);
export const EXOS = {
  repos: (t) => debout(t),
  nuque: (t) => avec(debout(t), { ...HANCHES(), tete: [.12 * sin(t * .55), .62 * sin(t * 1.1), .26 * sin(t * .55 + 1)] }),
  epaule: (t) => { const a = .25 + 2.72 * va(t, 1.15), o = debout(t); return avec(o, { mG: V(.205 + .492 * sin(a), .293 - .492 * cos(a), .03), cG: V(.1, 0, -1), nG: V(-cos(a), -sin(a), .45), dG: V(sin(a), -cos(a), 0), dGw: 1, dos: [.02, 0, .05 * va(t, 1.15)], tete: [0, .32 * va(t, 1.15), 0] }); },
  coude: (t) => { const b = .25 + 2.05 * va(t, 1.5); const o = debout(t); return avec(o, { mG: V(.235 - .03 * sin(b), .035 - .245 * cos(b), .045 + .245 * sin(b)), cG: V(.2, -.2, -1), nG: V(0, cos(b - PI / 2), 1 - .9 * sin(b)), dG: V(0, -cos(b), sin(b)), dGw: 1, tete: [.22, .30, 0] }); },
  dos: (t) => { const k = va(t, .95); const o = debout(t); return avec(o, { p: V(0, .926 - .035 * k, -.13 * k), q: eu(.62 * k, 0, 0), dos: [.02 + .78 * k - .10 * (1 - k), 0, 0], tete: [.30 * k - .10 * (1 - k), 0, 0], mG: V(.235, -.19 + .30 * k, .05 + .40 * k), mD: V(-.235, -.19 + .30 * k, .05 + .40 * k), cG: V(.6, 0, -1 + .6 * k), cD: V(-.6, 0, -1 + .6 * k), gG: V(.1, 0, 1), gD: V(-.1, 0, 1), dGw: .3, dDw: .3 }); },
  bassin: (t) => { const a = t * 1.9; return avec(debout(t), { ...HANCHES(), p: V(.075 * sin(a), .915, .055 * cos(a)), q: eu(-.14 * cos(a), 0, -.13 * sin(a)), dos: [.15 * cos(a), 0, .15 * sin(a)], pG: V(.15, .075, 0), pD: V(-.15, .075, 0) }); },
  genou: (t) => { const k = va(t, 1.25); return avec(debout(t), { p: V(0, .926 - .37 * k, -.21 * k), q: eu(.50 * k, 0, 0), dos: [.02 + .12 * k, 0, 0], tete: [-.42 * k, 0, 0], pG: V(.14, .075, .02), pD: V(-.14, .075, .02), rG: eu(0, .28, 0), rD: eu(0, -.28, 0), gG: V(.38, 0, 1), gD: V(-.38, 0, 1), mG: V(.23 - .06 * k, -.19 + .44 * k, .055 + .40 * k), mD: V(-.23 + .06 * k, -.19 + .44 * k, .055 + .40 * k), cG: V(.6, -.5 * k, -1 + .7 * k), cD: V(-.6, -.5 * k, -1 + .7 * k), dG: V(-.1, 0, 1), dD: V(.1, 0, 1), dGw: .3 + .6 * k, dDw: .3 + .6 * k }); },
  cheville: (t) => { const k = va(t, 1.7), a = .62 * k; const y = .075 + .118 * sin(a), z = -.118 * (1 - cos(a)) + .02 * k; return avec(debout(t), { ...HANCHES(), p: V(0, .926 + .118 * sin(a) * .97, .025 * k), pG: V(.092, y, z + .02), pD: V(-.092, y, z + .02), rG: eu(a, .10, 0), rD: eu(a, -.10, 0) }); },
};
// ---- naissance ----
export const enceinte = (t) => { const a = t * 1.35; return avec(assis(t), { p: V(.045 * sin(a), .705 + .010 * sin(2 * a), .035 * cos(a)), q: eu(-.06 - .07 * cos(a), 0, -.07 * sin(a)), dos: [.02 + .07 * cos(a), 0, .08 * sin(a)], tete: [.40, .10, .05], ventre: 1, pG: V(.25, .075, .38), pD: V(-.25, .075, .38), rG: eu(0, .42, 0), rD: eu(0, -.42, 0), gG: V(.75, .3, 1), gD: V(-.75, .3, 1),
  mG: V(.150, -.050, .195), mD: V(-.135, .110, .205), cG: V(1, -.35, -.35), cD: V(-1, -.25, -.35), nG: V(-.35, .55, -.75), nD: V(.35, -.45, -.8), dG: V(-.9, -.05, .30), dD: V(.9, .05, .30), dGw: 1, dDw: 1 }); };
export const berce = (t) => { const a = t * 1.25, s = sin(a); return avec(debout(t), { p: V(.045 * s, .918 - .008 * cos(2 * a), 0), q: eu(0, .05 * s, .035 * s), dos: [-.05, .06 * s, -.05 * s], tete: [.46, .30, .10], ventre: .12, pG: V(.13, .075, .02), pD: V(-.13, .075, 0), mG: V(-.045, .070, .235), mD: V(.120, .095, .245), cG: V(1, -.75, -.1), cD: V(-1, -.75, -.1), nG: V(0, 1, -.2), nD: V(0, .75, -.6), dG: V(-1, 0, .08), dD: V(1, .05, .02), dGw: 1, dDw: 1 }); };
export const course = (t) => { const w = t * 6.2, s = sin(w), g = max(0, s), d = max(0, -s); return avec(debout(t), { p: V(0, .905 + .030 * abs(cos(w)), .02), q: eu(.07, .10 * s, 0), dos: [.05, -.22 * s, 0], tete: [-.05, .10 * s, 0], pG: V(.085, .080 + .36 * g, .02 + .10 * g - .03 * d), pD: V(-.085, .080 + .36 * d, .02 + .10 * d - .03 * g), rG: eu(.18 + .30 * g, 0, 0), rD: eu(.18 + .30 * d, 0, 0),
  mG: V(.20, .03 + .11 * d, .19 + .17 * d - .15 * g), mD: V(-.20, .03 + .11 * g, .19 + .17 * g - .15 * d), cG: V(.25, -.4, -1), cD: V(-.25, -.4, -1), nG: V(-1, 0, 0), nD: V(1, 0, 0), dG: V(-.1, .55, .8), dD: V(.1, .55, .8), dGw: .8, dDw: .8 }); };
// ---- séance ---- (table à z = -0,73, plateau à 0,80)
export const bordTable = (t) => avec(debout(t), { p: V(0, .915, -.50), q: eu(-.03, 0, 0), dos: [.10, .10, 0], tete: [.02, -.42 + .05 * sin(t * .8), .04], pG: V(.10, .37 + .012 * sin(t * 1.7), -.06 + .03 * sin(t * 1.7)), pD: V(-.10, .36 - .012 * sin(t * 1.7), -.05 - .03 * sin(t * 1.7)), rG: eu(.18, .1, 0), rD: eu(.18, -.1, 0), gG: V(.1, .5, 1), gD: V(-.1, .5, 1), mG: V(.31, -.135, .03), mD: V(-.125, .24 + .01 * sin(t * 2), .20), cG: V(.5, .1, -1), cD: V(-1, -.5, -.2), nG: V(0, -1, 0), nD: V(.1, 0, -1), dG: V(.1, -.25, 1), dD: V(.85, .5, .1), dGw: 1, dDw: 1 });
const COUCHE = base3([0, 0, 1], [-1, 0, 0], [0, -1, 0]);
export const ventreTable = (t) => avec(debout(t), { p: V(-.14, .912 + .002 * sin(t * 1.5), -.73), q: COUCHE.clone(), dos: [-.02, 0, 0], tete: [0, 0, 0], pG: V(.735, .855, -.64), pD: V(.735, .855, -.82), rG: base3([0, 0, 1], [.25, -.97, 0], [.97, .25, 0]), rD: base3([0, 0, 1], [.25, -.97, 0], [.97, .25, 0]), gG: V(0, -1, 0), gD: V(0, -1, 0), mG: V(.255, -.17, -.005), mD: V(-.255, -.17, -.005), cG: V(1, 0, -.25), cD: V(-1, 0, -.25), nG: V(-.2, 0, 1), nD: V(.2, 0, 1), dG: V(0, -1, 0), dD: V(0, -1, 0), dGw: 1, dDw: 1 });
export const pont = (t) => { const k = lisse(.1, .9, va(t, 1.1)); const inc = .52 * k; const q = base3([0, 0, -1], [-1, 0, 0], [0, 1, 0]); q.premultiply(Q().setFromAxisAngle(V(0, 0, 1), inc)); const sol = .014;
  // les épaules restent au sol, le bassin monte
  const ex = -.42, L = .098 + .293; const px = ex + L * cos(inc), py = sol + .105 + L * sin(inc);
  return avec(debout(t), { p: V(px, py, .875), q, dos: [0, 0, 0], tete: [.55 * k + .04, 0, 0], pG: V(.42, .075 + sol, .775), pD: V(.42, .075 + sol, .975), rG: eu(0, PI / 2, 0), rD: eu(0, PI / 2, 0), gG: V(.3, 1, -.05), gD: V(.3, 1, .05), mG: V(.27, -.13 - .02 * k, -.055 + .19 * k * -.2), mD: V(-.27, -.13 - .02 * k, -.055 + .19 * k * -.2), cG: V(1, 0, .2), cD: V(-1, 0, .2), nG: V(0, 0, -1), nD: V(0, 0, -1), dG: V(0, -1, 0), dD: V(0, -1, 0), dGw: 1, dDw: 1 }); };
// ---- Lucie, version bois ----
export const ecoute = (t) => avec(debout(t), { dos: [.05, .10, 0], tete: [.05 + .06 * max(0, sin(t * 1.1)), .12, .05], mG: V(.12, .10 + .015 * sin(t * 2.2), .27), mD: V(-.10, .06 + .02 * sin(t * 1.7), .25), cG: V(.9, -.7, -.3), cD: V(-.9, -.7, -.3), nG: V(-.3, 1, 0), nD: V(1, .3, 0), dG: V(-.45, .15, .9), dD: V(.35, .1, .9), dGw: 1, dDw: 1 });
export const soigne = (t) => { const s = sin(t * 1.05), r = cos(t * 1.05); return avec(debout(t), { p: V(.03 * s, .895, .04), q: eu(.20, 0, 0), dos: [.40, 0, -.03 * s], tete: [.18, 0, 0], pG: V(.16, .075, .06), pD: V(-.16, .075, -.10), mG: V(.13 + .055 * s, .005 + .008 * r, .405), mD: V(-.10 + .055 * s, .005 - .008 * r, .405), cG: V(1, -.1, -.35), cD: V(-1, -.1, -.35), nG: V(0, -1, .2), nD: V(0, -1, .2), dG: V(-.45, -.10, 1), dD: V(.45, -.10, 1), dGw: 1, dDw: 1 }); };
export const observe = (t) => avec(debout(t), { ...HANCHES(), dos: [.10, 0, 0], tete: [.42 + .05 * sin(t * 1.1), 0, .06] });
export const salue = (t, cote = 'D') => { const w = sin(t * 7.5) * .9, sg = cote === 'G' ? 1 : -1, o = debout(t); o['m' + cote] = V(sg * (.40 - .035 * w), .50, .13); o['c' + cote] = V(sg * .75, -.8, -.1); o['n' + cote] = V(0, .05, 1); o['d' + cote] = V(sg * (.10 - .30 * w), 1, .05); o['d' + cote + 'w'] = 1; o.tete = [0, 0, -sg * .08]; return o; };
