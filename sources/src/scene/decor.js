// Le cabinet : géométrie compacte et lumière indirecte calculées une fois pour toutes (voir cabinet.py).
import * as THREE from 'three';
import { eclairer } from './lumiere.js';
import plage from '../../out/lumiere.json';

const C = (h) => new THREE.Color(h);
const glsl = (h) => { const c = C(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
export const CHENE_CLAIR = glsl('#E0C198'), CHENE_FONCE = glsl('#AE7E4F');
const TISSU = 'float tr_=.5+.5*sin(vPM.x*900.)*sin((vPM.z+vPM.y)*900.); float tf_=1.-smoothstep(.4,1.6,fwidth(vPM.x*900.)+fwidth((vPM.z+vPM.y)*900.)); diffuseColor.rgb*=1.-.10*tr_*tf_; diffuseColor.rgb*=.96+.07*bruit(vPM*9.);';
const MATS = {
  rose: { c: '#D3A9A0', r: .92, couleur: 'diffuseColor.rgb*=.975+.05*bruit(vPM*vec3(2.3,2.3,2.3))+.012*(bruit(vPM*70.)-.5);' },
  blanc: { c: '#F1EEEA', r: .95, couleur: 'diffuseColor.rgb*=.985+.03*bruit(vPM*2.1);' },
  plafond: { c: '#F6F4F1', r: 1 },
  sol: { c: '#ffffff', r: .5, env: .55, couleur: `
    float lz=vPM.z/.187; float rang=floor(lz); float dec=h11(rang*7.13+3.)*1.9; float lx=(vPM.x+dec)/1.62; float pl=floor(lx); float gr=h11(rang*13.7+pl*3.31+1.);
    float tx=fract(lx)*1.62, tz=fract(lz)*.187; float ex=min(tx,1.62-tx), ez=min(tz,.187-tz); float aa=max(fwidth(vPM.x),fwidth(vPM.z))+.0004;
    float joint=smoothstep(.0,.0016+aa,ez)*smoothstep(.0,.0016+aa,ex); float fj=clamp(.0022/aa,0.,1.);
    amplFibre=.4; diffuseColor.rgb=bois(vec3(vPM.z*.9,vPM.x,gr*3.),gr*5.,${glsl('#D9C4A3')},${glsl('#AD8F69')})*(.90+.18*h11(gr*91.)); diffuseColor.rgb*=mix(1.,mix(.42,1.,joint),max(fj,.25));`,
    rugosite: 'roughnessFactor=.46+.16*bruit(vPM*vec3(4.,1.,30.));' },
  chene: { c: '#ffffff', r: .55, env: .6, couleur: `diffuseColor.rgb=bois(abs(normalize(cross(dFdx(vPM),dFdy(vPM))).y)>.6?vPM.zxy:vPM.yxz,1.3,${CHENE_CLAIR},${CHENE_FONCE});` },
  cadre: { c: '#2B3036', r: .42, env: .9 },
  verre: { c: '#FFFFFF', verre: true },
  roul: { c: '#7D8184', r: .95, couleur: TISSU }, noir: { c: '#26282C', r: .7, env: .6 }, laque: { c: '#F4F2EF', r: .3, env: 1 },
  housse: { c: '#D2CCC6', r: 1, couleur: TISSU }, lin: { c: '#DAD1C4', r: 1, couleur: TISSU },
  tapis: { c: '#CBC3B6', r: 1, couleur: 'float ta_=sin(vPM.z*420.)*.5+.5; float tb_=1.-smoothstep(.4,1.8,fwidth(vPM.z*420.)); diffuseColor.rgb*=1.-.24*ta_*tb_; diffuseColor.rgb*=.90+.18*bruit(vPM*vec3(6.,1.,60.));' },
  natte: { c: '#9A1F57', r: .85 }, herbe: { c: '#DEC59E', r: 1 }, gres: { c: '#EFE9E1', r: .38, env: .8 },
  affiche: { c: '#F5EADF', r: .8 }, affiche2: { c: '#DDA793', r: .8 }, gris: { c: '#A79F95', r: 1, couleur: TISSU }, ambre: { c: '#57311C', r: .18, env: 1.3 },
};

MATS.sol2 = MATS.sol;

export async function chargerDecor(base, env) {
  const [buf, tex] = await Promise.all([
    fetch(base + 'cabinet.bin').then((r) => { if (!r.ok) throw new Error('décor'); return r.arrayBuffer(); }),
    new THREE.TextureLoader().loadAsync(base + 'lumiere.webp'),
  ]);
  tex.flipY = true; tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = true; tex.anisotropy = 4;
  const n32 = new Uint32Array(buf, 0, 1)[0]; const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n32)));
  let o = 4 + n32; const q = new Uint16Array(buf, o, h.n * 3); o += Math.ceil((h.n * 6) / 4) * 4;
  const nor = new Int8Array(buf, o, h.n * 4); o += h.n * 4; const uv = new Uint16Array(buf, o, h.n * 2); o += h.n * 4;
  const idx = h.n > 65535 ? new Uint32Array(buf, o, h.t) : new Uint16Array(buf, o, h.t);
  const pos = new Float32Array(h.n * 3); for (let i = 0; i < pos.length; i++) pos[i] = h.lo[i % 3] + (q[i] / 65535) * (h.hi[i % 3] - h.lo[i % 3]);
  const A = { position: new THREE.BufferAttribute(pos, 3), normal: new THREE.BufferAttribute(nor, 4, true), uv: new THREE.BufferAttribute(uv, 2, true) };
  const groupe = new THREE.Group(), tris = new Set(['rose', 'blanc', 'plafond', 'sol', 'sol2', 'verre']);
  for (const [nom, debut, nb] of h.g) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', A.position); g.setAttribute('normal', A.normal); g.setAttribute('uv', A.uv);
    g.setIndex(new THREE.BufferAttribute(idx.slice(debut, debut + nb), 1)); const d = MATS[nom]; let m;
    if (d.verre) m = new THREE.ShaderMaterial({ // vitres dépolies : on devine le jour et un peu de verdure derrière
      vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 p; float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);} float b(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ float y=smoothstep(.0,2.6,p.y+(b(p.xy*vec2(1.3,1.1))-.5)*1.1); vec3 bas=mix(vec3(.80,.84,.78),vec3(.93,.91,.86),b(p.xy*1.7+4.)); vec3 c=mix(bas,vec3(.955,.972,.985),y); c+=(h(gl_FragCoord.xy)-.5)*.008; gl_FragColor=vec4(c,1.); 
      #include <colorspace_fragment>
      }`, toneMapped: false });
    else {
      m = eclairer(new THREE.MeshStandardMaterial({ color: C(d.c), roughness: d.r, metalness: 0, lightMap: tex, lightMapIntensity: Math.PI * plage.plage, envMap: d.env ? env : null, envMapIntensity: d.env || 0, polygonOffset: nom === 'affiche2' || nom === 'cadre' || nom === 'natte', polygonOffsetFactor: nom === 'affiche2' ? -1 : -2, polygonOffsetUnits: nom === 'affiche2' ? -4 : -8, side: nom === 'herbe' ? THREE.DoubleSide : THREE.FrontSide }),
        { fixe: true, couleur: d.couleur, rugosite: d.rugosite, cle: nom, decl: 'float decodeL(float x){return x;}' });
      const obc = m.onBeforeCompile; // l'image est encodée en gamma 2,2
      m.onBeforeCompile = (sh, r) => { obc(sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps).replace('vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );', 'vec4 lightMapTexel = texture2D( lightMap, vLightMapUv ); lightMapTexel.rgb=pow(lightMapTexel.rgb,vec3(2.2));' + (nom === 'affiche2' ? 'lightMapTexel.rgb=max(lightMapTexel.rgb,vec3(.21,.20,.19));' : '')); };
    }
    const me = new THREE.Mesh(g, m); me.name = nom; me.receiveShadow = !d.verre; me.castShadow = !tris.has(nom); me.matrixAutoUpdate = false; me.frustumCulled = false; groupe.add(me);
  }
  return groupe;
}
