/* Carga de cada sesión (plan 07) · módulo compartido por la app del atleta y la del entrenador, para que las dos vean lo mismo.
   - RPE de la sesión: la media del RPE de sus partes según sus minutos (fuerza 6 y carrera 7, 45' cada una → 6,5). La rehabilitación no lleva RPE.
   - UC sentidas: minutos × RPE de cada parte, sumados, × su factor (UC hechas ÷ minutos × RPE de sus 6 semanas anteriores a esta;
     hace falta haber registrado en 2 de ellas). Se comparan con las UC programadas de esas mismas partes.
   - Carga interna alta: de sus últimas 5 sesiones, N (3; de 2 a 5) salen más de un 10 % más duras de lo previsto.
   Una parte: {b: la parte del plan (uc; rpe:false en la rehabilitación), r: lo que marcó ({h:1, min, rpe} o {h:0}) o null}. */
(function (G) {
const num = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : 0; };
const addD = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const lunes = s => addD(s, -((new Date(s + 'T12:00:00Z').getUTCDay() + 6) % 7));
const DIF = 0.1, DE = 5, MIRA = 21;   // ±10 %: como estaba previsto · las 5 últimas · en las 3 últimas semanas
// minutos × RPE de una parte (0 si no la hizo, si no apuntó minutos o RPE, o si es rehabilitación)
function mr(p) { const r = p && p.r, b = (p && p.b) || {};
  if (!r || +r.h !== 1 || b.rpe === false || r.rpe == null || r.rpe === '') return 0;
  const m = num(r.min); return m > 0 ? m * num(r.rpe) : 0; }
// una sesión: UC del día, minutos × RPE, RPE de la sesión, UC programadas de lo comparable, UC sentidas y la diferencia
function sesion(partes, fa) {
  let prog = 0, m = 0, min = 0, uc = 0; const det = [];
  for (const p of partes || []) { const u = num(p.b && p.b.uc); prog += u; const x = mr(p);
    if (x > 0) { m += x; min += num(p.r.min); uc += u; det.push({ b: p.b, rpe: num(p.r.rpe), min: num(p.r.min) }); } }
  const sent = fa && m > 0 ? m * fa : null;
  return { prog, mr: m, min, rpe: min > 0 ? m / min : null, uc, sent, dif: sent != null && uc > 0 ? sent / uc - 1 : null, det };
}
// factor de cada atleta (no usa la semana en curso, para que una semana rara se note). partesDe(iso) → partes del día ([] si no hay plan).
function factor(hoy, partesDe) {
  const lh = lunes(hoy); let uc = 0, m = 0; const sems = new Set();
  for (let i = 1; i <= 6; i++) { const l = addD(lh, -7 * i);
    for (let d = 0; d < 7; d++) for (const p of partesDe(addD(l, d)) || []) { const x = mr(p); if (x > 0) { uc += num(p.b && p.b.uc); m += x; sems.add(l); } } }
  return sems.size >= 2 && m > 0 && uc > 0 ? uc / m : null;
}
// carga interna alta: las últimas 5 sesiones comparables hasta hoy (la de hoy, solo si ya la ha cerrado). cerrada(iso) → true si terminó la sesión.
function alta(hoy, partesDe, cerrada, fa, umbral) {
  if (!fa) return null;
  const u = Math.min(5, Math.max(2, Math.round(num(umbral) || 3))), L = [];
  for (let i = 0; i < MIRA && L.length < DE; i++) { const iso = addD(hoy, -i);
    if (i === 0 && !(cerrada && cerrada(iso))) continue;
    const s = sesion(partesDe(iso) || [], fa); if (s.dif != null) L.push({ dia: iso, dif: s.dif, rpe: s.rpe }); }
  const duras = L.filter(x => x.dif > DIF).reverse();
  return { u, de: L.length, n: duras.length, duras, alta: duras.length >= u };
}
const coma = (v, d) => (Math.round(v * Math.pow(10, d == null ? 1 : d)) / Math.pow(10, d == null ? 1 : d)).toString().replace('.', ',');
const pct = d => (d > 0 ? '+' : '') + Math.round(d * 100) + ' %';
const pcts = A => A.duras.map(x => pct(x.dif)).join(', ');
// textos
const lee = d => d == null ? '' : Math.abs(d) <= DIF ? 'Como estaba previsto.' : d > 0 ? 'Más dura de lo normal para ti (' + pct(d) + ').' : 'Más suave de lo normal para ti (' + pct(d) + ').';
const titAt = A => A.n + ' de tus últimas ' + A.de + ' sesiones, más duras de lo previsto (' + pcts(A) + ')';
const titEnt = A => 'Carga interna alta: ' + A.n + ' de sus últimas ' + A.de + ' sesiones, más duras de lo previsto (' + pcts(A) + ')';
G.CG = { num, addD, lunes, DIF, mr, sesion, factor, alta, coma, pct, pcts, lee, titAt, titEnt };
})(typeof window !== 'undefined' ? window : globalThis);
