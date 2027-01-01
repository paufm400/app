// El 4×100 de un equipo: cuatro atletas y tres cambios, paso a paso. Cada cambio depende de cuándo se sale: el testigo va a la velocidad de quien lo lleva. Sin pantalla: se prueba con node.
import { entrada, ESPERA } from './relevo-calculo.js';
export const DT = .01, TAU = 1.4, TAUR = 1.1, REAC1 = .15, MANO = .65, LIBRE = 18, TARDE = 1.3, META = 400;
// la velocidad a tope de quien hace T en 100 m, con tacos
export const tope = T => 100 / (T - REAC1 - TAU - .06);
// en los últimos metros de su posta se pierde algo de velocidad
const cansa = m => 1 - .09 * Math.max(0, Math.min(1, (m - 60) / 60));
// la 1.ª y la 3.ª posta van en curva, donde se corre menos; y con el testigo en la mano, también
const CURVA = [.955, .975, .955, .985];
// a qué distancia se llega al testigo: al principio, recién salido, menos; lanzados los dos y con los brazos estirados, más
export const alcance = d => 1 + .6 * Math.max(0, Math.min(1, (d - 6) / 16));
// quien espera el testigo y no lo recibe afloja poco a poco, para no salirse de la zona. d: metros dentro de la zona
const afloja = d => d < LIBRE ? 1 : Math.max(.2, 1 - .08 * (d - LIBRE));

// T: los cuatro 100 m. marca: metros de cada cambio. sal: cuándo sale quien recibe: {ms} de fallo sobre la marca, un segundo de la carrera o null (todavía no ha salido)
export function corre({ T, marca, sal = [{ ms: 0 }, { ms: 0 }, { ms: 0 }], hasta = 110 }) {
  const N = Math.round(hasta / DT), V = T.map((x, i) => tope(x) * CURVA[i]), R = T.map((_, i) => ({ s: i ? entrada(i) + ESPERA : 0, v: 0, m: 0, on: null, fin: false })), G = R.map(() => ({ s: [], v: [], m: [] })), C = [0, 1, 2].map(i => ({ n: i + 1, marca: entrada(i + 1) - marca[i], tm: null, ts: null, tp: null, zona: null, nula: false })), Z = C.map(() => [null, null]);
  let k = 0, tf = null, j = 0;
  for (; j <= N; j++) {
    const t = j * DT; R.forEach((r, i) => { G[i].s.push(r.s); G[i].v.push(r.v); G[i].m.push(r.m); }); if (tf != null && t > tf + 7) break;
    const a = R[k], b = R[k + 1], c = C[k]; if (!k && a.on == null && t >= REAC1) a.on = t;
    if (b && b.on == null) { const q = sal[k]; if (q != null && (typeof q === 'number' ? t >= q : a.s >= c.marca + a.v * q.ms / 1000)) { b.on = t; c.ts = typeof q === 'number' ? q : t; } }
    R.forEach((r, i) => { if (r.on == null) return; let o = V[i] * cansa(r.m), ta = i ? TAUR : TAU;
      if (r.fin) { r.v = Math.max(0, r.v - (r.frena || 2.6) * DT); } else {
        if (b && i === k + 1) o *= afloja(r.s - entrada(k + 1)); if (b && i === k && b.on == null && r.s > c.marca) o = Math.min(o, Math.sqrt(18 * Math.max(0, b.s - .55 - r.s)));
        if (o < r.v) ta = b && i === k && b.on == null ? .03 : .5; r.v += (o - r.v) * Math.min(1, DT / ta); }
      const d = r.v * DT; r.s += d; r.m += d; });
    if (b) { const s1 = a.s, s0 = s1 - a.v * DT; if (c.tm == null && s1 >= c.marca) c.tm = t + (a.v ? (c.marca - s0) / a.v : DT); const al = b.on == null ? .55 : t - b.on < .5 ? Math.max(1.05, alcance(0)) : alcance(b.s - entrada(k + 1));   // si no se ha salido, llega hasta la mano
       if (a.s > b.s - (t - b.on < .5 || b.on == null ? .55 : al)) { const e = b.s - (t - b.on < .5 || b.on == null ? .55 : al); a.m -= a.s - e; a.s = e; a.v = Math.min(a.v, b.v); }
      if (b.on != null && t - b.on > .3 && b.s - a.s <= al + .001) { c.tp = t + DT; c.zona = a.s + MANO - entrada(k + 1); c.v = b.v; c.nula = c.zona > 30; a.fin = true; k++; } }
    const ts = R[k].s; C.forEach((q, i) => { const e = entrada(i + 1); if (Z[i][0] == null && ts >= e) Z[i][0] = t + DT - (ts - e) / Math.max(1, R[k].v); if (Z[i][1] == null && ts >= e + 30) Z[i][1] = t + DT - (ts - e - 30) / Math.max(1, R[k].v); });
    if (k === 3 && tf == null && R[3].s >= META) { tf = t + DT - (R[3].s - META) / R[3].v; R[3].fin = true; R[3].frena = 1.6; }
  }
  C.forEach((c, i) => { c.seg = Z[i][0] != null && Z[i][1] != null ? Z[i][1] - Z[i][0] : null; c.ms = c.ts != null && c.tm != null ? Math.round((c.ts - c.tm) * 1000) : null; });
  const ul = G[0].s.length - 1, lee = (A, t) => { const x = Math.max(0, Math.min(ul, t / DT)), i = Math.floor(x), q = Math.min(ul, i + 1); return A[i] + (A[q] - A[i]) * (x - i); };
  const lleva = t => C.reduce((n, c) => n + (c.tp != null && t >= c.tp ? 1 : 0), 0), en = (i, t) => [lee(G[i].s, t), lee(G[i].v, t), lee(G[i].m, t)];
  return { T: tf, C, V, en, lleva, sale: i => i ? C[i - 1].ts : REAC1, testigo: t => en(lleva(t), t), nulo: C.some(c => c.nula) };
}
// las tres marcas, una detrás de otra: la más larga con la que el testigo se entrega como mucho en el metro 17 de la zona, menos un margen. Si quien recibe corre más que quien llega, pasado ese punto ya no se le alcanza hasta que afloja: por eso el margen y el redondeo hacia abajo
export function propone(T, fin = 17, margen = .15) {
  const M = [7, 7, 7]; for (let c = 0; c < 3; c++) { let a = 2, b = 16; for (let i = 0; i < 10; i++) { const m = M[c] = (a + b) / 2, z = corre({ T, marca: M, hasta: (T[0] + 2) * (c + 1) + 8 }).C[c].zona; (z == null || z > fin) ? b = m : a = m; } M[c] = Math.floor((a - margen) * 10) / 10; }
  return M;
}
// los otros siete equipos. nivel: cuánto más rápidos (−) o lentos (+) que el tuyo, en segundos por posta
export function rivales(T, calle, cuantos, nivel, az = Math.random) {
  const L = [1, 2, 3, 4, 5, 6, 7, 8].filter(c => c !== calle).sort((a, b) => Math.abs(a - calle) - Math.abs(b - calle) || a - b).slice(0, cuantos).sort((a, b) => a - b), m = T.reduce((a, b) => a + b, 0) / 4, B = { mejores: -.15, parejos: 0, peores: .25 }[nivel] ?? 0;
  return L.map((c, i) => { const f = B + ((i * 5) % 7 - 3) * .055 + (az() - .5) * .08, Q = [-.06, .1, .02, -.08].map(x => Math.round((m + f + x + (az() - .5) * .16) * 100) / 100), marca = propone(Q), sal = [0, 1, 2].map(() => ({ ms: Math.round((az() + az() - 1) * 70) })); return { c, T: Q, marca, sal, E: corre({ T: Q, marca, sal }) }; });
}
