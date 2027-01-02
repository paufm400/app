// Los demás atletas: cada uno corre su propia carrera, con su marca y su estrategia. En el 800, además, se buscan sitio sin chocar.
import { EQUIPOS, eqRival } from './rasgos.js';
import { repartePasos, suma } from './patron.js';
import { PRUEBAS, acumulados, carrera, puntos, ritmoVallas, REC, ANC, nCalles, calles, finCalle, cubierta } from './carrera.js';
export const NIVELES = [['gano', 'Llegas delante'], ['igual', 'Igualada'], ['fuerte', 'Te exigen'], ['mios', 'A mi medida'], ['no', 'Pista vacía']];
export const ESTR = [['rapida', 'Sale fuerte'], ['media', 'Equilibrada'], ['final', 'Buen final']];
// cuánto más lento (+) o más rápido (−) es cada rival que tú, en tanto por uno
const K = { gano: [.0065, .021, .012, .03, .0085, .042, .016], igual: [-.006, .014, .003, .024, -.002, .009, .018], fuerte: [-.021, .006, -.012, .016, -.004, -.03, -.008] };
export const colorRival = (c, mio) => EQUIPOS[eqRival(c, mio)].cam;   // el color de su camiseta. mio: tu camiseta
const r2 = x => Math.round(x * 100) / 100, suave = u => (u = Math.max(0, Math.min(1, u)), u * u * (3 - 2 * u));

// lista de siete rivales, uno por calle libre: {c calle, m marca, e estrategia, n nombre, si corre}
export function propuesta(nivel, calle, T, L = [1, 2, 3, 4, 5, 6, 7, 8]) { return L.filter(c => c !== calle).map((c, i) => ({ c, m: r2(T * (1 + (K[nivel] || K.gano)[i])), e: ['rapida', 'media', 'rapida', 'final', 'media', 'rapida', 'final'][i], n: '', si: 1 })); }

// tiempos de paso de un rival. En el 800 depende de cómo va la carrera: con liebre o en grupo van juntos y se separan después
function pasosDe(o, r, i) {
  const ac = acumulados(o.p, o.sx, r.m, r.e), T = o.ac[o.ac.length - 1]; if (o.p !== '800 m') return ac;
  const X = puntos(o.p), dif = r.m - T;   // i: puesto que ocupa en el grupo
  if (o.est === 'grupo') { const sitio = [-.75, -.42, -.12, .3, .58, .88, 1.16][i], de = dif - Math.max(-1.1, Math.min(3, dif)); return ac.map((t, j) => j === 7 ? r.m : j === 6 ? (o.ac[5] + sitio + de * .75 + r.m) / 2 + (o.ac[6] - (o.ac[5] + T) / 2) : o.ac[j] + sitio * Math.min(1, (j + 1) / 2) + de * X[j] / 800); }
  // con liebre o contigo delante: quien es de tu nivel te sigue y no te pasa hasta el final; quien es bastante mejor, sí
  const li = o.est === 'liebre', de = Math.min(0, dif + (li ? 1.5 : .8)); return ac.map((t, j) => j < 7 && X[j] <= (li ? o.liebre : 600) ? Math.max(t, o.ac[j] + .36 + i * .29 + de * X[j] / 800) : t);
}
// ---------- el puesto en cada paso ----------
// Los demás se adelantan o se retrasan lo justo para que vayas en el puesto que pides en cada paso. Tu ritmo no cambia.
// ac: tus tiempos. B: los de cada rival, [rival][paso]. pide: puesto en cada paso. fijo: sus marcas no se tocan. gusto: quién se adelanta antes (sorteo)
const HUECO = { '800 m': .28, '400 m': .1, '400 m vallas': .1, '200 m': .06 };
export function recoloca(p, ac, B, pide, fijo, gusto) {
  const n = B.length, J = ac.length, g = p === '400 m' && cubierta ? .24 : HUECO[p] || .035, paso = p === '800 m' ? .8 : .35, seg = ac.map((t, j) => t - (j ? ac[j - 1] : 0)), dif = B.map(b => b.map((t, j) => t - ac[j])), lim = B.map(() => []); let antes = new Set();
  for (let j = 0; j < J; j++) { const real = fijo && j === J - 1, nota = i => dif[i][j] + (real ? 0 : (gusto ? gusto[i] * g * 8 : 0) - (antes.has(i) ? g * 5 : 0)), O = B.map((_, i) => i).sort((a, b) => nota(a) - nota(b)), k = Math.max(0, Math.min(n, pide[j] - 1));
    O.forEach((i, q) => { lim[i][j] = real ? [dif[i][j], dif[i][j]] : q < k ? [-1e9, -g * (1 + paso * (k - 1 - q))] : [g * (1 + paso * (q - k)), 1e9]; }); antes = new Set(O.slice(0, k)); }
  return B.map((b, i) => { const L = seg.map((s, j) => (p === '800 m' ? .12 : .07) * s + Math.abs(dif[i][j] - (j ? dif[i][j - 1] : 0))), I = []; I[J - 1] = lim[i][J - 1];   // L: lo que se puede ganar o perder en un tramo sin correr de forma rara
    for (let j = J - 2; j >= 0; j--) { const [a, z] = I[j + 1], lo = a - L[j + 1], hi = z + L[j + 1], [x, y] = lim[i][j]; I[j] = x > hi ? [hi, hi] : y < lo ? [lo, lo] : [Math.max(lo, x), Math.min(hi, y)]; }
    let d = 0; return ac.map((t, j) => { const lo = d - L[j], hi = d + L[j]; d = Math.max(lo, Math.min(hi, Math.max(I[j][0], Math.min(I[j][1], dif[i][j])))); return t + d; }); });
}
// una carrera con sorpresas: sales de tu puesto previsto y te adelantan o adelantas por el camino. El de la meta es el previsto, salvo con meta = true
export function sortea(prev, n, meta, az = Math.random) {
  const J = prev.length, mucho = J < 9 ? .6 : .4, tope = Math.min(n, 4); let w = 0, pu;
  do { w = Math.round((az() - .5) * 4); pu = prev.map((b, j) => { if (j && az() < mucho) w += (az() < .5 ? -1 : 1) * (1 + Math.floor(az() * (J < 9 ? 3 : 2))); w = Math.max(-tope, Math.min(tope, w)); return j === J - 1 && !meta ? b : Math.max(1, Math.min(n + 1, b + w)); }); } while (n > 1 && pu.filter((q, j) => j && q !== pu[j - 1]).length < 2);
  return { pu, gusto: Array.from({ length: n }, () => az() - .5) };
}
// 400 en pista cubierta: cada rival cambia de ritmo sin plan, distinto en cada salida. El de la calle más baja, del todo al azar: también su marca, salvo que la hayas puesto tú
export const hayVaiven = p => p === '400 m' && cubierta, sorteaRitmos = (n, J, az = Math.random) => Array.from({ length: n }, () => ({ f: Array.from({ length: J }, () => az() * 2 - 1), m: az() }));
const LIBRE = { gano: [.003, .035], igual: [-.018, .022], fuerte: [-.03, .015] };
function cambiaRitmo(ac, v, T, nivel) {
  const w = nivel ? .06 : .035, R = nivel && LIBRE[nivel], fin = R ? r2(T * (1 + R[0] + (R[1] - R[0]) * v.m)) : ac[ac.length - 1];
  const S = ac.map((t, j) => (t - (j ? ac[j - 1] : 0)) * (1 + v.f[j] * w * (j > 1 ? 1 : j ? .4 : .2))), k = fin / suma(S); let t = 0; return S.map((s, j) => (t += s * k, j === S.length - 1 ? fin : t));
}
export function campo(o) {
  if (!o.rivales) return []; const T = o.ac[o.ac.length - 1], Q = PRUEBAS[o.p], L = o.nivel === 'mios' && o.rl ? o.rl.filter(r => r.si && r.c !== o.calle && calles(o.p).includes(r.c)) : propuesta(o.nivel, o.calle, T, calles(o.p));
  if (o.p === '800 m' && o.est === 'liebre' && L.length === nCalles(o.p) - 1) L.pop();   // la liebre necesita una calle
  const V = { rapida: 0, media: 1, final: 2 }, O = [...L].sort((a, b) => (o.est === 'grupo' ? V[a.e] - V[b.e] : 0) || a.m - b.m);
  const tot = Q.v ? 0 : typeof o.pasos === 'number' ? o.pasos : suma(o.pasos);
  let B = L.map(r => r.ac ? r.ac : pasosDe(o, r, O.indexOf(r)));   // ac: los tiempos medidos de quien corre en una carrera recreada
  if (o.vaiven) B = B.map((ac, i) => o.vaiven[i] && !L[i].ac ? cambiaRitmo(ac, o.vaiven[i], T, i ? null : o.nivel) : ac);
  if (o.pu && o.pu.some(Boolean) && L.length) { const pr = puestos(o.ac, B.map(ac => ({ C: { ac } }))); B = recoloca(o.p, o.ac, B, pr.map((q, j) => o.pu[j] || q.pu), o.nivel === 'mios' && !(o.azar && o.metaAzar), o.gusto); }
  return L.map((r, z) => { const i = r.c - 1, ac = B[z]; r = { ...r, m: ac[ac.length - 1] }; return { ...r, C: carrera({ ...o, ac, pasos: r.pasos ? r.pasos : Q.v ? ritmoVallas(o.p, o.sx, r.m) : repartePasos(o.p, tot * (1 + (i % 3 - 1) * .02), ac), pie: i % 2 ? 'I' : 'D' }) }; });
}

// la liebre va atada a tu ritmo: metros que te saca y metros hacia fuera, según los que llevas
const ent = (P, x) => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < x) i++; const [a, b] = [P[i], P[i + 1]]; return a[1] + (b[1] - a[1]) * suave((x - a[0]) / (b[0] - a[0])); };
export const liebre = (L, d) => ({ d: Math.max(0, d + ent([[0, 0], [130, 2.6], [L - 30, 2.5], [L + 25, 1.2], [L + 90, -9], [L + 200, -60]], d) * suave(d / 60)), l: ent([[L - 45, 0], [L - 5, 2.4]], d), hay: d < L + 195 });

// 800 m: metros hacia fuera de cada atleta en cada momento. Quien va por dentro tiene el sitio; quien llega por detrás pasa por fuera.
const PASO = .05, HOMBRO = .95;
export function sitios(CC, calles, lie) {   // CC: carreras, la primera la tuya. lie: {L, c} si hay liebre, que es la última
  const C1 = finCalle(CC[0].D === 400 ? 2 : 1), F = Math.max(...CC.map(c => c.T)) + 7, N = Math.ceil(F / PASO), cal = lie ? [...calles, lie.c] : calles, n = cal.length, S = cal.map(() => new Float32Array(N + 1)), x = cal.map(c => ANC * (c - 1));
  for (let k = 0; k <= N; k++) { const P = CC.map(c => c.en(k * PASO)), quiere = cal.map(() => 0); if (lie) { const q = liebre(lie.L, P[0][0]); P.push([q.hay ? q.d : -99, P[0][1]]); quiere[n - 1] = q.l; }
    const B = P.map((p, i) => ANC * (cal[i] - 1) * (1 - suave((p[0] - C1) / REC))), H = [], cl = P.map((p, i) => x[i] - p[0] * .01);
    for (const i of P.map((_, i) => i).sort((a, b) => cl[a] - cl[b])) { let m = B[i] + quiere[i];
      if (P[i][0] > C1) for (const j of H) { const g = P[j][0] - P[i][0], cierra = g > 0 ? P[i][1] - P[j][1] : P[j][1] - P[i][1]; if (Math.abs(g) < 1.7 + Math.max(0, cierra) * 2) m = Math.max(m, x[j] + HOMBRO); }
      x[i] = P[i][0] > C1 ? Math.max(B[i], x[i] + Math.max(-1.1 * PASO, Math.min(1.7 * PASO, m - x[i]))) : B[i]; S[i][k] = x[i] - B[i]; H.push(i); } }
  return (i, t) => { const u = Math.max(0, Math.min(N - 1e-6, t / PASO)), k = Math.floor(u); return S[i][k] + (S[i][k + 1] - S[i][k]) * (u - k); };
}

// en qué puesto vas en cada paso y a cuánto de quien va delante (o cuánto sacas a quien te sigue)
export function puestos(ac, R) { return ac.map((t, j) => { const O = R.map(r => r.C.ac[j]).sort((a, b) => a - b), pu = 1 + O.filter(q => q < t - .0049).length; return { pu, dif: O.length ? t - O[0] : 0 }; }); }
export const llegada = (C, R, calle) => [{ yo: 1, c: calle, T: C.T }, ...R.map(r => ({ c: r.c, n: r.n, T: r.C.T }))].sort((a, b) => a.T - b.T);
