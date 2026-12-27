// El estadio: pista de la Mar Bella con sus medidas, la grada, la playa, el mar y los edificios de alrededor en su sitio.
import * as T from './three.module.min.js';
import { PISTA } from './pista.js';
import { PRUEBAS, RI, REC, ANC, META, sitio, lugar } from './carrera.js';
const RE = RI + 8 * ANC, C = { pista: '#8c97e0', pista2: '#99a3e8', linea: '#ffffff', fondo: '#c9cdec', campo: '#4f8444', arena: '#ecd9ad', suelo: '#c9bda6', verde: '#7d9358', calle: '#8b8d92', mar: '#1b7f8c' };
const v3 = (x, y, h = 0) => new T.Vector3(x, h, -y);
let az = 7; const alea = () => (az = (az * 16807) % 2147483647) / 2147483647;

function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace; return t; }
const grano = (n, a) => lienzo(256, 256, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${alea() < .5 ? '0,0,30' : '255,255,255'},${alea() * a})`; g.fillRect(alea() * w, alea() * w, 1 + alea() * 2.5, 1 + alea() * 2.5); } });

export function creaMundo(lib) {
  const E = new T.Scene(), cielo = new T.Color('#cfe6f2'); E.fog = new T.Fog(cielo, 260, 1900);
  E.add(new T.HemisphereLight('#e6f1ff', '#b8a58a', 1.75));
  const sol = new T.DirectionalLight('#fff0d2', 2.7); sol.position.set(-70, 95, -110); E.add(sol, sol.target); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 10, far: 330 }); sol.shadow.bias = -.0012; sol.shadow.normalBias = .02;
  // cielo: del azul de arriba a la bruma del horizonte
  E.add(Object.assign(new T.Mesh(new T.SphereGeometry(2400, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: new T.Vector3(-70, 95, -110).normalize() } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 s;void main(){vec3 d=normalize(p);float h=clamp(d.y,0.,1.);vec3 c=mix(vec3(.83,.92,.96),vec3(.16,.47,.80),pow(h,.55));float k=max(dot(d,s),0.);c+=vec3(1.,.85,.6)*(pow(k,700.)*1.2+pow(k,14.)*.22);gl_FragColor=vec4(c,1.);}' })), { renderOrder: -20 }));

  // suelo pintado por capas, sin profundidad: cada capa encima de la anterior
  let capa = -18; const tex = grano(9000, .055), tHier = grano(14000, .17);
  const suelo = (ge, color, o = {}) => { const m = new T.Mesh(ge, new T.MeshLambertMaterial({ color, map: o.map || null, depthWrite: false, side: T.DoubleSide })); m.renderOrder = capa++; m.receiveShadow = !!o.sombra; E.add(m); return m; };
  const forma = P => { const s = new T.Shape(P.map(p => new T.Vector2(p[0], p[1]))), g = new T.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; }, rect = (x0, y0, x1, y1) => forma([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
  const une = L => { let n = 0, m = 0; L.forEach(g => { n += g.attributes.position.count; m += g.index.count; }); const p = new Float32Array(n * 3), q = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = new Uint32Array(m); let a = 0, b = 0; L.forEach(g => { p.set(g.attributes.position.array, a * 3); q.set(g.attributes.normal.array, a * 3); uv.set(g.attributes.uv.array, a * 2); g.index.array.forEach(i => ix[b++] = i + a); a += g.attributes.position.count; }); const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(p, 3)); r.setAttribute('normal', new T.BufferAttribute(q, 3)); r.setAttribute('uv', new T.BufferAttribute(uv, 2)); r.setIndex(new T.BufferAttribute(ix, 1)); return r; };
  const escUV = (g, k) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / k, u.getY(i) / k); return g; };
  // cinta a lo largo del óvalo, entre dos radios
  const cinta = (r0, r1, d0 = 0, d1 = null) => { const W = 2 * Math.PI * RI + 2 * REC, N = 220; d1 ??= W; const n = Math.max(2, Math.ceil(N * (d1 - d0) / W)), p = [], uv = [], ix = [], no = []; for (let i = 0; i <= n; i++) { const d = d0 + (d1 - d0) * i / n; for (const r of [r0, r1]) { const s = sitio(i === n && d1 === W ? W - 1e-6 : d, RI, r); p.push(s[0], 0, -s[1]); no.push(0, 1, 0); uv.push(d / 2.5, (r - RI) / 2.5); } if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };

  const tMar = lienzo(512, 512, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (let i = 0; i < 1500; i++) { const y = alea() * w, l = 10 + alea() * 60; g.strokeStyle = alea() < .55 ? `rgba(0,50,80,${alea() * .28})` : `rgba(255,255,255,${.3 + alea() * .5})`; g.lineWidth = 1 + alea() * 2; g.beginPath(); const x = alea() * w; g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 3, x + l, y); g.stroke(); } });
  const mar = suelo(escUV(rect(-2300, 70, 2300, 2300), 90), C.mar, { map: tMar });
  suelo(escUV(rect(-2300, -2300, 2300, 92), 14), C.suelo, { map: tHier });
  suelo(escUV(forma([[-700, 60], [700, 40], [700, 88], [300, 112], [-60, 106], [-260, 128], [-700, 150]]), 9), C.arena, { map: tHier });
  suelo(escUV(une(PISTA.arena.map(forma)), 9), C.arena, { map: tHier });
  suelo(escUV(une(PISTA.verde.map(forma)), 8), C.verde, { map: tHier });
  suelo(une(PISTA.calles.flatMap(([w, L]) => L.slice(1).map((b, i) => { const a = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * w / 2, y = (b[0] - a[0]) / l * w / 2; return forma([[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]]); }))), C.calle);
  suelo(escUV(cinta(0, RE + 4.5), 1), '#d8d0bf', { map: tHier });
  suelo(escUV(cinta(0, RI), 1), C.fondo, { map: tex }); suelo(escUV(rect(-50, -33, 50, 33), 7), C.campo, { map: tHier });
  for (let i = 0; i < 5; i++) suelo(rect(-50 + i * 20, -33, -40 + i * 20, 33), '#5b9150').material.opacity = 1;
  suelo(une([rect(-47, -31, 47, -30.88), rect(-47, 30.88, 47, 31), rect(-47, -31, -46.88, 31), rect(46.88, -31, 47, 31), rect(-.06, -31, .06, 31)]), '#eef4ea');
  // la recta de 100 y 110 m sale por detrás de la curva
  const XS = META - 124; suelo(escUV(rect(XS, -RE - .3, -META, -RI + .3), 2.5), C.pista, { map: tex, sombra: 1 });
  suelo(cinta(RI, RE), C.pista, { map: tex, sombra: 1 });
  suelo(une([1, 3, 5, 7].flatMap(i => [cinta(RI + i * ANC, RI + (i + 1) * ANC), rect(XS, -RI - (i + 1) * ANC, -META, -RI - i * ANC)])), C.pista2, { map: tex, sombra: 1 });
  suelo(une(Array.from({ length: 9 }, (_, i) => [cinta(RI + i * ANC - .025, RI + i * ANC + .025), rect(XS, -RI - i * ANC - .025, -META, -RI - i * ANC + .025)]).flat()), C.linea);
  suelo(une([rect(META - .05, -RE, META, -RI), rect(META - 100.05, -RE, META - 100, -RI), rect(META - 110.05, -RE, META - 110, -RI)]), C.linea);
  // cuadros de meta
  suelo(une(Array.from({ length: 8 }, (_, i) => rect(META + .15, -RI - (i + .5) * ANC - .3, META + .75, -RI - (i + .5) * ANC + .3))), '#f3f4ff');
  const nums = lienzo(1024, 128, (g) => { g.fillStyle = '#fff'; g.font = '900 120px Barlow, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 8; i++) g.fillText(i + 1, 64 + i * 128, 70); }); nums.wrapS = nums.wrapT = T.ClampToEdgeWrapping;
  const cifra = (n, x, y, a) => { const g = new T.PlaneGeometry(.75, .95), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, (n - 1 + u.getX(i)) / 8); g.rotateZ(a - Math.PI / 2); g.rotateX(-Math.PI / 2); g.translate(x, 0, -y); return g; };
  const pinta = new T.Group(); E.add(pinta); const mNum = new T.MeshBasicMaterial({ map: nums, transparent: true, depthWrite: false }), mBl = new T.MeshLambertMaterial({ color: C.linea, depthWrite: false, side: T.DoubleSide }), cSal = capa++, cVa = capa++;

  // ---------- lo que tiene bulto ----------
  const mBor = new T.MeshLambertMaterial({ color: '#f4f5ff' });
  { const p = cinta(RI - .06, RI); p.attributes.position.array.forEach((_, i, a) => { if (i % 3 === 1) a[i] = .05; }); const b = new T.Mesh(p, mBor); E.add(b); }
  const caja = (w, h, d, c, x, y, z, ry = 0, o = {}) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color: c, ...o })); m.position.set(x, z + h / 2, -y); m.rotation.y = ry; E.add(m); return m; };
  // grada, con su perfil real: 100 m junto a la recta de meta
  for (let i = 0; i < 7; i++) caja(98, .45 * (i + 1), 1.25, i % 2 ? '#dcd8d0' : '#cbc6bb', 10, -54 - i * 1.25, 0);
  caja(98, 4.2, .3, '#b9b3a7', 10, -62.6, 0); caja(74, .25, 9.5, '#f5f6f8', 10, -59.6, 7.2); for (let x = -26; x <= 46; x += 12) caja(.22, 7.2, .22, '#8b909c', x, -62.2, 0);
  caja(98, 1, .08, '#4c5bc4', 10, -52.9, 0);
  { const n = 330, g = new T.CapsuleGeometry(.2, .42, 3, 6), m = new T.InstancedMesh(g, new T.MeshLambertMaterial(), n), h = new T.InstancedMesh(new T.SphereGeometry(.13, 8, 6), new T.MeshLambertMaterial(), n), q = new T.Matrix4(), co = ['#ffffff', '#e8503a', '#ffd23f', '#2f49c7', '#23b5a6', '#1d2338', '#f2a7b8', '#8ec6ff'], pi = ['#f0c9a8', '#c98d62', '#7a4a2e', '#e2b088'];
    for (let i = 0; i < n; i++) { const f = Math.floor(alea() * 7), x = -37 + alea() * 94, y = -54.1 - f * 1.25; q.makeTranslation(x, .45 * (f + 1) + .42, -y); m.setMatrixAt(i, q); m.setColorAt(i, new T.Color(co[i % 8])); q.makeTranslation(x, .45 * (f + 1) + .97, -y); h.setMatrixAt(i, q); h.setColorAt(i, new T.Color(pi[(i * 7) % 4])); }
    const gr = lib.publico = new T.Group(); gr.add(m, h); E.add(gr); }
  // edificios
  const vent = lienzo(64, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#7f95ab'; g.fillRect(6, 18, 22, 30); g.fillRect(36, 18, 22, 30); g.fillStyle = '#d8dde2'; g.fillRect(0, 60, 64, 4); }); vent.repeat.set(1 / 7, 1 / 3.1);
  const tonos = ['#f1ece2', '#e3d3bf', '#d9dfe6', '#c98f73', '#f6f4ef', '#b9c2cc'].map(c => { const L = new T.MeshLambertMaterial({ color: c, map: vent }), A = new T.MeshLambertMaterial({ color: c }); return [A, L]; });
  PISTA.edificios.forEach(([h, P], i) => { if (P.some(p => Math.abs(p[0]) < 70 && Math.abs(p[1]) < 74)) return; const g = new T.ExtrudeGeometry(new T.Shape(P.map(p => new T.Vector2(...p))), { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); E.add(new T.Mesh(g, tonos[i % 6])); });
  // árboles y palmeras
  { const L = PISTA.arboles.filter(a => { const y = a[1], x = a[0]; return !(Math.abs(x) < 92 && y > -53 && y < 52) && !(y < -50 && y > -72 && x > -45 && x < 66); }); for (let i = 0; i < 150; i++) { const x = -330 + alea() * 660, y = -88 - alea() * 90; L.push([x, y]); } for (let x = -110; x < 130; x += 11) L.push([x + alea() * 3, 58 + alea() * 2, 1]);
    const co = L.filter(a => !a[2]), pa = L.filter(a => a[2]), q = new T.Matrix4(), e = new T.Vector3(), r = new T.Quaternion(), p = new T.Vector3(), tr = new T.InstancedMesh(new T.CylinderGeometry(.13, .22, 1, 6), new T.MeshLambertMaterial({ color: '#8b7258' }), L.length), cp = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: '#fff', flatShading: true }), co.length * 2);
    L.forEach((a, i) => { const h = a[2] ? 6.5 + alea() * 2 : 2.6 + alea(); a[3] = h; q.compose(p.set(a[0], h / 2, -a[1]), r.identity(), e.set(1, h, 1)); tr.setMatrixAt(i, q); });
    co.forEach((a, i) => { for (let k = 0; k < 2; k++) { const s = 1.6 + alea() * 1.1; q.compose(p.set(a[0] + (k ? alea() - .5 : 0) * 1.6, a[3] + .9 + k * .9, -a[1] + (k ? alea() - .5 : 0) * 1.6), r.setFromAxisAngle(new T.Vector3(0, 1, 0), alea() * 6), e.set(s, s * .82, s)); cp.setMatrixAt(i * 2 + k, q); cp.setColorAt(i * 2 + k, new T.Color().setHSL(.24 + alea() * .06, .32, .3 + alea() * .12)); } });
    const ho = new T.PlaneGeometry(.55, 3, 1, 5), po = ho.attributes.position; for (let i = 0; i < po.count; i++) { const y = po.getY(i) + 1.5; po.setXYZ(i, po.getX(i) * (1 - y / 3.6), .5 * y - .27 * y * y, y * .9); } ho.computeVertexNormals(); const pm = new T.InstancedMesh(ho, new T.MeshLambertMaterial({ color: '#5f8a3c', side: T.DoubleSide }), pa.length * 11);
    pa.forEach((a, i) => { for (let k = 0; k < 11; k++) { q.compose(p.set(a[0], a[3], -a[1]), r.setFromAxisAngle(new T.Vector3(0, 1, 0), k * .571 + i), e.set(1, 1, 1)); pm.setMatrixAt(i * 11 + k, q); } }); E.add(tr, cp, pm); }
  // valla del recinto, focos, espigón y barcos
  { const P = [], g = new T.BufferGeometry(); for (let i = 0; i <= 90; i++) { const s = sitio(i * 4.6, RI, RE + 5.4); if (s[1] < -48 && s[0] > -44 && s[0] < 64) continue; P.push(v3(s[0], s[1], 0), v3(s[0], s[1], 1.15)); } g.setFromPoints(P); E.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#7e8698' }))); const Q = []; for (const h of [1.15, .6]) for (let i = 0; i < 90; i++) { const a = sitio(i * 4.6, RI, RE + 5.4), b = sitio((i + 1) * 4.6, RI, RE + 5.4); if (a[1] < -48 && a[0] > -48 && a[0] < 66) continue; Q.push(v3(a[0], a[1], h), v3(b[0], b[1], h)); } E.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(Q), new T.LineBasicMaterial({ color: '#7e8698' }))); }
  for (const [x, y] of [[-62, -55], [72, -55], [-62, 53], [62, 53]]) { caja(.4, 24, .4, '#d5d9de', x, y, 0); caja(4.2, 1.6, .5, '#f7f8fa', x, y, 23, y > 0 ? Math.PI : 0); }
  for (let i = 0; i < 26; i++) caja(6 + alea() * 3, 1.6 + alea() * 1.4, 5 + alea() * 3, '#a39b8e', -232 - i * .8, 120 + i * 6.2, -.3, alea());
  for (const [x, y, s] of [[60, 560, 1], [-120, 800, 1.2], [230, 720, .9]]) { const b = new T.Mesh(new T.ConeGeometry(6 * s, 22 * s, 3), new T.MeshLambertMaterial({ color: '#fff' })); b.position.copy(v3(x, y, 12 * s)); b.scale.z = .15; E.add(b); caja(13 * s, 1.6, 4, '#e8503a', x, y, 0); }
  // crono y arco de meta
  caja(.12, 1.1, .12, '#2b3040', META + .1, -RI + 1.2, 0); const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const tc = new T.CanvasTexture(cv); tc.colorSpace = T.SRGBColorSpace; const mc = new T.MeshBasicMaterial({ map: tc }), rel = new T.Mesh(new T.BoxGeometry(.25, .62, 1.65), [new T.MeshLambertMaterial({ color: '#15192b' }), mc, ...Array(4).fill(new T.MeshLambertMaterial({ color: '#15192b' }))]); rel.position.copy(v3(META + .1, -RI + 1.2, 1.4)); E.add(rel);
  let ultRel = ''; lib.reloj = s => { if (s === ultRel) return; ultRel = s; const g = cv.getContext('2d'); g.fillStyle = '#0c0f1c'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#ffd23f'; g.font = '700 72px Barlow, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 128, 52); tc.needsUpdate = true; }; lib.reloj('0,0');

  // lo que cambia con la prueba: salidas, tacos y vallas
  const mBlanca = new T.MeshLambertMaterial({ color: '#fff' }), mNegra = new T.MeshLambertMaterial({ color: '#20243a' }), mTaco = new T.MeshLambertMaterial({ color: '#e8503a' });
  lib.monta = (p, sx, miCalle, solo, lado = () => 1) => {
    pinta.traverse(o => o.geometry && o.geometry.dispose()); pinta.clear(); const Q = PRUEBAS[p], L = [], N = [], V = [];
    const raya = (r0, r1, x, y, a, w) => { const g = new T.PlaneGeometry(w, r1 - r0); g.rotateZ(a); g.rotateX(-Math.PI / 2); g.translate(x, 0, -y); return g; };
    for (let c = 1; c <= 8; c++) { const s = lugar(p, c, 0), cen = RI + (c - .5) * ANC, k = cen - (RI + ANC * (c - 1) + .52), q = lugar(p, c, 0, k); L.push(raya(0, ANC, q[0], q[1], q[2], .05)); if (!Q.recta || true) { const n = lugar(p, c, 2.2, k); N.push(cifra(c, n[0], n[1], n[2])); }
      if (Q.tacos && (!solo || c === miCalle)) { const g = new T.Group(); for (const [x, z] of [[-.55, .1], [-.8, -.1]]) { const b = new T.Mesh(new T.BoxGeometry(.13, .14, .11), mTaco); b.position.set(x - .1, .08, z * lado(c)); b.rotation.z = -.6; g.add(b); } const r = new T.Mesh(new T.BoxGeometry(.8, .04, .06), mNegra); r.position.set(-.62, .03, 0); g.add(r); g.position.copy(v3(s[0], s[1])); g.rotation.y = s[2]; pinta.add(g); }
      if (Q.v) for (let i = 0; i < 10; i++) { const h = lugar(p, c, Q.v.d1 + i * Q.v.dv, k); V.push([h, i]); } }
    const a = new T.Mesh(une(L), mBl); a.renderOrder = cSal; const b = new T.Mesh(une(N), mNum); b.renderOrder = cSal; pinta.add(a, b);
    if (V.length) { const h = Q.v.h[sx], n = V.length, q = new T.Matrix4(), r = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), e = new T.Vector3(1, 1, 1), po = new T.Vector3(), pone = (g, m, L) => { const I = new T.InstancedMesh(g, m, n * L.length); let k = 0; V.forEach(([s]) => L.forEach(l => { r.setFromAxisAngle(Y, s[2]); po.set(l[0], l[1], l[2]).applyQuaternion(r).add(v3(s[0], s[1])); q.compose(po, r, e); I.setMatrixAt(k++, q); })); I.castShadow = true; I.frustumCulled = false; pinta.add(I); };
      pone(new T.BoxGeometry(.025, .07, 1.18), mBlanca, [[0, h - .035, 0]]); pone(new T.BoxGeometry(.03, .072, .2), mNegra, [[0, h - .035, .49], [0, h - .035, 0], [0, h - .035, -.49]]); pone(new T.BoxGeometry(.03, h, .03), mBlanca, [[0, h / 2, .55], [0, h / 2, -.55]]); pone(new T.BoxGeometry(.7, .035, .045), mNegra, [[-.33, .02, .55], [-.33, .02, -.55]]); }
  };
  lib.sigue = (x, y) => { sol.target.position.set(x, 0, -y); sol.position.set(x - 70, 95, -y - 110); }; lib.pasa = t => { mar.material.map.offset.set(t * .004, t * .009); };
  lib.sol = sol; return E;
}
