// Visualiza tu carrera · de la marca y la estrategia a la carrera entera: dónde está el atleta en cada instante, a qué velocidad y cuándo apoya cada pie.
import { BASE } from './base.js';
import { repartePasos } from './patron.js';

export const PRUEBAS = {
  '60 m': { D: 60, recta: 1, tacos: 1, cub: 1, obj: { H: 7, M: 7.8 }, pasos: { H: 30, M: 32.5 } },
  '100 m': { D: 100, recta: 1, tacos: 1, obj: { H: 11, M: 12.2 }, pasos: { H: 47, M: 51 } },
  '200 m': { D: 200, tacos: 1, obj: { H: 22, M: 24.8 }, pasos: { H: 92, M: 100 } },
  '400 m': { D: 400, tacos: 1, obj: { H: 48.5, M: 55 }, pasos: { H: 190, M: 206 } },
  '800 m': { D: 800, tacos: 0, obj: { H: 112, M: 128 }, pasos: { H: 385, M: 425 } },
  '400 m vallas': { D: 400, tacos: 1, obj: { H: 53, M: 60 }, v: { d1: 45, dv: 35, h: { H: .914, M: .762 }, bat: { H: 2.1, M: 1.95 }, cai: { H: 1.25, M: 1.1 } } },
  '110 m vallas': { D: 110, recta: 1, tacos: 1, sexo: 'H', obj: { H: 14.5 }, v: { d1: 13.72, dv: 9.14, h: { H: 1.067 }, bat: { H: 2.15 }, cai: { H: 1.35 } } },
  '100 m vallas': { D: 100, recta: 1, tacos: 1, sexo: 'M', obj: { M: 14 }, v: { d1: 13, dv: 8.5, h: { M: .838 }, bat: { M: 2 }, cai: { M: 1.05 } } },
};
Object.defineProperty(PRUEBAS, '4×400 m', { value: { D: 1600, tacos: 1, relevo: 1 } });   // no se lista con las demás: se usa en la parte del relevo
export const REAC = .17;
export const ESTRATEGIAS = {
  '100 m': [['media', 'Equilibrada', 'El reparto medio de tu franja de marca.'], ['rapida', 'Buena salida', 'Ganas al principio y aguantas al final.'], ['final', 'Buen final', 'Sales sin prisa y mantienes más velocidad al final.']],
  '400 m': [['media', 'Equilibrada', 'El reparto medio de tu franja de marca.'], ['rapida', 'Perfil 200–400', 'Pasas más rápido por el 200 y aguantas.'], ['final', 'Perfil 400–800', 'Pasas con más calma y caes menos al final.']],
  '400 m vallas': [['media', 'Equilibrada', 'El reparto medio de tu franja de marca.'], ['rapida', 'Perfil de velocidad', 'Más rápido hasta la mitad y más caída al final.'], ['final', 'Perfil de resistencia', 'Más calma al principio y mejor final.']],
  '800 m': [['liebre', 'Con liebre', 'Vas justo detrás hasta que se aparta. Después, a mantener.'], ['delante', 'Delante, a tu ritmo', 'Sin liebre: marcas tú el paso desde la calle 1.'], ['grupo', 'Detrás del grupo', 'Carrera lenta: esperas y cambias en los últimos 200 m.']],
};
ESTRATEGIAS['200 m'] = ESTRATEGIAS['100 m']; ESTRATEGIAS['60 m'] = ESTRATEGIAS['110 m vallas'] = ESTRATEGIAS['100 m vallas'] = ESTRATEGIAS['100 m'];

// 800 m: no hay parciales en la base de datos. Reparto propuesto por cada 100 m (% de la marca), para que lo ajuste el entrenador:
// con liebre y delante, el primer 200 es el más rápido y se va cayendo; en grupo, al revés.
const R800 = { liebre: [12.25, 11.8, 12.2, 12.4, 12.6, 12.75, 12.95, 13.05], delante: [12.2, 11.65, 12.35, 12.55, 12.75, 12.85, 12.9, 12.75], grupo: [12.85, 12.45, 12.85, 13, 12.7, 12.35, 11.9, 11.9],
  rapida: [12, 11.5, 12.2, 12.5, 12.8, 13, 13.05, 12.95], final: [12.4, 11.95, 12.5, 12.6, 12.7, 12.75, 12.6, 12.5] };   // las dos últimas, para los rivales

// puntos de paso de la prueba (m), sin la meta. En vallas, el apoyo tras cada valla
export const puntos = p => p === '800 m' ? [100, 200, 300, 400, 500, 600, 700] : BASE[p].P;
export const nombreTramo = (p, i) => { const P = puntos(p); if (PRUEBAS[p].v) return i === 0 ? 'Salida–V1' : i === P.length ? 'V10–meta' : 'V' + i + '–V' + (i + 1); return (i ? P[i - 1] : 0) + '–' + (i < P.length ? P[i] : PRUEBAS[p].D); };

// tiempo acumulado en cada punto y en la meta, con la marca y la estrategia
export function acumulados(p, sx, marca, est) {
  if (p === '800 m') { const R = R800[est] || R800.delante; let a = 0; const s = R.reduce((x, y) => x + y, 0); return R.map(x => (a += x) / s * marca); }
  // la franja más lenta de 100 m va irregular (pocas carreras): se usa el reparto de la anterior
  const E = BASE[p][sx], m = p === '100 m' ? E.m.slice(0, -1) : E.m; let i = m.findIndex(x => x >= marca); if (i < 0) i = m.length - 1;
  const j = Math.max(0, i - 1), u = i === j ? 0 : Math.max(0, Math.min(1, (marca - m[j]) / (m[i] - m[j]))), k = est === 'rapida' ? -1 : est === 'final' ? 1 : 0;
  const f = (M, n) => M[j][n] * (1 - u) + M[i][n] * u;
  return [...puntos(p).map((_, n) => (f(E.F, n) + k * f(E.S, n)) / 1e4 * marca), marca];
}

// interpolación cúbica monótona (Fritsch–Carlson): pasa por todos los puntos sin inventar frenazos
function cubica(X, Y, m0) {
  const n = X.length, h = [], s = [], m = Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = X[i + 1] - X[i]; s[i] = (Y[i + 1] - Y[i]) / h[i]; }
  m[0] = m0 ?? s[0]; m[n - 1] = s[n - 2];
  for (let i = 1; i < n - 1; i++) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = s[i - 1] * s[i] <= 0 ? 0 : (a + b) / (a / s[i - 1] + b / s[i]); }
  return x => { let a = 0, b = n - 1; while (b - a > 1) { const c = (a + b) >> 1; X[c] <= x ? a = c : b = c; }
    const u = (x - X[a]) / h[a], u2 = u * u, u3 = u2 * u;
    return [(2 * u3 - 3 * u2 + 1) * Y[a] + (u3 - 2 * u2 + u) * h[a] * m[a] + (3 * u2 - 2 * u3) * Y[a + 1] + (u3 - u2) * h[a] * m[a + 1],
      ((6 * u2 - 6 * u) * Y[a] + (6 * u - 6 * u2) * Y[a + 1]) / h[a] + (3 * u2 - 4 * u + 1) * m[a] + (3 * u2 - 2 * u) * m[a + 1]]; };
}

export function ritmoVallas(p, sx, marca) {   // pasos: a la 1.ª valla y en cada uno de los nueve intervalos (propuesta, se cambia)
  if (p !== '400 m vallas') return [8, ...Array(9).fill(3)];
  const T = sx === 'H' ? [[49, 13, 21], [52, 14, 21], [56, 15, 22], [999, 16, 23]] : [[56, 15, 23], [60, 16, 23], [66, 17, 24], [999, 18, 25]], [, r, a] = T.find(x => marca <= x[0]);
  return [a, ...Array(5).fill(r), ...Array(4).fill(r + 1)];
}

// la carrera entera. o: {p, sx, ac: tiempos acumulados, pasos: total, pasos de cada tramo o, en vallas, los de cada intervalo, pie: 'I'|'D' (el del primer apoyo)}
export function carrera(o) {
  const Q = PRUEBAS[o.p], D = Q.D, T = o.ac[o.ac.length - 1], V = Q.v, cai = V ? V.cai[o.sx] : 0, bat = V ? V.bat[o.sx] : 0;
  const PD = [...puntos(o.p).map(x => x + cai), D], tau = Q.tacos ? 1.25 : .9;
  const X = [0, REAC], Y = [0, 1e-6], T1 = o.ac[0] - REAC, V1 = PD[0] / (T1 - tau * (1 - Math.exp(-T1 / tau)));
  for (const u of [.2, .45, .8, 1.25, 1.8, 2.5, 3.4, 4.6, 6.2]) if (u < T1 * .82) { X.push(REAC + u); Y.push(V1 * (u - tau * (1 - Math.exp(-u / tau)))); }
  PD.forEach((d, i) => { X.push(o.ac[i]); Y.push(d); });
  const f = cubica(X, Y, 0), vf = f(T)[1];
  const en = t => t <= REAC ? [0, 0] : t >= T ? [D + vf * 1.7 * (1 - Math.exp(-(t - T) / 1.7)), vf * Math.exp(-(t - T) / 1.7)] : f(t);
  const cuando = d => { let a = 0, b = T; for (let i = 0; i < 34; i++) { const c = (a + b) / 2; en(c)[0] < d ? a = c : b = c; } return (a + b) / 2; };
  // apoyos: distancia de cada uno
  const L = [], Vs = [], abre = s => 1 - .58 * Math.exp(-s / 11);
  const reparte = (d0, d1, n, ini) => { if (!ini) { for (let k = 1; k <= n; k++) L.push(d0 + (d1 - d0) * k / n); return; }
    const N = Math.ceil((d1 - d0) * 30), h = (d1 - d0) / N; let s = 0; for (let i = 0; i < N; i++) s += h / abre((i + .5) * h); let a = 0, k = 1; for (let i = 0; i < N; i++) { a += h / abre((i + .5) * h) / s * n; while (k <= n && a >= k - 1e-9) { L.push(d0 + (i + 1) * h); k++; } } while (k++ <= n) L.push(d1); };
  if (V) { const R = o.pasos; let d = 0;
    for (let i = 0; i < 10; i++) { const H = V.d1 + i * V.dv; reparte(d, H - bat, R[i], i === 0); Vs.push({ d: H, k: L.length - 1 }); d = H + cai; L.push(d); }
    const z = (V.dv - bat - cai) / R[9] * (o.p === '400 m vallas' ? 1.03 : 1.12); for (let x = d + z; x < D + 14; x += z) L.push(x);
  } else { // los pasos acumulados pasan justo por los de cada tramo; cada apoyo cae cuando se completa un paso
    const R = typeof o.pasos === 'number' ? repartePasos(o.p, o.pasos, o.ac) : o.pasos; let a = 0; const N = cubica([REAC, ...o.ac], [0, ...R.map(x => a += x)], R[0] / (o.ac[0] - REAC) * .9);
    for (let k = 1; k <= a + 1e-6; k++) { let x = REAC, y = T; for (let i = 0; i < 30; i++) { const c = (x + y) / 2; N(c)[0] < k ? x = c : y = c; } L.push(k > a - 1e-6 ? D : en((x + y) / 2)[0]); }
    const z = D / a * 1.02; for (let x = Math.max(D, L[L.length - 1] + z); x < D + 14; x += z) if (x > D) L.push(x); }
  const t0 = REAC + .12, A = L.map((d, i) => ({ d, t: d >= D ? T + Math.max(0, -1.7 * Math.log(Math.max(.02, 1 - (d - D) / (vf * 1.7)))) : Math.max(cuando(d), t0 + i * .02), pie: (i % 2 === 0) === (o.pie === 'D') ? 'D' : 'I' }));
  Vs.forEach(v => { v.t0 = A[v.k].t; v.t1 = A[v.k + 1].t; v.ataca = A[v.k].pie === 'D' ? 'I' : 'D'; });
  let ult = 0;   // fase: número de apoyo con decimales (0 = de los tacos al primer apoyo)
  const fase = t => { if (t <= REAC) return 0; if (ult >= A.length || (ult && A[ult - 1].t > t)) ult = 0; while (ult < A.length && A[ult].t <= t) ult++; const a = ult ? A[ult - 1].t : REAC, b = ult < A.length ? A[ult].t : a + .4; return ult + Math.min(.999, (t - a) / (b - a)); };
  const valla = t => { for (const v of Vs) if (t >= v.t0 && t <= v.t1) return [(t - v.t0) / (v.t1 - v.t0), v]; return null; };
  // la valla que se tiene entre pies, contada en pasos desde el apoyo de ataque (0) a la caída (1) y el paso siguiente
  const vuelo = f => { for (const v of Vs) { const z = f - v.k - 1; if (z > -.1 && z < 1.7) return [z, v]; } return null; }, largo = n => n < 1 || n >= L.length ? L[0] || null : L[n] - L[n - 1];
  return { D, T, en, cuando, vuelo, largo, apoyos: A, nAp: A.filter(a => a.d <= D + .01).length, fase, valla, vallas: Vs, vf, ac: o.ac, PD };
}

// ---------- la pista: 8 calles, radio interior de 36,5 m y rectas de 84,39 m. x a lo largo de la recta de meta, y hacia el centro ----------
// Dos pistas: la de 400 m al aire libre y la de 200 m cubierta, con las curvas en cuesta. usaPista cambia estas medidas para toda la app
export const OVALOS = { 400: { RI: 36.5, REC: 84.39, ANC: 1.22, N: 8, pel: 0 }, 200: { RI: 17.2, REC: 100 - Math.PI * 17.5, ANC: 1, N: 6, pel: Math.tan(10 * Math.PI / 180) } };
export let RI = 36.5, REC = 84.39, ANC = 1.22, META = REC / 2, NCAL = 8, PEL = 0, cubierta = false;
export function usaPista(k) { const O = OVALOS[k]; RI = O.RI; REC = O.REC; ANC = O.ANC; META = REC / 2; NCAL = O.N; PEL = O.pel; cubierta = +k === 200; }
export const RECTA60 = { x: 27, anc: 1.22 };   // la recta de 60 m, por el centro de la pista cubierta: x de la meta
// por qué calles se corre: en el 400 de pista cubierta, de la 3 a la 6
export const calles = p => Array.from({ length: nCalles(p) }, (_, i) => i + 1).filter(c => c > 2 || !(p === '400 m' && cubierta)), aCalle = (p, c) => { const L = calles(p); return Math.max(L[0], Math.min(L[L.length - 1], c)); };
export const nCalles = p => cubierta && !PRUEBAS[p].recta ? NCAL : 8, enCubierta = q => ['60 m', '200 m', '400 m', '800 m'].includes(q);
// curvas que se corren por la calle propia antes de ir a la cuerda (0: toda la carrera por su calle)
export const curvasCalle = p => p === '800 m' ? 1 : p === '4×400 m' ? 3 : p === '400 m' && cubierta ? 2 : 0, finCalle = nb => nb * Math.PI * (RI + .3) + (nb - 1) * REC;
const rMed = n => RI + (n === 1 ? .3 : ANC * (n - 1) + .2), rVe = n => RI + ANC * (n - 1) + ANC * .426;
// altura del suelo de la pista: 0 al aire libre; en la cubierta, la cuesta de las curvas
export function alto(x, y) { if (!PEL) return 0; const e = Math.max(0, Math.abs(x) - META), r = Math.hypot(e, y) - RI, u = Math.max(0, Math.min(1, (Math.abs(x) - META + 13) / 16)); return PEL * Math.max(0, Math.min(NCAL * ANC + .3, r)) * u * u * (3 - 2 * u); }
export function sitio(d, rm, r) {   // d metros por delante de la meta, por una cuerda de radio rm; se dibuja con radio r
  const C = Math.PI * rm, W = 2 * C + 2 * REC; d = ((d % W) + W) % W;
  if (d < C) { const a = -Math.PI / 2 + d / rm; return [META + r * Math.cos(a), r * Math.sin(a), a + Math.PI / 2, 1]; }
  d -= C; if (d < REC) return [META - d, r, Math.PI, 0];
  d -= REC; if (d < C) { const a = Math.PI / 2 + d / rm; return [-META + r * Math.cos(a), r * Math.sin(a), a + Math.PI / 2, 1]; }
  return [-META + d - C, -r, 2 * Math.PI, 0];
}
// del borde de dentro de la calle al centro, contado desde donde va el atleta; y ancho de la calle
export const centroCalle = p => PRUEBAS[p].recta && cubierta ? [0, RECTA60.anc] : [ANC / 2 - ANC * .426, ANC];
export function lugar(p, calle, s, lado = 0) {   // [x, y, rumbo, curva] del atleta que lleva s metros. lado: metros hacia fuera
  const Q = PRUEBAS[p], rm = rMed(calle), r = rVe(calle) + lado, nb = curvasCalle(p);
  if (Q.recta) return cubierta ? [RECTA60.x - Q.D + s, (4.5 - calle) * RECTA60.anc - lado, 0, 0] : [META - Q.D + s, -r, 0, 0];
  if (!nb) return sitio(2 * Math.PI * rm + 2 * REC - (Q.D - s), rm, r);
  const comp = nb * Math.PI * (rm - rMed(1)), C1 = finCalle(nb), sg = nb % 2 ? 1 : -1;   // compensación: sus curvas por la calle
  if (s < C1) return sitio(s + comp, rm, r);
  const u = Math.min(1, (s - C1) / REC), g = u * u * (3 - 2 * u), q = sitio(s, rMed(1), rVe(1) + lado);
  if (u < 1) { q[1] += sg * (rVe(calle) - rVe(1)) * (1 - g); q[2] += Math.atan((rVe(calle) - rVe(1)) * 6 * u * (1 - u) / REC); }
  return q;
}
