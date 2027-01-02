// El estadio: la pista con sus medidas, sus líneas, las salidas, los tacos, las vallas, el crono, la luz y el cielo. Lo de alrededor lo pone cada sede.
import * as T from './three.module.min.js';
import { alma } from './sonido.js';
import { ANIMO, lienzo, suelta, cielo as creaCielo, fachadas, SOL, REFLEJO } from './entorno.js';
import { PRUEBAS, OVALOS, RI, REC, ANC, META, NCAL, PEL, RECTA60, cubierta, alto, centroCalle, calles, usaPista, sitio, lugar } from './carrera.js';
import { Gente } from './gente.js';
import { NOCHE, luces, halos, anochece, lejanas } from './noche.js';
import * as marbella from './marbella.js';
import * as valencia from './valencia.js';
import * as vallehermoso from './vallehermoso.js';
import * as pekin from './pekin.js';
import * as losangeles from './losangeles.js';
import * as hayward from './hayward.js';
import * as lanucia from './lanucia.js';
export const SEDES = { lanucia, marbella, valencia, vallehermoso, pekin, losangeles, hayward };
// torres: [[x, y, alto de los focos]…]. Con ellas hay noche; soloNoche: allí no se corre de día
export const puedeDia = k => !!SEDES[k].cfg.torres && !SEDES[k].cfg.soloNoche;
const v3 = (x, y, h = 0) => new T.Vector3(x, h, -y);
let az = 7; const alea = () => (az = (az * 16807) % 2147483647) / 2147483647;

// grano del tartán: miles de puntos claros y oscuros, como la capa rugosa; y césped a pinceladas
const grano = (n, a, z = 1) => lienzo(512, 512, (g, w) => { g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, w); for (let i = 0; i < n; i++) { const t = z * (1 + alea() * 1.8); g.fillStyle = `rgba(${alea() < .6 ? '0,0,30' : '255,255,255'},${alea() * a})`; g.fillRect(alea() * w, alea() * w, t, t); } });
const hierba = () => lienzo(512, 512, (g, w) => { g.fillStyle = '#c9cfc0'; g.fillRect(0, 0, w, w); for (let i = 0; i < 15000; i++) { const x = alea() * w, y = alea() * w, k = alea(); g.strokeStyle = k < .45 ? `rgba(20,45,10,${.12 + alea() * .3})` : k < .9 ? `rgba(245,255,215,${.1 + alea() * .32})` : `rgba(215,195,120,${alea() * .35})`; g.lineWidth = 1 + alea(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + alea() * 8 - 4, y - 5 - alea() * 9); g.stroke(); } });

// el tartán de cerca: granos de caucho de 2 a 4 mm, unos encima de otros, con su altura
const relieve = { get color() { return this._c ??= granos(true); }, get alto() { return this._a ??= granos(false); } };
function granos(col) { let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const t = lienzo(1024, 1024, (g, w) => { g.fillStyle = col ? '#cfcfd4' : '#3a3a3a'; g.fillRect(0, 0, w, w); for (let i = 0; i < 90000; i++) { const x = r() * w, y = r() * w, a = .8 + r() * 1.3, h = r(), c = Math.round(col ? 186 + h * 69 : 70 + h * 185); g.fillStyle = `rgb(${c},${c},${c})`; for (const [u, v] of [[0, 0], [x < 5 ? w : x > w - 5 ? -w : 0, y < 5 ? w : y > w - 5 ? -w : 0]]) { g.beginPath(); g.ellipse(x + u, y + v, a, a * (.6 + .4 * r()), h * 3, 0, 6.3); g.fill(); } } }, col); t.userData.comun = true; return t; }

// suelta de la memoria todo lo de una pista
export function sueltaMundo(E, lib) { lib.gente?.tira(); const L = new Set(); lib.sol.shadow.map?.dispose(); lib.sol.shadow.map = null; E.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of [o.material].flat()) if (m) { L.add(m.map); L.add(m.emissiveMap); m.dispose(); } }); L.forEach(t => !t?.userData?.comun && t?.dispose()); lib.tartan(false); lib.env?.dispose(); lib.led?.t.dispose(); lib.focos?.luces.forEach(s => s.dispose()); }
// noche: con la luz de los focos (si la pista los tiene). compe: de quién son las vallas electrónicas
export function creaMundo(lib, id = 'marbella', { noche = false, compe = 'auto' } = {}) {
  const S = SEDES[id] || marbella, K0 = S.cfg, no = !!K0.torres && (noche || !!K0.soloNoche), K = no ? { ...K0, niebla: K0.niebla === null ? null : NOCHE.niebla, cielo: NOCHE.cielo, brillo: .2, ...K0.deNoche } : K0, L = no ? { ...K0.luz, hemi: NOCHE.hemi, reflejo: NOCHE.reflejo, expo: NOCHE.expo, fuerza: 0 } : K.luz || {}; lib.noche = no; usaPista(K.ovalo); const RE = RI + (K.calles || NCAL) * ANC, NL = K.calles || NCAL, C = { linea: '#ffffff', ...K.col };
  const P0 = L.sol || [-70, 95, -110]; SOL.set(...P0).normalize(); REFLEJO.set(...(L.reflejo || [.8, .89, .96]));   // lo usan el cielo, las sombras de los árboles y el brillo del suelo
  const E = new T.Scene(); if (K.niebla !== null) E.fog = new T.Fog(...(K.niebla || ['#c9dae5', 220, 2100])); if (K.fondo) E.background = new T.Color(K.fondo);
  const he = L.hemi || ['#e6f1ff', '#b8a58a', 1.75]; lib.hemi = new T.HemisphereLight(...he); E.add(lib.hemi); lib.luz = { hemi: he, fuerza: L.fuerza ?? 2.7, pista: K.col.pista, expo: L.expo };
  const sol = new T.DirectionalLight(L.color || '#fff0d2', L.fuerza ?? 2.7); sol.position.set(...P0); E.add(sol, sol.target); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 10, far: 330 }); sol.shadow.bias = -.0012; sol.shadow.normalBias = .02;
  const fo = lib.focos = no ? luces(E, K.torres) : null; if (fo) sol.visible = sol.castShadow = false;
  const cie = K.cielo === null ? null : creaCielo(K.cielo); if (cie) E.add(cie);

  // suelo pintado por capas, sin profundidad: cada capa encima de la anterior
  let capa = -18; const tex = grano(60000, .2, 1.1), tTie = grano(26000, .22, 1.6), tHier = hierba();
  const suelo = (ge, color, o = {}) => { const m = new T.Mesh(ge, o.mat || suelta(new T.MeshLambertMaterial({ color, map: o.map || tex, depthWrite: false, side: T.DoubleSide }), ...(o.r || [.16, .14, .12]))); m.renderOrder = capa++; m.receiveShadow = !!o.sombra; E.add(m); return m; };
  const forma = (P, hueco) => { const s = new T.Shape(P.map(p => new T.Vector2(p[0], p[1]))); if (Array.isArray(hueco?.[0])) s.holes.push(new T.Path(hueco.map(p => new T.Vector2(p[0], p[1])))); const g = new T.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; }, rect = (x0, y0, x1, y1) => forma([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  const une = L => { let n = 0, m = 0; L.forEach(g => { if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); n += g.attributes.position.count; m += g.index.count; }); const p = new Float32Array(n * 3), q = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = new Uint32Array(m); let a = 0, b = 0; L.forEach(g => { p.set(g.attributes.position.array, a * 3); q.set(g.attributes.normal.array, a * 3); uv.set(g.attributes.uv.array, a * 2); g.index.array.forEach(i => ix[b++] = i + a); a += g.attributes.position.count; }); const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(p, 3)); r.setAttribute('normal', new T.BufferAttribute(q, 3)); r.setAttribute('uv', new T.BufferAttribute(uv, 2)); r.setIndex(new T.BufferAttribute(ix, 1)); return r; };
  const escUV = (g, k) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / k, u.getY(i) / k); return g; };
  // cinta a lo largo del óvalo, entre dos radios
  const cinta = (r0, r1, d0 = 0, d1 = null) => { const W = 2 * Math.PI * RI + 2 * REC, N = 220; d1 ??= W; const n = Math.max(2, Math.ceil(N * (d1 - d0) / W)), p = [], uv = [], ix = [], no = []; for (let i = 0; i <= n; i++) { const d = d0 + (d1 - d0) * i / n; for (const r of [r0, r1]) { const s = sitio(i === n && d1 === W ? W - 1e-6 : d, RI, r); p.push(s[0], alto(s[0], s[1]), -s[1]); no.push(0, 1, 0); uv.push(d / 1.3, (r - RI) / 1.3); } if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
  const caja = (w, h, d, c, x, y, z, ry = 0, o = {}) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color: c, ...o })); m.position.set(x, z + h / 2, -y); m.rotation.y = ry; E.add(m); return m; };
  const horm = lienzo(256, 256, (g, w) => { g.fillStyle = '#f0eee9'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${alea() < .6 ? '60,55,45' : '255,255,255'},${alea() * .055})`; g.fillRect(alea() * w, alea() * w, 1 + alea() * 4, 1 + alea() * 9); } g.fillStyle = 'rgba(60,55,45,.35)'; g.fillRect(0, 0, 2, w); });
  // edificios: L = [[alto, [[x, y]…]]…]. fuera(P): los que no se pintan
  const edificios = (lista, fuera = () => false, tono) => { const F = fachadas(tono, no), G = F.map(() => [[], []]); lista.forEach(([h, P], i) => { if (fuera(P)) return; const k = i % 6, pon = (P, d, z) => { const g = new T.ExtrudeGeometry(new T.Shape(P.map(p => new T.Vector2(...p))), { depth: d, bevelEnabled: false }); { const u = g.attributes.uv, f = Math.max(1, Math.round(d / 3.1)) * 3.1 / d, l = g.groups[1]; for (let j = l.start; j < l.start + l.count; j++) u.setY(j, (u.getY(j) - 1) * f); } g.translate(0, 0, z); g.rotateX(-Math.PI / 2); g.groups.forEach(q => G[k][q.materialIndex].push([g, q.start, q.count])); }; pon(P, h, 0);
      if (h > 12) { const x = P.reduce((a, p) => a + p[0], 0) / P.length, y = P.reduce((a, p) => a + p[1], 0) / P.length; pon([[x - 3, y - 2], [x + 3, y - 2], [x + 3, y + 2], [x - 3, y + 2]], 2.8, h); } });
    G.forEach((q, k) => q.forEach((L, m) => { const n = L.reduce((a, l) => a + l[2], 0), g = new T.BufferGeometry(); for (const [a, z] of [['position', 3], ['normal', 3], ['uv', 2]]) { const d = new Float32Array(n * z); let o = 0; for (const [e, s, c] of L) { d.set(e.attributes[a].array.subarray(s * z, (s + c) * z), o); o += c * z; } g.setAttribute(a, new T.BufferAttribute(d, z)); } E.add(new T.Mesh(g, F[k][m])); })); };
  // varias geometrías en una malla de un color
  const malla = (L, color, o = {}) => { const m = new T.Mesh(une(L), o.mat || new T.MeshLambertMaterial({ color, ...o })); E.add(m); return m; };
  // el crono: un lienzo que comparten el de meta y las pantallas del estadio
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const tCrono = new T.CanvasTexture(cv); tCrono.colorSpace = T.SRGBColorSpace;
  const X = { E, lib, sol, suelo, forma, rect, une, escUV, cinta, caja, edificios, malla, tex, tTie, tHier, horm, tCrono, C, RE, lienzo, noche: no, siguiente: () => capa++ };

  S.antes(X);
  suelo(cinta(0, RI), C.fondo, { map: tex, r: [.2, .2, .2] }); S.campo?.(X);
  // la recta de 100 y 110 m sale por detrás de la curva
  const XS = META - (K.chute || 118), br = K.brillo ?? .34, op = { map: tex, sombra: 1, r: [.2, .17, br] }, al = !cubierta;
  const TA = [], tar = (g, c) => { const m = suelo(g, c, op); TA.push([m, m.material]); };   // el tartán: liso o, en las calidades altas, con relieve
  if (al) tar(escUV(rect(XS, -RE - .3, -META, -RI + .3), 1.3), C.pista);
  tar(cinta(RI, RE), C.pista);
  tar(une(Array.from({ length: NL >> 1 }, (_, i) => i * 2 + 1).filter(i => i < NL).flatMap(i => [cinta(RI + i * ANC, RI + (i + 1) * ANC), ...(al ? [escUV(rect(XS, -RI - (i + 1) * ANC, -META, -RI - i * ANC), 1.3)] : [])])), C.pista2);
  lib.tartanes = TA.map(q => q[0]); lib.tartan = (fino, ani) => TA.forEach(q => { if (fino && !q[2]) { q[2] = suelta(new T.MeshStandardMaterial({ color: q[1].color, map: relieve.color, bumpMap: relieve.alto, bumpScale: 1.1, roughness: no ? .6 : .86, metalness: 0, depthWrite: false, side: T.DoubleSide }), ...op.r); } if (q[2]) relieve.color.anisotropy = relieve.alto.anisotropy = ani; q[0].material = fino ? q[2] : q[1]; });
  suelo(une(Array.from({ length: NL + 1 }, (_, i) => [cinta(RI + i * ANC - .025, RI + i * ANC + .025), ...(al ? [rect(XS, -RI - i * ANC - .025, -META, -RI - i * ANC + .025)] : [])]).flat()), C.linea);
  suelo(une(al ? [rect(META - .05, -RE, META, -RI), rect(META - 100.05, -RE, META - 100, -RI), rect(META - 110.05, -RE, META - 110, -RI)] : [rect(META - .05, -RE, META, -RI)]), C.linea);
  // marcas fijas de cada calle: zonas de relevo del 4×100, de 30 m (amarillo) y sitio de las vallas de 400 (verde), 110 (azul) y 100 (amarillo)
  if (al) { const M = (pr, S, w, a) => une(S.flatMap(q => Array.from({ length: 8 }, (_, i) => [-1, 1].map(l => { const c = i + 1, h = lugar(pr, c, q, RI + (c - .5) * ANC - (RI + ANC * (c - 1) + .52) + l * (ANC / 2 - .025 - a / 2)), g = new T.PlaneGeometry(w, a); g.rotateZ(h[2]); g.rotateX(-Math.PI / 2); g.translate(h[0], 0, -h[1]); return g; })).flat())), dz = (a, b) => Array.from({ length: 10 }, (_, i) => a + i * b);
    suelo(M('400 m', [80, 110, 180, 210, 280, 310], .06, .28), '#f2cf45'); suelo(M('400 m', dz(45, 35), .1, .12), '#3f8f5a'); suelo(M('110 m vallas', dz(13.72, 9.14), .06, .1), '#2747b8'); suelo(M('100 m vallas', dz(13, 8.5), .06, .1), '#f2cf45'); }
  // cuadros de meta
  suelo(une(Array.from({ length: NL }, (_, i) => rect(META + .15, -RI - (i + .5) * ANC - .3, META + .75, -RI - (i + .5) * ANC + .3))), C.cuadro || '#f3f4ff');
  const nums = lienzo(1024, 128, (g) => { g.fillStyle = '#fff'; g.font = '900 120px Barlow, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 8; i++) g.fillText(i + 1, 64 + i * 128, 70); }); nums.wrapS = nums.wrapT = T.ClampToEdgeWrapping;
  const posa = g => { const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, alto(q.getX(i), -q.getZ(i))); return g; };   // en la cuesta, cada esquina a su altura
  const cifra = (n, x, y, a) => { const g = new T.PlaneGeometry(.75, .95), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, (n - 1 + u.getX(i)) / 8); g.rotateZ(a - Math.PI / 2); g.rotateX(-Math.PI / 2); g.translate(x, 0, -y); return posa(g); };
  const pinta = new T.Group(); E.add(pinta); const mNum = new T.MeshBasicMaterial({ map: nums, transparent: true, depthWrite: false }), mBl = new T.MeshLambertMaterial({ color: C.linea, depthWrite: false, side: T.DoubleSide }), cSal = capa++, cVa = capa++;
  if (PEL) { const m = new T.Mesh(cinta(RI, RE + .02), new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })); m.renderOrder = -1.5; m.position.y = -.004; E.add(m); }   // la cuesta tapa lo que queda detrás

  // ---------- lo que tiene bulto ----------
  const mBor = new T.MeshLambertMaterial({ color: '#f4f5ff' });
  { const p = cinta(RI - .06, RI); p.attributes.position.array.forEach((_, i, a) => { if (i % 3 === 1) a[i] += .05; }); const b = new T.Mesh(p, mBor); E.add(b); }
  S.despues(X); lib.publico ??= new T.Group(); if (no) { anochece(E); lejanas(X); halos(X, K.halos || K.torres, K.radioHalo); } lib.compe = k => lib.led?.pon(k === 'auto' ? K.compe || 'nacional' : k); lib.compe(compe);
  // crono de meta
  caja(.12, 1.1, .12, '#2b3040', META + .1, -RI + 1.2, 0); const mc = Object.assign(new T.MeshBasicMaterial({ map: tCrono }), { userData: { luz: 1 } }), rel = new T.Mesh(new T.BoxGeometry(.25, .62, 1.65), [new T.MeshLambertMaterial({ color: '#15192b' }), mc, ...Array(4).fill(new T.MeshLambertMaterial({ color: '#15192b' }))]); rel.position.copy(v3(META + .1, -RI + 1.2, 1.4)); E.add(rel);
  let ultRel = ''; lib.reloj = s => { if (s === ultRel) return; ultRel = s; const g = cv.getContext('2d'); g.fillStyle = '#0c0f1c'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#ffd23f'; g.font = '700 72px Barlow, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 128, 52); tCrono.needsUpdate = true; }; lib.reloj('0,0');

  // lo que cambia con la prueba: salidas, tacos y vallas
  const mBlanca = new T.MeshLambertMaterial({ color: '#fff' }), mNegra = new T.MeshLambertMaterial({ color: '#20243a' }), mTaco = new T.MeshLambertMaterial({ color: '#e8503a' });
  lib.monta = (p, sx, miCalle, solo, lado = () => 1) => {
    lib.gente ??= new Gente(E, lib); lib.gente.monta(p); pinta.traverse(o => o.geometry && o.geometry.dispose()); pinta.clear(); const Q = PRUEBAS[p], L = [], N = [], V = [];
    const raya = (r0, r1, x, y, a, w) => { const g = new T.PlaneGeometry(w, r1 - r0); g.rotateZ(a); g.rotateX(-Math.PI / 2); g.translate(x, 0, -y); return posa(g); }, [k, ancho] = centroCalle(p), G = lib.tacos = new T.Group(); pinta.add(G);
    for (const c of calles(p)) { const s = lugar(p, c, 0), q = lugar(p, c, 0, k), n = lugar(p, c, 2.2, k); L.push(raya(0, ancho, q[0], q[1], q[2], .05)); N.push(cifra(c, n[0], n[1], n[2]));
      if (Q.tacos && (!solo || c === miCalle)) { const g = new T.Group(); for (const [x, z] of [[-.55, .1], [-.8, -.1]]) { const b = new T.Mesh(new T.BoxGeometry(.13, .14, .11), mTaco); b.position.set(x - .1, .08, z * lado(c)); b.rotation.z = -.6; g.add(b); } const r = new T.Mesh(new T.BoxGeometry(.8, .04, .06), mNegra); r.position.set(-.62, .03, 0); g.add(r); g.position.copy(v3(s[0], s[1], alto(s[0], s[1]))); g.rotation.y = s[2]; G.add(g); }
      if (Q.v) for (let i = 0; i < 10; i++) { const h = lugar(p, c, Q.v.d1 + i * Q.v.dv, k); V.push([h, i]); } }
    const a = new T.Mesh(une(L), mBl); a.renderOrder = cSal; const b = new T.Mesh(une(N), mNum); b.renderOrder = cSal; pinta.add(a, b);
    if (V.length) { const h = Q.v.h[sx], n = V.length, q = new T.Matrix4(), r = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), e = new T.Vector3(1, 1, 1), po = new T.Vector3(), pone = (g, m, L) => { const I = new T.InstancedMesh(g, m, n * L.length); let k = 0; V.forEach(([s]) => L.forEach(l => { r.setFromAxisAngle(Y, s[2]); po.set(l[0], l[1], l[2]).applyQuaternion(r).add(v3(s[0], s[1])); q.compose(po, r, e); I.setMatrixAt(k++, q); })); I.castShadow = true; I.frustumCulled = false; pinta.add(I); };
      pone(new T.BoxGeometry(.025, .07, 1.18), mBlanca, [[0, h - .035, 0]]); pone(new T.BoxGeometry(.03, .072, .2), mNegra, [[0, h - .035, .49], [0, h - .035, 0], [0, h - .035, -.49]]); pone(new T.BoxGeometry(.03, h, .03), mBlanca, [[0, h / 2, .55], [0, h / 2, -.55]]); pone(new T.BoxGeometry(.7, .035, .045), mNegra, [[-.33, .02, .55], [-.33, .02, -.55]]); }
  };
  const otro = lib.pasa; lib.sigue = (x, y) => { fo?.sigue(x, y); sol.target.position.set(x, 0, -y); sol.position.set(x + P0[0], P0[1], -y + P0[2]); }; lib.pasa = t => { ANIMO.value.set(t, alma.e); lib.gente?.pasa(t); lib.led?.pasa(t); if (cie) cie.material.uniforms.t.value = t; otro?.(t); }; lib.grada = K.grada; lib.asiento = K.asiento || K.grada; lib.dron = K.dron || 13;
  lib.sol = sol; return E;
}
