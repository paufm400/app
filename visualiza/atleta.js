// El cuerpo que corre: figura sencilla con cadera, rodillas, codos y tronco. pon() la coloca en cada instante.
import * as T from './three.module.min.js';
const G = Math.PI / 180, caps = (r, l) => new T.CapsuleGeometry(r, l, 4, 10), M = c => new T.MeshLambertMaterial({ color: c });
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

export class Atleta {
  constructor(o, med) {   // med: medidas del cuerpo realista; sin ellas, el muñeco de piezas
    this.med = med || null; this.pelvis = 0; this.tal = med ? med.tal : .055; this.ojo = [.1, .19, 0];
    const g = this.g = new T.Group(), e = this.esc = o.sx === 'M' ? .95 : 1.02; g.scale.setScalar(e);
    this.mP = M(o.piel); this.mC = M(o.color); this.mS = M(o.corto || '#1b2140'); this.mZ = M(o.zapas || '#ffe04a'); this.mH = M(o.pelo);
    const nodo = (p, x, y, z) => { const n = new T.Group(); n.position.set(x, y, z); p.add(n); return n; }, malla = (p, ge, m, x, y, z, s) => { if (med) { ge.dispose(); return new T.Object3D(); } const q = new T.Mesh(ge, m); q.position.set(x, y, z); if (s) q.scale.set(...s); q.castShadow = true; p.add(q); return q; };
    const cad = this.cad = nodo(g, 0, .95, 0), tr = this.tr = nodo(cad, 0, .06, 0);
    malla(cad, caps(.115, .1), this.mS, 0, 0, 0, [1, .95, 1.22]).rotation.x = Math.PI / 2;
    malla(tr, caps(.12, .3), this.mC, 0, .25, 0, [.88, 1, 1.28]); malla(tr, caps(.1, .2), this.mC, 0, .42, 0, [.95, .8, 1.15]).rotation.x = Math.PI / 2;
    const cab = this.cab = med ? nodo(tr, med.cab[0], med.cab[1] - .06, 0) : nodo(tr, .03, .56, 0); malla(cab, caps(.05, .08), this.mP, 0, .02, 0); malla(cab, new T.SphereGeometry(.105, 18, 14), this.mP, .03, .17, 0, [1, 1.18, .88]);
    malla(cab, new T.SphereGeometry(.112, 18, 10, 0, Math.PI * 2, 0, Math.PI * .55), this.mH, .008, .185, 0, [1.02, 1.12, .95]).rotation.z = .5; malla(cab, new T.SphereGeometry(.022, 8, 6), this.mP, .137, .155, 0);
    if (o.coleta && !med) { this.col = nodo(cab, -.1, .24, 0); malla(this.col, caps(.035, .2), this.mH, -.02, -.12, 0); malla(cab, new T.SphereGeometry(.045, 10, 8), this.mH, -.1, .24, 0); }
    const br = s => { const h = nodo(tr, 0, .44, (med ? med.hz : .185) * s); malla(h, caps(.045, .2), this.mP, 0, -.14, 0); const c = nodo(h, 0, -.285, 0); malla(c, caps(.036, .18), this.mP, 0, -.12, 0); malla(c, new T.SphereGeometry(.045, 10, 8), this.mP, 0, -.27, 0, [.8, 1.25, .62]); return { h, c }; };
    const pi = s => { const h = nodo(cad, 0, -.02, (med ? med.Hz : .09) * s); malla(h, caps(.078, .26), this.mP, 0, -.2, 0); malla(h, caps(.088, .12), this.mS, 0, -.1, 0); const r = nodo(h, 0, -.43, 0); malla(r, caps(.052, .28), this.mP, -.008, -.19, 0); const p = nodo(r, 0, -.43, 0); malla(p, caps(.038, .14), this.mZ, .06, -.02, 0).rotation.z = Math.PI / 2; return { h, r, p }; };
    this.B = { D: br(1), I: br(-1) }; this.P = { D: pi(1), I: pi(-1) }; this.hpie = 0;
  }
  verCab(si) { this.cab.visible = si; } medios() { } tira() { }
  viste(o) { this.mP.color.set(o.piel); this.mC.color.set(o.color); this.mH.color.set(o.pelo); if (this.col) this.col.visible = !!o.coleta; }
  // fase: apoyo con decimales; pie: el del último apoyo; v en m/s; va: [u, valla] si está en el aire sobre una valla; erg: 0 en los tacos … 1 erguido
  pon({ fase, pie, v, va, erg = 1, altura = .9, quieto = null, blando = 1 }) {   // quieto: [postura, postura siguiente, cuánto] o los sitios de entre(); blando: menos de 1, se acerca poco a poco
    const u = fase % 1, otra = pie === 'D' ? 'I' : 'D', amp = mez(.42, 1, suave((v - 1) / 7.5)), F = { [pie]: u / 2, [otra]: u / 2 + .5 }, an = {};
    for (const k of ['D', 'I']) an[k] = [ciclo(F[k], 1) * amp + (1 - erg) * 22, mez(20, ciclo(F[k], 2), amp), 0];
    let tron = mez(66, 6, 1 - (1 - erg) ** 1.5), bz = {}, y = null;
    for (const k of ['D', 'I']) { const c = Math.cos((F[k] + .06) * 2 * Math.PI); bz[k] = [-(c * 52 + 8) * amp - 4, 88 + c * -22 * amp]; }   // el brazo va al revés que su pierna
    if (va) { const w = va[0], L = va[1].ataca, S = L === 'D' ? 'I' : 'D', s = Math.sin(Math.PI * Math.min(1, w)), at = suave(w / .22), ba = suave((w - .52) / .48);   // sobre la valla
      an[L] = [mez(mez(an[L][0], 98, at), 22, ba), mez(mez(100, 14, suave((w - .08) / .3)), 10, ba), 0];
      an[S] = [mez(-28, 78, suave((w - .3) / .55)), mez(20, 112, suave(w / .45)), 62 * Math.sin(Math.PI * suave((w - .12) / .85))]; tron += 30 * s; bz[S] = [mez(bz[S][0], 88, s), mez(bz[S][1], 22, s)]; bz[L] = [mez(bz[L][0], -45, s), 95];
      y = .97 + (Math.max(.13, altura / this.esc + .27 - .97)) * 4 * w * (1 - w); }
    let ag = 0, ps = null; if (quieto?.h) { const q = quieto, [hx, hy] = q.h; ag = 1; tron = q.t; const kp = this.med ? mez(.55, .7, Math.max(0, Math.min(1, (tron - 20) / 50))) * tron * G : 0, sx = hx + .08 * Math.sin(kp) + .44 * Math.sin(tron * G), sy = hy - .02 + .08 * Math.cos(kp) + .44 * Math.cos(tron * G), my = this.med && q.m[1] < .5 ? .045 : 0, dt = this.tal - .055; ps = {};
      for (const [k, z] of [[pie, q.a], [otra, q.b]]) { const [f, d, r] = dobla(z[0] - hx, z[1] + dt - hy + .02, .43, .43), w = dobla(q.m[0] - sx, q.m[1] + my - sy, .285, .27); an[k] = [f + d, r, 0]; bz[k] = [w[0] - w[1] + tron, w[2]]; ps[k] = z[2]; } y = hy; }
    else if (quieto) { const A = POS[quieto[0]], B = POS[quieto[1]], w = suave(quieto[2]), m2 = (x, y) => [mez(x[0], y[0], w), mez(x[1], y[1], w)]; tron = mez(A.t, B.t, w); an[pie] = [...m2(A.a, B.a), 0]; an[otra] = [...m2(A.b, B.b), 0]; bz[pie] = m2(A.m[0], B.m[0]); bz[otra] = m2(A.m[1], B.m[1]); }
    for (const k of ['D', 'I']) bz[k][0] += tron * .4 * (1 - ag);
    let cz = tron * (.75 - .2 * ag); const U = this.ult; if (U && blando < 1) { for (const k of ['D', 'I']) { an[k] = an[k].map((x, i) => mez(U.an[k][i], x, blando)); bz[k] = bz[k].map((x, i) => mez(U.bz[k][i], x, blando)); } tron = mez(U.tron, tron, blando); cz = mez(U.cz, cz, blando); } this.ult = { an, bz, tron, cz };
    for (const k of ['D', 'I']) { const s = k === 'D' ? 1 : -1, P = this.P[k], B = this.B[k]; P.h.rotation.set(-an[k][2] * G * s, 0, an[k][0] * G); P.r.rotation.z = -an[k][1] * G; P.p.rotation.z = ps ? (an[k][1] - an[k][0] + ps[k]) * G : (an[k][1] - an[k][0]) * G * (F[k] < .28 || quieto ? 1 : .35) + (F[k] < .28 || quieto ? 0 : -.35); B.h.rotation.set(-.12 * s, 0, bz[k][0] * G); B.c.rotation.z = bz[k][1] * G; }
    const baja = k => { const a = an[k][0] * G, b = a - an[k][1] * G; return .02 + (.43 * Math.cos(a) + .43 * Math.cos(b)) * Math.cos(an[k][2] * G) + this.tal; };
    if (y == null) { const h = Math.max(baja(pie), baja(otra)); if (quieto) y = h; else { const c = .56; if (u <= c) y = baja(pie); else { const w = (u - c) / (1 - c); y = mez(this.yS || baja(pie), .9, w) + .05 * amp * 4 * w * (1 - w); } if (u <= c) this.yS = y; } }
    if (this.med && !quieto) for (const k of ['D', 'I']) { const P = this.P[k], L = Math.cos(an[k][2] * G), f = (an[k][0] - an[k][1]) * G, ha = y - .02 - .43 * (Math.cos(an[k][0] * G) + Math.cos(f)) * L; let q = f + P.p.rotation.z; const baja = q => Math.min(ha - this.tal * Math.cos(q) + .185 * Math.sin(q), ha - this.tal * Math.cos(q) - .065 * Math.sin(q));   // el pie no atraviesa la pista
      for (let i = 0; i < 40 && baja(q) < -.004 && Math.abs(q) > .01; i++) q -= Math.sign(q) * Math.min(.03, Math.abs(q)); P.p.rotation.z = q - f; }
    this.cad.position.y = y; this.tr.rotation.set(0, quieto ? 0 : Math.sin(F.D * 2 * Math.PI) * .13 * amp, -tron * G); this.cab.rotation.z = cz * G;
    if (this.med) { this.pelvis = mez(.55, .7, Math.max(0, Math.min(1, (tron - 20) / 50))) * tron * G; this.tr.position.set(.08 * Math.sin(this.pelvis), -.02 + .08 * Math.cos(this.pelvis), 0); this.medios(); }
    if (this.col) this.col.rotation.z = -.5 - Math.min(1, v / 9) * .75 + Math.sin(u * 2 * Math.PI) * .16;
    return y * this.esc;
  }
}
