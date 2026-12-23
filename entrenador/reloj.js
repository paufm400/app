/* Lo que trae el reloj (Garmin…) a través de Intervals.icu (almacén 3.9), o un Fitbit o Pixel Watch por Google (almacén 4.9) · módulo compartido por la app del atleta y la del entrenador.
   D (lo que manda el almacén): {ath, que:{act, well, dia, carga}, ult, err, msg, nst,
     act:{día:[{id, t, n, min, km, fc, fcx, carga, rpe, vu:[{d, t, fc, v}]}]}, well:{día:{h, sc, sq, hrv, sdnn, fcr, rec, str}},
     hist:{anos, res:{año:{n, km, min}}, desde, fin} (almacén 4.0: rec = recuperación o readiness 0–100; str = strain de WHOOP 0–21)
     dia:{día:[{q:'act'|'dia'|'nota'|'ses' (nota en una sesión de Google), n, txt}]}, gh:{ult, sc, falta} (Google), c:{día:{ctl, atl}}}
   HRV baja: la de ese día por debajo de su media de los 30 días anteriores menos una desviación (hacen falta 14 días con HRV). */
(function (G) {
const TIPO = { Run: 'Carrera', TrailRun: 'Carrera por montaña', VirtualRun: 'Cinta', Walk: 'Caminar', Hike: 'Senderismo', Ride: 'Bici', VirtualRide: 'Bici (rodillo)',
  GravelRide: 'Bici (gravel)', MountainBikeRide: 'Bici de montaña', EBikeRide: 'Bici eléctrica', Swim: 'Natación', OpenWaterSwim: 'Natación (aguas abiertas)',
  WeightTraining: 'Fuerza', Workout: 'Entreno', Yoga: 'Yoga', Pilates: 'Pilates', Elliptical: 'Elíptica', Rowing: 'Remo', VirtualRow: 'Remo (máquina)',
  Crossfit: 'Crossfit', StairStepper: 'Escaleras', Other: 'Otro' };
const ICO = t => /Run/.test(t || '') ? '🏃' : /Ride/.test(t || '') ? '🚴' : /Swim/.test(t || '') ? '🏊' : /Weight|Crossfit|Workout/.test(t || '') ? '🏋️' : /Walk|Hike/.test(t || '') ? '🚶' : '⌚';
const coma = (v, d) => { const p = Math.pow(10, d == null ? 1 : d); return String(Math.round(v * p) / p).replace('.', ','); };
const tipo = t => TIPO[t] || t || 'Actividad';
const hm = h => { if (h == null) return ''; const m = Math.round(h * 60); return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + "'"; };
const seg = t => { if (t == null) return ''; if (Math.round(t * 10) < 600) return coma(t, 1) + ' s'; const s = Math.round(t); return Math.floor(s / 60) + "'" + String(s % 60).padStart(2, '0') + '"'; };
const addD = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const act = (D, iso) => (D && D.act && D.act[iso]) || [];
const well = (D, iso) => (D && D.well && D.well[iso]) || null;
const notas = (D, iso) => (D && D.dia && D.dia[iso]) || [];
const carga = (D, iso) => (D && D.c && D.c[iso]) || null;
const forma = c => c && c.ctl != null && c.atl != null ? c.ctl - c.atl : null;
function actTxt(a) {
  const t = tipo(a.t);
  return [t + (a.n && a.n !== t && a.n !== a.t ? ' «' + a.n + '»' : ''), a.min != null ? a.min + "'" : '', a.km ? coma(a.km, a.km < 10 ? 2 : 1) + ' km' : '',
    a.fc ? 'FC ' + a.fc : '', a.carga != null ? 'carga ' + a.carga : '', a.rpe != null ? 'RPE ' + coma(a.rpe) : ''].filter(Boolean).join(' · ');
}
// SmO2 del Moxy (almacén 5.9): sm = {bas, min, rec, t12, med, thb, s:[12 medias seguidas de la sesión], seg}
function smTxt(a) {
  const m = a && a.sm; if (!m) return '';
  const des = m.bas != null && m.min != null ? m.bas - m.min : null;
  return ['basal ' + coma(m.bas) + ' %', 'mínima ' + coma(m.min) + ' %' + (des > 0 ? ' (baja ' + coma(des) + ' puntos)' : ''), m.rec != null ? 'recupera hasta ' + coma(m.rec) + ' %' : '',
    m.t12 ? 'media recuperación en ' + seg(m.t12) : '', m.thb != null ? 'THb ' + coma(m.thb, 2) + ' g/dL' : ''].filter(Boolean).join(' · ');
}
// la SmO2 a lo largo de la sesión: 12 tramos seguidos, con el número en cada punto y el eje ajustado a los datos
function smSvg(a, oscuro) {
  const m = a && a.sm, P = m && Array.isArray(m.s) ? m.s.filter(v => v != null && isFinite(v)) : [];
  if (P.length < 2) return '';
  const W = 340, H = 150, pt = 20, pb = 22, pl = 30, pr = 10, N = P.length, c = oscuro ? '#fda4af' : '#be123c';
  let lo = Math.min(...P), hi = Math.max(...P); const rg = Math.max(hi - lo, 5);
  lo = Math.max(0, Math.floor((lo - rg * 0.2) / 5) * 5); hi = Math.min(100, Math.ceil((hi + rg * 0.15) / 5) * 5); if (hi <= lo) hi = lo + 5;
  const X = i => pl + i * (W - pl - pr) / (N - 1), Y = v => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo)), min = m.seg ? m.seg / 60 : null;
  let o = '<svg class="gr" viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;max-width:420px;display:block" role="img" aria-label="SmO2 a lo largo de la sesión, en %">';
  [lo, hi].forEach(v => { o += '<line x1="' + pl + '" x2="' + W + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="#9aa1ae" stroke-opacity=".4"/><text x="' + (pl - 5) + '" y="' + (Y(v) + 3.5).toFixed(1) + '" font-size="10" text-anchor="end" fill="currentColor" opacity=".7">' + v + '</text>'; });
  o += '<path d="' + P.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('') + '" fill="none" stroke="' + c + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>';
  P.forEach((v, i) => {
    o += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="3.4" fill="' + c + '" style="stroke:var(--card,#fff)" stroke-width="1.2"/><text x="' + X(i).toFixed(1) + '" y="' + (Y(v) - 8).toFixed(1) + '" font-size="9.5" font-weight="700" text-anchor="middle" fill="currentColor">' + coma(v, 0) + '</text>';
    if (min && (i % 3 === 0 || i === N - 1)) o += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 6) + '" font-size="9.5" text-anchor="middle" fill="currentColor" opacity=".75">' + Math.round((i + 0.5) * min / N) + "'</text>";
  });
  return o + '</svg>';
}
const vuTxt = a => (a.vu || []).map(v => (v.d ? v.d + ' m ' : '') + seg(v.t) + (v.fc ? ' (FC ' + v.fc + ')' : '')).join(' · ');
function wellTxt(w) {
  if (!w) return '';
  return [w.h != null ? 'sueño ' + hm(w.h) + (w.sc != null ? ' (' + w.sc + ')' : '') : '', w.hrv != null ? 'HRV ' + coma(w.hrv, 0) + ' ms' : '', w.fcr != null ? 'pulso en reposo ' + w.fcr : '',
    w.rec != null ? 'recuperación ' + w.rec + ' %' : '', w.str != null ? 'strain ' + coma(w.str, 1) + (w.sp ? ' (provisional)' : '') : ''].filter(Boolean).join(' · ');
}
// su normal: media y desviación de los días anteriores (30), si hay al menos 14
function base(D, iso, k, dias) {
  const L = []; for (let i = 1; i <= (dias || 30); i++) { const w = well(D, addD(iso, -i)); if (w && w[k] != null) L.push(+w[k]); }
  if (L.length < 14) return null;
  const m = L.reduce((a, b) => a + b, 0) / L.length, sd = Math.sqrt(L.reduce((a, b) => a + (b - m) * (b - m), 0) / (L.length - 1));
  return { m, sd, n: L.length };
}
function hrvBaja(D, iso) {
  const w = well(D, iso); if (!w || w.hrv == null) return null;
  const B = base(D, iso, 'hrv'); if (!B || !(B.sd > 0)) return null;
  return w.hrv < B.m - B.sd ? { v: w.hrv, m: B.m, sd: B.sd, pct: w.hrv / B.m - 1 } : null;
}
// actividades del día que pueden ser esa parte (carrera ↔ correr, fuerza ↔ fuerza; si no hay, todas)
function paraParte(D, iso, canal) {
  const L = act(D, iso).filter(a => a.min > 0);
  const c = canal === 'carrera' || canal === 'arrastre' ? L.filter(a => /Run|Walk/.test(a.t || '')) : canal === 'fuerza' ? L.filter(a => /Weight|Crossfit|Workout/.test(a.t || '')) : [];
  return c.length ? c : L;
}
// historial: un año (A = {act:{día:[…]}}) por meses, y las actividades de un mes, de la más nueva a la más vieja
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function meses(A) {
  const M = MES.map((l, i) => ({ l, m: String(i + 1).padStart(2, '0'), n: 0, km: 0, min: 0 }));
  Object.keys((A && A.act) || {}).forEach(f => { const q = M[+f.slice(5, 7) - 1]; if (!q) return; (A.act[f] || []).forEach(a => { q.n++; q.min += a.min || 0; if (/Run/.test(a.t || '')) q.km += a.km || 0; }); });
  M.forEach(q => { q.km = Math.round(q.km); });
  return M;
}
const delMes = (A, m) => Object.keys((A && A.act) || {}).filter(f => f.slice(5, 7) === m).sort().reverse().flatMap(f => (A.act[f] || []).map(a => ({ f, a })));
const ERR = { ivClave: 'Intervals.icu ya no acepta la clave: hay que volver a ponerla.', ivId: 'Intervals.icu no encuentra el ID de atleta.', ivEspera: 'Intervals.icu pide esperar un poco.', ivRed: 'Intervals.icu no ha respondido.', whHoja: 'No se ha podido leer la hoja de WHOOP (¿ha cambiado de sitio o se ha borrado?).', whSalud: 'El WHOOP no entra en la app sin el sí a la 2 del anexo 3 (datos de salud).',
  ghCaducado: 'Google pide volver a conectar: pulsa «Volver a conectar».', ghPermiso: 'Google no deja leerlo: el entrenador tiene que revisar la Google Health API y la lista de usuarios de prueba.',
  ghEspera: 'Google pide esperar un poco.', ghRed: 'Google no ha respondido.', ghSinCfg: 'Falta preparar en el almacén la conexión con Google.', ghCliente: 'Google no reconoce el cliente OAuth del almacén.' };
// Readiness (lo que contesta al levantarse) frente a la recuperación de su reloj (WHOOP) del mismo día.
// dias: lista de días; rdDe(día) → readiness 0–100 o null; um: {rojo, amar} del semáforo (por debajo de rojo, rojo; de amar, amarillo).
// Colores de WHOOP: verde 67–100, amarillo 34–66, rojo 0–33. «No cuadran»: verde en uno y rojo en el otro.
// r (Pearson) solo con 7 días o más con los dos datos. Solo describe: no diagnostica nada.
const recCol = v => v >= 67 ? 'v' : v >= 34 ? 'a' : 'r';
function rdRec(D, dias, rdDe, um) {
  um = um || { rojo: 50, amar: 65 };
  const rdCol = v => v < um.rojo ? 'r' : v < um.amar ? 'a' : 'v', ok = v => v != null && v !== '' && isFinite(v);
  const P = (dias || []).map(f => { const w = well(D, f), rd = rdDe(f); return { f, rd: ok(rd) ? +rd : null, rec: w && ok(w.rec) ? +w.rec : null }; });
  const B = P.filter(p => p.rd != null && p.rec != null), n = B.length;
  const o = { P, n, nRec: P.filter(p => p.rec != null).length, nRd: P.filter(p => p.rd != null).length, um };
  if (!n) return o;
  const med = L => L.reduce((a, b) => a + b, 0) / L.length, mr = med(B.map(p => p.rd)), mw = med(B.map(p => p.rec));
  o.mr = mr; o.mw = mw; o.dm = mr - mw;
  o.igual = B.filter(p => rdCol(p.rd) === recCol(p.rec)).length;
  o.raros = B.filter(p => { const a = rdCol(p.rd), b = recCol(p.rec); return a !== b && a !== 'a' && b !== 'a'; })
    .map(p => Object.assign({ alto: rdCol(p.rd) === 'v' ? 'rd' : 'rec' }, p)).reverse();
  o.r = null;
  if (n >= 7) { let sxy = 0, sx = 0, sy = 0; B.forEach(p => { const a = p.rd - mr, b = p.rec - mw; sxy += a * b; sx += a * a; sy += b * b; });
    o.r = sx > 0 && sy > 0 ? sxy / Math.sqrt(sx * sy) : null; }
  o.rdCol = rdCol;
  return o;
}
const parTxt = r => r == null ? '' : r >= 0.7 ? 'van muy a la par' : r >= 0.4 ? 'van bastante a la par' : r >= 0.1 ? 'se parecen poco' : r > -0.4 ? 'no van a la par' : 'van al revés';
const colTxt = c => c === 'v' ? 'verde' : c === 'a' ? 'amarillo' : 'rojo';
// Frente a su media (v1.33): el dato de ese día y cuánto se aparta, en %, de su media de los 30 días anteriores (hacen falta 14).
// pct redondeado a 0,1 (+ por encima, − por debajo). Bibliografía y umbrales: plan-atletas/14 («Medias y avisos por %»).
function vsMedia(D, iso, k) {
  const w = well(D, iso); if (!w || w[k] == null || w[k] === '') return null;
  const B = base(D, iso, k); if (!B || !(B.m > 0)) return null;
  return { v: +w[k], m: B.m, sd: B.sd, n: B.n, pct: Math.round((w[k] / B.m - 1) * 1000) / 10 };
}
// nivel del aviso: sentido −1 avisa si baja (HRV, sueño, readiness), +1 si sube (pulso en reposo); a y r, umbrales en % (amarillo y rojo)
function nivelPct(pct, a, r, sentido) {
  if (pct == null || !isFinite(pct)) return null; const p = pct * (sentido || -1);
  return r != null && p >= r ? 'rojo' : a != null && p >= a ? 'amar' : null;
}
// media de sus 7 últimos días (con ese día) frente a la de los 30 anteriores: la tendencia (hacen falta 4 de 7)
function media7(D, iso, k) {
  const L = []; for (let i = 0; i < 7; i++) { const w = well(D, addD(iso, -i)); if (w && w[k] != null && w[k] !== '') L.push(+w[k]); }
  const B = base(D, iso, k); if (L.length < 4 || !B || !(B.m > 0)) return null;
  const m7 = L.reduce((a, b) => a + b, 0) / L.length; return { m7, m: B.m, n: L.length, pct: Math.round((m7 / B.m - 1) * 1000) / 10 };
}
// el % para leerlo: «20 %» (sin signo; el texto dice si es por encima o por debajo)
const pctTxt = p => coma(Math.abs(p), 0) + ' %';
// de dónde viene lo de su reloj (almacén 4.4: también de una hoja de WHOOP)
const fuente = D => { const r = D && D.gh ? 'Fitbit o Pixel Watch' : D && D.ath ? 'Intervals.icu' : ''; return D && D.wh ? (r ? r + ' y WHOOP' : 'WHOOP') : r || 'Intervals.icu'; };
G.RJ = { TIPO, ICO, tipo, hm, seg, coma, addD, act, well, notas, carga, forma, actTxt, vuTxt, smTxt, smSvg, wellTxt, base, hrvBaja, paraParte, MES, meses, delMes, ERR, fuente, rdRec, recCol, parTxt, colTxt, vsMedia, nivelPct, media7, pctTxt };
})(typeof window !== 'undefined' ? window : globalThis);
