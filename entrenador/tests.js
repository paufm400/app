/* Tests y competiciones · módulo compartido por la app del atleta y la del entrenador.
   Tipos de test, formularios, cálculos (las mismas fórmulas que las hojas «1. TEST DE CARRERA» y «2. TEST DE FUERZA»),
   gráficas (con los números y la escala ajustada a las marcas) y las vistas de Carrera, Fuerza y Competiciones.
   Un registro: {id, sec, tipo, dia, d:{…datos}, obs, arch:[{fid,n,tipo}], est: pend|ok|rech, por: at|ent, val:{t,nota,corr}} */
(function (G) {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { if (v == null || v === '') return null; const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : null; };
const n = (x, d) => (x == null || !isFinite(x)) ? '—' : Number(x).toLocaleString('es-ES', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
const sg = (x, d) => (x > 0 ? '+' : x < 0 ? '−' : '') + n(Math.abs(x), d);
// tiempos: «20,53», «1'38"56», «1:38.56», «2'05»… → segundos
function tiempo(v) {
  if (v == null) return null;
  const s = String(v).trim().replace(/\s/g, '').replace(/’/g, "'").replace(/[”″]/g, '"');
  if (!s) return null;
  const m = /^(\d+)['’:](\d{1,2})(?:["”.,:](\d{1,3}))?$/.exec(s);
  if (m) return +m[1] * 60 + +m[2] + (m[3] ? +('0.' + m[3]) : 0);
  const x = num(s);
  return x != null && x > 0 ? x : null;
}
function fT(s, sinCent) {   // 20,53 · 1'38"56 · 5'30" (sin centésimas si son 0 o si se pide)
  if (s == null || !isFinite(s)) return '—';
  if (sinCent) s = Math.round(s);
  if (s < 60) return sinCent ? Math.round(s) + '"' : n(s, 2);
  const cs = Math.round(s * 100), m = Math.floor(cs / 6000), e = Math.floor((cs % 6000) / 100), c = cs % 100;
  return m + "'" + String(e).padStart(2, '0') + '"' + (c ? String(c).padStart(2, '0') : '');
}
const fDia = iso => { const p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0].slice(2) : ''; };
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fDiaL = iso => { const p = String(iso || '').split('-'); return p.length === 3 ? (+p[2]) + ' ' + MES[+p[1] - 1].slice(0, 3) + ' ' + p[0] : ''; };
const media = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : null;
function recta(P) {   // mínimos cuadrados: y = a + b·x
  const k = P.length; if (k < 2) return null;
  const mx = media(P.map(p => p[0])), my = media(P.map(p => p[1]));
  const sxx = P.reduce((s, p) => s + (p[0] - mx) ** 2, 0); if (!sxx) return null;
  const b = P.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / sxx;
  return { a: my - b * mx, b };
}

// ---------- tipos ----------
const SEC = { carrera: 'Carrera', fuerza: 'Fuerza', compe: 'Competiciones' };
const SERIES = { s150: [150, 50], s300: [300, 50], s350: [350, 50], s600: [600, 100] };
const TT = {
  vam: { sec: 'carrera', n: 'VAM' }, s150: { sec: 'carrera', n: '150 m' }, s300: { sec: 'carrera', n: '300 m' }, s350: { sec: 'carrera', n: '350 m' }, s600: { sec: 'carrera', n: '600 m' },
  l30: { sec: 'carrera', n: '30 m lanzado' }, l20: { sec: 'carrera', n: '20 m lanzado' }, p30: { sec: 'carrera', n: '30 m parado' }, c30: { sec: 'carrera', n: '30 m con carga' }, x1080: { sec: 'carrera', n: '1080 Sprint' }, lact: { sec: 'carrera', n: 'Lactato' }, umb: { sec: 'carrera', n: 'Umbrales y zonas' }, smo2: { sec: 'carrera', n: 'SmO2 (Moxy)' },
  salto: { sec: 'fuerza', n: 'Salto vertical' }, horiz: { sec: 'fuerza', n: 'Saltos horizontales' }, iso: { sec: 'fuerza', n: 'Isometría' }, pesas: { sec: 'fuerza', n: 'Pesas' },
  compe: { sec: 'compe', n: 'Competición' }
};
const ORDEN = { carrera: ['vam', 's150', 's300', 's350', 's600', 'l30', 'l20', 'p30', 'c30', 'x1080', 'lact', 'umb', 'smo2'], fuerza: ['salto', 'horiz', 'iso', 'pesas'], compe: ['compe'] };
const SUP = ['Pista', 'Otra superficie'], SIS = ['Freelap', 'Vídeo', 'Fotocélulas', 'Cronómetro'];
const SALTOS = ['SJ', 'CMJ', 'AK', 'DJ'], MODS = ['Bilateral', 'Izquierda', 'Derecha'], CARGAS = ['0', '25', '50', '75', '100'], CAIDAS = ['20', '40', '60', '80'];
const LMIN = ['B', 0, 1, 3, 5, 7, 10, 15, 20, 25, 30];
const UMB = [['vt1', 'Umbral ventilatorio (VT1)'], ['vt2', 'Umbral anaeróbico (VT2)'], ['z2', 'Zona 2'], ['z4', 'Zona 4']];
const MUSC = ['Vasto lateral', 'Gemelo', 'Otro'];
const METODOS = ['Plataforma de fuerza', 'Plataforma de contacto', 'App de móvil', 'Otro'];
const HORIZ = [['pp', 'Pie parado'], ['bi', 'Bicuple izq.'], ['bd', 'Bicuple der.'], ['tr', 'Triple'], ['trl', 'Triple lanzado'], ['pe', 'Penta'], ['pel', 'Penta lanzado'], ['de', 'Décuple'], ['del', 'Décuple lanzado']];
// isometrías: objetivo en × tu peso (los KPI de la hoja «2. TEST DE FUERZA»); sin objetivo, sin semáforo
const ISO = [['tob', 'Tobillo · iso-push de carrera', 3.25], ['rod', 'Rodilla · iso-push de carrera', 4.5], ['cad', 'Cadera · iso-push de carrera', 0.68], ['flex', 'Flexión de rodilla (supino)', 0.55],
  ['isq', 'Isquios 90/20 a una pierna', 0.67], ['abd', 'Abducción de cadera 90°', 0.78], ['add', 'Aducción de cadera 90°', 0.66], ['ri', 'Rotación interna de cadera', 0.25], ['re', 'Rotación externa de cadera', 0.26],
  ['p90', 'Prensa 90°', null], ['p120', 'Prensa 120°', null]];
const ISO_N = Object.fromEntries(ISO.map(x => [x[0], x[1]])), ISO_O = Object.fromEntries(ISO.map(x => [x[0], x[2]]));
const SEM = [[100, 'Excelente', '#2563eb'], [85, 'Bueno', '#16a34a'], [65, 'Normal', '#eab308'], [0, 'Por debajo', '#dc2626']];
const semDe = p => SEM.find(x => p >= x[0]) || SEM[3];
const EJ = ['Sentadilla', 'Media sentadilla', 'Cargada', 'Arrancada', 'Press banca', 'Dominadas', 'Hip thrust', 'Peso muerto'];
const PRUEBAS = ['60 m', '100 m', '150 m', '200 m', '300 m', '400 m', '600 m', '800 m', '60 m vallas (hombres)', '60 m vallas (mujeres)', '100 m vallas', '110 m vallas', '400 m vallas'];
const PRUEBAS_REF = PRUEBAS.filter(p => !/^((150|300|600) m$|60 m vallas)/.test(p));   // las que admite el almacén en «Carreras de referencia»
const TRAMOS = { '60 m': [10, 20], '100 m': [10, 20, 50], '150 m': [50, 10], '200 m': [50, 100], '300 m': [50, 100], '400 m': [50, 100], '600 m': [100, 200], '800 m': [100, 200, 400] };
const VALLAS = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9', 'H10', 'Meta'];
const VALLA_M = [45, 80, 115, 150, 185, 220, 255, 290, 325, 360, 400];
const VALLAS_P = { '400 m vallas': VALLA_M, '110 m vallas': [13.72, 22.86, 32, 41.14, 50.28, 59.42, 68.56, 77.7, 86.84, 95.98, 110], '100 m vallas': [13, 21.5, 30, 38.5, 47, 55.5, 64, 72.5, 81, 89.5, 100], '60 m vallas (hombres)': [13.72, 22.86, 32, 41.14, 50.28, 60], '60 m vallas (mujeres)': [13, 21.5, 30, 38.5, 47, 60] };   // metros de cada valla y la meta
const etV = (P, i) => i === P.length - 1 ? 'Meta' : 'H' + (i + 1);   // en 60 m hay 5 vallas; en las demás, 10
const esVallas = p => Object.prototype.hasOwnProperty.call(VALLAS_P, p);
const distDe = p => parseInt(p, 10) || 0;
function puntos(d) {   // distancias de los acumulados de una competición
  if (esVallas(d.prueba)) return VALLAS_P[d.prueba].slice();
  const D = distDe(d.prueba), tr = num(d.tramo) || (TRAMOS[d.prueba] || [D])[0], P = [];
  for (let x = tr; x <= D + 1e-9; x += tr) P.push(x);
  if (P[P.length - 1] !== D) P.push(D);
  return P;
}
function nuevoD(tipo) {
  if (SERIES[tipo]) return { fmt: 'acu', t: [] };
  if (tipo === 'l30' || tipo === 'l20') return { t: [], sup: 'Pista', sis: 'Freelap' };
  if (tipo === 'p30' || tipo === 'c30') return { t: [], sup: 'Pista', sis: 'Freelap' };
  if (tipo === 'salto') return { s: 'CMJ', mod: 'Bilateral', carga: '0', caida: '20', h: [], tc: [], pl: {} };
  if (tipo === 'horiz') return { v: {} };
  if (tipo === 'iso') return { pr: 'tob' };
  if (tipo === 'pesas') return { ej: 'Sentadilla', mod: 'Bilateral', filas: [{}, {}, {}] };
  if (tipo === 'x1080') return { modo: 'Resistido', pf: {}, filas: [{}, {}, {}] };
  if (tipo === 'lact') return { nombre: '', rec: 'Pasiva', l: {} };
  if (tipo === 'umb') return { org: 'Campo', z: { vt1: {}, vt2: {}, z2: {}, z4: {} } };
  if (tipo === 'smo2') return { mus: 'Vasto lateral' };
  if (tipo === 'compe') return { prueba: '400 m', tramo: 50, t: [], pasos: true, p: [], at: [] };
  return {};
}

// ---------- cálculos ----------
// Perfil fuerza–velocidad del 30 m parado (Samozino y Morin): ajuste de x(t) = vmax·(t + τ·e^(−t/τ)) − vmax·τ a los acumulados,
// fuerza horizontal con el rozamiento del aire (20 °C, 760 mmHg), recta F–v → F0, V0, Pmax = F0·V0/4, RFmax y DRF.
function perfilFV(m, h, xs, ts) {
  if (!(m > 20) || !(h > 1) || xs.length < 4) return null;
  const err = (vm, tau) => { let e = 0; for (let i = 0; i < xs.length; i++) e += (vm * (ts[i] + tau * Math.exp(-ts[i] / tau)) - vm * tau - xs[i]) ** 2; return e; };
  let b = { vm: 8, tau: 1, e: Infinity };
  for (let vm = 4; vm <= 13; vm += 0.05) for (let tau = 0.3; tau <= 3; tau += 0.02) { const e = err(vm, tau); if (e < b.e) b = { vm, tau, e }; }
  for (let paso = 0.02; paso > 1e-4; paso /= 2) {   // afina alrededor del mejor
    let mejora = true;
    while (mejora) {
      mejora = false;
      for (const [dv, dt] of [[paso, 0], [-paso, 0], [0, paso / 2], [0, -paso / 2]]) {
        const vm = b.vm + dv, tau = b.tau + dt; if (tau <= 0.05) continue;
        const e = err(vm, tau); if (e < b.e) { b = { vm, tau, e }; mejora = true; }
      }
    }
  }
  const rho = 1.293 * (273 / 293), Af = 0.2025 * Math.pow(h, 0.725) * Math.pow(m, 0.425) * 0.266, k = 0.5 * rho * Af * 0.9;
  const P = [], tf = ts[ts.length - 1];
  for (let t = 0; t <= tf + 1e-9; t += 0.1) {
    const v = b.vm * (1 - Math.exp(-t / b.tau)), a = b.vm / b.tau * Math.exp(-t / b.tau), F = m * a + k * v * v;
    P.push({ t, v, F: F / m, RF: F / Math.sqrt(F * F + (m * 9.81) ** 2) });
  }
  const L = recta(P.map(p => [p.v, p.F])); if (!L || L.b >= 0) return null;
  const P3 = P.filter(p => p.t >= 0.3 - 1e-9), D = recta(P3.map(p => [p.v, p.RF]));
  const F0 = L.a, V0 = -L.a / L.b;
  return { vmax: b.vm, tau: b.tau, F0, V0, Pmax: F0 * V0 / 4, RFmax: Math.max(...P3.map(p => p.RF)) * 100, DRF: D ? D.b * 100 : null };
}
const tramosDe = (pts, acu) => {   // de acumulados (con huecos) a tramos [{de,a,t,v}]
  const T = []; let pd = 0, pt = 0;
  pts.forEach((x, i) => { const t = acu[i]; if (t == null) return; if (t > pt) T.push({ de: pd, a: x, t: t - pt, v: (x - pd) / (t - pt) }); pd = x; pt = t; });
  return T;
};
function calc(it) {
  const d = it.d || {}, tipo = it.tipo, R = { ms: [] };
  const M = (key, kn, m, mej, fmt) => { if (m != null && isFinite(m)) R.ms.push({ key, kn, m, mej, fmt }); };
  if (tipo === 'vam') {
    const dur = tiempo(d.dur), dist = num(d.dist);
    if (dur && dist) { R.vam = dist / dur; R.kmh = R.vam * 3.6; R.ritmo = 1000 / R.vam; }
    R.marca = R.vam ? n(R.vam, 2) + ' m/s' : '—';
    R.sub = R.vam ? n(R.kmh, 1) + ' km/h · ' + fT(R.ritmo, true) + '/km · ' + n(dist) + ' m en ' + fT(dur) : '';
    M('vam', 'VAM', R.vam, 'max', x => n(x, 2) + ' m/s');
  } else if (SERIES[tipo]) {
    const [D, paso] = SERIES[tipo], pts = []; for (let x = paso; x <= D; x += paso) pts.push(x);
    const raw = pts.map((_, i) => tiempo((d.t || [])[i]));
    let acu = raw;
    if (d.fmt === 'par') { let s = 0, ok = true; acu = raw.map(t => { if (t == null) { ok = false; return null; } s += t; return ok ? s : null; }); }
    R.T = tramosDe(pts, acu);
    R.total = acu[acu.length - 1];
    if (R.total) {
      R.vmed = D / R.total;
      const Ts = R.T.filter(x => x.a - x.de === paso);
      if (Ts.length >= 2) {
        const best = Ts.reduce((a, b) => b.v > a.v ? b : a), ult = Ts[Ts.length - 1], pen = Ts[Ts.length - 2];
        R.mejor = best; R.perd = (best.v - ult.v) / best.v * 100; R.ultMas = ult.t - pen.t;
      }
    }
    R.marca = fT(R.total);
    R.sub = R.total ? 'Vel. media ' + n(R.vmed, 2) + ' m/s' + (R.perd > 0.05 ? ' · pierde un ' + n(R.perd, 1) + ' % al final' : '') : 'Sin tiempo final';
    M(tipo, TT[tipo].n, R.total, 'min', fT);
  } else if (tipo === 'l30') {
    const t = [0, 1, 2].map(i => tiempo((d.t || [])[i]));
    R.T = t.map((x, i) => x ? { de: i * 10, a: i * 10 + 10, t: x, v: 10 / x } : null).filter(Boolean);
    if (R.T.length) { R.mejor10 = Math.min(...R.T.map(x => x.t)); R.mss = 10 / R.mejor10; }
    if (R.T.length === 3) R.total = t[0] + t[1] + t[2];
    R.marca = R.total ? fT(R.total) + ' s' : R.mejor10 ? fT(R.mejor10) + ' s (10 m)' : '—';
    R.sub = R.mss ? 'MSS ' + n(R.mss, 2) + ' m/s · mejor 10 m ' + n(R.mejor10, 2) : '';
    M('l30', '30 m lanzado · MSS', R.mss, 'max', x => n(x, 2) + ' m/s');
  } else if (tipo === 'l20') {
    const t = [0, 1, 2].map(i => tiempo((d.t || [])[i])).filter(Boolean);
    if (t.length) { R.mejor = Math.min(...t); R.eq10 = R.mejor / 2; R.mss = 20 / R.mejor; R.ints = t; }
    R.marca = R.mejor ? n(R.mejor, 2) + ' s' : '—';
    R.sub = R.mejor ? '10 m equivalente ≈ ' + n(R.eq10, 2) + ' · vel. máx. ≈ ' + n(R.mss, 2) + ' m/s' : '';
    M('l20', '20 m lanzado', R.mejor, 'min', x => n(x, 2) + ' s');
  } else if (tipo === 'p30' || tipo === 'c30') {
    const pts = [5, 10, 15, 20, 25, 30], acu = pts.map((_, i) => tiempo((d.t || [])[i]));
    R.T = tramosDe(pts, acu); R.total = acu[5];
    if (R.T.length) R.mejor5 = Math.max(...R.T.map(x => x.v));
    if (tipo === 'p30') {
      let h = num(d.alt); if (h > 3) h = h / 100;
      const ok = pts.map((x, i) => [x, acu[i]]).filter(p => p[1]);
      R.fv = perfilFV(num(d.masa), h, ok.map(p => p[0]), ok.map(p => p[1]));
      R.sub = R.fv ? 'Pmax ' + n(R.fv.Pmax, 1) + ' W/kg · F0 ' + n(R.fv.F0, 2) + ' N/kg' : R.mejor5 ? 'Mejor 5 m ' + n(R.mejor5, 2) + ' m/s' : '';
      M('p30', '30 m parado', R.total, 'min', x => n(x, 2) + ' s');
      if (R.fv) M('p30pmax', '30 m parado · Pmax', R.fv.Pmax, 'max', x => n(x, 1) + ' W/kg');
    } else {
      const peso = num(d.peso), carga = num(d.carga);
      if (peso && carga != null) R.pct = carga / peso * 100;
      R.sub = (carga != null ? n(carga, 1) + ' kg' + (R.pct != null ? ' (' + n(R.pct) + ' % de tu peso)' : '') : '') + (R.mejor5 ? ' · mejor 5 m ' + n(R.mejor5, 2) + ' m/s' : '');
      M('c30', '30 m con carga', R.total, 'min', x => n(x, 2) + ' s');
    }
    R.marca = R.total ? n(R.total, 2) + ' s' : '—';
  } else if (tipo === 'salto') {
    const h = (d.h || []).map(num).filter(x => x > 0), dj = d.s === 'DJ';
    if (h.length) { R.h = Math.max(...h); R.hi = (d.h || []).map(num).indexOf(R.h); }
    if (dj && R.h) { const tc = num((d.tc || [])[R.hi]); if (tc > 0) { R.tc = tc; R.rsi = R.h / 100 / (tc / 1000); } }
    R.met = d.met || ''; R.base = d.s === 'CMJ' && (d.mod || 'Bilateral') === 'Bilateral' && (d.carga || '0') === '0';
    if (d.s === 'CMJ' && R.h) { let td = num(d.td); if (td > 0 && td < 5) td *= 1000; if (td > 0) R.td = td; const pr = num((d.pl || {}).rsim); R.rsim = pr > 0 ? pr : R.td ? R.h / 100 / (R.td / 1000) : null; }
    R.nombre = d.s + (d.mod && d.mod !== 'Bilateral' ? ' ' + d.mod.toLowerCase() : '') + (d.s === 'CMJ' && d.carga && d.carga !== '0' ? ' con ' + d.carga + ' %' : '') + (dj ? ' ' + (d.caida || 20) + ' cm' : '');
    R.marca = R.h ? n(R.h, 1) + ' cm' : '—';
    R.sub = R.nombre + (R.rsi ? ' · RSI ' + n(R.rsi, 2) : '');
    const kS = d.s + ':' + (d.mod || 'Bilateral') + ':' + (d.s === 'CMJ' ? d.carga || '0' : '0') + ':' + (dj ? d.caida || '20' : '');
    M('salto:' + kS, R.nombre, R.h, 'max', x => n(x, 1) + ' cm');
    if (R.rsim) M('rsim:' + kS, R.nombre + ' · RSI-mod', R.rsim, 'max', x => n(x, 2));
    if (R.rsi) M('rsi:' + kS, R.nombre + ' · RSI', R.rsi, 'max', x => n(x, 2));
  } else if (tipo === 'horiz') {
    const v = d.v || {}; R.v = {};
    HORIZ.forEach(([k, nm]) => { const x = num(v[k]); if (x > 0) { R.v[k] = x; M('horiz:' + k, nm, x, 'max', y => n(y, 2) + ' m'); } });
    if (R.v.pe) R.pePorSalto = R.v.pe / 5;
    if (R.v.pe && R.v.pel) R.peGana = R.v.pel - R.v.pe;
    const pr = HORIZ.find(([k]) => R.v[k]);
    R.marca = pr ? n(R.v[pr[0]], 2) + ' m' : '—';
    R.sub = HORIZ.filter(([k]) => R.v[k]).map(([k, nm]) => nm + ' ' + n(R.v[k], 2)).slice(0, 3).join(' · ');
  } else if (tipo === 'iso') {
    const peso = num(d.peso), obj = ISO_O[d.pr];
    const lado = (pico, f100, t80) => { const P = num(pico); if (!(P > 0)) return null; const o = { pico: P, f100: num(f100), t80: num(t80) }; if (peso) { o.rel = P / (peso * 9.81); if (obj) { o.pct = o.rel / obj * 100; o.sem = semDe(o.pct); } } return o; };
    R.izq = lado(d.pi, d.f100i, d.t80i); R.der = lado(d.pd, d.f100d, d.t80d); R.obj = obj; R.nombre = ISO_N[d.pr] || 'Isometría';
    if (R.izq && R.der) { const a = R.izq.pico, b = R.der.pico; R.asim = Math.abs(a - b) / Math.max(a, b) * 100; R.fuerte = a > b ? 'izq.' : a < b ? 'der.' : ''; }
    const rels = [R.izq, R.der].filter(x => x && x.rel != null).map(x => x.rel);
    R.marca = rels.length ? rels.map(x => n(x, 2)).join(' · ') + ' ×' : [R.izq, R.der].filter(Boolean).map(x => n(x.pico) + ' N').join(' · ') || '—';
    R.sub = R.nombre + (R.asim != null ? ' · asimetría ' + n(R.asim) + ' %' : '');
    M('iso:' + d.pr, R.nombre, rels.length ? media(rels) : media([R.izq, R.der].filter(Boolean).map(x => x.pico)), 'max', x => rels.length ? n(x, 2) + ' × peso' : n(x) + ' N');
  } else if (tipo === 'pesas') {
    const F = (d.filas || []).map(f => ({ kg: num(f.kg), vm: num(f.vm), pm: num(f.pm), vp: num(f.vp), rep: num(f.rep) })).filter(f => f.kg != null);
    R.filas = F;
    if (F.length) R.max = Math.max(...F.map(f => f.kg));
    const P = F.filter(f => f.vm > 0).map(f => [f.kg, f.vm]), L = new Set(P.map(p => p[0])).size >= 2 ? recta(P) : null;
    if (L && L.b < 0) { R.lv = L; R.est = [1, 0.85, 0.5].map(v => ({ v, kg: Math.round((v - L.a) / L.b / 2.5) * 2.5 })).filter(x => x.kg > 0); R.p10 = -L.b * 10; R.p10pct = R.p10 / L.a * 100; const v1 = V1RM[d.ej]; if (v1 && L.a > v1) R.rm = (v1 - L.a) / L.b; R.pot = potDe(L); }
    R.marca = R.max != null ? n(R.max, 1) + ' kg' : '—';
    R.sub = (d.ej || '') + (F.length ? ' · ' + F.length + (F.length === 1 ? ' carga' : ' cargas') : '');
    M('pesas:' + d.ej, d.ej, R.max, 'max', x => n(x, 1) + ' kg');
    if (R.p10 != null) M('pesas:' + d.ej + ':p10', d.ej + ' · pérdida cada 10 kg', R.p10, 'min', x => n(x, 3) + ' m/s');
    if (R.rm > 0) M('pesas:' + d.ej + ':1rm', d.ej + ' · 1RM estimado', R.rm, 'max', x => n(x, 1) + ' kg');
    if (R.pot) M('pesas:' + d.ej + ':pmax', d.ej + ' · potencia máxima', R.pot.P, 'max', x => n(x) + ' W');
  } else if (tipo === 'lact') {
    const L = d.l || {}; R.bas = num(L.B); R.pts = LMIN.slice(1).map(mi => ({ mi, v: num(L['m' + mi]) })).filter(p => p.v != null && p.v >= 0);
    if (R.pts.length) { R.pico = R.pts.reduce((a, b) => b.v > a.v ? b : a); const ul = R.pts[R.pts.length - 1]; if (ul.mi > R.pico.mi) { R.ult = ul; R.acl = (R.pico.v - ul.v) / (R.pico.v - (R.bas || 0)) * 100; } if (R.bas != null) R.delta = R.pico.v - R.bas; }
    R.nombre = String(d.nombre || '').trim() || 'Test de lactato';
    R.marca = R.pico ? n(R.pico.v, 1) + ' mmol/L' : '—';
    R.sub = R.nombre + (R.pico ? ' · pico en el minuto ' + R.pico.mi : '');
    M('lact:' + R.nombre.toLowerCase(), R.nombre + ' · lactato pico', R.pico && R.pico.v, 'max', x => n(x, 1) + ' mmol/L');
  } else if (tipo === 'umb') {
    R.Z = UMB.map(([k, nm]) => { const z = (d.z || {})[k] || {}, r = tiempo(z.rit); return { k, nm, rit: r, v: r ? 1000 / r : null, fc: num(z.fc), lac: num(z.lac), smo2: num(z.smo2) }; }).filter(z => z.rit || z.fc || z.lac || z.smo2);
    const g = k => R.Z.find(z => z.k === k);
    if (g('vt2') && g('vt2').v) M('umb:vt2', 'Umbral anaeróbico · velocidad', g('vt2').v, 'max', x => n(x, 2) + ' m/s');
    if (g('vt1') && g('vt1').v) M('umb:vt1', 'Umbral ventilatorio · velocidad', g('vt1').v, 'max', x => n(x, 2) + ' m/s');
    const pr = R.Z.find(z => z.rit); R.marca = pr ? fT(pr.rit, true) + '/km' : R.Z.length ? R.Z.length + (R.Z.length === 1 ? ' zona' : ' zonas') : '—';
    R.sub = (pr ? pr.nm + ' · ' : '') + (d.org || '');
  } else if (tipo === 'smo2') {
    R.bas = num(d.bas); R.min = num(d.min); R.rec = num(d.rec); R.t12 = num(d.t12); R.thb = num(d.thb); R.mus = d.mus || 'Vasto lateral';
    if (R.bas != null && R.min != null) R.desat = R.bas - R.min;
    if (R.desat > 0 && R.rec != null) R.reox = (R.rec - R.min) / R.desat * 100;
    M('smo2:' + R.mus, 'SmO2 · ' + R.mus.toLowerCase() + ' · desaturación', R.desat, 'max', x => n(x, 1) + ' puntos');
    if (R.t12) M('smo2:t12:' + R.mus, 'SmO2 · ' + R.mus.toLowerCase() + ' · media recuperación', R.t12, 'min', x => n(x) + ' s');
    R.marca = R.min != null ? n(R.min, 1) + ' % mín.' : '—';
    R.sub = R.mus + (R.desat != null ? ' · baja ' + n(R.desat, 1) + ' puntos' : '') + (d.esf ? ' · ' + d.esf : '');
  } else if (tipo === 'x1080') {
    const pf = d.pf || {}, Pf = {}; ['F0', 'V0', 'Pmax', 'DRF', 'RFmax', 'vmax'].forEach(k => { const x = num(pf[k]); if (x != null) Pf[k] = x; }); R.pf = Pf; R.modo = d.modo || 'Resistido';
    const F = (d.filas || []).map(f => ({ kg: num(f.kg), v: num(f.v), t: num(f.t), dist: num(f.dist) })).filter(f => f.kg != null && f.v > 0);
    F.forEach(f => { f.vm = f.v; }); R.filas = F;
    const L = R.modo === 'Resistido' && new Set(F.map(f => f.kg)).size >= 2 ? recta(F.map(f => [f.kg, f.v])) : null;
    if (L && L.b < 0 && L.a > 0) { R.lv = L; R.p10 = -L.b * 10; R.p10pct = R.p10 / L.a * 100; R.kgOpt = -0.5 * L.a / L.b; R.kg10 = -0.1 * L.a / L.b; F.forEach(f => { f.dec = (1 - f.v / L.a) * 100; }); }
    if (Pf.Pmax) M('x1080', '1080 · Pmax', Pf.Pmax, 'max', x => n(x, 1) + ' W/kg');
    if (Pf.F0) M('x1080:f0', '1080 · F0', Pf.F0, 'max', x => n(x, 2) + ' N/kg');
    if (Pf.V0) M('x1080:v0', '1080 · V0', Pf.V0, 'max', x => n(x, 2) + ' m/s');
    if (Pf.DRF != null) M('x1080:drf', '1080 · DRF', Pf.DRF, 'max', x => sg(x, 1) + ' %');
    if (R.p10 != null) M('x1080:p10', '1080 · pérdida cada 10 kg', R.p10pct, 'min', x => n(x, 1) + ' %');
    if (!R.ms.length && F.length) M('x1080:v', '1080 · vel. máx.', Math.max(...F.map(f => f.v)), 'max', x => n(x, 2) + ' m/s');
    R.marca = Pf.Pmax ? n(Pf.Pmax, 1) + ' W/kg' : R.p10 != null ? '−' + n(R.p10pct, 1) + ' % cada 10 kg' : F.length ? n(Math.max(...F.map(f => f.v)), 2) + ' m/s' : '—';
    R.sub = R.modo + (F.length ? ' · ' + F.length + (F.length === 1 ? ' carga' : ' cargas') : '') + (Pf.F0 ? ' · F0 ' + n(Pf.F0, 2) + ' N/kg' : '') + (Pf.DRF != null ? ' · DRF ' + sg(Pf.DRF, 1) + ' %' : '');
  } else if (tipo === 'compe') {
    const P = puntos(d), acu = P.map((_, i) => tiempo((d.t || [])[i])), vallas = esVallas(d.prueba);
    R.P = P; R.T = tramosDe(P, acu);
    R.T.forEach((x, i) => { const p = num((d.p || [])[P.indexOf(x.a)]); if (d.pasos && p > 0) { x.pasos = p; x.lon = (x.a - x.de) / p; x.frec = p / x.t; } });
    const vm = R.T.length ? Math.max(...R.T.map(x => x.v)) : null;
    R.T.forEach(x => { x.pct = vm ? x.v / vm * 100 : null; });
    R.final = tiempo(d.marca) || acu[acu.length - 1] || null;
    const corta = vallas && d.prueba !== '400 m vallas';   // 60, 100 y 110 m vallas: solo de valla a valla, como en el PDF. El tramo final no lleva vallas y va aparte
    const rest = corta ? R.T.filter(x => x.de > 0 && x.a < distDe(d.prueba)) : R.T.length > 2 ? R.T.slice(1) : R.T;
    if (rest.length >= 2) {
      R.mejor = rest.reduce((a, b) => b.v > a.v + 1e-9 ? b : a);
      const tras = corta ? rest.filter(x => x.de >= R.mejor.a) : rest;
      R.peor = tras.length ? tras.reduce((a, b) => b.v < a.v - 1e-9 ? b : a) : null;
      if (R.peor) R.perd = Math.max(0, (R.mejor.v - R.peor.v) / R.mejor.v * 100);
      const ref = R.T[1] || R.T[0], ul = R.T[R.T.length - 1];
      if (ref && ul && ref !== ul && ref.frec && ul.frec) { R.cFrec = (ul.frec / ref.frec - 1) * 100; R.cLon = (ul.lon / ref.lon - 1) * 100; R.cVel = (ul.v / ref.v - 1) * 100; }
    }
    const D = distDe(d.prueba);
    if (!vallas && D >= 200 && R.T.length && R.T.every(x => 100 % (x.a - x.de) === 0 || x.a - x.de === 100)) {
      R.B = [];
      for (let b = 100; b <= D; b += 100) { const i = P.indexOf(b), j = P.indexOf(b - 100); const tb = acu[i], ta = b === 100 ? 0 : acu[j]; if (tb && (ta || b === 100)) R.B.push({ n: (b - 100) + '–' + b, t: tb - ta, v: 100 / (tb - ta), pct: R.final ? (tb - ta) / R.final * 100 : null }); }
      if (R.B.length < 2) R.B = null;
    }
    R.marca = R.final ? fT(R.final) : '—';
    R.sub = [d.compe, d.ronda, d.puesto ? d.puesto + '.º' : ''].filter(Boolean).join(' · ');
    M('compe:' + d.prueba, d.prueba, R.final, 'min', fT);
  }
  R.titulo = tipo === 'salto' ? (R.nombre || 'Salto') : tipo === 'iso' ? (R.nombre || 'Isometría') : tipo === 'pesas' ? (d.ej || 'Pesas') : tipo === 'compe' ? (d.prueba || 'Competición') : (TT[tipo] || {}).n || tipo;
  return R;
}
const cache = new WeakMap();
// ---------- personales propuestos desde la isometría (fila 79) ----------
// Reglas fijas, sin IA: aductor/abductor por debajo de 0,80 (riesgo) o de 0,90 (vigilar), como en ZCAD (Tyler y cols. 2001, Am J Sports Med:
// por debajo del 80 %, muchas más lesiones de aductor; el programa de Copenhague de Harøy y cols. 2019 las bajó un 41 %); asimetría entre piernas
// del 10 % o más (ZASIM); y por debajo del 65 % del objetivo (SEM «Por debajo»). Solo la última isometría de cada prueba de los últimos 120 días.
// Es una propuesta para el entrenador: la cambia, la añade a sus personales o la descarta. El readaptador también puede añadir personales.
const ISO_EJ = { tob: 'Elevación de talón isométrica', rod: 'Sentadilla isométrica (iso-push de rodilla)', cad: 'Iso-push de cadera', flex: 'Puente isométrico con talón en banco',
  isq: 'Isquios: isometría 90/20', abd: 'Abducción de cadera isométrica, de lado', add: 'Aducción isométrica (plancha de Copenhague corta)', ri: 'Rotación interna de cadera isométrica',
  re: 'Rotación externa de cadera isométrica', p90: 'Prensa isométrica a 90°', p120: 'Prensa isométrica a 120°' };
const MESC_P = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fDiaP = s => +s.slice(8, 10) + ' ' + MESC_P[+s.slice(5, 7) - 1];
function propIso(items, hoy) {
  const d0 = new Date(hoy + 'T12:00:00Z'); d0.setUTCDate(d0.getUTCDate() - 120); const desde = d0.toISOString().slice(0, 10);
  const U = {}; ordena((items || []).filter(x => x.tipo === 'iso' && x.est !== 'rech' && x.dia >= desde && x.dia <= hoy && (x.d || {}).pr)).forEach(x => { U[x.d.pr] = x; });
  const P = [], conAsim = {};
  // asimetría entre piernas
  Object.keys(U).forEach(pr => {
    const x = U[pr], R = C(x); if (R.asim == null || R.asim < 10) return;
    const flojo = R.izq.pico < R.der.pico ? 'izquierda' : 'derecha', alto = R.asim >= 15; conAsim[x.id] = 1;
    P.push({ key: 'iso-asim:' + x.id, niv: alto ? 'ro' : 'am', test: x.id,
      titulo: (ISO_N[pr] || 'Isometría') + ': asimetría del ' + n(R.asim) + ' %, más floja la ' + flojo,
      n: ISO_EJ[pr] + ' a una pierna · ' + flojo, dosis: (alto ? '3–4' : '3') + ' × 5 s al máximo, y 1 serie más con la ' + flojo,
      dias: alto ? [1, 4] : [3], origen: 'Isometría del ' + fDiaP(x.dia) + ': asimetría ' + n(R.asim) + ' %' });
  });
  // aductor / abductor (los dos tests, por cada pierna; la peor)
  const A = U.add, B = U.abd;
  if (A && B) {
    const Ra = C(A), Rb = C(B); let peor = null;
    [['izq', 'izquierda'], ['der', 'derecha']].forEach(([k, t]) => { const a = Ra[k], b = Rb[k]; if (!a || !b) return; const r = a.rel && b.rel ? a.rel / b.rel : a.pico / b.pico; if (!peor || r < peor.r) peor = { r, t }; });
    if (peor && peor.r < 0.9) {
      const alto = peor.r < 0.8;
      P.push({ key: 'iso-cad:' + A.id + ':' + B.id, niv: alto ? 'ro' : 'am', test: A.id,
        titulo: 'Aductor / abductor ' + n(peor.r, 2) + ' en la ' + peor.t + (alto ? ' (por debajo de 0,80)' : ' (por debajo de 0,90)'),
        n: 'Aductor: plancha de Copenhague progresiva', dosis: alto ? '2–3 × 6–10 por lado (o 15–30 s de isometría)' : '2 × 6–8 por lado',
        dias: alto ? [0, 3] : [3], origen: 'Isometría del ' + fDiaP(A.dia > B.dia ? A.dia : B.dia) + ': aductor/abductor ' + n(peor.r, 2) });
    }
  }
  // por debajo del objetivo (si no tiene ya la de asimetría de ese test)
  Object.keys(U).forEach(pr => {
    const x = U[pr], R = C(x); if (!R.obj || conAsim[x.id]) return;
    const bajos = [R.izq, R.der].filter(l => l && l.pct != null && l.pct < 65); if (!bajos.length) return;
    const pct = Math.min(...bajos.map(l => l.pct));
    P.push({ key: 'iso-obj:' + x.id, niv: 'am', test: x.id,
      titulo: (ISO_N[pr] || 'Isometría') + ': el ' + n(pct) + ' % de su objetivo (' + n(R.obj, 2) + ' × peso)',
      n: ISO_EJ[pr] + ' a las dos piernas', dosis: '3–4 × 5 s al máximo', dias: [1, 4], origen: 'Isometría del ' + fDiaP(x.dia) + ': ' + n(pct) + ' % del objetivo' });
  });
  return P.sort((a, b) => (a.niv === 'ro' ? 0 : 1) - (b.niv === 'ro' ? 0 : 1)).slice(0, 6);
}
// ---------- lo que lee el asistente de una captura, a un test de la app (asistente 2b, filas 72 y 33) ----------
// t: {tipo, dia, prueba, puntos:[{m, acu, par}], total, salto, mod, alturas:[cm], contactos:[ms], iso, izq, der, peso, nota} → {tipo, d} o null
const fIA = x => { let s = (Math.round(x * 1000) / 1000).toFixed(3); while (/\.\d*0$/.test(s)) s = s.slice(0, -1); return s.replace(/\.$/, '').replace('.', ','); };
const SER_IA = { s150: [150, 50], s300: [300, 50], s350: [350, 50], s600: [600, 100] };
function desdeIA(t) {
  if (!t || typeof t !== 'object') return null;
  const tipo = String(t.tipo || ''), pos = v => { const x = Number(v); return isFinite(x) && x > 0 ? x : null; };
  let pa = 0; const P = (Array.isArray(t.puntos) ? t.puntos : []).map(p => { const m = pos(p && p.m), acu0 = pos(p && p.acu), par0 = pos(p && p.par);
    const acu = acu0 != null ? acu0 : (pa != null && par0 != null ? pa + par0 : null), par = par0 != null ? par0 : (acu != null && pa != null ? acu - pa : null); pa = acu; return { m, acu, par }; }).filter(p => p.m != null);
  const tot = pos(t.total) != null ? pos(t.total) : P.length && P[P.length - 1].acu != null ? P[P.length - 1].acu : null;
  const en = m => P.find(p => Math.abs(p.m - m) < 0.01), ac = m => { const p = en(m); return p && p.acu != null ? fIA(p.acu) : ''; }, par = m => { const p = en(m); return p && p.par != null ? fIA(p.par) : ''; };
  if (tipo === 'l30') return { tipo, d: { t: [10, 20, 30].map(par), sup: 'Pista', sis: 'Freelap' } };
  if (tipo === 'l20') { const x = ac(20) || (tot != null ? fIA(tot) : ''); return { tipo, d: { t: x ? [x] : [], sup: 'Pista', sis: 'Freelap' } }; }
  if (tipo === 'p30' || tipo === 'c30') { const d = { t: [5, 10, 15, 20, 25, 30].map(ac), sup: 'Pista', sis: 'Freelap' }; if (!d.t[5] && tot != null) d.t[5] = fIA(tot); return { tipo, d }; }
  if (SER_IA[tipo]) { const [D, st] = SER_IA[tipo], tt = []; for (let x = st; x <= D; x += st) tt.push(ac(x)); if (!tt[tt.length - 1] && tot != null) tt[tt.length - 1] = fIA(tot); return { tipo, d: { fmt: 'acu', t: tt } }; }
  if (tipo === 'compe') {
    const pr = PRUEBAS.indexOf(t.prueba) >= 0 ? t.prueba : null; if (!pr) return null;
    const marca = tot != null ? fIA(tot) : '';
    if (esVallas(pr) || !P.length) return { tipo, d: { prueba: pr, tramo: (TRAMOS[pr] || [50])[0], t: [], marca, pasos: false, p: [], at: [] } };
    const D = distDe(pr), tr = P.length > 1 && P[0].m < D ? P[0].m : D, Ps = []; for (let x = tr; x <= D + 1e-9; x += tr) Ps.push(x); if (Ps[Ps.length - 1] !== D) Ps.push(D);
    return { tipo, d: { prueba: pr, tramo: tr, t: Ps.map(ac), marca, pasos: false, p: [], at: [] } };
  }
  if (tipo === 'salto') {
    const sa = SALTOS.indexOf(t.salto) >= 0 ? t.salto : 'CMJ', md = MODS.indexOf(t.mod) >= 0 ? t.mod : 'Bilateral';
    const h = (Array.isArray(t.alturas) ? t.alturas : []).map(pos).filter(x => x != null && x < 120).slice(0, 6), tc = (Array.isArray(t.contactos) ? t.contactos : []).map(pos).slice(0, h.length);
    if (!h.length) return null;
    const d = { s: sa, mod: md, carga: '0', caida: '20', h: h.map(fIA), tc: sa === 'DJ' ? tc.map(x => x != null && x < 2000 ? fIA(x) : '') : [], pl: {}, met: 'Plataforma de fuerza' };
    return { tipo, d };
  }
  if (tipo === 'iso') {
    const pr = ISO_N[t.iso] ? t.iso : null, a = pos(t.izq), b = pos(t.der), pe = pos(t.peso); if (!pr || (a == null && b == null)) return null;
    const d = { pr }; if (a != null && a < 20000) d.pi = fIA(a); if (b != null && b < 20000) d.pd = fIA(b); if (pe != null && pe >= 30 && pe <= 200) d.peso = fIA(pe);
    return { tipo, d };
  }
  return null;
}
const C = it => { let r = cache.get(it); if (!r) { r = calc(it); cache.set(it, r); } return r; };
const ordena = L => L.slice().sort((a, b) => a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : (a.t || 0) - (b.t || 0));
function serie(items, key) {   // registros con esa métrica, del más antiguo al más nuevo
  return ordena(items.filter(it => it.est !== 'rech')).map(it => { const m = C(it).ms.find(x => x.key === key); return m ? { it, m } : null; }).filter(Boolean);
}
const fDif = (m, dif) => (dif > 0 ? '+' : '−') + (m.fmt === fT ? n(Math.abs(dif), 2) + ' s' : m.fmt(Math.abs(dif)));
function anterior(items, it, key) { const S = serie(items, key), i = S.findIndex(x => x.it === it); return i > 0 ? S[i - 1] : null; }
function mejorDe(S) { if (!S.length) return null; const mx = S[0].m.mej === 'max'; return S.reduce((a, b) => (mx ? b.m.m > a.m.m : b.m.m < a.m.m) ? b : a); }

// ---------- gráficas (SVG con los números; la escala se ajusta a las marcas) ----------
const AZ = '#2f5fd0', NA = '#f97316', GR = '#94a3b8';
function escala(vs, o) {
  let lo = Math.min(...vs), hi = Math.max(...vs);
  if (o.desde0) lo = 0; else { const pd = Math.max(o.paso || 0, (hi - lo) * 0.35) || Math.abs(hi) * 0.1 || 1; lo = lo - pd; if (o.suelo != null) lo = Math.max(o.suelo, lo); }
  if (hi <= lo) hi = lo + 1; hi += (hi - lo) * 0.08;
  return [lo, hi];
}
// tamaño del número para que quepa en el ancho de su barra (sin pisar al de al lado)
const fsNum = (ts, bw, max) => { const an = t => [...String(t)].reduce((a, c) => a + (/[0-9]/.test(c) ? 0.65 : /[.,:' ]/.test(c) ? 0.32 : 0.7), 0), m = Math.max(...ts.map(an), 0.1); return Math.max(7.5, Math.min(max, Math.floor((bw - 2) / m * 10) / 10)); };
function barras(pts, o) {
  o = o || {};
  const vs = pts.map(p => p.v).filter(v => v != null && isFinite(v)); if (!vs.length) return '';
  const W = 340, H = o.alto || 150, pt = 20, pb = 24, pl = 30, fmt = o.fmt || (v => n(v, 2));
  const [lo, hi] = escala(o.linea != null ? vs.concat([o.linea]) : vs, o);
  const bw = (W - pl) / pts.length, y = v => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo)), fz = fsNum(pts.filter(p => p.v != null && isFinite(p.v)).map(p => fmt(p.v)), bw, bw < 30 ? 9.5 : 11.5);
  let s = '<svg class="ts-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.titulo || 'Gráfica') + '">';
  s += '<line x1="' + pl + '" x2="' + W + '" y1="' + y(lo) + '" y2="' + y(lo) + '" stroke="#9aa1ae"/>';
  s += '<text x="' + (pl - 4) + '" y="' + (y(lo) + 4) + '" font-size="10" text-anchor="end" fill="currentColor" opacity=".7">' + esc(lo === 0 ? '0' : o.fmtEje ? o.fmtEje(lo) : fmt(lo)) + '</text>';
  const corta = bw < 52 && pts.some(p => /–/.test(p.l || '')); let tx = '';   // los números, al final: la raya no los tacha
  pts.forEach((p, i) => {
    const cx = pl + i * bw + bw / 2;
    if (p.v != null && isFinite(p.v)) {
      const yy = Math.min(y(p.v), y(lo) - 2), w = Math.max(6, Math.min(46, bw * 0.62));
      s += '<rect x="' + (cx - w / 2) + '" y="' + yy + '" width="' + w + '" height="' + (y(lo) - yy) + '" rx="4" fill="' + (p.c || AZ) + '"/>';
      tx += '<text x="' + cx + '" y="' + (yy - 5) + '" font-size="' + fz + '" font-weight="800" text-anchor="middle" fill="currentColor">' + esc(fmt(p.v)) + '</text>';
    }
    s += '<text x="' + cx + '" y="' + (H - 7) + '" font-size="' + (bw < 30 ? 9 : 10.5) + '" text-anchor="middle" fill="currentColor" opacity=".75">' + esc(corta ? String(p.l).split('–').pop() : p.l) + '</text>';
  });
  if (o.linea != null) { const yl = y(o.linea); s += '<line x1="' + pl + '" x2="' + W + '" y1="' + yl + '" y2="' + yl + '" stroke="currentColor" stroke-dasharray="4 4" stroke-width="1.3" opacity=".8"/>'; }
  return s + tx + '</svg>' + (corta ? '<p class="ts-ley">Cada barra va hasta los metros de debajo.</p>' : '') + (o.linea != null && o.lineaTxt ? '<p class="ts-ley"><svg width="22" height="6" aria-hidden="true"><line x1="0" x2="22" y1="3" y2="3" stroke="currentColor" stroke-dasharray="4 4" stroke-width="1.5"/></svg>' + esc(o.lineaTxt) + '</p>' : '');
}
function linea(pts, o) {
  o = o || {};
  const vs = pts.map(p => p.v).filter(v => v != null && isFinite(v)); if (!vs.length) return '';
  const W = 340, H = o.alto || 160, pt = 24, pb = 24, pl = 30, pr = 16, fmt = o.fmt || (v => n(v, 2));
  const [lo, hi] = escala(vs, o), k = pts.length;
  const x = i => k === 1 ? (pl + W - pr) / 2 : pl + 8 + i * (W - pl - pr - 16) / (k - 1), y = v => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo));
  let s = '<svg class="ts-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.titulo || 'Evolución') + '">';
  s += '<line x1="' + pl + '" x2="' + W + '" y1="' + y(lo) + '" y2="' + y(lo) + '" stroke="#9aa1ae"/>';
  s += '<text x="' + (pl - 4) + '" y="' + (y(lo) + 4) + '" font-size="10" text-anchor="end" fill="currentColor" opacity=".7">' + esc(fmt(lo)) + '</text>';
  s += '<path d="' + pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ') + '" fill="none" stroke="' + AZ + '" stroke-width="2.5"/>';
  const paso = Math.ceil(k / 8);
  pts.forEach((p, i) => {
    const c = p.mejor ? NA : p.pend ? GR : AZ;
    s += '<circle cx="' + x(i) + '" cy="' + y(p.v) + '" r="' + (p.mejor ? 6 : 4.5) + '" fill="' + c + '"' + (p.pend ? ' stroke="' + AZ + '" stroke-dasharray="2 2"' : '') + '/>';
    if (k <= 10 || p.mejor || i === k - 1 || i % paso === 0) s += '<text x="' + x(i) + '" y="' + (y(p.v) - 9) + '" font-size="11" font-weight="800" text-anchor="middle" fill="currentColor">' + esc(fmt(p.v)) + '</text>';
    if (k <= 6 || i % paso === 0 || i === k - 1) s += '<text x="' + x(i) + '" y="' + (H - 7) + '" font-size="10" text-anchor="middle" fill="currentColor" opacity=".75">' + esc(p.l) + '</text>';
  });
  return s + '</svg>';
}
function fvSvg(fv, punto) {   // recta fuerza–velocidad
  const W = 340, H = 170, pl = 30, pb = 24, pt = 18, xmax = Math.ceil(fv.V0 + 0.5), ymax = Math.ceil(fv.F0 + 1);
  const x = v => pl + (W - pl - 10) * v / xmax, y = F => pt + (H - pt - pb) * (1 - F / ymax);
  let s = '<svg class="ts-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Perfil fuerza-velocidad">';
  s += '<line x1="' + pl + '" x2="' + W + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="#9aa1ae"/><line x1="' + pl + '" x2="' + pl + '" y1="' + pt + '" y2="' + y(0) + '" stroke="#9aa1ae"/>';
  s += '<line x1="' + x(0) + '" y1="' + y(fv.F0) + '" x2="' + x(fv.V0) + '" y2="' + y(0) + '" stroke="' + AZ + '" stroke-width="3"/>';
  s += '<circle cx="' + x(fv.V0 / 2) + '" cy="' + y(fv.F0 / 2) + '" r="6" fill="' + NA + '"/>';
  s += '<text x="' + (x(0) + 8) + '" y="' + (y(fv.F0) - 4) + '" font-size="11.5" font-weight="800" fill="currentColor">F0 ' + n(fv.F0, 2) + ' N/kg</text>';
  const xv = Math.min(W - 42, x(fv.V0));
  s += '<text x="' + xv + '" y="' + (H - 7) + '" font-size="11.5" font-weight="800" text-anchor="middle" fill="currentColor">V0 ' + n(fv.V0, 2) + ' m/s</text>';
  s += '<text x="' + (x(fv.V0 / 2) + 10) + '" y="' + (y(fv.F0 / 2) - 6) + '" font-size="11.5" font-weight="800" fill="' + NA + '">Pmax ' + n(fv.Pmax, 1) + ' W/kg</text>';
  for (let v = 0; v <= xmax; v += 3) if (Math.abs(x(v) - xv) > 50) s += '<text x="' + x(v) + '" y="' + (H - 7) + '" font-size="10" text-anchor="middle" fill="currentColor" opacity=".75">' + v + '</text>';
  return s + '</svg>';
}

// ---------- Paso V: semáforos con bibliografía, «¿Qué es?», perfil de salto, potencia de cada ejercicio y 1080 ----------
const CV = { az: '#2563eb', ve: '#16a34a', vo: '#15803d', am: '#eab308', na: '#f97316', ro: '#dc2626' };
const G0 = 9.81;
// Z: [[hasta (sin incluir), nombre, color, qué hacer?], …] de menos a más; el último, hasta Infinity
const nivel = (v, Z) => v == null || !isFinite(v) ? null : Z.find(z => v < z[0]) || Z[Z.length - 1];
function regla(v, Z, o) {   // barra con los tramos de colores, sus cortes y una marca en el valor
  o = o || {};
  const cortes = Z.slice(0, -1).map(z => z[0]), paso = cortes.length > 1 ? (cortes[cortes.length - 1] - cortes[0]) / (cortes.length - 1) : Math.abs(cortes[0] || 1) * 0.3;
  const lo = o.lo != null ? o.lo : cortes[0] - paso, hi = o.hi != null ? o.hi : cortes[cortes.length - 1] + paso, fmt = o.fmt || (x => n(x, 2));
  const W = 340, pl = 8, pr = 8, x = u => pl + (W - pl - pr) * (Math.max(lo, Math.min(hi, u)) - lo) / (hi - lo);
  let s = '<svg class="ts-svg ts-regla" viewBox="0 -7 ' + W + ' 59" role="img" aria-label="' + esc(o.titulo || 'Semáforo') + '">', a = lo;
  Z.forEach((z, i) => { const b = Math.min(hi, z[0]); if (b > a) s += '<rect x="' + x(a).toFixed(1) + '" y="22" width="' + Math.max(1, x(b) - x(a)).toFixed(1) + '" height="10" fill="' + z[2] + '"' + (i === 0 ? ' rx="3"' : '') + ' opacity=".9"/>'; a = Math.max(a, b); });
  cortes.forEach(c => { if (c > lo && c < hi) s += '<text x="' + x(c).toFixed(1) + '" y="46" font-size="9.5" text-anchor="middle" fill="currentColor" opacity=".7">' + esc(fmt(c)) + '</text>'; });
  if (v != null && isFinite(v)) { const xv = x(v); s += '<path d="M' + (xv - 6).toFixed(1) + ' 9 L' + (xv + 6).toFixed(1) + ' 9 L' + xv.toFixed(1) + ' 19 Z" fill="currentColor"/><text x="' + Math.max(18, Math.min(W - 18, xv)).toFixed(1) + '" y="5" font-size="11" font-weight="800" text-anchor="middle" fill="currentColor">' + esc(fmt(v)) + '</text>'; }
  return s + '</svg>';
}
// un dato con su semáforo: título, etiqueta de color, la regla, de dónde salen los cortes y qué hacer si sale bajo
function semBloque(tit, v, Z, o) {
  o = o || {};
  const z = nivel(v, Z); if (!z) return '';
  const rec = o.rec ? o.rec(z) : z[3];
  return '<div class="ts-semb"><div class="ts-semh"><b>' + esc(tit) + '</b><span class="ts-semc" style="background:' + z[2] + ';color:' + (z[2] === CV.am ? '#422006' : '#fff') + '">' + esc(z[1]) + '</span></div>' + regla(v, Z, o)
    + (o.ref ? '<p class="ts-fuente">' + esc(o.ref) + '</p>' : '') + (rec && typeof rec === 'string' ? '<p class="ts-rec"><b>Qué hacer:</b> ' + esc(rec) + '</p>' : '') + '</div>';
}
const que = t => '<details class="ts-que"><summary>¿Qué es?</summary><p>' + t + '</p></details>';
const queDe = (t, d) => { const k = t === 'salto' ? (d && d.s) || 'CMJ' : SERIES[t] ? 'serie' : t; return EXPL[k] ? que(EXPL[k]) : ''; };
const EXPL = {
  vam: 'La <b>VAM</b> (velocidad aeróbica máxima) es la velocidad más baja a la que llegas a tu consumo máximo de oxígeno. Sale de un test: distancia ÷ tiempo. Con ella se calculan tus ritmos aeróbicos y, junto a tu velocidad máxima (MSS), tu reserva anaeróbica.',
  serie: 'Un test a tope con parciales. Dice tu tiempo y cómo repartes la velocidad. La <b>pérdida final</b> es cuánto cae tu velocidad del mejor tramo al último: tu resistencia a la velocidad.',
  l30: 'Velocidad máxima lanzada: corres 30 m ya lanzado y se mide cada 10 m. Tu mejor 10 m da la <b>MSS</b> (velocidad máxima de sprint, en m/s).',
  l20: 'Velocidad lanzada en 20 m. El 10 m equivalente es la mitad del tiempo y la velocidad máxima sale de los 20 m (≈).',
  p30: 'Aceleración desde parado, con tiempos cada 5 m. Con tu peso y tu altura sale el <b>perfil fuerza–velocidad del sprint</b> (Samozino y Morin): <b>F0</b>, la fuerza horizontal para arrancar (N/kg); <b>V0</b>, tu velocidad máxima teórica; <b>Pmax</b>, la potencia máxima; <b>RFmax</b>, el % de tu fuerza que va hacia delante al arrancar; y <b>DRF</b>, cuánto pierdes de ese % por cada m/s que ganas (cuanto más cerca de 0, mejor).',
  c30: 'Sprint con carga (trineo o chaleco): cuánto te baja la velocidad frente al mismo test sin carga.',
  x1080: 'El <b>1080 Sprint</b> es un motor que te frena (resistido) o te ayuda (asistido) con una carga exacta y mide tu velocidad todo el rato. Da tu perfil fuerza–velocidad del sprint y la velocidad con cada carga: con ellas se ve cuánto pierdes cada 10 kg y qué carga usar para cada objetivo.',
  CMJ: '<b>CMJ</b>: salto con contramovimiento, manos en la cintura. Mide la potencia de tus piernas aprovechando el ciclo estiramiento-acortamiento. <b>RSI modificado</b> = altura (m) ÷ tiempo hasta despegar (s): cuánto saltas y lo rápido que lo haces. Solo se compara bien con saltos medidos igual (la altura cambia según el aparato).',
  SJ: '<b>SJ</b> (squat jump): desde 90°, quieto 2–3 s y sin contramovimiento. Mide tu fuerza concéntrica.',
  AK: '<b>Abalakov</b>: CMJ con los brazos. La diferencia con el CMJ es lo que te ayudan los brazos.',
  DJ: '<b>Drop jump</b>: te dejas caer de un cajón y rebotas lo más alto y lo más rápido que puedas. <b>RSI</b> = altura (m) ÷ contacto (s): tu fuerza reactiva. Con menos de 250 ms de contacto es un ciclo estiramiento-acortamiento rápido, el del sprint.',
  horiz: 'Saltos horizontales: pie parado (1 salto), bicuple (2), triple (3), penta (5) y décuple (10). Los <b>metros por salto</b> dicen cuánto mantienes la distancia salto a salto (fuerza reactiva horizontal). Los lanzados, cuánto aprovechas la velocidad de entrada.',
  iso: 'Isometría: la fuerza máxima contra algo que no se mueve, medida con una plataforma. Se compara con tu peso (× peso) y con un objetivo. <b>F 100 ms</b>: la fuerza en los primeros 100 ms (rapidez). <b>Al 80 %</b>: lo que tardas en llegar al 80 % de tu máximo.',
  pesas: '<b>Perfil carga–velocidad</b>: con varias cargas y la velocidad media de la barra (encoder) se traza una recta. Con ella se estima tu 1RM sin llegar al fallo, cuánta velocidad pierdes cada 10 kg y con qué kilos trabajas cada cualidad. La <b>potencia</b> = fuerza × velocidad (kilos × 9,81 × m/s): su curva tiene un máximo, tu carga de potencia máxima.',
  compe: 'El análisis de tu carrera: tiempo y velocidad de cada tramo, dónde pierdes y, con los pasos, si es por frecuencia o por amplitud. En 60, 100, 200, 400 y vallas (100, 110 y 400 m vallas), además, <b>frente a la base de datos</b>, con más de 31.000 carreras: los atletas de élite, internacionales y nacionales, tramo a tramo, y los de tu franja de marca (a qué marca equivale cada tramo y, según la prueba, la velocidad máxima, las dos mitades, la salida a la H1, el final o los pasos). En 400 m vallas, también tu tipo de atleta y tu ritmo de pasos.',
  lact: 'El <b>lactato</b> se mide con una gota de sangre del dedo o de la oreja. El basal, en reposo; después del esfuerzo, al acabar y en varios minutos. El <b>pico</b> dice cuánto has tirado de la vía rápida (glucolítica); lo que baja después, lo bien que lo quitas.',
  umb: 'Los <b>umbrales</b> son los cambios de intensidad del cuerpo. El <b>ventilatorio (VT1)</b>: hasta ahí puedes hablar y aguantar mucho tiempo. El <b>anaeróbico (VT2)</b>: el ritmo más alto que aguantas sin que el lactato se dispare (sobre 4 mmol/L), unos 30–60 min. <b>Zona 2</b>: rodaje suave, debajo del VT1. <b>Zona 4</b>: alrededor del umbral anaeróbico.',
  smo2: 'El <b>SmO2</b> es el % de oxígeno en el músculo, medido con un sensor de luz (Moxy) pegado a la pierna. Baja cuando el músculo usa más oxígeno del que le llega y sube al recuperar. La <b>THb</b> es la sangre que hay en esa zona.',
  fvs: '<b>Perfil fuerza–velocidad del salto</b> (Samozino, método simple): con el salto sin carga y con 2 o más cargas sale tu recta fuerza–velocidad (F0, V0 y Pmax). Comparada con tu perfil óptimo (el que te haría saltar más con la misma potencia), dice si te falta fuerza o velocidad. Hace falta tu <b>distancia de empuje</b>: la longitud de la pierna estirada (del trocánter a la punta del pie, de puntillas) menos la altura del trocánter en la posición de 90°.'
};
// ---- perfil fuerza–velocidad del salto (Samozino): F = (m + carga)/m · g · (h/hpo + 1) y v = √(2gh)/2, en N/kg y m/s
function hSalto(F0, V0, hpo) {   // la altura que da un perfil: g·(h/hpo + 1) = F0·(1 − √(2gh) / (2·V0))
  if (!(F0 > G0) || !(V0 > 0) || !(hpo > 0)) return 0;
  let a = 0, b = 3;
  for (let i = 0; i < 60; i++) { const h = (a + b) / 2; if (F0 * (1 - Math.sqrt(2 * G0 * h) / (2 * V0)) - G0 * (h / hpo + 1) > 0) a = h; else b = h; }
  return (a + b) / 2;
}
function sfvOpt(Pmax, hpo) {   // la pendiente F–v que da el salto más alto con esa Pmax
  const h = s => hSalto(2 * Math.sqrt(Pmax * s), 2 * Math.sqrt(Pmax / s), hpo);
  let a = Math.log(0.5), b = Math.log(500);
  for (let i = 0; i < 90; i++) { const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3; if (h(Math.exp(m1)) < h(Math.exp(m2))) a = m1; else b = m2; }
  return -Math.exp((a + b) / 2);
}
function perfilSalto(L, hpo) {   // L: [{h (cm), m (kg, su peso), c (kg de carga)}] con 2 cargas distintas o más
  if (!(hpo > 0.1 && hpo < 0.8)) return null;
  const Q = L.filter(x => x.h > 0 && x.m > 20 && x.c != null);
  if (new Set(Q.map(x => Math.round(x.c * 10))).size < 2) return null;
  const P = Q.map(x => { const h = x.h / 100; return { v: Math.sqrt(2 * G0 * h) / 2, F: (x.m + x.c) / x.m * G0 * (h / hpo + 1), c: x.c, h: x.h, m: x.m }; });
  const r = recta(P.map(p => [p.v, p.F])); if (!r || !(r.b < 0)) return null;
  const F0 = r.a, V0 = -r.a / r.b, Pmax = F0 * V0 / 4, opt = sfvOpt(Pmax, hpo), ratio = r.b / opt * 100;
  return { F0, V0, Pmax, Sfv: r.b, opt, ratio, imb: Math.abs(100 - ratio), P, hpo, hOpt: hSalto(2 * Math.sqrt(-Pmax * opt), 2 * Math.sqrt(Pmax / -opt), hpo) * 100, hAct: hSalto(F0, V0, hpo) * 100 };
}
// ---- potencia de un ejercicio con su recta carga–velocidad (v = a + b·kg): P = kg · 9,81 · v, máxima en kg = −a / (2b)
const V1RM = { 'Sentadilla': 0.32, 'Media sentadilla': 0.32, 'Press banca': 0.17, 'Peso muerto': 0.14 };
function potDe(L) { if (!L || !(L.b < 0) || !(L.a > 0)) return null; const kg = -L.a / (2 * L.b); return { kg, P: G0 * kg * (L.a + L.b * kg) }; }
function potSvg(R) {   // la curva de potencia con el eje ajustado a la curva (no desde 0), para que se vea la curva y no una recta
  const L = R.lv, pm = R.pot, F = R.filas.filter(f => f.vm > 0); if (!L || !pm || !F.length) return '';
  const kmin = Math.min(...F.map(f => f.kg)), kmax = Math.max(...F.map(f => f.kg)), lejos = pm.kg > kmax * 1.6 || pm.kg < kmin * 0.4;
  const x0 = Math.max(0, Math.min(kmin, lejos ? kmin : pm.kg) * 0.8), x1 = Math.max(kmax, lejos ? kmax : pm.kg) * 1.12, P = k => G0 * k * (L.a + L.b * k);
  const pts = F.map(f => ({ kg: f.kg, p: G0 * f.kg * f.vm })), med = F.filter(f => f.pm > 0).map(f => ({ kg: f.kg, p: f.pm }));
  const ys = [P(x0), P(x1), lejos ? -Infinity : pm.P].concat(pts.map(q => q.p), med.map(q => q.p)).filter(v => isFinite(v) && v > 0);
  let lo = Math.min(...ys), hi = Math.max(...ys); const pad = (hi - lo) * 0.18 || hi * 0.1; lo = Math.max(0, lo - pad); hi += pad;
  const { T } = marcasEje(lo, hi), W = 340, H = 180, pl = 40, pr = 12, pt = 18, pb = 26, x = k => pl + (W - pl - pr) * (k - x0) / (x1 - x0), y = v => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo));
  let s = '<svg class="ts-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Curva de potencia">';
  T.filter(v => v >= lo && v <= hi).forEach(v => { s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" stroke="currentColor" opacity=".1"/><text x="' + (pl - 4) + '" y="' + (y(v) + 3.5).toFixed(1) + '" font-size="9.5" text-anchor="end" fill="currentColor" opacity=".65">' + esc(n(v)) + '</text>'; });
  let d = ''; for (let i = 0; i <= 60; i++) { const k = x0 + (x1 - x0) * i / 60, v = P(k); if (v > lo) d += (d ? 'L' : 'M') + x(k).toFixed(1) + ' ' + y(v).toFixed(1); }
  s += '<path d="' + d + '" fill="none" stroke="' + AZ + '" stroke-width="2.5" opacity=".75"/>';
  pts.forEach(q => { s += '<circle cx="' + x(q.kg).toFixed(1) + '" cy="' + y(q.p).toFixed(1) + '" r="5" fill="' + AZ + '"/><text x="' + x(q.kg).toFixed(1) + '" y="' + (y(q.p) + 16).toFixed(1) + '" font-size="10.5" font-weight="800" text-anchor="middle" fill="currentColor">' + esc(n(q.p)) + '</text><text x="' + x(q.kg).toFixed(1) + '" y="' + (H - 6) + '" font-size="10" text-anchor="middle" fill="currentColor" opacity=".75">' + esc(n(q.kg, 1)) + ' kg</text>'; });
  med.forEach(q => { s += '<rect x="' + (x(q.kg) - 4).toFixed(1) + '" y="' + (y(q.p) - 4).toFixed(1) + '" width="8" height="8" fill="' + NA + '" transform="rotate(45 ' + x(q.kg).toFixed(1) + ' ' + y(q.p).toFixed(1) + ')"/>'; });
  if (!lejos) s += '<circle cx="' + x(pm.kg).toFixed(1) + '" cy="' + y(pm.P).toFixed(1) + '" r="6.5" fill="none" stroke="' + NA + '" stroke-width="2.5"/><text x="' + x(pm.kg).toFixed(1) + '" y="' + (y(pm.P) - 10).toFixed(1) + '" font-size="11" font-weight="800" text-anchor="middle" fill="' + NA + '">Pmax ' + esc(n(pm.P)) + ' W · ' + esc(n(pm.kg, 1)) + ' kg</text>';
  return s + '</svg>' + nota('Potencia (W) = kilos × 9,81 × velocidad media. Azul: con tus velocidades; la curva sale de tu recta carga–velocidad' + (med.length ? '; rombos naranjas: la potencia media que dio el encoder' : '') + '. La escala no empieza en 0, para que se vea la curva.' + (lejos ? ' Tu potencia máxima cae lejos de lo que has levantado (≈ ' + n(pm.kg) + ' kg): para verla, mete cargas más cerca.' : ''));
}
// zonas de velocidad (VBT; Mann et al.): los kilos de cada zona con tu recta
const ZV = [[1.3, null, 'Velocidad–fuerza'], [1.0, 1.3, 'Velocidad–fuerza (rápida)'], [0.75, 1.0, 'Fuerza–velocidad'], [0.5, 0.75, 'Fuerza acelerativa'], [null, 0.5, 'Fuerza máxima']];
function zonasVel(L) {
  if (!L || !(L.b < 0)) return '';
  const kg = v => Math.max(0, Math.round((v - L.a) / L.b / 2.5) * 2.5);
  const F = [['Fuerza máxima', '< 0,50 m/s', '≥ ' + n(kg(0.5), 1) + ' kg'], ['Fuerza acelerativa', '0,50–0,75', n(kg(0.75), 1) + '–' + n(kg(0.5), 1) + ' kg'], ['Fuerza–velocidad', '0,75–1,00', n(kg(1.0), 1) + '–' + n(kg(0.75), 1) + ' kg'], ['Velocidad–fuerza', '1,00–1,30', (kg(1.3) > 0 ? n(kg(1.3), 1) : '0') + '–' + n(kg(1.0), 1) + ' kg']];
  return '<p class="ts-st">Con qué kilos trabajas cada cualidad</p><div class="ts-tab ts-t3"><div><span>Cualidad</span><b>m/s</b><b>Kilos</b></div>' + F.map(r => '<div><span>' + r[0] + '</span><b>' + r[1] + '</b><b>' + r[2] + '</b></div>').join('') + '</div><p class="ts-fuente">Zonas de velocidad de la barra para sentadilla y similares (entrenamiento basado en la velocidad, Mann y cols.). Los kilos salen de tu recta: valen mientras no cambie.</p>';
}
// ---- carrera: la MSS sale de la más alta de tus últimos tests de velocidad (30 m lanzado, 20 m lanzado y el mejor 5 m del 30 m parado)
function mssDe(items) {
  const ul = t => { const L = ordena((items || []).filter(x => x.tipo === t && x.est !== 'rech')); return L.length ? L[L.length - 1] : null; };
  const l = ul('l30'), l2 = ul('l20'), p = ul('p30'), F = [];
  if (l && C(l).mss) F.push({ v: C(l).mss, src: '30 m lanzado', it: l });
  if (l2 && C(l2).mss) F.push({ v: C(l2).mss, src: '20 m lanzado', it: l2, aprox: true });
  if (p && C(p).mejor5) F.push({ v: C(p).mejor5, src: '30 m parado (mejor 5 m)', it: p });
  if (!F.length) return null;
  const b = F.reduce((a, x) => x.v > a.v ? x : a);
  return Object.assign({ ext: p && C(p).fv ? C(p).fv.vmax : null, extIt: p, todas: F }, b);
}
const mssTxt = M => 'MSS <b>' + n(M.v, 2) + ' m/s</b>: la más alta de tus últimos tests de velocidad (' + M.todas.map(x => esc(x.src) + ' ' + n(x.v, 2)).join(' · ') + '; la tuya, del ' + esc(M.src) + ' del ' + fDia(M.it.dia) + ').' + (M.ext ? ' Tu 30 m parado extrapola ' + n(M.ext, 2) + ' m/s de velocidad máxima teórica.' : '');
// semáforos de 400 m y 400 m vallas (tus escalas y una propuesta para el 400)
const ZPAR = [[0.10, 'Mantiene', CV.ve], [0.15, 'Pierde poco', CV.am], [0.20, 'Pierde', CV.na], [Infinity, 'Pierde mucho', CV.ro]];
const ZMP = [[0.75, 'Excelente', CV.vo], [1.0, 'Bueno', CV.ve], [1.1, 'Regular', CV.am], [1.2, 'Flojo', CV.na], [Infinity, 'Mucha diferencia', CV.ro]];
const REC_400 = 'Resistencia a la velocidad: series de 150–300 m a ritmo de 400 con recuperación incompleta. Y mira el reparto: si pasas el 200 demasiado rápido, la pérdida del final se dispara.';
const ZP400 = [[12, 'Buen reparto', CV.ve], [16, 'Normal', CV.am, REC_400], [20, 'Mucha pérdida', CV.na, REC_400], [Infinity, 'Pérdida muy grande', CV.ro, REC_400]];
const ZT400 = [[5, '', CV.ve], [10, '', CV.am], [15, '', CV.na], [Infinity, '', CV.ro]];
const chipZ = (v, Z, txt) => { const z = nivel(v, Z); return z ? '<span class="ts-semc ts-semp" style="background:' + z[2] + ';color:' + (z[2] === CV.am ? '#422006' : '#fff') + '">' + esc(txt) + '</span>' : esc(txt); };
const leyZ = (Z, f) => '<p class="ts-ley ts-leyz">' + Z.map((z, i) => '<span><i style="background:' + z[2] + '"></i>' + esc(f(i === 0 ? null : Z[i - 1][0], z[0])) + '</span>').join('') + '</p>';
const tramoTxt = (a, b, u, dd) => { dd = dd == null ? 2 : dd; return a == null ? 'menos de ' + n(b, dd) + u : b === Infinity ? n(a, dd) + u + ' o más' : n(a, dd) + '–' + n(b, dd) + u; };
// ---- horizontales: metros por salto y relaciones (sin semáforo: no hay valores de referencia publicados fiables)
function horizBloque(R) {
  const v = R.v, bic = v.bi && v.bd ? (v.bi + v.bd) / 2 : v.bi || v.bd || null;
  const S = [['Pie parado', v.pp, 1], ['Bicuple', bic, 2], ['Triple', v.tr, 3], ['Penta', v.pe, 5], ['Décuple', v.de, 10]].filter(s => s[1] > 0);
  let o = '';
  if (S.length >= 2) {
    const ref = v.pp || null;
    o += '<p class="ts-st">Metros por salto</p>' + barras(S.map(s => ({ l: s[0], v: s[1] / s[2] })), { fmt: x => n(x, 2), titulo: 'Metros por salto', suelo: 0 });
    if (ref) o += nota('En % de tu pie parado: ' + S.slice(1).map(s => s[0].toLowerCase() + ' <b>' + n(s[1] / s[2] / ref * 100) + ' %</b>').join(' · ') + '. Cuanto más cerca del 100 %, mejor mantienes la distancia salto a salto.');
  }
  const Rl = [];
  if (v.pp && bic) Rl.push(['Bicuple / pie parado', n(bic / v.pp, 2) + ' ×']);
  if (v.pp && v.tr) Rl.push(['Triple / pie parado', n(v.tr / v.pp, 2) + ' ×']);
  if (bic && v.tr) Rl.push(['Triple / bicuple', n(v.tr / bic, 2) + ' ×']);
  [['tr', 'trl', 'Triple lanzado / parado'], ['pe', 'pel', 'Penta lanzado / parado'], ['de', 'del', 'Décuple lanzado / parado']].forEach(([a, b, t]) => { if (v[a] && v[b]) Rl.push([t, n(v[b] / v[a], 2) + ' × (' + sg((v[b] / v[a] - 1) * 100) + ' %)']); });
  if (Rl.length) o += '<p class="ts-st">Relaciones</p><div class="ts-tab">' + Rl.map(r => '<div><span>' + r[0] + '</span><b>' + r[1] + '</b></div>').join('') + '</div><p class="ts-fuente">Sin semáforo: no hay valores de referencia publicados que sirvan para todos. Compáralo contigo mismo y con tu grupo.</p>';
  return o;
}
// ---- semáforos: [hasta (sin incluir), nombre, color, qué hacer]
const ZRSIM = {   // RSI modificado del CMJ: cuartiles de Sole y cols. 2018 (NCAA D-I, plataforma de fuerza)
  H: [[0.352, 'Bajo · 25 % inferior', CV.ro, 1], [0.419, 'Medio-bajo', CV.am, 1], [0.492, 'Medio-alto', CV.ve], [Infinity, 'Alto · 25 % superior', CV.vo]],
  M: [[0.248, 'Bajo · 25 % inferior', CV.ro, 1], [0.308, 'Medio-bajo', CV.am, 1], [0.379, 'Medio-alto', CV.ve], [Infinity, 'Alto · 25 % superior', CV.vo]]
};
const REC_DJ = 'Pliometría reactiva progresiva, 2 veces por semana: comba, rebotes de tobillo y drop jumps desde 20–30 cm con la consigna «tocar y salir». Si el contacto pasa de 250 ms, baja el cajón.';
const ZRSI = [[1.0, 'Bajo', CV.ro, REC_DJ], [1.5, 'Mejorable', CV.na, REC_DJ], [2.0, 'Medio', CV.am, REC_DJ], [2.5, 'Bueno', CV.ve], [Infinity, 'Muy bueno', CV.vo]];
const ZTC = [[200, 'Muy corto', CV.vo], [250, 'Corto · ciclo rápido', CV.ve], [Infinity, 'Largo · ciclo lento', CV.na, 'Baja el cajón hasta que el contacto quede por debajo de 250 ms: la consigna es «el suelo quema». Con más de 250 ms trabajas un ciclo lento, no el de los apoyos del sprint.']];
const ZELAS = [[0, 'No usas el contramovimiento', CV.ro, 'Primero, la técnica: en el CMJ baja y sube sin pausa; el SJ, desde 90° y quieto 2–3 s. Si se repite: CMJ seguidos, saltos al cajón con contramovimiento rápido y excéntricos.'],
  [6, 'Bajo', CV.na, 'Aprovechas poco la elasticidad: pliometría con contramovimiento (CMJ seguidos, multisaltos, drop jumps bajos) 2 veces por semana.'], [20, 'Normal', CV.ve],
  [Infinity, 'Alto · mira tu SJ', CV.am, 'Tu CMJ va bien, pero tu SJ (fuerza desde parado) se queda atrás: fuerza máxima y concéntrica (sentadilla, SJ con carga, arrancadas desde parado).']];
const ZCAD = [[0.8, 'Riesgo', CV.ro, 'Fortalece el aductor 2–3 veces por semana: plancha de Copenhague progresiva, aducción isométrica con balón entre las rodillas y sentadilla lateral, hasta llegar a 0,90 o más.'],
  [0.9, 'Vigilar', CV.am, 'Añade 1–2 ejercicios de aductor por semana (plancha de Copenhague, aducción con balón) y repite el test en 4–6 semanas.'], [Infinity, 'Equilibrado', CV.ve]];
const ZASIM = [[10, 'Simétrico', CV.ve], [15, 'Vigilar', CV.am, 'Trabajo a una pierna con la más floja (isometrías y saltos a una pierna) y repite el test.'], [Infinity, 'Asimétrico', CV.ro, 'Más trabajo a una pierna con la más floja hasta bajar del 10 %. Si hay molestias, coméntalo con la readaptadora.']];
const ZFV = [[60, 'Déficit de fuerza alto', CV.ro, 'Sobre todo fuerza. De 6 ejercicios a la semana: 3 de fuerza (sentadilla al 80–90 % de 1RM, prensa o peso muerto al 90–95 %), 2 de fuerza-potencia (tirón de cargada al 80 %, SJ con más del 70 % de tu peso) y 1 de potencia (SJ con el 20–30 % de tu peso).'],
  [90, 'Déficit de fuerza', CV.am, 'Fuerza y potencia a partes iguales: 2 de fuerza, 2 de fuerza-potencia y 2 de potencia (SJ con el 20–30 % o CMJ con el 35–45 % de tu peso).'],
  [110, 'Equilibrado', CV.ve, 'Mantén el equilibrio y sube la potencia: 1 de fuerza, 1 de fuerza-potencia, 2 de potencia, 1 de potencia-velocidad (drop jumps) y 1 de velocidad.'],
  [140, 'Déficit de velocidad', CV.am, 'Más velocidad: 2 de velocidad (CMJ con brazos, empujes sin carga), 2 de potencia-velocidad (drop jumps, salto al cajón) y 2 de potencia.'],
  [Infinity, 'Déficit de velocidad alto', CV.ro, 'Sobre todo velocidad: 3 de velocidad, 2 de potencia-velocidad y 1 de potencia.']];
const REF_FV = 'Grupos y entrenamiento de Jiménez-Reyes y cols. 2017 (9 semanas, 2 sesiones por semana, 3 series de cada ejercicio). Tu perfil en % del óptimo: menos del 60, 60–90, 90–110, 110–140 y más de 140.';
const refDe = items => { const L = ordena((items || []).filter(x => x.tipo === 'salto' && (x.d || {}).ref)); return L.length ? L[L.length - 1].d.ref : null; };
function recRsim(R, ref) {
  const hm = ref === 'M' ? 27 : 36, L = [];
  if (R.td && R.td > 870) L.push('tardas en despegar (' + n(R.td) + ' ms; la media de referencia es 870 ms): CMJ con la consigna «lo más rápido posible», un contramovimiento más corto y pliometría de contacto corto');
  if (R.h < hm) L.push('saltas menos que la media de referencia (' + hm + ' cm): fuerza máxima (sentadilla al 80–90 % de 1RM) y potencia (saltos con el 20–45 % de tu peso)');
  return L.length ? may(L.join('; y ')) + '.' : 'Repite el test con la misma técnica y el mismo aparato antes de cambiar nada.';
}
function fvSaltoSvg(pf) {   // tu recta fuerza–velocidad del salto y la óptima, con los puntos de cada carga
  const F0o = 2 * Math.sqrt(-pf.opt * pf.Pmax), V0o = 2 * Math.sqrt(pf.Pmax / -pf.opt), W = 340, H = 190, pl = 34, pb = 26, pt = 18;
  const xm = Math.max(pf.V0, V0o) * 1.1, ym = Math.max(pf.F0, F0o) * 1.1, x = v => pl + (W - pl - 12) * v / xm, y = F => pt + (H - pt - pb) * (1 - F / ym);
  let s = '<svg class="ts-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Perfil fuerza-velocidad del salto">';
  s += '<line x1="' + pl + '" x2="' + (W - 8) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="#9aa1ae"/><line x1="' + pl + '" x2="' + pl + '" y1="' + pt + '" y2="' + y(0) + '" stroke="#9aa1ae"/>';
  s += '<line x1="' + x(0) + '" y1="' + y(F0o).toFixed(1) + '" x2="' + x(V0o).toFixed(1) + '" y2="' + y(0) + '" stroke="' + NA + '" stroke-width="2.5" stroke-dasharray="6 5"/>';
  s += '<line x1="' + x(0) + '" y1="' + y(pf.F0).toFixed(1) + '" x2="' + x(pf.V0).toFixed(1) + '" y2="' + y(0) + '" stroke="' + AZ + '" stroke-width="3"/>';
  pf.P.slice().sort((a, b) => a.v - b.v).forEach((p, i) => { const iz = i % 2 === 1; s += '<circle cx="' + x(p.v).toFixed(1) + '" cy="' + y(p.F).toFixed(1) + '" r="5" fill="' + AZ + '"/><text x="' + (x(p.v) + (iz ? -8 : 8)).toFixed(1) + '" y="' + (y(p.F) + (iz ? 12 : -6)).toFixed(1) + '" font-size="10" font-weight="700" text-anchor="' + (iz ? 'end' : 'start') + '" fill="currentColor">' + (p.c ? '+' + esc(n(p.c)) + ' kg' : 'sin carga') + '</text>'; });
  s += '<text x="' + (pl + 4) + '" y="' + (y(pf.F0) - 5).toFixed(1) + '" font-size="11" font-weight="800" fill="' + AZ + '">F0 ' + esc(n(pf.F0, 1)) + '</text>';
  if (Math.abs(y(F0o) - y(pf.F0)) > 12) s += '<text x="' + (pl + 4) + '" y="' + (y(F0o) - 5).toFixed(1) + '" font-size="11" font-weight="800" fill="' + NA + '">óptimo ' + esc(n(F0o, 1)) + '</text>';
  s += '<text x="' + Math.min(W - 30, x(pf.V0)).toFixed(1) + '" y="' + (H - 8) + '" font-size="11" font-weight="800" text-anchor="middle" fill="' + AZ + '">V0 ' + esc(n(pf.V0, 2)) + '</text>';
  if (Math.abs(x(V0o) - x(pf.V0)) > 40) s += '<text x="' + Math.min(W - 30, x(V0o)).toFixed(1) + '" y="' + (H - 8) + '" font-size="11" font-weight="800" text-anchor="middle" fill="' + NA + '">' + esc(n(V0o, 2)) + '</text>';
  return s + '</svg><p class="ts-ley"><svg width="22" height="6" aria-hidden="true"><line x1="0" x2="22" y1="3" y2="3" stroke="' + AZ + '" stroke-width="3"/></svg>Tu perfil (N/kg y m/s) <svg width="22" height="6" aria-hidden="true"><line x1="0" x2="22" y1="3" y2="3" stroke="' + NA + '" stroke-width="2.5" stroke-dasharray="6 5"/></svg>El óptimo con tu misma potencia</p>';
}
// ---- rectas carga–velocidad del grupo: quién pierde más velocidad cada 10 kg
const PAL = ['#2f5fd0', '#f97316', '#16a34a', '#7c3aed', '#dc2626', '#0891b2', '#a16207', '#db2777'];
function lvGrupo(porAt, nombre, V) {
  const E = {};
  Object.keys(porAt).forEach(aid => { const U = {}; ordena((porAt[aid] || []).filter(it => it && it.tipo === 'pesas' && it.est !== 'rech')).forEach(it => { if (C(it).lv) U[(it.d || {}).ej] = it; }); Object.keys(U).forEach(ej => (E[ej] = E[ej] || []).push({ aid, it: U[ej], R: C(U[ej]) })); });
  const ejs = Object.keys(E).filter(ej => E[ej].length >= 2).sort(); if (!ejs.length) return '';
  const ej = ejs.indexOf(V.lv) >= 0 ? V.lv : ejs[0], L = E[ej].slice().sort((a, b) => a.R.p10 - b.R.p10);
  let o = '<div class="ts-card"><h3>Perfiles carga–velocidad del grupo</h3>';
  if (ejs.length > 1) o += '<div class="ts-pills">' + ejs.map(e => '<button data-act="tsg" data-arg="lv:' + esc(e) + '" aria-pressed="' + (e === ej) + '">' + esc(e) + ' (' + E[e].length + ')</button>').join('') + '</div>';
  const k0 = Math.min(...L.flatMap(x => x.R.filas.map(f => f.kg))), k1 = Math.max(...L.flatMap(x => x.R.filas.map(f => f.kg))), vv = L.flatMap(x => [x.R.lv.a + x.R.lv.b * k0, x.R.lv.a + x.R.lv.b * k1]);
  let lo = Math.min(...vv), hi = Math.max(...vv); const pd = (hi - lo) * 0.1 || 0.1; lo = Math.max(0, lo - pd); hi += pd;
  const { T } = marcasEje(lo, hi), W = 340, H = 190, pl = 34, pr = 60, pt = 12, pb = 24, x = k => pl + (W - pl - pr) * (k - k0) / ((k1 - k0) || 1), y = v => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo));
  let s = '<svg class="ts-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Rectas carga-velocidad del grupo">';
  T.filter(v => v >= lo && v <= hi).forEach(v => { s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" stroke="currentColor" opacity=".1"/><text x="' + (pl - 4) + '" y="' + (y(v) + 3.5).toFixed(1) + '" font-size="9.5" text-anchor="end" fill="currentColor" opacity=".65">' + esc(n(v, 2)) + '</text>'; });
  [k0, k1].forEach(k => { s += '<text x="' + x(k).toFixed(1) + '" y="' + (H - 6) + '" font-size="10" text-anchor="middle" fill="currentColor" opacity=".75">' + esc(n(k, 1)) + ' kg</text>'; });
  const N1 = L.map(a => String(nombre(a.aid) || '').split(' ')[0]), Nn = L.map((a, i) => N1.filter(x => x === N1[i]).length > 1 ? String(nombre(a.aid) || '').slice(0, 10) : N1[i].slice(0, 9));
  const yEnd = L.map(a => y(a.R.lv.a + a.R.lv.b * k1)).map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v); for (let j = 1; j < yEnd.length; j++) if (yEnd[j].v - yEnd[j - 1].v < 11) yEnd[j].v = yEnd[j - 1].v + 11;
  L.forEach((a, i) => { const c = PAL[i % PAL.length], ye = yEnd.find(e => e.i === i).v; s += '<line x1="' + x(k0).toFixed(1) + '" y1="' + y(a.R.lv.a + a.R.lv.b * k0).toFixed(1) + '" x2="' + x(k1).toFixed(1) + '" y2="' + y(a.R.lv.a + a.R.lv.b * k1).toFixed(1) + '" stroke="' + c + '" stroke-width="2.5"/>'
    + a.R.filas.filter(f => f.vm > 0).map(f => '<circle cx="' + x(f.kg).toFixed(1) + '" cy="' + y(f.vm).toFixed(1) + '" r="3" fill="' + c + '"/>').join('')
    + '<text x="' + (W - pr + 4) + '" y="' + (ye + 3.5).toFixed(1) + '" font-size="10" font-weight="800" fill="' + c + '">' + esc(Nn[i]) + '</text>'; });
  o += s + '</svg>';
  o += '<div class="ts-tab ts-t4"><div><span>De menos a más pérdida</span><b>Cada 10 kg</b><b>1RM est.</b><b>Pmax</b></div>' + L.map((a, i) => '<div><span><i class="ts-pt" style="background:' + PAL[i % PAL.length] + '"></i> ' + esc(nombre(a.aid)) + '</span><b>−' + n(a.R.p10, 3) + ' m/s</b><b>' + (a.R.rm > 0 ? '≈ ' + n(a.R.rm) + ' kg' : '—') + '</b><b>' + (a.R.pot ? n(a.R.pot.P) + ' W' : '—') + '</b></div>').join('') + '</div>';
  return o + nota('La recta más plana es la de quien menos velocidad pierde al subir la carga. Último test de cada atleta con ' + esc(ej.toLowerCase()) + '; la escala no empieza en 0.') + '</div>';
}

// ---------- piezas de HTML ----------
const chipEst = it => it.est === 'pend' ? '<span class="ts-chip ts-p">Pendiente</span>' : it.est === 'rech' ? '<span class="ts-chip ts-r">Rechazado</span>' : it.val && it.val.corr ? '<span class="ts-chip ts-ok">Corregido</span>' : '';
const kpi = (L) => '<div class="ts-kpis">' + L.filter(Boolean).map(([t, v, s]) => '<div><span>' + esc(t) + '</span><b>' + v + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</div>').join('') + '</div>';
const nota = t => '<p class="ts-nota">' + t + '</p>';
// lo que manda la app «Altura de salto» con el test: vuelo, rodilla y talón al despegar y al caer. rod en grados (180 = estirada), tal en cm, hc = altura corregida, ve = 0 vale · 1 dudosa · 2 no vale
function vidSalto(v) {
  if (!v || typeof v !== 'object') return ''; const N = x => typeof x === 'number' && isFinite(x) ? x : null, par = a => Array.isArray(a) && N(a[0]) != null && N(a[1]) != null ? a : null, r = par(v.rod), t = par(v.tal), hc = N(v.hc), b = N(v.baja);
  let o = '<div class="ts-sub">Análisis con vídeo</div>' + kpi([N(v.tv) != null ? ['Tiempo de vuelo', n(v.tv) + ' ms', N(v.fps) ? 'vídeo a ' + n(v.fps) + ' fotogramas/s' : ''] : null, r ? ['Rodilla al despegar', n(r[0]) + '°', '180° = estirada'] : null, r ? ['Rodilla al caer', n(r[1]) + '°', Math.abs(r[0] - r[1]) < 1 ? 'igual' : n(Math.abs(r[0] - r[1])) + '° ' + (r[1] < r[0] ? 'más doblada' : 'más estirada')] : null, t ? ['Talón al despegar', n(t[0], 1) + ' cm', 'sobre el suelo'] : null, t ? ['Talón al caer', n(t[1], 1) + ' cm', 'sobre el suelo'] : null, hc != null && v.ve ? ['Altura corregida', n(hc, 1) + ' cm', 'sin lo ganado al caer'] : null]);
  if (b != null) o += nota(v.ve === 2 ? '<b>La altura sale inflada.</b> Cae ' + n(b, 1) + ' cm más abajo de como despega, por doblar las rodillas o por caer con el pie plano: eso alarga el vuelo. Cuenta la corregida y repite cayendo de puntas y con la pierna estirada.' : v.ve === 1 ? '<b>Un poco inflada.</b> Cae ' + n(b, 1) + ' cm más abajo de como despega. Fíjate en la corregida.' : 'Cae casi como despega: la altura vale.');
  return o;
}
// ---------- tiempo: viento, presión y temperatura del día y la hora del test (it.meteo) ----------
// Lo pide la app del entrenador a Open-Meteo (open-meteo.com, CC BY 4.0) y se guarda en el registro; la app del atleta solo lo enseña.
// it.meteo = {v, dir, r, p, pm, t, hr, ele, lat, lon, h, lug, rum, fav, cub, pre, ts}: viento medio y racha (m/s, a 10 m), de dónde viene (°),
// presión en el sitio y a nivel del mar (hPa), °C, humedad (%), altitud (m), hora, sitio, rumbo de carrera de la recta (°), viento en la recta (m/s), pista cubierta, previsión
const RUMBOS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
const rumbo = g => (g == null || g === '' || !isFinite(g)) ? '' : RUMBOS[Math.round((((+g % 360) + 360) % 360) / 22.5) % 16];
// flecha hacia donde va el viento (el viento «del N» sopla hacia el S)
const flecha = g => (g == null || g === '' || !isFinite(g)) ? '' : '<svg class="ts-fle" viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" style="transform:rotate(' + Math.round(((+g + 180) % 360 + 360) % 360) + 'deg)"><path d="M8 1l5 8H9.3v6H6.7V9H3z" fill="currentColor"/></svg>';
function densidad(p, t, hr) {   // kg/m³ del aire húmedo (hPa, °C, %)
  if (!(p > 0) || t == null || !isFinite(t)) return null;
  const es = 6.1078 * Math.pow(10, 7.5 * t / (t + 237.3)), e = (hr == null ? 50 : hr) / 100 * es, T = t + 273.15;
  return ((p - e) * 100) / (287.05 * T) + (e * 100) / (461.495 * T);
}
// viento en la recta: la parte que va en el sentido de carrera (+ a favor, − en contra)
const enRecta = (v, dir, rum) => (v == null || dir == null || rum == null || rum === '' || !isFinite(v) || !isFinite(dir) || !isFinite(rum)) ? null : Math.round(v * Math.cos((+dir + 180 - rum) * Math.PI / 180) * 10) / 10;
const windy = (lat, lon) => { const a = (+lat).toFixed(3), b = (+lon).toFixed(3); return 'https://www.windy.com/' + a + '/' + b + '?' + a + ',' + b + ',12'; };
const OMET = '<a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0)';
function meteoCorto(m) {   // en una línea, para listas
  if (!m) return '';
  if (m.cub) return 'Pista cubierta' + (m.p ? ' · ' + n(m.p) + ' hPa' : '');
  return [m.v != null ? n(m.v, 1) + ' m/s' + (m.dir != null ? ' del ' + rumbo(m.dir) : '') : '', m.r != null ? 'rachas ' + n(m.r, 1) : '', m.fav != null ? sg(m.fav, 1) + ' en la recta' : '', m.p ? n(m.p) + ' hPa' : '', m.t != null ? n(m.t) + ' °C' : ''].filter(Boolean).join(' · ');
}
function meteoHTML(m, o) {
  o = o || {};
  const rho = densidad(m.p, m.t, m.hr), donde = [m.h, m.lug].filter(Boolean).join(' · ');
  let h = '<div class="ts-card ts-met"><div class="ts-ch"><h3>Tiempo</h3>' + (donde ? '<span class="ts-fe">' + esc(donde) + '</span>' : '') + '</div>';
  if (m.cub) h += kpi([['Pista', 'Cubierta', 'sin viento'], m.p ? ['Presión', n(m.p) + ' hPa', m.ele != null ? 'a ' + n(m.ele) + ' m de altitud' : ''] : null]) + nota('Pista cubierta: el viento no cuenta. La presión es la de fuera, casi la misma que dentro.');
  else {
    h += kpi([m.v != null ? ['Viento', n(m.v, 1) + ' m/s ' + flecha(m.dir), m.dir != null ? 'del ' + rumbo(m.dir) + ' (' + Math.round(m.dir) + '°)' : ''] : null, m.r != null ? ['Rachas', n(m.r, 1) + ' m/s', 'máximas'] : null,
      m.fav != null ? ['En la recta', sg(m.fav, 1) + ' m/s', m.fav >= 0 ? 'a favor' : 'en contra'] : null, m.p ? ['Presión', n(m.p) + ' hPa', m.ele != null ? 'a ' + n(m.ele) + ' m de altitud' : ''] : null,
      m.t != null ? ['Temperatura', n(m.t, 1) + ' °C', m.hr != null ? 'humedad ' + n(m.hr) + ' %' : ''] : null, rho ? ['Densidad del aire', n(rho, 3), 'kg/m³'] : null]);
    h += nota((m.fav != null ? '«En la recta»: la parte del viento que va en el sentido de carrera de la recta principal (+ a favor, − en contra). ' : '') + 'Es el viento del modelo meteorológico a 10 m de altura y en campo abierto, no el del anemómetro de la pista: tómalo como orientativo.' + (m.pre ? ' Es la previsión: «Actualizar el tiempo» trae lo que hizo.' : ''));
  }
  h += '<p class="ts-fuente">' + (m.lat != null && m.lon != null ? '<a href="' + esc(windy(m.lat, m.lon)) + '" target="_blank" rel="noopener">Ver en Windy ›</a> · ' : '') + 'Datos: ' + OMET + '</p>';
  return h + (o.btn || '') + '</div>';
}
const conMeteo = tipo => { const s = (TT[tipo] || {}).sec; return s === 'carrera' || s === 'compe'; };
function meteoCard(it, opts) {   // en el informe: el tiempo guardado y, en la app del entrenador, el botón para traerlo
  const b = opts && typeof opts.meteo === 'function' && conMeteo(it.tipo) ? opts.meteo(it) || '' : '';
  if (it.meteo && typeof it.meteo === 'object') return meteoHTML(it.meteo, { btn: b });
  return b ? '<div class="ts-card ts-met"><h3>Tiempo</h3><p class="ts-sub">Viento, presión y temperatura de ese día y esa hora.</p>' + b + '</div>' : '';
}
const metFila = m => !m || typeof m !== 'object' ? '' : m.cub ? 'cubierta' : m.fav != null ? '🌬 ' + sg(m.fav, 1) + ' m/s en la recta' : m.v != null ? '🌬 ' + n(m.v, 1) + ' m/s' : '';
const fila = (it, extra) => { const R = C(it), mf = metFila(it.meteo); return '<button class="ts-fila" data-act="tsv" data-arg="det:' + esc(it.id) + '"><span class="ts-fi"><b>' + esc(R.titulo) + '</b><small>' + esc([R.sub || '', mf].filter(Boolean).join(' · ')) + '</small></span><span class="ts-fd"><b>' + esc(R.marca) + '</b><small>' + esc(fDia(it.dia)) + '</small>' + chipEst(it) + (extra || '') + '</span></button>'; };
const btnAdd = (sec, tipo, t) => '<button class="ts-add" data-act="tsNuevo" data-arg="' + sec + ':' + (tipo || '') + '">+ ' + esc(t) + '</button>';
const verEvo = (key, k) => k > 1 ? '<button class="ts-lnk" data-act="tsv" data-arg="evo:' + esc(key) + '">Ver la evolución (' + k + ')</button>' : '';

// informe de un registro (lo que sale en su ficha y en la tarjeta de su apartado)
function informe(it, items, corto) {
  const R = C(it), d = it.d || {}, tipo = it.tipo;
  let o = '';
  if (tipo === 'vam') {
    o += kpi([['VAM', n(R.vam, 2) + ' m/s', n(R.kmh, 1) + ' km/h'], ['Ritmo', fT(R.ritmo, true), 'por km'], ['Test', n(num(d.dist)) + ' m', 'en ' + fT(tiempo(d.dur))]]);
    const Ms = mssDe(items), mss = Ms && Ms.v;
    if (mss && R.vam) {
      o += barras([{ l: 'VAM', v: R.vam, c: '#eab308' }, { l: 'MSS', v: mss, c: '#16a34a' }, { l: 'Reserva', v: mss - R.vam, c: '#dc2626' }], { desde0: true, titulo: 'VAM, MSS y reserva' });
      o += nota('Reserva anaeróbica = MSS − VAM = <b>' + n(mss - R.vam, 2) + ' m/s</b> · MSS/VAM <b>' + n(mss / R.vam, 2) + '</b>.') + nota(mssTxt(Ms));
    }
  } else if (SERIES[tipo]) {
    const [D, paso] = SERIES[tipo];
    if (R.T.length) {
      o += barras(R.T.map(x => ({ l: x.de + '–' + x.a, v: x.t, c: R.mejor && x === R.mejor ? '#16a34a' : AZ })), { titulo: 'Tiempo de cada ' + paso + ' m', fmt: v => n(v, 2), suelo: 0 });
      o += nota('Segundos de cada ' + paso + ' m. Verde: el tramo más rápido.');
      o += barras(R.T.map(x => ({ l: x.de + '–' + x.a, v: x.v, c: R.mejor && x === R.mejor ? '#16a34a' : AZ })), { titulo: 'Velocidad por tramo', fmt: v => n(v, 2) });
      o += nota('Velocidad en cada ' + paso + ' m (m/s).');
      o += kpi([['Tiempo', fT(R.total), D + ' m'], ['Vel. media', n(R.vmed, 2), 'm/s'], R.mejor ? ['Mejor tramo', n(R.mejor.v, 2), R.mejor.de + '–' + R.mejor.a + ' m'] : null, R.perd != null ? ['Pérdida final', n(R.perd, 1) + ' %', 'del mejor al último'] : null]);
      if (!corto) o += '<div class="ts-tab">' + R.T.map(x => '<div><span>' + x.de + '–' + x.a + '</span><b>' + n(x.t, 2) + ' s</b><span>' + n(x.v, 2) + ' m/s</span></div>').join('') + '</div>';
      if (R.ultMas != null && R.perd > 0.05) o += nota('Del mejor tramo al último pierdes un <b>' + n(R.perd, 1) + ' %</b>. El último tramo te cuesta <b>' + sg(R.ultMas, 2) + ' s</b> respecto al anterior.');
    } else o += kpi([['Tiempo', fT(R.total), D + ' m']]);
  } else if (tipo === 'l30') {
    o += barras(R.T.map(x => ({ l: x.de + '–' + x.a + ' m', v: x.t, c: x.t === R.mejor10 ? '#16a34a' : AZ })), { titulo: 'Tiempo de cada 10 m', fmt: v => n(v, 2), suelo: 0 });
    o += barras(R.T.map(x => ({ l: x.de + '–' + x.a + ' m', v: x.v, c: x.t === R.mejor10 ? '#16a34a' : AZ })), { titulo: 'Velocidad en cada tramo de 10 m' });
    o += nota('Arriba, los segundos de cada 10 m; abajo, la velocidad (m/s). Verde: el más rápido.');
    o += kpi([['Mejor 10 m', n(R.mejor10, 2) + ' s'], ['MSS', n(R.mss, 2) + ' m/s', 'velocidad máx.'], R.total ? ['30 m', n(R.total, 2) + ' s'] : null]);
    { const Ms = mssDe(items); if (Ms && Ms.it !== it && Ms.v > R.mss + 0.005) o += nota(mssTxt(Ms)); }
    o += nota([d.sup, d.sis, d.int ? 'intento ' + d.int : ''].filter(Boolean).map(esc).join(' · '));
  } else if (tipo === 'l20') {
    o += kpi([['Mejor 20 m', n(R.mejor, 2) + ' s'], ['10 m equivalente', '≈ ' + n(R.eq10, 2) + ' s', '20 m ÷ 2'], ['Vel. máx.', '≈ ' + n(R.mss, 2) + ' m/s']]);
    if (R.ints && R.ints.length > 1) o += '<div class="ts-tab">' + R.ints.map((t, i) => '<div><span>Intento ' + (i + 1) + '</span><b>' + n(t, 2) + ' s</b></div>').join('') + '</div>';
    const L = ordena(items.filter(x => x.tipo === 'l30' && x.est !== 'rech' && C(x).mss));
    if (L.length && R.mss) o += nota('Tu último 30 m lanzado (' + fDia(L[L.length - 1].dia) + '): MSS ' + n(C(L[L.length - 1]).mss, 2) + ' m/s.');
    o += nota([d.sup, d.sis].filter(Boolean).map(esc).join(' · '));
  } else if (tipo === 'p30' || tipo === 'c30') {
    const acu = [5, 10, 15, 20, 25, 30].map((_, i) => tiempo((d.t || [])[i])), T10 = [10, 20, 30].map((x, i) => { const a = i ? acu[2 * i - 1] : 0, b = acu[2 * i + 1]; return b && (a || i === 0) && b > a ? { l: (x - 10) + '–' + x + ' m', t: b - a, v: 10 / (b - a) } : null; }).filter(Boolean);
    if (T10.length) {
      o += barras(T10.map(x => ({ l: x.l, v: x.t })), { titulo: 'Tiempo de cada 10 m', fmt: v => n(v, 2), suelo: 0 });
      o += barras(T10.map(x => ({ l: x.l, v: x.v })), { titulo: 'Velocidad de cada 10 m', fmt: v => n(v, 2), desde0: true });
      o += nota('Parciales de 10 m: arriba, los segundos; abajo, la velocidad (m/s).');
    }
    if (R.T.length && !corto) o += barras(R.T.map(x => ({ l: x.de + '–' + x.a, v: x.v })), { desde0: true, titulo: 'Velocidad en cada tramo de 5 m' });
    if (R.T.length) o += nota('Velocidad en cada tramo de 5 m (m/s). Acumulados: ' + (d.t || []).map(tiempo).filter(Boolean).map(t => n(t, 2)).join(' · ') + ' s');
    if (tipo === 'p30' && R.fv) {
      o += fvSvg(R.fv);
      o += kpi([['F0', n(R.fv.F0, 2), 'N/kg'], ['V0', n(R.fv.V0, 2), 'm/s'], ['Pmax', n(R.fv.Pmax, 1), 'W/kg'], ['RFmax', n(R.fv.RFmax, 1) + ' %'], ['DRF', R.fv.DRF != null ? sg(R.fv.DRF, 1) + ' %' : '—'], ['Vel. máx. alcanzada', n(R.mejor5, 2), 'm/s · mejor 5 m'], ['Vel. máx. extrapolada', n(R.fv.vmax, 2), 'm/s · del modelo']]);
      { const Ms = mssDe(items); if (Ms) o += nota(mssTxt(Ms)); }
      if (!corto) o += nota('F0: tu fuerza para arrancar. V0: tu velocidad máxima teórica. Pmax = F0 × V0 / 4. Con tu peso (' + n(num(d.masa), 1) + ' kg) y tu altura.');
    } else if (tipo === 'p30') o += nota('Para el perfil fuerza–velocidad hacen falta tu peso, tu altura y al menos 4 acumulados.');
    if (tipo === 'c30') {
      o += kpi([['30 m', n(R.total, 2) + ' s'], ['Carga', n(num(d.carga), 1) + ' kg', R.pct != null ? n(R.pct) + ' % del peso' : ''], ['Mejor 5 m', n(R.mejor5, 2), 'm/s']]);
      const L = ordena(items.filter(x => x.tipo === 'p30' && x.est !== 'rech' && C(x).mejor5));
      if (L.length && R.mejor5) { const v0 = C(L[L.length - 1]).mejor5, pe = (1 - R.mejor5 / v0) * 100; o += nota('Frente a tu 30 m parado sin carga (' + fDia(L[L.length - 1].dia) + '): pierdes un <b>' + n(pe, 1) + ' %</b> de velocidad' + (num(d.obj) != null ? ' (objetivo ' + n(num(d.obj)) + ' %)' : '') + '.'); }
    }
  } else if (tipo === 'salto') {
    const S = serie(items, R.ms[0] && R.ms[0].key), mj = mejorDe(S);
    const ints = (d.h || []).map(num).map((h, i) => h > 0 ? { l: 'Intento ' + (i + 1), v: h, c: i === R.hi ? '#16a34a' : GR } : null).filter(Boolean);
    if (ints.length > 1) o += barras(ints, { titulo: 'Altura de cada intento', fmt: v => n(v, 1), suelo: 0 });
    o += kpi([['Mejor', n(R.h, 1) + ' cm', R.nombre], mj && mj.it !== it ? ['Tu mejor', n(mj.m.m, 1) + ' cm', fDia(mj.it.dia)] : null, R.rsi ? ['RSI', n(R.rsi, 2), 'contacto ' + n(R.tc) + ' ms'] : null, R.rsim ? ['RSI-mod', n(R.rsim, 2), R.td ? 'despega en ' + n(R.td) + ' ms' : 'de la plataforma'] : null]);
    const rf = d.ref || refDe(items);
    if (R.rsim && R.base && rf) o += semBloque('RSI modificado', R.rsim, ZRSIM[rf], { lo: rf === 'M' ? 0.12 : 0.2, hi: rf === 'M' ? 0.52 : 0.65, rec: z => z[3] ? recRsim(R, rf) : null, ref: 'Cortes: los cuartiles de ' + (rf === 'M' ? 'mujeres' : 'hombres') + ' deportistas universitarios de primera división (NCAA), CMJ en plataforma de fuerza (Sole y cols. 2018).' + (R.met && R.met !== 'Plataforma de fuerza' ? ' Medido con ' + R.met.toLowerCase() + ': tómalo como orientación.' : '') });
    else if (R.rsim && R.base) o += nota('Para el semáforo del RSI-mod, elige en el test la tabla de referencia (hombres o mujeres).');
    if (R.rsi) o += semBloque('RSI del drop jump', R.rsi, ZRSI, { lo: 0.5, hi: 3, ref: 'Propuesta: no hay cortes publicados que valgan para todos. Referencia: velocistas universitarios entrenados, RSI de 1,3 a 1,8 desde 20–40 cm (Li y cols. 2026).' });
    if (R.tc) o += semBloque('Tiempo de contacto', R.tc, ZTC, { lo: 140, hi: 340, fmt: x => n(x) + ' ms', ref: 'Por debajo de 250 ms es un ciclo estiramiento-acortamiento rápido, el de los apoyos del sprint (criterio de la bibliografía de pliometría).' });
    if (R.met) o += nota('Medido con: ' + esc(R.met) + '.');
    o += vidSalto(d.vid);
    const pl = d.pl || {}, PL = [['vd', 'Vel. despegue', 'm/s'], ['rsim', 'RSI-mod', ''], ['pot', 'Potencia pico', 'W/kg'], ['imp', 'Impulso conc.', 'N·s/kg'], ['asim', 'Asim. impulso', '%'], ['fe', 'Frenado exc.', 'N/s']].filter(([k]) => num(pl[k]) != null);
    if (PL.length) o += kpi(PL.map(([k, t, u]) => [t, n(num(pl[k]), 2), u]));
  } else if (tipo === 'horiz') {
    o += '<div class="ts-tab">' + HORIZ.filter(([k]) => R.v[k]).map(([k, nm]) => '<div><span>' + esc(nm) + '</span><b>' + n(R.v[k], 2) + ' m</b></div>').join('') + '</div>';
    o += horizBloque(R);
    if (R.v.bi && R.v.bd) o += nota('Bicuple: izquierda ' + n(R.v.bi, 2) + ' · derecha ' + n(R.v.bd, 2) + ' (asimetría ' + n(Math.abs(R.v.bi - R.v.bd) / Math.max(R.v.bi, R.v.bd) * 100, 1) + ' %).');
  } else if (tipo === 'iso') {
    o += isoBloque(R);
    if (!corto && (R.izq || R.der)) o += '<div class="ts-tab ts-t4"><div><span></span><b>Pico (N)</b><b>F 100 ms</b><b>Al 80 %</b></div>' + [['Izquierda', R.izq], ['Derecha', R.der]].filter(x => x[1]).map(([t, x]) => '<div><span>' + t + '</span><b>' + n(x.pico) + '</b><b>' + n(x.f100) + '</b><b>' + (x.t80 != null ? n(x.t80) + ' ms' : '—') + '</b></div>').join('') + '</div>';
  } else if (tipo === 'pesas') {
    if (R.lv) o += lvSvg(R);
    if (R.filas.length) o += '<div class="ts-tab ts-t4"><div><span>Carga</span><b>V. media</b><b>Pot. media</b><b>V. pico</b></div>' + R.filas.map(f => '<div><span>' + n(f.kg, 1) + ' kg' + (f.rep ? ' × ' + n(f.rep) : '') + '</span><b>' + (f.vm != null ? n(f.vm, 2) + ' m/s' : '—') + '</b><b>' + (f.pm != null ? n(f.pm) + ' W' : '—') + '</b><b>' + (f.vp != null ? n(f.vp, 2) : '—') + '</b></div>').join('') + '</div>';
    if (R.est && R.est.length) o += kpi(R.est.map(x => ['a ' + n(x.v, 2) + ' m/s', '≈ ' + n(x.kg, 1) + ' kg']));
    if (R.lv) o += kpi([['Pierdes cada 10 kg', n(R.p10, 3) + ' m/s', n(R.p10pct, 1) + ' % de tu velocidad sin carga'], R.rm > 0 ? ['1RM estimado', '≈ ' + n(R.rm, 1) + ' kg', 'a ' + n(V1RM[d.ej], 2) + ' m/s'] : null, R.pot ? ['Potencia máx.', n(R.pot.P) + ' W', 'con ≈ ' + n(R.pot.kg, 1) + ' kg'] : null]);
    if (R.lv && !corto) { o += '<p class="ts-st">Curva de potencia</p>' + potSvg(R) + zonasVel(R.lv); if (R.rm > 0) o += '<p class="ts-fuente">1RM estimado con la velocidad típica del 1RM en ' + esc(d.ej.toLowerCase()) + ' (' + n(V1RM[d.ej], 2) + ' m/s; en press banca, González-Badillo y Sánchez-Medina 2010). Cambia de una persona a otra: tómalo como orientación.</p>'; }
    o += nota([d.mod, num(d.rec) ? 'recorrido ' + n(num(d.rec)) + ' cm' : ''].filter(Boolean).map(esc).join(' · ') || ' ');
  } else if (tipo === 'lact') {
    const P = (R.bas != null ? [{ l: 'Basal', v: R.bas }] : []).concat(R.pts.map(p => ({ l: p.mi + '′', v: p.v, mejor: p === R.pico })));
    if (P.length) o += linea(P, { titulo: 'Lactato después del esfuerzo', fmt: v => n(v, 1), suelo: 0 }) + nota('mmol/L. El 0 es justo al acabar; en naranja, el pico.');
    o += kpi([R.bas != null ? ['Basal', n(R.bas, 1), 'mmol/L'] : null, R.pico ? ['Pico', n(R.pico.v, 1), 'en el minuto ' + R.pico.mi] : null, R.delta != null ? ['Sube', '+' + n(R.delta, 1), 'del basal al pico'] : null, R.ult ? ['Al minuto ' + R.ult.mi, n(R.ult.v, 1), R.acl != null ? 'ha bajado un ' + n(R.acl) + ' %' : ''] : null]);
    if (R.acl != null && !corto) o += nota('Del pico al minuto ' + R.ult.mi + ' has quitado el <b>' + n(R.acl) + ' %</b> de lo que subiste' + (d.rec ? ' (recuperación ' + esc(String(d.rec).toLowerCase()) + ')' : '') + '. Compáralo solo con el mismo test y la misma recuperación.');
    if (d.esf) o += nota('Esfuerzo: ' + esc(d.esf));
  } else if (tipo === 'umb') {
    const Vv = ordena(items.filter(x => x.tipo === 'vam' && x.est !== 'rech' && C(x).vam)), vam = Vv.length ? C(Vv[Vv.length - 1]).vam : null, conS = R.Z.some(z => z.smo2 != null);
    if (R.Z.length) o += '<div class="ts-tab ' + (conS ? 'ts-t6' : 'ts-t4') + ' ts-umb"><div><span>Zona</span><b>Ritmo</b><b>FC</b><b>Lactato</b>' + (conS ? '<b>SmO2</b><b>% VAM</b>' : '') + '</div>' + R.Z.map(z => '<div><span>' + esc(z.nm) + '</span><b>' + (z.rit ? fT(z.rit, true) + '/km<small>' + n(z.v * 3.6, 1) + ' km/h</small>' : '—') + '</b><b>' + (z.fc ? n(z.fc) + ' lpm' : '—') + '</b><b>' + (z.lac != null ? n(z.lac, 1) + ' mmol/L' : '—') + '</b>' + (conS ? '<b>' + (z.smo2 != null ? n(z.smo2) + ' %' : '—') + '</b><b>' + (vam && z.v ? n(z.v / vam * 100) + ' %' : '—') + '</b>' : '') + '</div>').join('') + '</div>';
    const pv = R.Z.filter(z => z.v);
    if (pv.length >= 2) o += barras(pv.map(z => ({ l: z.k.toUpperCase(), v: z.v * 3.6 })), { titulo: 'Velocidad de cada zona', fmt: v => n(v, 1) }) + nota('km/h de cada zona' + (vam ? ' · tu VAM: ' + n(vam * 3.6, 1) + ' km/h' : '') + '.');
    // asistente 2b (filas 42 y 82): pulsaciones por zona con el modelo de 3 zonas (Seiler y Kjerland 2006), de las pulsaciones de los dos umbrales
    const f1 = (R.Z.find(z => z.k === 'vt1') || {}).fc, f2 = (R.Z.find(z => z.k === 'vt2') || {}).fc;
    if (f1 && f2 && f2 > f1) o += '<div class="ts-tab ts-t2"><div><span>Zona</span><b>Pulsaciones</b></div><div><span>Z1 · suave (por debajo del VU1)</span><b>hasta ' + Math.round(f1 - 1) + '</b></div><div><span>Z2 · entre umbrales</span><b>' + Math.round(f1) + '–' + Math.round(f2) + '</b></div><div><span>Z3 · por encima del VU2</span><b>' + Math.round(f2 + 1) + ' o más</b></div></div>' + nota('Pulsaciones por zona con el modelo de 3 zonas (Seiler y Kjerland 2006), de las pulsaciones de tus dos umbrales.');
    o += nota('Origen: ' + esc(d.org || '—') + '.');
  } else if (tipo === 'smo2') {
    const B = [['Basal', R.bas, AZ], ['Mínimo', R.min, CV.ro], ['Recuperado', R.rec, CV.ve]].filter(x => x[1] != null);
    if (B.length >= 2) o += barras(B.map(x => ({ l: x[0], v: x[1], c: x[2] })), { titulo: 'SmO2 del músculo', fmt: v => n(v, 1), suelo: 0 }) + nota('Saturación de oxígeno del músculo (' + esc(R.mus.toLowerCase()) + '), en %.');
    o += kpi([R.desat != null ? ['Desaturación', n(R.desat, 1), 'puntos que baja'] : null, R.reox != null ? ['Reoxigenación', n(R.reox) + ' %', 'de lo que bajó'] : null, R.t12 ? ['Media recuperación', n(R.t12) + ' s', 'hasta la mitad'] : null, R.thb != null ? ['THb', n(R.thb, 2), 'g/dL'] : null]);
    if (!corto) o += nota('Cuanto más baja en el esfuerzo, más oxígeno usa ese músculo; cuanto antes vuelve, mejor se recupera. Compáralo con el mismo test y el sensor en el mismo sitio.') + '<p class="ts-fuente">Si llevas el Moxy enlazado al reloj Garmin con su campo de datos de Connect IQ, el SmO2 y la THb se graban en el archivo de la actividad, e Intervals.icu los lee y los enseña en cada sesión (también con un segundo sensor).</p>';
    if (d.esf) o += nota('Esfuerzo: ' + esc(d.esf));
  } else if (tipo === 'x1080') {
    const Pf = R.pf;
    if (Pf.F0 && Pf.V0) o += fvSvg({ F0: Pf.F0, V0: Pf.V0, Pmax: Pf.Pmax || Pf.F0 * Pf.V0 / 4 });
    const K = [['F0', 'F0', 'N/kg', 2], ['V0', 'V0', 'm/s', 2], ['Pmax', 'Pmax', 'W/kg', 1], ['RFmax', 'RFmax', '%', 1], ['DRF', 'DRF', '%', 1], ['vmax', 'Vel. máx.', 'm/s', 2]].filter(([k]) => Pf[k] != null);
    if (K.length) o += kpi(K.map(([k, t, u, dd]) => [t, k === 'DRF' ? sg(Pf[k], dd) : n(Pf[k], dd), u]));
    if (R.lv) {
      o += lvSvg(R, 'Velocidad máxima (m/s) con cada carga del 1080. La recta es tu perfil carga–velocidad del sprint.');
      o += kpi([['Pierdes cada 10 kg', n(R.p10pct, 1) + ' %', n(R.p10, 2) + ' m/s'], ['Carga con −10 %', '≈ ' + n(R.kg10, 1) + ' kg', 'técnica y velocidad'], ['Carga con −50 %', '≈ ' + n(R.kgOpt, 1) + ' kg', 'máxima potencia']]);
      if (!corto) o += nota('Para qué sirve cada carga: con las que te bajan la velocidad menos de un 10 % no cambias tu técnica de sprint; con la que te la baja un 50 % sacas tu máxima potencia horizontal (Cross y cols. 2018). Con trineo, esa carga suele estar entre el 69 y el 96 % del peso (Cross y cols. 2017); en el 1080 los kilos no son los de un trineo: guíate por la pérdida de velocidad.');
    }
    if (R.filas.length && !corto) o += '<div class="ts-tab ts-t4"><div><span>Carga</span><b>Vel. máx.</b><b>Pérdida</b><b>Tiempo</b></div>' + R.filas.map(f => '<div><span>' + n(f.kg, 1) + ' kg</span><b>' + n(f.v, 2) + ' m/s</b><b>' + (f.dec != null ? n(f.dec, 1) + ' %' : '—') + '</b><b>' + (f.t != null ? n(f.t, 2) + ' s' + (f.dist ? ' · ' + n(f.dist) + ' m' : '') : f.dist ? n(f.dist) + ' m' : '—') + '</b></div>').join('') + '</div>';
    o += nota(esc(R.modo) + (num(d.peso) ? ' · tu peso ' + n(num(d.peso), 1) + ' kg' : ''));
  } else if (tipo === 'compe') o += compeInforme(it, corto, items);
  if (!corto && (SERIES[tipo] || tipo === 'compe')) o += extraCarrera(d, R, tipo);
  if (d.cam && G.CM) { const c = G.CM.notaCam(d.cam); if (c) o += nota(esc(c)); }   // medido con la cámara
  return o;
}
function extraCarrera(d, R, tipo) {   // pasos de las series, contacto y vuelo, reacción y el enlace al vídeo
  let o = ''; const T = SERIES[tipo] ? (R.T || []).map(x => { const p = num((d.p || [])[Math.round(x.a / SERIES[tipo][1]) - 1]); return p > 0 && x.a - x.de === SERIES[tipo][1] ? { l: x.de + '–' + x.a, p, lon: (x.a - x.de) / p, fre: p / x.t } : null; }).filter(Boolean) : [];
  if (T.length > 1) o += '<p class="ts-st">Longitud de paso</p>' + linea(T.map(x => ({ l: x.l, v: x.lon })), { titulo: 'Longitud de paso', fmt: v => n(v, 2), suelo: 0 }) + '<p class="ts-st">Frecuencia de paso</p>' + linea(T.map(x => ({ l: x.l, v: x.fre })), { titulo: 'Frecuencia de paso', fmt: v => n(v, 2), suelo: 0 }) + nota('Metros por paso y pasos por segundo en cada parcial.');
  if (vCorta(tipo, d) && conVl(d)) {
    const a = d.ap, s = k => { const v = num(a[k]); return v > 0 ? n(v > 1 ? v / 1000 : v, 3) : '—'; }, m = k => { const v = num(a[k]); return v > 0 ? n(v > 10 ? v / 100 : v, 2) : '—'; }, tq = String(a.tq || '').trim(), TQ = ['', 'roza', 'golpea', 'tira'], tx = /^([0-3]{5}|[0-3]{10})$/.test(tq) ? [...tq].map((c, i) => +c ? 'H' + (i + 1) + ' (' + TQ[+c] + ')' : '').filter(Boolean).join(', ') || 'ninguna' : tq;
    const L = ['1', '2'].filter(k => ['e', 'f', 'l', 'x', 'y'].some(q => num(a[q + k]) > 0)); if (L.length) o += '<p class="ts-st">El paso de la valla</p><div class="ts-tab ts-t4"><div><span></span><b>Ataque</b><b>Vuelo</b><b>Caída</b></div>' + L.map(k => '<div><span>' + (num(a['h' + k]) > 0 ? 'H' + n(num(a['h' + k]), 0) : 'Medida ' + k) + ', tiempo (s)</span><b>' + s('e' + k) + '</b><b>' + s('f' + k) + '</b><b>' + s('l' + k) + '</b></div>' + (num(a['x' + k]) > 0 || num(a['y' + k]) > 0 ? '<div><span>… distancia (m)</span><b>' + m('x' + k) + '</b><b></b><b>' + m('y' + k) + '</b></div>' : '')).join('') + '</div>';
    const K = [num(a.s1) > 0 && 'Pasos hasta la H1: <b>' + n(num(a.s1), 0) + '</b>', num(a.sf) > 0 && 'De la ' + ultV(d.prueba) + ' a la meta: <b>' + n(num(a.sf), 0) + '</b>', tx && 'Vallas tocadas: <b>' + esc(tx) + '</b>', a.pa && 'Pierna de ataque: <b>' + esc(/^d/i.test(a.pa) ? 'derecha' : /^i/i.test(a.pa) ? 'izquierda' : a.pa) + '</b>'].filter(Boolean); if (K.length) o += nota(K.join('. ') + '.');
  } else if (conAp(d)) {
    const s = k => { const v = num((d.ap || {})[k]); return v > 0 ? (v > 1 ? v / 1000 : v) : null; }, f = v => v == null ? '—' : n(v, 3), m = (a, b) => { const L = [s(a), s(b)].filter(v => v != null); return L.length ? media(L) : null; };
    const L = apoyosDe(tipo, d).map(([k, t]) => [t, m('c' + k + 'd', 'c' + k + 'i'), m('v' + k + 'd', 'v' + k + 'i')]).filter(q => q[1] != null || q[2] != null);
    if (L.length) o += '<p class="ts-st">Contacto y vuelo</p><div class="ts-tab ts-t4"><div><span></span><b>Contacto</b><b>Vuelo</b><b>Kuznetsov</b></div>' + L.map(q => '<div><span>' + q[0] + '</span><b>' + f(q[1]) + ' s</b><b>' + f(q[2]) + ' s</b><b>' + (q[1] && q[2] ? n(q[2] / q[1], 2) : '—') + '</b></div>').join('') + '</div>' + nota('Media de las dos piernas. Índice de Kuznetsov = vuelo ÷ contacto.');
  }
  if (num(d.tr) != null) o += nota('Tiempo de reacción: <b>' + n(num(d.tr), 3) + ' s</b>.');
  const v = String(d.vid || '').trim(); if (/^https:\/\/[^\s"'<>]+$/.test(v)) o += '<p class="ts-nota"><a href="' + esc(v) + '" target="_blank" rel="noopener noreferrer">🎬 Ver el vídeo</a></p>';
  return o;
}
function isoBloque(R) {
  if (!R.izq && !R.der) return '';
  let o = '<div class="ts-iso">';
  [['Izq', R.izq], ['Der', R.der]].forEach(([t, x]) => {
    if (!x) return;
    const p = x.pct, c = x.sem ? x.sem[2] : AZ;
    o += '<div class="ts-isof"><span>' + t + '</span><div class="ts-isob"><i style="width:' + Math.max(2, Math.min(100, (p != null ? p : 60) / 130 * 100)).toFixed(1) + '%;background:' + c + '"></i>' + (p != null ? '<em style="left:' + (100 / 130 * 100).toFixed(1) + '%"></em>' : '') + '</div><b>' + (x.rel != null ? n(x.rel, 2) + ' ×' : n(x.pico) + ' N') + '</b><small>' + (p != null ? n(p) + ' % · ' + x.sem[1] : '') + '</small></div>';
  });
  o += '</div>';
  if (R.obj) o += nota('Fuerza relativa (× tu peso) frente a tu objetivo de ' + n(R.obj, 2) + ' × peso. La raya es el 100 %.' + (R.asim != null ? ' Asimetría <b>' + n(R.asim) + ' %</b>' + (R.fuerte ? ' (más fuerte ' + R.fuerte + ')' : '') + (R.asim > 15 ? ': por encima del 15 %, a revisar.' : '.') : ''));
  else if (R.asim != null) o += nota('Asimetría <b>' + n(R.asim) + ' %</b>' + (R.fuerte ? ' (más fuerte ' + R.fuerte + ')' : '') + '.');
  return o;
}
function lvSvg(R, txt) {
  const P = R.filas.filter(f => f.vm > 0), W = 340, H = 160, pl = 34, pb = 24, pt = 20;
  const kx = P.map(f => f.kg), vy = P.map(f => f.vm);
  const x0 = Math.min(...kx) * 0.9, x1 = Math.max(...kx) * 1.08, [y0, y1] = escala(vy, { suelo: 0 });
  const x = k => pl + (W - pl - 12) * (k - x0) / (x1 - x0), y = v => pt + (H - pt - pb) * (1 - (v - y0) / (y1 - y0));
  let s = '<svg class="ts-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Carga y velocidad">';
  s += '<line x1="' + pl + '" x2="' + W + '" y1="' + y(y0) + '" y2="' + y(y0) + '" stroke="#9aa1ae"/>';
  s += '<line x1="' + x(x0) + '" y1="' + y(R.lv.a + R.lv.b * x0) + '" x2="' + x(x1) + '" y2="' + y(R.lv.a + R.lv.b * x1) + '" stroke="' + AZ + '" stroke-width="2.5" opacity=".6"/>';
  P.forEach(f => { s += '<circle cx="' + x(f.kg) + '" cy="' + y(f.vm) + '" r="5.5" fill="' + AZ + '"/><text x="' + x(f.kg) + '" y="' + (y(f.vm) - 9) + '" font-size="11" font-weight="800" text-anchor="middle" fill="currentColor">' + n(f.vm, 2) + '</text><text x="' + x(f.kg) + '" y="' + (H - 7) + '" font-size="10" text-anchor="middle" fill="currentColor" opacity=".75">' + n(f.kg, 1) + ' kg</text>'; });
  s += '<text x="' + (pl - 4) + '" y="' + (y(y0) + 4) + '" font-size="10" text-anchor="end" fill="currentColor" opacity=".7">' + n(y0, 1) + '</text>';
  return s + '</svg>' + nota(txt || 'Velocidad media (m/s) con cada carga. La recta es tu perfil carga–velocidad.');
}
function compeInforme(it, corto, items) {
  const R = C(it), d = it.d || {}, vallas = esVallas(d.prueba), v400 = d.prueba === '400 m vallas', afx = () => corto && AF[d.prueba] ? afInforme(it, R, items, true) : '';   // en la ficha, la base de datos va en su propia tarjeta
  let o = kpi([['Marca', R.marca, d.viento ? 'viento ' + d.viento : ''], d.puesto ? ['Puesto', esc(d.puesto) + '.º', d.calle ? 'calle ' + d.calle : ''] : null, R.perd != null ? ['Pérdida', n(R.perd, 1) + ' %', vallas && !v400 ? 'entre vallas, sin el tramo final' : 'del mejor al peor tramo'] : null]);
  if (!R.T.length) return o + nota('Sin parciales: con ellos sale la velocidad de cada tramo.') + afx();
  if (vallas) {
    const T = R.T.filter(x => x.de > 0 && x.a < distDe(d.prueba));   // de valla a valla, sin la salida ni el final
    o += barras(R.T.map((x, i) => ({ l: i === 0 ? 'H1' : i === R.T.length - 1 ? 'Meta' : 'H' + (i + 1), v: x.t, c: x.pasos && v400 ? ['#16a34a', '#2f5fd0', '#7c3aed', '#f97316'][Math.max(0, Math.min(3, Math.round(x.pasos) - 14 - 1))] : AZ })), { titulo: 'Tiempo hasta cada valla', fmt: v => n(v, 2), suelo: 0 });
    o += nota('Segundos de valla a valla (el primero, de la salida a la H1).' + (T.length >= 2 ? ' Del primer intervalo de valla a valla al último pasas de <b>' + n(T[0].t, 2) + ' s</b> a <b>' + n(T[T.length - 1].t, 2) + ' s</b>.' : ''));
    if ((d.at || []).some(Boolean) || R.T.some(x => x.pasos)) o += '<div class="ts-tab ts-t3"><div><span>Valla</span><b>Pasos</b><b>Pierna</b></div>' + VALLAS.map((h, i) => { const x = R.T.find(t => t.a === VALLA_M[i]); return (x && x.pasos) || (d.at || [])[i] ? '<div><span>' + h + '</span><b>' + (x && x.pasos ? n(x.pasos) : '—') + '</b><b>' + esc((d.at || [])[i] || '—') + '</b></div>' : ''; }).join('') + '</div>' + nota('I = izquierda · D = derecha.');
    return o + (v400 ? vallasInforme(it, corto, items) : cortasInforme(it, corto)) + afx();
  }
  const es400 = d.prueba === '400 m';
  if (es400) {
    o += barras(R.T.map(x => ({ l: x.de + '–' + x.a, v: x.v, c: x.pct != null ? nivel(100 - x.pct, ZT400)[2] : AZ })), { titulo: 'Velocidad por tramo', fmt: v => n(v, 2) });
    o += nota('m/s en cada tramo, con el color de lo que pierde frente a tu tramo más rápido:') + leyZ(ZT400, (a, b) => tramoTxt(a, b, ' %', 0));
    if (R.perd != null) o += semBloque('Pérdida de velocidad del 400', R.perd, ZP400, { lo: 4, hi: 28, fmt: x => n(x, 1) + ' %', ref: 'Propuesta, sin cortes publicados: del tramo más rápido al más lento (sin contar la salida). En 400 m de buen nivel la velocidad suele caer en torno a un 15–20 %; los cortes se pueden ajustar con tus datos.' });
    const t2 = (() => { const i = R.P.indexOf(200); return i >= 0 ? tiempo((d.t || [])[i]) : null; })();
    if (t2 && R.final) o += kpi([['1.er 200', fT(t2), 's'], ['2.º 200', fT(R.final - t2), 's'], ['Diferencial', sg(R.final - 2 * t2, 2) + ' s', '2.º − 1.er 200']]);
  } else {
    o += barras(R.T.map(x => ({ l: x.de + '–' + x.a, v: x.v, c: x === R.mejor ? '#16a34a' : x === R.peor ? '#dc2626' : AZ })), { titulo: 'Velocidad por tramo', fmt: v => n(v, 2) });
    o += nota('m/s en cada tramo. Verde: el mejor; rojo: el peor (sin contar el primero, que es de aceleración).');
  }
  if (R.mejor && R.peor) o += kpi([['Mejor · ' + R.mejor.de + '–' + R.mejor.a, n(R.mejor.t, 2) + ' s', n(R.mejor.v, 2) + ' m/s'], ['Peor · ' + R.peor.de + '–' + R.peor.a, n(R.peor.t, 2) + ' s', n(R.peor.v, 2) + ' m/s']]);
  if (R.cFrec != null) o += nota('Al final pierdes ' + (Math.abs(R.cFrec) > Math.abs(R.cLon) ? 'más <b>frecuencia</b> (' + sg(R.cFrec, 1) + ' %) que <b>amplitud</b> (' + sg(R.cLon, 1) + ' %)' : 'más <b>amplitud</b> (' + sg(R.cLon, 1) + ' %) que <b>frecuencia</b> (' + sg(R.cFrec, 1) + ' %)') + ', respecto al tramo ' + R.T[1].de + '–' + R.T[1].a + ' m.');
  if (!corto) {
    const conP = R.T.some(x => x.pasos);
    o += '<div class="ts-tab ' + (conP ? 'ts-t6' : 'ts-t4') + '"><div><span>Hasta</span><b>s</b><b>m/s</b><b>% máx</b>' + (conP ? '<b>pasos</b><b>long.</b>' : '') + '</div>' + R.T.map(x => '<div><span>' + x.a + ' m</span><b>' + n(x.t, 2) + '</b><b>' + n(x.v, 2) + '</b><b>' + n(x.pct, 1) + '</b>' + (conP ? '<b>' + (x.pasos ? n(x.pasos) : '—') + '</b><b>' + (x.lon ? n(x.lon, 2) : '—') + '</b>' : '') + '</div>').join('') + '</div>';
    if (R.B) o += '<p class="ts-st">Por bloques de 100 m</p>' + barras(R.B.map(b => ({ l: b.n, v: b.t })), { fmt: v => n(v, 2), titulo: 'Tiempo de cada 100 m' }) + nota('Segundos de cada 100 m' + (R.B[0].pct != null ? ' · en % de tu marca: ' + R.B.map(b => n(b.pct, 1) + ' %').join(' · ') : '') + '.');
  }
  return o + afx();
}

// ---------- la base de datos de carreras ----------
// Fuentes. En la app no salen con su nombre (lo decidió el entrenador): se llaman «base de datos». Aquí quedan citadas porque sus licencias lo piden.
//  · 400 m vallas, NC: Casal García, N. (2023). Análisis de la estructura rítmica y la distribución del esfuerzo en los 400 metros vallas de alto nivel.
//    Tesis doctoral, Universitat de Barcelona (INEFC). CC BY-NC-ND 4.0. Se usan sus medias, sin copiar su texto: 513 carreras de 161 vallistas (80 hombres y
//    81 mujeres) de los Mundiales de Doha 2019 y Oregón 2022, los JJOO de Tokio 2020 y el Europeo de Múnich 2022. Tiempos al primer apoyo tras cada valla.
//  · AF y BDN: recopilación de tiempos de paso publicados de T. Henson, athletefirst.org («Sprint Split Times» y «Hurdle Touchdowns», actualizada el
//    12-12-2026). Uso no comercial. Solo medias, sin nombres ni carreras sueltas: 31.170 carreras.
// NC[sexo][grupo]: n (carreras), t [media, DE, mín, máx] de la marca, I (11 tramos: salida–H1, H1–H2 … H9–H10, H10–meta; s),
// p (pasos medios de cada tramo) y s {clave: [media, DE]}: d2/d2p 2.º − 1.er 200 (s y % de la marca) · b1, b2, b3 % de la marca
// de la H1 a la H4, de la H4 a la H7 y de la H7 a la H10 · h5 del apoyo tras la H5 al 200 (s) · cur % de vallas de curva
// (1, 2, 6, 7 y 8) con la izquierda · pt pasos totales (con los 10 de las vallas) · lon m por paso · fr pasos por segundo ·
// ip intervalo medio · rap/len intervalo más rápido y más lento · dif/difp lento − rápido (s y % del rápido) · per/perp pérdida
// media entre intervalos seguidos (s y % del intervalo medio) · v10/v10p H10 − 2 × H5 (s y % de 2 × H5) · pm pasos medios por
// intervalo · d91 pasos de la 9.ª unidad − la 1.ª · loc unidad del 1.er cambio de ritmo · cam cambios de ritmo · tr reacción.
// Grupos: fin/semi/elim (rondas), alto/inter/bajo (tercios por marca), vel/tec/res (tercios por el % de la H1 a la H4; Iskra y cols. 2021).
const NC = {
  H: {
    fin: {n:32,t:[48.01,1.06,45.94,50.46],I:[5.872,3.623,3.71,3.758,3.863,4.034,4.228,4.374,4.51,4.64,5.395],p:[20.38,13.03,13,12.88,12.88,13.12,13.38,13.72,14,14.34,17.42],s:{d2:[3.245,0.76],d2p:[6.745,1.493],b1:[23.106,0.457],b2:[25.259,0.394],b3:[28.166,0.59],h5:[1.555,0.132],cur:[52.5,41.814],pt:[168.14,4.708],lon:[2.381,0.066],fr:[3.503,0.064],ip:[4.082,0.096],rap:[3.623,0.095],len:[4.648,0.201],dif:[1.025,0.212],difp:[28.361,6.169],per:[0.127,0.028],perp:[3.218,0.767],v10:[0.96,0.609],v10p:[2.315,1.482],pm:[13.372,0.416],d91:[1.313,0.78],loc:[6.167,1.931],cam:[1.469,0.671],tr:[0.174,0.026]}},
    semi: {n:93,t:[49.17,0.88,47.3,52.01],I:[6.02,3.735,3.807,3.885,4.004,4.149,4.328,4.469,4.614,4.73,5.434],p:[20.87,13.29,13.29,13.25,13.28,13.51,13.88,14.16,14.53,14.64,17.8],s:{d2:[3.085,0.757],d2p:[6.271,1.507],b1:[23.238,0.448],b2:[25.383,0.315],b3:[28.09,0.435],h5:[1.592,0.151],cur:[61.29,32.006],pt:[172.5,6.482],lon:[2.322,0.085],fr:[3.508,0.113],ip:[4.191,0.078],rap:[3.731,0.097],len:[4.732,0.147],dif:[1.002,0.184],difp:[26.939,5.375],per:[0.124,0.024],perp:[2.968,0.562],v10:[0.838,0.545],v10p:[1.972,1.29],pm:[13.759,0.565],d91:[1.355,0.67],loc:[6,1.373],cam:[1.398,0.645],tr:[0.18,0.032]}},
    elim: {n:133,t:[50.04,0.96,48.38,53.07],I:[6.066,3.806,3.888,3.979,4.101,4.248,4.399,4.543,4.69,4.804,5.516],p:[21.02,13.44,13.44,13.42,13.44,13.74,14.09,14.39,14.69,14.8,17.98],s:{d2:[3,0.807],d2p:[5.984,1.561],b1:[23.329,0.438],b2:[25.477,0.346],b3:[28.049,0.514],h5:[1.68,0.116],cur:[60,31.334],pt:[174.45,7.198],lon:[2.297,0.093],fr:[3.486,0.123],ip:[4.273,0.08],rap:[3.804,0.1],len:[4.81,0.179],dif:[1.006,0.199],difp:[26.526,5.584],per:[0.125,0.025],perp:[2.917,0.572],v10:[0.844,0.595],v10p:[1.947,1.382],pm:[13.94,0.631],d91:[1.368,0.621],loc:[5.772,1.502],cam:[1.481,0.67],tr:[0.18,0.033]}},
    alto: {n:86,t:[48.27,0.7,45.94,49.06],I:[5.926,3.667,3.742,3.805,3.922,4.068,4.248,4.387,4.516,4.634,5.352],p:[20.51,13.04,13.01,12.93,12.93,13.07,13.41,13.69,14.05,14.23,17.3],s:{d2:[2.974,0.667],d2p:[6.163,1.374],b1:[23.234,0.397],b2:[25.354,0.361],b3:[28.048,0.489],h5:[1.583,0.17],cur:[52.791,40.574],pt:[168.163,4.398],lon:[2.38,0.061],fr:[3.484,0.082],ip:[4.11,0.064],rap:[3.663,0.089],len:[4.64,0.141],dif:[0.977,0.178],difp:[26.763,5.315],per:[0.121,0.024],perp:[2.984,0.636],v10:[0.791,0.486],v10p:[1.893,1.186],pm:[13.372,0.379],d91:[1.198,0.749],loc:[6.372,1.644],cam:[1.267,0.658],tr:[0.174,0.028]}},
    inter: {n:86,t:[49.47,0.21,49.08,49.83],I:[6.054,3.779,3.846,3.937,4.052,4.19,4.358,4.486,4.634,4.736,5.394],p:[20.92,13.33,13.34,13.31,13.35,13.63,14,14.26,14.61,14.72,17.81],s:{d2:[2.84,0.756],d2p:[5.742,1.53],b1:[23.374,0.462],b2:[25.472,0.347],b3:[28.01,0.494],h5:[1.645,0.078],cur:[63.953,29.075],pt:[173.262,6.015],lon:[2.311,0.079],fr:[3.503,0.121],ip:[4.224,0.026],rap:[3.776,0.081],len:[4.741,0.123],dif:[0.964,0.188],difp:[25.642,5.508],per:[0.12,0.024],perp:[2.833,0.568],v10:[0.735,0.575],v10p:[1.718,1.359],pm:[13.837,0.52],d91:[1.395,0.538],loc:[5.847,1.492],cam:[1.5,0.609],tr:[0.179,0.033]}},
    bajo: {n:86,t:[50.69,0.77,49.86,53.07],I:[6.096,3.827,3.921,4.01,4.135,4.299,4.45,4.613,4.77,4.9,5.667],p:[21.22,13.64,13.64,13.63,13.66,14.05,14.37,14.73,14.99,15.12,18.42],s:{d2:[3.368,0.832],d2p:[6.641,1.614],b1:[23.197,0.469],b2:[25.421,0.329],b3:[28.177,0.496],h5:[1.671,0.144],cur:[61.86,27.03],pt:[177.471,6.855],lon:[2.257,0.085],fr:[3.501,0.133],ip:[4.325,0.065],rap:[3.826,0.107],len:[4.904,0.162],dif:[1.079,0.2],difp:[28.301,5.692],per:[0.134,0.025],perp:[3.102,0.572],v10:[1.043,0.624],v10p:[2.394,1.452],pm:[14.203,0.604],d91:[1.477,0.646],loc:[5.512,1.298],cam:[1.581,0.677],tr:[0.184,0.034]}},
    vel: {n:85,t:[49.63,1.29,45.94,53.07],I:[5.954,3.683,3.77,3.848,3.995,4.174,4.375,4.553,4.732,4.88,5.665],p:[20.82,13.18,13.16,13.16,13.18,13.41,13.88,14.27,14.65,14.88,18.01],s:{d2:[3.829,0.606],d2p:[7.706,1.142],b1:[22.773,0.247],b2:[25.278,0.361],b3:[28.542,0.376],h5:[1.65,0.135],cur:[66.353,30.583],pt:[172.606,5.653],lon:[2.32,0.072],fr:[3.479,0.1],ip:[4.223,0.112],rap:[3.683,0.1],len:[4.883,0.164],dif:[1.2,0.133],difp:[32.612,3.771],per:[0.15,0.017],perp:[3.565,0.422],v10:[1.465,0.388],v10p:[3.45,0.918],pm:[13.753,0.494],d91:[1.706,0.531],loc:[6.094,1.342],cam:[1.635,0.553],tr:[0.177,0.033]}},
    tec: {n:86,t:[49.34,1.11,46.29,52.75],I:[6.031,3.75,3.822,3.91,4.028,4.166,4.34,4.476,4.632,4.747,5.441],p:[20.77,13.29,13.27,13.23,13.27,13.54,13.91,14.09,14.57,14.7,17.83],s:{d2:[3.043,0.394],d2p:[6.164,0.76],b1:[23.269,0.132],b2:[25.402,0.291],b3:[28.077,0.311],h5:[1.609,0.133],cur:[57.907,33.89],pt:[172.453,7.088],lon:[2.323,0.092],fr:[3.495,0.107],ip:[4.208,0.1],rap:[3.748,0.092],len:[4.751,0.159],dif:[1.003,0.112],difp:[26.775,2.927],per:[0.125,0.014],perp:[2.971,0.315],v10:[0.82,0.265],v10p:[1.905,0.615],pm:[13.762,0.623],d91:[1.407,0.658],loc:[5.817,1.533],cam:[1.512,0.664],tr:[0.18,0.032]}},
    res: {n:87,t:[49.45,1.08,46.17,52.6],I:[6.09,3.838,3.916,3.993,4.086,4.216,4.341,4.458,4.558,4.647,5.312],p:[21.06,13.53,13.55,13.47,13.49,13.79,13.99,14.31,14.43,14.49,17.71],s:{d2:[2.329,0.449],d2p:[4.71,0.909],b1:[23.752,0.21],b2:[25.565,0.33],b3:[27.626,0.289],h5:[1.64,0.152],cur:[54.483,33.645],pt:[173.822,7.923],lon:[2.306,0.104],fr:[3.514,0.131],ip:[4.228,0.099],rap:[3.833,0.101],len:[4.654,0.137],dif:[0.821,0.11],difp:[21.45,2.97],per:[0.101,0.015],perp:[2.396,0.35],v10:[0.297,0.312],v10p:[0.682,0.709],pm:[13.895,0.694],d91:[0.966,0.559],loc:[5.782,1.672],cam:[1.207,0.684],tr:[0.18,0.032]}},
  },
  M: {
    fin: {n:31,t:[53.84,1.41,50.68,56.02],I:[6.449,4.094,4.212,4.304,4.423,4.56,4.7,4.874,5.016,5.173,6.032],p:[22.19,14.77,14.77,14.84,14.84,15.06,15.16,15.52,15.77,16.07,19.52],s:{d2:[3.292,0.769],d2p:[6.093,1.294],b1:[23.43,0.374],b2:[25.417,0.242],b3:[27.975,0.303],h5:[1.79,0.066],cur:[49.032,34.962],pt:[188.52,5.791],lon:[2.125,0.063],fr:[3.13,0.652],ip:[4.595,0.112],rap:[4.094,0.098],len:[5.179,0.215],dif:[1.085,0.194],difp:[26.506,4.821],per:[0.135,0.025],perp:[2.928,0.495],v10:[0.84,0.488],v10p:[1.788,1.038],pm:[15.201,0.5],d91:[1.29,0.824],loc:[6.071,1.923],cam:[1.516,0.851],tr:[0.183,0.039]}},
    semi: {n:94,t:[55.29,1.37,52.17,60.36],I:[6.518,4.16,4.291,4.4,4.53,4.703,4.87,5.057,5.214,5.365,6.183],p:[22.43,15.01,15.06,15.09,15.13,15.5,15.72,16.12,16.48,16.72,20.05],s:{d2:[3.786,1.105],d2p:[6.821,1.84],b1:[23.247,0.467],b2:[25.511,0.376],b3:[28.271,0.614],h5:[1.853,0.146],cur:[53.83,32.926],pt:[193.31,6.629],lon:[2.072,0.07],fr:[3.496,0.093],ip:[4.733,0.119],rap:[4.16,0.102],len:[5.374,0.273],dif:[1.214,0.267],difp:[29.214,6.53],per:[0.151,0.035],perp:[3.174,0.668],v10:[1.317,0.748],v10p:[2.762,1.574],pm:[15.648,0.579],d91:[1.713,0.728],loc:[5.641,1.739],cam:[1.723,0.768],tr:[0.185,0.034]}},
    elim: {n:130,t:[56,1.09,53.9,59.46],I:[6.563,4.228,4.341,4.468,4.624,4.794,4.938,5.114,5.285,5.425,6.222],p:[22.76,15.12,15.14,15.14,15.31,15.69,15.92,16.28,16.68,16.91,20.18],s:{d2:[3.765,0.868],d2p:[6.71,1.474],b1:[23.283,0.446],b2:[25.593,0.39],b3:[28.252,0.494],h5:[1.894,0.108],cur:[53.538,30.009],pt:[195.15,6.337],lon:[2.052,0.067],fr:[3.485,0.094],ip:[4.802,0.092],rap:[4.226,0.105],len:[5.43,0.212],dif:[1.203,0.228],difp:[28.538,5.747],per:[0.15,0.029],perp:[3.113,0.573],v10:[1.33,0.649],v10p:[2.756,1.365],pm:[15.805,0.537],d91:[1.792,0.631],loc:[5.508,1.475],cam:[1.862,0.679],tr:[0.188,0.041]}},
    alto: {n:84,t:[54,0.88,50.68,54.91],I:[6.45,4.104,4.223,4.331,4.469,4.62,4.749,4.895,5.042,5.16,5.955],p:[22.12,14.77,14.77,14.83,14.88,15.11,15.24,15.51,15.88,16.02,19.26],s:{d2:[3.187,0.544],d2p:[5.898,0.977],b1:[23.443,0.326],b2:[25.61,0.328],b3:[27.958,0.364],h5:[1.828,0.105],cur:[49.286,36.793],pt:[188.405,4.593],lon:[2.125,0.052],fr:[3.368,0.406],ip:[4.621,0.081],rap:[4.103,0.094],len:[5.166,0.128],dif:[1.062,0.141],difp:[25.939,3.747],per:[0.132,0.018],perp:[2.857,0.384],v10:[0.896,0.442],v10p:[1.905,0.948],pm:[15.226,0.409],d91:[1.25,0.578],loc:[6.215,1.715],cam:[1.31,0.64],tr:[0.181,0.032]}},
    inter: {n:85,t:[55.42,0.3,54.93,55.93],I:[6.54,4.191,4.31,4.424,4.56,4.738,4.883,5.075,5.215,5.35,6.137],p:[22.47,15.06,15.09,15.08,15.13,15.6,15.77,16.19,16.52,16.78,20.12],s:{d2:[3.647,0.74],d2p:[6.582,1.338],b1:[23.32,0.385],b2:[25.581,0.327],b3:[28.221,0.463],h5:[1.863,0.141],cur:[52.471,29.757],pt:[193.806,5.971],lon:[2.066,0.064],fr:[3.48,0.191],ip:[4.75,0.038],rap:[4.191,0.087],len:[5.361,0.123],dif:[1.171,0.183],difp:[28.021,4.886],per:[0.145,0.025],perp:[3.051,0.52],v10:[1.237,0.537],v10p:[2.589,1.154],pm:[15.695,0.514],d91:[1.718,0.548],loc:[5.741,1.441],cam:[1.765,0.61],tr:[0.186,0.039]}},
    bajo: {n:86,t:[56.98,0.83,55.94,60.36],I:[6.606,4.264,4.387,4.511,4.664,4.836,5.017,5.217,5.417,5.602,6.456],p:[23.11,15.28,15.33,15.33,15.55,15.92,16.26,16.66,17.08,17.41,20.75],s:{d2:[4.298,1.144],d2p:[7.529,1.923],b1:[23.104,0.539],b2:[25.436,0.435],b3:[28.491,0.599],h5:[1.907,0.111],cur:[57.442,27.576],pt:[198.657,5.062],lon:[2.015,0.051],fr:[3.487,0.091],ip:[4.88,0.069],rap:[4.262,0.095],len:[5.604,0.239],dif:[1.342,0.287],difp:[31.595,7.301],per:[0.167,0.036],perp:[3.425,0.715],v10:[1.656,0.802],v10p:[3.411,1.7],pm:[16.089,0.451],d91:[2.128,0.7],loc:[4.953,1.502],cam:[2.221,0.676],tr:[0.192,0.043]}},
    vel: {n:84,t:[56.03,1.37,53.3,60.36],I:[6.528,4.139,4.255,4.382,4.546,4.757,4.948,5.173,5.359,5.539,6.406],p:[22.64,15.02,15.02,15.04,15.17,15.63,15.89,16.38,16.75,17.07,20.46],s:{d2:[4.604,0.998],d2p:[8.192,1.611],b1:[22.806,0.358],b2:[25.414,0.444],b3:[28.676,0.513],h5:[1.865,0.163],cur:[58.81,29.51],pt:[195.083,6.166],lon:[2.053,0.064],fr:[3.481,0.085],ip:[4.789,0.118],rap:[4.138,0.094],len:[5.549,0.271],dif:[1.411,0.251],difp:[34.102,6.098],per:[0.175,0.033],perp:[3.647,0.635],v10:[1.927,0.64],v10p:[4.041,1.346],pm:[15.773,0.53],d91:[2.048,0.759],loc:[5.595,1.441],cam:[2.071,0.788],tr:[0.195,0.044]}},
    tec: {n:86,t:[55.42,1.35,51.58,58.84],I:[6.529,4.191,4.312,4.416,4.566,4.732,4.88,5.051,5.222,5.362,6.156],p:[22.55,15.02,15.05,15.06,15.17,15.52,15.67,15.96,16.41,16.63,19.88],s:{d2:[3.651,0.424],d2p:[6.582,0.687],b1:[23.313,0.111],b2:[25.575,0.304],b3:[28.21,0.329],h5:[1.868,0.105],cur:[51.395,33.542],pt:[192.924,7.128],lon:[2.077,0.077],fr:[3.433,0.278],ip:[4.749,0.125],rap:[4.189,0.104],len:[5.364,0.179],dif:[1.175,0.116],difp:[28.042,2.635],per:[0.146,0.015],perp:[3.08,0.282],v10:[1.232,0.306],v10p:[2.561,0.62],pm:[15.617,0.624],d91:[1.605,0.638],loc:[5.476,1.78],cam:[1.721,0.68],tr:[0.183,0.028]}},
    res: {n:85,t:[54.99,1.34,50.68,57.13],I:[6.542,4.23,4.354,4.47,4.583,4.707,4.825,4.968,5.099,5.219,5.995],p:[22.52,15.07,15.13,15.15,15.22,15.48,15.71,16.04,16.34,16.53,19.82],s:{d2:[2.902,0.411],d2p:[5.273,0.702],b1:[23.738,0.168],b2:[25.634,0.329],b3:[27.795,0.302],h5:[1.866,0.094],cur:[49.176,31.252],pt:[193.006,6.605],lon:[2.076,0.071],fr:[3.423,0.36],ip:[4.717,0.12],rap:[4.23,0.119],len:[5.225,0.169],dif:[0.995,0.118],difp:[23.548,2.845],per:[0.124,0.015],perp:[2.619,0.3],v10:[0.647,0.318],v10p:[1.338,0.655],pm:[15.632,0.572],d91:[1.459,0.589],loc:[5.793,1.661],cam:[1.518,0.648],tr:[0.182,0.04]}},
  },
};
const NC_NOM = { fin: 'Finalistas', semi: 'Semifinalistas', elim: 'Eliminatorias', alto: 'Rendimiento alto', inter: 'Rendimiento intermedio', bajo: 'Rendimiento bajo', vel: 'Tipo velocidad', tec: 'Tipo técnico', res: 'Tipo resistencia' };
const NC_SEXO = { H: 'hombres', M: 'mujeres' };
const NC_TIPO = { H: [23.045, 23.485], M: [23.135, 23.515] };   // cortes del % de la marca de la H1 a la H4: por debajo, velocidad; por encima, resistencia
const NC_PROP = { H: [[48, 3.6, 4.5, 0.9], [49, 3.7, 4.7, 1.0], [50, 3.8, 4.75, 1.0]], M: [[53, 4.0, 5.0, 1.0], [54, 4.1, 5.1, 1.1], [55, 4.1, 5.2, 1.1], [56, 4.2, 5.3, 1.2]] };   // propuesta por franja de marca: [hasta (s), intervalo más rápido, más lento, diferencia]
const NC_D2 = { H: 5, M: 6 }, NC_PER = 3;   // aceptable: 2.º − 1.er 200 en % de la marca (Lindeman 1995; en mujeres se propone el 6 %) y pérdida media entre intervalos (%)
const NC_CURVA = [0, 1, 5, 6, 7];   // H1, H2, H6, H7 y H8: las vallas de curva
const refSx = items => { const L = ordena((items || []).filter(x => x && x.d && (x.d.ref === 'H' || x.d.ref === 'M'))); return L.length ? L[L.length - 1].d.ref : null; };
const ncK = sx => { const L = (sx ? [sx] : ['H', 'M']).flatMap(s => ['alto', 'inter', 'bajo'].map(g => NC[s][g].s.h5[0] / NC[s][g].I[5])); return L.reduce((a, b) => a + b, 0) / L.length; };   // del apoyo tras la H5 al 200: ≈ 39 % del intervalo H5–H6
const ncNivel = (sx, t) => { const G = NC[sx]; return !(t > 0) ? null : t <= G.alto.t[3] ? 'alto' : t <= G.inter.t[3] ? 'inter' : t <= G.bajo.t[3] ? 'bajo' : 'fuera'; };
const ncTipo = (sx, p) => p == null ? null : p < NC_TIPO[sx][0] ? 'vel' : p > NC_TIPO[sx][1] ? 'res' : 'tec';
function ncRitmo(u) {   // pasos de las 9 unidades rítmicas (H1–H2 … H9–H10): estructura (n, n+1, n+1+1, n+2, n−1…), cambios y tramos
  if (u.length !== 9 || u.some(x => !(x > 0))) return null;
  const ch = [], tr = []; let ini = 1;
  for (let k = 1; k <= 9; k++) {
    if (k < 9 && u[k] !== u[k - 1]) ch.push({ ur: k + 1, de: u[k - 1], a: u[k], d: u[k] - u[k - 1] });
    if (k === 9 || u[k] !== u[k - 1]) { tr.push(n(u[k - 1]) + ' (H' + ini + '–H' + (k + 1) + ')'); ini = k + 1; }
  }
  return { n: u[0], ch, est: 'n' + ch.map(c => (c.d > 0 ? '+' : '−') + n(Math.abs(c.d))).join(''), tr };
}
function ncRefs(sx) {   // sus carreras medias, como carreras de referencia (no se cambian ni se borran)
  const L = [];
  (sx ? [sx] : ['H', 'M']).forEach(s => ['fin', 'semi', 'elim', 'alto', 'inter', 'bajo', 'vel', 'tec', 'res'].forEach(k => {
    const g = NC[s][k]; let c = 0; const t = g.I.map(x => (c += x).toFixed(2));
    L.push({ id: 'nc-' + s + '-' + k, nc: s, n: NC_NOM[k] + ' · ' + NC_SEXO[s], prueba: '400 m vallas', tramo: 0, marca: t[10], t, src: 'Base de datos · media de ' + g.n + ' carreras de Mundiales, Juegos y Europeo (2019–2022)' });
  }));
  return L;
}
const NC_CONC = {
  H: 'En hombres, el grupo de rendimiento alto es sobre todo de tipo resistencia (40,7 %) y técnico (38,7 %); de velocidad, un 20,9 %. En las finales, el 2.º 200 es lo que más va con la marca (rho = 0,91), así que perder poco al final pesa mucho; y menos cambios de ritmo van con mejores marcas.',
  M: 'En mujeres, el grupo de rendimiento alto es sobre todo de tipo velocidad (36 %), resistencia (32,6 %) y técnico (31,4 %): salir rápido cuenta, pero el tramo de la H7 a la H10 explica el 81 % de las diferencias de marca. En las finales, cuanto menor es la diferencia entre los dos 200 y entre el intervalo más lento y el más rápido, mejor marca.'
};
const NC_EST = {
  H: 'En hombres de rendimiento alto, el 97,7 % hace 13 pasos en la 1.ª unidad; de ellos, el 41,6 % sigue n+1 y el 21,4 %, n+1+1 (con 13 pasos, en toda la muestra: n+1+1 un 43,4 % y n+1 un 35 %). La estructura más usada en hombres es n+1.',
  M: 'En mujeres de rendimiento alto, el 75 % hace 15 pasos en la 1.ª unidad y el 23,8 %, 14. Con 15, la mayoría del grupo alto sigue n+1 (66,6 %); con 14, lo más usado es n+1+1 (58,8 %). Las finalistas y el grupo alto usan sobre todo n+1; los grupos intermedio y bajo, n+1+1 (56,5 % y 61,6 %).'
};
const NC_TTXT = { vel: 'sales más rápido (gastas menos % de tu marca de la H1 a la H4) y sueles perder más al final', tec: 'repartes en la zona media: ni sales muy rápido ni guardas mucho', res: 'sales más contenido y pierdes menos al final' };
function ncInforme(it, R, tA, sx, corto) {   // 400 m vallas: tipo de atleta, reparto y ritmo de pasos frente a los grupos de 513 carreras de grandes campeonatos
  const d = it.d || {}, F = R.final;
  let o = '';
  if (!sx) return '';
  if (!F) return corto ? '' : nota('Hace falta la marca final para compararla.');
  const G = NC[sx], niv = ncNivel(sx, F), sxT = NC_SEXO[sx], h = VALLA_M.slice(0, 10).map(m => tA(m)), T = [], Y = {};
  for (let i = 0; i < 11; i++) { const a = i ? h[i - 1] : 0, b = i < 10 ? h[i] : F; T.push(a != null && b != null && b > a ? b - a : null); }
  const pc = (a, b) => h[a] && h[b] && h[b] > h[a] ? (h[b] - h[a]) / F * 100 : null;
  Y.b1 = pc(0, 3); Y.b2 = pc(3, 6); Y.b3 = pc(6, 9);
  const Iv = T.slice(1, 10);
  if (Iv.every(x => x > 0)) { Y.rap = Math.min(...Iv); Y.len = Math.max(...Iv); Y.dif = Y.len - Y.rap; Y.difp = Y.dif / Y.rap * 100; Y.ip = Iv.reduce((a, b) => a + b, 0) / 9; Y.perp = (Iv[8] - Iv[0]) / 8 / Y.ip * 100; }
  if (h[4] && h[9] && h[9] > h[4]) { Y.v10 = h[9] - 2 * h[4]; Y.v10p = Y.v10 / (2 * h[4]) * 100; }
  if (h[4] && h[5] && h[5] > h[4]) { const t2 = h[4] + ncK(sx) * (h[5] - h[4]); Y.d2p = (F - 2 * t2) / F * 100; }
  const pM = VALLA_M.map(m => { const x = R.T.find(t => t.a === m); return x && x.pasos ? x.pasos : null; }), rit = ncRitmo(pM.slice(1, 10));
  if (pM.every(x => x > 0)) { Y.pt = pM.reduce((a, b) => a + b, 0) + 10; Y.lon = 400 / Y.pt; Y.fr = Y.pt / F; }
  if (rit) { Y.pm = pM.slice(1, 10).reduce((a, b) => a + b, 0) / 9; Y.d91 = pM[9] - pM[1]; Y.cam = rit.ch.length; }
  const at = d.at || []; if (NC_CURVA.every(i => at[i])) Y.cur = NC_CURVA.filter(i => at[i] === 'I').length / 5 * 100;
  const tipo = ncTipo(sx, Y.b1), cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  o += kpi([['Grupo por marca', esc(niv === 'fuera' ? 'Fuera de la muestra' : cap(NC_NOM[niv].replace('Rendimiento ', ''))), niv === 'fuera' ? 'la marca más lenta de ' + sxT + ': ' + fT(G.bajo.t[3]) : fT(G[niv].t[2]) + '–' + fT(G[niv].t[3]) + (G[niv].t[3] < 60 ? ' s' : '') + ' · ' + sxT], tipo ? ['Tipo de atleta', esc(cap(NC_NOM[tipo].replace('Tipo ', ''))), n(Y.b1, 2) + ' % de la H1 a la H4'] : null]);
  if (corto) return o;
  o += que('Aquí la base de datos son 513 carreras de Mundiales, Juegos y Europeo (2019–2022), partidas en tercios: por marca (rendimiento alto, intermedio y bajo) y por reparto (tipo velocidad, técnico o resistencia, según el % de la marca que se gasta de la H1 a la H4). Los datos en % valen para cualquier nivel; los tiempos, para marcas cercanas a las de la muestra.');
  if (niv === 'fuera') o += nota('Tu marca es más lenta que la más lenta de la muestra de ' + sxT + ' (' + fT(G.bajo.t[3]) + '): fíjate sobre todo en los datos en %, el reparto, que valen para cualquier nivel.');
  if (tipo) o += nota('Por tu reparto eres de tipo <b>' + esc(NC_NOM[tipo].replace('Tipo ', '')) + '</b>: ' + NC_TTXT[tipo] + '. Pérdida media por intervalo: tipo velocidad ' + n(G.vel.s.perp[0], 1) + ' %, técnico ' + n(G.tec.s.perp[0], 1) + ' %, resistencia ' + n(G.res.s.perp[0], 1) + ' %. Cortes (' + sxT + '): velocidad por debajo del ' + n(NC_TIPO[sx][0], 2) + ' % y resistencia por encima del ' + n(NC_TIPO[sx][1], 2) + ' %.');
  const GR3 = ['alto', 'inter', 'bajo'], col = g => g === niv ? ' style="color:var(--pri)"' : '';
  const FIL = [['2.º − 1.er 200 ≈ (% de la marca)', 'd2p', 1], ['H1–H4 (% de la marca)', 'b1', 2], ['H4–H7 (% de la marca)', 'b2', 2], ['H7–H10 (% de la marca)', 'b3', 2], ['Intervalo medio (s)', 'ip', 2], ['Intervalo más rápido (s)', 'rap', 2], ['Intervalo más lento (s)', 'len', 2], ['Lento − rápido (s)', 'dif', 2], ['Lento − rápido (% del rápido)', 'difp', 1], ['Pérdida media por intervalo (%)', 'perp', 1], ['H10 − 2 × H5 (s)', 'v10', 2], ['Pasos totales', 'pt', 1], ['Metros por paso', 'lon', 2], ['Pasos por segundo', 'fr', 2], ['Pasos medios por intervalo', 'pm', 1], ['Pasos 9.ª − 1.ª unidad', 'd91', 1], ['Cambios de ritmo', 'cam', 1], ['Vallas de curva con la izquierda (%)', 'cur', 0]];
  o += '<p class="ts-st">Tú frente a los tres grupos de ' + sxT + '</p><div class="ts-tab ts-t5"><div><span>Dato</span><b>Tú</b><b>Alto</b><b>Interm.</b><b>Bajo</b></div>'
    + '<div><span>Marca (s)</span><b>' + fT(F) + '</b>' + GR3.map(g => '<b' + col(g) + '>' + fT(G[g].t[0]) + '</b>').join('') + '</div>'
    + FIL.filter(f => Y[f[1]] != null).map(([l, k, nd]) => '<div><span>' + l + '</span><b>' + n(Y[k], nd) + '</b>' + GR3.map(g => '<b' + col(g) + '>' + n(G[g].s[k][0], nd) + '</b>').join('') + '</div>').join('') + '</div>';
  o += nota('Medias de cada grupo' + (niv !== 'fuera' ? '; en azul, el de tu marca' : '') + '. El 2.º − 1.er 200 sale de tu paso estimado por el 200.');
  if (Y.d2p != null) { const L = NC_D2[sx]; o += semBloque('Diferencia entre los dos 200', Y.d2p, [[L, 'Equilibrada', CV.ve], [Infinity, 'Desequilibrada', CV.na]], { lo: 0, hi: 12, fmt: x => n(x, 1) + ' %', ref: 'El 2.º 200 menos el 1.º, en % de la marca. Aceptable hasta el ' + n(L) + ' % (' + (sx === 'H' ? 'Lindeman, 1995' : 'en mujeres se sube al 6 %, la media del grupo alto') + '). Grupos: alto ' + n(G.alto.s.d2p[0], 1) + ' %, intermedio ' + n(G.inter.s.d2p[0], 1) + ' %, bajo ' + n(G.bajo.s.d2p[0], 1) + ' %.' }); }
  if (Y.perp != null) o += semBloque('Pérdida media entre intervalos', Y.perp, [[NC_PER, 'Dentro del 3 %', CV.ve], [Infinity, 'Por encima del 3 %', CV.na]], { lo: 0, hi: 6, fmt: x => n(x, 1) + ' %', ref: 'Lo que tarda de más cada intervalo respecto al anterior, de media, en % de tu intervalo medio. Se propone un 3 % como máximo aceptable en hombres y mujeres. Grupos: alto ' + n(G.alto.s.perp[0], 1) + ' %, intermedio ' + n(G.inter.s.perp[0], 1) + ' %, bajo ' + n(G.bajo.s.perp[0], 1) + ' %.' });
  if (Y.dif != null) {
    const A = NC_PROP[sx], fr = A.findIndex(b => F < b[0]);
    if (fr >= 0) { const b = A[fr]; o += nota('<b>Referencia para marcas ' + (fr ? 'de ' + n(A[fr - 1][0]) + ' a ' + n(b[0]) + ' s' : 'por debajo de ' + n(b[0]) + ' s') + '</b>: intervalo más rápido ≈ ' + n(b[1], 2) + ' s, el más lento ≈ ' + n(b[2], 2) + ' s (diferencia ≈ ' + n(b[3], 1) + ' s). Tú: ' + n(Y.rap, 2) + ' s, ' + n(Y.len, 2) + ' s (' + n(Y.dif, 2) + ' s).'); }
    o += nota(sx === 'H' ? 'En hombres, la diferencia entre el intervalo más lento y el más rápido ronda 1 s en todos los grupos; los mejores están cerca o por debajo. Más que la diferencia, cuenta el tiempo de cada uno: que el rápido sea rápido y que el lento no se dispare.' : 'En mujeres se propone que la diferencia entre el intervalo más lento y el más rápido no pase de 1,2 s (antes se proponía 1,4 s). Para subir de grupo, lo que más cambia es el intervalo más lento.');
  }
  if (rit) o += nota('<b>Tu estructura rítmica:</b> ' + rit.tr.join(' · ') + ' → <b>' + esc(rit.est) + '</b>' + (rit.ch.length ? ', ' + rit.ch.length + (rit.ch.length === 1 ? ' cambio' : ' cambios') + '; el primero en la unidad ' + rit.ch[0].ur + ' (H' + rit.ch[0].ur + '–H' + (rit.ch[0].ur + 1) + ')' : ', sin cambios') + '. En la base de datos (' + sxT + '), el grupo alto hace ' + n(G.alto.s.cam[0], 1) + ' cambios de media y el primero en la unidad ' + n(G.alto.s.loc[0], 1) + '; el bajo, ' + n(G.bajo.s.cam[0], 1) + ' y en la ' + n(G.bajo.s.loc[0], 1) + '.') + nota(NC_EST[sx]);
  const A = G.alto, fx = F / A.t[0], nomT = i => i === 0 ? 'Salida–H1' : i === 10 ? 'H10–meta' : 'H' + i + '–H' + (i + 1);
  if (T.filter(x => x != null).length >= 3) {
    o += '<p class="ts-st">Tu marca con el reparto del grupo alto</p><div class="ts-tab ts-t4"><div><span>Tramo</span><b>Tú</b><b>Modelo</b><b>Dif.</b></div>' + T.map((x, i) => x == null ? '' : '<div><span>' + nomT(i) + '</span><b>' + n(x, 2) + '</b><b>' + n(A.I[i] * fx, 2) + '</b><b style="color:' + colDif(x - A.I[i] * fx) + '">' + sg(x - A.I[i] * fx, 2) + '</b></div>').join('') + '</div>';
    o += nota('Modelo: el reparto medio del grupo alto de ' + sxT + ' (' + fT(A.t[0]) + ' s) llevado a tu marca. En verde, los tramos que corres más rápido que el modelo; en rojo, los más lentos. Para compararla con otros grupos (finalistas, tipo velocidad…), elígelos arriba.');
  }
  const meta = tiempo(d.mobj);
  if (meta) { let c = 0; const Pm = A.I.map(x => (c += x * meta / A.t[0])); o += nota('<b>Para tu objetivo (' + esc(fT(meta)) + ')</b>, con el reparto del grupo alto pasarías: ' + Pm.slice(0, 10).map((x, i) => 'H' + (i + 1) + ' ' + fT(x)).join(' · ') + '.'); }
  o += nota('<b>Lo que enseñan estas carreras:</b> ' + NC_CONC[sx] + ' No hay un único reparto óptimo; las carreras más equilibradas y con menos pasos van con las mejores marcas, y con las zapatillas de placa y las pistas nuevas se tiende a dar menos pasos.');
  return o + '<p class="ts-fuente">Base de datos: 513 carreras de 161 vallistas en Doha 2019, Tokio 2020, Oregón 2022 y Múnich 2022; tiempos al primer apoyo tras cada valla.</p>';
}
function vallasInforme(it, corto, items) {   // 400 m vallas: el 200 estimado, bloques, intervalos con semáforo, amplitud, cadencia, pierna y curva
  const R = C(it), d = it.d || {}, tA = m => { if (m === 400) return R.final; const i = R.P.indexOf(m); return i >= 0 ? tiempo((d.t || [])[i]) : null; };
  let o = '';
  const t5 = tA(185), t6 = tA(220), sx = d.ref === 'H' || d.ref === 'M' ? d.ref : refSx(items);
  if (t5 && t6 && t6 > t5 && R.final) { const k = ncK(sx), t200 = t5 + k * (t6 - t5), s2 = R.final - t200; o += '<p class="ts-st">Los dos 200</p>' + kpi([['1.er 200', '≈ ' + fT(t200), 'estimado'], ['2.º 200', '≈ ' + fT(s2), 'estimado'], ['Diferencial', sg(s2 - t200, 2) + ' s', '2.º − 1.er 200']]) + nota('El paso por el 200 está calculado: tu tiempo en la H5 más el ' + n(k * 100) + ' % de lo que tardas de la H5 a la H6, que es lo que se tarda de media en 513 carreras de alto nivel' + (sx ? ' (' + NC_SEXO[sx] + ')' : '') + '.'); }
  const r2 = x => Math.round(x * 100) / 100, I = []; for (let k = 1; k <= 9; k++) { const a = tA(VALLA_M[k - 1]), b = tA(VALLA_M[k]); if (a && b && b > a) I.push({ n: 'H' + k + '–H' + (k + 1), t: r2(b - a) }); }
  if (I.length >= 2) {
    o += '<p class="ts-st">De valla a valla</p>' + barras(I.map((x, i) => ({ l: 'H' + (i + 2), v: x.t, c: i ? nivel(r2(x.t - I[i - 1].t), ZPAR)[2] : AZ })), { titulo: 'Tiempo de valla a valla', fmt: v => n(v, 2) });
    o += '<div class="ts-tab ts-t3"><div><span>Intervalo</span><b>Tiempo</b><b>Frente al anterior</b></div>' + I.map((x, i) => '<div><span>' + x.n + '</span><b>' + n(x.t, 2) + ' s</b><b>' + (i ? chipZ(r2(x.t - I[i - 1].t), ZPAR, sg(r2(x.t - I[i - 1].t), 2) + ' s') : '—') + '</b></div>').join('') + '</div>' + leyZ(ZPAR, (a, b) => tramoTxt(a, b, ' s'));
    const mj = I.reduce((a, b) => b.t < a.t ? b : a), pe = I.reduce((a, b) => b.t > a.t ? b : a);
    o += semBloque('El peor intervalo frente al mejor', r2(pe.t - mj.t), ZMP, { lo: 0.4, hi: 1.5, fmt: x => n(x, 2) + ' s', ref: 'Del mejor (' + mj.n + ', ' + n(mj.t, 2) + ' s) al peor (' + pe.n + ', ' + n(pe.t, 2) + ' s). Escala de tu entrenador: menos de 0,75 s, 0,75–1,00, 1,00–1,10, 1,10–1,20 y desde 1,20 s.' });
  }
  const Bq = [[1, 4], [4, 7], [7, 10]].map(([a, b]) => { const ta = tA(VALLA_M[a - 1]), tb = tA(VALLA_M[b - 1]); return ta && tb && tb > ta ? { n: 'H' + a + '–H' + b, t: r2(tb - ta), v: 105 / (tb - ta), m: r2((tb - ta) / 3) } : null; });
  if (Bq.every(Boolean)) {
    o += '<p class="ts-st">Por bloques</p>' + barras(Bq.map((b, i) => ({ l: b.n, v: b.v, c: i ? nivel(r2(b.m - Bq[i - 1].m), ZPAR)[2] : AZ })), { titulo: 'Velocidad de cada bloque', fmt: v => n(v, 2) });
    o += '<div class="ts-tab ts-t4 ts-t4b"><div><span>Bloque</span><b>Tiempo</b><b>Intervalo medio</b><b>Pierde</b></div>' + Bq.map((b, i) => '<div><span>' + b.n + '</span><b>' + n(b.t, 2) + ' s</b><b>' + n(b.m, 2) + ' s</b><b>' + (i ? chipZ(r2(b.m - Bq[i - 1].m), ZPAR, sg(r2(b.m - Bq[i - 1].m), 2) + ' s · ' + n((1 - b.v / Bq[i - 1].v) * 100, 1) + ' %') : '—') + '</b></div>').join('') + '</div>';
    o += nota('Bloque 2 frente al 1: <b>' + n((1 - Bq[1].v / Bq[0].v) * 100, 1) + ' %</b> más lento; bloque 3 frente al 2: <b>' + n((1 - Bq[2].v / Bq[1].v) * 100, 1) + ' %</b>. El color, con la misma escala de valla a valla, en el intervalo medio de cada bloque.');
  }
  const cp = R.T.filter(x => x.pasos);
  if (cp.length) { const D = cp.reduce((a, x) => a + x.a - x.de, 0), Pz = cp.reduce((a, x) => a + x.pasos, 0), Tt = cp.reduce((a, x) => a + x.t, 0); o += kpi([['Amplitud media', n(D / Pz, 2) + ' m', 'por paso'], ['Cadencia media', n(Pz / Tt, 2), 'pasos por segundo'], ['Pasos contados', n(Pz), n(D) + ' m']]); }
  const at = (d.at || []).slice(0, 10).filter(Boolean);
  if (at.length) { const iz = at.filter(x => x === 'I').length; o += kpi([['Ataca con la izquierda', n(iz / at.length * 100) + ' %', iz + ' de ' + at.length + ' vallas'], ['Ataca con la derecha', n((at.length - iz) / at.length * 100) + ' %', (at.length - iz) + ' de ' + at.length + ' vallas']]); }
  if (R.T.length >= 3) o += '<p class="ts-st">Curva de velocidad</p>' + linea(R.T.map(x => ({ l: hNom(x.a), v: x.v })), { titulo: 'Velocidad en cada tramo', fmt: v => n(v, 2) }) + nota('m/s de la salida a la H1, de valla a valla y de la H10 a la meta.');
  return o + (corto ? ncInforme(it, R, tA, sx, true) : '');
}

// ---------- 110, 100 y 60 m vallas: de la salida a la H1, de valla a valla, por bloques y de la última a la meta ----------
const ultV = p => 'H' + ((VALLAS_P[p] || VALLA_M).length - 1);
function cortasInforme(it, corto) {
  if (corto) return '';
  const d = it.d || {}, c = curva(d), k0 = (VALLAS_P[d.prueba] || VALLA_M).length - 1, h = c.acu, r2 = x => Math.round(x * 100) / 100, I = [];
  for (let k = 1; k < k0; k++) if (h[k - 1] && h[k] && h[k] > h[k - 1]) I.push({ n: 'H' + k + '–H' + (k + 1), t: r2(h[k] - h[k - 1]) });
  let o = '';
  if (I.length >= 2) {
    const mj = I.reduce((a, b) => b.t < a.t ? b : a), pe = I.reduce((a, b) => b.t > a.t ? b : a), md = I.reduce((a, b) => a + b.t, 0) / I.length;
    o += '<p class="ts-st">De valla a valla</p>' + kpi([['Intervalo medio', n(md, 2) + ' s', I.length + (I.length === 1 ? ' intervalo' : ' intervalos')], ['El más rápido', n(mj.t, 2) + ' s', mj.n], ['El más lento', n(pe.t, 2) + ' s', pe.n]]);
    o += nota('Del apoyo tras una valla al apoyo tras la siguiente. Del más rápido al más lento, <b>' + n(r2(pe.t - mj.t), 2) + ' s</b>' + (I.length >= 6 ? '; de los tres primeros a los tres últimos, ' + sg(r2((I.slice(-3).reduce((a, b) => a + b.t, 0) - I.slice(0, 3).reduce((a, b) => a + b.t, 0)) / 3), 2) + ' s por intervalo' : '') + '.');
  }
  const Bq = [[1, 4], [4, 7], [7, 10]].map(([a, b]) => { const ta = h[a - 1], tb = h[b - 1]; return ta && tb && tb > ta ? { n: 'H' + a + '–H' + b, t: r2(tb - ta), m: r2((tb - ta) / 3) } : null; });
  if (k0 === 10 && Bq.every(Boolean)) o += '<p class="ts-st">Por bloques</p><div class="ts-tab ts-t4"><div><span>Bloque</span><b>Tiempo</b><b>Intervalo medio</b><b>Frente al anterior</b></div>' + Bq.map((b, i) => '<div><span>' + b.n + '</span><b>' + n(b.t, 2) + ' s</b><b>' + n(b.m, 2) + ' s</b><b>' + (i ? '<span style="color:' + colDif(b.m - Bq[i - 1].m) + '">' + sg(r2(b.m - Bq[i - 1].m), 2) + ' s</span>' : '—') + '</b></div>').join('') + '</div>';
  const hu = h[k0 - 1]; if (h[0] || (hu && c.fin > hu)) o += kpi([h[0] ? ['Salida–H1', n(h[0], 2) + ' s', 'con la reacción'] : null, hu && c.fin > hu ? ['H' + k0 + '–meta', n(c.fin - hu, 2) + ' s', 'el final'] : null]);
  const T = tramosDe(c.P, c.acu);
  if (T.length >= 3) o += '<p class="ts-st">Curva de velocidad</p>' + linea(T.map(x => ({ l: hNom(x.a), v: x.v })), { titulo: 'Velocidad en cada tramo', fmt: v => n(v, 2) }) + nota('m/s de la salida a la H1, de valla a valla y de la H' + k0 + ' a la meta.');
  return o;
}

// ---------- medias por franjas de marca (60, 100, 200, 400 y 400 m vallas; 110 m vallas en hombres y 100 m vallas en mujeres) ----------
// 31.170 carreras con parciales que cuadran con la marca (viento legal en 60, 100, 200 y vallas cortas; sin pista cubierta en 200 y 400; sin pruebas
// en recta, de otras alturas ni a mano dudosas).
// AF[prueba]: P puntos en m (sin la meta) y, por sexo (H/M): n carreras, B franjas [desde, hasta, n,
// marca media, mín, máx] (0 = sin límite), F fracción media de la marca en cada punto ×10⁴, S su desviación ×10⁴, N carreras con ese punto y
// X datos de la prueba por franja: v vel. máx. [media, DE] (m/s, el mejor 10 m), xv dónde se alcanza (m), dv lo que cae del máximo al último
// 10 m (%), n · d 2.ª − 1.ª mitad (s; en 400 m vallas, con el 200 estimado: H5 + k·(H6 − H5)), ne · pa pasos hasta la H1,
// pi pasos medios de cada intervalo (H1–H2 … H9–H10), p12 [pasos, % de carreras] del 1.er intervalo, np · ri de la H10 a la meta (s) ·
// h1 de la salida a la H1 (s). Los parciales cuentan desde el disparo (con la reacción); en vallas, al apoyo tras cada valla.
const AF = {"60 m":{P:[10,20,30,40,50],H:{B:[[0,6.7,82,6.63,6.48,6.69],[6.7,6.8,61,6.74,6.7,6.79],[6.8,6.9,42,6.84,6.8,6.89],[6.9,0,39,7.08,6.9,7.72]],F:[[2892,4469,5911,7287,8636],[2887,4452,5905,7281,8633],[2873,4466,5905,7274,8626],[2838,4429,5872,7241,8604]],S:[[75,60,48,43,39],[65,66,48,44,33],[61,54,48,37,37],[47,51,46,43,31]],N:[[55,67,73,67,72],[44,54,60,54,60],[37,41,42,41,42],[37,38,39,38,39]],X:[{v:[11.273,0.282],xv:[50.926,5.534],dv:[2.087,2.598],n:54},{v:[11.046,0.24],xv:[51.136,6.111],dv:[2.054,2.179],n:44},{v:[10.847,0.194],xv:[49.459,6.127],dv:[2.257,2.988],n:37},{v:[10.454,0.288],xv:[45.946,5.432],dv:[3.013,1.861],n:37}],n:224},M:{B:[[0,7.3,43,7.15,7.01,7.29],[7.3,7.6,57,7.44,7.3,7.56],[7.6,0,52,7.78,7.6,8.26]],F:[[2840,4415,5869,7245,8621],[2822,4379,5824,7214,8594],[2809,4372,5813,7202,8598]],S:[[68,45,69,29,19],[86,64,47,44,33],[59,51,38,41,28]],N:[[35,43,35,42,34],[51,57,57,57,57],[52,52,52,52,52]],X:[{v:[10.234,0.163],xv:[52.353,5.97],dv:[0.944,1.11],n:34},{v:[9.834,0.23],xv:[47.647,6.741],dv:[2.753,2.813],n:51},{v:[9.384,0.234],xv:[46.923,7.478],dv:[2.212,2.163],n:52}],n:152}},"100 m":{P:[10,20,30,40,50,60,70,80,90],H:{B:[[0,9.9,99,9.83,9.58,9.89],[9.9,10.0,172,9.95,9.9,9.99],[10.0,10.1,268,10.05,10.0,10.09],[10.1,10.2,352,10.15,10.1,10.19],[10.2,10.3,365,10.24,10.2,10.29],[10.3,10.5,625,10.39,10.3,10.49],[10.5,10.7,416,10.59,10.5,10.69],[10.7,11.0,347,10.83,10.7,10.99],[11.0,11.4,249,11.16,11.0,11.39],[11.4,0,169,11.74,11.4,13.34]],F:[[1913,2964,3896,4792,5659,6516,7374,8235,9107],[1902,2945,3878,4771,5637,6503,7360,8229,9100],[1886,2932,3859,4755,5619,6485,7342,8218,9090],[1881,2926,3851,4749,5607,6482,7333,8215,9091],[1869,2906,3834,4723,5586,6460,7318,8200,9085],[1866,2891,3818,4703,5574,6443,7308,8191,9082],[1846,2868,3799,4680,5549,6425,7288,8178,9070],[1838,2856,3784,4666,5535,6414,7281,8175,9072],[1820,2827,3751,4633,5508,6386,7257,8155,9059],[1761,2761,3695,4542,5385,6331,7150,8114,8992]],S:[[39,40,44,44,41,39,32,29,23],[39,43,42,44,43,41,35,34,26],[46,48,48,51,46,45,38,37,25],[43,48,45,51,43,48,37,37,26],[42,44,43,46,40,43,34,35,24],[40,44,42,44,43,42,38,34,26],[43,44,49,50,52,52,49,46,37],[44,52,48,56,52,48,44,38,30],[48,54,59,64,71,65,75,67,52],[94,115,135,182,249,171,241,151,153]],N:[[77,85,92,82,82,99,81,95,80],[126,157,153,155,129,171,127,168,129],[200,251,232,250,204,263,199,258,202],[231,333,276,334,235,351,233,346,230],[254,337,327,336,265,364,262,353,255],[418,540,564,532,420,622,421,596,416],[255,315,377,318,278,412,264,393,270],[186,231,316,233,213,337,202,310,220],[111,149,213,149,126,242,112,200,136],[62,96,135,96,67,167,60,150,62]],X:[{v:[11.954,0.162],xv:[65.479,9.514],dv:[4.52,2.331],n:73},{v:[11.76,0.118],xv:[65.528,10.984],dv:[4.832,2.473],n:123},{v:[11.654,0.177],xv:[62.917,9.062],dv:[5.982,2.711],n:192},{v:[11.53,0.217],xv:[63.04,10.24],dv:[5.859,3.01],n:227},{v:[11.378,0.19],xv:[60.323,9.791],dv:[6.088,2.867],n:248},{v:[11.212,0.182],xv:[59.662,9.863],dv:[6.339,2.782],n:385},{v:[10.965,0.155],xv:[58.547,9.407],dv:[7.241,4.021],n:234},{v:[10.689,0.146],xv:[57.771,9.571],dv:[6.495,2.962],n:175},{v:[10.353,0.213],xv:[54.727,10.332],dv:[7.472,4.854],n:110},{v:[9.895,0.381],xv:[51.017,8.962],dv:[12.854,11.619],n:59}],n:3062},M:{B:[[0,10.9,114,10.79,10.49,10.89],[10.9,11.0,128,10.95,10.9,10.99],[11.0,11.15,275,11.07,11.0,11.14],[11.15,11.3,306,11.22,11.15,11.29],[11.3,11.5,383,11.4,11.3,11.49],[11.5,11.7,302,11.6,11.5,11.69],[11.7,12.0,460,11.83,11.7,11.99],[12.0,12.4,212,12.17,12.0,12.39],[12.4,12.9,131,12.64,12.4,12.89],[12.9,0,84,13.3,12.9,14.53]],F:[[1838,2875,3805,4702,5568,6443,7312,8197,9081],[1833,2864,3785,4682,5549,6424,7296,8182,9075],[1831,2848,3774,4661,5536,6408,7283,8172,9073],[1824,2832,3753,4642,5517,6393,7270,8164,9066],[1809,2815,3733,4624,5498,6377,7256,8155,9061],[1785,2789,3710,4594,5469,6351,7236,8137,9053],[1767,2770,3689,4572,5447,6335,7222,8131,9050],[1746,2744,3670,4547,5425,6320,7204,8123,9040],[1742,2734,3644,4530,5403,6308,7190,8119,9035],[1733,2715,3607,4503,5367,6273,7154,8093,9011]],S:[[43,40,42,44,42,41,34,31,25],[48,48,44,43,36,38,30,31,24],[46,39,40,41,39,36,32,29,21],[48,44,50,43,42,41,37,36,30],[43,46,44,51,45,45,38,39,28],[45,56,47,56,48,53,42,44,31],[44,51,49,51,44,49,39,38,27],[59,71,62,69,59,60,54,48,38],[66,67,71,75,72,62,55,44,32],[95,97,114,128,166,132,170,127,113]],N:[[64,100,82,101,66,113,63,112,65],[82,113,100,112,89,120,82,119,86],[197,252,234,251,203,269,194,259,197],[195,278,258,279,214,303,211,284,201],[241,358,338,358,243,378,238,370,238],[227,283,276,285,230,299,222,287,222],[328,380,426,393,365,453,339,437,336],[85,122,181,124,126,200,111,172,119],[50,70,101,70,55,128,50,99,69],[42,65,61,65,42,84,42,71,47]],X:[{v:[10.745,0.212],xv:[58.387,8.461],dv:[6.047,2.571],n:62},{v:[10.585,0.139],xv:[58.082,10.157],dv:[6.382,2.062],n:73},{v:[10.467,0.153],xv:[57.143,8.424],dv:[6.863,2.242],n:182},{v:[10.306,0.134],xv:[56.828,8.433],dv:[7.174,3.052],n:186},{v:[10.121,0.164],xv:[54.805,9.752],dv:[7.513,2.892],n:231},{v:[9.914,0.228],xv:[54.346,8.608],dv:[7.91,3.172],n:214},{v:[9.681,0.169],xv:[51.845,9.287],dv:[7.86,2.874],n:309},{v:[9.384,0.164],xv:[50.37,8.232],dv:[8.509,4.278],n:81},{v:[9.07,0.207],xv:[44.667,10.873],dv:[9.448,3.781],n:45},{v:[8.607,0.344],xv:[46.667,8.357],dv:[11.163,8.467],n:42}],n:2395}},"200 m":{P:[50,100,150],H:{B:[[0,19.8,88,19.64,19.19,19.79],[19.8,20.0,149,19.9,19.8,19.99],[20.0,20.2,259,20.1,20.0,20.19],[20.2,20.4,333,20.3,20.2,20.39],[20.4,20.6,368,20.5,20.4,20.59],[20.6,20.9,518,20.73,20.6,20.89],[20.9,21.3,411,21.07,20.9,21.29],[21.3,21.8,227,21.51,21.3,21.79],[21.8,22.5,122,22.12,21.8,22.49],[22.5,0,81,23.1,22.5,25.73]],F:[[2927,5199,7531],[2924,5192,7524],[2907,5180,7509],[2893,5158,7499],[2875,5143,7486],[2861,5126,7474],[2843,5116,7467],[2837,5116,7472],[2818,5095,7461],[2760,5074,7443]],S:[[45,48,44],[41,48,41],[34,54,39],[46,58,50],[41,55,44],[43,67,53],[48,61,50],[57,58,57],[47,63,53],[80,89,72]],N:[[49,87,52],[91,149,93],[149,259,160],[194,333,213],[224,368,245],[347,518,389],[275,411,342],[145,225,204],[41,122,97],[11,81,62]],X:[{d:[-0.783,0.188],n:87},{d:[-0.763,0.189],n:149},{d:[-0.725,0.216],n:259},{d:[-0.642,0.233],n:333},{d:[-0.586,0.223],n:368},{d:[-0.523,0.277],n:518},{d:[-0.491,0.257],n:411},{d:[-0.498,0.251],n:225},{d:[-0.418,0.28],n:122},{d:[-0.343,0.417],n:81}],n:2556},M:{B:[[0,22.0,95,21.81,21.34,21.99],[22.0,22.3,222,22.17,22.0,22.29],[22.3,22.6,331,22.45,22.3,22.59],[22.6,22.9,406,22.74,22.6,22.89],[22.9,23.3,408,23.09,22.9,23.29],[23.3,23.8,378,23.51,23.3,23.79],[23.8,24.3,285,24.03,23.8,24.29],[24.3,25.0,279,24.6,24.3,24.99],[25.0,26.0,119,25.38,25.01,25.99],[26.0,0,62,26.81,26.03,29.56]],F:[[2848,5126,7490],[2824,5089,7452],[2810,5078,7438],[2793,5066,7430],[2784,5050,7419],[2763,5039,7407],[2750,5030,7410],[2743,5036,7411],[2717,4996,7377],[2713,4991,7383]],S:[[40,52,96],[34,50,50],[39,55,48],[47,56,52],[52,55,52],[48,59,51],[50,66,61],[48,94,40],[47,81,57],[55,64,47]],N:[[52,95,61],[121,221,138],[189,330,220],[247,406,272],[270,404,301],[250,376,295],[204,285,252],[216,278,243],[55,119,77],[19,62,48]],X:[{d:[-0.547,0.225],n:95},{d:[-0.396,0.22],n:221},{d:[-0.35,0.248],n:330},{d:[-0.299,0.254],n:406},{d:[-0.232,0.255],n:404},{d:[-0.183,0.276],n:376},{d:[-0.146,0.32],n:285},{d:[-0.175,0.465],n:278},{d:[0.019,0.409],n:119},{d:[0.051,0.346],n:62}],n:2585}},"400 m":{P:[50,100,150,200,250,300,350],H:{B:[[0,44.0,79,43.72,43.03,43.99],[44.0,44.5,280,44.29,44.0,44.49],[44.5,45.0,518,44.76,44.5,44.99],[45.0,45.5,533,45.24,45.0,45.49],[45.5,46.0,528,45.73,45.5,45.99],[46.0,46.5,354,46.23,46.0,46.49],[46.5,47.0,312,46.74,46.5,46.99],[47.0,48.0,477,47.45,47.0,47.99],[48.0,49.0,274,48.41,48.0,48.99],[49.0,50.0,106,49.44,49.0,49.99],[50.0,0,138,51.45,50.0,56.79]],F:[[1387,2501,3626,4824,6021,7288,8590],[1378,2494,3624,4814,6020,7285,8584],[1375,2489,3615,4799,6009,7275,8586],[1369,2487,3602,4792,5991,7269,8574],[1363,2472,3596,4774,5986,7258,8572],[1356,2461,3583,4759,5971,7247,8568],[1350,2456,3581,4760,5972,7249,8567],[1346,2449,3582,4761,5986,7257,8576],[1336,2432,3571,4742,5974,7247,8574],[1324,2417,3571,4735,5985,7244,8577],[1306,2417,3526,4737,5936,7254,8553]],S:[[25,44,51,69,75,62,46],[25,41,50,63,60,69,65],[26,61,53,77,66,74,42],[25,79,59,95,75,94,46],[28,55,58,82,71,79,49],[31,59,62,85,78,82,48],[30,70,62,86,79,86,44],[30,50,75,89,103,90,68],[29,56,79,96,102,95,65],[28,55,69,102,96,96,60],[37,83,90,124,108,123,64]],N:[[38,69,38,78,38,78,41],[133,231,136,275,137,260,146],[196,422,205,508,211,493,226],[183,419,191,513,194,497,213],[195,442,206,515,208,498,229],[181,318,184,350,188,340,209],[170,295,172,311,174,303,202],[276,453,282,474,281,466,309],[129,269,132,274,132,270,141],[52,104,53,106,53,103,54],[54,138,54,138,54,137,55]],X:[{d:[1.541,0.608],n:78},{d:[1.644,0.558],n:275},{d:[1.801,0.687],n:508},{d:[1.886,0.859],n:513},{d:[2.065,0.748],n:515},{d:[2.232,0.789],n:350},{d:[2.245,0.808],n:311},{d:[2.272,0.848],n:474},{d:[2.502,0.935],n:274},{d:[2.617,1.006],n:106},{d:[2.708,1.303],n:138}],n:3599},M:{B:[[0,49.5,156,49.04,47.6,49.49],[49.5,50.0,233,49.78,49.5,49.99],[50.0,50.5,297,50.26,50.0,50.49],[50.5,51.0,337,50.74,50.5,50.99],[51.0,51.5,341,51.23,51.0,51.49],[51.5,52.0,319,51.74,51.5,51.99],[52.0,53.0,485,52.44,52.0,52.99],[53.0,54.0,311,53.48,53.0,53.99],[54.0,55.0,290,54.49,54.0,54.99],[55.0,56.5,302,55.64,55.0,56.49],[56.5,58.5,84,57.2,56.5,58.48],[58.5,0,97,61.5,58.52,65.89]],F:[[1352,2467,3604,4796,6020,7281,8595],[1337,2441,3575,4759,5981,7252,8577],[1335,2438,3579,4760,5986,7256,8577],[1332,2432,3569,4751,5974,7242,8567],[1327,2432,3562,4744,5971,7242,8564],[1318,2415,3542,4733,5943,7232,8550],[1315,2410,3546,4723,5947,7222,8548],[1302,2397,3529,4708,5934,7215,8558],[1294,2406,3538,4731,5959,7249,8571],[1289,2398,3535,4733,5962,7253,8578],[1270,2355,3496,4683,5928,7209,8543],[1213,2337,3404,4648,5870,7192,8494]],S:[[29,52,63,74,68,67,42],[22,41,56,70,69,62,42],[31,43,68,71,67,68,50],[25,43,57,71,69,74,42],[24,50,55,78,69,67,51],[39,52,65,80,84,76,56],[34,49,62,86,76,86,54],[28,54,64,90,84,94,58],[25,63,74,100,95,91,65],[32,59,80,97,97,86,57],[41,66,102,124,126,121,95],[47,86,130,154,145,194,122]],N:[[58,128,61,153,61,144,61],[94,199,98,224,100,220,101],[116,253,119,292,121,285,134],[119,286,127,329,132,325,147],[112,288,129,325,131,317,145],[115,280,129,311,134,303,150],[192,416,207,472,215,465,251],[175,294,190,308,191,307,213],[181,278,185,288,187,285,206],[192,297,196,299,196,297,202],[37,83,38,83,38,84,38],[20,96,20,97,20,95,20]],X:[{d:[2.005,0.726],n:153},{d:[2.4,0.703],n:224},{d:[2.408,0.714],n:292},{d:[2.526,0.721],n:329},{d:[2.619,0.796],n:325},{d:[2.758,0.824],n:311},{d:[2.909,0.899],n:472},{d:[3.127,0.963],n:308},{d:[2.926,1.09],n:288},{d:[2.972,1.08],n:299},{d:[3.627,1.431],n:83},{d:[4.341,1.936],n:97}],n:3252}},"400 m vallas":{P:[45,80,115,150,185,220,255,290,325,360],H:{B:[[0,47.5,144,47.07,45.94,47.49],[47.5,48.0,152,47.76,47.5,47.99],[48.0,48.5,332,48.27,48.0,48.49],[48.5,49.0,423,48.75,48.5,48.99],[49.0,49.5,491,49.24,49.0,49.49],[49.5,50.0,420,49.74,49.5,49.99],[50.0,50.5,276,50.24,50.0,50.49],[50.5,51.0,201,50.72,50.5,50.99],[51.0,52.0,247,51.47,51.0,51.99],[52.0,53.0,153,52.47,52.0,52.99],[53.0,55.0,116,53.75,53.01,54.92],[55.0,0,83,57.14,55.04,61.63]],F:[[1222,1989,2771,3567,4386,5231,6102,6999,7930,8890],[1221,1985,2765,3557,4373,5216,6089,6988,7923,8884],[1218,1986,2766,3560,4377,5220,6093,6997,7932,8892],[1210,1974,2752,3545,4361,5206,6082,6989,7926,8887],[1207,1971,2751,3546,4365,5212,6092,7000,7935,8890],[1204,1966,2747,3543,4362,5209,6085,6995,7931,8890],[1197,1959,2740,3536,4354,5203,6078,6988,7922,8880],[1197,1962,2744,3541,4362,5212,6088,6999,7930,8884],[1191,1956,2741,3541,4362,5211,6086,6992,7926,8886],[1188,1956,2743,3548,4379,5230,6109,7015,7949,8906],[1171,1932,2717,3515,4339,5189,6067,6971,7910,8877],[1162,1929,2710,3509,4334,5197,6090,7018,7966,8934]],S:[[25,33,39,48,56,60,61,59,50,35],[27,37,47,57,63,67,67,65,59,43],[28,38,47,59,68,72,73,69,59,45],[29,39,48,57,64,70,71,67,58,43],[27,38,48,58,68,74,75,72,60,44],[28,40,54,67,76,83,82,78,65,49],[29,42,56,71,84,92,94,91,76,58],[29,43,58,72,85,90,90,88,71,51],[32,47,66,85,103,118,121,114,94,69],[31,48,66,84,100,112,116,111,97,75],[39,56,76,97,117,134,139,140,131,110],[38,63,82,109,124,144,162,144,124,80]],N:[[144,143,143,144,144,143,144,144,143,144],[152,150,149,149,151,149,151,151,152,152],[332,327,323,323,330,322,327,329,329,332],[421,416,404,409,421,408,412,416,418,423],[486,478,473,478,485,476,474,477,485,491],[419,418,403,407,415,405,403,415,418,420],[271,270,267,270,275,270,267,272,273,276],[200,199,195,197,200,197,197,195,199,201],[246,246,243,247,245,246,241,245,247,247],[153,153,152,153,149,153,152,152,153,153],[114,115,115,116,115,115,115,116,115,116],[83,83,83,83,83,83,83,83,82,83]],X:[{d:[2.678,0.541],ne:143,pa:[20.213,0.512],pi:[13.0,12.9,12.8,12.8,12.9,13.1,13.2,13.4,13.9],p12:[[13,99],[15,1]],np:127,ri:[5.226,0.161]},{d:[2.849,0.616],ne:148,pa:[20.402,0.709],pi:[13.0,13.0,12.9,12.9,13.1,13.3,13.6,14.0,14.2],p12:[[13,94],[14,3],[12,2]],np:107,ri:[5.331,0.206]},{d:[2.84,0.667],ne:320,pa:[20.68,0.745],pi:[13.1,13.1,13.1,13.1,13.2,13.6,13.9,14.2,14.4],p12:[[13,86],[14,12],[15,1]],np:225,ri:[5.349,0.216]},{d:[3.011,0.647],ne:406,pa:[20.833,0.725],pi:[13.2,13.2,13.2,13.2,13.5,13.8,14.2,14.5,14.6],p12:[[13,79],[14,19],[15,2]],np:264,ri:[5.424,0.21]},{d:[3.003,0.687],ne:470,pa:[20.891,0.735],pi:[13.3,13.3,13.3,13.3,13.6,14.0,14.3,14.7,14.7],p12:[[13,75],[14,21],[15,4]],np:275,ri:[5.465,0.22]},{d:[3.069,0.783],ne:402,pa:[21.035,0.712],pi:[13.5,13.5,13.5,13.5,13.9,14.2,14.5,14.8,15.0],p12:[[13,60],[14,33],[15,7]],np:199,ri:[5.52,0.244]},{d:[3.155,0.869],ne:269,pa:[21.078,0.725],pi:[13.6,13.6,13.6,13.7,14.0,14.3,14.7,14.9,15.1],p12:[[13,53],[14,33],[15,14]],np:141,ri:[5.627,0.294]},{d:[3.096,0.872],ne:196,pa:[21.41,0.775],pi:[13.9,13.9,13.9,14.0,14.4,14.6,14.9,15.1,15.2],p12:[[14,54],[13,29],[15,16]],np:117,ri:[5.659,0.256]},{d:[3.155,1.116],ne:244,pa:[21.548,0.803],pi:[14.2,14.2,14.2,14.2,14.6,14.7,15.0,15.3,15.5],p12:[[14,42],[15,36],[13,21]],np:126,ri:[5.736,0.357]},{d:[3.023,1.091],ne:149,pa:[21.596,0.719],pi:[14.4,14.4,14.4,14.4,14.7,14.9,15.1,15.3,15.5],p12:[[15,45],[14,40],[13,13]],np:94,ri:[5.741,0.39]},{d:[3.544,1.331],ne:114,pa:[21.517,0.771],pi:[14.5,14.4,14.5,14.5,14.7,15.0,15.2,15.5,15.8],p12:[[15,50],[14,31],[13,12]],np:58,ri:[6.035,0.598]},{d:[3.761,1.511],ne:83,pa:[22.569,0.859],pi:[15.2,15.2,15.2,15.4,15.8,16.4,16.6,17.0,17.2],p12:[[15,75],[17,9],[16,8]],np:65,ri:[6.087,0.473]}],n:3038},M:{B:[[0,53.0,120,52.47,50.65,52.98],[53.0,53.5,112,53.24,53.0,53.49],[53.5,54.0,186,53.78,53.5,53.99],[54.0,54.5,262,54.25,54.0,54.49],[54.5,55.0,342,54.74,54.5,54.99],[55.0,55.5,299,55.24,55.0,55.49],[55.5,56.0,256,55.72,55.5,55.99],[56.0,57.0,318,56.47,56.0,56.99],[57.0,58.0,218,57.49,57.0,57.99],[58.0,59.5,302,58.72,58.0,59.49],[59.5,61.5,285,60.43,59.5,61.47],[61.5,64.0,105,62.4,61.51,63.98],[64.0,0,77,68.04,64.09,75.92]],F:[[1191,1957,2740,3543,4370,5221,6102,7005,7939,8894],[1183,1946,2725,3523,4345,5192,6068,6972,7907,8874],[1175,1937,2717,3518,4340,5187,6063,6968,7906,8869],[1177,1939,2720,3518,4341,5189,6067,6973,7910,8877],[1171,1931,2712,3509,4332,5182,6065,6975,7916,8882],[1162,1922,2701,3494,4316,5165,6047,6959,7903,8877],[1161,1918,2697,3495,4316,5168,6049,6963,7906,8876],[1154,1908,2682,3476,4296,5147,6027,6944,7888,8865],[1151,1906,2684,3483,4307,5162,6043,6958,7900,8873],[1148,1907,2688,3490,4317,5175,6060,6970,7912,8883],[1143,1902,2684,3486,4314,5171,6057,6972,7922,8897],[1124,1876,2651,3445,4266,5121,6009,6930,7885,8878],[1097,1854,2635,3439,4281,5152,6051,6982,7949,8918]],S:[[22,32,38,44,51,56,59,59,56,41],[26,37,47,58,64,65,67,61,56,43],[27,37,48,56,63,66,66,61,53,41],[30,42,52,60,67,72,73,71,63,46],[27,39,50,60,67,72,74,68,60,44],[24,37,49,58,67,73,76,72,65,47],[25,39,51,60,71,80,81,77,68,50],[29,43,56,69,81,86,91,85,80,53],[31,46,61,74,84,91,92,86,77,57],[29,47,65,80,93,101,102,97,84,58],[28,43,55,68,80,90,92,89,76,54],[32,55,78,100,121,137,148,149,143,82],[35,58,86,114,118,128,131,128,96,72]],N:[[120,118,118,118,118,118,120,120,120,120],[112,112,111,111,111,110,112,111,111,112],[186,186,179,183,185,182,184,182,186,186],[261,257,253,249,261,245,256,253,257,262],[341,336,325,330,341,329,323,334,338,342],[297,294,283,282,297,283,287,287,295,299],[252,251,249,247,251,239,252,248,255,256],[313,306,309,308,315,309,309,308,317,318],[217,216,215,216,217,215,217,214,217,218],[302,301,301,302,301,300,301,302,300,302],[284,285,285,285,284,285,285,285,284,285],[103,104,104,103,103,102,105,105,105,105],[77,77,77,77,77,77,77,77,76,77]],X:[{d:[3.096,0.554],ne:116,pa:[22.274,0.57],pi:[14.4,14.4,14.5,14.5,14.6,14.8,15.2,15.5,15.6],p12:[[14,51],[15,42],[13,6]],np:95,ri:[5.805,0.233]},{d:[3.425,0.682],ne:109,pa:[22.355,0.771],pi:[14.6,14.6,14.6,14.6,15.0,15.1,15.5,15.8,16.1],p12:[[15,59],[14,32],[13,6]],np:93,ri:[5.996,0.232]},{d:[3.506,0.688],ne:181,pa:[22.567,0.677],pi:[14.8,14.8,14.8,14.9,15.1,15.3,15.7,16.1,16.3],p12:[[15,74],[14,18],[16,6]],np:141,ri:[6.083,0.223]},{d:[3.532,0.747],ne:245,pa:[22.54,0.755],pi:[14.8,14.8,14.9,14.9,15.2,15.4,15.8,16.1,16.4],p12:[[15,75],[14,18],[16,5]],np:174,ri:[6.094,0.25]},{d:[3.648,0.753],ne:329,pa:[22.689,0.738],pi:[15.0,15.0,15.0,15.1,15.4,15.7,16.1,16.4,16.6],p12:[[15,77],[14,12],[16,10]],np:206,ri:[6.119,0.24]},{d:[3.864,0.761],ne:281,pa:[22.678,0.802],pi:[15.1,15.1,15.1,15.2,15.6,15.9,16.2,16.6,16.9],p12:[[15,73],[16,15],[14,11]],np:146,ri:[6.205,0.259]},{d:[3.878,0.837],ne:235,pa:[22.776,0.974],pi:[15.1,15.2,15.2,15.3,15.6,15.9,16.3,16.7,16.9],p12:[[15,68],[16,22],[14,9]],np:129,ri:[6.265,0.28]},{d:[4.157,0.93],ne:306,pa:[22.907,0.884],pi:[15.3,15.3,15.3,15.5,16.0,16.3,16.6,17.0,17.2],p12:[[15,57],[16,33],[14,8]],np:129,ri:[6.408,0.299]},{d:[4.089,0.986],ne:214,pa:[23.277,0.785],pi:[15.5,15.6,15.6,15.8,16.3,16.5,16.9,17.3,17.4],p12:[[15,49],[16,43],[17,7]],np:101,ri:[6.477,0.327]},{d:[4.046,1.13],ne:300,pa:[23.432,0.694],pi:[15.9,16.0,16.1,16.2,16.6,16.9,17.1,17.5,17.7],p12:[[16,56],[15,24],[17,19]],np:169,ri:[6.557,0.342]},{d:[4.204,1.023],ne:284,pa:[23.69,0.703],pi:[16.3,16.3,16.4,16.5,17.0,17.3,17.6,18.1,18.4],p12:[[16,57],[17,35],[15,8]],np:171,ri:[6.667,0.341]},{d:[4.954,1.598],ne:102,pa:[23.868,0.838],pi:[16.6,16.7,16.7,16.9,17.4,17.7,18.1,18.6,19.0],p12:[[17,49],[16,43],[18,4]],np:68,ri:[7.003,0.523]},{d:[5.091,1.617],ne:77,pa:[25.06,1.326],pi:[17.7,17.9,18.2,18.4,19.0,19.3,19.8,20.3,20.4],p12:[[17,43],[19,27],[18,13]],np:67,ri:[7.355,0.506]}],n:2882}},"110 m vallas":{P:[13.72,22.86,32,41.14,50.28,59.42,68.56,77.7,86.84,95.98],H:{B:[[0,13.1,257,13.02,12.75,13.09],[13.1,13.2,273,13.15,13.1,13.19],[13.2,13.3,390,13.25,13.2,13.29],[13.3,13.4,422,13.34,13.3,13.39],[13.4,13.5,389,13.44,13.4,13.49],[13.5,13.6,341,13.54,13.5,13.59],[13.6,13.8,523,13.68,13.6,13.79],[13.8,14.0,355,13.9,13.8,13.99],[14.0,14.3,329,14.13,14.0,14.29],[14.3,14.7,221,14.47,14.3,14.69],[14.7,0,238,15.28,14.71,17.74]],F:[[1898,2687,3458,4219,4981,5748,6518,7298,8086,8890],[1888,2680,3451,4212,4974,5740,6511,7290,8078,8881],[1892,2682,3453,4216,4977,5743,6514,7293,8081,8883],[1891,2680,3451,4214,4977,5743,6517,7296,8086,8889],[1881,2669,3439,4201,4964,5729,6503,7283,8075,8880],[1896,2680,3449,4212,4975,5744,6518,7300,8094,8900],[1886,2670,3440,4205,4969,5739,6515,7300,8094,8901],[1878,2663,3433,4198,4965,5736,6514,7302,8097,8907],[1884,2666,3437,4205,4975,5747,6527,7315,8111,8920],[1866,2647,3420,4188,4958,5732,6515,7305,8103,8917],[1823,2600,3373,4148,4925,5708,6500,7298,8105,8922]],S:[[63,65,69,72,73,74,73,72,66,63],[65,65,67,68,69,70,68,66,63,62],[67,65,66,68,69,69,71,68,67,64],[61,57,59,61,62,63,64,63,60,58],[62,61,63,64,66,67,67,67,65,63],[59,60,61,64,65,67,66,66,63,60],[57,58,59,63,66,67,68,67,65,62],[60,55,58,62,65,69,70,70,78,65],[51,53,55,59,64,63,62,61,58,54],[52,53,56,60,63,66,65,66,62,59],[56,59,61,62,62,64,61,59,55,52]],N:[[257,256,257,256,257,256,257,256,256,257],[270,272,272,273,273,273,273,273,273,273],[390,390,390,390,390,390,390,390,390,390],[420,421,422,421,421,420,422,421,421,422],[389,387,389,387,389,387,389,387,387,389],[341,340,340,340,340,341,341,341,341,341],[522,523,522,522,523,523,523,523,523,523],[354,354,355,355,355,355,355,355,355,355],[329,329,329,329,329,329,329,329,329,329],[221,221,221,221,221,221,221,221,221,221],[238,238,237,237,236,237,237,238,238,238]],X:[{ri:[1.445,0.083],h1:[2.47,0.08]},{ri:[1.472,0.081],h1:[2.482,0.086]},{ri:[1.48,0.085],h1:[2.506,0.089]},{ri:[1.483,0.077],h1:[2.524,0.082]},{ri:[1.506,0.085],h1:[2.528,0.084]},{ri:[1.49,0.081],h1:[2.568,0.081]},{ri:[1.504,0.085],h1:[2.581,0.079]},{ri:[1.518,0.09],h1:[2.61,0.084]},{ri:[1.526,0.077],h1:[2.663,0.072]},{ri:[1.567,0.086],h1:[2.7,0.074]},{ri:[1.645,0.089],h1:[2.783,0.096]}],n:3738}},"100 m vallas":{P:[13,21.5,30,38.5,47,55.5,64,72.5,81,89.5],M:{B:[[0,12.5,325,12.39,12.12,12.49],[12.5,12.6,284,12.55,12.5,12.59],[12.6,12.7,295,12.65,12.6,12.69],[12.7,12.8,281,12.75,12.7,12.79],[12.8,12.9,293,12.84,12.8,12.89],[12.9,13.0,283,12.94,12.9,12.99],[13.0,13.2,428,13.09,13.0,13.19],[13.2,13.4,341,13.29,13.2,13.39],[13.4,13.7,473,13.55,13.4,13.69],[13.7,14.0,314,13.82,13.7,13.99],[14.0,14.5,206,14.22,14.0,14.49],[14.5,0,164,15.37,14.5,17.89]],F:[[2003,2820,3609,4382,5150,5918,6691,7471,8262,9068],[1992,2803,3588,4361,5130,5900,6674,7458,8252,9062],[1981,2791,3575,4348,5117,5887,6663,7448,8245,9056],[1983,2789,3573,4347,5116,5888,6666,7451,8247,9059],[1981,2785,3570,4343,5113,5886,6664,7450,8246,9058],[1977,2783,3569,4342,5113,5887,6665,7453,8250,9064],[1973,2777,3561,4335,5106,5879,6660,7449,8249,9065],[1971,2770,3557,4333,5106,5882,6664,7454,8258,9073],[1968,2767,3552,4328,5104,5882,6667,7462,8267,9083],[1957,2753,3535,4314,5089,5870,6658,7456,8262,9083],[1929,2722,3509,4287,5064,5848,6640,7442,8254,9081],[1867,2646,3427,4207,4991,5780,6581,7398,8226,9076]],S:[[57,54,55,56,57,58,57,55,52,52],[56,54,57,58,58,59,58,58,55,53],[58,56,56,56,57,58,57,56,54,53],[56,55,56,59,58,59,58,57,55,54],[55,55,56,57,60,60,61,61,60,59],[55,54,57,58,60,61,61,59,57,56],[58,55,57,59,61,63,64,62,59,57],[59,70,58,60,61,63,64,65,60,57],[54,53,56,57,60,61,60,59,65,53],[55,57,64,61,68,65,65,64,63,59],[53,50,68,73,78,65,69,71,57,49],[66,77,84,87,89,89,86,80,69,44]],N:[[293,322,324,324,325,323,325,324,324,325],[276,281,284,284,284,284,284,284,284,284],[292,293,295,295,295,295,295,295,295,295],[280,281,281,281,281,281,281,281,281,281],[290,292,293,293,293,293,293,293,293,293],[283,283,283,283,283,283,283,283,283,283],[426,427,428,427,426,427,428,427,427,428],[336,337,339,340,340,340,341,340,340,341],[472,471,471,473,471,471,473,471,470,473],[313,311,312,314,313,313,314,313,313,314],[206,205,205,205,205,205,206,205,205,206],[163,163,162,162,163,163,161,162,163,164]],X:[{ri:[1.155,0.066],h1:[2.483,0.072]},{ri:[1.177,0.067],h1:[2.499,0.07]},{ri:[1.194,0.067],h1:[2.506,0.073]},{ri:[1.199,0.069],h1:[2.527,0.072]},{ri:[1.21,0.076],h1:[2.544,0.071]},{ri:[1.212,0.072],h1:[2.559,0.072]},{ri:[1.223,0.075],h1:[2.582,0.075]},{ri:[1.232,0.076],h1:[2.62,0.079]},{ri:[1.242,0.071],h1:[2.667,0.074]},{ri:[1.267,0.082],h1:[2.706,0.076]},{ri:[1.307,0.071],h1:[2.743,0.075]},{ri:[1.419,0.101],h1:[2.866,0.091]}],n:3687}}};
// las mismas carreras, por nivel. BDN['100 m|H']: c, la marca más lenta de cada nivel (1200, 1150 y 1050 puntos de World Athletics) y n, de élite,
// internacional y nacional: [marcas, atletas, marca media, fracción de la marca en cada punto ×10⁴ (0 = menos de 10 marcas)]. Entrenador le suma las suyas.
const BDN = {"60 m|H":{c:[6.51,6.6,6.78],n:[[3,3,6.48,[0,0,0,0,0]],[15,10,6.56,[2882,4474,5907,7290,8640]],[121,76,6.69,[2894,4460,5909,7284,8634]]]},"60 m|M":{c:[7.05,7.2,7.5],n:[[4,2,7.03,[0,0,0,0,0]],[27,22,7.12,[2850,4418,5881,7248,8624]],[57,42,7.38,[2828,4390,5834,7222,8600]]]},"100 m|H":{c:[10.01,10.16,10.47],n:[[322,88,9.92,[1902,2947,3880,4773,5640,6504,7361,8229,9100]],[445,180,10.1,[1885,2932,3857,4754,5615,6485,7339,8218,9091]],[1063,508,10.31,[1868,2899,3827,4715,5582,6453,7315,8197,9084]]]},"100 m|M":{c:[11,11.23,11.71],n:[[260,77,10.88,[1837,2868,3793,4690,5557,6433,7301,8189,9078]],[442,172,11.12,[1826,2841,3765,4653,5528,6403,7278,8168,9070]],[841,451,11.46,[1801,2807,3726,4614,5487,6368,7248,8149,9057]]]},"200 m|H":{c:[20.13,20.45,21.12],n:[[413,100,19.92,[2916,5189,7519]],[517,210,20.3,[2893,5162,7500]],[1055,524,20.75,[2861,5127,7474]]]},"200 m|M":{c:[22.36,22.85,23.85],n:[[387,109,22.11,[2828,5098,7459]],[609,226,22.62,[2800,5070,7433]],[883,453,23.29,[2774,5045,7414]]]},"400 m|H":{c:[44.71,45.43,46.93],n:[[571,134,44.33,[1380,2496,3625,4814,6020,7285,8588]],[780,306,45.07,[1371,2486,3606,4792,5996,7270,8577]],[1225,542,46.09,[1357,2466,3588,4767,5978,7253,8569]]]},"400 m|M":{c:[50.14,51.4,54.01],n:[[466,120,49.58,[1341,2449,3584,4772,5994,7262,8583]],[854,262,50.79,[1331,2433,3569,4751,5976,7246,8569]],[1167,533,52.5,[1311,2409,3540,4722,5943,7223,8552]]]},"400 m vallas|H":{c:[48.61,49.6,51.64],n:[[723,134,47.96,[1219,1985,2766,3560,4377,5220,6094,6995,7929,8890]],[913,266,49.12,[1208,1971,2751,3545,4363,5209,6087,6995,7931,8889]],[969,451,50.37,[1198,1961,2743,3540,4360,5209,6085,6994,7928,8886]]]},"400 m vallas|M":{c:[54.14,55.74,59.04],n:[[489,90,53.38,[1181,1944,2725,3525,4348,5196,6074,6978,7914,8876]],[981,218,54.94,[1169,1928,2707,3505,4327,5177,6058,6969,7911,8880]],[869,364,57.19,[1153,1909,2686,3484,4307,5161,6044,6958,7899,8873]]]},"110 m vallas|H":{c:[13.28,13.54,14.09],n:[[879,124,13.15,[1892,2682,3453,4216,4978,5743,6514,7293,8081,8884]],[1029,258,13.41,[1888,2676,3447,4209,4971,5738,6511,7292,8083,8888]],[1171,408,13.77,[1885,2670,3439,4204,4970,5739,6517,7302,8096,8904]]]},"100 m vallas|M":{c:[12.63,13,13.75],n:[[710,97,12.48,[1996,2810,3596,4369,5138,5907,6681,7463,8256,9064]],[1074,260,12.81,[1980,2786,3571,4344,5114,5887,6664,7450,8247,9059]],[1303,496,13.35,[1970,2770,3555,4331,5104,5881,6663,7455,8258,9075]]]}};
const BD_NIV = [['e', 'Élite'], ['i', 'Internacional'], ['n', 'Nacional']];
const AF_SX = { H: 'hombres', M: 'mujeres' };
const AF_OBJ = { '60 m': '7,20', '100 m': '11,40', '200 m': '23,20', '400 m': '52,00', '400 m vallas': '54,50', '110 m vallas': '14,20', '100 m vallas': '13,40' };
const afT = v => fT(v) + (v < 60 ? ' s' : '');
const afSxDe = (pr, d, items) => pr === '110 m vallas' ? 'H' : pr === '100 m vallas' ? 'M' : d && (d.ref === 'H' || d.ref === 'M') ? d.ref : refSx(items);
function afBanda(pr, sx, t) {   // la franja de esa marca (−1 si no hay datos)
  const E = AF[pr] && AF[pr][sx]; if (!E || !(t > 0)) return -1;
  const i = E.B.findIndex(b => b[1] && t < b[1] - 1e-9); return i >= 0 ? i : E.B.length - 1;
}
const afFranja = b => !b[0] ? 'menos de ' + afT(b[1]) : !b[1] ? afT(b[0]) + ' o más' : fT(b[0]) + '–' + afT(Math.round((b[1] - 0.01) * 100) / 100);
function afFr(pr, sx, i, m) {   // fracción media de la marca hasta los m metros en la franja i: 0 en la salida, 1 en la meta, null sin dato
  const A = AF[pr], f = A[sx].F[i];
  if (m === 0) return 0;
  if (Math.abs(m - distDe(pr)) < 1e-6) return 1;
  const j = A.P.indexOf(m); return j >= 0 && f[j] ? f[j] / 1e4 : null;
}
const afTramo = pr => esVallas(pr) ? 0 : AF[pr].P[0];
function afRefs(pr, sx, t) {   // tu franja y las de al lado como carreras de referencia (no se cambian ni se borran)
  const A = AF[pr], L = []; if (!A || !(t > 0)) return L;
  (sx ? [sx] : ['H', 'M']).forEach(s => {
    const E = A[s]; if (!E) return;
    const b = afBanda(pr, s, t);
    [b - 1, b, b + 1].filter(i => i >= 0 && i < E.B.length).forEach(i => {
      const B = E.B[i];
      L.push({ id: 'af-' + s + '-' + i, af: s, n: (i === b ? 'Tu franja · ' : 'Franja ') + afFranja(B) + ' · ' + AF_SX[s], prueba: pr, tramo: afTramo(pr), marca: B[3].toFixed(2), t: A.P.map((m, j) => E.F[i][j] ? (E.F[i][j] / 1e4 * B[3]).toFixed(2) : ''), src: 'Base de datos · media de ' + B[2] + ' carreras' });
    });
  });
  return L;
}
function afEquiv(pr, sx, de, a, t) {   // a qué marca corresponde correr ese tramo en t s: el mismo tramo en las medias de cada franja, interpolando
  const E = AF[pr][sx], L = E.B.map((b, i) => { const f0 = afFr(pr, sx, i, de), f1 = afFr(pr, sx, i, a); return f0 != null && f1 != null && f1 > f0 ? [(f1 - f0) * b[3], b[3]] : null; }).filter(Boolean).sort((x, y) => x[0] - y[0]);
  if (L.length < 2 || !(t > 0)) return null;
  const k = L.findIndex(x => t <= x[0]);
  if (k === 0) return { m: L[0][1], f: -1 };
  if (k < 0) return { m: L[L.length - 1][1], f: 1 };
  const [s0, m0] = L[k - 1], [s1, m1] = L[k];
  return { m: m0 + (m1 - m0) * (t - s0) / ((s1 - s0) || 1), f: 0 };
}
const afEqT = q => !q ? '—' : (q.f < 0 ? 'menos de ' : q.f > 0 ? 'más de ' : '') + fT(q.m);
// semáforo frente a la media de tu franja (± 1 desviación): mas = cuanto más, mejor
const afZ = (V, mas, L) => { const m = V[0], s = Math.max(V[1], 1e-3); L = L || (mas ? ['Por debajo de tu franja', 'Como tu franja', 'Por encima de tu franja'] : ['Mejor que tu franja', 'Como tu franja', 'Peor que tu franja']); return [[m - s, L[0], mas ? CV.na : CV.az], [m + s, L[1], CV.ve], [Infinity, L[2], mas ? CV.az : CV.na]]; };
const afRg = (V, fmt, mn) => ({ lo: mn != null ? Math.max(mn, V[0] - 3 * V[1]) : V[0] - 3 * V[1], hi: V[0] + 3 * V[1], fmt });
function afInforme(it, R, items, corto, sx) {   // la carrera frente a las medias de su franja de marca
  const d = it.d || {}, pr = d.prueba, A = AF[pr]; if (!A) return '';
  sx = sx || afSxDe(pr, d, items); if (!sx) return ''; const F = R.final, vallas = esVallas(pr), v400 = pr === '400 m vallas';
  const nomS = s => vallas ? hNom(s.de) + '–' + hNom(s.a) : s.de + '–' + s.a + ' m';
  let o = corto ? '<p class="ts-st">Frente a la base de datos</p>' : '';
  if (!F) return o + nota('Hace falta la marca final para buscar tu franja.');
  const E = A[sx], b = afBanda(pr, sx, F), B = E.B[b], X = E.X[b] || {}, sxT = AF_SX[sx];
  const fuera = F > E.B[E.B.length - 1][5] ? 1 : F < E.B[0][4] ? -1 : 0;
  const c = curva(d), T = tramosDe(c.P, c.acu).map(s => { const f0 = afFr(pr, sx, b, s.de), f1 = afFr(pr, sx, b, s.a); s.mo = f0 != null && f1 != null && f1 > f0 ? (f1 - f0) * F : null; s.eq = afEquiv(pr, sx, s.de, s.a, s.t); return s; });
  const eqs = T.length >= 2 ? T.filter(s => s.eq) : [], mj = eqs.length >= 2 ? eqs.reduce((a, s) => s.eq.m < a.eq.m ? s : a) : null, pe = eqs.length >= 2 ? eqs.reduce((a, s) => s.eq.m > a.eq.m ? s : a) : null;
  o += kpi([['Tu franja', esc(afFranja(B)), B[2] + ' carreras · ' + sxT], mj && mj !== pe ? ['Tu mejor tramo', esc(nomS(mj)), 'como para ' + afEqT(mj.eq)] : null, mj && mj !== pe ? ['El que más te frena', esc(nomS(pe)), 'como para ' + afEqT(pe.eq)] : null]);
  if (corto) return o;
  o += que('La base de datos junta los tiempos de paso de miles de carreras' + (vallas ? ' (en vallas, el apoyo tras cada valla)' : '') + '. Aquí se agrupan por franjas de marca: tu franja son las carreras con una marca como la tuya. Su reparto medio, llevado a tu marca, es el <b>modelo</b>; y comparando cada tramo tuyo con el mismo tramo de todas las franjas sale <b>a qué marca equivale</b>: si un tramo lo corres como quien hace 10,40 y otro como quien hace 10,90, ya sabes dónde está tu margen. Los parciales cuentan desde el disparo, con la reacción. Hay solo carreras con viento legal en 60, 100, 200 y vallas cortas, y sin pista cubierta en 200 y 400.');
  if (fuera) o += nota(fuera > 0 ? 'Tu marca es más lenta que todas las de ' + sxT + ' en la base (la más lenta, ' + afT(E.B[E.B.length - 1][5]) + '): tu franja es la más lenta que hay. Fíjate sobre todo en el reparto y en qué tramo pierdes más.' : 'Tu marca es más rápida que todas las de ' + sxT + ' en la base (la más rápida, ' + afT(E.B[0][4]) + ').');
  const vto = num(d.viento);
  if (vto > 2 && !v400 && pr !== '400 m') o += nota('Con viento a favor de más de 2 m/s: la base solo tiene carreras con viento legal, así que tus tramos lanzados pueden salir mejor de lo que serían sin viento.');
  if (T.length < 2) o += nota('Con los tiempos de paso sale tu reparto frente al de tu franja y a qué marca equivale cada tramo.');
  else {
    const M = T.filter(s => s.mo != null);
    if (M.length >= 2) {
      o += '<p class="ts-st">Tu marca con el reparto de tu franja</p><div class="ts-tab ts-t4"><div><span>Tramo</span><b>Tú</b><b>Modelo</b><b>Dif.</b></div>' + M.map(s => '<div><span>' + esc(nomS(s)) + '</span><b>' + n(s.t, 2) + '</b><b>' + n(s.mo, 2) + '</b><b style="color:' + colDif(s.t - s.mo) + '">' + sg(s.t - s.mo, 2) + '</b></div>').join('') + '</div>';
      o += nota('Modelo: el reparto medio de las ' + n(B[2]) + ' carreras de tu franja (' + esc(afFranja(B)) + ', media ' + afT(B[3]) + ') llevado a tu marca. En verde, los tramos que corres más rápido que el modelo; en rojo, los más lentos.');
    }
    if (mj && pe && mj !== pe) {
      o += '<p class="ts-st">A qué marca equivale cada tramo</p><div class="ts-tab ts-t3"><div><span>Tramo</span><b>Tú (s)</b><b>Como para</b></div>' + eqs.map(s => '<div><span>' + esc(nomS(s)) + '</span><b>' + n(s.t, 2) + '</b><b' + (s === mj ? ' style="color:#16a34a"' : s === pe ? ' style="color:#dc2626"' : '') + '>' + esc(afEqT(s.eq)) + '</b></div>').join('') + '</div>';
      const gana = pe.mo != null && pe.t - pe.mo > 0.005 ? ' Corriéndolo como el modelo de tu franja, ganarías <b>' + n(pe.t - pe.mo, 2) + ' s</b> ahí.' : '';
      o += nota('Cada tramo, frente al mismo tramo de las medias de todas las franjas de ' + sxT + '. Tu mejor tramo es <b>' + esc(nomS(mj)) + '</b> (como para ' + esc(afEqT(mj.eq)) + ') y el que más te frena, <b>' + esc(nomS(pe)) + '</b> (como para ' + esc(afEqT(pe.eq)) + ').' + gana + (eqs.some(s => s.t < 1.5) ? ' En tramos cortos, de un segundo o así, una centésima mueve la equivalencia más de una décima: fíjate en la tendencia más que en un tramo suelto.' : ''));
    }
  }
  if ((pr === '60 m' || pr === '100 m') && X.v) {
    const seg = tramosDe(c.P, c.acu);
    if (seg.length === distDe(pr) / 10 && seg.every(s => Math.abs(s.a - s.de - 10) < 1e-9)) {
      const vm = Math.max(...seg.map(s => s.v)), sm = seg.find(s => s.v === vm), dv = (vm - seg[seg.length - 1].v) / vm * 100;
      o += semBloque('Velocidad máxima', vm, afZ(X.v, true), Object.assign(afRg(X.v, x => n(x, 2) + ' m/s'), { ref: 'Tu mejor 10 m, a los ' + n(sm.a) + ' m. Media de tu franja: ' + n(X.v[0], 2) + ' ± ' + n(X.v[1], 2) + ' m/s, a los ' + n(X.xv[0]) + ' m de media (' + n(X.n) + ' carreras con todos los parciales de 10 m).' }));
      o += semBloque('Lo que pierdes al final', dv, afZ(X.dv, false), Object.assign(afRg(X.dv, x => n(x, 1) + ' %', 0), { ref: 'De tu velocidad máxima a la del último 10 m. Media de tu franja: ' + n(X.dv[0], 1) + ' ± ' + n(X.dv[1], 1) + ' %.' }));
    } else o += nota('Con los parciales cada 10 m sale también tu velocidad máxima y lo que pierdes al final, frente a tu franja.');
  }
  if ((pr === '200 m' || pr === '400 m' || v400) && X.d) {
    let t2 = null;
    if (v400) { const h5 = c.acu[4], h6 = c.acu[5]; if (h5 && h6 && h6 > h5) t2 = h5 + ncK(sx) * (h6 - h5); }
    else { const i = c.P.indexOf(distDe(pr) / 2); t2 = i >= 0 ? c.acu[i] : null; }
    if (t2 && F > t2) o += semBloque('La 2.ª mitad menos la 1.ª', F - 2 * t2, afZ(X.d, false, ['Cierras mejor que tu franja', 'Como tu franja', 'Cierras peor que tu franja']), Object.assign(afRg(X.d, x => sg(x, 2) + ' s'), { ref: (v400 ? 'El 2.º 200 menos el 1.º, con el paso por el 200 calculado igual en tu carrera y en las de la base. ' : pr === '200 m' ? 'El 2.º 100 menos el 1.º (el 2.º sale lanzado, por eso suele ser más rápido). ' : 'El 2.º 200 menos el 1.º. ') + 'Media de tu franja: ' + sg(X.d[0], 2) + ' ± ' + n(X.d[1], 2) + ' s (' + n(X.ne || X.n) + ' carreras).' }));
  }
  if (v400 && X.pa) {
    const pM = VALLA_M.slice(0, 10).map(m => { const x = R.T.find(t => t.a === m); return x && x.pasos ? x.pasos : null; });
    if (pM.some(Boolean)) {
      o += '<p class="ts-st">Pasos frente a tu franja</p><div class="ts-tab ts-t3"><div><span>Tramo</span><b>Tú</b><b>Tu franja</b></div>' + pM.map((p, i) => '<div><span>' + (i ? 'H' + i + '–H' + (i + 1) : 'Salida–H1') + '</span><b>' + (p ? n(p) : '—') + '</b><b>' + n(i ? X.pi[i - 1] : X.pa[0], 1) + '</b></div>').join('') + '</div>';
      o += nota('Pasos medios de las ' + n(X.np) + ' carreras de tu franja que los tienen. En el 1.er intervalo (H1–H2): ' + X.p12.map(([p, q]) => q + ' % con ' + p + ' pasos').join(', ') + '.');
    }
  }
  if (X.h1 && c.acu[0]) o += semBloque('De la salida a la H1', c.acu[0], afZ(X.h1, false), Object.assign(afRg(X.h1, x => n(x, 2) + ' s'), { ref: 'Con la reacción. Media de tu franja: ' + n(X.h1[0], 2) + ' ± ' + n(X.h1[1], 2) + ' s.' }));
  if (vallas && X.ri && c.acu[9] && F > c.acu[9]) o += semBloque('De la H10 a la meta', F - c.acu[9], afZ(X.ri, false), Object.assign(afRg(X.ri, x => n(x, 2) + ' s'), { ref: 'Media de tu franja: ' + n(X.ri[0], 2) + ' ± ' + n(X.ri[1], 2) + ' s.' }));
  const meta = tiempo(d.mobj);
  if (meta) {
    const bm = afBanda(pr, sx, meta), Bm = E.B[bm], pts = A.P.map((m, j) => E.F[bm][j] ? '<b>' + esc(vallas ? hNom(m) : m + ' m') + '</b> ' + esc(fT(E.F[bm][j] / 1e4 * meta)) : '').filter(Boolean);
    if (pts.length) o += nota('<b>Para tu objetivo (' + esc(fT(meta)) + ')</b>, con el reparto de su franja (' + esc(afFranja(Bm)) + ') pasarías: ' + pts.join(' · ') + '.');
  }
  return o + '<p class="ts-fuente">Base de datos: ' + n(E.n) + ' carreras de ' + sxT + ' en ' + esc(pr) + ' con parciales que cuadran con la marca. Solo medias, sin nombres.</p>';
}

// ---------- comparar con otra carrera (paso P) ----------
// Con otra competición suya o con una carrera de referencia {id, aid, n, prueba, tramo, marca, t: [acumulados], dia, src, pn}
// (una final, un rival…). Se compara en los metros que tienen las dos: tiempo, % del tiempo total y velocidad de cada tramo.
function curva(d) {   // acumulados; la marca manda en la meta
  const P = puntos(d), acu = P.map((_, i) => tiempo((d.t || [])[i])), fin = tiempo(d.marca) || acu[acu.length - 1] || null;
  if (fin) acu[acu.length - 1] = fin;
  return { P, acu, fin };
}
function compara(da, db) {
  const A = curva(da || {}), B = curva(db || {});
  if (!A.fin || !B.fin) return { A, B, T: [], mal: 'marca' };
  const T = []; let pd = 0, ta0 = 0, tb0 = 0;
  A.P.forEach((x, i) => {
    const j = B.P.indexOf(x), ta = A.acu[i], tb = j >= 0 ? B.acu[j] : null;
    if (ta == null || tb == null || !(ta > ta0) || !(tb > tb0)) return;
    const s = { de: pd, a: x, ta: ta - ta0, tb: tb - tb0, ca: ta, cb: tb };
    s.pa = s.ta / A.fin * 100; s.pb = s.tb / B.fin * 100; s.dp = s.pa - s.pb; s.dt = s.ta - s.tb;
    s.va = (x - pd) / s.ta; s.vb = (x - pd) / s.tb; s.dv = (s.va / s.vb - 1) * 100;
    T.push(s); pd = x; ta0 = ta; tb0 = tb;
  });
  return { A, B, T };
}
const hNom = x => { if (x === 0) return 'Salida'; for (const L of Object.values(VALLAS_P)) { const i = L.indexOf(x); if (i >= 0) return etV(L, i); } return x + ' m'; };
const tramoNom = (s, vallas) => vallas ? hNom(s.de) + '–' + hNom(s.a) : s.de + '–' + s.a;
const colDif = x => Math.abs(x) < 0.005 ? 'inherit' : x < 0 ? '#16a34a' : '#dc2626';
function pares(F, o) {   // barras por parejas, en horizontal: azul esta carrera y naranja la otra, con los números y la escala ajustada
  o = o || {};
  const vs = []; F.forEach(f => [f.a, f.b].forEach(v => { if (v != null && isFinite(v)) vs.push(v); }));
  if (!vs.length) return '';
  const fmt = o.fmt || (v => n(v, 1)), W = 340, fh = 32, pt = 4, pl = 70, pr = 46, H = pt + F.length * fh + 16;
  const [lo, hi] = escala(vs, { suelo: 0 }), x = v => pl + (W - pl - pr) * (v - lo) / (hi - lo);
  let s = '<svg class="ts-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.titulo || 'Comparación') + '">';
  s += '<line x1="' + pl + '" x2="' + pl + '" y1="' + pt + '" y2="' + (H - 14) + '" stroke="#9aa1ae"/>';
  F.forEach((f, i) => {
    const y0 = pt + i * fh;
    s += '<text x="' + (pl - 6) + '" y="' + (y0 + fh / 2 + 3) + '" font-size="10.5" text-anchor="end" fill="currentColor"' + (f.dest ? ' font-weight="800"' : ' opacity=".8"') + '>' + esc(f.l) + '</text>';
    [[f.a, AZ], [f.b, NA]].forEach(([v, c], j) => {
      if (v == null || !isFinite(v)) return;
      const yy = y0 + 4 + j * 12, w = Math.max(3, x(v) - pl);
      s += '<rect x="' + pl + '" y="' + yy + '" width="' + w.toFixed(1) + '" height="10" rx="3" fill="' + c + '"/>';
      s += '<text x="' + (pl + w + 4).toFixed(1) + '" y="' + (yy + 9) + '" font-size="10.5" font-weight="800" fill="currentColor">' + esc(fmt(v)) + '</text>';
    });
  });
  s += '<text x="' + pl + '" y="' + (H - 3) + '" font-size="10" text-anchor="middle" fill="currentColor" opacity=".7">' + esc(fmt(lo)) + '</text>';
  return s + '</svg>';
}
const refSub = (r, at, opts) => r.nc || r.af || r.bd ? r.src : [r.aid ? (at ? 'Tuya' : opts && opts.nomAt ? 'De ' + opts.nomAt : 'Para una sola persona') : 'Del grupo', r.src, r.dia ? fDia(r.dia) : ''].filter(Boolean).join(' · ');
function cmpCard(it, items, opts, V) {
  const d = it.d || {}, pr = d.prueba || '', vallas = esVallas(pr), at = opts.quien === 'at';
  const otras = ordena(items.filter(x => x.tipo === 'compe' && x.id !== it.id && x.est !== 'rech' && (x.d || {}).prueba === pr && curva(x.d || {}).fin)).reverse().slice(0, 12);
  const refsU = (opts.refs || []).filter(r => r && r.prueba === pr).sort((a, b) => (a.aid ? 1 : 0) - (b.aid ? 1 : 0) || String(a.n || '').localeCompare(String(b.n || ''), 'es'));
  const refs = refsU;
  const refBtn = r => '<button class="ts-fila" data-act="tsv" data-arg="cmp:r:' + esc(r.id) + '"><span class="ts-fi"><b>' + esc(r.n) + '</b><small>' + esc(refSub(r, at, opts)) + '</small></span><span class="ts-fd"><b>' + esc(fT(curva(r).fin)) + '</b></span></button>';
  const sel = String((V && V.cmp) || ''), k = sel.slice(0, 2), id = sel.slice(2);
  const otro = k === 'c:' ? items.find(x => x.id === id && x.id !== it.id && x.tipo === 'compe' && (x.d || {}).prueba === pr) : k === 'r:' ? refs.find(r => r.id === id) : null;
  let o = '<div class="ts-card ts-cmp" id="tsCmp"><div class="ts-ch"><h3>Comparar con otra carrera</h3>' + (otro ? '<button class="ts-lnk" data-act="tsv" data-arg="cmp:">Cambiar</button>' : '') + '</div>';
  if (!otro) {
    o += '<p class="ts-sub">' + (at ? 'En qué tramo gastas más parte de tu tiempo que en otra carrera: otra tuya, una final, un rival…' : 'En qué tramo gasta más parte de su tiempo que en otra carrera: otra suya, una final, un rival…') + '</p>';
    if (otras.length) o += '<p class="ts-st">' + (at ? 'Tus' : 'Sus') + ' otras competiciones de ' + esc(pr) + '</p>' + otras.map(x => { const dd = x.d || {}; return '<button class="ts-fila" data-act="tsv" data-arg="cmp:c:' + esc(x.id) + '"><span class="ts-fi"><b>' + esc(fDiaL(x.dia)) + '</b><small>' + esc([dd.compe, dd.ronda].filter(Boolean).join(' · ') || pr) + '</small></span><span class="ts-fd"><b>' + esc(C(x).marca) + '</b></span></button>'; }).join('');
    if (refsU.length) o += '<p class="ts-st">Carreras de referencia de ' + esc(pr) + '</p>' + refsU.map(refBtn).join('');
    if (!otras.length && !refs.length) o += '<p class="ts-vacio">Aún no hay otra carrera de ' + esc(pr) + ' para comparar.</p>';
    if (opts.refPuede && PRUEBAS_REF.indexOf(pr) >= 0) o += '<button class="ts-add" data-act="tsRefNueva" data-arg="' + esc(pr + '|' + (d.tramo || '')) + '">+ Añadir una carrera de referencia</button>';
    else if (opts.refAviso) o += '<p class="ts-ayuda">' + esc(opts.refAviso) + '</p>';
    return o + '</div>';
  }
  const esRef = k === 'r:';
  o += cmpCuerpo(d, esRef ? otro : otro.d || {}, esRef ? otro.n : (at ? 'Tu ' : 'Su ') + pr + ' del ' + fDiaL(otro.dia), esRef ? refSub(otro, at, opts) + (otro.pn ? ' · la metió ' + otro.pn : '') : '', at);
  if (esRef && opts.refEdita && opts.refEdita(otro)) o += '<div class="ts-dos"><button class="ts-btn ts-sec" data-act="tsRefBorrar" data-arg="' + esc(otro.id) + '">Borrar la referencia</button><button class="ts-btn" data-act="tsRefEditar" data-arg="' + esc(otro.id) + '">Cambiar</button></div>';
  return o + '</div>';
}
function cmpCuerpo(d, otra, nomB, sub, at) {   // d frente a otra carrera (o a una media): qué parte de su tiempo gasta cada una en cada tramo
  const vallas = esVallas(d.prueba), X = compara(d, otra);
  let o = '<div class="ts-cmpq"><span><i style="background:' + AZ + '"></i><span>Esta carrera · <b>' + esc(fT(X.A.fin)) + '</b></span></span><span><i style="background:' + NA + '"></i><span>' + esc(nomB) + ' · <b>' + esc(fT(X.B.fin)) + '</b></span></span></div>';
  if (sub) o += '<p class="ts-sub">' + esc(sub) + '</p>';
  if (X.mal) o += nota('Para comparar hace falta la marca (o el tiempo en meta) de las dos.');
  else if (X.T.length < 2) o += nota('No tienen parciales en los mismos metros. Pon los de las dos en los mismos puntos (por ejemplo, cada 100 m) y sale la comparación tramo a tramo.');
  else {
    const T = X.T, dt = X.A.fin - X.B.fin, peor = T.reduce((a, b) => b.dp > a.dp ? b : a), mejor = T.reduce((a, b) => b.dp < a.dp ? b : a);
    o += kpi([['Diferencia', '<span style="color:' + colDif(dt) + '">' + (Math.abs(dt) < 0.005 ? 'igual' : sg(dt, 2) + ' s') + '</span>', dt < -0.004 ? 'esta, más rápida' : dt > 0.004 ? 'esta, más lenta' : ''], ['Tramos', String(T.length), vallas ? 'de valla a valla' : 'cada ' + (T.every(s => s.a - s.de === T[0].a - T[0].de) ? (T[0].a - T[0].de) + ' m' : 'tramo')]]);
    if (T.length < puntos(d).length) o += '<p class="ts-ayuda">Comparadas en los metros que tienen las dos: ' + T.map(s => vallas ? hNom(s.a) : s.a + ' m').join(', ') + '.</p>';
    o += '<p class="ts-st">% del tiempo total en cada tramo</p>' + pares(T.map(s => ({ l: tramoNom(s, vallas), a: s.pa, b: s.pb, dest: s === peor && peor.dp > 0.05 })), { fmt: v => n(v, 1) + ' %', titulo: '% del tiempo total en cada tramo' });
    o += '<p class="ts-ley">Azul: esta carrera. Naranja: ' + esc(nomB) + '. La escala no empieza en 0.</p>';
    if (peor.dp - mejor.dp < 0.3) o += nota('El reparto es casi igual: en ningún tramo se separan más de 0,3 puntos.');
    else {
      if (peor.dp > 0.05) o += nota((at ? 'Donde más te alejas: <b>' : 'Donde más se aleja: <b>') + esc(tramoNom(peor, vallas)) + '</b>. ' + (at ? 'Ahí gastas' : 'Ahí gasta') + ' el <b>' + n(peor.pa, 1) + '\u00a0%</b> ' + (at ? 'de tu tiempo' : 'de su tiempo') + ' y la otra, el <b>' + n(peor.pb, 1) + '\u00a0%</b> (' + sg(peor.dp, 1) + ' puntos).');
      if (mejor.dp < -0.05) o += nota((at ? 'Donde mejor repartes: <b>' : 'Donde mejor reparte: <b>') + esc(tramoNom(mejor, vallas)) + '</b> (' + n(mejor.pa, 1) + '\u00a0% frente a ' + n(mejor.pb, 1) + '\u00a0%).');
    }
    o += '<div class="ts-tab ts-t6 ts-t6c"><div><span>Tramo</span><b class="ts-ca">Esta s</b><b class="ts-ca">%</b><b class="ts-cb">Otra s</b><b class="ts-cb">%</b><b>Dif. s</b></div>' + T.map(s => '<div><span>' + esc(tramoNom(s, vallas)) + '</span><b>' + n(s.ta, 2) + '</b><b>' + n(s.pa, 1) + '</b><b>' + n(s.tb, 2) + '</b><b>' + n(s.pb, 1) + '</b><b style="color:' + colDif(s.dt) + '">' + sg(s.dt, 2) + '</b></div>').join('') + '</div>';
    o += '<p class="ts-st">Velocidad en cada tramo (m/s)</p><div class="ts-tab ts-t4 ts-t6c"><div><span>Tramo</span><b class="ts-ca">Esta</b><b class="ts-cb">Otra</b><b>Dif.</b></div>' + T.map(s => '<div><span>' + esc(tramoNom(s, vallas)) + '</span><b>' + n(s.va, 2) + '</b><b>' + n(s.vb, 2) + '</b><b style="color:' + colDif(-s.dv) + '">' + sg(s.dv, 1) + ' %</b></div>').join('') + '</div>';
    const obj = T.slice(0, -1).map(s => [s.a, X.A.fin * s.cb / X.B.fin]);
    if (obj.length) o += nota((at ? 'Con tu marca (' : 'Con esta marca (') + esc(fT(X.A.fin)) + ') y el reparto de la otra, los pasos serían: ' + obj.map(([m, t]) => '<b>' + esc(vallas ? hNom(m) : m + ' m') + '</b> ' + esc(fT(t))).join(' · ') + '.');
  }
  return o;
}
// ---------- comparar con la base de datos: hombres o mujeres, y de qué nivel ----------
// Lo que hay de cada nivel: {k, nom, c: su marca más lenta, n: marcas, na: atletas, marca, t: [acumulados en los puntos de d]}. Entrenador pone el suyo (opts.bd),
// con las carreras que tiene guardadas; sin él, las de fábrica
function bdNiveles(pr, sx, d) {
  const B = BDN[pr + '|' + sx], P = puntos(d), AP = AF[pr].P; if (!B) return [];
  return BD_NIV.map(([k, nom], i) => { const q = B.n[i]; return { k, nom, c: B.c[i], n: q[0], na: q[1], marca: q[2], t: P.map((m, j) => j === P.length - 1 ? q[2] : AP.indexOf(m) >= 0 && q[3][AP.indexOf(m)] ? q[3][AP.indexOf(m)] / 1e4 * q[2] : null) }; });
}
const bdMil = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function bdCard(it, items, opts, V) {
  const d = it.d || {}, pr = d.prueba || '', A = AF[pr]; if (!A) return '';
  const at = opts.quien === 'at', R = C(it), F = R.final, dos = !!(A.H && A.M), v400 = pr === '400 m vallas', vallas = esVallas(pr);
  const sx = !dos ? (A.H ? 'H' : 'M') : V.bsx || (d.ref === 'H' || d.ref === 'M' ? d.ref : null) || refSx(items) || (opts.sx === 'H' || opts.sx === 'M' ? opts.sx : null), sxT = AF_SX[sx];
  const op = (act, arg, on, tx, sm) => '<button class="ts-op" data-act="' + act + '" data-arg="' + esc(arg) + '" aria-pressed="' + !!on + '">' + esc(tx) + (sm ? '<small>' + esc(sm) + '</small>' : '') + '</button>';
  let o = '<div class="ts-card ts-cmp" id="tsBd"><h3>Comparar con la base de datos</h3>';
  if (dos) o += '<div class="ts-ops ts-ops2" role="group" aria-label="Hombres o mujeres">' + [['H', 'Hombres'], ['M', 'Mujeres']].map(([k, t]) => op(opts.bdSx ? 'tsBdSx' : 'tsv', opts.bdSx ? it.id + '|' + k : 'bsx:' + k, sx === k, t)).join('') + '</div>';
  if (!sx) return o + '<p class="ts-ayuda">Toca hombres o mujeres y sale ' + (at ? 'tu' : 'su') + ' carrera frente a los atletas de cada nivel.</p></div>';
  if (!F) return o + nota('Hace falta la marca final para compararla.') + '</div>';
  const C3 = (opts.bd && opts.bd(pr, sx, d, it)) || bdNiveles(pr, sx, d), N = C3.filter(q => q.n >= 10), gr = v400 ? ['fin', 'semi', 'elim', 'vel', 'tec', 'res'] : [], ve = V.bd || 't', v = ve === 'f' || N.some(q => q.k === ve) || (v400 && ve === 'r') || (ve[0] === 'g' && gr.includes(ve.slice(1))) ? ve : 't';
  o += '<div class="ts-ops ts-ops2" role="group" aria-label="Con quién">' + op('tsv', 'bd:t', v === 't', 'Todos los niveles') + op('tsv', 'bd:f', v === 'f', at ? 'Tu franja de marca' : 'Su franja de marca', afFranja(A[sx].B[afBanda(pr, sx, F)])) + N.map(q => op('tsv', 'bd:' + q.k, v === q.k, q.nom, C3.indexOf(q) ? 'de ' + fT(C3[C3.indexOf(q) - 1].c + 0.01) + ' a ' + fT(q.c) : 'hasta ' + fT(q.c))).join('') + (v400 ? op('tsv', 'bd:r', v === 'r', 'Ritmo y pasos', 'tipo de atleta') : '') + '</div>';
  if (v400) o += '<details class="ts-det"' + (v[0] === 'g' ? ' open' : '') + '><summary>Más grupos de Mundiales, Juegos y Europeo</summary><div class="ts-ops ts-ops2">' + gr.map(k => op('tsv', 'bd:g' + k, v === 'g' + k, NC_NOM[k])).join('') + '</div></details>';
  const q = N.find(z => z.k === v), cuantas = z => bdMil(z.n) + (z.n === 1 ? ' marca' : ' marcas') + (z.na ? ' de ' + bdMil(z.na) + (z.na === 1 ? ' atleta' : ' atletas') : '') + (z.una ? ', cada atleta una vez' : '');
  if (v === 'f') return o + afInforme(it, R, items, false, sx) + '</div>';
  if (v === 'r') return o + ncInforme(it, R, m => { if (m === 400) return F; const i = R.P.indexOf(m); return i >= 0 ? tiempo((d.t || [])[i]) : null; }, sx, false) + '</div>';
  if (v[0] === 'g') { const g = ncRefs(sx).find(z => z.id === 'nc-' + sx + '-' + v.slice(1)); return o + cmpCuerpo(d, g, g.n, g.src, at) + '</div>'; }
  if (q) return o + cmpCuerpo(d, { prueba: pr, tramo: d.tramo, marca: q.marca.toFixed(2), t: q.t.map(x => x == null ? '' : x.toFixed(2)) }, q.nom + ' · ' + sxT, 'Media de ' + cuantas(q) + ' · hasta ' + fT(q.c), at) + '</div>';
  // todos los niveles a la vez
  const mi = C3.findIndex(z => F <= z.c + 1e-6), sig = mi < 0 ? C3[C3.length - 1] : C3[mi - 1], c = curva(d), T = tramosDe(c.P, c.acu), en = (z, m) => m === 0 ? 0 : z.t[c.P.indexOf(m)], par = (z, s) => { const a = en(z, s.de), b = en(z, s.a); return a != null && b != null && b > a ? b - a : null; }, pt = opts.bdPt && opts.bdPt(pr, sx, F), az = ' style="color:var(--pri)"';
  o += kpi([[at ? 'Tu nivel' : 'Su nivel', mi < 0 ? 'Aún no' : esc(C3[mi].nom), pt ? pt + ' puntos' : fT(F)], sig ? ['Para ' + sig.nom.toLowerCase(), '−' + n(Math.max(0.01, Math.round((F - sig.c) * 100) / 100), 2) + ' s', 'hasta ' + fT(sig.c)] : null]);
  const cls = 'ts-tab ' + ['', 'ts-t3', 'ts-t4', 'ts-t5'][N.length], fila = (l, yo, g, dest) => '<div><span>' + esc(l) + '</span><b>' + yo + '</b>' + N.map((z, i) => '<b' + (dest === i ? az : '') + '>' + g(z) + '</b>').join('') + '</div>';
  o += '<div class="' + cls + '"><div><span>Tramo (s)</span><b>' + (at ? 'Tú' : 'Esta') + '</b>' + N.map(z => '<b>' + (z.k === 'i' ? 'Internac.' : esc(z.nom)) + '</b>').join('') + '</div>';
  if (T.length > 1) o += T.map(s => { const L = N.map(z => par(z, s)); return fila(tramoNom(s, vallas), n(s.t, 2), z => { const x = par(z, s); return x == null ? '—' : n(x, 2); }, L.findIndex(x => x != null && s.t <= x + 0.005)); }).join('');
  o += fila('Marca', fT(F), z => fT(z.marca), N.findIndex(z => F <= z.marca + 0.005)) + '</div>';
  o += nota((T.length > 1 ? 'Cada columna es la media de ese nivel. En azul, el primer nivel al que ' + (at ? 'llegas' : 'llega') + ' en cada tramo. Toca un nivel para verlo tramo a tramo.' : 'Con los tiempos de paso sale también tramo a tramo.'));
  return o + '<p class="ts-fuente">Base de datos, ' + sxT + ': ' + N.map(z => z.nom.toLowerCase() + ', ' + cuantas(z)).join('; ') + '. El nivel lo da la marca de cada atleta' + (opts.bdQue ? ' (' + esc(opts.bdQue(pr)) + ')' : ' (1200, 1150 y 1050 puntos de World Athletics)') + '.</p></div>';
}
// formulario de una carrera de referencia: F = {tipo: 'ref', id?, dia, d: {n, prueba, tramo, marca, t, src, aid}}
function formRef(F, opts) {
  const d = F.d || (F.d = {}), vallas = esVallas(d.prueba), P = puntos(d);
  let o = '';
  if (opts.para && opts.para.length > 1) o += grupo('¿Para quién?', ops('aid', opts.para, d.aid || '', 'ts-ops2'));
  o += '<label class="ts-campo">Nombre<input data-tk="n" inputmode="text" maxlength="80" value="' + esc(d.n || '') + '" placeholder="Final del Mundial · 1.º"></label>';
  o += grupo('Prueba', ops('prueba', PRUEBAS_REF, d.prueba, 'ts-ops3'));
  o += grupo('La carrera', campo(F, 'marca', 'Marca', vallas ? AF_OBJ[d.prueba] : '44,20', 'text') + '<label class="ts-campo">Fecha · opcional<input type="date" data-tf="dia" value="' + esc(F.dia || '') + '" max="' + esc(opts.hoy || '') + '"></label>', 'ts-dos');
  if (!vallas) o += grupo('Parciales cada', ops('tramo', (TRAMOS[d.prueba] || []).map(x => [x, x + ' m']), d.tramo, 'ts-ops3'));
  o += grupo(vallas ? 'Tiempo acumulado en cada valla (s)' : 'Tiempo acumulado (s)', P.map((x, i) => campo(F, 't.' + i, vallas ? etV(P, i) : x + ' m', '', 'text')).join(''), 'ts-tres');
  o += '<p class="ts-ayuda">Los tiempos de paso desde la salida. Si el análisis da el tiempo de cada tramo, súmalos. No hace falta rellenarlos todos: se compara en los metros que tengan las dos carreras. Más de un minuto: 1:45,20.</p>';
  o += campo(F, 'src', 'De dónde sale · opcional', 'Análisis del Mundial', 'text');
  return o;
}
function validaRef(F) {
  const d = F.d || {};
  if (!String(d.n || '').trim()) return 'Ponle un nombre: por ejemplo, «Final del Mundial · 1.º».';
  if (F.dia && !/^\d{4}-\d{2}-\d{2}$/.test(F.dia)) return 'La fecha no es válida.';
  const raw = puntos(d).map((_, i) => tiempo((d.t || [])[i])), c = curva(d);
  if (!c.fin) return 'Pon la marca (o el tiempo en meta).';
  const v = c.acu.filter(x => x != null);
  if (v.length < 2) return 'Pon al menos un tiempo de paso: sin parciales no hay nada que comparar.';
  for (let i = 1; i < v.length; i++) if (!(v[i] > v[i - 1])) return 'Los tiempos van de menos a más: son acumulados desde la salida.';
  const tm = tiempo(d.marca), ul = raw[raw.length - 1];
  if (tm && ul && Math.abs(tm - ul) > 0.5) return 'La marca y el tiempo en meta no cuadran.';
  return null;
}
function limpiaRef(F) {
  const d = F.d || {}, t = puntos(d).map((_, i) => String((d.t || [])[i] == null ? '' : d.t[i]).trim().slice(0, 12));
  while (t.length && !t[t.length - 1]) t.pop();
  return { id: F.id || ('r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)), aid: d.aid || '', n: String(d.n || '').trim().slice(0, 80), prueba: d.prueba,
    tramo: esVallas(d.prueba) ? 0 : +d.tramo || (TRAMOS[d.prueba] || [0])[0], marca: String(d.marca || '').trim().slice(0, 12), t, dia: /^\d{4}-\d{2}-\d{2}$/.test(F.dia || '') ? F.dia : '', src: String(d.src || '').trim().slice(0, 120) };
}
function nuevaRef(prueba, tramo, aid) {
  const pr = PRUEBAS_REF.indexOf(prueba) >= 0 ? prueba : '400 m', L = TRAMOS[pr] || [0], tr = L.indexOf(+tramo) >= 0 ? +tramo : L[0];
  return { tipo: 'ref', dia: '', d: { n: '', prueba: pr, tramo: esVallas(pr) ? 0 : tr, marca: '', t: [], src: '', aid: aid || '' } };
}
const refDesde = r => ({ tipo: 'ref', id: r.id, dia: r.dia || '', d: { n: r.n || '', prueba: r.prueba, tramo: r.tramo, marca: r.marca || '', t: (r.t || []).slice(), src: r.src || '', aid: r.aid || '' } });

// ---------- vistas ----------
// V = {sec, sub, det, evo, hist, filtro}; opts = {quien: 'at'|'ent', puede: true}
const SUBS = { carrera: [['resumen', 'Resumen'], ['vel', 'Velocidad'], ['series', '150 · 300 · 600'], ['vam', 'VAM'], ['fisio', 'Lactato y umbrales']], fuerza: [['resumen', 'Resumen'], ['saltos', 'Saltos'], ['iso', 'Isometría'], ['horiz', 'Horizontales'], ['pesas', 'Pesas']], compe: [] };
function cabSec(V, items) {
  const pend = items.filter(x => x.est === 'pend').length, rech = items.filter(x => x.est === 'rech').length;
  let o = '<div class="ts-seg" role="group" aria-label="Apartado">' + Object.keys(SEC).map(k => '<button data-act="tsv" data-arg="sec:' + k + '" aria-pressed="' + (V.sec === k && !V.hist) + '">' + SEC[k] + '</button>').join('') + '</div>';
  if (pend || rech) o += '<div class="ts-aviso">' + (pend ? '<b>' + pend + '</b> pendiente' + (pend === 1 ? '' : 's') + ' de validar' : '') + (pend && rech ? ' · ' : '') + (rech ? '<b>' + rech + '</b> rechazado' + (rech === 1 ? '' : 's') : '') + ' <button class="ts-lnk" data-act="tsv" data-arg="hist:pend">Ver</button></div>';
  return o;
}
function vista(items, V, opts) {
  opts = opts || {};
  items = items || [];
  if (V.det) { const it = items.find(x => x.id === V.det); if (it) return detalle(it, items, opts, V); V.det = null; }
  if (V.evo) return evolucion(items, V.evo, opts);
  if (V.hist) return historial(items, V, opts);
  const sec = V.sec || 'carrera', subs = SUBS[sec], sub = subs.length ? (subs.some(s => s[0] === V.sub) ? V.sub : 'resumen') : '';
  let o = cabSec(V, items);
  if (subs.length) o += '<div class="ts-pills">' + subs.map(([k, t]) => '<button data-act="tsv" data-arg="sub:' + k + '" aria-pressed="' + (sub === k) + '">' + t + '</button>').join('') + '</div>';
  const de = items.filter(x => TT[x.tipo] && TT[x.tipo].sec === sec && x.est !== 'rech');
  const ult = t => { const L = ordena(de.filter(x => x.tipo === t)); return L[L.length - 1] || null; };
  const card = (tit, it, add, key, extra) => '<div class="ts-card"><div class="ts-ch"><h3>' + esc(tit) + '</h3>' + (it ? '<span class="ts-fe">' + fDia(it.dia) + '</span>' + chipEst(it) : '') + '</div>' + queDe(add || (it && it.tipo))
    + (it ? '<button class="ts-abre" data-act="tsv" data-arg="det:' + esc(it.id) + '" aria-label="Abrir ' + esc(tit) + '">' + informe(it, items, true) + '</button>' : '<p class="ts-vacio">Aún no tienes registros.</p>') + (extra || '')
    + '<div class="ts-acc">' + (it && key ? verEvo(key, serie(items, key).length) : '') + (opts.puede !== false && add ? btnAdd(sec, add, 'Añadir') : '') + '</div></div>';
  if (sec === 'carrera') {
    if (sub === 'resumen') {
      const v = ult('vam'), Rv = v && C(v), Ms = mssDe(items);
      o += '<div class="ts-card"><h3>Tu perfil de velocidad</h3>' + kpi([['VAM', Rv && Rv.vam ? n(Rv.vam, 2) + ' m/s' : '—', Rv && Rv.kmh ? n(Rv.kmh, 1) + ' km/h' : ''], ['MSS', Ms ? (Ms.aprox ? '≈ ' : '') + n(Ms.v, 2) + ' m/s' : '—', Ms ? 'del ' + Ms.src : 'velocidad máx.'], ['Reserva', Rv && Rv.vam && Ms ? n(Ms.v - Rv.vam, 2) + ' m/s' : '—', 'MSS − VAM']]) + (Ms && Ms.todas.length > 1 ? nota(mssTxt(Ms)) : '') + '</div>';
      const L = ORDEN.carrera.map(ult).filter(Boolean);
      o += '<div class="ts-card"><h3>Tus últimas marcas</h3>' + (L.length ? L.map(it => fila(it)).join('') : '<p class="ts-vacio">Aún no tienes tests de carrera.</p>') + '</div>';
      if (opts.puede !== false) o += '<div class="ts-adds">' + btnAdd('carrera', 'l30', 'Añadir un test de velocidad') + btnAdd('carrera', 's300', 'Añadir un 150, 300, 350 o 600') + btnAdd('carrera', 'vam', 'Añadir un test de VAM') + '</div>';
    } else if (sub === 'vel') {
      const ux = ult('x1080');
      o += card('30 m lanzado', ult('l30'), 'l30', 'l30') + card('20 m lanzado', ult('l20'), 'l20', 'l20') + card('30 m parado · perfil fuerza–velocidad', ult('p30'), 'p30', 'p30') + card('30 m con carga', ult('c30'), 'c30', 'c30') + card('1080 Sprint', ux, 'x1080', ux && C(ux).ms[0] ? C(ux).ms[0].key : null);
    } else if (sub === 'series') {
      o += ['s150', 's300', 's350', 's600'].map(t => card(TT[t].n, ult(t), t, t)).join('');
    } else if (sub === 'fisio') {
      const ul = ult('lact'), us = ult('smo2');
      o += card('Umbrales y zonas', ult('umb'), 'umb', 'umb:vt2') + card('Lactato', ul, 'lact', ul && C(ul).ms[0] ? C(ul).ms[0].key : null) + card('SmO2 (Moxy)', us, 'smo2', us && C(us).ms[0] ? C(us).ms[0].key : null);
    } else o += card('VAM', ult('vam'), 'vam', 'vam');
  } else if (sec === 'fuerza') {
    const S = de.filter(x => x.tipo === 'salto');
    const ultK = (L, f) => { const M = {}; ordena(L).forEach(it => { M[f(it)] = it; }); return M; };
    if (sub === 'resumen') {
      const L = ordena(de);
      const sal = ultK(S.filter(x => (x.d || {}).mod === 'Bilateral' && ((x.d || {}).carga || '0') === '0'), x => x.d.s), isoU = ultK(de.filter(x => x.tipo === 'iso'), x => x.d.pr);
      if (sal.CMJ) { const k = C(sal.CMJ).ms[0].key, mj = mejorDe(serie(items, k)); o += '<div class="ts-card"><div class="ts-ch"><h3>Saltos verticales</h3><span class="ts-fe">' + fDia(sal.CMJ.dia) + '</span></div>' + kpi([['CMJ', n(C(sal.CMJ).h, 1) + ' cm', mj && mj.it !== sal.CMJ ? (sg((C(sal.CMJ).h / mj.m.m - 1) * 100) + ' % frente a tu mejor (' + n(mj.m.m, 1) + ')') : 'tu mejor marca'], sal.SJ ? ['SJ', n(C(sal.SJ).h, 1) + ' cm'] : null, sal.DJ ? ['DJ', n(C(sal.DJ).h, 1) + ' cm', C(sal.DJ).rsi ? 'RSI ' + n(C(sal.DJ).rsi, 2) : ''] : null]) + '<div class="ts-acc"><button class="ts-lnk" data-act="tsv" data-arg="sub:saltos">Ver saltos</button></div></div>'; }
      const isos = Object.values(isoU).map(C).filter(R => R.obj);
      if (isos.length) {
        const cnt = {}; isos.forEach(R => [R.izq, R.der].forEach(x => { if (x && x.sem) cnt[x.sem[1]] = (cnt[x.sem[1]] || 0) + 1; }));
        const mal = isos.flatMap(R => [['izq.', R.izq], ['der.', R.der]].filter(([, x]) => x && x.pct < 85).map(([l, x]) => R.nombre.split(' ·')[0].toLowerCase() + ' ' + l + ' (' + n(x.pct) + ' %)')).slice(0, 4);
        o += '<div class="ts-card"><h3>Isometría · ' + isos.length + (isos.length === 1 ? ' prueba' : ' pruebas') + '</h3><p class="ts-sem">' + SEM.map(([, t, c]) => cnt[t] ? '<span><i style="background:' + c + '"></i>' + t + ' ' + cnt[t] + '</span>' : '').join('') + '</p>' + (mal.length ? nota('<b>A mejorar:</b> ' + esc(mal.join(', ')) + '.') : '') + '<div class="ts-acc"><button class="ts-lnk" data-act="tsv" data-arg="sub:iso">Ver isometrías</button></div></div>';
      }
      const h = ult('horiz'), p = ult('pesas');
      if (h) o += '<div class="ts-card"><div class="ts-ch"><h3>Saltos horizontales</h3><span class="ts-fe">' + fDia(h.dia) + '</span></div>' + kpi(HORIZ.filter(([k]) => C(h).v[k]).slice(0, 3).map(([k, nm]) => [nm, n(C(h).v[k], 2) + ' m'])) + '</div>';
      if (p) o += '<div class="ts-card"><div class="ts-ch"><h3>Pesas</h3><span class="ts-fe">' + fDia(p.dia) + '</span></div>' + fila(p) + '</div>';
      if (!L.length) o += '<div class="ts-card"><p class="ts-vacio">Aún no tienes tests de fuerza.</p></div>';
      if (opts.puede !== false) o += '<div class="ts-adds">' + btnAdd('fuerza', 'salto', 'Añadir saltos verticales') + btnAdd('fuerza', 'iso', 'Añadir una isometría') + btnAdd('fuerza', 'horiz', 'Añadir saltos horizontales') + btnAdd('fuerza', 'pesas', 'Añadir pesas') + '</div>';
    } else if (sub === 'saltos') {
      const U = ultK(S, it => C(it).ms[0] ? C(it).ms[0].key : it.id), bil = ['SJ', 'CMJ', 'AK', 'DJ'].map(s => Object.values(U).find(it => it.d.s === s && it.d.mod === 'Bilateral' && (it.d.carga || '0') === '0')).filter(Boolean);
      if (bil.length) {
        o += '<div class="ts-card"><h3>Saltos verticales</h3>' + barras(bil.map(it => ({ l: it.d.s + (it.d.s === 'DJ' ? ' ' + (it.d.caida || 20) : ''), v: C(it).h })), { fmt: v => n(v, 1), titulo: 'Altura de tus últimos saltos', suelo: 0 }) + nota('Altura en cm de tu último salto de cada tipo.');
        const g = s => bil.find(it => it.d.s === s), sj = g('SJ'), cmj = g('CMJ'), ak = g('AK'), dj = g('DJ');
        o += kpi([sj && cmj ? ['Elasticidad', n((C(cmj).h - C(sj).h) / C(sj).h * 100, 1) + ' %', '(CMJ − SJ) / SJ'] : null, ak && cmj ? ['Uso de brazos', n((C(ak).h - C(cmj).h) / C(cmj).h * 100, 1) + ' %', '(AK − CMJ) / CMJ'] : null, dj && C(dj).rsi ? ['RSI drop jump', n(C(dj).rsi, 2), 'contacto ' + n(C(dj).tc) + ' ms'] : null]);
        if (cmj && !ak) o += nota('Uso de brazos: haz un Abalakov (AK) y lo calculamos.');
        if (sj && cmj) o += semBloque('Índice de elasticidad', (C(cmj).h - C(sj).h) / C(sj).h * 100, ZELAS, { lo: -10, hi: 35, fmt: x => n(x, 1) + ' %', ref: 'Referencia: el CMJ es 1,11 ± 0,13 veces el SJ en 209 hombres y 1,08 ± 0,11 en 104 mujeres (Kozinc y cols. 2024), un 8–11 % más de media. Un índice alto no siempre es bueno: puede ser que el SJ sea flojo (Kozinc y cols. 2021).' });
        o += que(['SJ', 'CMJ', 'AK', 'DJ'].map(k => EXPL[k]).join('<br>') + '<br><b>Índice de elasticidad</b> = (CMJ − SJ) ÷ SJ: cuánto más saltas gracias al contramovimiento.');
        o += '</div>';
      }
      const cc = ['0', '25', '50', '75', '100'].map(c => Object.values(U).find(it => it.d.s === 'CMJ' && it.d.mod === 'Bilateral' && (it.d.carga || '0') === c)).filter(Boolean);
      if (cc.length >= 2) o += '<div class="ts-card"><h3>CMJ con carga</h3>' + linea(cc.map(it => ({ l: (it.d.carga || '0') + ' %', v: C(it).h })), { fmt: v => n(v, 1), titulo: 'CMJ con carga', suelo: 0 }) + nota('Altura (cm) según la carga, en % de tu peso.') + '</div>';
      if (cc.length >= 2) {
        const ultN = k => { const L = ordena(S.filter(x => num((x.d || {})[k]) > 0)); return L.length ? num(L[L.length - 1].d[k]) : null; }, pesoU = ultN('peso'), hpoU = ultN('hpo');
        const pf = pesoU && hpoU ? perfilSalto(cc.map(it => { const m = num(it.d.peso) || pesoU; return { h: C(it).h, m, c: m * (+(it.d.carga || 0)) / 100 }; }), hpoU / 100) : null;
        o += '<div class="ts-card"><h3>Perfil fuerza–velocidad del salto</h3>' + que(EXPL.fvs);
        if (pf) o += fvSaltoSvg(pf) + kpi([['F0', n(pf.F0, 1), 'N/kg'], ['V0', n(pf.V0, 2), 'm/s'], ['Pmax', n(pf.Pmax, 1), 'W/kg'], ['Tu perfil', n(pf.ratio) + ' %', 'del óptimo']]) + semBloque('Tu perfil frente al óptimo', pf.ratio, ZFV, { lo: 30, hi: 170, fmt: x => n(x) + ' %', ref: REF_FV }) + nota('Desequilibrio (FVimb) <b>' + n(pf.imb) + ' %</b>' + (pf.imb <= 10 ? ', dentro del ±10 % que se toma como óptimo' : '') + '. Con el perfil óptimo y tu misma potencia saltarías ≈ ' + n(pf.hOpt, 1) + ' cm (con el tuyo, el modelo da ' + n(pf.hAct, 1) + ' cm). Con tu peso (' + n(pesoU, 1) + ' kg) y tu distancia de empuje (' + n(hpoU, 1) + ' cm); método simple de Samozino.');
        else o += nota(!pesoU ? 'Pon tu peso en los saltos con carga y sale tu perfil.' : !hpoU ? 'Pon tu distancia de empuje en un CMJ o un SJ (se mide una vez) y sale tu perfil.' : 'Con estas cargas no sale una recta fuerza–velocidad: repite con 3 cargas o más.');
        o += '</div>';
      }
      const uni = ['CMJ', 'DJ', 'SJ'].map(s => ['Izquierda', 'Derecha'].map(m => Object.values(U).find(it => it.d.s === s && it.d.mod === m))).filter(p => p[0] && p[1]);
      uni.forEach(([a, b]) => { const ha = C(a).h, hb = C(b).h; o += '<div class="ts-card"><h3>' + esc(a.d.s) + ' a una pierna</h3>' + barras([{ l: 'Izquierda', v: ha }, { l: 'Derecha', v: hb }], { fmt: v => n(v, 1), suelo: 0 }) + nota('Asimetría <b>' + n(Math.abs(ha - hb) / Math.max(ha, hb) * 100, 1) + ' %</b>' + (Math.abs(ha - hb) / Math.max(ha, hb) * 100 > 15 ? ': por encima del 15 %, a revisar.' : '.')) + '</div>'; });
      o += '<div class="ts-card"><h3>Todos tus saltos</h3>' + (Object.keys(U).length ? Object.entries(U).map(([k, it]) => fila(it, '')).join('') : '<p class="ts-vacio">Aún no tienes saltos.</p>') + '<div class="ts-acc">' + (opts.puede !== false ? btnAdd('fuerza', 'salto', 'Añadir saltos verticales') : '') + '</div></div>';
    } else if (sub === 'iso') {
      const U = ultK(de.filter(x => x.tipo === 'iso'), x => x.d.pr), Ls = ISO.map(x => U[x[0]]).filter(Boolean);
      Ls.forEach(it => { const R = C(it); o += '<div class="ts-card"><div class="ts-ch"><h3>' + esc(R.nombre) + '</h3><span class="ts-fe">' + fDia(it.dia) + '</span>' + chipEst(it) + '</div><button class="ts-abre" data-act="tsv" data-arg="det:' + esc(it.id) + '">' + isoBloque(R) + '</button><div class="ts-acc">' + verEvo(R.ms[0] && R.ms[0].key, R.ms[0] ? serie(items, R.ms[0].key).length : 0) + '</div></div>'; });
      const r = (a, b, t) => { const A = U[a] && C(U[a]), B = U[b] && C(U[b]); if (!A || !B) return ''; const q = s => A[s] && B[s] && A[s].rel && B[s].rel ? n(A[s].rel / B[s].rel, 2) : '—'; return '<div><span>' + t + '</span><b>Izq ' + q('izq') + ' · Der ' + q('der') + '</b></div>'; };
      const eq = r('add', 'abd', 'Aductor / abductor') + r('ri', 're', 'Rot. interna / externa');
      if (eq) {
        o += '<div class="ts-card"><h3>Equilibrio de la cadera</h3><div class="ts-tab">' + eq + '</div>';
        const A = U.add && C(U.add), Bb = U.abd && C(U.abd);
        if (A && Bb) [['izq', 'izquierda'], ['der', 'derecha']].forEach(([k, t]) => { const a = A[k], b = Bb[k]; if (a && b) o += semBloque('Aductor / abductor · ' + t, a.rel && b.rel ? a.rel / b.rel : a.pico / b.pico, ZCAD, { lo: 0.6, hi: 1.2 }); });
        if (A && Bb) o += '<p class="ts-fuente">Tyler y cols. 2001 (jugadores profesionales de hockey hielo): con el aductor por debajo del 80 % del abductor, 17 veces más lesiones del aductor; para volver a competir, del 90 al 100 %.</p>';
        o += '</div>';
      }
      const rap = Ls.map(C).filter(R => (R.izq && R.izq.f100 != null) || (R.der && R.der.f100 != null));
      if (rap.length) {
        const pc2 = (a, b) => a > 0 && b > 0 ? n(a / (a + b) * 100) + ' · ' + n(b / (a + b) * 100) + ' %' : '—', chip = (a, b) => { if (!(a > 0 && b > 0)) return ''; const as = Math.abs(a - b) / Math.max(a, b) * 100, z = nivel(as, ZASIM); return ' <span class="ts-semc ts-semp" style="background:' + z[2] + ';color:' + (z[2] === CV.am ? '#422006' : '#fff') + '">' + n(as) + ' %</span>'; };
        o += '<div class="ts-card"><h3>Rapidez de la fuerza</h3>' + nota('Fuerza a los 100 ms (más es mejor) y tiempo hasta el 80 % de tu máximo (menos es mejor). Izquierda · derecha.') + '<div class="ts-tab ts-t3"><div><span></span><b>F 100 ms (N)</b><b>Al 80 % (ms)</b></div>' + rap.map(R => '<div><span>' + esc(R.nombre.split(' ·')[0]) + '</span><b>' + n(R.izq && R.izq.f100) + ' · ' + n(R.der && R.der.f100) + '</b><b>' + n(R.izq && R.izq.t80) + ' · ' + n(R.der && R.der.t80) + '</b></div>').join('') + '</div>';
        o += '<p class="ts-st">Izquierda frente a derecha</p><div class="ts-tab ts-t3"><div><span></span><b>F 100 ms · izq. · der.</b><b>Asimetría</b></div>' + rap.map(R => { const a = R.izq && R.izq.f100, b = R.der && R.der.f100; return '<div><span>' + esc(R.nombre.split(' ·')[0]) + '</span><b>' + pc2(a, b) + '</b><b>' + (a > 0 && b > 0 ? chip(a, b) : '—') + '</b></div>'; }).join('') + '</div>';
        o += '<p class="ts-fuente">Cuánta de la fuerza a los 100 ms pone cada pierna (50 · 50 % es simétrico). Asimetría: verde por debajo del 10 %, amarillo del 10 al 15 % y rojo desde el 15 % (el criterio práctico más usado).</p>';
        const peor = rap.map(R => ({ R, a: R.izq && R.izq.f100, b: R.der && R.der.f100 })).filter(x => x.a > 0 && x.b > 0).map(x => Object.assign(x, { as: Math.abs(x.a - x.b) / Math.max(x.a, x.b) * 100 })).sort((p, q) => q.as - p.as)[0];
        if (peor && peor.as >= 10) o += '<p class="ts-rec"><b>Qué hacer:</b> ' + esc(nivel(peor.as, ZASIM)[3]) + ' Sobre todo en ' + esc(peor.R.nombre.split(' ·')[0].toLowerCase()) + ' (la más floja, la ' + (peor.a < peor.b ? 'izquierda' : 'derecha') + ').</p>';
        o += '</div>';
      }
      if (!Ls.length) o += '<div class="ts-card"><p class="ts-vacio">Aún no tienes isometrías.</p></div>';
      if (opts.puede !== false) o += '<div class="ts-adds">' + btnAdd('fuerza', 'iso', 'Añadir una isometría') + '</div>';
    } else if (sub === 'horiz') o += card('Saltos horizontales', ult('horiz'), 'horiz', null, (() => { const h = ult('horiz'); return h ? '<div class="ts-acc">' + C(h).ms.map(m => { const k = serie(items, m.key).length; return k > 1 ? '<button class="ts-lnk" data-act="tsv" data-arg="evo:' + esc(m.key) + '">' + esc(m.kn) + ' (' + k + ')</button>' : ''; }).join('') + '</div>' : ''; })());
    else if (sub === 'pesas') {
      const U = ultK(de.filter(x => x.tipo === 'pesas'), x => x.d.ej);
      o += Object.values(U).map(it => card(it.d.ej, it, null, C(it).ms[0] && C(it).ms[0].key)).join('') || '<div class="ts-card"><p class="ts-vacio">Aún no tienes registros de pesas.</p></div>';
      if (opts.puede !== false) o += '<div class="ts-adds">' + btnAdd('fuerza', 'pesas', 'Añadir pesas') + '</div>';
    }
  } else {
    const L = ordena(de).reverse();
    if (opts.puede !== false) o += '<div class="ts-adds">' + btnAdd('compe', 'compe', 'Añadir una competición') + '</div>';
    o += '<div class="ts-card"><h3>Tus competiciones</h3>' + (L.length ? L.map(it => fila(it)).join('') : '<p class="ts-vacio">Aún no tienes competiciones.</p>') + '</div>';
  }
  return o;
}
function detalle(it, items, opts, V) {
  const R = C(it), tt = TT[it.tipo] || {}, mio = opts.quien === 'at';
  let o = '<div class="ts-top"><button class="ts-lnk" data-act="tsv" data-arg="volver">‹ Volver</button></div>';
  o += '<div class="ts-card"><div class="ts-ch"><h3>' + esc(R.titulo) + '</h3>' + chipEst(it) + '</div><p class="ts-sub">' + esc(fDiaL(it.dia)) + ' · ' + esc(SEC[tt.sec] || '') + (it.por === 'ent' ? ' · lo metió ' + (it.pn ? esc(it.pn) : 'tu entrenador') : '') + (it.epn ? ' · cambiado por ' + esc(it.epn) : '') + '</p>';
  if (it.tipo === 'compe') { const d = it.d || {}; o += '<p class="ts-sub">' + esc([d.compe, d.lugar, d.ronda].filter(Boolean).join(' · ')) + '</p>'; }
  o += queDe(it.tipo, it.d) + informe(it, items, false);
  const m = R.ms[0], an = m && anterior(items, it, m.key);
  if (an) { const dif = m.m - an.m.m, mejor = m.mej === 'max' ? dif > 0 : dif < 0; o += nota('Frente al anterior (' + fDia(an.it.dia) + ', ' + esc(an.m.fmt(an.m.m)) + '): <b style="color:' + (dif === 0 ? 'inherit' : mejor ? '#16a34a' : '#dc2626') + '">' + (dif === 0 ? 'igual' : esc(fDif(m, dif))) + '</b>.' + (it.tipo === 'salto' && (an.it.d || {}).met && (it.d || {}).met && an.it.d.met !== it.d.met ? ' Ojo: el anterior se midió con ' + esc(an.it.d.met.toLowerCase()) + ' y este con ' + esc(it.d.met.toLowerCase()) + '; la altura cambia según el aparato.' : '')); }
  if (m) o += '<div class="ts-acc">' + verEvo(m.key, serie(items, m.key).length) + '</div>';
  o += '</div>' + meteoCard(it, opts);
  if (it.tipo === 'compe') o += bdCard(it, items, opts, V || {});
  if (it.tipo === 'compe' && opts.cmp !== false) o += cmpCard(it, items, opts, V || {});
  if (it.obs) o += '<div class="ts-card"><h3>Observaciones</h3><p>' + esc(it.obs) + '</p></div>';
  if (it.d && it.d.sens) o += '<div class="ts-card"><h3>Sensaciones</h3><p>' + esc(it.d.sens) + '</p></div>';
  if ((it.arch || []).length) o += '<div class="ts-card"><h3>Archivos</h3>' + it.arch.map(a => '<button class="ts-fila" data-act="tsArch" data-arg="' + esc(a.fid) + '"><span class="ts-fi"><b>' + esc(a.n) + '</b><small>' + (a.tipo === 'application/pdf' ? 'PDF' : 'Foto') + '</small></span><span class="ts-fd">Abrir</span></button>').join('') + '</div>';
  const vq = it.val && it.val.pn ? esc(it.val.pn) : '';
  if (it.est === 'rech') o += '<div class="ts-aviso ts-ro"><b>Rechazado por ' + (vq || 'tu entrenador') + (it.val && it.val.nota ? ':' : '.') + '</b> ' + esc((it.val && it.val.nota) || '') + (mio ? ' Corrígelo y vuelve a enviarlo.' : '') + '</div>';
  else if (it.val && it.val.nota) o += '<div class="ts-aviso">' + (mio ? '<b>' + (vq || 'Tu entrenador') + ':</b> ' : '<b>' + (vq ? vq + ':' : 'Tu nota:') + '</b> ') + esc(it.val.nota) + '</div>';
  if (it.est === 'pend' && mio) o += '<div class="ts-aviso">Pendiente de validar: tu entrenador ya lo tiene en su lista.</div>';
  if (mio) {
    if (it.por === 'at' && it.est !== 'ok') o += '<div class="ts-dos"><button class="ts-btn ts-sec" data-act="tsBorrar" data-arg="' + esc(it.id) + '">Borrar</button><button class="ts-btn" data-act="tsEditar" data-arg="' + esc(it.id) + '">Cambiar</button></div>';
    else if (it.est === 'ok') o += '<p class="ts-sub">Validado' + (vq ? ' por ' + vq : '') + (it.val && it.val.t ? ' el ' + new Date(it.val.t).toLocaleDateString('es-ES') : '') + '. Si algo está mal, díselo a tu entrenador.</p>';
  } else if (opts.lee) {
    if (it.est === 'ok') o += '<p class="ts-sub">Validado' + (vq ? ' por ' + vq : '') + (it.val && it.val.t ? ' el ' + new Date(it.val.t).toLocaleDateString('es-ES') : '') + '.</p>';
  } else {
    o += '<div class="ts-acc3">' + (it.est !== 'ok' ? '<button class="ts-btn ts-ok" data-act="tsValidar" data-arg="' + esc(it.id) + '">Validar</button>' : '') + '<button class="ts-btn ts-sec" data-act="tsEditar" data-arg="' + esc(it.id) + '">Corregir</button>' + (it.est !== 'rech' ? '<button class="ts-btn ts-sec" data-act="tsRechazar" data-arg="' + esc(it.id) + '">Rechazar</button>' : '') + '</div><button class="ts-lnk" data-act="tsBorrar" data-arg="' + esc(it.id) + '">Borrar este registro</button>';
  }
  return o;
}
function evolucion(items, key, opts) {
  const S = serie(items, key);
  let o = '<div class="ts-top"><button class="ts-lnk" data-act="tsv" data-arg="volver">‹ Volver</button></div>';
  if (!S.length) return o + '<div class="ts-card"><p class="ts-vacio">Sin registros.</p></div>';
  const m0 = S[0].m, mj = mejorDe(S), ul = S[S.length - 1], dif = ul.m.m - S[0].m.m, mejora = m0.mej === 'max' ? dif > 0 : dif < 0;
  o += '<div class="ts-card"><h3>' + esc(ul.m.kn) + '</h3>' + kpi([['Último', esc(ul.m.fmt(ul.m.m)), fDia(ul.it.dia)], ['Tu mejor', esc(mj.m.fmt(mj.m.m)), fDia(mj.it.dia)], S.length > 1 ? ['Cambio total', '<span style="color:' + (dif === 0 ? 'inherit' : mejora ? '#16a34a' : '#dc2626') + '">' + esc(dif === 0 ? 'igual' : fDif(m0, dif)) + '</span>', 'desde el ' + fDia(S[0].it.dia)] : null]);
  o += linea(S.map(x => ({ l: fDia(x.it.dia).slice(0, 5), v: x.m.m, mejor: x === mj, pend: x.it.est === 'pend' })), { fmt: v => m0.fmt(v).replace(/ (m\/s|cm|kg|m|s|× peso|W\/kg)$/, ''), titulo: 'Evolución de ' + ul.m.kn }) + nota('En naranja, tu mejor marca. Los puntos grises están pendientes de validar.');
  o += '</div><div class="ts-card"><h3>Todos los registros</h3>' + S.slice().reverse().map(x => fila(x.it)).join('') + '</div>';
  return o;
}
// ---------- historial: lista o calendario con puntos de colores ----------
const COLS = { carrera: '#60a5fa', fuerza: '#2f5fd0', compe: '#dc2626' };
const punto = sec => '<i class="ts-pt" style="background:' + COLS[sec] + '"></i>';
const SEML = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const may = t => String(t).replace(/^./, c => c.toUpperCase());
const p2 = x => String(x).padStart(2, '0');
const isoLocal = () => { const d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const secDe = it => (TT[it.tipo] || {}).sec;
const secsDe = L => ['carrera', 'fuerza', 'compe'].filter(s => L.some(it => secDe(it) === s));
const mesL = mm => may(MES[+mm.slice(5) - 1]) + ' ' + mm.slice(0, 4);
const mesSum = (mm, k) => { let [y, m] = mm.split('-').map(Number); m += k; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return y + '-' + p2(m); };
function diaLargo(iso, hoy) { const [y, m, d] = iso.split('-').map(Number); return may(SEML[new Date(y, m - 1, d).getDay()]) + ' ' + d + ' de ' + MES[m - 1] + (String(y) !== String(hoy || '').slice(0, 4) ? ' de ' + y : ''); }
function difEx(items, it) {   // ▲/▼ respecto a la marca anterior de ese test
  const m = C(it).ms[0], an = m && it.est !== 'rech' && anterior(items, it, m.key);
  if (!an) return '';
  const dif = m.m - an.m.m, mejor = m.mej === 'max' ? dif > 0 : dif < 0;
  return dif ? '<small style="color:' + (mejor ? '#16a34a' : '#dc2626') + ';font-weight:800">' + (mejor ? '▲ ' : '▼ ') + esc(fDif(m, dif)) + '</small>' : '';
}
const FILTROS = [['todo', 'Todo'], ['carrera', 'Carrera'], ['fuerza', 'Fuerza'], ['compe', 'Competiciones']];
const pillsF = (F, act, pref, extra) => '<div class="ts-pills">' + FILTROS.concat(extra || []).map(([k, t]) => '<button data-act="' + act + '" data-arg="' + pref + k + '" aria-pressed="' + (F === k) + '">' + (COLS[k] ? punto(k) : '') + t + '</button>').join('') + '</div>';
function historial(items, V, opts) {
  opts = opts || {};
  const F = V.filtro || 'todo', cal = V.hmodo === 'cal';
  let o = '<div class="ts-top"><button class="ts-lnk" data-act="tsv" data-arg="volver">‹ Volver</button></div>';
  o += '<div class="ts-seg ts-seg2" role="group" aria-label="Cómo verlo">' + [['lista', 'Lista'], ['cal', 'Calendario']].map(([k, t]) => '<button data-act="tsv" data-arg="hmodo:' + k + '" aria-pressed="' + ((k === 'cal') === cal) + '">' + t + '</button>').join('') + '</div>';
  o += pillsF(F, 'tsv', 'hist:', [['pend', 'Pendientes']]);
  const L = ordena(items.filter(it => F === 'todo' || (F === 'pend' ? it.est !== 'ok' : secDe(it) === F))).reverse();
  if (cal) return o + calendario(items, L, V, opts.hoy || isoLocal(), F);
  if (!L.length) return o + '<div class="ts-card"><p class="ts-vacio">' + (F === 'pend' ? 'No tienes nada pendiente.' : 'Aún no hay registros.') + '</p></div>';
  let mes = '';
  L.forEach(it => {
    const mm = it.dia.slice(0, 7);
    if (mm !== mes) { o += (mes ? '</div>' : '') + '<div class="ts-card"><h3>' + mesL(mm) + '</h3>'; mes = mm; }
    o += fila(it, difEx(items, it));
  });
  return o + '</div>';
}
function calendario(items, L, V, hoy, F) {
  const porDia = {}, nMes = {};
  L.forEach(it => { (porDia[it.dia] = porDia[it.dia] || []).push(it); const mm = it.dia.slice(0, 7); nMes[mm] = (nMes[mm] || 0) + 1; });
  const hm = hoy.slice(0, 7), conT = Object.keys(nMes).sort();
  const mes = /^\d{4}-\d{2}$/.test(V.hmes || '') ? V.hmes : conT.length ? conT[conT.length - 1] : hm;
  const ini = [conT[0] || hm, hm, mes].sort()[0], fin = [conT[conT.length - 1] || hm, hm, mes].sort()[2];
  const nm = nMes[mes] || 0;
  let o = '<div class="ts-card ts-calc"><div class="ts-calh">'
    + '<button class="ts-flecha" data-act="tsv" data-arg="hmes:' + mesSum(mes, -1) + '" aria-label="Mes anterior"' + (mes <= ini ? ' disabled' : '') + '>‹</button>'
    + '<span><b>' + mesL(mes) + '</b><small>' + (nm ? nm + (nm === 1 ? ' test' : ' tests') : 'Sin tests') + '</small></span>'
    + '<button class="ts-flecha" data-act="tsv" data-arg="hmes:' + mesSum(mes, 1) + '" aria-label="Mes siguiente"' + (mes >= fin ? ' disabled' : '') + '>›</button></div>';
  if (conT.length > 1) o += '<div class="ts-pills ts-meses">' + conT.slice().reverse().map(mm => '<button data-act="tsv" data-arg="hmes:' + mm + '" aria-pressed="' + (mm === mes) + '">' + MES[+mm.slice(5) - 1].slice(0, 3) + ' ' + mm.slice(2, 4) + ' <b>' + nMes[mm] + '</b></button>').join('') + '</div>';
  const [y, m] = mes.split('-').map(Number), hueco = (new Date(y, m - 1, 1).getDay() + 6) % 7, nd = new Date(y, m, 0).getDate();
  const diasMes = Object.keys(porDia).filter(d => d.slice(0, 7) === mes).sort();
  const dia = V.hdia && V.hdia.slice(0, 7) === mes ? V.hdia : diasMes[diasMes.length - 1] || null;
  o += '<div class="ts-cal">' + ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => '<span class="ts-cs" aria-hidden="true">' + x + '</span>').join('');
  for (let i = 0; i < hueco; i++) o += '<span></span>';
  for (let d = 1; d <= nd; d++) {
    const iso = mes + '-' + p2(d), es = porDia[iso] || [];
    o += '<button class="ts-cd' + (es.length ? ' ts-con' : '') + (iso === hoy ? ' ts-hoy' : '') + '" data-act="tsv" data-arg="hdia:' + iso + '" aria-pressed="' + (iso === dia) + '" aria-label="' + d + ' de ' + MES[m - 1] + (es.length ? ', ' + es.length + (es.length === 1 ? ' test' : ' tests') : '') + (iso === hoy ? ', hoy' : '') + '"><b>' + d + '</b><span class="ts-pts">' + secsDe(es).map(punto).join('') + '</span></button>';
  }
  o += '</div></div>';
  if (!dia) return o + '<div class="ts-card"><p class="ts-vacio">' + (L.length ? 'Este mes no hay tests' + (F !== 'todo' ? ' con este filtro' : '') + '. Toca ‹ › o un mes de arriba.' : F === 'pend' ? 'No tienes nada pendiente.' : 'Aún no hay registros.') + '</p></div>';
  const es = ordena(porDia[dia] || []).sort((x, y) => ordTipo(x.tipo) - ordTipo(y.tipo));
  return o + '<div class="ts-card"><h3>' + esc(diaLargo(dia, hoy)) + '</h3>' + (es.length ? es.map(it => fila(it, difEx(items, it))).join('') : '<p class="ts-vacio">Este día no hay tests. Toca un día con puntos.</p>') + '</div>';
}
function nav(arg, V) {
  const i = arg.indexOf(':'), k = i < 0 ? arg : arg.slice(0, i), v = i < 0 ? '' : arg.slice(i + 1);
  if (k === 'volver') { if (V.det) { V.det = null; V.cmp = V.bsx = null; } else if (V.evo) V.evo = null; else V.hist = false; return; }
  if (k === 'sec') { V.sec = v; V.sub = 'resumen'; V.det = V.evo = null; V.hist = false; return; }
  if (k === 'sub') { V.sub = v; V.det = V.evo = null; V.hist = false; return; }
  if (k === 'det') { V.det = v; V.cmp = V.bsx = null; return; }
  if (k === 'bd') { V.bd = /^(t|f|e|i|n|r|g[a-z]+)$/.test(v) ? v : null; return; }
  if (k === 'bsx') { V.bsx = v === 'H' || v === 'M' ? v : null; return; }
  if (k === 'cmp') { V.cmp = /^[cr]:[A-Za-z0-9]+$/.test(v) ? v : null; return; }
  if (k === 'evo') { V.det = null; V.evo = v; return; }
  if (k === 'hist') { V.hist = true; V.filtro = v || 'todo'; V.det = V.evo = null; return; }
  if (k === 'hmodo') { V.hist = true; V.hmodo = v === 'cal' ? 'cal' : 'lista'; return; }
  if (k === 'hmes' && /^\d{4}-\d{2}$/.test(v)) { V.hmes = v; V.hdia = null; return; }
  if (k === 'hdia' && /^\d{4}-\d{2}-\d{2}$/.test(v)) { V.hdia = v; V.hmes = v.slice(0, 7); }
}
// clave para saber si es la «misma pantalla» (no subir arriba al tocar un día o un mes del calendario)
const clave = V => JSON.stringify(V, (k, v) => k === 'hdia' || k === 'hmes' || k === 'cmp' || k === 'bd' || k === 'bsx' ? undefined : v);

// ---------- historial del grupo (Entrenador): días con tests y la clasificación de cada test ----------
// porAt = {idAtleta: [items]} · nombre(id) → nombre · V = {filtro, dia, k} · acciones: data-act="tsg" (navG) y "verTest" (id|idTest)
const PRIM = ['s150', 's300', 's350', 's600'];
const nomCorto = it => it.tipo === 'pesas' ? ((it.d || {}).ej || 'Pesas') : it.tipo === 'compe' ? ((it.d || {}).prueba || 'Competición') : (TT[it.tipo] || {}).n || it.tipo;
const ordTipo = t => { const i = PRIM.indexOf(t); return i >= 0 ? i : 10 + Object.keys(SEC).indexOf((TT[t] || {}).sec) * 20 + (ORDEN[(TT[t] || {}).sec] || []).indexOf(t); };
const yLista = L => L.length <= 1 ? L.join('') : L.slice(0, -1).join(', ') + ' y ' + L[L.length - 1];
function marcasEje(lo, hi) {
  const r = hi - lo, p = Math.pow(10, Math.floor(Math.log10(r / 3))), st = [1, 2, 2.5, 5, 10].map(k => k * p).find(x => r / x <= 4) || 10 * p, T = [];
  for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + 1e-9; v += st) T.push(+v.toFixed(6));
  return { T, st };
}
function diasGrupo(porAt, F) {
  const D = {};
  Object.keys(porAt).forEach(aid => (porAt[aid] || []).forEach(it => {
    if (!it || it.est === 'rech' || !/^\d{4}-\d{2}-\d{2}$/.test(it.dia || '') || !TT[it.tipo]) return;
    if (F !== 'todo' && secDe(it) !== F) return;
    (D[it.dia] = D[it.dia] || []).push({ aid, it });
  }));
  return D;
}
function rankings(L) {   // por métrica: la mejor de cada atleta ese día
  const K = {};
  L.forEach(({ aid, it }) => C(it).ms.forEach(m => {
    const g = K[m.key] || (K[m.key] = { key: m.key, kn: m.kn, mej: m.mej, fmt: m.fmt, tipo: it.tipo, F: {} }), f = g.F[aid];
    if (!f || (m.mej === 'max' ? m.m > f.m.m : m.m < f.m.m)) g.F[aid] = { aid, it, m };
  }));
  return Object.values(K).map(g => Object.assign(g, { filas: Object.values(g.F).sort((a, b) => g.mej === 'max' ? b.m.m - a.m.m : a.m.m - b.m.m) }))
    .sort((a, b) => ordTipo(a.tipo) - ordTipo(b.tipo) || (a.key === a.tipo ? -1 : b.key === b.tipo ? 1 : 0) || a.kn.localeCompare(b.kn));
}
function histGrupo(porAt, nombre, V, opts) {
  opts = opts || {};
  const F = V.filtro || 'todo', hoy = opts.hoy || isoLocal(), D = diasGrupo(porAt, F), dias = Object.keys(D).sort().reverse();
  let o = pillsF(F, 'tsg', 'f:');
  if (!dias.length) return o + '<div class="ts-card"><p class="ts-vacio">' + (F === 'todo' ? 'Aún no hay tests del grupo.' : 'Aún no hay tests de este tipo.') + '</p></div>';
  const a = dias[dias.length - 1], b = dias[0];
  if (F === 'todo' || F === 'fuerza') o += lvGrupo(porAt, nombre, V);
  o += '<p class="ts-nota">' + dias.length + (dias.length === 1 ? ' día con tests' : ' días con tests') + (a.slice(0, 7) === b.slice(0, 7) ? ', en ' + MES[+a.slice(5, 7) - 1] + (a.slice(0, 4) !== hoy.slice(0, 4) ? ' de ' + a.slice(0, 4) : '') : ', de ' + MES[+a.slice(5, 7) - 1] + (a.slice(0, 4) !== b.slice(0, 4) ? ' de ' + a.slice(0, 4) : '') + ' a ' + MES[+b.slice(5, 7) - 1] + (b.slice(0, 4) !== hoy.slice(0, 4) || a.slice(0, 4) !== b.slice(0, 4) ? ' de ' + b.slice(0, 4) : '')) + '. Toca un día para ver la clasificación.</p>';
  dias.forEach(d => {
    const L = D[d], nAt = new Set(L.map(x => x.aid)).size, ab = V.dia === d, secs = secsDe(L.map(x => x.it)), pend = L.filter(x => x.it.est === 'pend').length;
    const noms = [...new Set(L.slice().sort((x, y) => ordTipo(x.it.tipo) - ordTipo(y.it.tipo)).map(x => nomCorto(x.it)))];
    const tit = noms.length > 4 ? noms.slice(0, 3).join(', ') + ' y ' + (noms.length - 3) + ' más' : yLista(noms);
    const sub = may(yLista(secs.map(s => s === 'compe' ? 'competición' : SEC[s].toLowerCase()))) + (pend ? ' · ' + pend + (pend === 1 ? ' pendiente' : ' pendientes') + ' de validar' : '');
    o += '<div class="ts-card ts-gd"><button class="ts-gdb" data-act="tsg" data-arg="dia:' + d + '" aria-expanded="' + ab + '">'
      + '<span class="ts-gdf"><b>' + (+d.slice(8)) + '</b><small>' + MES[+d.slice(5, 7) - 1].slice(0, 3) + (d.slice(0, 4) !== hoy.slice(0, 4) ? ' ' + d.slice(2, 4) : '') + '</small></span>'
      + '<span class="ts-gdt"><span class="ts-gdn">' + secs.map(punto).join('') + '<b>' + esc(tit) + '</b></span><small>' + esc(sub) + '</small></span>'
      + '<span class="ts-gdc">' + nAt + (nAt === 1 ? ' atleta' : ' atletas') + '</span></button>';
    if (ab) o += diaGrupo(L, d, nombre, V);
    o += '</div>';
  });
  return o;
}
function diaGrupo(L, d, nombre, V) {
  const RK = rankings(L);
  if (!RK.length) return '<div class="ts-gdx"><p class="ts-vacio">Estos tests no tienen una marca para comparar.</p></div>';
  const g = RK.find(x => x.key === V.k) || RK[0];
  let o = '<div class="ts-gdx">';
  if (RK.length > 1) o += '<div class="ts-pills">' + RK.map(x => '<button data-act="tsg" data-arg="k:' + esc(x.key) + '" aria-pressed="' + (x === g) + '">' + esc(x.kn) + ' (' + x.filas.length + ')</button>').join('') + '</div>';
  const vs = g.filas.map(f => f.m.m), [lo0, hi] = escala(vs, {}), { st } = marcasEje(lo0, hi), lo = Math.floor(lo0 / st + 1e-9) * st, T = marcasEje(lo, hi).T.filter(v => v >= lo - 1e-9), dec = st >= 1 ? 0 : st >= 0.1 ? 1 : 2;
  const eje = v => g.fmt === fT && v >= 60 ? fT(v, true) : n(v, dec), pc = v => Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100));
  const rap = g.fmt === fT || /s$/.test(g.fmt(1));
  o += '<p class="ts-nota">' + esc(g.kn) + ' del ' + fDia(d) + ', ' + (g.mej === 'min' ? (rap ? 'de más rápido a más lento' : 'de menos a más') : 'de más a menos') + '. La escala empieza en ' + esc(eje(lo)) + ', no en 0. Toca un nombre para ver su test.</p>';
  o += '<div class="ts-rk">' + g.filas.map((f, i) => '<button class="ts-rkf" data-act="verTest" data-arg="' + esc(f.aid) + '|' + esc(f.it.id) + '"><span class="ts-rkp">' + (i + 1) + '</span><span class="ts-rkn">' + esc(nombre(f.aid)) + (f.it.est === 'pend' ? '<small>pendiente</small>' : '') + '</span><span class="ts-rkb"><i' + (f.it.est === 'pend' ? ' class="ts-rkg"' : '') + ' style="width:' + Math.max(3, pc(f.m.m)).toFixed(1) + '%"></i></span><b>' + esc(g.fmt(f.m.m)) + '</b></button>').join('')
    + '<div class="ts-rke" aria-hidden="true"><span></span><span></span><span class="ts-rket">' + T.map(v => '<i style="left:' + pc(v).toFixed(1) + '%">' + esc(eje(v)) + '</i>').join('') + '</span><span></span></div></div>';
  return o + '</div>';
}
function navG(arg, V) {
  const i = arg.indexOf(':'), k = i < 0 ? arg : arg.slice(0, i), v = i < 0 ? '' : arg.slice(i + 1);
  if (k === 'f') { V.filtro = v || 'todo'; return; }
  if (k === 'dia') { V.dia = V.dia === v ? null : v; V.k = null; return; }
  if (k === 'k') V.k = v;
  if (k === 'lv') V.lv = v;
}

// ---------- formulario ----------
// F = {id?, sec, tipo, dia, d, obs, arch}
const get = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
function set(o, p, v) { const ks = p.split('.'); let a = o; ks.slice(0, -1).forEach((k, i) => { if (a[k] == null) a[k] = /^\d+$/.test(ks[i + 1]) ? [] : {}; a = a[k]; }); a[ks[ks.length - 1]] = v; }
const ops = (k, L, val, cls) => '<div class="ts-ops' + (cls ? ' ' + cls : '') + '" role="group">' + L.map(x => { const [v, t] = Array.isArray(x) ? x : [x, x]; return '<button type="button" class="ts-op" data-act="ts" data-arg="set|' + k + '|' + esc(v) + '" aria-pressed="' + (String(val) === String(v)) + '">' + esc(t) + '</button>'; }).join('') + '</div>';
const campo = (F, k, t, ph, modo) => '<label class="ts-campo">' + esc(t) + '<input data-tk="' + k + '" inputmode="' + (modo || 'decimal') + '" value="' + esc(get(F.d, k) == null ? '' : get(F.d, k)) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '></label>';
const grupo = (t, h, cls) => '<div class="ts-grupo"><span class="ts-gt">' + esc(t) + '</span>' + (cls ? '<div class="' + cls + '">' + h + '</div>' : h) + '</div>';
function form(F, opts) {
  opts = opts || {};
  if (F.tipo === 'ref') return formRef(F, opts);
  const d = F.d || (F.d = nuevoD(F.tipo)), tipo = F.tipo;
  let o = '';
  if (!F.id) o += grupo('Test', ops('tipo', ORDEN[F.sec].map(t => [t, TT[t].n]), tipo, 'ts-ops3'));
  o += '<label class="ts-campo">Fecha<input type="date" data-tf="dia" value="' + esc(F.dia || '') + '" max="' + esc(opts.hoy || '') + '"></label>';
  const hora = '<label class="ts-campo">Hora · opcional<input type="time" data-tk="hora" value="' + esc(d.hora || '') + '"></label>';
  if ((TT[tipo] || {}).sec === 'carrera') o += grupo('Dónde y a qué hora', '<div class="ts-dos">' + campo(F, 'lugar', 'Lugar · opcional', 'La pista de siempre', 'text') + hora + '</div>') + '<p class="ts-ayuda">Para el viento y la presión de ese momento. Si lo dejas en blanco, se toman la pista y la hora de siempre.</p>';
  if (tipo === 'vam') o += grupo('Test de VAM', campo(F, 'dur', 'Duración (min:s o s)', "5:30", 'text') + campo(F, 'dist', 'Distancia (m)', '1520', 'numeric'), 'ts-dos');
  else if (SERIES[tipo]) {
    const [D, paso] = SERIES[tipo], ac = d.fmt !== 'par';
    o += grupo('¿Cómo tienes los tiempos?', ops('fmt', [['par', 'Parciales'], ['acu', 'Acumulados']], d.fmt || 'acu', 'ts-ops2'));
    let h = ''; for (let x = paso, i = 0; x <= D; x += paso, i++) h += campo(F, 't.' + i, ac ? x + ' m' : (x - paso) + '–' + x, '', 'text');
    o += grupo(ac ? 'Tiempo acumulado (s)' : 'Tiempo de cada parcial (s)', h, 'ts-tres') + '<p class="ts-ayuda">Si solo tienes el tiempo final, ponlo en ' + D + ' m. Más de un minuto: 1:38,56.</p>';
    let hp = ''; for (let x = paso, i = 0; x <= D; x += paso, i++) hp += campo(F, 'p.' + i, (x - paso) + '–' + x, '', 'decimal');
    o += masCarrera(F, grupo('Pasos en cada parcial', hp, 'ts-tres'));
  } else if (tipo === 'l30') o += grupo('Tiempo de cada 10 m (s)', ['0–10', '10–20', '20–30'].map((t, i) => campo(F, 't.' + i, t, '', 'decimal')).join(''), 'ts-tres') + supSis(F) + campo(F, 'int', 'Intento', '1', 'numeric');
  else if (tipo === 'l20') o += grupo('Tiempo de los 20 m (s)', [1, 2, 3].map((t, i) => campo(F, 't.' + i, 'Intento ' + t, '', 'decimal')).join(''), 'ts-tres') + '<p class="ts-ayuda">Con 20 m calculamos el 10 m equivalente (20 m ÷ 2). Sale marcado con «≈».</p>' + supSis(F);
  else if (tipo === 'p30' || tipo === 'c30') {
    o += grupo('Tus datos', tipo === 'p30' ? campo(F, 'masa', 'Peso (kg)', '', 'decimal') + campo(F, 'alt', 'Altura (m)', '1,70', 'decimal') + campo(F, 'int', 'Intento', '1', 'numeric') : campo(F, 'peso', 'Peso (kg)', '', 'decimal') + campo(F, 'carga', 'Carga (kg)', '', 'decimal') + campo(F, 'obj', 'Objetivo (%)', '10', 'decimal'), 'ts-tres');
    if (tipo === 'p30') o += '<p class="ts-ayuda">La altura, en metros (1,70). Si pones 170, te lo pasamos a metros.</p>';
    o += grupo('Tiempos acumulados (s)', [5, 10, 15, 20, 25, 30].map((x, i) => campo(F, 't.' + i, x + ' m', '', 'decimal')).join(''), 'ts-tres') + supSis(F);
  } else if (tipo === 'salto') {
    o += grupo('Salto', ops('s', SALTOS, d.s, 'ts-ops4')) + grupo('Modalidad', ops('mod', MODS, d.mod, 'ts-ops3'));
    if (d.s === 'CMJ') o += grupo('Sobrecarga (% de tu peso)', ops('carga', CARGAS.map(c => [c, c + ' %']), d.carga || '0', 'ts-ops5'));
    if (d.s === 'DJ') o += grupo('Caída (cm)', ops('caida', CAIDAS, d.caida || '20', 'ts-ops4'));
    o += grupo('Medido con', ops('met', METODOS, d.met || '', 'ts-ops2'));
    o += campo(F, 'peso', 'Peso corporal (kg) · opcional', '', 'decimal');
    o += grupo('Altura de cada intento (cm)', [0, 1, 2].map(i => campo(F, 'h.' + i, 'Intento ' + (i + 1), '', 'decimal')).join(''), 'ts-tres');
    if (d.s === 'DJ') o += grupo('Tiempo de contacto (ms)', [0, 1, 2].map(i => campo(F, 'tc.' + i, 'Intento ' + (i + 1), '', 'numeric')).join(''), 'ts-tres');
    if (d.s === 'CMJ') o += campo(F, 'td', 'Tiempo hasta despegar del mejor (ms) · para el RSI-mod', '850', 'numeric') + grupo('Tabla de referencia del RSI-mod', ops('ref', [['H', 'Hombres'], ['M', 'Mujeres']], d.ref || '', 'ts-ops2')) + '<p class="ts-ayuda">RSI-mod = altura ÷ tiempo hasta despegar (desde que empiezas a bajar). Lo da la plataforma de fuerza; si ya te da el RSI-mod, ponlo abajo, en los datos de la plataforma.</p>';
    if (d.s === 'CMJ' || d.s === 'SJ') o += campo(F, 'hpo', 'Distancia de empuje (cm) · para el perfil del salto con carga', '', 'decimal') + '<p class="ts-ayuda">Pierna estirada, de puntillas (del trocánter a la punta del pie), menos la altura del trocánter en cuclillas a 90°. Se mide una vez.</p>';
    o += '<details class="ts-det"><summary>Datos de la plataforma (opcional)</summary>' + [['vd', 'Velocidad de despegue (m/s)'], ['rsim', 'RSI-mod'], ['pot', 'Potencia pico (W/kg)'], ['imp', 'Impulso concéntrico (N·s/kg)'], ['asim', 'Asimetría impulso (%)'], ['fe', 'Frenado excéntrico (N/s)']].map(([k, t]) => campo(F, 'pl.' + k, t, '', 'decimal')).join('') + '</details>';
  } else if (tipo === 'horiz') o += grupo('Distancia (m) · rellena los que hayas hecho', HORIZ.map(([k, t]) => campo(F, 'v.' + k, t, '', 'decimal')).join(''), 'ts-dos');
  else if (tipo === 'iso') {
    o += '<label class="ts-campo">Prueba<select data-tk="pr">' + ISO.map(([k, t]) => '<option value="' + k + '"' + (d.pr === k ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>';
    o += grupo('Tus datos', campo(F, 'peso', 'Peso corporal (kg)', '', 'decimal') + campo(F, 'int', 'Intento', '1', 'numeric'), 'ts-dos');
    o += grupo('Las dos piernas', campo(F, 'pi', 'Izquierda · fuerza pico (N)', '', 'decimal') + campo(F, 'pd', 'Derecha · fuerza pico (N)', '', 'decimal') + campo(F, 'f100i', 'Izquierda · F 100 ms (N)', '', 'decimal') + campo(F, 'f100d', 'Derecha · F 100 ms (N)', '', 'decimal') + campo(F, 't80i', 'Izquierda · al 80 % (ms)', '', 'numeric') + campo(F, 't80d', 'Derecha · al 80 % (ms)', '', 'numeric'), 'ts-dos');
  } else if (tipo === 'pesas') {
    o += '<label class="ts-campo">Ejercicio<select data-tk="ej">' + EJ.map(e => '<option' + (d.ej === e ? ' selected' : '') + '>' + esc(e) + '</option>').join('') + '</select></label>';
    o += grupo('Modalidad', ops('mod', MODS, d.mod || 'Bilateral', 'ts-ops3')) + campo(F, 'rec', 'Recorrido (cm) · opcional', '', 'numeric');
    o += '<div class="ts-grupo"><span class="ts-gt">Cada carga</span>' + (d.filas || []).map((f, i) => '<div class="ts-filaf"><div class="ts-tres">' + campo(F, 'filas.' + i + '.kg', 'Carga (kg)', '', 'decimal') + campo(F, 'filas.' + i + '.vm', 'V. media (m/s)', '', 'decimal') + campo(F, 'filas.' + i + '.rep', 'Repeticiones', '', 'numeric') + campo(F, 'filas.' + i + '.pm', 'Pot. media (W)', '', 'decimal') + campo(F, 'filas.' + i + '.vp', 'V. pico (m/s)', '', 'decimal') + '</div>' + ((d.filas || []).length > 1 ? '<button type="button" class="ts-lnk" data-act="ts" data-arg="filaQuita|' + i + '">Quitar esta carga</button>' : '') + '</div>').join('') + '<button type="button" class="ts-add" data-act="ts" data-arg="filaMas">+ Otra carga</button><p class="ts-ayuda">Con dos cargas o más sale tu perfil carga–velocidad.</p></div>';
  } else if (tipo === 'lact') {
    o += campo(F, 'nombre', 'Nombre del test', '300 m a tope', 'text') + campo(F, 'esf', 'Esfuerzo (qué hiciste)', '2 × 300 m, rec. 10 min', 'text') + grupo('Recuperación', ops('rec', ['Pasiva', 'Activa'], d.rec || 'Pasiva', 'ts-ops2'));
    o += grupo('Lactato (mmol/L) · rellena los que hayas medido', LMIN.map(mi => campo(F, 'l.' + (mi === 'B' ? 'B' : 'm' + mi), mi === 'B' ? 'Basal' : mi === 0 ? 'Al acabar (0′)' : mi + '′ después', '', 'decimal')).join(''), 'ts-tres') + '<p class="ts-ayuda">El basal, antes de calentar. El 0, justo al acabar.</p>';
  } else if (tipo === 'umb') {
    o += grupo('De dónde salen', ops('org', ['Laboratorio', 'Campo', 'Estimado'], d.org || 'Campo', 'ts-ops3'));
    UMB.forEach(([k, t]) => { o += grupo(t, campo(F, 'z.' + k + '.rit', 'Ritmo (min:s/km)', '4:10', 'text') + campo(F, 'z.' + k + '.fc', 'FC (lpm)', '', 'numeric') + campo(F, 'z.' + k + '.lac', 'Lactato (mmol/L)', '', 'decimal') + campo(F, 'z.' + k + '.smo2', 'SmO2 (%)', '', 'decimal'), 'ts-dos'); });
    o += '<p class="ts-ayuda">Rellena las que tengas. El ritmo, por kilómetro (4:10).</p>';
  } else if (tipo === 'smo2') {
    o += grupo('Músculo', ops('mus', MUSC, d.mus || 'Vasto lateral', 'ts-ops3')) + campo(F, 'esf', 'Esfuerzo (qué hiciste)', 'Test 5-1-5 en cinta', 'text');
    o += grupo('SmO2 (%) y THb', campo(F, 'bas', 'Basal (%)', '', 'decimal') + campo(F, 'min', 'Mínimo en el esfuerzo (%)', '', 'decimal') + campo(F, 'rec', 'Recuperado (%)', '', 'decimal') + campo(F, 't12', 'Media recuperación (s)', '', 'numeric') + campo(F, 'thb', 'THb (g/dL) · opcional', '', 'decimal'), 'ts-dos');
  } else if (tipo === 'x1080') {
    o += grupo('Modo', ops('modo', ['Resistido', 'Asistido'], d.modo || 'Resistido', 'ts-ops2')) + campo(F, 'peso', 'Tu peso (kg)', '', 'decimal');
    o += grupo('Perfil fuerza–velocidad (lo que da el 1080) · opcional', [['F0', 'F0 (N/kg)', 'decimal'], ['V0', 'V0 (m/s)', 'decimal'], ['Pmax', 'Pmax (W/kg)', 'decimal'], ['DRF', 'DRF (%)', 'text'], ['RFmax', 'RFmax (%)', 'decimal'], ['vmax', 'Vel. máx. (m/s)', 'decimal']].map(([k, t, m]) => campo(F, 'pf.' + k, t, '', m)).join(''), 'ts-tres');
    o += '<div class="ts-grupo"><span class="ts-gt">Cada carga</span>' + (d.filas || []).map((f, i) => '<div class="ts-filaf"><div class="ts-dos">' + campo(F, 'filas.' + i + '.kg', 'Carga (kg)', '', 'decimal') + campo(F, 'filas.' + i + '.v', 'Vel. máx. (m/s)', '', 'decimal') + campo(F, 'filas.' + i + '.t', 'Tiempo (s)', '', 'decimal') + campo(F, 'filas.' + i + '.dist', 'Distancia (m)', '', 'decimal') + '</div>' + ((d.filas || []).length > 1 ? '<button type="button" class="ts-lnk" data-act="ts" data-arg="filaQuita|' + i + '">Quitar esta carga</button>' : '') + '</div>').join('') + '<button type="button" class="ts-add" data-act="ts" data-arg="filaMas">+ Otra carga</button><p class="ts-ayuda">Con dos cargas o más (en resistido) sale tu recta carga–velocidad: cuánto pierdes cada 10 kg y qué carga usar para cada objetivo.</p></div>';
  } else if (tipo === 'compe') {
    o += grupo('Prueba', ops('prueba', PRUEBAS, d.prueba, 'ts-ops3'));
    o += grupo('La competición', campo(F, 'compe', 'Competición', 'Control pista cubierta', 'text') + campo(F, 'lugar', 'Lugar', '', 'text') + '<label class="ts-campo">Hora · opcional<input type="time" data-tk="hora" value="' + esc(d.hora || '') + '"></label>' + campo(F, 'ronda', 'Ronda', 'Final', 'text') + campo(F, 'viento', 'Viento (m/s)', '+0,4', 'text') + campo(F, 'marca', 'Marca oficial', '49,50', 'text') + campo(F, 'puesto', 'Puesto', '', 'numeric') + campo(F, 'calle', 'Calle', '', 'numeric'), 'ts-dos');
    const vallas = esVallas(d.prueba), v400 = d.prueba === '400 m vallas', P = puntos(d);
    if (!vallas) o += grupo('Parciales cada', ops('tramo', (TRAMOS[d.prueba] || []).map(x => [x, x + ' m']), d.tramo, 'ts-ops3'));
    o += grupo(vallas ? 'Tiempo acumulado en cada valla (s)' : 'Tiempo acumulado (s)', P.map((x, i) => campo(F, 't.' + i, vallas ? etV(P, i) : x + ' m', '', 'text')).join(''), 'ts-tres');
    o += grupo('¿Has contado los pasos?', ops('pasos', [['1', 'Sí'], ['0', 'No los he contado']], d.pasos ? '1' : '0', 'ts-ops2'));
    if (d.pasos) o += grupo(vallas ? 'Pasos hasta cada valla' : 'Pasos en cada tramo', P.map((x, i) => campo(F, 'p.' + i, vallas ? etV(P, i) : x + ' m', '', 'numeric')).join(''), 'ts-tres');
    else o += '<p class="ts-ayuda">Sin pasos no salen la frecuencia ni la longitud; el resto del informe, sí. Si luego los cuentas en el vídeo, los añades.</p>';
    if (v400) o += grupo('Pierna de ataque (toca para cambiar)', VALLAS.slice(0, 10).map((h, i) => '<button type="button" class="ts-op" data-act="ts" data-arg="ataque|' + i + '">' + h + ' · ' + esc((d.at || [])[i] || '—') + '</button>').join(''), 'ts-ops5');
    if (AF[d.prueba]) o += (AF[d.prueba].H && AF[d.prueba].M ? grupo('Comparar con la base de datos', ops('ref', [['H', 'Hombres'], ['M', 'Mujeres']], d.ref || '', 'ts-ops2')) : '') + campo(F, 'mobj', 'Marca objetivo · opcional', AF_OBJ[d.prueba] || '', 'text')
      + '<p class="ts-ayuda">' + (v400 ? 'La carrera sale frente a los atletas de élite, internacionales y nacionales, y a los de su franja de marca. Con una marca objetivo, te da los pasos por valla para conseguirla.' : 'La carrera sale frente a los atletas de élite, internacionales y nacionales, y a los de su franja de marca. Con una marca objetivo, te da los tiempos de paso para conseguirla.') + '</p>';
    o += masCarrera(F, '');
    o += '<label class="ts-campo">Sensaciones<textarea data-tk="sens" maxlength="2000" rows="3">' + esc(d.sens || '') + '</textarea></label>';
  }
  o += '<label class="ts-campo">Observaciones<textarea data-tf="obs" maxlength="2000" rows="3">' + esc(F.obs || '') + '</textarea></label>';
  return o;
}
// opcional en series y competiciones: lo que se saca del vídeo aparte de los tiempos (para el informe)
const APOYOS = [['1', 'Sin fatiga'], ['2', 'Con fatiga']], rCorta = (t, d) => (SERIES[t] ? SERIES[t][0] : parseFloat(d.prueba)) <= 110, apoyosDe = (t, d) => rCorta(t, d) ? [['1', 'A velocidad máxima'], ['2', 'Al final']] : APOYOS, conAp = d => !!d.ap && Object.values(d.ap).some(v => num(v) > 0);
// vallas cortas: en vez de contacto y vuelo por pierna, lo que pasa en la valla
const vCorta = (t, d) => t === 'compe' && esVallas(d.prueba) && parseFloat(d.prueba) <= 110, conVl = d => !!d.ap && Object.values(d.ap).some(v => String(v == null ? '' : v).trim());
const masValla = F => grupo('Pasos y toques', campo(F, 'ap.s1', 'Pasos hasta la H1', '8') + campo(F, 'ap.sf', 'Pasos de la ' + ultV((F.d || {}).prueba) + ' a la meta', '6') + campo(F, 'ap.tq', 'Vallas tocadas', '6 roza, 9 tira', 'text') + campo(F, 'ap.pa', 'Pierna de ataque', 'derecha', 'text'), 'ts-dos')
  + ['1', '2'].map(k => grupo(k === '1' ? 'Paso de una valla' : 'Paso de otra, al final', campo(F, 'ap.h' + k, 'Qué valla', k === '1' ? /^60/.test((F.d || {}).prueba) ? '2' : '6' : ultV((F.d || {}).prueba).slice(1)) + campo(F, 'ap.e' + k, 'Contacto de ataque (s)', '0,125') + campo(F, 'ap.f' + k, 'Vuelo sobre la valla (s)', '0,330') + campo(F, 'ap.l' + k, 'Contacto de caída (s)', '0,090') + campo(F, 'ap.x' + k, 'Distancia de ataque (m)', '2,15') + campo(F, 'ap.y' + k, 'Distancia de caída (m)', '1,60'), 'ts-dos')).join('')
  + '<p class="ts-ayuda">Ataque: el último contacto antes de la valla. Caída: el primero después. Con el móvil quieto, de lado y a 240 fotogramas por segundo. Las distancias son opcionales: hace falta una marca en el suelo.</p>';
function masCarrera(F, pasos) {
  const d = F.d, vz = vCorta(F.tipo, d), hay = conAp(d) || (vz && conVl(d)) || num(d.tr) != null || !!d.vid || (!!pasos && (d.p || []).some(v => num(v) > 0));
  return '<details class="ts-det"' + (hay ? ' open' : '') + '><summary>' + (vz ? 'Pasos, toques y paso de la valla' : pasos ? 'Pasos, contacto y vuelo' : 'Contacto y vuelo') + ', reacción y vídeo · opcional</summary>' + pasos
    + (vz ? masValla(F) : apoyosDe(F.tipo, d).map(([k, t]) => grupo(t + ' (s)', campo(F, 'ap.c' + k + 'd', 'Contacto derecha', '0,118') + campo(F, 'ap.c' + k + 'i', 'Contacto izquierda', '0,120') + campo(F, 'ap.v' + k + 'd', 'Vuelo derecha', '0,145') + campo(F, 'ap.v' + k + 'i', 'Vuelo izquierda', '0,141'), 'ts-dos')).join('')    + '<p class="ts-ayuda">' + (rCorta(F.tipo, d) ? 'A velocidad máxima: donde más rápido va. Al final: en los últimos metros.' : 'Sin fatiga: a mitad de la contrarrecta. Con fatiga: en la recta final.') + ' Si solo tienes una pierna, pon esa.</p>')
    + campo(F, 'tr', 'Tiempo de reacción (s)', '0,150') + campo(F, 'vid', 'Enlace del vídeo', 'https://…', 'url') + '<p class="ts-ayuda">El vídeo no se guarda en la app: aquí va el enlace de donde lo tengas (Google Drive, Google Fotos, iCloud, YouTube oculto).</p></details>';
}
function supSis(F) { return grupo('Superficie', ops('sup', SUP, F.d.sup || 'Pista', 'ts-ops2')) + grupo('Medido con', ops('sis', SIS, F.d.sis || 'Freelap', 'ts-ops4')); }
function clic(arg, F) {   // devuelve true si hay que volver a pintar
  const [a, b, c] = arg.split('|');
  if (a === 'set') {
    if (b === 'tipo') { if (F.tipo !== c) { F.tipo = c; F.d = nuevoD(c); } return true; }
    if (b === 'pasos') { F.d.pasos = c === '1'; return true; }
    if (b === 'tramo') { F.d.tramo = +c; F.d.t = []; F.d.p = []; return true; }
    if (b === 'prueba') { if (F.d.prueba !== c) { F.d.prueba = c; F.d.tramo = (TRAMOS[c] || [0])[0] || (c === '800 m' ? 100 : 50); F.d.t = []; F.d.p = []; F.d.at = []; } return true; }
    set(F.d, b, c); return true;
  }
  if (a === 'filaMas') { (F.d.filas || (F.d.filas = [])).push({}); return true; }
  if (a === 'filaQuita') { F.d.filas.splice(+b, 1); return true; }
  if (a === 'ataque') { const at = F.d.at || (F.d.at = []); at[+b] = at[+b] === 'I' ? 'D' : at[+b] === 'D' ? '' : 'I'; return true; }
  return false;
}
function input(el, F) {
  if (el.dataset.tf) { F[el.dataset.tf] = el.value; return true; }
  if (el.dataset.tk) { set(F.d, el.dataset.tk, el.value); return true; }
  return false;
}
function valida(F) {   // null si se puede guardar; si no, qué falta
  if (F.tipo === 'ref') return validaRef(F);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(F.dia || '')) return 'Pon la fecha.';
  const it = { tipo: F.tipo, d: F.d }, R = calc(it);
  if (!R.ms.length && F.tipo !== 'compe' && !(F.tipo === 'umb' && R.Z.some(z => z.fc))) return F.tipo === 'iso' ? 'Pon al menos la fuerza pico de una pierna.' : F.tipo === 'pesas' ? 'Pon al menos una carga.' : F.tipo === 'x1080' ? 'Pon el perfil del 1080 o al menos una carga con su velocidad.' : F.tipo === 'lact' ? 'Pon al menos un lactato después del esfuerzo.' : F.tipo === 'umb' ? 'Pon el ritmo de al menos un umbral o una zona.' : F.tipo === 'smo2' ? 'Pon el SmO2 basal y el mínimo.' : F.tipo === 'vam' ? 'Pon la duración y la distancia.' : 'Faltan los tiempos o las marcas.';
  if (F.tipo === 'compe' && !R.final && !R.T.length) return 'Pon la marca o los parciales.';
  if (F.tipo === 'compe' && String(F.d.mobj || '').trim() && !tiempo(F.d.mobj)) return 'La marca objetivo no se entiende: escríbela como 54,50.';
  // en un salto, d.vid no es un enlace: son los datos que manda «Altura de salto»
  if (typeof F.d.vid !== 'object' && String(F.d.vid || '').trim() && !/^https:\/\/[^\s"'<>]+$/.test(String(F.d.vid).trim())) return 'El enlace del vídeo tiene que empezar por https:// y no llevar espacios.';
  if (F.tipo === 'iso' && !num(F.d.peso)) return 'Pon tu peso: sin él no sale tu fuerza relativa.';
  return null;
}
function limpia(F) {   // registro listo para guardar
  if (F.tipo === 'ref') return limpiaRef(F);
  const d = JSON.parse(JSON.stringify(F.d || {}));
  if (Array.isArray(d.filas)) d.filas = d.filas.filter(f => f && Object.values(f).some(v => String(v || '').trim()));
  const o = { id: F.id || ('t' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)), sec: (TT[F.tipo] || {}).sec, tipo: F.tipo, dia: F.dia, d, obs: String(F.obs || '').trim().slice(0, 2000), arch: (F.arch || []).slice(0, 10) };
  // el tiempo guardado sigue si no cambian el día, la hora ni el lugar (si cambian, la app del entrenador lo vuelve a pedir)
  const m = F.meteo;
  if (m && typeof m === 'object' && conMeteo(F.tipo) && m.dia === F.dia && String(m.qh || '') === String(d.hora || '') && String(m.ql || '') === String(d.lugar || '')) o.meteo = JSON.parse(JSON.stringify(m));
  return o;
}
function desde(it) { const F = { id: it.id, sec: it.sec, tipo: it.tipo, dia: it.dia, d: JSON.parse(JSON.stringify(it.d || {})), obs: it.obs || '', arch: (it.arch || []).slice() }; if (it.meteo && typeof it.meteo === 'object') F.meteo = JSON.parse(JSON.stringify(it.meteo)); return F; }
function resumen(it) { const R = C(it); return R.titulo + ' · ' + R.marca + (R.sub && R.sub !== R.titulo ? ' · ' + R.sub : ''); }
const CSS = '.ts-fle{vertical-align:-2px;margin-left:2px}.ts-met .ts-fuente a{color:var(--pri);font-weight:700}.ts-que{font-size:13px;line-height:1.45}.ts-que summary{cursor:pointer;color:var(--pri);font-weight:800;min-height:32px;display:flex;align-items:center}.ts-que p{margin:4px 0 0}.ts-semb{display:flex;flex-direction:column;gap:4px;border-top:1px solid var(--line);padding-top:8px}.ts-semh{display:flex;align-items:center;gap:8px;justify-content:space-between;font-size:14px}.ts-semc{color:#fff;font-size:12px;font-weight:800;border-radius:999px;padding:3px 10px;white-space:nowrap}.ts-semp{padding:2px 8px;font-size:11.5px}.ts-fuente{margin:0;font-size:11.5px;color:var(--mut);line-height:1.4}.ts-rec{margin:0;font-size:13px;line-height:1.45;background:var(--chip);border-radius:10px;padding:8px 10px}.ts-tab span .ts-pt{vertical-align:middle}.ts-leyz{flex-wrap:wrap;gap:10px}.ts-leyz span{display:inline-flex;align-items:center;gap:4px}.ts-leyz i{width:10px;height:10px;border-radius:3px;display:inline-block}.ts-umb b small{display:block;font-size:11px;color:var(--mut);font-weight:600}.ts-tab b .ts-semc{display:inline-block}'
  + '.ts-cmpq{display:flex;flex-direction:column;gap:4px;font-size:13px}.ts-cmpq>span{display:flex;align-items:center;gap:8px}.ts-cmpq i{width:12px;height:12px;border-radius:3px;flex:none}.ts-ca{color:#2f5fd0}.ts-cb{color:#c2410c}.ts-cmp .ts-add{margin-top:2px}.ts-t6c div{grid-template-columns:1.3fr repeat(5,1fr)}.ts-t4.ts-t6c div{grid-template-columns:1.3fr 1fr 1fr 1fr}.ts-t6c span{white-space:nowrap}'
  + '.ts-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:var(--chip);border-radius:12px;padding:4px}.ts-seg button{min-height:42px;border:0;border-radius:9px;background:transparent;color:var(--mut);font-size:14px;font-weight:800;cursor:pointer}.ts-seg button[aria-pressed=true]{background:var(--card);color:var(--ink);box-shadow:0 1px 3px rgba(29,35,48,.18)}'
  + '.ts-pills{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.ts-pills::-webkit-scrollbar{display:none}.ts-pills button{flex:none;min-height:40px;padding:0 14px;border-radius:999px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;border:1px solid var(--line);background:var(--card);color:var(--ink)}.ts-pills button[aria-pressed=true]{background:#1d2330;color:#fff;border-color:#1d2330}'
  + '.ts-card{background:var(--card);border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 1px 2px rgba(29,35,48,.06)}.ts-card h3{margin:0;font-size:16px;font-weight:800;line-height:1.3;flex:1}.ts-ch{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ts-fe{font-size:12px;font-weight:700;color:var(--mut)}'
  + '.ts-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:6px}.ts-kpis div{background:var(--chip);border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:1px}.ts-kpis span{font-size:12px;color:var(--mut);font-weight:700}.ts-kpis b{font-size:18px;font-weight:800;font-variant-numeric:tabular-nums}.ts-kpis small{font-size:11px;color:var(--mut)}'
  + '.ts-svg{width:100%;height:auto;display:block;color:var(--ink)}.ts-ley{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--mut);margin:0}.ts-nota{margin:0;font-size:13px;line-height:1.45;color:var(--ink)}.ts-sub{margin:0;font-size:13px;color:var(--mut)}.ts-vacio{margin:0;color:var(--mut);font-size:14px}.ts-st{margin:4px 0 0;font-weight:800;font-size:14px}'
  + '.ts-fila{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);padding:10px 2px;cursor:pointer;color:var(--ink)}.ts-card h3+.ts-fila{border-top:0}.ts-fi{flex:1;display:flex;flex-direction:column;gap:1px}.ts-fi b{font-size:15px}.ts-fi small,.ts-fd small{font-size:12px;color:var(--mut)}.ts-fd{display:flex;flex-direction:column;align-items:flex-end;gap:2px;text-align:right}.ts-fd b{font-size:16px;font-variant-numeric:tabular-nums}'
  + '.ts-chip{font-size:11.5px;font-weight:800;border-radius:6px;padding:2px 7px;white-space:nowrap}.ts-p{background:#fff4d6;color:#7a4b00}.ts-r{background:#fee2e2;color:#b91c1c}.ts-ok{background:#dcfce7;color:#15803d}'
  + '.ts-aviso{background:#fff4d6;color:#5c3d00;border-radius:12px;padding:10px 12px;font-size:13px;font-weight:600;line-height:1.4}.ts-aviso.ts-ro{background:#fee2e2;color:#991b1b}.ts-aviso .ts-lnk{padding:0;min-height:0;color:inherit;text-decoration:underline}'
  + '.ts-acc{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between}.ts-acc:empty{display:none}.ts-acc3{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px}.ts-dos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.ts-tres{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.ts-adds{display:flex;flex-direction:column;gap:8px}'
  + '.ts-add{min-height:46px;border:1px dashed #9db5ee;border-radius:12px;background:var(--card);color:var(--pri);font-weight:800;font-size:14px;cursor:pointer;padding:0 12px}.ts-lnk{background:none;border:0;color:var(--pri);font-weight:700;font-size:14px;padding:6px 0;cursor:pointer;min-height:36px;text-align:left}'
  + '.ts-btn{min-height:46px;border:0;border-radius:12px;background:var(--pri);color:#fff;font-weight:800;font-size:14px;cursor:pointer;padding:0 12px}.ts-btn.ts-sec{background:var(--card);color:var(--ink);border:1px solid var(--line)}.ts-btn.ts-ok{background:#16a34a}.ts-abre{all:unset;display:flex;flex-direction:column;gap:10px;cursor:pointer}.ts-abre:focus-visible,.ts-fila:focus-visible,.ts-op:focus-visible,.ts-add:focus-visible,.ts-lnk:focus-visible,.ts-btn:focus-visible,.ts-seg button:focus-visible,.ts-pills button:focus-visible{outline:3px solid #93b4ff;outline-offset:2px}'
  + '.ts-tab{display:flex;flex-direction:column;font-size:13px}.ts-tab div{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:6px;padding:6px 0;border-top:1px solid var(--line);align-items:center}.ts-tab div:first-child{border-top:0}.ts-tab span{color:var(--mut);font-weight:700}.ts-tab b{font-variant-numeric:tabular-nums;text-align:right}.ts-t3 div{grid-template-columns:1.2fr 1fr 1fr}\n.ts-t2 div{grid-template-columns:2fr 1fr}.ts-t4 div{grid-template-columns:1.3fr 1fr 1fr 1fr}.ts-t4b div{grid-template-columns:1fr .9fr .9fr 1.7fr}.ts-t4b .ts-semc{white-space:normal}.ts-t5 div{grid-template-columns:1.6fr repeat(4,1fr);font-size:12px}.ts-t6 div{grid-template-columns:1fr repeat(5,1fr);font-size:12px}'
  + '.ts-iso{display:flex;flex-direction:column;gap:8px}.ts-isof{display:grid;grid-template-columns:30px 1fr auto;gap:2px 8px;align-items:center;font-size:12px;font-weight:700;color:var(--mut)}.ts-isof b{color:var(--ink);font-size:14px;font-variant-numeric:tabular-nums}.ts-isof small{grid-column:2/4;font-size:11.5px}.ts-isob{position:relative;height:14px;background:var(--chip);border-radius:7px}.ts-isob i{display:block;height:100%;border-radius:7px}.ts-isob em{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink)}'
  + '.ts-sem{display:flex;flex-wrap:wrap;gap:10px;margin:0;font-size:13px;font-weight:700}.ts-sem span{display:flex;align-items:center;gap:5px}.ts-sem i{width:10px;height:10px;border-radius:3px;display:inline-block}'
  + '.ts-grupo{display:flex;flex-direction:column;gap:6px}.ts-gt{font-size:13px;font-weight:700;color:var(--mut)}.ts-ops{display:grid;gap:6px}.ts-ops2{grid-template-columns:1fr 1fr}.ts-ops3{grid-template-columns:repeat(3,1fr)}.ts-ops4{grid-template-columns:repeat(4,1fr)}.ts-ops5{grid-template-columns:repeat(5,1fr)}'
  + '.ts-op{min-height:44px;border-radius:12px;font-size:13.5px;font-weight:700;cursor:pointer;padding:0 4px;border:1px solid var(--line);background:var(--card);color:var(--ink)}.ts-op small{display:block;font-size:11.5px;font-weight:600;color:inherit;opacity:.8;line-height:1.2}#tsBd .ts-op{padding:6px 4px;line-height:1.25}.ts-op[aria-pressed=true]{border:2px solid var(--pri);background:#eef3ff;color:var(--pri)}'
  + '.ts-campo{display:flex;flex-direction:column;gap:4px;min-width:0;font-size:12.5px;font-weight:700;color:var(--mut)}.ts-campo input,.ts-campo select,.ts-campo textarea{min-width:0;max-width:100%;box-sizing:border-box}.ts-campo input[type=time],.ts-campo input[type=date]{-webkit-appearance:none;appearance:none;display:block;line-height:42px;height:44px}.ts-campo input::-webkit-date-and-time-value{text-align:left;margin:0}.ts-campo input,.ts-campo select,.ts-campo textarea{min-height:44px;border:1px solid var(--line);border-radius:10px;padding:0 10px;font-size:16px;background:var(--card);color:var(--ink);width:100%;font-family:inherit}.ts-campo textarea{padding:8px 10px;min-height:70px}.ts-ayuda{margin:0;font-size:12.5px;color:var(--mut)}.ts-det summary{font-weight:800;font-size:14px;cursor:pointer;min-height:36px}.ts-det{display:flex;flex-direction:column;gap:8px}.ts-det>*+*{margin-top:10px}.ts-filaf{border:1px solid var(--line);border-radius:12px;padding:8px;display:flex;flex-direction:column;gap:4px}.ts-top{display:flex}'
  + '.ts-seg2{grid-template-columns:1fr 1fr}.ts-pt{display:inline-block;width:8px;height:8px;border-radius:50%;flex:none}.ts-pills button{display:inline-flex;align-items:center;gap:6px}'
  + '.ts-calh{display:flex;align-items:center;gap:8px}.ts-calh span{flex:1;display:flex;flex-direction:column;align-items:center}.ts-calh b{font-size:16px;font-weight:800}.ts-calh small{font-size:12px;color:var(--mut)}'
  + '.ts-flecha{width:44px;height:44px;flex:none;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:22px;font-weight:800;cursor:pointer}.ts-flecha:disabled{opacity:.35;cursor:default}.ts-meses button b{color:var(--pri)}.ts-meses button[aria-pressed=true] b{color:inherit}'
  + '.ts-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}.ts-cs{font-size:11.5px;font-weight:700;color:var(--mut);text-align:center;padding:2px 0}'
  + '.ts-cd{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:46px;border:0;border-radius:10px;background:transparent;color:var(--mut);font-size:14px;font-weight:500;cursor:pointer;padding:0}.ts-cd b{font-weight:inherit}'
  + '.ts-cd.ts-con{background:var(--chip);color:var(--ink);font-weight:800}.ts-cd.ts-hoy{box-shadow:inset 0 0 0 1px var(--ink)}.ts-cd[aria-pressed=true]{background:#eef3ff;color:var(--pri);font-weight:800;box-shadow:inset 0 0 0 2px var(--pri)}.ts-pts{display:flex;gap:3px;height:6px}.ts-pts .ts-pt{width:6px;height:6px}'
  + '.ts-cd:focus-visible,.ts-flecha:focus-visible,.ts-gdb:focus-visible,.ts-rkf:focus-visible{outline:3px solid #93b4ff;outline-offset:2px}'
  + '.ts-gd{padding:0;gap:0}.ts-gdb{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;border:0;background:none;padding:10px 14px 10px 10px;color:var(--ink);text-align:left;cursor:pointer;font:inherit}'
  + '.ts-gdf{width:46px;flex:none;display:flex;flex-direction:column;align-items:center}.ts-gdf b{font-size:20px;font-weight:800;line-height:1}.ts-gdf small{font-size:11px;color:var(--mut);font-weight:700;text-transform:uppercase}'
  + '.ts-gdt{flex:1;display:flex;flex-direction:column;gap:3px;min-width:0}.ts-gdn{display:flex;align-items:center;gap:5px}.ts-gdn b{font-size:14px;font-weight:700;margin-left:2px}.ts-gdt small{font-size:12px;color:var(--mut)}.ts-gdc{font-size:13px;font-weight:800;color:var(--pri);flex:none}'
  + '.ts-gdx{display:flex;flex-direction:column;gap:10px;padding:10px 14px 14px;border-top:1px solid var(--line)}.ts-rk{display:flex;flex-direction:column;gap:2px}'
  + '.ts-rkf,.ts-rke{display:grid;grid-template-columns:20px minmax(72px,30%) 1fr 66px;gap:8px;align-items:center}.ts-rkf{width:100%;min-height:40px;border:0;background:none;padding:2px 0;color:var(--ink);text-align:left;cursor:pointer;font:inherit}'
  + '.ts-rkp{font-size:12px;font-weight:800;color:var(--mut);text-align:right}.ts-rkn{font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ts-rkn small{display:block;font-size:11px;color:#a16207;font-weight:700}'
  + '.ts-rkb{height:14px;background:var(--chip);border-radius:6px;overflow:hidden}.ts-rkb i{display:block;height:100%;background:#2f5fd0;border-radius:6px}.ts-rkb i.ts-rkg{background:#94a3b8}.ts-rkf b{font-size:13px;font-weight:800;text-align:right;white-space:nowrap}'
  + '.ts-rke{height:16px;font-size:11px;color:var(--mut);font-weight:600}.ts-rket{position:relative;height:16px}.ts-rket i{position:absolute;top:0;transform:translateX(-50%);white-space:nowrap;font-style:normal}'
  + '@media (prefers-color-scheme:dark){.ts-pills button[aria-pressed=true]{background:#e8ecf4;color:#111827;border-color:#e8ecf4}.ts-op[aria-pressed=true]{background:#1c2540}.ts-aviso{background:#3a2a0a;color:#fde68a}.ts-aviso.ts-ro{background:#3b1518;color:#fca5a5}.ts-p{background:#3a2a0a;color:#fde68a}.ts-cd[aria-pressed=true]{background:#1c2540}.ts-rkn small{color:#fde68a}}';
// Marcas del Cuantificador que salen de los tests validados (menos es mejor): {clave: {s, dia, id, tipo}} con la mejor de cada clave.
// 150/300/600 m → su tiempo; 30 m lanzado → su mejor 10 m; 20 m lanzado → la mitad (10 m equivalente); VAM → su ritmo por km;
// competiciones lisas de 60 a 800 m → la marca final. El 350 m y las vallas no tienen marca en el Cuantificador.
const UC_SER = { s150: 'm150', s300: 'm300', s600: 'm600' }, UC_COMP = { '60 m': 'm60', '100 m': 'm100', '150 m': 'm150', '200 m': 'm200', '300 m': 'm300', '400 m': 'm400', '600 m': 'm600', '800 m': 'm800' };
function marcasUC(L, desde) {
  const o = {};
  for (const it of L || []) {
    if (!it || it.est !== 'ok' || !it.dia || (desde && it.dia < desde)) continue;
    let R = null; try { R = C(it); } catch (e) { continue; }
    let k = null, s = null;
    if (UC_SER[it.tipo]) { k = UC_SER[it.tipo]; s = R.total; }
    else if (it.tipo === 'l30') { k = 'm10L'; s = R.mejor10; }
    else if (it.tipo === 'l20') { k = 'm10L'; s = R.mejor ? R.mejor / 2 : null; }
    else if (it.tipo === 'vam') { k = 'm1000'; s = R.vam ? 1000 / R.vam : null; }
    else if (it.tipo === 'compe') { k = UC_COMP[(it.d || {}).prueba] || null; s = R.final; }
    if (!k || !(s > 0) || !isFinite(s)) continue;
    s = Math.round(s * 100) / 100;
    if (!o[k] || s < o[k].s || (s === o[k].s && it.dia > o[k].dia)) o[k] = { s, dia: it.dia, id: it.id, tipo: it.tipo };
  }
  return o;
}
G.TS = { BDN, bdNiveles, Z: { ZRSIM, ZRSI, ZTC, ZASIM, HORIZ, V1RM }, mejorDe, puntos, etV, TRAMOS, SERIES, VALLAS, propIso, ISO_EJ, desdeIA, rumbo, flecha, densidad, enRecta, windy, meteoCorto, meteoHTML, conMeteo, OMET, mssDe, perfilSalto, sfvOpt, hSalto, potDe, nivel, EXPL, TT, SEC, ORDEN, calc: C, clave, grupo: histGrupo, navG, marcasUC, vista, detalle, informe, nav, form, clic, input, valida, limpia, desde, resumen, nuevoD, CSS, tiempo, fT, fDia, fDiaL, perfilFV, barras, linea, chipEst, serie, curva, compara, nuevaRef, refDesde, NC, ncRefs, ncK, ncNivel, ncTipo, ncRitmo, refSx, PRUEBAS, PRUEBAS_REF, VALLAS_P, esVallas, AF, afBanda, afFranja, afFr, afRefs, afEquiv, afSxDe, hNom };
})(typeof window !== 'undefined' ? window : globalThis);
