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
  l30: { sec: 'carrera', n: '30 m lanzado' }, l20: { sec: 'carrera', n: '20 m lanzado' }, p30: { sec: 'carrera', n: '30 m parado' }, c30: { sec: 'carrera', n: '30 m con carga' },
  salto: { sec: 'fuerza', n: 'Salto vertical' }, horiz: { sec: 'fuerza', n: 'Saltos horizontales' }, iso: { sec: 'fuerza', n: 'Isometría' }, pesas: { sec: 'fuerza', n: 'Pesas' },
  compe: { sec: 'compe', n: 'Competición' }
};
const ORDEN = { carrera: ['vam', 's150', 's300', 's350', 's600', 'l30', 'l20', 'p30', 'c30'], fuerza: ['salto', 'horiz', 'iso', 'pesas'], compe: ['compe'] };
const SUP = ['Pista', 'Otra superficie'], SIS = ['Freelap', 'Vídeo', 'Fotocélulas', 'Cronómetro'];
const SALTOS = ['SJ', 'CMJ', 'AK', 'DJ'], MODS = ['Bilateral', 'Izquierda', 'Derecha'], CARGAS = ['0', '25', '50', '75', '100'], CAIDAS = ['20', '40', '60', '80'];
const HORIZ = [['pp', 'Pie parado'], ['bi', 'Bicuple izq.'], ['bd', 'Bicuple der.'], ['tr', 'Triple'], ['trl', 'Triple lanzado'], ['pe', 'Penta'], ['pel', 'Penta lanzado'], ['de', 'Décuple'], ['del', 'Décuple lanzado']];
// isometrías: objetivo en × tu peso (los KPI de la hoja «2. TEST DE FUERZA»); sin objetivo, sin semáforo
const ISO = [['tob', 'Tobillo · iso-push de carrera', 3.25], ['rod', 'Rodilla · iso-push de carrera', 4.5], ['cad', 'Cadera · iso-push de carrera', 0.68], ['flex', 'Flexión de rodilla (supino)', 0.55],
  ['isq', 'Isquios 90/20 a una pierna', 0.67], ['abd', 'Abducción de cadera 90°', 0.78], ['add', 'Aducción de cadera 90°', 0.66], ['ri', 'Rotación interna de cadera', 0.25], ['re', 'Rotación externa de cadera', 0.26],
  ['p90', 'Prensa 90°', null], ['p120', 'Prensa 120°', null]];
const ISO_N = Object.fromEntries(ISO.map(x => [x[0], x[1]])), ISO_O = Object.fromEntries(ISO.map(x => [x[0], x[2]]));
const SEM = [[100, 'Excelente', '#2563eb'], [85, 'Bueno', '#16a34a'], [65, 'Normal', '#eab308'], [0, 'Por debajo', '#dc2626']];
const semDe = p => SEM.find(x => p >= x[0]) || SEM[3];
const EJ = ['Sentadilla', 'Media sentadilla', 'Cargada', 'Arrancada', 'Press banca', 'Dominadas', 'Hip thrust', 'Peso muerto'];
const PRUEBAS = ['60 m', '100 m', '200 m', '400 m', '800 m', '400 m vallas'];
const TRAMOS = { '60 m': [10, 20], '100 m': [10, 20, 50], '200 m': [50, 100], '400 m': [50, 100], '800 m': [100, 200, 400] };
const VALLAS = ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'H7', 'H8', 'H9', 'H10', 'Meta'];
const VALLA_M = [45, 80, 115, 150, 185, 220, 255, 290, 325, 360, 400];
const distDe = p => parseInt(p, 10) || 0;
function puntos(d) {   // distancias de los acumulados de una competición
  if (d.prueba === '400 m vallas') return VALLA_M.slice();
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
    R.nombre = d.s + (d.mod && d.mod !== 'Bilateral' ? ' ' + d.mod.toLowerCase() : '') + (d.s === 'CMJ' && d.carga && d.carga !== '0' ? ' con ' + d.carga + ' %' : '') + (dj ? ' ' + (d.caida || 20) + ' cm' : '');
    R.marca = R.h ? n(R.h, 1) + ' cm' : '—';
    R.sub = R.nombre + (R.rsi ? ' · RSI ' + n(R.rsi, 2) : '');
    M('salto:' + d.s + ':' + (d.mod || 'Bilateral') + ':' + (d.s === 'CMJ' ? d.carga || '0' : '0') + ':' + (dj ? d.caida || '20' : ''), R.nombre, R.h, 'max', x => n(x, 1) + ' cm');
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
    if (L && L.b < 0) { R.lv = L; R.est = [1, 0.85, 0.5].map(v => ({ v, kg: Math.round((v - L.a) / L.b / 2.5) * 2.5 })).filter(x => x.kg > 0); }
    R.marca = R.max != null ? n(R.max, 1) + ' kg' : '—';
    R.sub = (d.ej || '') + (F.length ? ' · ' + F.length + (F.length === 1 ? ' carga' : ' cargas') : '');
    M('pesas:' + d.ej, d.ej, R.max, 'max', x => n(x, 1) + ' kg');
  } else if (tipo === 'compe') {
    const P = puntos(d), acu = P.map((_, i) => tiempo((d.t || [])[i])), vallas = d.prueba === '400 m vallas';
    R.P = P; R.T = tramosDe(P, acu);
    R.T.forEach((x, i) => { const p = num((d.p || [])[P.indexOf(x.a)]); if (d.pasos && p > 0) { x.pasos = p; x.lon = (x.a - x.de) / p; x.frec = p / x.t; } });
    const vm = R.T.length ? Math.max(...R.T.map(x => x.v)) : null;
    R.T.forEach(x => { x.pct = vm ? x.v / vm * 100 : null; });
    R.final = tiempo(d.marca) || acu[acu.length - 1] || null;
    const rest = R.T.length > 2 ? R.T.slice(1) : R.T;
    if (rest.length >= 2) {
      R.mejor = rest.reduce((a, b) => b.v > a.v ? b : a); R.peor = rest.reduce((a, b) => b.v < a.v ? b : a);
      R.perd = (R.mejor.v - R.peor.v) / R.mejor.v * 100;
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
function barras(pts, o) {
  o = o || {};
  const vs = pts.map(p => p.v).filter(v => v != null && isFinite(v)); if (!vs.length) return '';
  const W = 340, H = o.alto || 150, pt = 20, pb = 24, pl = 30, fmt = o.fmt || (v => n(v, 2));
  const [lo, hi] = escala(o.linea != null ? vs.concat([o.linea]) : vs, o);
  const bw = (W - pl) / pts.length, y = v => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo));
  let s = '<svg class="ts-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.titulo || 'Gráfica') + '">';
  s += '<line x1="' + pl + '" x2="' + W + '" y1="' + y(lo) + '" y2="' + y(lo) + '" stroke="#9aa1ae"/>';
  s += '<text x="' + (pl - 4) + '" y="' + (y(lo) + 4) + '" font-size="10" text-anchor="end" fill="currentColor" opacity=".7">' + esc(lo === 0 ? '0' : o.fmtEje ? o.fmtEje(lo) : fmt(lo)) + '</text>';
  const corta = bw < 52 && pts.some(p => /–/.test(p.l || ''));
  pts.forEach((p, i) => {
    const cx = pl + i * bw + bw / 2;
    if (p.v != null && isFinite(p.v)) {
      const yy = Math.min(y(p.v), y(lo) - 2), w = Math.max(6, Math.min(46, bw * 0.62));
      s += '<rect x="' + (cx - w / 2) + '" y="' + yy + '" width="' + w + '" height="' + (y(lo) - yy) + '" rx="4" fill="' + (p.c || AZ) + '"/>';
      s += '<text x="' + cx + '" y="' + (yy - 5) + '" font-size="' + (bw < 30 ? 9.5 : 11.5) + '" font-weight="800" text-anchor="middle" fill="currentColor">' + esc(fmt(p.v)) + '</text>';
    }
    s += '<text x="' + cx + '" y="' + (H - 7) + '" font-size="' + (bw < 30 ? 9 : 10.5) + '" text-anchor="middle" fill="currentColor" opacity=".75">' + esc(corta ? String(p.l).split('–').pop() : p.l) + '</text>';
  });
  if (o.linea != null) { const yl = y(o.linea); s += '<line x1="' + pl + '" x2="' + W + '" y1="' + yl + '" y2="' + yl + '" stroke="currentColor" stroke-dasharray="4 4" stroke-width="1.3" opacity=".8"/>'; }
  return s + '</svg>' + (corta ? '<p class="ts-ley">Cada barra va hasta los metros de debajo.</p>' : '') + (o.linea != null && o.lineaTxt ? '<p class="ts-ley"><svg width="22" height="6" aria-hidden="true"><line x1="0" x2="22" y1="3" y2="3" stroke="currentColor" stroke-dasharray="4 4" stroke-width="1.5"/></svg>' + esc(o.lineaTxt) + '</p>' : '');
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

// ---------- piezas de HTML ----------
const chipEst = it => it.est === 'pend' ? '<span class="ts-chip ts-p">Pendiente</span>' : it.est === 'rech' ? '<span class="ts-chip ts-r">Rechazado</span>' : it.val && it.val.corr ? '<span class="ts-chip ts-ok">Corregido</span>' : '';
const kpi = (L) => '<div class="ts-kpis">' + L.filter(Boolean).map(([t, v, s]) => '<div><span>' + esc(t) + '</span><b>' + v + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</div>').join('') + '</div>';
const nota = t => '<p class="ts-nota">' + t + '</p>';
const fila = (it, extra) => { const R = C(it); return '<button class="ts-fila" data-act="tsv" data-arg="det:' + esc(it.id) + '"><span class="ts-fi"><b>' + esc(R.titulo) + '</b><small>' + esc(R.sub || '') + '</small></span><span class="ts-fd"><b>' + esc(R.marca) + '</b><small>' + esc(fDia(it.dia)) + '</small>' + chipEst(it) + (extra || '') + '</span></button>'; };
const btnAdd = (sec, tipo, t) => '<button class="ts-add" data-act="tsNuevo" data-arg="' + sec + ':' + (tipo || '') + '">+ ' + esc(t) + '</button>';
const verEvo = (key, k) => k > 1 ? '<button class="ts-lnk" data-act="tsv" data-arg="evo:' + esc(key) + '">Ver la evolución (' + k + ')</button>' : '';

// informe de un registro (lo que sale en su ficha y en la tarjeta de su apartado)
function informe(it, items, corto) {
  const R = C(it), d = it.d || {}, tipo = it.tipo;
  let o = '';
  if (tipo === 'vam') {
    o += kpi([['VAM', n(R.vam, 2) + ' m/s', n(R.kmh, 1) + ' km/h'], ['Ritmo', fT(R.ritmo, true), 'por km'], ['Test', n(num(d.dist)) + ' m', 'en ' + fT(tiempo(d.dur))]]);
    const L = ordena(items.filter(x => x.tipo === 'l30' && x.est !== 'rech' && C(x).mss));
    const mss = L.length ? C(L[L.length - 1]).mss : null;
    if (mss && R.vam) {
      o += barras([{ l: 'VAM', v: R.vam, c: '#eab308' }, { l: 'MSS', v: mss, c: '#16a34a' }, { l: 'Reserva', v: mss - R.vam, c: '#dc2626' }], { desde0: true, titulo: 'VAM, MSS y reserva' });
      o += nota('Reserva anaeróbica = MSS − VAM = <b>' + n(mss - R.vam, 2) + ' m/s</b> · MSS/VAM <b>' + n(mss / R.vam, 2) + '</b> (MSS del 30 m lanzado del ' + fDia(L[L.length - 1].dia) + ').');
    }
  } else if (SERIES[tipo]) {
    const [D, paso] = SERIES[tipo];
    if (R.T.length) {
      o += barras(R.T.map(x => ({ l: x.de + '–' + x.a, v: x.v, c: R.mejor && x === R.mejor ? '#16a34a' : AZ })), { titulo: 'Velocidad por tramo', fmt: v => n(v, 2) });
      o += nota('Velocidad en cada ' + paso + ' m (m/s). Verde: el mejor tramo.');
      o += kpi([['Tiempo', fT(R.total), D + ' m'], ['Vel. media', n(R.vmed, 2), 'm/s'], R.mejor ? ['Mejor tramo', n(R.mejor.v, 2), R.mejor.de + '–' + R.mejor.a + ' m'] : null, R.perd != null ? ['Pérdida final', n(R.perd, 1) + ' %', 'del mejor al último'] : null]);
      if (!corto) o += '<div class="ts-tab">' + R.T.map(x => '<div><span>' + x.de + '–' + x.a + '</span><b>' + n(x.t, 2) + ' s</b><span>' + n(x.v, 2) + ' m/s</span></div>').join('') + '</div>';
      if (R.ultMas != null && R.perd > 0.05) o += nota('Del mejor tramo al último pierdes un <b>' + n(R.perd, 1) + ' %</b>. El último tramo te cuesta <b>' + sg(R.ultMas, 2) + ' s</b> respecto al anterior.');
    } else o += kpi([['Tiempo', fT(R.total), D + ' m']]);
  } else if (tipo === 'l30') {
    o += barras(R.T.map(x => ({ l: x.de + '–' + x.a + ' m', v: x.v, c: x.t === R.mejor10 ? '#16a34a' : AZ })), { titulo: 'Velocidad en cada tramo de 10 m' });
    o += kpi([['Mejor 10 m', n(R.mejor10, 2) + ' s'], ['MSS', n(R.mss, 2) + ' m/s', 'velocidad máx.'], R.total ? ['30 m', n(R.total, 2) + ' s'] : null]);
    o += nota([d.sup, d.sis, d.int ? 'intento ' + d.int : ''].filter(Boolean).map(esc).join(' · '));
  } else if (tipo === 'l20') {
    o += kpi([['Mejor 20 m', n(R.mejor, 2) + ' s'], ['10 m equivalente', '≈ ' + n(R.eq10, 2) + ' s', '20 m ÷ 2'], ['Vel. máx.', '≈ ' + n(R.mss, 2) + ' m/s']]);
    if (R.ints && R.ints.length > 1) o += '<div class="ts-tab">' + R.ints.map((t, i) => '<div><span>Intento ' + (i + 1) + '</span><b>' + n(t, 2) + ' s</b></div>').join('') + '</div>';
    const L = ordena(items.filter(x => x.tipo === 'l30' && x.est !== 'rech' && C(x).mss));
    if (L.length && R.mss) o += nota('Tu último 30 m lanzado (' + fDia(L[L.length - 1].dia) + '): MSS ' + n(C(L[L.length - 1]).mss, 2) + ' m/s.');
    o += nota([d.sup, d.sis].filter(Boolean).map(esc).join(' · '));
  } else if (tipo === 'p30' || tipo === 'c30') {
    if (R.T.length) o += barras(R.T.map(x => ({ l: x.de + '–' + x.a, v: x.v })), { desde0: true, titulo: 'Velocidad en cada tramo de 5 m' });
    if (R.T.length) o += nota('Velocidad en cada tramo de 5 m (m/s). Acumulados: ' + (d.t || []).map(tiempo).filter(Boolean).map(t => n(t, 2)).join(' · ') + ' s');
    if (tipo === 'p30' && R.fv) {
      o += fvSvg(R.fv);
      o += kpi([['F0', n(R.fv.F0, 2), 'N/kg'], ['V0', n(R.fv.V0, 2), 'm/s'], ['Pmax', n(R.fv.Pmax, 1), 'W/kg'], ['RFmax', n(R.fv.RFmax, 1) + ' %'], ['DRF', R.fv.DRF != null ? sg(R.fv.DRF, 1) + ' %' : '—'], ['Mejor 5 m', n(R.mejor5, 2), 'm/s']]);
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
    o += kpi([['Mejor', n(R.h, 1) + ' cm', R.nombre], mj && mj.it !== it ? ['Tu mejor', n(mj.m.m, 1) + ' cm', fDia(mj.it.dia)] : null, R.rsi ? ['RSI', n(R.rsi, 2), 'contacto ' + n(R.tc) + ' ms'] : null]);
    const pl = d.pl || {}, PL = [['vd', 'Vel. despegue', 'm/s'], ['rsim', 'RSI-mod', ''], ['pot', 'Potencia pico', 'W/kg'], ['imp', 'Impulso conc.', 'N·s/kg'], ['asim', 'Asim. impulso', '%'], ['fe', 'Frenado exc.', 'N/s']].filter(([k]) => num(pl[k]) != null);
    if (PL.length) o += kpi(PL.map(([k, t, u]) => [t, n(num(pl[k]), 2), u]));
  } else if (tipo === 'horiz') {
    o += '<div class="ts-tab">' + HORIZ.filter(([k]) => R.v[k]).map(([k, nm]) => '<div><span>' + esc(nm) + '</span><b>' + n(R.v[k], 2) + ' m</b></div>').join('') + '</div>';
    if (R.pePorSalto) o += nota('En el penta haces <b>' + n(R.pePorSalto, 2) + ' m por salto</b>' + (R.v.pp ? ' (pie parado: ' + n(R.v.pp, 2) + ' m)' : '') + '.');
    if (R.peGana != null) o += nota('Con carrera previa saltas <b>' + sg(R.peGana, 2) + ' m</b> (' + sg(R.peGana / R.v.pe * 100) + ' %) en el penta.');
    if (R.v.bi && R.v.bd) o += nota('Bicuple: izquierda ' + n(R.v.bi, 2) + ' · derecha ' + n(R.v.bd, 2) + ' (asimetría ' + n(Math.abs(R.v.bi - R.v.bd) / Math.max(R.v.bi, R.v.bd) * 100, 1) + ' %).');
  } else if (tipo === 'iso') {
    o += isoBloque(R);
    if (!corto && (R.izq || R.der)) o += '<div class="ts-tab ts-t4"><div><span></span><b>Pico (N)</b><b>F 100 ms</b><b>Al 80 %</b></div>' + [['Izquierda', R.izq], ['Derecha', R.der]].filter(x => x[1]).map(([t, x]) => '<div><span>' + t + '</span><b>' + n(x.pico) + '</b><b>' + n(x.f100) + '</b><b>' + (x.t80 != null ? n(x.t80) + ' ms' : '—') + '</b></div>').join('') + '</div>';
  } else if (tipo === 'pesas') {
    if (R.lv) o += lvSvg(R);
    if (R.filas.length) o += '<div class="ts-tab ts-t4"><div><span>Carga</span><b>V. media</b><b>Pot. media</b><b>V. pico</b></div>' + R.filas.map(f => '<div><span>' + n(f.kg, 1) + ' kg' + (f.rep ? ' × ' + n(f.rep) : '') + '</span><b>' + (f.vm != null ? n(f.vm, 2) + ' m/s' : '—') + '</b><b>' + (f.pm != null ? n(f.pm) + ' W' : '—') + '</b><b>' + (f.vp != null ? n(f.vp, 2) : '—') + '</b></div>').join('') + '</div>';
    if (R.est && R.est.length) o += kpi(R.est.map(x => ['a ' + n(x.v, 2) + ' m/s', '≈ ' + n(x.kg, 1) + ' kg']));
    o += nota([d.mod, num(d.rec) ? 'recorrido ' + n(num(d.rec)) + ' cm' : ''].filter(Boolean).map(esc).join(' · ') || ' ');
  } else if (tipo === 'compe') o += compeInforme(it, corto);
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
function lvSvg(R) {
  const P = R.filas.filter(f => f.vm > 0), W = 340, H = 160, pl = 34, pb = 24, pt = 20;
  const kx = P.map(f => f.kg), vy = P.map(f => f.vm);
  const x0 = Math.min(...kx) * 0.9, x1 = Math.max(...kx) * 1.08, [y0, y1] = escala(vy, { suelo: 0 });
  const x = k => pl + (W - pl - 12) * (k - x0) / (x1 - x0), y = v => pt + (H - pt - pb) * (1 - (v - y0) / (y1 - y0));
  let s = '<svg class="ts-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Carga y velocidad">';
  s += '<line x1="' + pl + '" x2="' + W + '" y1="' + y(y0) + '" y2="' + y(y0) + '" stroke="#9aa1ae"/>';
  s += '<line x1="' + x(x0) + '" y1="' + y(R.lv.a + R.lv.b * x0) + '" x2="' + x(x1) + '" y2="' + y(R.lv.a + R.lv.b * x1) + '" stroke="' + AZ + '" stroke-width="2.5" opacity=".6"/>';
  P.forEach(f => { s += '<circle cx="' + x(f.kg) + '" cy="' + y(f.vm) + '" r="5.5" fill="' + AZ + '"/><text x="' + x(f.kg) + '" y="' + (y(f.vm) - 9) + '" font-size="11" font-weight="800" text-anchor="middle" fill="currentColor">' + n(f.vm, 2) + '</text><text x="' + x(f.kg) + '" y="' + (H - 7) + '" font-size="10" text-anchor="middle" fill="currentColor" opacity=".75">' + n(f.kg, 1) + ' kg</text>'; });
  s += '<text x="' + (pl - 4) + '" y="' + (y(y0) + 4) + '" font-size="10" text-anchor="end" fill="currentColor" opacity=".7">' + n(y0, 1) + '</text>';
  return s + '</svg>' + nota('Velocidad media (m/s) con cada carga. La recta es tu perfil carga–velocidad.');
}
function compeInforme(it, corto) {
  const R = C(it), d = it.d || {}, vallas = d.prueba === '400 m vallas';
  let o = kpi([['Marca', R.marca, d.viento ? 'viento ' + d.viento : ''], d.puesto ? ['Puesto', esc(d.puesto) + '.º', d.calle ? 'calle ' + d.calle : ''] : null, R.perd != null ? ['Pérdida', n(R.perd, 1) + ' %', 'del mejor al peor tramo'] : null]);
  if (!R.T.length) return o + nota('Sin parciales: con ellos sale la velocidad de cada tramo.');
  if (vallas) {
    const T = R.T.slice(1);
    o += barras(R.T.map((x, i) => ({ l: i === 0 ? 'H1' : i === R.T.length - 1 ? 'Meta' : 'H' + (i + 1), v: x.t, c: x.pasos ? ['#16a34a', '#2f5fd0', '#7c3aed', '#f97316'][Math.max(0, Math.min(3, Math.round(x.pasos) - 14 - 1))] : AZ })), { titulo: 'Tiempo hasta cada valla', fmt: v => n(v, 2), suelo: 0 });
    o += nota('Segundos de valla a valla (el primero, de la salida a la H1).' + (T.length >= 2 ? ' De la H1–H2 a la última pasas de <b>' + n(T[0].t, 2) + ' s</b> a <b>' + n(T[T.length - 1].t, 2) + ' s</b>.' : ''));
    if ((d.at || []).some(Boolean) || R.T.some(x => x.pasos)) o += '<div class="ts-tab ts-t3"><div><span>Valla</span><b>Pasos</b><b>Pierna</b></div>' + VALLAS.map((h, i) => { const x = R.T.find(t => t.a === VALLA_M[i]); return (x && x.pasos) || (d.at || [])[i] ? '<div><span>' + h + '</span><b>' + (x && x.pasos ? n(x.pasos) : '—') + '</b><b>' + esc((d.at || [])[i] || '—') + '</b></div>' : ''; }).join('') + '</div>' + nota('I = izquierda · D = derecha.');
    return o;
  }
  o += barras(R.T.map(x => ({ l: x.de + '–' + x.a, v: x.v, c: x === R.mejor ? '#16a34a' : x === R.peor ? '#dc2626' : AZ })), { titulo: 'Velocidad por tramo', fmt: v => n(v, 2) });
  o += nota('m/s en cada tramo. Verde: el mejor; rojo: el peor (sin contar el primero, que es de aceleración).');
  if (R.mejor && R.peor) o += kpi([['Mejor · ' + R.mejor.de + '–' + R.mejor.a, n(R.mejor.t, 2) + ' s', n(R.mejor.v, 2) + ' m/s'], ['Peor · ' + R.peor.de + '–' + R.peor.a, n(R.peor.t, 2) + ' s', n(R.peor.v, 2) + ' m/s']]);
  if (R.cFrec != null) o += nota('Al final pierdes ' + (Math.abs(R.cFrec) > Math.abs(R.cLon) ? 'más <b>frecuencia</b> (' + sg(R.cFrec, 1) + ' %) que <b>amplitud</b> (' + sg(R.cLon, 1) + ' %)' : 'más <b>amplitud</b> (' + sg(R.cLon, 1) + ' %) que <b>frecuencia</b> (' + sg(R.cFrec, 1) + ' %)') + ', respecto al tramo ' + R.T[1].de + '–' + R.T[1].a + ' m.');
  if (!corto) {
    const conP = R.T.some(x => x.pasos);
    o += '<div class="ts-tab ' + (conP ? 'ts-t6' : 'ts-t4') + '"><div><span>Hasta</span><b>s</b><b>m/s</b><b>% máx</b>' + (conP ? '<b>pasos</b><b>long.</b>' : '') + '</div>' + R.T.map(x => '<div><span>' + x.a + ' m</span><b>' + n(x.t, 2) + '</b><b>' + n(x.v, 2) + '</b><b>' + n(x.pct, 1) + '</b>' + (conP ? '<b>' + (x.pasos ? n(x.pasos) : '—') + '</b><b>' + (x.lon ? n(x.lon, 2) : '—') + '</b>' : '') + '</div>').join('') + '</div>';
    if (R.B) o += '<p class="ts-st">Por bloques de 100 m</p>' + barras(R.B.map(b => ({ l: b.n, v: b.t })), { fmt: v => n(v, 2), titulo: 'Tiempo de cada 100 m' }) + nota('Segundos de cada 100 m' + (R.B[0].pct != null ? ' · en % de tu marca: ' + R.B.map(b => n(b.pct, 1) + ' %').join(' · ') : '') + '.');
  }
  return o;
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
const hNom = x => { const i = VALLA_M.indexOf(x); return x === 0 ? 'Salida' : i >= 0 ? VALLAS[i] : x + ' m'; };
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
const refSub = (r, at, opts) => [r.aid ? (at ? 'Tuya' : opts && opts.nomAt ? 'De ' + opts.nomAt : 'Para una sola persona') : 'Del grupo', r.src, r.dia ? fDia(r.dia) : ''].filter(Boolean).join(' · ');
function cmpCard(it, items, opts, V) {
  const d = it.d || {}, pr = d.prueba || '', vallas = pr === '400 m vallas', at = opts.quien === 'at';
  const otras = ordena(items.filter(x => x.tipo === 'compe' && x.id !== it.id && x.est !== 'rech' && (x.d || {}).prueba === pr && curva(x.d || {}).fin)).reverse().slice(0, 12);
  const refs = (opts.refs || []).filter(r => r && r.prueba === pr).sort((a, b) => (a.aid ? 1 : 0) - (b.aid ? 1 : 0) || String(a.n || '').localeCompare(String(b.n || ''), 'es'));
  const sel = String((V && V.cmp) || ''), k = sel.slice(0, 2), id = sel.slice(2);
  const otro = k === 'c:' ? items.find(x => x.id === id && x.id !== it.id && x.tipo === 'compe' && (x.d || {}).prueba === pr) : k === 'r:' ? refs.find(r => r.id === id) : null;
  let o = '<div class="ts-card ts-cmp" id="tsCmp"><div class="ts-ch"><h3>Comparar con otra carrera</h3>' + (otro ? '<button class="ts-lnk" data-act="tsv" data-arg="cmp:">Cambiar</button>' : '') + '</div>';
  if (!otro) {
    o += '<p class="ts-sub">' + (at ? 'En qué tramo gastas más parte de tu tiempo que en otra carrera: otra tuya, una final, un rival…' : 'En qué tramo gasta más parte de su tiempo que en otra carrera: otra suya, una final, un rival…') + '</p>';
    if (otras.length) o += '<p class="ts-st">' + (at ? 'Tus' : 'Sus') + ' otras competiciones de ' + esc(pr) + '</p>' + otras.map(x => { const dd = x.d || {}; return '<button class="ts-fila" data-act="tsv" data-arg="cmp:c:' + esc(x.id) + '"><span class="ts-fi"><b>' + esc(fDiaL(x.dia)) + '</b><small>' + esc([dd.compe, dd.ronda].filter(Boolean).join(' · ') || pr) + '</small></span><span class="ts-fd"><b>' + esc(C(x).marca) + '</b></span></button>'; }).join('');
    if (refs.length) o += '<p class="ts-st">Carreras de referencia de ' + esc(pr) + '</p>' + refs.map(r => '<button class="ts-fila" data-act="tsv" data-arg="cmp:r:' + esc(r.id) + '"><span class="ts-fi"><b>' + esc(r.n) + '</b><small>' + esc(refSub(r, at, opts)) + '</small></span><span class="ts-fd"><b>' + esc(fT(curva(r).fin)) + '</b></span></button>').join('');
    if (!otras.length && !refs.length) o += '<p class="ts-vacio">Aún no hay otra carrera de ' + esc(pr) + ' para comparar.</p>';
    if (opts.refPuede) o += '<button class="ts-add" data-act="tsRefNueva" data-arg="' + esc(pr + '|' + (d.tramo || '')) + '">+ Añadir una carrera de referencia</button>';
    else if (opts.refAviso) o += '<p class="ts-ayuda">' + esc(opts.refAviso) + '</p>';
    return o + '</div>';
  }
  const esRef = k === 'r:', X = compara(d, esRef ? otro : otro.d || {});
  const nomB = esRef ? otro.n : (at ? 'Tu ' : 'Su ') + pr + ' del ' + fDiaL(otro.dia);
  o += '<div class="ts-cmpq"><span><i style="background:' + AZ + '"></i><span>Esta carrera · <b>' + esc(fT(X.A.fin)) + '</b></span></span><span><i style="background:' + NA + '"></i><span>' + esc(nomB) + ' · <b>' + esc(fT(X.B.fin)) + '</b></span></span></div>';
  if (esRef) o += '<p class="ts-sub">' + esc(refSub(otro, at, opts)) + (otro.pn ? ' · la metió ' + esc(otro.pn) : '') + '</p>';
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
  if (esRef && opts.refEdita && opts.refEdita(otro)) o += '<div class="ts-dos"><button class="ts-btn ts-sec" data-act="tsRefBorrar" data-arg="' + esc(otro.id) + '">Borrar la referencia</button><button class="ts-btn" data-act="tsRefEditar" data-arg="' + esc(otro.id) + '">Cambiar</button></div>';
  return o + '</div>';
}
// formulario de una carrera de referencia: F = {tipo: 'ref', id?, dia, d: {n, prueba, tramo, marca, t, src, aid}}
function formRef(F, opts) {
  const d = F.d || (F.d = {}), vallas = d.prueba === '400 m vallas', P = puntos(d);
  let o = '';
  if (opts.para && opts.para.length > 1) o += grupo('¿Para quién?', ops('aid', opts.para, d.aid || '', 'ts-ops2'));
  o += '<label class="ts-campo">Nombre<input data-tk="n" inputmode="text" maxlength="80" value="' + esc(d.n || '') + '" placeholder="Final del Mundial · 1.º"></label>';
  o += grupo('Prueba', ops('prueba', PRUEBAS, d.prueba, 'ts-ops3'));
  o += grupo('La carrera', campo(F, 'marca', 'Marca', vallas ? '47,50' : '44,20', 'text') + '<label class="ts-campo">Fecha · opcional<input type="date" data-tf="dia" value="' + esc(F.dia || '') + '" max="' + esc(opts.hoy || '') + '"></label>', 'ts-dos');
  if (!vallas) o += grupo('Parciales cada', ops('tramo', (TRAMOS[d.prueba] || []).map(x => [x, x + ' m']), d.tramo, 'ts-ops3'));
  o += grupo(vallas ? 'Tiempo acumulado en cada valla (s)' : 'Tiempo acumulado (s)', P.map((x, i) => campo(F, 't.' + i, vallas ? VALLAS[i] : x + ' m', '', 'text')).join(''), 'ts-tres');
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
    tramo: d.prueba === '400 m vallas' ? 0 : +d.tramo || (TRAMOS[d.prueba] || [0])[0], marca: String(d.marca || '').trim().slice(0, 12), t, dia: /^\d{4}-\d{2}-\d{2}$/.test(F.dia || '') ? F.dia : '', src: String(d.src || '').trim().slice(0, 120) };
}
function nuevaRef(prueba, tramo, aid) {
  const pr = PRUEBAS.indexOf(prueba) >= 0 ? prueba : '400 m', L = TRAMOS[pr] || [0], tr = L.indexOf(+tramo) >= 0 ? +tramo : L[0];
  return { tipo: 'ref', dia: '', d: { n: '', prueba: pr, tramo: pr === '400 m vallas' ? 0 : tr, marca: '', t: [], src: '', aid: aid || '' } };
}
const refDesde = r => ({ tipo: 'ref', id: r.id, dia: r.dia || '', d: { n: r.n || '', prueba: r.prueba, tramo: r.tramo, marca: r.marca || '', t: (r.t || []).slice(), src: r.src || '', aid: r.aid || '' } });

// ---------- vistas ----------
// V = {sec, sub, det, evo, hist, filtro}; opts = {quien: 'at'|'ent', puede: true}
const SUBS = { carrera: [['resumen', 'Resumen'], ['vel', 'Velocidad'], ['series', '150 · 300 · 600'], ['vam', 'VAM']], fuerza: [['resumen', 'Resumen'], ['saltos', 'Saltos'], ['iso', 'Isometría'], ['horiz', 'Horizontales'], ['pesas', 'Pesas']], compe: [] };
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
  const card = (tit, it, add, key, extra) => '<div class="ts-card"><div class="ts-ch"><h3>' + esc(tit) + '</h3>' + (it ? '<span class="ts-fe">' + fDia(it.dia) + '</span>' + chipEst(it) : '') + '</div>'
    + (it ? '<button class="ts-abre" data-act="tsv" data-arg="det:' + esc(it.id) + '" aria-label="Abrir ' + esc(tit) + '">' + informe(it, items, true) + '</button>' : '<p class="ts-vacio">Aún no tienes registros.</p>') + (extra || '')
    + '<div class="ts-acc">' + (it && key ? verEvo(key, serie(items, key).length) : '') + (opts.puede !== false && add ? btnAdd(sec, add, 'Añadir') : '') + '</div></div>';
  if (sec === 'carrera') {
    if (sub === 'resumen') {
      const v = ult('vam'), l = ult('l30') || ult('l20'), Rv = v && C(v), Rl = l && C(l);
      o += '<div class="ts-card"><h3>Tu perfil de velocidad</h3>' + kpi([['VAM', Rv && Rv.vam ? n(Rv.vam, 2) + ' m/s' : '—', Rv && Rv.kmh ? n(Rv.kmh, 1) + ' km/h' : ''], ['MSS', Rl && Rl.mss ? (l.tipo === 'l20' ? '≈ ' : '') + n(Rl.mss, 2) + ' m/s' : '—', 'velocidad máx.'], ['Reserva', Rv && Rv.vam && Rl && Rl.mss ? n(Rl.mss - Rv.vam, 2) + ' m/s' : '—', 'MSS − VAM']]) + '</div>';
      const L = ORDEN.carrera.map(ult).filter(Boolean);
      o += '<div class="ts-card"><h3>Tus últimas marcas</h3>' + (L.length ? L.map(it => fila(it)).join('') : '<p class="ts-vacio">Aún no tienes tests de carrera.</p>') + '</div>';
      if (opts.puede !== false) o += '<div class="ts-adds">' + btnAdd('carrera', 'l30', 'Añadir un test de velocidad') + btnAdd('carrera', 's300', 'Añadir un 150, 300, 350 o 600') + btnAdd('carrera', 'vam', 'Añadir un test de VAM') + '</div>';
    } else if (sub === 'vel') {
      o += card('30 m lanzado', ult('l30'), 'l30', 'l30') + card('20 m lanzado', ult('l20'), 'l20', 'l20') + card('30 m parado · perfil fuerza–velocidad', ult('p30'), 'p30', 'p30') + card('30 m con carga', ult('c30'), 'c30', 'c30');
    } else if (sub === 'series') {
      o += ['s150', 's300', 's350', 's600'].map(t => card(TT[t].n, ult(t), t, t)).join('');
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
        o += '</div>';
      }
      const cc = ['0', '25', '50', '75', '100'].map(c => Object.values(U).find(it => it.d.s === 'CMJ' && it.d.mod === 'Bilateral' && (it.d.carga || '0') === c)).filter(Boolean);
      if (cc.length >= 2) o += '<div class="ts-card"><h3>CMJ con carga</h3>' + linea(cc.map(it => ({ l: (it.d.carga || '0') + ' %', v: C(it).h })), { fmt: v => n(v, 1), titulo: 'CMJ con carga', suelo: 0 }) + nota('Altura (cm) según la carga, en % de tu peso.') + '</div>';
      const uni = ['CMJ', 'DJ', 'SJ'].map(s => ['Izquierda', 'Derecha'].map(m => Object.values(U).find(it => it.d.s === s && it.d.mod === m))).filter(p => p[0] && p[1]);
      uni.forEach(([a, b]) => { const ha = C(a).h, hb = C(b).h; o += '<div class="ts-card"><h3>' + esc(a.d.s) + ' a una pierna</h3>' + barras([{ l: 'Izquierda', v: ha }, { l: 'Derecha', v: hb }], { fmt: v => n(v, 1), suelo: 0 }) + nota('Asimetría <b>' + n(Math.abs(ha - hb) / Math.max(ha, hb) * 100, 1) + ' %</b>' + (Math.abs(ha - hb) / Math.max(ha, hb) * 100 > 15 ? ': por encima del 15 %, a revisar.' : '.')) + '</div>'; });
      o += '<div class="ts-card"><h3>Todos tus saltos</h3>' + (Object.keys(U).length ? Object.entries(U).map(([k, it]) => fila(it, '')).join('') : '<p class="ts-vacio">Aún no tienes saltos.</p>') + '<div class="ts-acc">' + (opts.puede !== false ? btnAdd('fuerza', 'salto', 'Añadir saltos verticales') : '') + '</div></div>';
    } else if (sub === 'iso') {
      const U = ultK(de.filter(x => x.tipo === 'iso'), x => x.d.pr), Ls = ISO.map(x => U[x[0]]).filter(Boolean);
      Ls.forEach(it => { const R = C(it); o += '<div class="ts-card"><div class="ts-ch"><h3>' + esc(R.nombre) + '</h3><span class="ts-fe">' + fDia(it.dia) + '</span>' + chipEst(it) + '</div><button class="ts-abre" data-act="tsv" data-arg="det:' + esc(it.id) + '">' + isoBloque(R) + '</button><div class="ts-acc">' + verEvo(R.ms[0] && R.ms[0].key, R.ms[0] ? serie(items, R.ms[0].key).length : 0) + '</div></div>'; });
      const r = (a, b, t) => { const A = U[a] && C(U[a]), B = U[b] && C(U[b]); if (!A || !B) return ''; const q = s => A[s] && B[s] && A[s].rel && B[s].rel ? n(A[s].rel / B[s].rel, 2) : '—'; return '<div><span>' + t + '</span><b>Izq ' + q('izq') + ' · Der ' + q('der') + '</b></div>'; };
      const eq = r('add', 'abd', 'Aductor / abductor') + r('ri', 're', 'Rot. interna / externa');
      if (eq) o += '<div class="ts-card"><h3>Equilibrio de la cadera</h3><div class="ts-tab">' + eq + '</div></div>';
      const rap = Ls.map(C).filter(R => (R.izq && R.izq.f100 != null) || (R.der && R.der.f100 != null));
      if (rap.length) o += '<div class="ts-card"><h3>Rapidez de la fuerza</h3>' + nota('Fuerza a los 100 ms (más es mejor) y tiempo hasta el 80 % de tu máximo (menos es mejor). Izquierda · derecha.') + '<div class="ts-tab ts-t3"><div><span></span><b>F 100 ms (N)</b><b>Al 80 % (ms)</b></div>' + rap.map(R => '<div><span>' + esc(R.nombre.split(' ·')[0]) + '</span><b>' + n(R.izq && R.izq.f100) + ' · ' + n(R.der && R.der.f100) + '</b><b>' + n(R.izq && R.izq.t80) + ' · ' + n(R.der && R.der.t80) + '</b></div>').join('') + '</div></div>';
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
  o += informe(it, items, false);
  const m = R.ms[0], an = m && anterior(items, it, m.key);
  if (an) { const dif = m.m - an.m.m, mejor = m.mej === 'max' ? dif > 0 : dif < 0; o += nota('Frente al anterior (' + fDia(an.it.dia) + ', ' + esc(an.m.fmt(an.m.m)) + '): <b style="color:' + (dif === 0 ? 'inherit' : mejor ? '#16a34a' : '#dc2626') + '">' + (dif === 0 ? 'igual' : esc(fDif(m, dif))) + '</b>.'); }
  if (m) o += '<div class="ts-acc">' + verEvo(m.key, serie(items, m.key).length) + '</div>';
  o += '</div>';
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
  if (k === 'volver') { if (V.det) { V.det = null; V.cmp = null; } else if (V.evo) V.evo = null; else V.hist = false; return; }
  if (k === 'sec') { V.sec = v; V.sub = 'resumen'; V.det = V.evo = null; V.hist = false; return; }
  if (k === 'sub') { V.sub = v; V.det = V.evo = null; V.hist = false; return; }
  if (k === 'det') { V.det = v; V.cmp = null; return; }
  if (k === 'cmp') { V.cmp = /^[cr]:[A-Za-z0-9]+$/.test(v) ? v : null; return; }
  if (k === 'evo') { V.det = null; V.evo = v; return; }
  if (k === 'hist') { V.hist = true; V.filtro = v || 'todo'; V.det = V.evo = null; return; }
  if (k === 'hmodo') { V.hist = true; V.hmodo = v === 'cal' ? 'cal' : 'lista'; return; }
  if (k === 'hmes' && /^\d{4}-\d{2}$/.test(v)) { V.hmes = v; V.hdia = null; return; }
  if (k === 'hdia' && /^\d{4}-\d{2}-\d{2}$/.test(v)) { V.hdia = v; V.hmes = v.slice(0, 7); }
}
// clave para saber si es la «misma pantalla» (no subir arriba al tocar un día o un mes del calendario)
const clave = V => JSON.stringify(V, (k, v) => k === 'hdia' || k === 'hmes' || k === 'cmp' ? undefined : v);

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
  if (tipo === 'vam') o += grupo('Test de VAM', campo(F, 'dur', 'Duración (min:s o s)', "5:30", 'text') + campo(F, 'dist', 'Distancia (m)', '1520', 'numeric'), 'ts-dos');
  else if (SERIES[tipo]) {
    const [D, paso] = SERIES[tipo], ac = d.fmt !== 'par';
    o += grupo('¿Cómo tienes los tiempos?', ops('fmt', [['par', 'Parciales'], ['acu', 'Acumulados']], d.fmt || 'acu', 'ts-ops2'));
    let h = ''; for (let x = paso, i = 0; x <= D; x += paso, i++) h += campo(F, 't.' + i, ac ? x + ' m' : (x - paso) + '–' + x, '', 'text');
    o += grupo(ac ? 'Tiempo acumulado (s)' : 'Tiempo de cada parcial (s)', h, 'ts-tres') + '<p class="ts-ayuda">Si solo tienes el tiempo final, ponlo en ' + D + ' m. Más de un minuto: 1:38,56.</p>';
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
    o += campo(F, 'peso', 'Peso corporal (kg) · opcional', '', 'decimal');
    o += grupo('Altura de cada intento (cm)', [0, 1, 2].map(i => campo(F, 'h.' + i, 'Intento ' + (i + 1), '', 'decimal')).join(''), 'ts-tres');
    if (d.s === 'DJ') o += grupo('Tiempo de contacto (ms)', [0, 1, 2].map(i => campo(F, 'tc.' + i, 'Intento ' + (i + 1), '', 'numeric')).join(''), 'ts-tres');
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
  } else if (tipo === 'compe') {
    o += grupo('Prueba', ops('prueba', PRUEBAS, d.prueba, 'ts-ops3'));
    o += grupo('La competición', campo(F, 'compe', 'Competición', 'Control pista cubierta', 'text') + campo(F, 'lugar', 'Lugar', '', 'text') + campo(F, 'ronda', 'Ronda', 'Final', 'text') + campo(F, 'viento', 'Viento (m/s)', '+0,4', 'text') + campo(F, 'marca', 'Marca oficial', '49,50', 'text') + campo(F, 'puesto', 'Puesto', '', 'numeric') + campo(F, 'calle', 'Calle', '', 'numeric'), 'ts-dos');
    const vallas = d.prueba === '400 m vallas', P = puntos(d);
    if (!vallas) o += grupo('Parciales cada', ops('tramo', (TRAMOS[d.prueba] || []).map(x => [x, x + ' m']), d.tramo, 'ts-ops3'));
    o += grupo(vallas ? 'Tiempo acumulado en cada valla (s)' : 'Tiempo acumulado (s)', P.map((x, i) => campo(F, 't.' + i, vallas ? VALLAS[i] : x + ' m', '', 'text')).join(''), 'ts-tres');
    o += grupo('¿Has contado los pasos?', ops('pasos', [['1', 'Sí'], ['0', 'No los he contado']], d.pasos ? '1' : '0', 'ts-ops2'));
    if (d.pasos) o += grupo(vallas ? 'Pasos hasta cada valla' : 'Pasos en cada tramo', P.map((x, i) => campo(F, 'p.' + i, vallas ? VALLAS[i] : x + ' m', '', 'numeric')).join(''), 'ts-tres');
    else o += '<p class="ts-ayuda">Sin pasos no salen la frecuencia ni la longitud; el resto del informe, sí. Si luego los cuentas en el vídeo, los añades.</p>';
    if (vallas) o += grupo('Pierna de ataque (toca para cambiar)', VALLAS.slice(0, 10).map((h, i) => '<button type="button" class="ts-op" data-act="ts" data-arg="ataque|' + i + '">' + h + ' · ' + esc((d.at || [])[i] || '—') + '</button>').join(''), 'ts-ops5');
    o += '<label class="ts-campo">Sensaciones<textarea data-tk="sens" maxlength="2000" rows="3">' + esc(d.sens || '') + '</textarea></label>';
  }
  o += '<label class="ts-campo">Observaciones<textarea data-tf="obs" maxlength="2000" rows="3">' + esc(F.obs || '') + '</textarea></label>';
  return o;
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
  if (!R.ms.length && F.tipo !== 'compe') return F.tipo === 'iso' ? 'Pon al menos la fuerza pico de una pierna.' : F.tipo === 'pesas' ? 'Pon al menos una carga.' : F.tipo === 'vam' ? 'Pon la duración y la distancia.' : 'Faltan los tiempos o las marcas.';
  if (F.tipo === 'compe' && !R.final && !R.T.length) return 'Pon la marca o los parciales.';
  if (F.tipo === 'iso' && !num(F.d.peso)) return 'Pon tu peso: sin él no sale tu fuerza relativa.';
  return null;
}
function limpia(F) {   // registro listo para guardar
  if (F.tipo === 'ref') return limpiaRef(F);
  const d = JSON.parse(JSON.stringify(F.d || {}));
  if (Array.isArray(d.filas)) d.filas = d.filas.filter(f => f && Object.values(f).some(v => String(v || '').trim()));
  return { id: F.id || ('t' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)), sec: (TT[F.tipo] || {}).sec, tipo: F.tipo, dia: F.dia, d, obs: String(F.obs || '').trim().slice(0, 2000), arch: (F.arch || []).slice(0, 10) };
}
function desde(it) { return { id: it.id, sec: it.sec, tipo: it.tipo, dia: it.dia, d: JSON.parse(JSON.stringify(it.d || {})), obs: it.obs || '', arch: (it.arch || []).slice() }; }
function resumen(it) { const R = C(it); return R.titulo + ' · ' + R.marca + (R.sub && R.sub !== R.titulo ? ' · ' + R.sub : ''); }
const CSS = '.ts-cmpq{display:flex;flex-direction:column;gap:4px;font-size:13px}.ts-cmpq>span{display:flex;align-items:center;gap:8px}.ts-cmpq i{width:12px;height:12px;border-radius:3px;flex:none}.ts-ca{color:#2f5fd0}.ts-cb{color:#c2410c}.ts-cmp .ts-add{margin-top:2px}.ts-t6c div{grid-template-columns:1.3fr repeat(5,1fr)}.ts-t4.ts-t6c div{grid-template-columns:1.3fr 1fr 1fr 1fr}.ts-t6c span{white-space:nowrap}'
  + '.ts-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:var(--chip);border-radius:12px;padding:4px}.ts-seg button{min-height:42px;border:0;border-radius:9px;background:transparent;color:var(--mut);font-size:14px;font-weight:800;cursor:pointer}.ts-seg button[aria-pressed=true]{background:var(--card);color:var(--ink);box-shadow:0 1px 3px rgba(29,35,48,.18)}'
  + '.ts-pills{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}.ts-pills::-webkit-scrollbar{display:none}.ts-pills button{flex:none;min-height:40px;padding:0 14px;border-radius:999px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;border:1px solid var(--line);background:var(--card);color:var(--ink)}.ts-pills button[aria-pressed=true]{background:#1d2330;color:#fff;border-color:#1d2330}'
  + '.ts-card{background:var(--card);border-radius:18px;padding:14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 1px 2px rgba(29,35,48,.06)}.ts-card h3{margin:0;font-size:16px;font-weight:800;line-height:1.3;flex:1}.ts-ch{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ts-fe{font-size:12px;font-weight:700;color:var(--mut)}'
  + '.ts-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:6px}.ts-kpis div{background:var(--chip);border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:1px}.ts-kpis span{font-size:12px;color:var(--mut);font-weight:700}.ts-kpis b{font-size:18px;font-weight:800;font-variant-numeric:tabular-nums}.ts-kpis small{font-size:11px;color:var(--mut)}'
  + '.ts-svg{width:100%;height:auto;display:block;color:var(--ink)}.ts-ley{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--mut);margin:0}.ts-nota{margin:0;font-size:13px;line-height:1.45;color:var(--ink)}.ts-sub{margin:0;font-size:13px;color:var(--mut)}.ts-vacio{margin:0;color:var(--mut);font-size:14px}.ts-st{margin:4px 0 0;font-weight:800;font-size:14px}'
  + '.ts-fila{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);padding:10px 2px;cursor:pointer;color:var(--ink)}.ts-card h3+.ts-fila{border-top:0}.ts-fi{flex:1;display:flex;flex-direction:column;gap:1px}.ts-fi b{font-size:15px}.ts-fi small,.ts-fd small{font-size:12px;color:var(--mut)}.ts-fd{display:flex;flex-direction:column;align-items:flex-end;gap:2px;text-align:right}.ts-fd b{font-size:16px;font-variant-numeric:tabular-nums}'
  + '.ts-chip{font-size:11.5px;font-weight:800;border-radius:6px;padding:2px 7px;white-space:nowrap}.ts-p{background:#fff4d6;color:#7a4b00}.ts-r{background:#fee2e2;color:#b91c1c}.ts-ok{background:#dcfce7;color:#15803d}'
  + '.ts-aviso{background:#fff4d6;color:#5c3d00;border-radius:12px;padding:10px 12px;font-size:13px;font-weight:600;line-height:1.4}.ts-aviso.ts-ro{background:#fee2e2;color:#991b1b}.ts-aviso .ts-lnk{padding:0;min-height:0;color:inherit;text-decoration:underline}'
  + '.ts-acc{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between}.ts-acc:empty{display:none}.ts-acc3{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px}.ts-dos{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ts-tres{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ts-adds{display:flex;flex-direction:column;gap:8px}'
  + '.ts-add{min-height:46px;border:1px dashed #9db5ee;border-radius:12px;background:var(--card);color:var(--pri);font-weight:800;font-size:14px;cursor:pointer;padding:0 12px}.ts-lnk{background:none;border:0;color:var(--pri);font-weight:700;font-size:14px;padding:6px 0;cursor:pointer;min-height:36px;text-align:left}'
  + '.ts-btn{min-height:46px;border:0;border-radius:12px;background:var(--pri);color:#fff;font-weight:800;font-size:14px;cursor:pointer;padding:0 12px}.ts-btn.ts-sec{background:var(--card);color:var(--ink);border:1px solid var(--line)}.ts-btn.ts-ok{background:#16a34a}.ts-abre{all:unset;display:flex;flex-direction:column;gap:10px;cursor:pointer}.ts-abre:focus-visible,.ts-fila:focus-visible,.ts-op:focus-visible,.ts-add:focus-visible,.ts-lnk:focus-visible,.ts-btn:focus-visible,.ts-seg button:focus-visible,.ts-pills button:focus-visible{outline:3px solid #93b4ff;outline-offset:2px}'
  + '.ts-tab{display:flex;flex-direction:column;font-size:13px}.ts-tab div{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:6px;padding:6px 0;border-top:1px solid var(--line);align-items:center}.ts-tab div:first-child{border-top:0}.ts-tab span{color:var(--mut);font-weight:700}.ts-tab b{font-variant-numeric:tabular-nums;text-align:right}.ts-t3 div{grid-template-columns:1.2fr 1fr 1fr}.ts-t4 div{grid-template-columns:1.3fr 1fr 1fr 1fr}.ts-t6 div{grid-template-columns:1fr repeat(5,1fr);font-size:12px}'
  + '.ts-iso{display:flex;flex-direction:column;gap:8px}.ts-isof{display:grid;grid-template-columns:30px 1fr auto;gap:2px 8px;align-items:center;font-size:12px;font-weight:700;color:var(--mut)}.ts-isof b{color:var(--ink);font-size:14px;font-variant-numeric:tabular-nums}.ts-isof small{grid-column:2/4;font-size:11.5px}.ts-isob{position:relative;height:14px;background:var(--chip);border-radius:7px}.ts-isob i{display:block;height:100%;border-radius:7px}.ts-isob em{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink)}'
  + '.ts-sem{display:flex;flex-wrap:wrap;gap:10px;margin:0;font-size:13px;font-weight:700}.ts-sem span{display:flex;align-items:center;gap:5px}.ts-sem i{width:10px;height:10px;border-radius:3px;display:inline-block}'
  + '.ts-grupo{display:flex;flex-direction:column;gap:6px}.ts-gt{font-size:13px;font-weight:700;color:var(--mut)}.ts-ops{display:grid;gap:6px}.ts-ops2{grid-template-columns:1fr 1fr}.ts-ops3{grid-template-columns:repeat(3,1fr)}.ts-ops4{grid-template-columns:repeat(4,1fr)}.ts-ops5{grid-template-columns:repeat(5,1fr)}'
  + '.ts-op{min-height:44px;border-radius:12px;font-size:13.5px;font-weight:700;cursor:pointer;padding:0 4px;border:1px solid var(--line);background:var(--card);color:var(--ink)}.ts-op[aria-pressed=true]{border:2px solid var(--pri);background:#eef3ff;color:var(--pri)}'
  + '.ts-campo{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:700;color:var(--mut)}.ts-campo input,.ts-campo select,.ts-campo textarea{min-height:44px;border:1px solid var(--line);border-radius:10px;padding:0 10px;font-size:16px;background:var(--card);color:var(--ink);width:100%;font-family:inherit}.ts-campo textarea{padding:8px 10px;min-height:70px}.ts-ayuda{margin:0;font-size:12.5px;color:var(--mut)}.ts-det summary{font-weight:800;font-size:14px;cursor:pointer;min-height:36px}.ts-det{display:flex;flex-direction:column;gap:8px}.ts-filaf{border:1px solid var(--line);border-radius:12px;padding:8px;display:flex;flex-direction:column;gap:4px}.ts-top{display:flex}'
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
// competiciones de 60, 100, 200, 400 y 800 m → la marca final. El 350 m y los 400 m vallas no tienen marca en el Cuantificador.
const UC_SER = { s150: 'm150', s300: 'm300', s600: 'm600' }, UC_COMP = { '60 m': 'm60', '100 m': 'm100', '200 m': 'm200', '400 m': 'm400', '800 m': 'm800' };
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
G.TS = { TT, SEC, ORDEN, calc: C, clave, grupo: histGrupo, navG, marcasUC, vista, detalle, informe, nav, form, clic, input, valida, limpia, desde, resumen, nuevoD, CSS, tiempo, fT, fDia, fDiaL, perfilFV, barras, linea, chipEst, serie, curva, compara, nuevaRef, refDesde };
})(typeof window !== 'undefined' ? window : globalThis);
