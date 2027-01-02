// Las vallas electrónicas: una tira de luz alrededor de la pista que cambia de anunciante, y su reflejo en el suelo.
// Los nombres son los patrocinadores publicados por cada organización (consultado el 2-1-2027), escritos con la letra de la app: sin logotipos.
import * as T from './three.module.min.js';
// [texto, fondo, letra]
const FU = '#b3136f', BL = '#ffffff';
export const MARCAS = {
  nacional: [['Iberdrola', FU, BL], ['JOMA', '#1b2f86', BL], ['MONDO', '#c9151e', BL], ['CAMPEONATO DE ESPAÑA', '#e2460f', BL]],   // atletismorfea.es: patrocinadores y contratos
  europeo: [['Le Gruyère AOP', '#1b2340', '#e9c46a'], ['SPAR', '#0d7a3e', BL], ['JOMA', '#1b2f86', BL], ['TOYO TIRES', '#0f4fa8', BL], ['WÜRTH', '#cc0f16', BL], ['CAMPEONATO DE EUROPA', '#15306e', BL]],   // european-athletics.com
  mundial: [['SEIKO', '#101a3c', BL], ['TDK', '#0a4aa3', BL], ['ASICS', '#0b1f63', BL], ['MONDO', '#c9151e', BL], ['CAMPEONATO DEL MUNDO', '#3b1470', BL]]   // worldathletics.org
};
export const COMPES = [['auto', 'La de la pista'], ['nacional', 'Nacional'], ['europeo', 'Europeo'], ['mundial', 'Mundial'], ['local', 'Sin marcas']];
export const TURNO = 8, CAMBIO = .75, LARGO = 10.6;   // segundos de cada anuncio, lo que dura el cambio y cada cuántas veces el alto se repite el texto
const W = 1024, H = 96;
function pinta(c, L) { c.width = W; c.height = H * L.length; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach(([tx, f, k], i) => { const y = i * H; g.save(); g.beginPath(); g.rect(0, y, W, H); g.clip(); g.fillStyle = f; g.fillRect(0, y, W, H);
  g.globalAlpha = .13; g.fillStyle = k; for (const x of [0, W]) { g.beginPath(); g.moveTo(x - 90, y + H); g.lineTo(x + 10, y); g.lineTo(x + 90, y); g.lineTo(x - 10, y + H); g.fill(); } g.globalAlpha = 1;   // dos bandas al bies entre repetición y repetición
  let z = 84; do g.font = `800 ${z--}px "Barlow Condensed",Barlow,Arial,sans-serif`; while (g.measureText(tx).width > W * .8 && z > 20); g.fillStyle = k; g.fillText(tx, W / 2, y + H * .54); g.restore(); }); }
const VS = 'varying vec2 q;varying vec3 w;void main(){q=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}';
const LEE = `uniform sampler2D m;uniform float n,a,b,k,mo;
#ifdef BORROSO
#define TX(q,z) textureLod(m,q,z)
#else
#define TX(q,z) texture2D(m,q)
#endif
vec3 fi(float f,vec2 u,float z){return TX(vec2(u.x,1.-(f+1.-clamp(u.y,.03,.97))/n),z).rgb;}
vec3 anun(vec2 u,float z){if(k<=0.)return fi(a,u,z);if(mo<.5){float x=fract(u.x);return x<k?fi(b,u,z):fi(a,u,z);}if(mo<1.5){float y=u.y+k;return y<1.?fi(a,vec2(u.x,y),z):fi(b,vec2(u.x,y-1.),z);}return mix(fi(a,u,z),fi(b,u,z),k);}`;
export class Led {
  constructor(local) { this.local = local; this.c = document.createElement('canvas'); this.t = new T.CanvasTexture(this.c); this.t.colorSpace = T.SRGBColorSpace; this.t.wrapS = T.RepeatWrapping; this.t.anisotropy = 8; this.t0 = null;
    this.u = { m: { value: this.t }, n: { value: 1 }, a: { value: 0 }, b: { value: 0 }, k: { value: 0 }, mo: { value: 0 }, g: { value: 1 } };
    this.mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: this.u, vertexShader: VS, fragmentShader: `varying vec2 q;varying vec3 w;uniform float g;${LEE}
void main(){vec3 c=anun(q,0.)*g+.012;vec2 p=q*vec2(${LARGO.toFixed(1)},1.)*90.;float f=fwidth(p.y);if(f<.6){vec2 e=abs(fract(p)-.5);c*=mix(1.,smoothstep(.5,.2,max(e.x,e.y))*1.5,smoothstep(.6,.15,f));}
if(q.y>.965||q.y<.03||!gl_FrontFacing)c=vec3(.012);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); this.mat.userData.luz = 1;
    // el reflejo: la misma imagen, borrosa y tumbada en el suelo; se ve más cuanto más a ras se mira
    this.sue = new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, defines: { BORROSO: 1 }, uniforms: { ...this.u, r: { value: .1 } }, vertexShader: VS, fragmentShader: `varying vec2 q;varying vec3 w;uniform float r;${LEE}
void main(){vec3 v=normalize(cameraPosition-w);float e=exp(-q.y*3.4)*(1.-q.y);vec3 c=anun(vec2(q.x,.5),5.4);c*=e*r*(.55+1.9*pow(1.-clamp(v.y,0.,1.),4.));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); this.sue.userData.luz = 1; this.sue.customProgramCacheKey = () => 'ledsuelo'; this.pon('local'); }
  pon(L, k) { L = Array.isArray(L) ? L : MARCAS[L] ? [this.local[0], ...MARCAS[L]] : this.local; this.L = L; pinta(this.c, L); this.t.dispose(); this.t.needsUpdate = true; this.u.n.value = L.length; this.ult = null; this.pasa(this.s || 0); }
  brilla(noche, fino) { this.u.g.value = noche ? (fino ? 1.5 : .95) : fino ? 1.35 : .88; this.sue.uniforms.r.value = noche ? (fino ? .26 : .17) : .05; }
  pasa(t) { this.s = t; const N = this.L.length, v = t / TURNO, i = Math.floor(v), k = ((v - i) * TURNO - TURNO + CAMBIO) / CAMBIO, u = this.u; u.a.value = i % N; u.b.value = (i + 1) % N; u.k.value = Math.max(0, k); u.mo.value = this.quieta ? 2 : i % 3; }
  // tira derecha o siguiendo unos puntos [x, y]; fuera: normal hacia donde mira en cada punto. h0 y h: de dónde a dónde sube
  tira(P, N, h0, h, E, ancho = 3.4) { const a = [], u = [], s = [], us = [], ix = []; let d = 0; const e = [P[1][0] - P[0][0], P[1][1] - P[0][1]], cara = N[0][0] * e[1] - N[0][1] * e[0] > 0 ? 1 : -1; P.forEach((p, i) => { if (i) d += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); const x = cara * d / (LARGO * (h - h0)), n = N[i]; a.push(p[0], h0, -p[1], p[0], h, -p[1]); u.push(x, 0, x, 1); s.push(p[0], .012, -p[1], p[0] + n[0] * ancho, .012, -(p[1] + n[1] * ancho)); us.push(x, 0, x, 1); if (i) { const k = i * 2; cara > 0 ? ix.push(k - 2, k, k - 1, k - 1, k, k + 1) : ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
    const g = (p, u) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; }, m = new T.Mesh(g(a, u), this.mat); E.add(m); if (h0 < .3 && ancho) { const r = new T.Mesh(g(s, us), this.sue); r.renderOrder = -1; E.add(r); } return m; }
}
