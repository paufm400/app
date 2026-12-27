// Los demás atletas: cada uno corre su propia carrera, con su marca y su estrategia. En el 800, además, se buscan sitio sin chocar.
import { repartePasos, suma } from './patron.js';
import { PRUEBAS, acumulados, carrera, puntos, ritmoVallas, REC, RI } from './carrera.js';
export const NIVELES = [['gano', 'Llegas delante'], ['igual', 'Igualada'], ['fuerte', 'Te exigen'], ['mios', 'A mi medida'], ['no', 'Pista vacía']];
export const ESTR = [['rapida', 'Sale fuerte'], ['media', 'Equilibrada'], ['final', 'Buen final']];
// cuánto más lento (+) o más rápido (−) es cada rival que tú, en tanto por uno
const K = { gano: [.0065, .021, .012, .03, .0085, .042, .016], igual: [-.006, .014, .003, .024, -.002, .009, .018], fuerte: [-.021, .006, -.012, .016, -.004, -.03, -.008] };
const COL = ['#e8503a', '#ffffff', '#23a57f', '#ff9a3c', '#1d2338', '#f07fb0', '#8a4fd0', '#6ec3ff'];
export const colorRival = (c, mio) => COL[c - 1].toLowerCase() === String(mio).toLowerCase() ? '#ffd23f' : COL[c - 1];
const r2 = x => Math.round(x * 100) / 100, suave = u => (u = Math.max(0, Math.min(1, u)), u * u * (3 - 2 * u));

// lista de siete rivales, uno por calle libre: {c calle, m marca, e estrategia, n nombre, si corre}
export function propuesta(nivel, calle, T) { return [1, 2, 3, 4, 5, 6, 7, 8].filter(c => c !== calle).map((c, i) => ({ c, m: r2(T * (1 + (K[nivel] || K.gano)[i])), e: ['rapida', 'media', 'rapida', 'final', 'media', 'rapida', 'final'][i], n: '', si: 1 })); }

// tiempos de paso de un rival. En el 800 depende de cómo va la carrera: con liebre o en grupo van juntos y se separan después
function pasosDe(o, r, i) {
  const ac = acumulados(o.p, o.sx, r.m, r.e), T = o.ac[o.ac.length - 1]; if (o.p !== '800 m') return ac;
  const X = puntos(o.p), dif = r.m - T;   // i: puesto que ocupa en el grupo
  if (o.est === 'grupo') { const sitio = [-.75, -.42, -.12, .3, .58, .88, 1.16][i], de = dif - Math.max(-1.1, Math.min(3, dif)); return ac.map((t, j) => j === 7 ? r.m : j === 6 ? (o.ac[5] + sitio + de * .75 + r.m) / 2 + (o.ac[6] - (o.ac[5] + T) / 2) : o.ac[j] + sitio * Math.min(1, (j + 1) / 2) + de * X[j] / 800); }
  // con liebre o contigo delante: quien es de tu nivel te sigue y no te pasa hasta el final; quien es bastante mejor, sí
  const li = o.est === 'liebre', de = Math.min(0, dif + (li ? 1.5 : .8)); return ac.map((t, j) => j < 7 && X[j] <= (li ? o.liebre : 600) ? Math.max(t, o.ac[j] + .36 + i * .29 + de * X[j] / 800) : t);
}
export function campo(o) {
  if (!o.rivales) return []; const T = o.ac[o.ac.length - 1], Q = PRUEBAS[o.p], L = o.nivel === 'mios' && o.rl ? o.rl.filter(r => r.si && r.c !== o.calle) : propuesta(o.nivel, o.calle, T);
  if (o.p === '800 m' && o.est === 'liebre' && L.length === 7) L.pop();   // la liebre necesita una calle
  const V = { rapida: 0, media: 1, final: 2 }, O = [...L].sort((a, b) => (o.est === 'grupo' ? V[a.e] - V[b.e] : 0) || a.m - b.m);
  const tot = Q.v ? 0 : typeof o.pasos === 'number' ? o.pasos : suma(o.pasos);
  return L.map(r => { const i = r.c - 1, ac = pasosDe(o, r, O.indexOf(r)); return { ...r, C: carrera({ ...o, ac, pasos: Q.v ? ritmoVallas(o.p, o.sx, r.m) : repartePasos(o.p, tot * (1 + (i % 3 - 1) * .02), ac), pie: i % 2 ? 'I' : 'D' }) }; });
}

// la liebre va atada a tu ritmo: metros que te saca y metros hacia fuera, según los que llevas
const ent = (P, x) => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < x) i++; const [a, b] = [P[i], P[i + 1]]; return a[1] + (b[1] - a[1]) * suave((x - a[0]) / (b[0] - a[0])); };
export const liebre = (L, d) => ({ d: Math.max(0, d + ent([[0, 0], [130, 2.6], [L - 30, 2.5], [L + 25, 1.2], [L + 90, -9], [L + 200, -60]], d) * suave(d / 60)), l: ent([[L - 45, 0], [L - 5, 2.4]], d), hay: d < L + 195 });

// 800 m: metros hacia fuera de cada atleta en cada momento. Quien va por dentro tiene el sitio; quien llega por detrás pasa por fuera.
const PASO = .05, HOMBRO = .95, C1 = Math.PI * (RI + .3);
export function sitios(CC, calles, lie) {   // CC: carreras, la primera la tuya. lie: {L, c} si hay liebre, que es la última
  const F = Math.max(...CC.map(c => c.T)) + 7, N = Math.ceil(F / PASO), cal = lie ? [...calles, lie.c] : calles, n = cal.length, S = cal.map(() => new Float32Array(N + 1)), x = cal.map(c => 1.22 * (c - 1));
  for (let k = 0; k <= N; k++) { const P = CC.map(c => c.en(k * PASO)), quiere = cal.map(() => 0); if (lie) { const q = liebre(lie.L, P[0][0]); P.push([q.hay ? q.d : -99, P[0][1]]); quiere[n - 1] = q.l; }
    const B = P.map((p, i) => 1.22 * (cal[i] - 1) * (1 - suave((p[0] - C1) / REC))), H = [], cl = P.map((p, i) => x[i] - p[0] * .01);
    for (const i of P.map((_, i) => i).sort((a, b) => cl[a] - cl[b])) { let m = B[i] + quiere[i];
      if (P[i][0] > C1) for (const j of H) { const g = P[j][0] - P[i][0], cierra = g > 0 ? P[i][1] - P[j][1] : P[j][1] - P[i][1]; if (Math.abs(g) < 1.7 + Math.max(0, cierra) * 2) m = Math.max(m, x[j] + HOMBRO); }
      x[i] = P[i][0] > C1 ? Math.max(B[i], x[i] + Math.max(-1.1 * PASO, Math.min(1.7 * PASO, m - x[i]))) : B[i]; S[i][k] = x[i] - B[i]; H.push(i); } }
  return (i, t) => { const u = Math.max(0, Math.min(N - 1e-6, t / PASO)), k = Math.floor(u); return S[i][k] + (S[i][k + 1] - S[i][k]) * (u - k); };
}

// en qué puesto vas en cada paso y a cuánto de quien va delante (o cuánto sacas a quien te sigue)
export function puestos(ac, R) { return ac.map((t, j) => { const O = R.map(r => r.C.ac[j]).sort((a, b) => a - b), pu = 1 + O.filter(q => q < t - .0049).length; return { pu, dif: O.length ? t - O[0] : 0 }; }); }
export const llegada = (C, R, calle) => [{ yo: 1, c: calle, T: C.T }, ...R.map(r => ({ c: r.c, n: r.n, T: r.C.T }))].sort((a, b) => a.T - b.T);
