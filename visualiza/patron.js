// Pasos y frecuencia de cada tramo, y seguir el patrón de una carrera ya medida.
import { PRUEBAS, puntos, acumulados } from './carrera.js';

// frecuencia de cada tramo frente a la media de la carrera. Propuesta: sube del 1.er al 2.º o 3.er tramo y luego cae.
// En el 400, un 7,7 % de la más alta a la última: en 350 m con atletas de élite bajó un 7,69 % (doi 10.5114/jhk/185155)
const CAD = { '60 m': [.87, 1, 1.035, 1.04, 1.035, 1.025], '100 m': [.86, 1, 1.04, 1.045, 1.04, 1.03, 1.02, 1.01, .995, .975], '200 m': [.98, 1.04, 1.01, .97], '400 m': [.985, 1.045, 1.04, 1.02, 1, .985, .975, .965], '800 m': [1.02, 1.015, 1, .99, .985, .985, .995, 1.01] };
export const suma = L => L.reduce((a, b) => a + b, 0);
const tramo = (ac, i) => ac[i] - (i ? ac[i - 1] : 0);
export function repartePasos(p, total, ac) {   // pasos de cada tramo que suman el total
  let C = CAD[p]; if (C.length !== ac.length) C = ac.map((_, i) => C[Math.min(C.length - 1, Math.floor(i / ac.length * C.length))]);
  const w = ac.map((_, i) => C[i] * tramo(ac, i)), s = suma(w); return w.map(x => x / s * total);
}
// pasos por segundo de cada tramo. En vallas se cuenta también el paso de la valla, y no sale el tramo final (no se sabe cuántos son)
export const frecuencias = (p, pasos, ac) => pasos.map((n, i) => (n + (PRUEBAS[p].v ? 1 : 0)) / tramo(ac, i));

const num = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return x > 0 && isFinite(x) ? x : null; };
// lee lo que saca Análisis de Carreras («Compartir la carrera» o la copia): una entrada por atleta con tiempos
export function leeCarreras(texto) {
  let j; try { j = JSON.parse(String(texto).replace(/^\ufeff/, '')); } catch { return null; }
  if (!j || j.app !== 'analisis-de-carreras' || !Array.isArray(j.carreras)) return null; const L = [];
  for (const c of j.carreras.slice(0, 3000)) { const Q = c && PRUEBAS[c.prueba]; if (!Q || !Array.isArray(c.P) || !Array.isArray(c.filas)) continue; const P = c.P.map(Number); if (P.some((x, i) => !(x > 0) || (i && x <= P[i - 1])) || P.at(-1) !== Q.D) continue;
    for (const f of c.filas.slice(0, 24)) { if (!f) continue; const t = P.map((_, i) => num((f.t || [])[i])), k = P.length - 1; t[k] = num(f.of) || t[k]; const M = P.map((d, i) => [d, t[i]]).filter(x => x[1]); if (!t[k] || M.length < 2 || M.some((x, i) => i && x[1] <= M[i - 1][1])) continue;
      const ps = P.map((_, i) => num((f.p || [])[i])); L.push({ p: c.prueba, sx: Q.sexo || (c.sx === 'H' || c.sx === 'M' ? c.sx : ''), nom: String(f.n || 'Atleta').slice(0, 60), compe: [c.compe, c.ronda].filter(x => typeof x === 'string' && x).join(', ').slice(0, 90), dia: /^\d{4}-\d\d-\d\d$/.test(c.dia) ? c.dia : '', P, t, ps, T: t[k], conPasos: ps.slice(0, Q.v ? 10 : P.length).filter(Boolean).length }); } }
  return L;
}
// lleva esa carrera a los puntos de la app. Donde no hay medida, el reparto medio estirado para que pase por las que sí hay
export function patron(r, sx, marca) {
  const Q = PRUEBAS[r.p], X = [...puntos(r.p), Q.D], base = acumulados(r.p, sx, r.T, r.p === '800 m' ? 'delante' : 'media'), k = marca / r.T;
  const estira = (B, M) => { const R = M.map(([d, v]) => [d, v / en(X, B, d)]); return X.map((d, i) => { let a = R[0], b = R[0]; for (const q of R) { if (q[0] <= d) a = b = q; else { b = q; break; } } const u = b[0] > a[0] ? Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0]))) : 0; return B[i] * (a[1] + (b[1] - a[1]) * u); }); };
  const ac0 = estira(base, r.P.map((d, i) => [d, r.t[i]]).filter(x => x[1])), ac = ac0.map(t => t * k); ac[ac.length - 1] = marca; let pasos = null;
  if (Q.v) { const n = r.P.length >= 10 && X.slice(0, 10).every((d, i) => d === r.P[i]) ? r.ps.slice(0, 10) : []; if (n.length === 10 && n.every(Boolean)) pasos = n.map(Math.round); }
  else { let a = 0; const M = []; for (let i = 0; i < r.P.length && r.ps[i]; i++) M.push([r.P[i], a += r.ps[i]]); if (M.length > 1 || M[0]?.[0] === Q.D) { const s = estira(acumula(repartePasos(r.p, 100, ac0)), M); pasos = s.map((x, i) => Math.round((x - (i ? s[i - 1] : 0)) * 1e9) / 1e9); } }
  return { ac, pasos };
}
const acumula = L => { let a = 0; return L.map(x => a += x); };
const en = (X, B, d) => { let i = 0; while (i < X.length - 1 && X[i] < d) i++; const x0 = i ? X[i - 1] : 0, y0 = i ? B[i - 1] : 0; return y0 + (B[i] - y0) * (d - x0) / (X[i] - x0); };
