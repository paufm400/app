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
const seg = t => t == null ? '' : t < 60 ? coma(t, 1) + ' s' : Math.floor(t / 60) + "'" + String(Math.round(t % 60)).padStart(2, '0') + '"';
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
// de dónde viene lo de su reloj (almacén 4.4: también de una hoja de WHOOP)
const fuente = D => { const r = D && D.gh ? 'Fitbit o Pixel Watch' : D && D.ath ? 'Intervals.icu' : ''; return D && D.wh ? (r ? r + ' y WHOOP' : 'WHOOP') : r || 'Intervals.icu'; };
G.RJ = { TIPO, ICO, tipo, hm, seg, coma, addD, act, well, notas, carga, forma, actTxt, vuTxt, wellTxt, base, hrvBaja, paraParte, MES, meses, delMes, ERR, fuente };
})(typeof window !== 'undefined' ? window : globalThis);
