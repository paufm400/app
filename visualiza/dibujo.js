// El corredor dibujado de «Salida y crono», en 3D: los mismos cortes, tramos, peinados y camisetas, con su contorno de tinta.
import * as T from './three.module.min.js';
import { Huesos } from './figura.js';
import { BRAZO, CABEZA, EQUIPOS, MUSLO, RASGOS, TRONCA, TRONCO, corte, figura, luz, mezcla, oscuro } from './rasgos.js';
const PI = Math.PI, DEL = PI / 2, ATR = -PI / 2, NOM = ['cad', 'trm', 'tr', 'cam', 'cab', 'cola'], sm = (a, b, x) => (x = Math.max(0, Math.min(1, (x - a) / (b - a))), x * x * (3 - 2 * x)), mz = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
for (const k of ['D', 'I']) NOM.push('h' + k, 'c' + k, 'H' + k, 'R' + k, 'P' + k);
const HU = Object.fromEntries(NOM.map((n, i) => [n, i])), MALLA = [[0, .102, 0], [.25, .098, .008], [.48, .086, .01]], PIERNA = [[0, .055, 0], [.22, .059, -.016], [.42, .053, -.014], [.7, .037, -.003], [1, .031, 0]], ANTE = [[0, .037, 0], [.25, .04, 0], [.65, .031, 0], [1, .025, 0]];
const CAB = [.035, .675, 0];   // centro de la cabeza, de pie
// reparto del lienzo de la camiseta (arriba) y la cara (abajo), en milésimas de su alto
const Z = { torso: [8, 500, -.075, .555], cara: [524, 1016, -.128, .125] };

class Obra {   // junta piezas en una sola malla: rejillas de puntos con su color y su hueso
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.si = []; this.sw = []; this.i = []; }
  // P[i][j]: i sube, j da la vuelta (la última columna repite la primera). hu: hueso o función(i) → [[hueso, peso]…]
  rejilla(P, col, hu, uv) {
    const b = this.p.length / 3, a = P.length, m = P[0].length, C = typeof col === 'string' ? new T.Color(col) : null, V = P.map(f => f.map(q => new T.Vector3(...q))), A = new T.Vector3(), B = new T.Vector3(), cen = f => f.reduce((s, q) => s.add(q), new T.Vector3()).multiplyScalar(1 / f.length), c0 = cen(V[0]), c1 = cen(V[a - 1]);
    for (let i = 0; i < a; i++) for (let j = 0; j < m; j++) { const v = V[i][j], J = m - 1, cie = V[i][0].distanceToSquared(V[i][J]) < 1e-9; A.copy(V[i][cie ? (j + 1) % J : Math.min(J, j + 1)]).sub(V[i][cie ? (j - 1 + J) % J : Math.max(0, j - 1)]); B.copy(V[Math.min(a - 1, i + 1)][j]).sub(V[Math.max(0, i - 1)][j]); A.cross(B); if (A.lengthSq() < 1e-14) A.copy(i ? c1 : c0).sub(i ? c0 : c1); A.normalize(); this.p.push(v.x, v.y, v.z); this.n.push(A.x, A.y, A.z); const k = C || new T.Color(col(i, j)); this.c.push(k.r, k.g, k.b); this.u.push(...(uv ? uv(i, j) : [.5, 1 - .5])); const w = typeof hu === 'string' ? [[hu, 1]] : hu(i); for (let q = 0; q < 4; q++) { this.si.push(w[q] ? HU[w[q][0]] : 0); this.sw.push(w[q] ? w[q][1] : 0); } }
    for (let i = 0; i < a - 1; i++) for (let j = 0; j < m - 1; j++) { const q = b + i * m + j; this.i.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
  }
  // tramo redondo por varios puntos, con las puntas en media bola
  tramo(ps, rs, col, hu, seg = 12) {
    const L = ps.map(p => new T.Vector3(...p)), F = [], cen = [], an = [], k = L.length - 1, d0 = L[1].clone().sub(L[0]).normalize(), d1 = L[k].clone().sub(L[k - 1]).normalize(), pon = (c, r, d, q) => { cen.push([c, d, r, q]); };
    for (const a of [1, .92, .7, .38]) pon(L[0].clone().addScaledVector(d0, -rs[0] * Math.sin(a * DEL)), rs[0] * Math.cos(a * DEL), d0, 0); L.forEach((p, i) => pon(p, rs[i], i && i < k ? L[i + 1].clone().sub(L[i - 1]).normalize() : i ? d1 : d0, i)); for (const a of [.38, .7, .92, 1]) pon(L[k].clone().addScaledVector(d1, rs[k] * Math.sin(a * DEL)), rs[k] * Math.cos(a * DEL), d1, k);
    let u = Math.abs(d0.z) < .9 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0);
    for (const [c, d, r, q] of cen) { u = u.clone().addScaledVector(d, -u.dot(d)).normalize(); const v = d.clone().cross(u), f = []; for (let j = 0; j <= seg; j++) { const t = (j % seg) / seg * 2 * PI; f.push([0, 1, 2].map(x => c.getComponent(x) + r * (Math.cos(t) * u.getComponent(x) + Math.sin(t) * v.getComponent(x)))); } F.push(f); an.push(q); }
    this.rejilla(F, Array.isArray(col) ? i => col[an[i] % col.length] : col, hu);
  }
  bola(c, r, col, hu, seg = 10) { const F = []; for (let i = 0; i <= 8; i++) { const t = -DEL + PI * i / 8, f = []; for (let j = 0; j <= seg; j++) { const a = (j % seg) / seg * 2 * PI; f.push([c[0] + r[0] * Math.cos(t) * Math.sin(a), c[1] + r[1] * Math.sin(t), c[2] + r[2] * Math.cos(t) * Math.cos(a)]); } F.push(f); } this.rejilla(F, col, hu); }
  geo() { const g = new T.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('uv', this.u, 2); g.setAttribute('skinIndex', new T.Uint8BufferAttribute(this.si, 4)); f('skinWeight', this.sw, 4); g.setIndex(this.i); return g; }
}
// pinta zonas por altura y ángulo, igual que el dibujo original: fn(h) → [ángulo central, medio ancho]
function lienzo(S) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), k = S / 1024, X = a => (a + DEL) / 2 / PI * S; g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  const de = z => { const [y0, y1, h0, h1] = Z[z], Y = h => (y1 - (h - h0) / (h1 - h0) * (y1 - y0)) * k; return { X, Y, base(col) { g.fillStyle = col; g.fillRect(0, (y0 - 4) * k, S, (y1 - y0 + 8) * k); }, zona(a, b, col, fn) { g.fillStyle = col; const ya = Math.floor(Y(Math.min(b, h1))), yb = Math.ceil(Y(Math.max(a, h0))); for (let y = ya; y < yb; y++) { const h = h1 - ((y + .5) / k - y0) / (y1 - y0) * (h1 - h0); if (h < a || h > b) continue; const [m, w] = fn ? fn(h) : [0, PI]; if (!(w > 0)) continue; if (w >= PI) { g.fillRect(0, y, S, 1); continue; } for (const v of [-S, 0, S]) g.fillRect(X(m - w) + v, y, X(m + w) - X(m - w), 1); } } }; };
  return { c, g, S, torso: de('torso'), cara: de('cara'), uv: (z, h, a) => { const [y0, y1, h0, h1] = Z[z]; return [(a + DEL) / 2 / PI, 1 - (y1 - (h - h0) / (h1 - h0) * (y1 - y0)) / 1024]; } };
}
const TINTA = new T.MeshBasicMaterial({ color: '#211410', side: T.BackSide }); TINTA.userData.comun = true;
TINTA.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `float lejos = -(modelViewMatrix * vec4(transformed, 1.)).z; transformed += normalize(objectNormal) * clamp(lejos * .0026, .0012, .010);
  #include <project_vertex>
  vec4 atras = projectionMatrix * vec4(mvPosition.xy, mvPosition.z - .07, 1.); gl_Position.z = atras.z / atras.w * gl_Position.w;`); };   // la línea va por detrás: solo asoma en la silueta

export class Dibujo extends Huesos {
  constructor(o, fina) {
    const M = o.sx === 'M', Y = figura({ ...o.fg, cuerpo: M ? 'm' : 'h' }), E = EQUIPOS[o.eq] || EQUIPOS.ESP; if (M) Y.barba = 'no';
    super(o, { cab: [0, .53], hz: M ? .158 : .18, Hz: .092, tal: .08, hy: .38, my: .012 }); const N = this.N, GR = M ? .88 : 1, PIEL = RASGOS.piel[Y.piel][1], PIEL2 = oscuro(PIEL, .88), PELO = RASGOS.color[Y.color][1];
    this.col = new T.Group(); this.col.position.set(CAB[0], CAB[1] - .53, 0); this.cab.add(this.col); N.cola = this.col; this.largo = { coleta: 1, largo: .45, rastas: .45, trenzas: .5 }[Y.pelo] || 0; this.g.updateMatrixWorld(true);
    const L = lienzo(fina ? 1024 : 512), O = new Obra(), K = new Obra();
    // ---------- brazos y piernas
    const hueso = (y0, y1, z, perf, col, hu, x = 0) => O.tramo(perf.map(([t, , d]) => [x + d, y0 + (y1 - y0) * t, z]), perf.map(q => q[1] * GR), col, hu);
    for (const [k, s] of [['D', 1], ['I', -1]]) {
      const H = .092 * s, h = this.med.hz * s; const ho = E.largo ? 1.2 : 1, PAN = E.largo ? E.pan : PIEL, an = q => q.map(([t, r, d]) => [t, r * ho, d]); hueso(-.02, -.45, H, an(MUSLO), PAN, 'H' + k); hueso(-.02, -.45, H, MALLA, E.pan, 'H' + k); hueso(-.45, -.88, H, an(PIERNA), PAN, 'R' + k); hueso(.44, .155, h, E.manga ? BRAZO.map(([t, r, d]) => [t, r * 1.16, d]) : BRAZO, E.manga ? E.cam : PIEL, 'h' + k); hueso(.155, -.115, h, ANTE, PIEL, 'c' + k);
      O.tramo([[0, -.115, h], [0, -.15, h]], [.03, .037], PIEL, 'c' + k); for (let i = 0; i < 4; i++) { const t = (i - 1.5) * .017; O.tramo([[.022 + t * .5, -.152, h - .012 * s], [.02 + t * .5, -.168, h - .026 * s]], [.0095, .009], i % 2 ? oscuro(PIEL, .9) : PIEL, 'c' + k, 7); } O.tramo([[.026, -.125, h], [.036, -.148, h - .012 * s]], [.011, .009], PIEL, 'c' + k, 7);
      const pie = (a, b) => [a, -.88 - b, H]; O.tramo([pie(-.045, .045), pie(.17, .055)], [.032, .024], '#fbfaf7', 'P' + k); O.tramo([pie(-.012, .01), pie(.09, .042)], [.036, .03], '#fbfaf7', 'P' + k); O.tramo([pie(-.05, .062), pie(.176, .066)], [.0185, .0155], E.det === '#ffffff' ? E.pan : E.det, 'P' + k, 8);
    }
    // ---------- tronco y camiseta
    const TT = M ? TRONCA : TRONCO, hh = []; for (let i = 0; i <= 26; i++) hh.push(-.075 + .63 * i / 26); const vuelta = (T1, h, a, f = 1) => { const c = corte(T1, h); return [c[3] + c[2] * f * Math.sin(a), h, c[1] * f * Math.cos(a)]; }, NA = 32, ang = j => ATR + j / NA * 2 * PI, fila = f => Array.from({ length: NA + 1 }, (_, j) => f(ang(j), j));
    const ptT = [fila(() => [0, -.10, 0]), ...hh.map(h => fila(a => { const p = vuelta(TT, h, a); p[1] -= .02; return p; })), fila(() => [0, .545, 0])], hT = i => hh[Math.max(0, Math.min(26, i - 1))];
    O.rejilla(ptT, '#ffffff', i => { const h = hT(i), a = 1 - sm(0, .13, h), c = sm(.11, .24, h), b = Math.max(0, 1 - a - c); return [['cad', a], ['trm', b], ['tr', c]]; }, (i, j) => L.uv('torso', hT(i), ang(j)));
    const Q = L.torso; Q.base(PIEL); Q.zona(-.075, .085, E.pan); Q.zona(.075, .53, E.cam); if (E.dis === 'lados') for (const c of [0, PI]) Q.zona(.075, .43, E.det, h => [c, .36 + .16 * Math.cos((h - .075) / .355 * PI * 2)]); if (E.dis === 'pecho') { Q.zona(.2, .235, E.det); Q.zona(.165, .2, E.dt2); } Q.zona(.062, .085, E.det);
    const sisa = h => h < .35 ? 0 : .72 * Math.sqrt(Math.min(1, (h - .35) / .13)), del = h => h < .4 ? 0 : .78 * Math.sqrt(Math.min(1, (h - .4) / .1)), atr = h => h < .45 ? 0 : .8 * Math.sqrt(Math.min(1, (h - .45) / .06));
    for (const [c, f, h0] of E.manga ? [[DEL, h => h < .47 ? 0 : .5 * (h - .47) / .085, .47]] : [[0, sisa, .35], [PI, sisa, .35], [DEL, del, .4], [ATR, atr, .45]]) { Q.zona(h0 - .012, .555, E.det, h => [c, f(h + .012) + (f(h + .012) ? .07 : 0)]); Q.zona(h0, .555, PIEL, h => [c, f(h)]); }
    const g = L.g, S = L.S, letra = () => { if (E.liso) return; for (const a of [DEL, ATR, ATR + 2 * PI]) { g.save(); g.translate(Q.X(a), Q.Y(a === DEL ? .3 : .34)); g.scale(S / 2 / PI / .135 * .001, 492 / 1024 * S / .63 * .001); g.font = '800 92px "Barlow Condensed",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = E.let; g.fillText(o.eq, 0, 0, 190); g.restore(); } }; letra();
    // ---------- cabeza
    const anc = { fina: .9, media: 1, ancha: 1.12 }[Y.cara] * (M ? .95 : 1), CA = CABEZA.map(([h, a, b, f]) => [h, a * (h < .045 ? anc : 1 + (anc - 1) * .4), b, f]), en = (p, d = [0, 0, 0]) => [CAB[0] + p[0] + d[0], CAB[1] + p[1] + d[1], CAB[2] + p[2] + d[2]], ptC = (h, a, f = 1) => vuelta(CA, h, a, f), hc = Array.from({ length: 23 }, (_, i) => -.0015 - .1265 * Math.cos(i / 22 * PI));
    K.rejilla(hc.map(h => fila(a => en(ptC(h, a)))), '#ffffff', 'cab', (i, j) => L.uv('cara', hc[i], ang(j)));
    K.tramo([[-.002, .50, 0], [CAB[0] - .014, CAB[1] - .055, 0]], [.05 * GR, .046 * GR], PIEL2, 'cam');
    const cae = ['media', 'largo', 'rastas'].includes(Y.pelo), bulto = { corto: 1.05, rizado: 1.17, afro: 1.62, media: 1.14, largo: 1.12, coleta: 1.04, mono: 1.04, trenzas: 1.05, rastas: 1.12 }[Y.pelo], bajo = Y.pelo === 'media' ? -.125 : cae ? -.1 : -.065, fr = Y.pelo === 'rizado' ? .066 : Y.pelo === 'media' || Y.pelo === 'largo' ? .074 : .084, an2 = cae ? 1.12 : 1.42;
    const abre = h => h < .03 ? (cae ? an2 : an2 - (h + .035) * 2) : (an2 - .13) * Math.sqrt(Math.max(0, 1 - ((h - .03) / (fr - .03)) ** 2)), H = L.cara; H.base(PIEL);
    if (bulto) { H.zona(bajo, .125, PELO); H.zona(cae ? -.128 : -.066, fr, PIEL, h => [DEL, abre(h)]);
      const afro = Y.pelo === 'afro', n = 24, h0 = afro ? -.095 : bajo, h1 = afro ? .195 : .125 + (bulto - 1) * .11, F = [];
      for (let i = 0; i <= n; i++) { const t = i / n, h = afro ? .05 - .145 * Math.cos(t * PI) : h0 + (.125 - h0) * Math.sin(t * DEL) ** .9; F.push(fila(a => {
        let d = Math.abs(a - DEL); d = Math.min(d, 2 * PI - d); let p; if (afro) { const q = Math.sqrt(Math.max(0, 1 - ((h - .05) / .145) ** 2)); p = [-.026 + .148 * q * Math.sin(a), h, .148 * q * Math.cos(a)]; } else { let [, x, z, f] = corte(CA, h); if (cae && h < 0) { x = .09; z = .092; f = -.022; } p = [f - (bulto - 1) * .04 + z * bulto * Math.sin(a), h > .06 ? h + (bulto - 1) * .11 * sm(.06, .1, h) : h, x * bulto * Math.cos(a)]; }
        const s = sm(-.11, .04, h >= fr ? -(h - fr) * 9 - d : abre(h) - d); return en(mz(p, ptC(Math.max(-.127, Math.min(.12, h)), a, .93), s)); })); }
      F.unshift(fila(a => en([-.02 + .03 * Math.sin(a), h0 + .012, .03 * Math.cos(a)]))); K.rejilla(F, PELO, 'cab'); }
    if (Y.pelo === 'rizado') for (const [h, m] of [[.0, 7], [.045, 9], [.085, 9], [.118, 6]]) for (let i = 0; i < m; i++) { const a = ATR + (i / (m - 1) - .5) * 2 * (h < .02 ? 1.45 : h < .06 ? 1.95 : PI), p = ptC(h, a, 1.12); K.bola(en(p, [-.006, .008, 0]), [.031, .031, .031], (i + (h > .05)) % 2 ? PELO : luz(PELO, .1), 'cab', 8); }
    if (Y.pelo === 'rapado') H.zona(-.06, .125, mezcla(PIEL, PELO, .62), h => [ATR, h < -.03 ? 1 + (h + .06) * 14 : h < fr ? PI - (an2 - .13) * Math.sqrt(Math.max(0, 1 - (Math.max(0, h - .03) / (fr - .03)) ** 2)) : PI]);
    if (!cae && Y.pelo !== 'afro') for (const s of [1, -1]) { const p = ptC(-.012, s > 0 ? -.18 : PI + .18); K.bola(en(p, [.004, 0, .002 * s]), [.018, .029, .011], PIEL, 'cab'); K.bola(en(p, [.007, 0, .008 * s]), [.010, .018, .006], PIEL2, 'cab', 8); }
    // colas, trenzas y rastas: van con su propio hueso
    const cad = (ps, rs, col, hu = 'cola') => { const q = new T.CatmullRomCurve3(ps.map(p => new T.Vector3(...en(p)))), m = Math.max(8, ps.length * 3), a = [], b = []; for (let i = 0; i <= m; i++) { const t = i / m, z = t * (rs.length - 1), j = Math.min(rs.length - 2, Math.floor(z)); a.push(q.getPoint(t).toArray()); b.push(rs[j] + (rs[j + 1] - rs[j]) * (z - j)); } K.tramo(a, b, col, hu, 9); };
    if (Y.pelo === 'largo') for (const d of [-.07, .07, 0]) cad([[-.06, .02, d * .8], [-.1, -.1, d * 1.15], [-.15, -.21, d * 1.3], [-.21, -.31, d * 1.1]], [.06, .06, .05, .014], PELO);
    if (Y.pelo === 'rastas') for (let i = 0; i < 9; i++) { const d = (i - 4) * .025; cad([[-.05, .02, d * .8], [-.1, -.09, d * 1.2], [-.14, -.17, d * 1.35], [-.19, -.25 - (i % 3) * .012, d * 1.4]], [.018, .017, .016, .012], i % 2 ? PELO : luz(PELO, .12)); }
    if (Y.pelo === 'coleta') { cad([[-.095, .055, 0], [-.16, .045, 0], [-.21, -.03, 0], [-.235, -.13, 0], [-.24, -.2, 0]], [.026, .038, .037, .026, .008], PELO); K.tramo([en([-.1, .056, 0]), en([-.115, .055, 0])], [.029, .029], E.det, 'cab'); }
    if (Y.pelo === 'mono') K.tramo([en([-.075, .115, 0]), en([-.082, .125, 0])], [.047, .044], PELO, 'cab');
    if (Y.pelo === 'trenzas') for (const l of [-1, 1]) { const p = [], r = []; for (let i = 0; i < 13; i++) { const t = i / 12; p.push(en([-.045 - .1 * t, -.05 - .26 * t, l * (.07 + .055 * t)])); r.push((.0255 - .007 * t) * (i % 2 ? .86 : 1.06)); } K.tramo(p, r, [PELO, luz(PELO, .13)], 'cola', 9); K.tramo([p[11], p[12]], [.019, .016], E.det, 'cola', 9); }
    // la cara
    if (Y.barba !== 'no') { const col = Y.barba === 'dias' ? mezcla(PIEL, PELO, .32) : mezcla(PIEL, PELO, .9), pe = Y.barba === 'perilla'; H.zona(-.128, pe ? -.052 : -.03, col, h => [DEL, pe ? (h < -.09 ? 1.2 : .5) : h < -.056 ? 1.55 : 1.55 * Math.max(0, 1 - (h + .056) / .05)]); if (!pe) { for (const s of [-1, 1]) H.zona(-.06, .01, col, () => [DEL + s * 1.22, .2]); H.zona(-.05, -.012, PIEL, h => [DEL, 1.02 * Math.sqrt(Math.max(0, (h + .05) / .038))]); } }
    const r = S / 2 / PI / .083, xy = (h, a) => [H.X(a), H.Y(h)], linea = (ps, col, w) => { const c = ps.map(q => xy(...q)); g.strokeStyle = col; g.lineWidth = w * r; g.lineCap = 'round'; g.beginPath(); g.moveTo(...c[0]); g.quadraticCurveTo(...c[1], ...c[2]); g.stroke(); }, elip = (p, a, b, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(p[0], p[1], a * r, b * r, 0, 0, 7); g.fill(); };
    const ceja = Y.pelo === 'calvo' ? oscuro(PIEL, .5) : ['platino', 'rubio', 'rosa', 'azul'].includes(Y.color) ? mezcla(oscuro(PIEL, .55), PELO, .3) : mezcla(PELO, PIEL, .12);
    for (const s of [-1, 1]) { elip(xy(.006, DEL + s * .48), .0178, M ? .0108 : .0095, '#fff'); const i = xy(.006, DEL + s * .47); elip(i, .0088, .0088, RASGOS.ojos[Y.ojos][1]); elip(i, .0043, .0043, '#120a07'); elip([i[0] - .003 * r, i[1] - .003 * r], .0017, .0017, '#fff');
      linea([[.008, DEL + s * .27], [.026, DEL + s * .48], [M ? .013 : .009, DEL + s * (M ? .74 : .69)]], '#1a0f0b', M ? .0052 : .0032); linea([[.027, DEL + s * .22], [.036, DEL + s * .5], [.027, DEL + s * .76]], ceja, M ? .0062 : .0088); }
    linea([[-.072, DEL - .34], [-.081, DEL], [-.072, DEL + .34]], mezcla(PIEL, '#a8323a', M ? .5 : .3), M ? .0125 : .0095); linea([[-.069, DEL - .38], [-.078, DEL], [-.069, DEL + .38]], oscuro(PIEL, .42), .0032);
    const na = { fina: .0105, media: .0142, ancha: .019 }[Y.nariz] * (M ? .92 : 1), pn = ptC(-.034, DEL); K.tramo([en(ptC(-.002, DEL), [-.006, 0, 0]), en(pn, [.005, 0, 0])], [.007, na], PIEL, 'cab', 9); for (const s of [-1, 1]) elip(xy(-.05, DEL + s * na * 5.5), .003, .0018, oscuro(PIEL, .5));
    if (Y.extra === 'gafas') { const F = [], q = 48; for (const e of [-1, -.5, 0, .5, 1]) F.push(Array.from({ length: q + 1 }, (_, j) => { const u = (j / q * 2 - 1) * 1.62, w = Math.abs(u), m = Math.max(.006, Math.min(.0185, ((.98 - Math.min(.98, w)) / 28) ** (1 / 1.2))); return en(ptC(.008 + e * m, DEL + u, 1.055)); })); K.rejilla(F, (i, j) => { const u = (j / q * 2 - 1) * 1.62; return i > 2 && u > -.72 && u < -.3 ? '#5c86a8' : '#17181c'; }, 'cab'); }
    if (Y.extra === 'cinta') { const lim = bulto > 1.1 ? 1.35 : PI, F = [], f = bulto > 1.1 ? 1.05 : Math.max(1, bulto || 1) + .025; for (const [h, x] of [[.044, .97], [.045, 1], [.056, 1.008], [.067, 1], [.068, .97]]) F.push(Array.from({ length: 41 }, (_, j) => en(ptC(h, DEL + (j / 40 * 2 - 1) * lim, f * x)))); K.rejilla(F, E.det === PIEL ? '#ffffff' : E.det, 'cab'); }
    // ---------- a escena
    for (const [y0, y1] of Object.values(Z)) { const e = S / 1024, A = Math.round(y0 * e), B = Math.round(y1 * e); for (let i = 1; i <= 3; i++) { g.drawImage(L.c, 0, A + 1, S, 1, 0, A + 1 - i, S, 1); g.drawImage(L.c, 0, B - 2, S, 1, 0, B - 2 + i, S, 1); } }   // los bordes de cada zona, repetidos, para que no se cuele otro color
    const tx = this.tx = new T.CanvasTexture(L.c); tx.colorSpace = T.SRGBColorSpace; tx.generateMipmaps = false; tx.minFilter = T.LinearFilter; tx.wrapS = T.RepeatWrapping; this.mat = new T.MeshLambertMaterial({ map: tx, vertexColors: true, side: T.FrontSide }); const es = this.es = new T.Skeleton(NOM.map(n => N[n])), pon = (G, s) => { const m = new T.SkinnedMesh(G, s ? this.mat : TINTA); m.castShadow = !!s; m.frustumCulled = false; this.g.add(m); m.updateMatrixWorld(true); m.bind(es); return m; };
    const a = O.geo(), b = K.geo(); this.piel = pon(a, 1); pon(a, 0); this.cabeza = [pon(b, 1), pon(b, 0)]; if (fina) document.fonts?.load('800 92px "Barlow Condensed"').then(() => { letra(); tx.needsUpdate = true; }).catch(() => { });
    this.ojo = [.135, .152, 0]; this.medios();
  }
  viste() { }
  verCab(si) { this.cabeza.forEach(m => { m.visible = si; }); }
  tira() { this.es.dispose(); this.mat.dispose(); this.tx.dispose(); this.cabeza.concat(this.piel).forEach(m => m.geometry.dispose()); }
}
