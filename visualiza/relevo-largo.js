// El 4×400: cuatro atletas, tres cambios mirando y la calle libre. Las mismas cuentas que relevo-equipo.js, para otro relevo. Sin pantalla: se prueba con node.
// La 1.ª posta va por su calle, y la 2.ª hasta acabar la primera curva. En el 2.º y el 3.er cambio se espera de dentro afuera según el puesto en el 200 anterior. La zona mide 20 m, 10 a cada lado de la línea.
import { ANC, acumulados, puntos, lugar, finCalle } from './carrera.js';
export const P4 = '4×400 m', LARGO = 20, META = 1600, DT = .02, TARDE = 1.3, SITIO = .8, ALC = 1.15;
export const entrada = c => 400 * c - 10;
const REAC = .17, TAU = 1.25, TAUP = 1.1, MANO = .6, CENTRO = .61 - 1.22 * .426, suave = u => (u = Math.max(0, Math.min(1, u)), u * u * (3 - 2 * u));
// la velocidad de quien hace T en 400 m, metro a metro: el reparto de su franja de marca, ajustado para que saliendo de tacos dé T
const YA = new Map();
export function perfil(T, sx, est = 'media') {
  const k = T + sx + est; if (YA.has(k)) return YA.get(k); const D = [0, ...puntos('400 m'), 400], A = [0, ...acumulados('400 m', sx, T, est)], X = [], Y = []; for (let i = 1; i < D.length; i++) { X.push((D[i] + D[i - 1]) / 2); Y.push((D[i] - D[i - 1]) / (A[i] - A[i - 1])); }
  Y[0] = Math.max(Y[0], Y[1]); const V = new Float64Array(461); for (let m = 0; m <= 460; m++) { let i = 0; while (i < X.length - 2 && X[i + 1] < m) i++; V[m] = Y[i] + (Y[i + 1] - Y[i]) * Math.max(0, Math.min(1, (m - X[i]) / (X[i + 1] - X[i]))); }
  const sola = f => { let s = 0, v = 0, t = REAC; while (s < 400 && t < 200) { v += (f * V[s | 0] - v) * DT / TAU; s += v * DT; t += DT; } return t; }; let a = .8, b = 1.4; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; sola(c) > T ? a = c : b = c; } const r = V.map(x => x * (a + b) / 2); if (YA.size > 400) YA.clear(); YA.set(k, r); return r;
}
const afloja = d => d < 11 ? 1 : Math.max(.2, 1 - .1 * (d - 11));
// V: los cuatro perfiles. de: se empieza en la posta de, a 45 m del cambio (para buscar la marca); hasta: metros
function anda(V, marca, sal, de = 0, hasta = META) {
  const N = Math.ceil((hasta - 400 * de) / 3.2 / DT) + 600, R = V.map((_, i) => ({ s: i ? entrada(i) + SITIO : 0, v: 0, m: 0, on: null, fin: false })), G = V.map(() => [0, 1, 2].map(() => new Float64Array(N + 1))), C = [0, 1, 2].map(i => ({ n: i + 1, marca: entrada(i + 1) - marca[i], tm: null, ts: null, tp: null, zona: null, nula: false, seg: null })), Z = C.map(() => [null, null]), S = new Float64Array(N + 1); let k = de, tf = null, n = 0;
  if (de || hasta < META) { const r = R[de]; r.m = 355; r.s = 400 * (de + 1) - 45; r.v = V[de][355]; r.on = 0; }
  for (let j = 0; j <= N; j++) { const t = j * DT; n = j; for (let i = 0; i < 4; i++) { const r = R[i], g = G[i]; g[0][j] = r.s; g[1][j] = r.v; g[2][j] = r.m; } S[j] = R[k].s; if (tf != null && (t > tf + 9 || hasta < META)) break;
    const a = R[k], b = R[k + 1], c = C[k]; if (!de && !k && a.on == null && t >= REAC) a.on = t;
    if (b && b.on == null) { const q = sal[k]; if (q != null && (typeof q === 'number' ? t >= q : a.s >= c.marca + a.v * q.ms / 1000)) { b.on = t; c.ts = typeof q === 'number' ? q : t; } }
    for (let i = Math.max(0, k - 1); i < 4 && i <= k + 1; i++) { const r = R[i]; if (r.on == null) continue; if (r.fin) r.v = Math.max(0, r.v - r.frena * DT); else { let o = V[i][Math.min(460, r.m | 0)], ta = TAU;
        if (b && i === k + 1) { o = Math.min(o, Math.max(4.5, a.v * .93)) * afloja(r.s - entrada(k + 1)); ta = TAUP; }   // mirando atrás no se corre a tope: se acopla a quien llega
        if (b && i === k && b.on == null && r.s > c.marca) o = Math.min(o, Math.sqrt(12 * Math.max(0, b.s - .55 - r.s))); if (o < r.v) ta = b && i === k && b.on == null ? .04 : .5; r.v += (o - r.v) * Math.min(1, DT / ta); } const d = r.v * DT; r.s += d; r.m += d; }
    if (b) { if (c.tm == null && a.s >= c.marca) c.tm = t + DT - (a.s - c.marca) / Math.max(1, a.v); const re = b.on == null || t - b.on < .5, al = re ? .55 : ALC; if (a.s > b.s - al && (re || a.v > b.v)) { a.m -= a.s - (b.s - al); a.s = b.s - al; a.v = Math.min(a.v, b.v); }
      if (!re && b.s - a.s <= ALC + .01) { c.tp = t + DT; c.zona = a.s + MANO - entrada(k + 1); c.nula = c.zona > LARGO; a.fin = true; a.frena = 2; k++; } }
    const ts = R[k].s; for (let i = Math.max(0, k - 1); i <= Math.min(2, k); i++) { const e = entrada(i + 1); for (const q of [0, 1]) if (Z[i][q] == null && ts >= e + q * LARGO) Z[i][q] = t + DT - (ts - e - q * LARGO) / Math.max(1, R[k].v); }
    if (tf == null && ts >= hasta) { tf = t + DT - (ts - hasta) / R[k].v; if (k === 3) { R[3].fin = true; R[3].frena = 1.3; } } }
  C.forEach((c, i) => { c.seg = Z[i][0] != null && Z[i][1] != null ? Z[i][1] - Z[i][0] : null; c.ms = c.ts != null && c.tm != null ? Math.round((c.ts - c.tm) * 1000) : null; }); return { tf, C, G, S, n };
}
export function corre({ T, marca, sal = [{ ms: 0 }, { ms: 0 }, { ms: 0 }], sx = 'H', est = [] }) {
  const Q = T.map((t, i) => perfil(t, sx, est[i])), { tf, C, G, S, n } = anda(Q, marca, sal), lee = (A, t) => { const x = Math.max(0, Math.min(n, t / DT)), i = Math.floor(x), q = Math.min(n, i + 1); return A[i] + (A[q] - A[i]) * (x - i); };
  const lleva = t => { let k = 0; for (const c of C) if (c.tp != null && t >= c.tp) k++; return k; }, en = (i, t) => [lee(G[i][0], t), lee(G[i][1], t), lee(G[i][2], t)];
  const paso = s => { let a = 0, b = n; while (a < b) { const m = (a + b) >> 1; S[m] < s ? a = m + 1 : b = m; } return a && S[a] >= s ? (a - 1 + (s - S[a - 1]) / Math.max(1e-6, S[a] - S[a - 1])) * DT : null; };   // cuándo pasa el testigo por el metro s
  return { T: tf, C, V: Q.map(q => q[200]), en, lleva, sale: i => i ? C[i - 1].ts : REAC, testigo: t => en(lleva(t), t), nulo: C.some(c => c.nula), paso };
}
// las tres marcas: con la que el testigo sale antes del cambio sin acercarse al final de la zona
export function propone(T, sx = 'H', est = []) {
  const V = T.map((t, i) => perfil(t, sx, est[i])); return [0, 1, 2].map(k => { let m = 2, mejor = 1e9; for (let x = 1; x <= 12; x += .25) { const M = [6, 6, 6]; M[k] = x; const r = anda(V, M, [0, 1, 2].map(() => ({ ms: 0 })), k, 400 * (k + 1) + 60), c = r.C[k]; if (c.tp == null || c.zona > 13 || r.tf == null) break; if (r.tf < mejor - .004) { mejor = r.tf; m = x; } } return Math.max(1, Math.round((m - .2) * 10) / 10); });
}
export function rivales(T, calle, cuantos, nivel, sx = 'H', M = [5, 5, 5], az = Math.random) {
  const L = [1, 2, 3, 4, 5, 6, 7, 8].filter(c => c !== calle).sort((a, b) => Math.abs(a - calle) - Math.abs(b - calle) || a - b).slice(0, cuantos).sort((a, b) => a - b), m = T.reduce((a, b) => a + b, 0) / 4, B = { mejores: -.0125, parejos: 0, peores: .02 }[nivel] ?? 0, E = ['media', 'media', 'rapida', 'final'];
  return L.map((c, i) => { const f = B + ((i * 5) % 7 - 3) * .0035 + (az() - .5) * .005, Q = [.002, .006, .004, -.01].map(x => Math.round(m * (1 + f + x + (az() - .5) * .022) * 100) / 100), est = Q.map(() => E[Math.floor(az() * 4)]), sal = [0, 1, 2].map(() => ({ ms: Math.round((az() + az() - 1) * 120) })); return { c, T: Q, marca: M, sal, est, E: corre({ T: Q, marca: M, sal, sx, est }) }; });
}
// al cruzarse para ir a su sitio del cambio, quien va detrás cede un poco para no atravesar a nadie. Da los metros que se queda atrás cada equipo; el primero (el propio) nunca cede
function cede(Q, LA, S, N) {
  const n = Q.length, O = Q.map(() => new Float32Array(N + 1)), P = [], ve = Math.round(.9 / PASO);
  // los ratos en que dos van por el mismo carril: salen de una vez, porque ceder no los cambia
  for (let i = 0; i < n; i++) for (let k = 0; k < i; k++) { const a = S[i], b = S[k], c = LA[i], d = LA[k]; let de = -1; for (let j = 0; j <= N + 1; j++) { const x = j <= N && a[j] > C1 && b[j] > C1 && a[j] < META && b[j] < META && c[j] - d[j] < .62 && d[j] - c[j] < .62; if (x && de < 0) de = j; else if (!x && de >= 0) { let ce = false; for (let m = de; m < j && !ce; m++) ce = Math.abs(a[m] - b[m]) < 3.5; if (ce) P.push([i, k, de, j]); de = -1; } } }
  for (let vez = 0; vez < 5; vez++) { const F = Q.map(() => null); let hay = false;
    for (const [i, k, j, b] of P) { let s = 0, mi = 9; for (let m = j; m < b; m++) { const g = S[i][m] - O[i][m] - S[k][m] + O[k][m]; s += g; mi = Math.min(mi, Math.hypot(g, LA[i][m] - LA[k][m])); }
      if (mi < .6) { const y = k === 0 || s <= 0 ? i : k, o = y === i ? k : i; F[y] ??= new Float32Array(N + 1); hay = true; for (let m = j; m < b; m++) { const f = .85 - (S[o][m] - O[o][m] - S[y][m] + O[y][m]); for (let w = Math.max(0, m - 3); w <= Math.min(N, m + 3); w++) F[y][w] = Math.max(F[y][w], f); } } }
    if (!hay) break;
    F.forEach((f, y) => { if (!f) return; const m = new Float32Array(N + 1); for (let w = 0; w <= N; w++) if (f[w]) for (let j = Math.max(0, w - ve); j <= Math.min(N, w + ve); j++) m[j] = Math.max(m[j], f[w] * (.5 + .5 * Math.cos(Math.PI * (w - j) / (ve + 1)))); for (let j = 0; j <= N; j++) O[y][j] += m[j]; }); }
  Q.forEach((q, i) => { for (const c of q.s.C) if (c.tp != null) for (let j = Math.max(0, Math.floor((c.tp - .8) / PASO)); j <= Math.min(N, (c.tp + .8) / PASO); j++) { const d = Math.abs(j * PASO - c.tp); if (d < .8) O[i][j] *= suave((d - .1) / .7); } }); return O;
}
// por dónde va cada equipo. Q: [{c, s: la carrera}]. Da {lat(i, t): metros hacia fuera de la calle 1, sitio[c][i]: dónde espera cada uno (0 dentro), libre[c]: cuándo han cambiado todos, cede(i, t): metros que se queda atrás}
const PASO = .1, HOMBRO = .95, C1 = finCalle(3);
export function calleLibre(Q) {
  const n = Q.length, fin = Math.max(...Q.map(q => q.s.T ?? 400)) + 9, N = Math.ceil(fin / PASO), LA = Q.map(() => new Float32Array(N + 1)), SS = Q.map(() => new Float32Array(N + 1)), x = Q.map(q => ANC * (q.c - 1)), sitio = { 1: Q.map(q => q.c - 1) }, libre = { 1: 0, 2: 0, 3: 0 };
  for (const c of [2, 3]) { const o = Q.map((q, i) => [q.s.paso(400 * c - 200) ?? 1e9, i]).sort((a, b) => a[0] - b[0]); sitio[c] = []; o.forEach(([, i], j) => { sitio[c][i] = j; }); } for (const c of [1, 2, 3]) libre[c] = Math.max(...Q.map(q => q.s.C[c - 1].tp ?? 1e4));
  for (let j = 0; j <= N; j++) { const t = j * PASO, B = Q.map(q => q.s.testigo(t)), K = Q.map(q => q.s.lleva(t)), H = [], cl = B.map((p, i) => x[i] - p[0] * .01);
    for (const i of B.map((_, i) => i).sort((a, b) => cl[a] - cl[b])) { const s = B[i][0], c = K[i] + 1, d = c > 1 && c < 4 ? 400 * c - s : 1e9; if (s <= C1) x[i] = ANC * (Q[i].c - 1); else { const va = d < 75 ? ANC * sitio[c][i] : 0; let m = va; if (d > 28) for (const h of H) { const g = B[h][0] - s, ci = g > 0 ? B[i][1] - B[h][1] : B[h][1] - B[i][1]; if (B[h][0] > C1 - 20 && Math.abs(g) < 1.7 + Math.max(0, ci) * 2) m = Math.max(m, x[h] + HOMBRO); } x[i] += Math.max(-1.1 * PASO, Math.min(1.9 * PASO, m - x[i])); } LA[i][j] = x[i]; SS[i][j] = B[i][0]; H.push(i); } }
  const CE = cede(Q, LA, SS, N), lee = A => (i, t) => { const u = Math.max(0, Math.min(N - 1e-6, t / PASO)), k = Math.floor(u); return A[i][k] + (A[i][k + 1] - A[i][k]) * (u - k); };
  return { sitio, libre, lat: lee(LA), cede: lee(CE) };
}
// un punto de la pista: por su calle o, ya en la calle libre, a lat metros de la 1
export const enCalle = (calle, s, l = 0) => lugar(P4, calle, s, CENTRO + l), enLibre = (s, l = 0) => lugar(P4, 1, s, CENTRO + l), FINCALLE = C1;
