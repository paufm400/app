// La Mar Bella (Barcelona): lo que hay alrededor de la pista. La grada sobre la estructura, la tierra de 500 m, la playa, el mar, el skatepark y los edificios en su sitio.
import * as T from './three.module.min.js';
import { PISTA } from './pista.js';
import { lienzo, mar as creaMar, orilla, plantas, horizonte, publico, alea } from './entorno.js';
import { BAJO, estructura, zonaBarras, saltos } from './recinto.js';
import { skatepark, CONTORNO, dentro as enSkate } from './skate.js';
import { META } from './carrera.js';
const v3 = (x, y, h = 0) => new T.Vector3(x, h, -y), REC = 84.39, RE = 36.5 + 8 * 1.22, C = { pista: '#8c97e0', linea: '#ffffff', campo: '#5f8a4a', arena: '#e6d3a8', suelo: '#c4b8a2', verde: '#84965f', calle: '#7f8186' };
// Vuelta exterior de tierra, 500 m por su eje: cabe entre la pista y la valla. Se separan las curvas ESTIRA m hacia cada lado para que mida 500.
// Su centro va CT m hacia la grada: así queda césped entre las dos en la recta de meta.
const RT = 49.9, CT = -.7, ESTIRA = (500 - 2 * Math.PI * RT - 2 * REC) / 4;
// Muro de la contrarrecta: la línea es la valla del mapa; la altura, a ojo
const MURO = { y: 53.2, x: 74, h: 2.2 };
export const cfg = { nombre: 'Mar Bella', lugar: 'Barcelona', ovalo: 400, col: { pista: C.pista, pista2: '#99a3e8', fondo: '#c9cdec' }, grada: [22, 7.1, 58.6], chute: 124 };

export function antes(X) {
  const { E, lib, suelo, forma, rect, une, escUV, tex, tTie, tHier } = X, mMar = creaMar(); E.add(horizonte()); X.mMar = mMar;
  const COSTA = [[-2300, 330], [-700, 150], [-260, 128], [-60, 106], [300, 112], [700, 88], [2300, 60]], mar = suelo(forma([...COSTA.map(([x, y]) => [x, y - 4]), [2300, 2300], [-2300, 2300]]), 0, { mat: mMar });
  const ovalo = r => Array.from({ length: 48 }, (_, i) => { const c = (i + .5) / 48 * 2 * Math.PI; return [(Math.cos(c) > 0 ? 1 : -1) * (META + ESTIRA) + r * Math.cos(c), r * Math.sin(c)]; });   // hueco del recinto: lo que no se ve no se pinta
  suelo(escUV(forma([[-2300, -2300], [2300, -2300], [2300, 62], [-2300, 62]], ovalo(52)), 3), C.suelo, { map: tTie, r: [.3, .3, .05] });
  suelo(escUV(forma([[-2300, 50], [-101, 68], [-70, 75], [119, 74], [131, 61], [2300, 20], ...COSTA.slice().reverse()]), 3), C.arena, { map: tTie, r: [.2, .34, .05] });
  { const [g, m] = orilla(COSTA); suelo(g, 0, { mat: m }); lib.ola = m; }
  suelo(escUV(une(PISTA.verde.map(forma)), 2.2), C.verde, { map: tHier, r: [.5, .5, .04] });
  suelo(une(PISTA.calles.flatMap(([w, L]) => L.slice(1).map((b, i) => { const a = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * w / 2, y = (b[0] - a[0]) / l * w / 2; return forma([[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]]); }))), C.calle);
  // por detrás del muro: el paseo, con su carril bici
  suelo(escUV(rect(-70, 54, 131, 75), 3), '#c3bdb3', { map: tTie, r: [.12, .2, .06] }); suelo(escUV(rect(-190, 56.6, 131, 59.4), 3), '#a9705f', { map: tTie, r: [.12, .16, .06] });
  suelo(escUV(forma(CONTORNO), 2), '#c4c1ba', { map: tex, r: [.16, .22, .06] });
  // la tierra: el terreno del recinto y la vuelta de 500 m, más pisada por el centro
  const vuelta = (a, b) => { const p = [], uv = [], ix = [], no = [], n = 96; for (let i = 0; i <= n; i++) { const c = (i % n) / n * 2 * Math.PI, cx = (Math.cos(c) >= -1e-9 ? 1 : -1) * (META + ESTIRA); for (const r of [a, b]) { const x = cx + r * Math.cos(c), y = CT + r * Math.sin(c); p.push(x, 0, -y); no.push(0, 1, 0); uv.push(x / 2.2, y / 2.2); } if (i < n) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
  suelo(vuelta(RE - 6, 53.6), '#cdbb98', { map: tTie, r: [.24, .32, .05] }); 
  // césped entre la pista y la tierra, menos en la contrarrecta
  { const p = [], uv = [], no = [], ix = [], A = []; for (let i = 0; i <= 34; i++) A.push([1, 82 - i * 172 / 34]); for (let i = 0; i <= 34; i++) A.push([-1, 270 - i * 172 / 34]); A.forEach(([l, g], i) => { const c = g * Math.PI / 180; for (const [cx, cy, r] of [[META, 0, RE + .3], [META + ESTIRA, CT, RT - 1.7]]) { const x = l * cx + r * Math.cos(c), y = cy + r * Math.sin(c); p.push(x, 0, -y); no.push(0, 1, 0); uv.push(x / 2.2, y / 2.2); } if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); suelo(g, '#6f9152', { map: tHier, r: [.36, .5, .05], sombra: 1 }); }
  suelo(vuelta(RT - 2, RT + 2), '#c39f73', { map: tTie, r: [.24, .3, .05], sombra: 1 }); suelo(vuelta(RT - 1.2, RT + .6), '#bf9b6f', { map: tTie, r: [.3, .4, .05], sombra: 1 });
  // zonas funcionales: salida del 200, salida del 100 y curva de la llegada
  const curva = (l, g, r) => { const c = g * Math.PI / 180; return [l * META + r * Math.cos(c), r * Math.sin(c), c + Math.PI / 2]; }, BARRAS = [curva(-1, 142, 49.1), [-64.5, -51.6, 0], curva(1, -40, 49.1)]; suelo(une(BARRAS.map(([x, y, a]) => { const g = new T.PlaneGeometry(8, 2.7); g.rotateX(-Math.PI / 2); g.rotateY(a); g.translate(x, 0, -y); return g; })), '#a99f8c', { map: tTie, r: [.1, .2, .05] }); E.add(zonaBarras(BARRAS, une));
  { const m = new T.MeshBasicMaterial({ color: '#1d2233', transparent: true, opacity: .42, depthWrite: false }), k = MURO.h * 110 / 95, d = MURO.h * 70 / 95; suelo(forma([[-MURO.x, MURO.y], [MURO.x, MURO.y], [MURO.x + d, MURO.y - k], [-MURO.x + d, MURO.y - k]]), 0, { mat: m }); }
}
export function campo(X) {
  const { E, suelo, forma, rect, une, escUV, tex, tTie, tHier } = X;
  suelo(escUV(rect(-52, -30, 52, 35.5), 2.2), C.campo, { map: tHier, r: [.34, .4, .05] });
  for (let i = 0; i < 5; i++) suelo(escUV(rect(-52 + i * 20.8, -30, -41.6 + i * 20.8, 35.5), 2.2), '#6b9753', { map: tHier, r: [.34, .4, .05] });
  suelo(escUV(rect(-38, -34.3, 26, -32.2), 2.2), '#4f8a4c', { map: tHier, r: [.1, .1, .05] });   // tira de césped artificial, al lado de la recta
  // rugby: líneas y palos
  { const Y = 2.7, H = 31, L = [-44, -22, -10, 0, 10, 22, 44], z = .1; suelo(une([...L.flatMap(x => Math.abs(x) === 10 ? Array.from({ length: 9 }, (_, i) => rect(x - z / 2, Y - H + 2 + i * 7, x + z / 2, Y - H + 6 + i * 7)) : [rect(x - z / 2, Y - H, x + z / 2, Y + H)]), rect(-50, Y - H, 50, Y - H + z), rect(-50, Y + H - z, 50, Y + H), rect(-50, Y - H, -50 + z, Y + H), rect(50 - z, Y - H, 50, Y + H)]), '#eef4ea');
    const a = [], b = []; for (const x of [-44, 44]) { for (const l of [-2.8, 2.8]) { a.push(new T.CylinderGeometry(.045, .06, 9.5, 8).translate(x, 4.75, -(Y + l))); b.push(new T.CylinderGeometry(.2, .2, 1.8, 10).translate(x, .9, -(Y + l))); } a.push(new T.CylinderGeometry(.05, .05, 5.6, 8).rotateX(Math.PI / 2).translate(x, 3, -Y)); } E.add(new T.Mesh(une(a), new T.MeshLambertMaterial({ color: '#f4f5f6' })), new T.Mesh(une(b), new T.MeshLambertMaterial({ color: '#31477f' }))); }
  // primera curva: dos pértigas atravesadas a la recta de meta, del lado de la llegada, y la altura del lado de la salida del 300
  const PER = [[56.2, -20.5], [62.6, -20.5]], ALT = [57, 26.5]; suelo(escUV(une(PER.map(([x, y]) => rect(x - .61, y + 1, x + .61, y + 35))), 1.3), C.pista, { map: tex, r: [.2, .17, .3] }); suelo(une(PER.flatMap(([x, y]) => [-.66, .61].map(d => rect(x + d, y + 1, x + d + .05, y + 35)))), C.linea);
  { const m = new T.MeshBasicMaterial({ color: '#1d2233', transparent: true, opacity: .36, depthWrite: false }), S = (x0, y0, x1, y1, h) => { const a = h * .737, b = h * 1.158; return forma([[x0, y0 - b], [x0 + a, y0 - b], [x1 + a, y0 - b], [x1 + a, y1 - b], [x1, y1], [x0, y1]]); }; suelo(une([...PER.map(([x, y]) => S(x - 2.8, y - 5, x + 2.8, y - .2, .8)), S(ALT[0] - 2.7, ALT[1] - 1.5, ALT[0] + 2.7, ALT[1] + 1.5, .7)]), 0, { mat: m }); } E.add(saltos(PER, ALT, une));
}
export function despues(X) {
  const { E, lib, caja, une, horm, tex, tHier } = X, hor = n => { const t = horm.clone(); t.repeat.set(n, 1); t.needsUpdate = true; return t; }, tH = hor(24), ESC = [-24, -2, 21, 43];
  // la estructura con puertas a lo largo de la recta y, encima, la grada (Z: altura del suelo de la grada)
  const Z = BAJO.h;
  for (let i = 0; i < 7; i++) caja(98, .45 * (i + 1), 1.2, i % 2 ? '#d3cfc6' : '#cac5bb', 10, -55.4 - i * 1.2, Z, 0, { map: tH });
  E.add(estructura(une, horm)); caja(98, 4.6, .3, '#c2bdb2', 10, -63.4, Z, 0, { map: tH });
  { const a = []; for (const x of ESC) for (let i = 0; i < 13; i++) a.push(new T.BoxGeometry(1.2, .225 * (i + 1) + .012, .6).translate(x, Z + (.225 * (i + 1) + .012) / 2, 55.1 + i * .6)); E.add(new T.Mesh(une(a), new T.MeshLambertMaterial({ color: '#e4e1da' }))); }
  // baranda de delante
  { const a = [new T.BoxGeometry(102, .05, .05).translate(11, Z + 1.05, 53), new T.BoxGeometry(102, .04, .04).translate(11, Z + .58, 53)]; for (let x = -40; x <= 62; x += 2) a.push(new T.BoxGeometry(.05, 1.05, .05).translate(x, Z + .52, 53)); E.add(new T.Mesh(une(a), new T.MeshLambertMaterial({ color: '#5563b8' }))); }
  { const L = []; for (let i = 0; i < 1500 && L.length < 300; i++) { const f = Math.floor(alea() * 7), x = -37.5 + Math.round(alea() * 95 / .56) * .56; if ((Math.abs(x - 22) < 3 && f < 4) || ESC.some(e => Math.abs(e - x) < .95) || L.some(q => q[3] === f && Math.abs(q[0] - x) < .5)) continue; L.push([x, -55.65 - f * 1.2, Z + .45 * (f + 1), f]); } E.add(lib.publico = publico(L)); une.grano = tex; const sk = skatepark(une); E.add(sk.G); lib.publico.add(sk.gente); lib.patina = sk.mueve; }
  X.edificios(PISTA.edificios, P => P.some(p => Math.abs(p[0]) < 70 && Math.abs(p[1]) < 74));
  // árboles en su sitio (los de la ciudad y las palmeras del paseo, a ojo)
  { const L = PISTA.arboles.filter(a => { const y = a[1], x = a[0]; return !enSkate(x, y) && !(Math.abs(x) < 101 && y > -53 && y < 55) && !(y < -50 && y > -72 && x > -45 && x < 66); }).map(a => [...a]); for (let i = 0; i < 150; i++) L.push([-330 + alea() * 660, -88 - alea() * 90]); for (let x = -110; x < 130; x += 11) { const p = [x + alea() * 3, 63.5 + alea(), 1]; if (!L.some(a => Math.hypot(a[0] - p[0], a[1] - p[1]) < 4.5)) L.push(p); } E.add(plantas(L)); }
  // valla del recinto, focos, espigón y barcos
  // muro de hormigón en la contrarrecta, con juntas, remate y contrafuertes
  { const t = horm.clone(); t.repeat.set(MURO.x * 2 / 3, 1); t.needsUpdate = true; caja(MURO.x * 2, MURO.h, .25, '#c9c3b7', 0, MURO.y + .13, 0, 0, { map: t }); caja(MURO.x * 2 + .1, .1, .36, '#dedad0', 0, MURO.y + .13, MURO.h); caja(160, .9, .7, '#56703f', 10, 67.5, 0, 0, { map: tHier }); caja(189, .5, .3, '#cbc5b9', 24.5, 75, 0); }
  { const a = [], C = [[74, 53.3], [81, 45.5], [87, 38.5], [92, 32], [96, 25.5], [99, 18], [100.6, 11], [101, 5], [100.6, -4], [99.6, -12], [98, -20], [94.5, -28], [89.5, -36], [84, -43], [74, -53], [66, -56]], S = [], p = [], u = [], ix = [];
    for (const l of [1, -1]) { C.slice(1).forEach((b, i) => { const c = C[i], n = Math.round(Math.hypot(b[0] - c[0], b[1] - c[1]) / 2.4); for (let k = 0; k < n; k++) S.push([l * (c[0] + (b[0] - c[0]) * k / n), c[1] + (b[1] - c[1]) * k / n]); }); S.push(null); }
    S.forEach((s, i) => { if (!s) return; a.push(new T.CylinderGeometry(.03, .03, 1.9, 5).translate(s[0], .95, -s[1])); const t = S[i + 1]; if (!t) return; const l = Math.hypot(t[0] - s[0], t[1] - s[1]), an = Math.atan2(t[1] - s[1], t[0] - s[0]); for (const h of [1.88, .08]) a.push(new T.CylinderGeometry(.024, .024, l, 5).rotateZ(Math.PI / 2).rotateY(an).translate((s[0] + t[0]) / 2, h, -(s[1] + t[1]) / 2)); const o = p.length / 3; p.push(s[0], .08, -s[1], t[0], .08, -t[1], t[0], 1.88, -t[1], s[0], 1.88, -s[1]); u.push(0, 0, l / .4, 0, l / .4, 4.5, 0, 4.5); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    E.add(new T.Mesh(une(a), new T.MeshLambertMaterial({ color: '#a9b0ba' }))); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); const red = lienzo(128, 128, (g, w) => { g.strokeStyle = 'rgba(150,158,170,.95)'; g.lineWidth = 3; for (let i = -128; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke(); } }); E.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: red, transparent: true, depthWrite: false, side: T.DoubleSide }))); }
  // torres de luz: mástil que se afina, plataforma y doce focos
  { const a = [], b = []; for (const [x, y] of [[-62, -55], [72, -55], [-62, 55], [62, 55]]) { const m = Math.sign(y); a.push(new T.CylinderGeometry(.13, .3, 24, 8).translate(x, 12, -y), new T.BoxGeometry(4.4, .12, .8).translate(x, 23, -y), new T.BoxGeometry(4.4, .1, .1).translate(x, 24.9, -y)); for (let i = 0; i < 12; i++) { const g = X => X.rotateX(m * -.5).translate(x - 1.85 + (i % 6) * .74, 23.65 + Math.floor(i / 6) * .8, -y + m * .1); a.push(g(new T.BoxGeometry(.6, .6, .26))); b.push(g(new T.BoxGeometry(.5, .5, .02).translate(0, 0, m * .15))); } } E.add(new T.Mesh(une(a), new T.MeshLambertMaterial({ color: '#aab0b7' })), new T.Mesh(une(b), new T.MeshLambertMaterial({ color: '#f5f8fb', emissive: '#59636c' }))); }
  for (let i = 0; i < 26; i++) caja(6 + alea() * 3, 1.6 + alea() * 1.4, 5 + alea() * 3, '#a39b8e', -232 - i * .8, 120 + i * 6.2, -.3, alea());
  for (const [x, y, s] of [[60, 560, 1], [-120, 800, 1.2], [230, 720, .9]]) { const b = new T.Mesh(new T.ConeGeometry(6 * s, 22 * s, 3), new T.MeshLambertMaterial({ color: '#fff' })); b.position.copy(v3(x, y, 12 * s)); b.scale.z = .15; E.add(b); caja(13 * s, 1.6, 4, '#e8503a', x, y, 0); }
  lib.pasa = t => { X.mMar.uniforms.t.value = lib.ola.uniforms.t.value = t; if (lib.publico.visible) lib.patina(t); };
}
