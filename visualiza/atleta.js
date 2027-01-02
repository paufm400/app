// El cuerpo que corre: huesos, posturas y zancada. La figura que se ve va encima (dibujo.js o figura.js). pon() lo coloca en cada instante.
import * as T from './three.module.min.js';
const G = Math.PI / 180;
// ciclo de una pierna (0 = apoya): fase, cadera, rodilla (grados)
const CICLO = [[0, 27, 18], [.1, 8, 30], [.2, -14, 20], [.28, -26, 14], [.4, -14, 78], [.52, 16, 118], [.66, 56, 104], [.78, 68, 78], [.9, 47, 36], [1, 27, 18]];
function ciclo(f, j) { f -= Math.floor(f); let i = 0; while (CICLO[i + 1][0] < f) i++; const n = 9, P = k => { const z = ((k % n) + n) % n; return [CICLO[z][0] + Math.floor(k / n), CICLO[z][j]]; }, a = P(i), b = P(i + 1), p = P(i - 1), q = P(i + 2), u = (f - a[0]) / (b[0] - a[0]), w = b[0] - a[0], m0 = (b[1] - p[1]) / (b[0] - p[0]) * w, m1 = (q[1] - a[1]) / (q[0] - a[0]) * w, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * m1; }
const mez = (a, b, u) => a + (b - a) * u, suave = u => (u = Math.max(0, Math.min(1, u)), u * u * (3 - 2 * u));

// posturas de la salida. a: pierna del último apoyo (la de atrás en los tacos), b: la otra, [cadera, rodilla]; m: brazos [hombro, codo]; t: tronco; c: 1 agachado
const POS = { recto: { a: [3, 5], b: [3, 5], m: [[2, 14], [2, 14]], t: 3 }, pie: { a: [-16, 16], b: [24, 34], m: [[38, 82], [-32, 78]], t: 24 } };
// en los tacos se dice dónde va cada cosa, en metros desde la línea: h cadera, a pie del taco de delante y b del de atrás [x, y, inclinación], m manos, t tronco. Rodillas y codos salen solos
export const SITIOS = { arriba: { h: [-.2, .93], a: [-.2, .06, 0], b: [-.2, .06, 0], m: [-.14, .9], t: 3 }, manos: { h: [-.4, .4], a: [-.24, .1, -25], b: [-.36, .12, -35], m: [-.03, .06], t: 70 }, tacos: { h: [-.4, .5], a: [-.56, .17, -50], b: [-.83, .18, -55], m: [-.03, .06], t: 88 }, listos: { h: [-.35, .68], a: [-.56, .17, -50], b: [-.83, .18, -50], m: [-.03, .06], t: 110 } };
export function entre(p, q, u) { const A = SITIOS[p], B = SITIOS[q], w = suave(u), L = (x, y, k) => x.map((v, i) => mez(v, y[i], k)), pie = (x, y, k) => { const r = L(x, y, suave(k)); if (Math.abs(x[0] - y[0]) > .05) r[1] += .09 * Math.sin(Math.PI * Math.max(0, Math.min(1, k))); return r; }; return { h: L(A.h, B.h, w), t: mez(A.t, B.t, w), m: L(A.m, B.m, w), a: pie(A.a, B.a, u / .55), b: pie(A.b, B.b, (u - .45) / .55) }; }
const dobla = (dx, dy, l1, l2) => { const d = Math.max(.12, Math.min(l1 + l2 - .002, Math.hypot(dx, dy))), f = Math.atan2(dx, -dy); return [f / G, Math.acos(Math.max(-1, Math.min(1, (d * d + l1 * l1 - l2 * l2) / (2 * d * l1)))) / G, 180 - Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2)))) / G]; };

// curva suave que pasa por todos los puntos. K: [[z, valor, valor…]]; j: qué valor
function herm(a, b, m0, m1, z, z0, z1) { const w = z1 - z0, u = (z - z0) / w, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * w * m0 + (3 * u2 - 2 * u3) * b + (u3 - u2) * w * m1; }
function curva(K, z, j) { const n = K.length - 1; if (z <= K[0][0]) return K[0][j]; if (z >= K[n][0]) return K[n][j]; let i = 0; while (K[i + 1][0] < z) i++; const m = k => k <= 0 || k >= n ? (K[Math.min(n, k + 1)][j] - K[Math.max(0, k - 1)][j]) / (K[Math.min(n, k + 1)][0] - K[Math.max(0, k - 1)][0]) : (K[k + 1][j] - K[k - 1][j]) / (K[k + 1][0] - K[k - 1][0]); return herm(K[i][j], K[i + 1][j], m(i), m(i + 1), z, K[i][0], K[i + 1][0]); }
// el paso de la valla, de apoyo a apoyo: [z, cadera, rodilla, abierta, pie]. ATACA: la pierna que pasa primero; PASA: la de impulso, que pasa de lado y vuelve delante
const ATACA = [[-.1, 4, 112, 0, -40], [0, 16, 114, 0, -30], [.1, 54, 112, 0, -18], [.2, 86, 92, 0, -2], [.3, 101, 60, 0, 30], [.4, 102, 30, 0, 62], [.5, 95, 12, 0, 74], [.62, 80, 6, 0, 62], [.74, 58, 6, 0, 34], [.86, 38, 7, 0, 8], [1, 20, 9, 0, -12]];
const PASA = [[.1, 0, 20, 0, -20], [.24, -28, 8, 0, -52], [.34, -32, 38, 8, -78], [.45, -14, 84, 30, -78], [.56, 16, 108, 55, -52], [.66, 44, 112, 64, -30], [.77, 70, 108, 50, -14], [.88, 84, 102, 27, -10], [1, 88, 96, 9, -12], [1.14, 82, 90, 0, -12], [1.36, 72, 82, 0, -10], [1.6, 64, 72, 0, -8]];
const brazo = (f, amp) => { const c = Math.cos((f + .06) * 2 * Math.PI); return [-(c * 52 + 8) * amp - 4, 88 + c * -22 * amp]; };   // el brazo va al revés que su pierna
// al salir de los tacos la cadera viene de 35 cm detrás de la línea: lo recupera mientras empuja, y así sale con el cuerpo en línea. d: metros de carrera
export const atrasTacos = d => d < .22 ? -.35 * (1 - d / .22) ** 2 : 0;

export class Atleta {
  constructor(o, med) {   // med: medidas del cuerpo. cab: base del cuello; hz y Hz: medio ancho de hombros y caderas; tal: tobillo; hy: hombro; my: mano en el suelo
    this.med = med; this.pelvis = 0; this.tal = med.tal; this.hy = med.hy ?? .44; const g = this.g = new T.Group(), e = this.esc = o.sx === 'M' ? .95 : 1.02; g.scale.setScalar(e);
    const nodo = (p, x, y, z) => { const n = new T.Group(); n.position.set(x, y, z); p.add(n); return n; }, cad = this.cad = nodo(g, 0, .95, 0), tr = this.tr = nodo(cad, 0, .06, 0); this.cab = nodo(tr, med.cab[0], med.cab[1] - .06, 0);
    const br = s => { const h = nodo(tr, 0, this.hy, med.hz * s); return { h, c: nodo(h, 0, -.285, 0) }; }, pi = s => { const h = nodo(cad, 0, -.02, med.Hz * s), r = nodo(h, 0, -.43, 0); return { h, r, p: nodo(r, 0, -.43, 0) }; };
    this.B = { D: br(1), I: br(-1) }; this.P = { D: pi(1), I: pi(-1) };
  }
  // de dónde va cada cosa (SITIOS) a los ángulos
  sitios(q, pie, otra) { const [hx, hy] = q.h, kp = mez(.55, .7, Math.max(0, Math.min(1, (q.t - 20) / 50))) * q.t * G, sx = hx + .08 * Math.sin(kp) + this.hy * Math.sin(q.t * G), sy = hy - .02 + .08 * Math.cos(kp) + this.hy * Math.cos(q.t * G), my = q.m[1] < .5 ? (this.med.my ?? .045) : 0, dt = this.tal - .055, r = { an: {}, bz: {}, ps: {}, y: hy };
    for (const [k, z] of [[pie, q.a], [otra, q.b]]) { const [f, d, o] = dobla(z[0] - hx, z[1] + dt - hy + .02, .43, .43), w = dobla(q.m[0] - sx, q.m[1] + my - sy, .285, .27); r.an[k] = [f + d, o, 0]; r.bz[k] = [w[0] - w[1] + q.t, w[2]]; r.ps[k] = z[2]; } return r; }
  // fase: apoyo con decimales; pie: el del último apoyo; v en m/s; L: metros del paso en que va; va: [z, valla], con z de −1 a 2: 0 es el apoyo de ataque y 1 la caída; erg: 0 en los tacos … 1 erguido; can: cansancio y mete: golpe de pecho en la meta, de 0 a 1; taco: metros de la cadera a la línea mientras sale de los tacos
  pon({ fase, pie, v, va, erg = 1, altura = .9, quieto = null, blando = 1, L = null, taco = null, can = 0, mete = 0 }) {   // quieto: [postura, postura siguiente, cuánto] o los sitios de entre(); blando: menos de 1, se acerca poco a poco
    const u = fase % 1, otra = pie === 'D' ? 'I' : 'D', amp = Math.max(mez(.42, 1, suave((v - 1) / 7.5)), quieto ? 0 : .82 * (1 - erg)) * (1 - .1 * can), F = { [pie]: u / 2, [otra]: u / 2 + .5 }, an = {}, ps = {}, e = this.esc;
    let tron = mez(47, 6, 1 - (1 - erg) ** 1.5) - 5 * can, bz = {}, y = null, ag = 0; for (const k of ['D', 'I']) bz[k] = brazo(F[k], amp);
    if (quieto?.h) { const q = this.sitios(quieto, pie, otra); ag = 1; tron = quieto.t; y = q.y; for (const k of ['D', 'I']) { an[k] = q.an[k]; bz[k] = q.bz[k]; ps[k] = q.ps[k]; } }
    else if (quieto) { const A = POS[quieto[0]], B = POS[quieto[1]], w = suave(quieto[2]), m2 = (x, y) => [mez(x[0], y[0], w), mez(x[1], y[1], w)]; tron = mez(A.t, B.t, w); an[pie] = [...m2(A.a, B.a), 0]; an[otra] = [...m2(A.b, B.b), 0]; bz[pie] = m2(A.m[0], B.m[0]); bz[otra] = m2(A.m[1], B.m[1]); ps.D = ps.I = 0; }
    else {
      // la cadera sube y baja sin saltos: lo más bajo a mitad del apoyo y lo más alto a mitad del vuelo. El pie de apoyo no se mueve del suelo: cadera y rodilla salen de ahí
      L ??= Math.max(.6, .5 + .18 * v); const paso = L / e, ad = mez(-.14, .36, suave(erg * 1.1)), c = Math.min(mez(.98, .68, suave((v - 1.2) / 2)), (.8 + .09 * can) / paso, (ad + .76) / paso), A = .03 * suave((v - .5) / 7), Yb = mez(.845, .905, suave(erg * 1.3)), alt = (x, z) => x - A * Math.cos(2 * Math.PI * (z - c / 2)), viaje = paso * c, ade = Math.min(viaje * .44, ad), sale = taco != null && fase < 1;
      y = alt(Yb, u); const z = va ? va[0] : null, Lv = va ? va[1].ataca : null, Sv = Lv === 'D' ? 'I' : 'D';
      if (va) { const Y = Math.max(1.09, altura / e + .25), y0 = alt(Yb, 0), dy = A * 2 * Math.PI * Math.sin(Math.PI * c) * -1;   // sobre la valla: sube con el impulso, hace su arco y amortigua al caer
        if (z >= 0 && z <= 1) y = z < .24 ? herm(y0, 1.01, dy, 2 * (Y - 1.01) / .37, z, 0, .24) : z < .61 ? herm(1.01, Y, 2 * (Y - 1.01) / .37, 0, z, .24, .61) : herm(Y, y0, 0, -1.7 * (Y - y0) / .39, z, .61, 1); else if (z > 1) y -= (Y - y0) * 2.3 * (z - 1) * Math.exp(-7 * (z - 1)); }
      const S0 = sale ? this.sitios(SITIOS.listos, pie, otra) : null; if (sale) { y = mez(S0.y, alt(Yb, 1), suave(u)); }
      // del tobillo, respecto a la cadera, a los ángulos. Si la pierna no llega, se levanta el talón
      const apoya = (x, h, p = 0) => { const s0 = .1 * suave((p - .35) / .65); let ty = h + s0; const r = .852; for (let i = 0; i < 2; i++) { const f = Math.min(1, Math.max(0, (ty - h) / .19)), x1 = x + .185 * (1 - Math.sqrt(1 - f * f)); ty = Math.max(h + s0, Math.min(h + .17, y - .02 - Math.sqrt(Math.max(.02, r * r - x1 * x1)))); if (i) x = x1; } const [f, d, k] = dobla(x, ty - y + .02, .43, .43); return [f + d, k, -Math.asin(Math.min(.95, (ty - h) / .19)) / G]; };
      const toca = apoya(ade, this.tal), deja = apoya(ade - viaje, this.tal, 1);
      for (const k of ['D', 'I']) { const f = F[k], fin = c / 2; let r;
        if (sale && k === pie) { const X = -.56 - taco / e, d = .7, q = (x, w) => { const y1 = y; y = mez(S0.y, alt(Yb, 1), suave(w)); const s = apoya(x, .17 + this.tal - .055, w / d); y = y1; s[2] = Math.min(-50, s[2] - 25); return s; }; r = u < d ? q(X, u) : vuela(.28 + .24 * ((u - d) / (1 - d)) ** 1.2, q(X, d), null); if (u < .2) { const w = suave(u / .2); r = r.map((x, i) => mez(i < 2 ? S0.an[k][i] : S0.ps[k], x, w)); } }   // empuja el taco de delante hasta estirarse
        else if (sale) { const K = [[0, S0.an[k][0], S0.an[k][1], S0.ps[k]], [.1, S0.an[k][0] + 1, S0.an[k][1] + 2, -58], [.34, 22, 101, -62], [.58, 60, 104, -38], [.78, 74, 88, -18], [.9, 62, 66, -8], [1, toca[0], toca[1], toca[2]]]; r = [1, 2, 3].map(j => curva(K, u, j)); }   // la de atrás sale primero y pasa baja
        else if (f <= fin) r = apoya(ade - paso * f * 2, this.tal, f / fin); else r = vuela(f < .5 ? .28 + .24 * (f - fin) / (.5 - fin) : .52 + .96 * (f - .5), deja, toca);
        function vuela(g, D, H) { const h = ciclo(g, 1) * amp + (1 - erg) * 22, ro = mez(20, ciclo(g, 2), amp) * mez(.86, 1, erg), pi = -(20 + .65 * (ro - h)), q = (g - .28) / .72, a = 1 - suave(q / (H ? .5 : .33)), b = H ? suave((q - .5) / .5) : 0, dh = ciclo(.28, 1) * amp + (1 - erg) * 22, dr = mez(20, ciclo(.28, 2), amp) * mez(.86, 1, erg), th = ciclo(1, 1) * amp + (1 - erg) * 22, tr = mez(20, ciclo(1, 2), amp) * mez(.86, 1, erg); return [h + (D[0] - dh) * a + (H ? (H[0] - th) * b : 0), ro + (D[1] - dr) * a + (H ? (H[1] - tr) * b : 0), mez(mez(pi, D[2], 1 - suave(q / .25)), H ? H[2] : pi, suave((q - .7) / .3))]; }
        an[k] = [r[0], r[1], 0]; ps[k] = r[2]; }
      if (sale) { const w = suave(u / .9); tron = mez(SITIOS.listos.t, tron, suave(u / .8)); ag = 1 - w; for (const k of ['D', 'I']) bz[k] = bz[k].map((x, i) => mez(S0.bz[k][i], x, suave(u / .75))); }
      if (va) { const tabla = (k, K, w) => { if (w > 0) { an[k] = [1, 2, 3].map(j => mez(an[k][j - 1], curva(K, z, j), w)); ps[k] = mez(ps[k], curva(K, z, 4), w); } };
        tabla(Lv, ATACA, z < .5 ? suave(z / .2) : 1 - suave((z - .84) / .16)); tabla(Sv, PASA, z < .8 ? suave((z - .24) / .16) : 1 - suave((z - 1.05) / .6));
        const s = suave((z + .05) / .5) * (1 - suave((z - .66) / .62)); tron += 30 * s; bz[Sv] = [mez(bz[Sv][0], 84, s), mez(bz[Sv][1], 24, s)]; bz[Lv] = [mez(bz[Lv][0], -42, s), mez(bz[Lv][1], 92, s)]; }
      // un pie en el aire no atraviesa la pista
      for (const k of ['D', 'I']) { const [h, r, ab] = an[k], co = Math.cos(ab * G), x = .43 * (Math.sin(h * G) + Math.sin((h - r) * G)), b = y - .02 - .43 * (Math.cos(h * G) + Math.cos((h - r) * G)) * co, punta = -Math.sin(Math.min(0, ps[k]) * G) * .185, falta = this.tal * Math.cos(ps[k] * G) + punta - b; if (falta > .002 && !(sale && k === pie && u < .8)) { const q = dobla(x, -(y - .02 - b - falta) / co, .43, .43); an[k][0] = q[0] + q[1]; an[k][1] = q[2]; } }
    }
    if (mete) { tron += 34 * mete; for (const k of ['D', 'I']) bz[k] = [mez(bz[k][0], -58, mete * .8), mez(bz[k][1], 38, mete * .7)]; }   // el pecho adelante y los brazos atrás
    if (can) for (const k of ['D', 'I']) bz[k][1] += 9 * can;
    for (const k of ['D', 'I']) bz[k][0] += tron * .4 * (1 - ag);
    let cz = tron * mez(mez(.15, .75, suave(erg * 1.4)), .55, ag);   // al salir, la cabeza en línea con el tronco; luego se levanta
    if (y == null) y = Math.max(...['D', 'I'].map(k => { const a = an[k][0] * G, b = a - an[k][1] * G; return .02 + .43 * (Math.cos(a) + Math.cos(b)) + this.tal; }));
    const U = this.ult; if (U && blando < 1) { const m2 = (a, b) => a.map((x, i) => mez(x, b[i], blando)); for (const k of ['D', 'I']) { an[k] = m2(U.an[k], an[k]); bz[k] = m2(U.bz[k], bz[k]); ps[k] = mez(U.ps[k], ps[k], blando); } tron = mez(U.tron, tron, blando); cz = mez(U.cz, cz, blando); y = mez(U.y, y, blando); } this.ult = { an, bz, tron, cz, ps, y };
    for (const k of ['D', 'I']) { const s = k === 'D' ? 1 : -1, P = this.P[k], B = this.B[k]; P.h.rotation.set(-an[k][2] * G * s, 0, an[k][0] * G); P.r.rotation.z = -an[k][1] * G; P.p.rotation.z = (an[k][1] - an[k][0] + ps[k]) * G; B.h.rotation.set(-.12 * s, 0, bz[k][0] * G); B.c.rotation.z = bz[k][1] * G; }
    this.cad.position.y = y; this.tr.rotation.set(0, quieto ? 0 : Math.sin(F.D * 2 * Math.PI) * .13 * amp, -tron * G); this.cab.rotation.z = cz * G;
    { this.pelvis = mez(.55, .7, Math.max(0, Math.min(1, (tron - 20) / 50))) * tron * G; this.tr.position.set(.08 * Math.sin(this.pelvis), -.02 + .08 * Math.cos(this.pelvis), 0); this.medios(); }
    if (this.largo != null) this.col.rotation.set(Math.sin(F.D * 2 * Math.PI) * .12 * this.largo * amp, 0, this.largo * (.12 - Math.min(1, v / 9) * .42 + Math.sin(u * 2 * Math.PI) * .12 * amp)); else if (this.col) this.col.rotation.z = -.5 - Math.min(1, v / 9) * .75 + Math.sin(u * 2 * Math.PI) * .16;
    return y * this.esc;
  }
}
