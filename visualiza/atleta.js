// El cuerpo que corre: figura sencilla con cadera, rodillas, codos y tronco. pon() la coloca en cada instante.
import * as T from './three.module.min.js';
const G = Math.PI / 180, caps = (r, l) => new T.CapsuleGeometry(r, l, 4, 10), M = c => new T.MeshLambertMaterial({ color: c });
// ciclo de una pierna (0 = apoya): fase, cadera, rodilla (grados)
const CICLO = [[0, 27, 18], [.1, 8, 30], [.2, -14, 20], [.28, -26, 14], [.4, -14, 78], [.52, 16, 118], [.66, 56, 104], [.78, 68, 78], [.9, 47, 36], [1, 27, 18]];
function ciclo(f, j) { f -= Math.floor(f); let i = 0; while (CICLO[i + 1][0] < f) i++; const n = 9, P = k => { const z = ((k % n) + n) % n; return [CICLO[z][0] + Math.floor(k / n), CICLO[z][j]]; }, a = P(i), b = P(i + 1), p = P(i - 1), q = P(i + 2), u = (f - a[0]) / (b[0] - a[0]), w = b[0] - a[0], m0 = (b[1] - p[1]) / (b[0] - p[0]) * w, m1 = (q[1] - a[1]) / (q[0] - a[0]) * w, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * m1; }
const mez = (a, b, u) => a + (b - a) * u, suave = u => (u = Math.max(0, Math.min(1, u)), u * u * (3 - 2 * u));

export class Atleta {
  constructor(o) {
    const g = this.g = new T.Group(), e = this.esc = o.sx === 'M' ? .95 : 1.02; g.scale.setScalar(e);
    this.mP = M(o.piel); this.mC = M(o.color); this.mS = M(o.corto || '#1b2140'); this.mZ = M(o.zapas || '#ffe04a'); this.mH = M(o.pelo);
    const nodo = (p, x, y, z) => { const n = new T.Group(); n.position.set(x, y, z); p.add(n); return n; }, malla = (p, ge, m, x, y, z, s) => { const q = new T.Mesh(ge, m); q.position.set(x, y, z); if (s) q.scale.set(...s); q.castShadow = true; p.add(q); return q; };
    const cad = this.cad = nodo(g, 0, .95, 0), tr = this.tr = nodo(cad, 0, .06, 0);
    malla(cad, caps(.115, .1), this.mS, 0, 0, 0, [1, .95, 1.22]).rotation.x = Math.PI / 2;
    malla(tr, caps(.12, .3), this.mC, 0, .25, 0, [.88, 1, 1.28]); malla(tr, caps(.1, .2), this.mC, 0, .42, 0, [.95, .8, 1.15]).rotation.x = Math.PI / 2;
    const cab = this.cab = nodo(tr, .03, .56, 0); malla(cab, caps(.05, .08), this.mP, 0, .02, 0); malla(cab, new T.SphereGeometry(.105, 18, 14), this.mP, .03, .17, 0, [1, 1.18, .88]);
    malla(cab, new T.SphereGeometry(.112, 18, 10, 0, Math.PI * 2, 0, Math.PI * .55), this.mH, .008, .185, 0, [1.02, 1.12, .95]).rotation.z = .5; malla(cab, new T.SphereGeometry(.022, 8, 6), this.mP, .137, .155, 0);
    if (o.coleta) { this.col = nodo(cab, -.1, .24, 0); malla(this.col, caps(.035, .2), this.mH, -.02, -.12, 0); malla(cab, new T.SphereGeometry(.045, 10, 8), this.mH, -.1, .24, 0); }
    const br = s => { const h = nodo(tr, 0, .44, .185 * s); malla(h, caps(.045, .2), this.mP, 0, -.14, 0); const c = nodo(h, 0, -.285, 0); malla(c, caps(.036, .18), this.mP, 0, -.12, 0); malla(c, new T.SphereGeometry(.045, 10, 8), this.mP, 0, -.27, 0, [.8, 1.25, .62]); return { h, c }; };
    const pi = s => { const h = nodo(cad, 0, -.02, .09 * s); malla(h, caps(.078, .26), this.mP, 0, -.2, 0); malla(h, caps(.088, .12), this.mS, 0, -.1, 0); const r = nodo(h, 0, -.43, 0); malla(r, caps(.052, .28), this.mP, -.008, -.19, 0); const p = nodo(r, 0, -.43, 0); malla(p, caps(.038, .14), this.mZ, .06, -.02, 0).rotation.z = Math.PI / 2; return { h, r, p }; };
    this.B = { D: br(1), I: br(-1) }; this.P = { D: pi(1), I: pi(-1) }; this.hpie = 0;
  }
  viste(o) { this.mP.color.set(o.piel); this.mC.color.set(o.color); this.mH.color.set(o.pelo); if (this.col) this.col.visible = !!o.coleta; }
  // fase: apoyo con decimales; pie: el del último apoyo; v en m/s; va: [u, valla] si está en el aire sobre una valla; erg: 0 en los tacos … 1 erguido
  pon({ fase, pie, v, va, erg = 1, altura = .9, quieto = 0 }) {
    const u = fase % 1, otra = pie === 'D' ? 'I' : 'D', amp = mez(.42, 1, suave((v - 1) / 7.5)), F = { [pie]: u / 2, [otra]: u / 2 + .5 }, an = {};
    for (const k of ['D', 'I']) an[k] = [ciclo(F[k], 1) * amp + (1 - erg) * 22, mez(20, ciclo(F[k], 2), amp), 0];
    let tron = mez(48, 6, suave(erg)), bz = {}, y = null;
    for (const k of ['D', 'I']) { const c = Math.cos((F[k] + .06) * 2 * Math.PI); bz[k] = [-(c * 52 + 8) * amp - 4, 88 + c * -22 * amp]; }   // el brazo va al revés que su pierna
    if (va) { const w = va[0], L = va[1].ataca, S = L === 'D' ? 'I' : 'D', s = Math.sin(Math.PI * Math.min(1, w)), at = suave(w / .22), ba = suave((w - .52) / .48);   // sobre la valla
      an[L] = [mez(mez(an[L][0], 98, at), 22, ba), mez(mez(100, 14, suave((w - .08) / .3)), 10, ba), 0];
      an[S] = [mez(-28, 78, suave((w - .3) / .55)), mez(20, 112, suave(w / .45)), 62 * Math.sin(Math.PI * suave((w - .12) / .85))]; tron += 30 * s; bz[S] = [mez(bz[S][0], 88, s), mez(bz[S][1], 22, s)]; bz[L] = [mez(bz[L][0], -45, s), 95];
      y = .97 + (Math.max(.13, altura / this.esc + .27 - .97)) * 4 * w * (1 - w); }
    if (quieto) { const q = quieto; for (const k of ['D', 'I']) { an[k] = q === 'tacos' ? (k === pie ? [92, 118, 0] : [70, 78, 0]) : q === 'listos' ? (k === pie ? [74, 118, 0] : [72, 72, 0]) : k === pie ? [-16, 16, 0] : [24, 34, 0]; bz[k] = q === 'pie' ? (k === pie ? [38, 82] : [-32, 78]) : [q === 'tacos' ? 78 : 96, 3]; } tron = q === 'tacos' ? 76 : q === 'listos' ? 102 : 24; }
    for (const k of ['D', 'I']) { const s = k === 'D' ? 1 : -1, P = this.P[k], B = this.B[k]; P.h.rotation.set(-an[k][2] * G * s, 0, an[k][0] * G); P.r.rotation.z = -an[k][1] * G; P.p.rotation.z = (an[k][1] - an[k][0]) * G * (F[k] < .28 ? 1 : .35) + (F[k] < .28 ? 0 : -.35); B.h.rotation.set(-.12 * s, 0, (bz[k][0] + (quieto && quieto !== 'pie' ? 0 : tron * .4)) * G); B.c.rotation.z = bz[k][1] * G; }
    const baja = k => { const a = an[k][0] * G, b = a - an[k][1] * G; return .02 + (.43 * Math.cos(a) + .43 * Math.cos(b)) * Math.cos(an[k][2] * G) + .055; };
    if (y == null) { const h = Math.max(baja(pie), baja(otra)); if (quieto) y = h - (quieto === 'pie' ? 0 : .02); else { const c = .56; if (u <= c) y = baja(pie); else { const w = (u - c) / (1 - c); y = mez(this.yS || baja(pie), .9, w) + .05 * amp * 4 * w * (1 - w); } if (u <= c) this.yS = y; } }
    this.cad.position.y = y; this.tr.rotation.set(0, quieto ? 0 : Math.sin(F.D * 2 * Math.PI) * .13 * amp, -tron * G); this.cab.rotation.z = (quieto === 'tacos' || quieto === 'listos' ? tron * .55 : tron * .75) * G;
    if (this.col) this.col.rotation.z = -.5 - Math.min(1, v / 9) * .75 + Math.sin(u * 2 * Math.PI) * .16;
    return y * this.esc;
  }
}
