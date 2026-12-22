/* Diarios antiguos (ATL v1.40 · Entrenador v1.45 · almacén 6.0): reconocer los entrenos en lo que cada atleta apuntaba antes de la app
   (su chat de Telegram, un bloc de notas o el CSV de otra app) para buscarlos y compararlos con los de ahora, con sus sensaciones.
   Se lee todo en el móvil, sin IA. Un entreno reconocido tiene la forma de los de «Mis entrenos» (entrenos.js):
   carrera {id, dia, k:'car', ti, rp:[{n, d, zn}], tt:[[seg…]]} y fuerza {id, dia, k:'fue', ti, ej:[{n, s, r, kg, v}]},
   y además {o: 'tg'|'bloc'|'csv'|'ia', pas: 1, rec: los descansos, sen: sensaciones, rpe}. */
(function (G) {
'use strict';
const sin = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const p2 = n => String(n).padStart(2, '0');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (v, d) => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('es-ES', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
const nf1 = v => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('es-ES', { maximumFractionDigits: 1 });
const ORG = { tg: 'Telegram', bloc: 'Bloc de notas', csv: 'CSV', ia: 'Asistente', otro: 'Otro' };
const MESES = { ene: 1, jan: 1, gen: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, mai: 5, jun: 6, jul: 7, ago: 8, aug: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12, dec: 12, des: 12 };
function fecha(d, m, a) {
  d = +d; m = +m; a = +a; if (a < 100) a += 2000;
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31 && a >= 1990 && a <= 2100)) return null;
  const t = new Date(a, m - 1, d); return t.getMonth() === m - 1 ? a + '-' + p2(m) + '-' + p2(d) : null;
}
// ---- tiempos: «45.2», «45,2», «45"2», «45''2», «1'02"5», «1:02.5», «62,5» → segundos
function tT(t) {
  if (t == null || !isFinite(t)) return '—';
  const d = t < 60 ? 2 : 1, k = Math.pow(10, d); t = Math.round(t * k) / k;
  if (t < 60) return nf(t, 2);
  const m = Math.floor(t / 60), r = (t - m * 60).toFixed(1).split('.');
  return m + "'" + r[0].padStart(2, '0') + '"' + r[1];
}
const frac = s => s ? +s / Math.pow(10, s.length) : 0;
const RX_T = /(\d{1,2})\s*[:']\s*(\d{2})(?:\s*(?:"|''|[.,])\s*(\d{1,2}))?(?!\d)|(\d{1,3})\s*(?:"|'')\s*(\d{1,2})?(?!\d)|(\d{1,3})[.,](\d{1,2})(?!\d|[.,]\d)|(\d{1,3})(?!\d|[.,]\d|\s*['"])/g;
function tokensT(s) {
  const o = []; let m; RX_T.lastIndex = 0;
  while ((m = RX_T.exec(s))) {
    let t = null;
    if (m[1] != null) t = +m[1] * 60 + +m[2] + frac(m[3]);
    else if (m[4] != null) t = +m[4] + frac(m[5]);
    else if (m[6] != null) t = +m[6] + frac(m[7]);
    else if (m[8] != null) t = +m[8];
    if (t != null && t > 0) o.push(t);
  }
  return o;
}
// un tiempo en una celda de un CSV: también «00:01:32», «0:45.2» o en segundos
function tCelda(s) {
  s = String(s == null ? '' : s).trim().replace(/\s+/g, '');
  if (!s) return null;
  if (/^\d+([.,]\d+)?$/.test(s)) { const x = parseFloat(s.replace(',', '.')); return x > 0 ? x : null; }
  const h = /^(\d{1,2}):(\d{2}):(\d{2})(?:[.,](\d{1,3}))?$/.exec(s);
  if (h) { const x = +h[1] * 3600 + +h[2] * 60 + +h[3] + frac(h[4]); return x > 0 ? x : null; }
  const L = tokensT(s); return L.length === 1 ? L[0] : null;
}
// ¿cabe ese tiempo en esa distancia? (entre ir trotando y un récord del mundo, más o menos)
function cabe(t, d) {
  if (!(t > 0) || !(d > 0)) return false;
  const v = d / t, max = d <= 60 ? 11.6 : d <= 150 ? 11.2 : d <= 400 ? 10.2 : d <= 1000 ? 8.6 : 7.6, min = d <= 400 ? 2.6 : d <= 1500 ? 2.2 : 1.6;
  return v <= max && v >= min;
}
// ---- fuerza: los ejercicios que se reconocen por su nombre (y cualquier otro si lleva kilos)
const EJ = [['media sentadilla', 'Media sentadilla'], ['sentadilla bulgara', 'Sentadilla búlgara'], ['sentadilla', 'Sentadilla'], ['squat', 'Sentadilla'], ['cargada', 'Cargada'], ['power clean', 'Cargada'], ['clean', 'Cargada'],
  ['arrancada', 'Arrancada'], ['snatch', 'Arrancada'], ['press banca', 'Press banca'], ['press de banca', 'Press banca'], ['banca', 'Press banca'], ['bench', 'Press banca'], ['press militar', 'Press militar'],
  ['dominadas', 'Dominadas'], ['dominada', 'Dominadas'], ['hip thrust', 'Hip thrust'], ['thrust', 'Hip thrust'], ['peso muerto rumano', 'Peso muerto rumano'], ['peso muerto', 'Peso muerto'], ['deadlift', 'Peso muerto'],
  ['rumano', 'Peso muerto rumano'], ['zancadas', 'Zancadas'], ['zancada', 'Zancadas'], ['lunge', 'Zancadas'], ['bulgaras', 'Sentadilla búlgara'], ['bulgara', 'Sentadilla búlgara'], ['step up', 'Step up'], ['step-up', 'Step up'],
  ['nordic', 'Nórdicos'], ['nordicos', 'Nórdicos'], ['gemelos', 'Gemelos'], ['soleo', 'Sóleo'], ['remo', 'Remo'], ['jerk', 'Jerk'], ['envion', 'Envión'], ['tiron', 'Tirón'], ['push press', 'Push press'], ['prensa', 'Prensa'], ['leg press', 'Prensa']];
const RX_EJ = new RegExp('\\b(' + EJ.map(e => e[0].replace(/[-]/g, '\\-')).join('|') + ')\\b');
const ejNom = k => (EJ.find(e => e[0] === k) || [k, k])[1];
function fuerzaDe(p) {
  // p en minúsculas y sin tildes; «sentadilla 4x5 100kg», «hip thrust 3x8 a 120», «cargada 5x3x70», «peso muerto 100kg 3x5», «banca 80/85/90 kg 3x3 0,62 m/s»
  const e = RX_EJ.exec(p), kgs = [];
  let m, s = null, r = null, kg = null, v = null;
  const RX_KG = /(\d{1,3}(?:[.,]\d{1,2})?(?:\s*\/\s*\d{1,3}(?:[.,]\d{1,2})?)*)\s*(?:kg|kilos|k)\b/g;
  while ((m = RX_KG.exec(p))) m[1].split('/').forEach(x => kgs.push(parseFloat(x.replace(',', '.'))));
  if (!e && !kgs.length) return null;
  const mv = /(\d(?:[.,]\d{1,2}))\s*m\/s/.exec(p); if (mv) v = parseFloat(mv[1].replace(',', '.'));
  const sx = /(\d{1,2})\s*x\s*(\d{1,2})(?:\s*x\s*(\d{1,3}(?:[.,]\d{1,2})?))?(?![\d.,])/.exec(p);
  if (sx) { s = +sx[1]; r = +sx[2]; if (sx[3] != null && e) kgs.push(parseFloat(sx[3].replace(',', '.'))); }
  if (!kgs.length && e && sx) { const a = /(?:\ba\b|\bcon\b|@|x)\s*(\d{1,3}(?:[.,]\d{1,2})?)(?![\d.,x])/.exec(p.slice(sx.index + sx[0].length)); if (a) kgs.push(parseFloat(a[1].replace(',', '.'))); }
  if (kgs.length) kg = Math.max.apply(null, kgs.filter(x => x > 0 && x < 500));
  if (!isFinite(kg)) kg = null;
  if (!e && (kg == null || !sx)) return null;
  let n;
  if (e) n = ejNom(e[1]);
  else { const t = p.slice(0, sx.index).replace(/^[\s\-•*·:]+|[\s\-:]+$/g, '').trim(); if (!t || t.length > 40 || /\d/.test(t)) return null; n = t.charAt(0).toUpperCase() + t.slice(1); }
  if (s == null && r == null && kg == null) return null;
  return { n, s, r, kg, v };
}
// ---- carrera: las series de un día con sus tiempos
const RX_SER = /(\d{1,2})\s*x\s*\(\s*(\d{2,5}(?:\s*m)?(?:\s*\+\s*\d{2,5}(?:\s*m)?)+)\s*\)|(\d{1,2})\s*x\s*(\d{1,2})\s*x\s*(\d{2,5})(?![\d.,])(?:\s*(?:mts|metros|m)\b)?|(\d{1,2})\s*x\s*(\d{2,5})(?![\d.,])(?:\s*(?:mts|metros|m)\b)?|(?:^|[\s(])(\d{2,5})\s*(?:mts|metros|m)\b\s*[:=\-–]?|^\s*(\d{2,5})\s*[:=\-–]/g;
const RX_REC = /\b(?:recup\w*|rest|desc\w*|pausa|micro|macro|rec|r)(?![a-z])\.?\s*:?\s*\d+(?:[.,:'’]\d+)?\s*(?:'|’|"|min\w*|mn|s\b|seg\w*)?(?:\s*(?:y|\/|-|,)\s*\d+(?:[.,:'’]\d+)?\s*(?:'|’|min\w*)?)*/gi;
const FEEL = /(sensaci|me he sentido|me sent[ií]|me notaba|me not[eé]|\bbien\b|\bmal\b|cansad|pesad|fuert|liger|suelt|\bduro\b|\bdura\b|genial|fatal|regular|agujetas|motivad|flojo|floja|bloquead|r[aá]pid[oa]|lent[oa]\b|piernas|buen[ao]s? sensaci|me ha costado|costado|facil|f[aá]cil|dif[ií]cil)/i;
function normaliza(l) {
  return sin(l).replace(/[’´′`]/g, "'").replace(/[”″“]/g, '"').replace(/''/g, '"').replace(/(\d)\s*[×x*]\s*(?=[\d(])/g, '$1x').replace(/\)\s*x\s*(\d)/g, ')x$1');
}
function limpiaSeg(s, rec) {
  s = s.replace(RX_REC, z => { rec.push(z.trim()); return ' '; });
  return s.replace(/\b\d+(?:[.,]\d+)?\s*(?:min\w*|mn)\b/g, ' ').replace(/\b\d+\s*'(?!\s*\d)/g, ' ').replace(/\d+(?:[.,]\d+)?\s*%/g, ' ')
    .replace(/\d+(?:[.,]\d+)?\s*(?:km|kg|kilos)\b/g, ' ').replace(/\d(?:[.,]\d+)?\s*m\/s/g, ' ').replace(/\bz\s*\d\b/g, ' ').replace(/\brpe\s*[:=]?\s*\d+(?:[.,]\d)?/g, ' ')
    .replace(/\b(?:al|a|en)\s+\d{2,3}\b(?=\s*(?:%|por\s*ciento))/g, ' ');
}
const soloTiempos = l => /\d/.test(l) && !/[a-z]{2,}/.test(l.replace(/\b(?:r|rec|z\d)\b/g, '')) && !/\d\s*x\s*[\d(]|\d{2,5}\s*(?:m|mts)\b|^\s*\d{2,5}\s*[:=]/.test(l);
function serie(m) {
  // → {ti, slots:[d…]} 
  let ti, slots = [];
  if (m[1] != null) { const s = +m[1], ds = m[2].split('+').map(x => parseInt(x, 10)); if (!s || ds.some(d => d < 30 || d > 10000)) return null; ti = s + '×(' + ds.join('+') + ')'; for (let i = 0; i < s; i++) slots.push(...ds); return { ti, slots, sets: s, ds }; }
  if (m[3] != null) { const s = +m[3], r = +m[4], d = +m[5]; if (!s || !r || d < 30 || d > 10000) return null; return { ti: s + '×' + r + '×' + d, slots: Array(s * r).fill(d), sets: s, r, ds: [d] }; }
  if (m[6] != null) { const r = +m[6], d = +m[7]; if (!r || d < 30 || d > 10000) return null; return { ti: r + '×' + d, slots: Array(r).fill(d), sets: 1, r, ds: [d] }; }
  const d = +(m[8] != null ? m[8] : m[9]); if (!(d >= 30 && d <= 10000)) return null;
  return { ti: String(d), slots: null, sets: 1, ds: [d], suelta: true };
}
// lee lo apuntado en un día → {car: {ti, rp, tt, rec} | null, fue: {ti, ej} | null, rpe, sen}
function lee(texto) {
  const lin = String(texto || '').replace(/\r/g, '').split('\n'), S = [], EJs = [], sen = [], rec = [];
  let rpe = null;
  for (let i = 0; i < lin.length; i++) {
    const orig = lin[i].trim(); if (!orig) continue;
    let l = normaliza(orig);
    const mr = /\brpe\s*[:=]?\s*(\d{1,2}(?:[.,]\d)?)\b/.exec(l); if (mr) { const x = parseFloat(mr[1].replace(',', '.')); if (x >= 1 && x <= 10) rpe = x; }
    const ms = /\b(?:sensaci(?:o|on|ones|ons)|sensa|sens)\s*[:\-]\s*(.+)$/.exec(l);
    if (ms) { const mo = /(?:sensaci[oó](?:n|nes|ns)?|sensa|sens)\s*[:\-]\s*(.+)$/i.exec(orig); sen.push(((mo && mo[1]) || ms[1]).trim()); l = l.slice(0, l.indexOf(ms[0])); }
    // fuerza: cada trozo con un ejercicio («sentadilla 4x5 100kg, hip thrust 3x8 120kg»)
    let resto = '', algo = false;
    l.split(/[;,]\s*(?=[a-z])|\s+\+\s+(?=[a-z])/).forEach(p => { const f = fuerzaDe(p); if (f) { EJs.push(f); algo = true; } else resto += ' ' + p; });
    // carrera
    const toks = []; let m; RX_SER.lastIndex = 0;
    while ((m = RX_SER.exec(resto))) { const s = serie(m); if (s) toks.push({ s, a: m.index, b: m.index + m[0].length }); if (m[0].length === 0) RX_SER.lastIndex++; }
    toks.forEach((tk, k) => {
      let seg = resto.slice(tk.b, k + 1 < toks.length ? toks[k + 1].a : resto.length);
      // los tiempos en las líneas de debajo («45.1 46.2 46.8»)
      if (k === toks.length - 1) while (i + 1 < lin.length && soloTiempos(normaliza(lin[i + 1]))) { i++; seg += ' ' + normaliza(lin[i]); }
      const par = (seg.match(/\(([^()]*)\)/g) || []).map(z => z.slice(1, -1)).filter(z => tokensT(limpiaSeg(z, [])).length >= 2);
      if (par.length) { seg.replace(RX_REC, z => { rec.push(z.trim()); return ''; }); seg = par.join(' / '); }
      const T = tokensT(limpiaSeg(seg, rec)), tt = [];
      const per = tk.s.r || 0, cachos = tk.s.sets > 1 && per ? seg.split(/\s+[\/|–-]\s+|;|\)\s*\(|\n/).map(c => tokensT(limpiaSeg(c, [])).filter(t => cabe(t, tk.s.ds[0]))).filter(c => c.length) : [];
      if (cachos.length === tk.s.sets) cachos.forEach((c, k) => { const z = c.slice(0, per); while (z.length < per) z.push(0); tt.push(...z); });
      else if (tk.s.slots) { let j = 0; for (const t of T) { if (j >= tk.s.slots.length) break; if (cabe(t, tk.s.slots[j])) tt.push(t), j++; } }
      else { for (const t of T) { if (tt.length >= 20) break; if (cabe(t, tk.s.ds[0])) tt.push(t); } }
      if (tk.s.suelta && !tt.length) return;   // «300 m» sin tiempos: no es una serie
      S.push({ s: tk.s, tt });
      algo = true;
    });
    if (!algo && !ms && FEEL.test(l) && orig.length <= 300) sen.push(orig);
    else if (algo && !ms) { const tr = orig.replace(/^[\s\S]*\d['"’”)]*/, '').replace(/^[\s).,;:\-–]+/, '').trim(); if (tr.length >= 4 && tr.length <= 200 && FEEL.test(sin(tr))) sen.push(tr); }
  }
  const zn = (() => { const z = /\bz\s*(\d)\b/.exec(sin(texto)); return z ? 'Z' + z[1] : ''; })();
  let car = null;
  if (S.some(x => x.tt.some(t => t > 0))) for (let k = S.length - 1; k >= 0; k--) if (!S[k].tt.some(t => t > 0)) S.splice(k, 1);
  if (S.length) {
    const rp = [], tt = [];
    S.forEach(({ s, tt: T }) => {
      if (s.suelta) { rp.push({ n: T.length, d: s.ds[0], zn }); tt.push(T); return; }
      if (s.ds.length > 1) { let j = 0; for (let k = 0; k < s.sets; k++) s.ds.forEach(d => { rp.push({ n: 1, d, zn }); tt.push(T[j] != null ? [T[j]] : []); j++; }); return; }
      const per = s.r || s.slots.length;
      for (let k = 0; k < s.sets; k++) { rp.push({ n: per, d: s.ds[0], zn }); tt.push(T.slice(k * per, k * per + per)); }
    });
    car = { ti: S.map(x => x.s.suelta ? (x.tt.length > 1 ? x.tt.length + '×' : '') + x.s.ti : x.s.ti).join(' + ').slice(0, 80), rp, tt, rec: rec.filter((x, j, a) => a.indexOf(x) === j).join(' · ').slice(0, 120) };
  }
  let fue = null;
  if (EJs.length) fue = { ti: EJs.map(e => e.n).filter((x, j, a) => a.indexOf(x) === j).join(' + ').slice(0, 80), ej: EJs.slice(0, 20) };
  return { car, fue, rpe, sen: sen.map(z => z.replace(/[\s.,;]*\brpe\s*[:=]?\s*\d+(?:[.,]\d)?\s*$/i, '').trim()).filter(Boolean).join(' · ').slice(0, 400) };
}
// ---- un entreno ya con su id: uno de carrera y uno de fuerza por día y por sitio (si lo vuelves a subir, se cambia, no se repite)
const idDe = (dia, org, k, n) => 'p' + dia.replace(/-/g, '') + '_' + org + '_' + k + (n ? n : '');
function hazE(dia, org, r, n) {
  const o = [];
  const extra = x => { if (r.sen) x.sen = r.sen; if (r.rpe != null) x.rpe = r.rpe; return x; };
  if (r.car) o.push(extra(Object.assign({ id: idDe(dia, org, 'c', n), dia, k: 'car', o: org, pas: 1 }, r.car.rec ? r.car : (() => { const c = Object.assign({}, r.car); delete c.rec; return c; })())));
  if (r.fue) o.push(extra(Object.assign({ id: idDe(dia, org, 'f', n), dia, k: 'fue', o: org, pas: 1 }, r.fue)));
  return o;
}
function leeDias(L, org) { const o = []; (L || []).forEach(e => { if (e && e.dia && e.x) o.push(...hazE(e.dia, org || 'otro', lee(e.x))); }); return o; }
// ---- la «clave» de un entreno: lo que hace que sea el mismo de un año a otro (3×3×300 = 9 × 300 m, aunque se apunte distinto)
function claveRp(rp, tt) {
  const m = {};
  (rp || []).forEach((g, gi) => { const d = Math.round(+g.d || 0); if (!d) return; const n = Math.round(+g.n || 0) || ((tt || [])[gi] || []).filter(t => t > 0).length; if (n) m[d] = (m[d] || 0) + n; });
  return Object.keys(m).map(Number).sort((a, b) => b - a).map(d => m[d] + 'x' + d).join('+');
}
function clave(x) {
  if (!x) return '';
  if (x.k === 'fue') return (x.ej || []).map(e => sin(e.n).replace(/\s+/g, '')).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).sort().join('+');
  return claveRp(x.rp, x.tt);
}
const claveTxt = c => String(c || '').split('+').map(p => p.replace(/^(\d+)x(\d+)$/, (z, n, d) => n + ' × ' + nf(+d) + ' m')).join(' + ');
const mismo = (a, b) => !!a && !!b && a !== b && a.k === b.k && !!clave(a) && clave(a) === clave(b);
const media = x => { const v = (x.tt || []).flat().filter(t => t > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
// lo que se ve de un entreno en una línea
function txt(x) {
  if (x.k === 'fue') return (x.ej || []).map(e => e.n + ' ' + [e.s && e.r ? e.s + '×' + e.r : e.r ? e.r + ' rep.' : '', e.kg != null ? nf1(e.kg) + ' kg' : '', e.v != null ? nf(e.v, 2) + ' m/s' : ''].filter(Boolean).join(' ')).join(' · ');
  const T = (x.tt || []).flat().filter(t => t > 0), m = media(x);
  return (x.ti || '') + (T.length ? ': ' + T.slice(0, 12).map(tT).join(' · ') + (T.length > 12 ? ' …' : '') + (T.length > 1 ? ' (media ' + tT(m) + ')' : '') : ' (sin tiempos)');
}
// ---- CSV de otra app: separador «,», «;» o tabulador; con comillas
function csv(t) {
  t = String(t || '').replace(/^\uFEFF/, '');
  const l0 = t.split(/\r?\n/)[0] || '', cnt = c => l0.split(c).length - 1;
  const sep = ['\t', ';', ','].map(c => [c, cnt(c)]).sort((a, b) => b[1] - a[1])[0][0];
  const F = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"' && f === '') { q = true; continue; }
    if (c === sep) { row.push(f); f = ''; continue; }
    if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); F.push(row); row = []; f = ''; continue; }
    f += c;
  }
  if (f !== '' || row.length) { row.push(f); F.push(row); }
  const filas = F.filter(r => r.some(v => String(v).trim() !== ''));
  return { sep, cab: (filas[0] || []).map(v => String(v).trim()), F: filas.slice(1) };
}
const CAMPOS = [['fecha', 'Fecha'], ['ti', 'Sesión o título'], ['x', 'Descripción o notas'], ['tipo', 'Tipo (carrera o fuerza)'], ['d', 'Distancia'], ['t', 'Tiempo'], ['ej', 'Ejercicio'], ['s', 'Series'], ['r', 'Repeticiones'], ['kg', 'Kilos'], ['v', 'Velocidad (m/s)'], ['rpe', 'RPE'], ['sen', 'Sensaciones']];
const PISTAS = { fecha: /^(fecha|date|dia|day|data|start|inicio|activity date|cuando)/, tipo: /^(tipo|type|deporte|sport|categoria|activity type)/, rpe: /(rpe|esfuerzo|effort)/, sen: /(sensacion|feeling|feel|animo|como me)/,
  s: /^(series|sets?)$/, r: /^(rep|reps|repeticiones|repetitions|repeticion)\b/, kg: /^(kg|kilos|peso|weight|carga|load)\b/, v: /(velocidad|velocity|speed|m\/s|vmp|mpv)/, ej: /(ejercicio|exercise|movimiento|lift)/,
  d: /(distanc|metros|^dist|^m$)/, t: /(tiempo|^time|duracion|duration|marca|crono|elapsed|segundos|moving time)/, x: /(descrip|notas?\b|notes?\b|coment|comment|detalle|texto|^text|diario)/, ti: /(sesion|session|titulo|title|nombre|name|workout|entreno|entrenamiento|actividad|activity)/ };
const ORDEN_P = ['fecha', 'tipo', 'rpe', 'sen', 's', 'r', 'kg', 'v', 'ej', 'd', 't', 'x', 'ti'];
function mapa(cab) {
  const M = {}, usado = new Set();
  ORDEN_P.forEach(k => { const i = (cab || []).findIndex((h, j) => !usado.has(j) && PISTAS[k].test(sin(h).trim())); if (i >= 0) { M[k] = i; usado.add(i); } });
  return M;
}
function ordenFechas(V) {
  let a = 0, b = 0;
  V.forEach(v => { const m = /^\s*(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/.exec(v || ''); if (m) { if (+m[1] > 12) a++; if (+m[2] > 12) b++; } });
  return b && !a ? 'mdy' : 'dmy';
}
function fechaCsv(s, ord) {
  s = String(s == null ? '' : s).trim(); if (!s) return null;
  let m;
  if ((m = /^(\d{4})[\-\/.](\d{1,2})[\-\/.](\d{1,2})/.exec(s))) return fecha(m[3], m[2], m[1]);
  if ((m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/.exec(s))) return ord === 'mdy' ? fecha(m[2], m[1], m[3]) : fecha(m[1], m[2], m[3]);
  if ((m = /^(\d{5})(?:[.,]\d+)?$/.exec(s))) { const d = new Date(Date.UTC(1899, 11, 30) + (+m[1]) * 864e5); return fecha(d.getUTCDate(), d.getUTCMonth() + 1, d.getUTCFullYear()); }
  const t = sin(s);
  if ((m = /(\d{1,2})\s+(?:de\s+)?([a-z]{3,})\.?,?\s+(?:de\s+)?(\d{4})/.exec(t)) && MESES[m[2].slice(0, 3)]) return fecha(m[1], MESES[m[2].slice(0, 3)], m[3]);
  if ((m = /([a-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/.exec(t)) && MESES[m[1].slice(0, 3)]) return fecha(m[2], MESES[m[1].slice(0, 3)], m[3]);
  return null;
}
const num = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : null; };
// filas del CSV → {L: [{dia, x}] (el diario de cada día), E: entrenos reconocidos, sinFecha}
function deCsv(F, M, cab, org) {
  org = org || 'csv';
  const val = (r, k) => M[k] == null ? '' : String(r[M[k]] == null ? '' : r[M[k]]).trim();
  const ord = ordenFechas(F.map(r => val(r, 'fecha')));
  const Dd = F.map(r => num(val(r, 'd'))).filter(x => x != null && x > 0);
  const km = (M.d != null && /\bkm\b|kil[oó]metr/i.test((cab || [])[M.d] || '')) || (Dd.length && Dd.every(x => x < 50) && Dd.some(x => x % 1 !== 0));
  const D = {}; let sinFecha = 0;
  F.forEach(r => { const dia = fechaCsv(val(r, 'fecha'), ord); if (!dia) { sinFecha++; return; } (D[dia] = D[dia] || []).push(r); });
  const L = [], E = [];
  Object.keys(D).sort().forEach(dia => {
    const filas = D[dia], ses = [], porTi = {};
    filas.forEach(r => { const ti = val(r, 'ti'), k = sin(ti); if (!(k in porTi)) { porTi[k] = ses.length; ses.push({ ti, F: [] }); } ses[porTi[k]].F.push(r); });
    const lineas = [];
    ses.forEach((S, si) => {
      const car = [], ej = [], sen = [], xs = []; let rpe = null;
      S.F.forEach(r => {
        let d = num(val(r, 'd')); const t = tCelda(val(r, 't')), en = val(r, 'ej'), tipo = sin(val(r, 'tipo')), x = val(r, 'x'), se = val(r, 'sen'), rp = num(val(r, 'rpe'));
        if (d != null && km) d = Math.round(d * 1000);
        if (se && sen.indexOf(se) < 0) sen.push(se);
        if (rp != null && rp >= 1 && rp <= 10) rpe = rpe == null ? rp : Math.max(rpe, rp);
        if (x) xs.push(x);
        if (en || /fuerza|gym|gimnas|strength|weight|pesas/.test(tipo)) { if (en || val(r, 'kg')) ej.push({ n: en || S.ti || 'Fuerza', s: num(val(r, 's')), r: num(val(r, 'r')), kg: num(val(r, 'kg')), v: num(val(r, 'v')) }); }
        else if (d != null && d >= 30 && d <= 50000 && t != null) car.push({ d: Math.round(d), t });
        lineas.push([S.ti, d != null && !en ? nf(km ? d : d) + ' m' : '', t != null ? tT(t) : '', en, val(r, 's') && val(r, 'r') ? val(r, 's') + '×' + val(r, 'r') : '', val(r, 'kg') ? val(r, 'kg') + ' kg' : '',
          val(r, 'v') ? val(r, 'v') + ' m/s' : '', rp != null ? 'RPE ' + nf1(rp) : '', se, x].filter(Boolean).filter((v, j, a) => a.indexOf(v) === j).join(' · '));
      });
      const r0 = { car: null, fue: null, rpe, sen: sen.join(' · ').slice(0, 400) };
      if (car.length) {
        const rp = [], tt = [];
        car.forEach(c => { const u = rp[rp.length - 1]; if (u && u.d === c.d) { u.n++; tt[tt.length - 1].push(c.t); } else { rp.push({ n: 1, d: c.d }); tt.push([c.t]); } });
        r0.car = { ti: S.ti || rp.map(g => (g.n > 1 ? g.n + '×' : '') + g.d).join(' + '), rp, tt };
      }
      if (ej.length) r0.fue = { ti: S.ti || ej.map(e => e.n).filter((v, j, a) => a.indexOf(v) === j).join(' + '), ej: ej.slice(0, 30) };
      if (!r0.car && !r0.fue && xs.length) { const q = lee(xs.join('\n')); r0.car = q.car; r0.fue = q.fue; if (r0.rpe == null) r0.rpe = q.rpe; if (!r0.sen) r0.sen = q.sen; }
      E.push(...hazE(dia, org, r0, si ? si + 1 : 0));
    });
    let x = lineas.filter(Boolean).join('\n'); if (x.length > 4000) x = x.slice(0, 3990) + ' […]';
    if (x) L.push({ dia, x });
  });
  return { L, E, sinFecha };
}
// ---- lo que contesta el asistente (almacén 6.0, at.iaEnt / g.iaEnt) → entrenos, como los del lector
function deIa(D, org) {
  const o = [];
  (D || []).forEach(z => {
    if (!z || !/^\d{4}-\d{2}-\d{2}$/.test(z.dia || '')) return;
    const r = { car: null, fue: null, rpe: z.rpe != null && z.rpe >= 1 && z.rpe <= 10 ? z.rpe : null, sen: String(z.sen || '').slice(0, 400) };
    const S = (z.series || []).filter(s => s && s.d >= 30 && s.d <= 50000);
    if (S.length) {
      const rp = [], tt = [], tis = [];
      S.forEach(s => { const sets = Math.max(1, Math.min(10, Math.round(s.sets || 1))), reps = Math.max(1, Math.min(30, Math.round(s.reps || (s.tiempos || []).length || 1))), T = (s.tiempos || []).filter(t => cabe(t, s.d));
        tis.push((sets > 1 ? sets + '×' : '') + (reps > 1 || sets > 1 ? reps + '×' : '') + s.d);
        for (let k = 0; k < sets; k++) { rp.push({ n: reps, d: Math.round(s.d), zn: s.zona || '' }); tt.push(T.slice(k * reps, k * reps + reps)); } });
      r.car = { ti: (z.ti || tis.join(' + ')).slice(0, 80), rp, tt, rec: String(z.rec || '').slice(0, 120) };
      if (!r.car.rec) delete r.car.rec;
    }
    const E = (z.ej || []).filter(e => e && e.n).slice(0, 20).map(e => ({ n: String(e.n).slice(0, 40), s: e.s || null, r: e.r || null, kg: e.kg || null, v: e.v || null }));
    if (E.length) r.fue = { ti: E.map(e => e.n).filter((v, j, a) => a.indexOf(v) === j).join(' + ').slice(0, 80), ej: E };
    o.push(...hazE(z.dia, org || 'ia', r).map(x => Object.assign(x, { ia: 1 })));
  });
  return o;
}
// ---- la lista para revisar antes de guardar (con ✕ para quitar alguno)
function revisa(E, quita, op) {
  op = op || {};
  const V = E.filter(x => !quita[x.id]), nc = V.filter(x => x.k === 'car').length, nfz = V.length - nc;
  let h = '<p class="dz-res"><b>' + V.length + ' entreno' + (V.length === 1 ? '' : 's') + ' reconocido' + (V.length === 1 ? '' : 's') + '</b>' + (V.length ? ' (' + nc + ' de carrera y ' + nfz + ' de fuerza)' : '') + '</p>';
  if (!E.length) return h + '<p class="dz-mut">No he visto series con tiempos ni ejercicios con kilos. Se guarda igual el texto de cada día.</p>';
  const ver = op.todos ? E : E.slice(0, 6);
  h += ver.map(x => '<div class="dz-it' + (quita[x.id] ? ' dz-fuera' : '') + '"><span>' + (x.k === 'car' ? '🏃' : '🏋️') + ' <b>' + esc(diaCorto(x.dia)) + '</b> · ' + esc(txt(x)) + (x.sen ? '<br><span class="dz-mut">Sensaciones: ' + esc(x.sen) + '</span>' : '') + (x.rpe != null ? ' <span class="dz-mut">· RPE ' + esc(nf1(x.rpe)) + '</span>' : '') + (x.ia ? ' <span class="dz-mut">· asistente</span>' : '') + '</span>'
    + '<button class="dz-x" data-act="' + esc(op.act || 'dzQuita') + '" data-arg="' + esc(x.id) + '" aria-label="' + (quita[x.id] ? 'Volver a poner' : 'Quitar') + ' el del ' + esc(diaCorto(x.dia)) + '">' + (quita[x.id] ? '↺' : '✕') + '</button></div>').join('');
  if (E.length > 6) h += '<button class="dz-lnk" data-act="' + esc(op.actTodos || 'dzTodos') + '">' + (op.todos ? 'Ver menos' : 'Ver los ' + E.length) + '</button>';
  return h;
}
const MESC = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const diaCorto = iso => (+iso.slice(8)) + ' ' + MESC[+iso.slice(5, 7) - 1] + ' ' + iso.slice(0, 4);
const CSS = '.dz-res{margin:8px 0 4px}.dz-mut{opacity:.72;font-size:13px}.dz-it{display:flex;gap:8px;align-items:flex-start;justify-content:space-between;border-top:1px solid var(--line,#e5e7eb);padding:6px 0;font-size:14px}'
  + '.dz-fuera{opacity:.45;text-decoration:line-through}.dz-x{border:1px solid var(--line,#d6dae1);background:transparent;color:inherit;border-radius:999px;min-width:34px;min-height:34px;font:inherit;cursor:pointer;flex:none}'
  + '.dz-lnk{background:none;border:0;color:#2f5fd0;font:inherit;font-weight:700;padding:6px 0;cursor:pointer}.dz-map{display:grid;grid-template-columns:1fr 1.2fr;gap:6px 8px;align-items:center;font-size:14px;margin:8px 0}.dz-map select{width:100%;min-height:36px;font:inherit}';
// el desplegable de cada campo del CSV
function mapaHTML(cab, M, act) {
  return '<div class="dz-map">' + CAMPOS.map(([k, n]) => '<label for="dzm-' + k + '">' + esc(n) + '</label><select id="dzm-' + k + '" data-dzmapa="' + k + '"' + (act ? ' data-act="' + esc(act) + '"' : '') + '><option value="">—</option>'
    + cab.map((h, i) => '<option value="' + i + '"' + (M[k] === i ? ' selected' : '') + '>' + esc(h || 'Columna ' + (i + 1)) + '</option>').join('') + '</select>').join('') + '</div>';
}
// Bloc de notas y Telegram (para Entrenador; la app del atleta tiene los suyos, iguales)
const DS = '(?:(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)[,\\s]+)?';
const RX_ISO = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})(?!\d)[\s:.,\-–—)]*/;
const RX_TXT = new RegExp('^\\s*' + DS + '(\\d{1,2})\\s+(?:de\\s+)?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|ene|feb|mar|abr|may|jun|jul|ago|sept|sep|oct|nov|dic)\\.?(?:\\s+(?:de\\s+)?(\\d{4}))?(?![\\wáéíóú])[\\s:.,\\-–—)]*', 'i');
const RX_NUM = new RegExp('^\\s*' + DS + '(\\d{1,2})([\\/.\\-])(\\d{1,2})(?:\\2(\\d{2}|\\d{4}))?(?![\\d\\/.])[\\s:,\\-–—)]*', 'i');
function bloc(texto, anoDef, hoyIso) {
  const L = []; let cur = null, ano = +anoDef || +String(hoyIso || new Date().toISOString()).slice(0, 4), mAnt = 0;
  String(texto || '').replace(/\r/g, '').split('\n').forEach(lin => {
    let m, d, mm, a;
    if ((m = lin.match(RX_ISO))) { a = m[1]; mm = m[2]; d = m[3]; }
    else if ((m = lin.match(RX_TXT))) { d = m[1]; mm = MESES[sin(m[2]).slice(0, 3)]; a = m[3]; }
    else if ((m = lin.match(RX_NUM)) && (m[2] !== '-' || m[4])) { d = m[1]; mm = m[3]; a = m[4]; }
    else m = null;
    if (m && !a && mm && /^(km|m|mts|min|mins|s|seg|x|kg|%|h|rep|reps)\b/i.test(lin.slice(m[0].length))) m = null;
    if (m) {
      const resto = lin.slice(m[0].length);
      if (a) ano = +a < 100 ? 2000 + (+a) : +a; else if (mAnt) { if (+mm < mAnt - 6) ano++; else if (+mm > mAnt + 6) ano--; }
      const f = fecha(d, mm, a || ano); if (f) { mAnt = +mm; cur = { dia: f, x: resto.trim() }; L.push(cur); return; }
    }
    if (cur) cur.x += (cur.x ? '\n' : '') + lin;
  });
  return L.map(e => ({ dia: e.dia, x: e.x.replace(/\n{3,}/g, '\n\n').trim() })).filter(e => e.x);
}
const tgTexto = t => typeof t === 'string' ? t : Array.isArray(t) ? t.map(p => typeof p === 'string' ? p : (p && p.text) || '').join('') : '';
function tgJson(j) {
  const M = j && Array.isArray(j.messages) ? j.messages : j && j.chats && Array.isArray(j.chats.list) ? [].concat(...j.chats.list.map(c => c.messages || [])) : [];
  const L = []; M.forEach(m => { if (!m || m.type !== 'message' || !/^\d{4}-\d\d-\d\d/.test(m.date || '')) return; const x = tgTexto(m.text).trim(); if (x) L.push({ dia: m.date.slice(0, 10), de: String(m.from || '').trim() || '—', x }); }); return L;
}
function tgHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html'), L = []; let de = '—';
  doc.querySelectorAll('.message.default').forEach(m => {
    const f = m.querySelector('.from_name'); if (f) de = f.textContent.trim() || de;
    const d = m.querySelector('.date[title]'), tx = m.querySelector('.text'); if (!d || !tx) return;
    const k = (d.getAttribute('title') || '').match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/); if (!k) return;
    const dia = fecha(k[1], k[2], k[3]), x = tx.innerText != null && tx.innerText !== '' ? tx.innerText.trim() : tx.textContent.trim(); if (dia && x) L.push({ dia, de, x });
  });
  return L;
}
function junta(L, sel) {
  const varios = sel ? Object.keys(sel).filter(k => sel[k]).length > 1 : false, D = {};
  L.forEach(e => { if (sel && !sel[e.de]) return; (D[e.dia] = D[e.dia] || []).push((varios ? e.de + ': ' : '') + e.x); });
  return Object.keys(D).sort().map(dia => { let x = D[dia].join('\n'); if (x.length > 4000) x = x.slice(0, 3990) + ' […]'; return { dia, x }; });
}
// los días que el lector no entiende (para el asistente): con números pero sin nada reconocido
function dudosos(L, E) {
  const con = new Set(E.map(x => x.dia));
  return (L || []).filter(e => !con.has(e.dia) && /\d/.test(e.x) && /\b\d{1,2}\s*[x×]\s*\d|\d{2,4}\s*m\b|\d[.,']\d/.test(e.x));
}
G.DZ = { lee, leeDias, hazE, deCsv, deIa, csv, mapa, mapaHTML, CAMPOS, clave, claveRp, claveTxt, mismo, media, txt, tT, tCelda, tokensT, cabe, fechaCsv, revisa, diaCorto, bloc, tgJson, tgHtml, junta, dudosos, ORG, CSS, sin };
})(typeof window !== 'undefined' ? window : globalThis);
