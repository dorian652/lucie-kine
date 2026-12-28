// Lumière partagée par tout le décor : soleil à travers une verrière, ombres douces de contact, bois massif procédural.
import * as THREE from 'three';
import soleil from '../../out/soleil.json';

export const NOCC = 48;
const v = (a) => a.map((n) => n.toFixed(4));
const S = soleil.sun, W = soleil.win;
const off = [((soleil.gz - soleil.wall) * S[0]) / S[2], ((soleil.gz - soleil.wall) * S[1]) / S[2]];
const bars = (ax, l) => { let o = []; for (let i = 0; i < l.length; i += 2) o.push(`bande(${ax},${l[i].toFixed(3)},${l[i + 1].toFixed(3)},f)`); return o.join('+'); };

export const uniforms = {
  uOcc: { value: Array.from({ length: NOCC }, () => new THREE.Vector4(0, -50, 0, 0.01)) },
  uNocc: { value: 0 },
  uTemps: { value: 0 },
};
export const directionSoleil = new THREE.Vector3(...S);

export const GLSL = /* glsl */`
varying vec3 vPM;
uniform vec4 uOcc[${NOCC}];
uniform int uNocc;
uniform float uTemps;
const vec3 SOLEIL = vec3(${v(S).join(',')});
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float bruit(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float bande(float x,float a,float b,float f){ return smoothstep(a-f,a+f,x)*(1.-smoothstep(b-f,b+f,x)); }
float soleilA(vec3 p){
  float t=(${soleil.gz.toFixed(2)}-p.z)/SOLEIL.z; vec2 q=p.xy+SOLEIL.xy*t-vec2(${off[0].toFixed(4)},${off[1].toFixed(4)});
  float x=q.x-floor(q.x/${soleil.bay.toFixed(1)}+.5)*${soleil.bay.toFixed(1)};
  float y=q.y+${soleil.shear.toFixed(3)}*x; float f=.010+.0052*t;
  float m=clamp(${bars('x', W.x)},0.,1.)*clamp(${bars('y', W.y)},0.,1.);
  // feuillage dehors : une ombre légère qui bouge lentement
  vec2 r=vec2(x,y)*2.1; float s=uTemps*.16;
  float n=bruit(vec3(r+vec2(sin(s)*.35,cos(s*.8)*.22),3.+s*.12))*.62+bruit(vec3(r*2.3+vec2(cos(s*1.3)*.4,sin(s)*.3),9.))*.38;
  return m*mix(.36,1.,smoothstep(.34,.60,n));
}
// occlusion douce : chaque partie du mannequin assombrit ce qu'elle approche
float contact(vec3 p,vec3 n){
  float o=1.;
  for(int i=0;i<${NOCC};i++){ if(i>=uNocc) break;
    vec3 d=uOcc[i].xyz-p; float r=uOcc[i].w; float l2=dot(d,d); if(l2>r*r*46.) continue;
    float l=sqrt(l2),h=max(1.,l/r); float nl=dot(n,d)/l;
    float k=clamp(.5*(nl*h+1.)/(h*h),0.,1.); o*=1.-min(.92,k*sqrt(k)*1.5); }
  return o;
}
float amplFibre=1.;
vec3 bois(vec3 p,float graine,vec3 clair,vec3 fonce){
  p+=vec3(graine*3.1,graine*7.7,graine*1.9);
  float w=bruit(p*vec3(5.,1.1,5.)); vec2 c=p.xz+vec2(.11,.07)+(w-.5)*.030; float r=length(c)*64.+w*2.2;
  float a=fract(r); float cerne=smoothstep(.0,.72,a)*(1.-smoothstep(.80,1.,a));
  float d=1.-smoothstep(.25,.9,fwidth(r));
  float fib=bruit(p*vec3(240.,7.,240.)); float pores=smoothstep(.80,.95,bruit(p*vec3(170.,11.,170.)+7.));
  float fd=1.-smoothstep(.3,1.2,fwidth(p.x*240.)+fwidth(p.z*240.));
  vec3 col=mix(clair,fonce,(.40*cerne-.10)*d+.10+amplFibre*.16*(fib-.4)*fd); col*=1.-amplFibre*.20*pores*fd; col*=.95+.10*bruit(p*vec3(3.,1.,3.)+4.); return col;
}
`;

const VERT_DECL = 'varying vec3 vPM;\nvarying vec3 vPO;\n';
/** Branche l'éclairage maison sur un matériau standard. opts: fixe (lumière précalculée), couleur (GLSL), rugosite (GLSL). */
export function eclairer(mat, opts = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms, opts.uniforms || {});
    sh.vertexShader = VERT_DECL + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvPM=(modelMatrix*vec4(transformed,1.)).xyz; vPO=position;');
    let f = sh.fragmentShader;
    f = f.replace('#include <common>', '#include <common>\nvarying vec3 vPO;\n' + GLSL + (opts.decl || ''));
    let lb = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=soleilA(vPM);');
    f = f.replace('#include <lights_fragment_begin>', lb);
    if (opts.fixe) f = f.replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', ''));
    f = f.replace('#include <aomap_fragment>', `float occ_=contact(vPM,inverseTransformDirection(normal,viewMatrix));
      reflectedLight.indirectDiffuse*=mix(vec3(occ_),vec3(sqrt(occ_),occ_,occ_*.97),.35); reflectedLight.indirectSpecular*=occ_; float ds_=smoothstep(.02,.30,occ_); reflectedLight.directDiffuse*=ds_; reflectedLight.directSpecular*=ds_; ${opts.fin || ''}`);
    if (opts.couleur) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + opts.couleur);
    if (opts.rugosite) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + opts.rugosite);
    if (opts.normale) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + opts.normale);
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => (opts.cle || '') + (opts.fixe ? 'F' : 'D');
  return mat;
}
