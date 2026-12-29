// El cuerpo realista: una malla con piel, ropa, zapatillas y pelo que se mueve con los mismos huesos y la misma carrera que el dibujo.
import * as T from './three.module.min.js';
import { Atleta } from './atleta.js';
const F = {}, I = new T.Quaternion();   // cuerpos ya cargados, por sexo
export const hayFigura = sx => !!F[sx];
export async function cargaFigura(sx) {
  if (F[sx]) return; const m = await (sx === 'M' ? import('./figura-M.js') : import('./figura-H.js')), geo = {};
  for (const k in m.MALLA) { const { n, t, d } = m.MALLA[k], s = atob(d), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    const g = new T.BufferGeometry(), q = new Int16Array(b.buffer, 0, n * 3), p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = q[i] / 20000; let o = n * 6;
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('skinIndex', new T.BufferAttribute(b.slice(o, o += n * 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(b.slice(o, o += n * 4), 4, true)); g.setAttribute('zona', new T.BufferAttribute(b.slice(o, o += n * 4), 4, true)); o += o % 2;
    g.setIndex(new T.BufferAttribute(new Uint16Array(b.buffer.slice(o, o + t * 6)), 1)); g.computeVertexNormals(); g.userData.comun = true; geo[k] = g; }
  F[sx] = { geo, med: m.MED, huesos: m.HUESOS };
}
// la ropa se pinta según el sitio del cuerpo en reposo: los bordes salen limpios se mire de cerca o de lejos
const PINTA = sx => `
  vec3 R = vR; float brz = vZ.x, zap = vZ.y, pel = vZ.z; vec3 col = uPiel; float az = abs(R.z), bri = .62;
  if (R.y > uCue && uCab < .5) discard;
  float w = fwidth(R.y) + 1e-5;
  if (vZ.w > .5) { vec3 c = R.z > 0. ? uO1 : uO2; vec2 q = vec2(R.y - c.y, R.z - c.z); float r = length(q) / uOr; col = r < .2 ? vec3(.02) : r < .47 ? mix(uPelo, vec3(.22, .13, .07), .75) : vec3(.86, .85, .83); bri = .25; }
  else {
    vec2 c = vec2(R.y - uO1.y, az - uO1.z); float del = smoothstep(.02, .05, R.x);
    float cej = 1. - smoothstep(.0028, .0052, abs(c.x - .021 + 9. * c.y * c.y - .05 * c.y)); cej *= smoothstep(-.021, -.014, c.y) * (1. - smoothstep(.02, .03, c.y)) * del; col = mix(col, uPelo * .8, cej * .75);
    float lab = 1. - smoothstep(.7, 1.05, length(vec2((R.y - uO1.y + .0665) / .0085, R.z / .024))); col = mix(col, col * vec3(.86, .56, .54), lab * del * .75 * step(uO1.x - .012, R.x));
    float pie = smoothstep(.45, .55, zap);
    ${sx === 'M' ? `float esc = min(length(vec2(az / .088, (R.y - .585) / (R.x > 0. ? .135 : .10))) - 1., .34 - brz); float top = min(min((R.y - .275) * 14., esc), .6 - brz); float cor;
    { float at = 1. - smoothstep(-.05, .02, R.x), ing = mix(-.105 + .175 * smoothstep(.02, .15, az), -.135 + .185 * smoothstep(.075, .175, az), at);   // la línea de la braga: por detrás baja más y tapa el glúteo
      float bajo = uRopa.x > .5 ? (R.y - ing) * 14. : (R.y + .20) * 14.; cor = min(bajo, .5 - brz); if (uRopa.y < .5) cor = min(cor, (.115 - R.y) * 14.); else { top = min(min(bajo, esc), .6 - brz); cor = -1.; } }`
    : `float esc = min(length(vec2(az / .092, (R.y - .60) / (R.x > 0. ? .125 : .075))) - 1., .40 - brz); float top = min(min((R.y - .02) * 14., esc), .6 - brz); float cor = min(min(.02 - R.y, R.y + .30) * 14., .5 - brz);`}
    if (top > 0. && R.y < .62) { col = uColor * (1. - .28 * (1. - smoothstep(0., .07, top))); if (uRopa.y > .5) col = mix(col, uDet, (1. - smoothstep(.009, .013, abs(R.x + .005))) * step(.085, az) * step(R.y, .46)); bri = .8; }
    if (cor > 0. && brz < .5) { col = uCorto * (1. - .3 * (1. - smoothstep(0., .07, cor))); float f = 1. - smoothstep(.007, .011, abs(R.x + .005)); col = mix(col, uDet, f * step(.12, az) * (1. - uRopa.x)); bri = .7; }
    if (pie > .5) { float s = R.y - uSue; col = s < .016 ? vec3(.93) : uZapas; if (s > .016 && s < .021) col = uZapas * .5; float ray = sin((R.x * .8 + R.y) * 230.); if (R.x > -.02 && R.x < .06 && s > .03 && s < .062) col = mix(col, vec3(.1), smoothstep(.55, .75, ray)); if (R.x > .0 && R.x < .1 && s > .05) col = mix(col, vec3(.96), .6 * smoothstep(.2, .6, sin(R.x * 420.))); bri = .5; }
    if (pel > .5) { float h = sin(atan(R.z, R.y - uPc.y) * 150.) * .5 + .5; col = uPelo * (.78 + .34 * h); bri = .5; } else if (pel > .1) col = mix(col, uPelo, smoothstep(.1, .5, pel) * .8);
  }
  diffuseColor.rgb = col; vBri = bri;`;
const ROPA = { malla: [0, 0], braga: [1, 0], culote: [0, 1], body: [1, 1] };   // [con corte de braga, de una pieza]
function material(sx, o, med) {
  const m = new T.MeshStandardMaterial({ roughness: .62, metalness: 0 }), c = v => ({ value: new T.Color(v) }), v3 = a => ({ value: new T.Vector3(...a) }), oc = med.oc;
  const u = m.userData.u = { uPiel: c(o.piel), uColor: c(o.color), uCorto: c(o.corto || '#1b2140'), uDet: c(o.det || o.color), uZapas: c(o.zapas || '#ffe04a'), uPelo: c(o.pelo), uCab: { value: 1 }, uRopa: { value: new T.Vector2(...ROPA[o.ropa] || ROPA.malla) }, uCue: { value: med.cab[1] - .012 }, uO1: v3(oc[0]), uO2: v3(oc[1]), uOr: { value: med.or }, uSue: { value: -.955 }, uPc: { value: new T.Vector2(...med.pel) } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 zona; varying vec4 vZ; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvZ = zona; vR = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vZ; varying vec3 vR; uniform vec3 uPiel, uColor, uCorto, uDet, uZapas, uPelo, uO1, uO2; uniform vec2 uPc, uRopa; uniform float uCab, uCue, uOr, uSue; float vBri;').replace('#include <color_fragment>', '#include <color_fragment>\n' + PINTA(sx)).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vBri;'); };
  m.customProgramCacheKey = () => 'cuerpo' + sx; return m;
}
// los huesos que mueven una malla: los nodos del cuerpo y medio giro en cada articulación, para que la piel no se aplaste
export class Huesos extends Atleta {
  constructor(o, med) {
    super(o, med); const cad = this.cad, tr = this.tr, N = this.N = { cad: new T.Group(), trm: new T.Group(), tr, cam: new T.Group(), cab: this.cab };
    N.cad.position.y = -.02; N.trm.position.y = .06; cad.add(N.cad, N.trm); N.cam.position.copy(this.cab.position); tr.add(N.cam);
    for (const k of ['D', 'I']) { const B = this.B[k], P = this.P[k], me = (p, h) => { const n = new T.Group(); n.position.copy(h.position); p.add(n); return n; }; N['h' + k] = B.h; N['c' + k] = B.c; N['H' + k] = P.h; N['R' + k] = P.r; N['P' + k] = P.p; N['hm' + k] = me(tr, B.h); N['cm' + k] = me(B.h, B.c); N['Hm' + k] = me(cad, P.h); N['Rm' + k] = me(P.h, P.r); N['Pm' + k] = me(P.r, P.p); }
    cad.position.y = 0; this.g.updateMatrixWorld(true);   // las mallas están medidas desde el centro de la cadera
  }
  // medio giro en cada articulación, para que la piel no se aplaste
  medios() { const N = this.N, m = (n, a, b) => N[n].quaternion.slerpQuaternions(a, b, .5); N.cad.rotation.set(0, 0, -this.pelvis); m('trm', N.cad.quaternion, N.tr.quaternion); N.trm.position.copy(N.tr.position); m('cam', I, N.cab.quaternion);
    for (const k of ['D', 'I']) { m('hm' + k, I, N['h' + k].quaternion); m('cm' + k, I, N['c' + k].quaternion); m('Hm' + k, N.cad.quaternion, N['H' + k].quaternion); m('Rm' + k, I, N['R' + k].quaternion); m('Pm' + k, I, N['P' + k].quaternion); } }
}
export class Figura extends Huesos {
  constructor(o, fina) {
    super(o, F[o.sx].med); const f = F[o.sx], med = f.med, g = this.g, N = this.N;
    this.mat = material(o.sx, o, med); const s = this.piel = new T.SkinnedMesh(f.geo[fina ? 'a' : 'b'], this.mat); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; g.add(s); s.bind(new T.Skeleton(f.huesos.map(h => N[h])));
    if (o.coleta) { const c = this.col = new T.Group(), L = new T.CatmullRomCurve3([[0, 0], [-.035, .012], [-.062, -.03], [-.07, -.10], [-.062, -.17], [-.05, -.225]].map(p => new T.Vector3(...p, 0))), t = new T.TubeGeometry(L, 14, 1, 9), p = t.attributes.position, R = [.013, .02, .027, .029, .024, .006], C = L.getPointsAt ? null : 0;
      for (let i = 0; i <= 14; i++) { const q = L.getPointAt(i / 14), z = i / 14 * 5, a = Math.min(4, Math.floor(z)), r = R[a] + (R[a + 1] - R[a]) * (z - a); for (let j = 0; j <= 9; j++) { const n = i * 10 + j, on = 1 + .12 * Math.sin(j * 2.8); p.setXYZ(n, q.x + (p.getX(n) - q.x) * r * on, q.y + (p.getY(n) - q.y) * r * on, (p.getZ(n)) * r * on * .85); } } t.computeVertexNormals();
      this.mPelo = new T.MeshStandardMaterial({ color: o.pelo, roughness: .5 }); const me = new T.Mesh(t, this.mPelo); me.castShadow = true; c.add(me); const go = new T.Mesh(new T.TorusGeometry(.0165, .006, 6, 12), new T.MeshLambertMaterial({ color: o.color })); go.rotation.y = Math.PI / 2; go.position.x = -.008; c.add(go); this.mGoma = go.material; c.position.set(med.ojo[0] - .192, med.alto - med.cab[1] - .075, 0); this.cab.add(c); }
    this.ojo = [med.ojo[0] + .01, med.ojo[1], 0]; this.medios();
  }
  verCab(si) { this.cab.visible = si; this.mat.userData.u.uCab.value = si ? 1 : 0; }
  tira() { this.piel.skeleton.dispose(); this.mat.dispose(); }
}
