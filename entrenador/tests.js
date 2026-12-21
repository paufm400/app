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
  let s = '<svg class="ts-svg ts-regla" viewBox="0 0 ' + W + ' 52" role="img" aria-label="' + esc(o.titulo || 'Semáforo') + '">', a = lo;
  Z.forEach((z, i) => { const b = Math.min(hi, z[0]); if (b > a) s += '<rect x="' + x(a).toFixed(1) + '" y="22" width="' + Math.max(1, x(b) - x(a)).toFixed(1) + '" height="10" fill="' + z[2] + '"' + (i === 0 ? ' rx="3"' : '') + ' opacity=".9"/>'; a = Math.max(a, b); });
  cortes.forEach(c => { if (c > lo && c < hi) s += '<text x="' + x(c).toFixed(1) + '" y="46" font-size="9.5" text-anchor="middle" fill="currentColor" opacity=".7">' + esc(fmt(c)) + '</text>'; });
  if (v != null && isFinite(v)) { const xv = x(v); s += '<path d="M' + (xv - 6).toFixed(1) + ' 9 L' + (xv + 6).toFixed(1) + ' 9 L' + xv.toFixed(1) + ' 19 Z" fill="currentColor"/><text x="' + Math.max(18, Math.min(W - 18, xv)).toFixed(1) + '" y="7" font-size="11" font-weight="800" text-anchor="middle" fill="currentColor">' + esc(fmt(v)) + '</text>'; }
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
  compe: 'El análisis de tu carrera: tiempo y velocidad de cada tramo, dónde pierdes y, con los pasos, si es por frecuencia o por amplitud. En 400 m vallas, además, tu carrera frente a 513 de Mundiales y JJOO (tesis de Nerea Casal, 2023): tu nivel, tu tipo de atleta y tu reparto.',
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
  const R = C(it), d = it.d || {}, vallas = d.prueba === '400 m vallas';
  let o = kpi([['Marca', R.marca, d.viento ? 'viento ' + d.viento : ''], d.puesto ? ['Puesto', esc(d.puesto) + '.º', d.calle ? 'calle ' + d.calle : ''] : null, R.perd != null ? ['Pérdida', n(R.perd, 1) + ' %', 'del mejor al peor tramo'] : null]);
  if (!R.T.length) return o + nota('Sin parciales: con ellos sale la velocidad de cada tramo.');
  if (vallas) {
    const T = R.T.slice(1);
    o += barras(R.T.map((x, i) => ({ l: i === 0 ? 'H1' : i === R.T.length - 1 ? 'Meta' : 'H' + (i + 1), v: x.t, c: x.pasos ? ['#16a34a', '#2f5fd0', '#7c3aed', '#f97316'][Math.max(0, Math.min(3, Math.round(x.pasos) - 14 - 1))] : AZ })), { titulo: 'Tiempo hasta cada valla', fmt: v => n(v, 2), suelo: 0 });
    o += nota('Segundos de valla a valla (el primero, de la salida a la H1).' + (T.length >= 2 ? ' De la H1–H2 a la última pasas de <b>' + n(T[0].t, 2) + ' s</b> a <b>' + n(T[T.length - 1].t, 2) + ' s</b>.' : ''));
    if ((d.at || []).some(Boolean) || R.T.some(x => x.pasos)) o += '<div class="ts-tab ts-t3"><div><span>Valla</span><b>Pasos</b><b>Pierna</b></div>' + VALLAS.map((h, i) => { const x = R.T.find(t => t.a === VALLA_M[i]); return (x && x.pasos) || (d.at || [])[i] ? '<div><span>' + h + '</span><b>' + (x && x.pasos ? n(x.pasos) : '—') + '</b><b>' + esc((d.at || [])[i] || '—') + '</b></div>' : ''; }).join('') + '</div>' + nota('I = izquierda · D = derecha.');
    return o + vallasInforme(it, corto, items);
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
  return o;
}

// ---------- 400 m vallas frente a la tesis de Nerea Casal (2023) ----------
// Medias de 513 carreras (161 vallistas: 80 hombres y 81 mujeres) de los Mundiales de Doha 2019 y Oregón 2022, los JJOO de Tokio 2020
// y el Europeo de Múnich 2022, en todas las rondas. Tiempos al primer apoyo tras cada valla.
// Casal García, N. (2023). Análisis de la estructura rítmica y la distribución del esfuerzo en los 400 metros vallas de alto nivel.
// Tesis doctoral, Universitat de Barcelona (INEFC). Licencia CC BY-NC-ND 4.0: se usan sus medias citándola, sin copiar su texto.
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
const NC_PROP = { H: [[48, 3.6, 4.5, 0.9], [49, 3.7, 4.7, 1.0], [50, 3.8, 4.75, 1.0]], M: [[53, 4.0, 5.0, 1.0], [54, 4.1, 5.1, 1.1], [55, 4.1, 5.2, 1.1], [56, 4.2, 5.3, 1.2]] };   // propuesta de la tesis por franja de marca: [hasta (s), intervalo más rápido, más lento, diferencia]
const NC_D2 = { H: 5, M: 6 }, NC_PER = 3;   // aceptable: 2.º − 1.er 200 en % de la marca (Lindeman 1995; la tesis propone el 6 % en mujeres) y pérdida media entre intervalos (%)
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
function ncRefs(sx) {   // las carreras medias de la tesis como carreras de referencia (no se cambian ni se borran)
  const L = [];
  (sx ? [sx] : ['H', 'M']).forEach(s => ['fin', 'semi', 'elim', 'alto', 'inter', 'bajo', 'vel', 'tec', 'res'].forEach(k => {
    const g = NC[s][k]; let c = 0; const t = g.I.map(x => (c += x).toFixed(2));
    L.push({ id: 'nc-' + s + '-' + k, nc: s, n: NC_NOM[k] + ' · ' + NC_SEXO[s], prueba: '400 m vallas', tramo: 0, marca: t[10], t, src: 'Tesis de N. Casal (2023) · media de ' + g.n + ' carreras' });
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
function ncInforme(it, R, tA, items, corto) {   // la carrera frente a los grupos de la tesis
  const d = it.d || {}, sx = d.ref === 'H' || d.ref === 'M' ? d.ref : refSx(items), F = R.final;
  let o = '<p class="ts-st">Frente a la tesis de Nerea Casal</p>';
  if (!sx) return o + nota('Elige en el test «Comparar con la tesis»: hombres o mujeres. Así esta carrera sale frente a 513 de Mundiales, JJOO y el Europeo (2019–2022).');
  if (!F) return o + nota('Hace falta la marca final para compararla con la tesis.');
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
  o += kpi([['Nivel en la tesis', esc(niv === 'fuera' ? 'Fuera de la muestra' : cap(NC_NOM[niv].replace('Rendimiento ', ''))), niv === 'fuera' ? 'la marca más lenta de ' + sxT + ': ' + fT(G.bajo.t[3]) : fT(G[niv].t[2]) + '–' + fT(G[niv].t[3]) + (G[niv].t[3] < 60 ? ' s' : '') + ' · ' + sxT], tipo ? ['Tipo de atleta', esc(cap(NC_NOM[tipo].replace('Tipo ', ''))), n(Y.b1, 2) + ' % de la H1 a la H4'] : null]);
  if (corto) return o;
  o += que('Los grupos de la tesis son tercios de la muestra: por marca (rendimiento alto, intermedio y bajo) y por reparto (tipo velocidad, técnico o resistencia, según el % de la marca que se gasta de la H1 a la H4). Los datos en % valen para cualquier nivel; los tiempos, para marcas cercanas a las de la muestra.');
  if (niv === 'fuera') o += nota('Tu marca es más lenta que la más lenta de la muestra de ' + sxT + ' (' + fT(G.bajo.t[3]) + '): fíjate sobre todo en los datos en %, el reparto, que valen para cualquier nivel.');
  if (tipo) o += nota('Por tu reparto eres de tipo <b>' + esc(NC_NOM[tipo].replace('Tipo ', '')) + '</b>: ' + NC_TTXT[tipo] + '. Pérdida media por intervalo en la tesis: tipo velocidad ' + n(G.vel.s.perp[0], 1) + ' %, técnico ' + n(G.tec.s.perp[0], 1) + ' %, resistencia ' + n(G.res.s.perp[0], 1) + ' %. Cortes (' + sxT + '): velocidad por debajo del ' + n(NC_TIPO[sx][0], 2) + ' % y resistencia por encima del ' + n(NC_TIPO[sx][1], 2) + ' %.');
  const GR3 = ['alto', 'inter', 'bajo'], col = g => g === niv ? ' style="color:var(--pri)"' : '';
  const FIL = [['2.º − 1.er 200 ≈ (% de la marca)', 'd2p', 1], ['H1–H4 (% de la marca)', 'b1', 2], ['H4–H7 (% de la marca)', 'b2', 2], ['H7–H10 (% de la marca)', 'b3', 2], ['Intervalo medio (s)', 'ip', 2], ['Intervalo más rápido (s)', 'rap', 2], ['Intervalo más lento (s)', 'len', 2], ['Lento − rápido (s)', 'dif', 2], ['Lento − rápido (% del rápido)', 'difp', 1], ['Pérdida media por intervalo (%)', 'perp', 1], ['H10 − 2 × H5 (s)', 'v10', 2], ['Pasos totales', 'pt', 1], ['Metros por paso', 'lon', 2], ['Pasos por segundo', 'fr', 2], ['Pasos medios por intervalo', 'pm', 1], ['Pasos 9.ª − 1.ª unidad', 'd91', 1], ['Cambios de ritmo', 'cam', 1], ['Vallas de curva con la izquierda (%)', 'cur', 0]];
  o += '<p class="ts-st">Tú frente a los tres grupos de ' + sxT + '</p><div class="ts-tab ts-t5"><div><span>Dato</span><b>Tú</b><b>Alto</b><b>Interm.</b><b>Bajo</b></div>'
    + '<div><span>Marca (s)</span><b>' + fT(F) + '</b>' + GR3.map(g => '<b' + col(g) + '>' + fT(G[g].t[0]) + '</b>').join('') + '</div>'
    + FIL.filter(f => Y[f[1]] != null).map(([l, k, nd]) => '<div><span>' + l + '</span><b>' + n(Y[k], nd) + '</b>' + GR3.map(g => '<b' + col(g) + '>' + n(G[g].s[k][0], nd) + '</b>').join('') + '</div>').join('') + '</div>';
  o += nota('Medias de cada grupo' + (niv !== 'fuera' ? '; en azul, el de tu marca' : '') + '. El 2.º − 1.er 200 sale de tu paso estimado por el 200.');
  if (Y.d2p != null) { const L = NC_D2[sx]; o += semBloque('Diferencia entre los dos 200', Y.d2p, [[L, 'Equilibrada', CV.ve], [Infinity, 'Desequilibrada', CV.na]], { lo: 0, hi: 12, fmt: x => n(x, 1) + ' %', ref: 'El 2.º 200 menos el 1.º, en % de la marca. Aceptable hasta el ' + n(L) + ' % (' + (sx === 'H' ? 'Lindeman, 1995' : 'la tesis lo sube al 6 % en mujeres, la media de su grupo alto') + '). Grupos de la tesis: alto ' + n(G.alto.s.d2p[0], 1) + ' %, intermedio ' + n(G.inter.s.d2p[0], 1) + ' %, bajo ' + n(G.bajo.s.d2p[0], 1) + ' %.' }); }
  if (Y.perp != null) o += semBloque('Pérdida media entre intervalos', Y.perp, [[NC_PER, 'Dentro del 3 %', CV.ve], [Infinity, 'Por encima del 3 %', CV.na]], { lo: 0, hi: 6, fmt: x => n(x, 1) + ' %', ref: 'Lo que tarda de más cada intervalo respecto al anterior, de media, en % de tu intervalo medio. La tesis propone un 3 % como máximo aceptable en hombres y mujeres. Grupos: alto ' + n(G.alto.s.perp[0], 1) + ' %, intermedio ' + n(G.inter.s.perp[0], 1) + ' %, bajo ' + n(G.bajo.s.perp[0], 1) + ' %.' });
  if (Y.dif != null) {
    const A = NC_PROP[sx], fr = A.findIndex(b => F < b[0]);
    if (fr >= 0) { const b = A[fr]; o += nota('<b>Propuesta de la tesis para marcas ' + (fr ? 'de ' + n(A[fr - 1][0]) + ' a ' + n(b[0]) + ' s' : 'por debajo de ' + n(b[0]) + ' s') + '</b>: intervalo más rápido ≈ ' + n(b[1], 2) + ' s, el más lento ≈ ' + n(b[2], 2) + ' s (diferencia ≈ ' + n(b[3], 1) + ' s). Tú: ' + n(Y.rap, 2) + ' s, ' + n(Y.len, 2) + ' s (' + n(Y.dif, 2) + ' s).'); }
    o += nota(sx === 'H' ? 'En hombres, la diferencia entre el intervalo más lento y el más rápido ronda 1 s en todos los grupos de la tesis; los mejores están cerca o por debajo. Más que la diferencia, cuenta el tiempo de cada uno: que el rápido sea rápido y que el lento no se dispare.' : 'En mujeres, la tesis propone que la diferencia entre el intervalo más lento y el más rápido no pase de 1,2 s (antes se proponía 1,4 s). Para subir de grupo, lo que más cambia es el intervalo más lento.');
  }
  if (rit) o += nota('<b>Tu estructura rítmica:</b> ' + rit.tr.join(' · ') + ' → <b>' + esc(rit.est) + '</b>' + (rit.ch.length ? ', ' + rit.ch.length + (rit.ch.length === 1 ? ' cambio' : ' cambios') + '; el primero en la unidad ' + rit.ch[0].ur + ' (H' + rit.ch[0].ur + '–H' + (rit.ch[0].ur + 1) + ')' : ', sin cambios') + '. En la tesis (' + sxT + '), el grupo alto hace ' + n(G.alto.s.cam[0], 1) + ' cambios de media y el primero en la unidad ' + n(G.alto.s.loc[0], 1) + '; el bajo, ' + n(G.bajo.s.cam[0], 1) + ' y en la ' + n(G.bajo.s.loc[0], 1) + '.') + nota(NC_EST[sx]);
  const A = G.alto, fx = F / A.t[0], nomT = i => i === 0 ? 'Salida–H1' : i === 10 ? 'H10–meta' : 'H' + i + '–H' + (i + 1);
  if (T.filter(x => x != null).length >= 3) {
    o += '<p class="ts-st">Tu marca con el reparto del grupo alto</p><div class="ts-tab ts-t4"><div><span>Tramo</span><b>Tú</b><b>Modelo</b><b>Dif.</b></div>' + T.map((x, i) => x == null ? '' : '<div><span>' + nomT(i) + '</span><b>' + n(x, 2) + '</b><b>' + n(A.I[i] * fx, 2) + '</b><b style="color:' + colDif(x - A.I[i] * fx) + '">' + sg(x - A.I[i] * fx, 2) + '</b></div>').join('') + '</div>';
    o += nota('Modelo: el reparto medio del grupo alto de ' + sxT + ' (' + fT(A.t[0]) + ' s) llevado a tu marca. En verde, los tramos que corres más rápido que el modelo; en rojo, los más lentos. Para compararla con otros grupos (finalistas, tipo velocidad…), usa «Comparar con otra carrera».');
  }
  const meta = tiempo(d.mobj);
  if (meta) { let c = 0; const Pm = A.I.map(x => (c += x * meta / A.t[0])); o += nota('<b>Para tu objetivo (' + esc(fT(meta)) + ')</b>, con el reparto del grupo alto pasarías: ' + Pm.slice(0, 10).map((x, i) => 'H' + (i + 1) + ' ' + fT(x)).join(' · ') + '.'); }
  o += nota('<b>Lo que concluye la tesis:</b> ' + NC_CONC[sx] + ' No hay un único reparto óptimo; las carreras más equilibradas y con menos pasos van con las mejores marcas, y con las zapatillas de placa y las pistas nuevas se tiende a dar menos pasos.');
  return o + '<p class="ts-fuente">Fuente: Casal García, N. (2023). <i>Análisis de la estructura rítmica y la distribución del esfuerzo en los 400 metros vallas de alto nivel</i>. Tesis doctoral, Universitat de Barcelona (INEFC). 513 carreras de 161 vallistas en Doha 2019, Tokio 2020, Oregón 2022 y Múnich 2022; tiempos al primer apoyo tras cada valla. Licencia CC BY-NC-ND 4.0.</p>';
}
function vallasInforme(it, corto, items) {   // 400 m vallas: el 200 estimado, bloques, intervalos con semáforo, amplitud, cadencia, pierna y curva
  const R = C(it), d = it.d || {}, tA = m => { if (m === 400) return R.final; const i = R.P.indexOf(m); return i >= 0 ? tiempo((d.t || [])[i]) : null; };
  let o = '';
  const t5 = tA(185), t6 = tA(220), sx = d.ref === 'H' || d.ref === 'M' ? d.ref : refSx(items);
  if (t5 && t6 && t6 > t5 && R.final) { const k = ncK(sx), t200 = t5 + k * (t6 - t5), s2 = R.final - t200; o += '<p class="ts-st">Los dos 200</p>' + kpi([['1.er 200', '≈ ' + fT(t200), 'estimado'], ['2.º 200', '≈ ' + fT(s2), 'estimado'], ['Diferencial', sg(s2 - t200, 2) + ' s', '2.º − 1.er 200']]) + nota('El paso por el 200 se estima como en la tesis de Nerea Casal: tu tiempo en la H5 más el ' + n(k * 100) + ' % de lo que tardas de la H5 a la H6, que es lo que se tarda de media en 513 carreras de alto nivel' + (sx ? ' (' + NC_SEXO[sx] + ')' : '') + '.'); }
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
    o += '<div class="ts-tab ts-t4"><div><span>Bloque</span><b>Tiempo</b><b>Intervalo medio</b><b>Pierde</b></div>' + Bq.map((b, i) => '<div><span>' + b.n + '</span><b>' + n(b.t, 2) + ' s</b><b>' + n(b.m, 2) + ' s</b><b>' + (i ? chipZ(r2(b.m - Bq[i - 1].m), ZPAR, sg(r2(b.m - Bq[i - 1].m), 2) + ' s · ' + n((1 - b.v / Bq[i - 1].v) * 100, 1) + ' %') : '—') + '</b></div>').join('') + '</div>';
    o += nota('Bloque 2 frente al 1: <b>' + n((1 - Bq[1].v / Bq[0].v) * 100, 1) + ' %</b> más lento; bloque 3 frente al 2: <b>' + n((1 - Bq[2].v / Bq[1].v) * 100, 1) + ' %</b>. El color, con la misma escala de valla a valla, en el intervalo medio de cada bloque.');
  }
  const cp = R.T.filter(x => x.pasos);
  if (cp.length) { const D = cp.reduce((a, x) => a + x.a - x.de, 0), Pz = cp.reduce((a, x) => a + x.pasos, 0), Tt = cp.reduce((a, x) => a + x.t, 0); o += kpi([['Amplitud media', n(D / Pz, 2) + ' m', 'por paso'], ['Cadencia media', n(Pz / Tt, 2), 'pasos por segundo'], ['Pasos contados', n(Pz), n(D) + ' m']]); }
  const at = (d.at || []).slice(0, 10).filter(Boolean);
  if (at.length) { const iz = at.filter(x => x === 'I').length; o += kpi([['Ataca con la izquierda', n(iz / at.length * 100) + ' %', iz + ' de ' + at.length + ' vallas'], ['Ataca con la derecha', n((at.length - iz) / at.length * 100) + ' %', (at.length - iz) + ' de ' + at.length + ' vallas']]); }
  if (R.T.length >= 3) o += '<p class="ts-st">Curva de velocidad</p>' + linea(R.T.map(x => ({ l: hNom(x.a), v: x.v })), { titulo: 'Velocidad en cada tramo', fmt: v => n(v, 2) }) + nota('m/s de la salida a la H1, de valla a valla y de la H10 a la meta.');
  return o + ncInforme(it, R, tA, items, corto);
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
const refSub = (r, at, opts) => r.nc ? r.src : [r.aid ? (at ? 'Tuya' : opts && opts.nomAt ? 'De ' + opts.nomAt : 'Para una sola persona') : 'Del grupo', r.src, r.dia ? fDia(r.dia) : ''].filter(Boolean).join(' · ');
function cmpCard(it, items, opts, V) {
  const d = it.d || {}, pr = d.prueba || '', vallas = pr === '400 m vallas', at = opts.quien === 'at';
  const otras = ordena(items.filter(x => x.tipo === 'compe' && x.id !== it.id && x.est !== 'rech' && (x.d || {}).prueba === pr && curva(x.d || {}).fin)).reverse().slice(0, 12);
  const refsU = (opts.refs || []).filter(r => r && r.prueba === pr).sort((a, b) => (a.aid ? 1 : 0) - (b.aid ? 1 : 0) || String(a.n || '').localeCompare(String(b.n || ''), 'es'));
  const refsN = vallas ? ncRefs(d.ref === 'H' || d.ref === 'M' ? d.ref : refSx(items)) : [], refs = refsU.concat(refsN);
  const refBtn = r => '<button class="ts-fila" data-act="tsv" data-arg="cmp:r:' + esc(r.id) + '"><span class="ts-fi"><b>' + esc(r.n) + '</b><small>' + esc(refSub(r, at, opts)) + '</small></span><span class="ts-fd"><b>' + esc(fT(curva(r).fin)) + '</b></span></button>';
  const sel = String((V && V.cmp) || ''), k = sel.slice(0, 2), id = sel.slice(2);
  const otro = k === 'c:' ? items.find(x => x.id === id && x.id !== it.id && x.tipo === 'compe' && (x.d || {}).prueba === pr) : k === 'r:' ? refs.find(r => r.id === id) : null;
  let o = '<div class="ts-card ts-cmp" id="tsCmp"><div class="ts-ch"><h3>Comparar con otra carrera</h3>' + (otro ? '<button class="ts-lnk" data-act="tsv" data-arg="cmp:">Cambiar</button>' : '') + '</div>';
  if (!otro) {
    o += '<p class="ts-sub">' + (at ? 'En qué tramo gastas más parte de tu tiempo que en otra carrera: otra tuya, una final, un rival…' : 'En qué tramo gasta más parte de su tiempo que en otra carrera: otra suya, una final, un rival…') + '</p>';
    if (otras.length) o += '<p class="ts-st">' + (at ? 'Tus' : 'Sus') + ' otras competiciones de ' + esc(pr) + '</p>' + otras.map(x => { const dd = x.d || {}; return '<button class="ts-fila" data-act="tsv" data-arg="cmp:c:' + esc(x.id) + '"><span class="ts-fi"><b>' + esc(fDiaL(x.dia)) + '</b><small>' + esc([dd.compe, dd.ronda].filter(Boolean).join(' · ') || pr) + '</small></span><span class="ts-fd"><b>' + esc(C(x).marca) + '</b></span></button>'; }).join('');
    if (refsU.length) o += '<p class="ts-st">Carreras de referencia de ' + esc(pr) + '</p>' + refsU.map(refBtn).join('');
    if (refsN.length) o += '<p class="ts-st">Medias de la tesis de Nerea Casal (Mundiales, JJOO y Europeo 2019–2022)</p>' + refsN.map(refBtn).join('');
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
  if (esRef && !otro.nc && opts.refEdita && opts.refEdita(otro)) o += '<div class="ts-dos"><button class="ts-btn ts-sec" data-act="tsRefBorrar" data-arg="' + esc(otro.id) + '">Borrar la referencia</button><button class="ts-btn" data-act="tsRefEditar" data-arg="' + esc(otro.id) + '">Cambiar</button></div>';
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
    const vallas = d.prueba === '400 m vallas', P = puntos(d);
    if (!vallas) o += grupo('Parciales cada', ops('tramo', (TRAMOS[d.prueba] || []).map(x => [x, x + ' m']), d.tramo, 'ts-ops3'));
    o += grupo(vallas ? 'Tiempo acumulado en cada valla (s)' : 'Tiempo acumulado (s)', P.map((x, i) => campo(F, 't.' + i, vallas ? VALLAS[i] : x + ' m', '', 'text')).join(''), 'ts-tres');
    o += grupo('¿Has contado los pasos?', ops('pasos', [['1', 'Sí'], ['0', 'No los he contado']], d.pasos ? '1' : '0', 'ts-ops2'));
    if (d.pasos) o += grupo(vallas ? 'Pasos hasta cada valla' : 'Pasos en cada tramo', P.map((x, i) => campo(F, 'p.' + i, vallas ? VALLAS[i] : x + ' m', '', 'numeric')).join(''), 'ts-tres');
    else o += '<p class="ts-ayuda">Sin pasos no salen la frecuencia ni la longitud; el resto del informe, sí. Si luego los cuentas en el vídeo, los añades.</p>';
    if (vallas) o += grupo('Pierna de ataque (toca para cambiar)', VALLAS.slice(0, 10).map((h, i) => '<button type="button" class="ts-op" data-act="ts" data-arg="ataque|' + i + '">' + h + ' · ' + esc((d.at || [])[i] || '—') + '</button>').join(''), 'ts-ops5')
      + grupo('Comparar con la tesis de Nerea Casal', ops('ref', [['H', 'Hombres'], ['M', 'Mujeres']], d.ref || '', 'ts-ops2')) + campo(F, 'mobj', 'Marca objetivo · opcional', '54,50', 'text')
      + '<p class="ts-ayuda">Con hombres o mujeres, el informe compara la carrera con 513 de Mundiales, JJOO y el Europeo (2019–2022). Con una marca objetivo, te da los pasos por valla para conseguirla.</p>';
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
  if (!R.ms.length && F.tipo !== 'compe') return F.tipo === 'iso' ? 'Pon al menos la fuerza pico de una pierna.' : F.tipo === 'pesas' ? 'Pon al menos una carga.' : F.tipo === 'x1080' ? 'Pon el perfil del 1080 o al menos una carga con su velocidad.' : F.tipo === 'lact' ? 'Pon al menos un lactato después del esfuerzo.' : F.tipo === 'umb' ? 'Pon el ritmo de al menos un umbral o una zona.' : F.tipo === 'smo2' ? 'Pon el SmO2 basal y el mínimo.' : F.tipo === 'vam' ? 'Pon la duración y la distancia.' : 'Faltan los tiempos o las marcas.';
  if (F.tipo === 'compe' && !R.final && !R.T.length) return 'Pon la marca o los parciales.';
  if (F.tipo === 'compe' && String(F.d.mobj || '').trim() && !tiempo(F.d.mobj)) return 'La marca objetivo no se entiende: escríbela como 54,50.';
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
  + '.ts-acc{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between}.ts-acc:empty{display:none}.ts-acc3{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px}.ts-dos{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ts-tres{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.ts-adds{display:flex;flex-direction:column;gap:8px}'
  + '.ts-add{min-height:46px;border:1px dashed #9db5ee;border-radius:12px;background:var(--card);color:var(--pri);font-weight:800;font-size:14px;cursor:pointer;padding:0 12px}.ts-lnk{background:none;border:0;color:var(--pri);font-weight:700;font-size:14px;padding:6px 0;cursor:pointer;min-height:36px;text-align:left}'
  + '.ts-btn{min-height:46px;border:0;border-radius:12px;background:var(--pri);color:#fff;font-weight:800;font-size:14px;cursor:pointer;padding:0 12px}.ts-btn.ts-sec{background:var(--card);color:var(--ink);border:1px solid var(--line)}.ts-btn.ts-ok{background:#16a34a}.ts-abre{all:unset;display:flex;flex-direction:column;gap:10px;cursor:pointer}.ts-abre:focus-visible,.ts-fila:focus-visible,.ts-op:focus-visible,.ts-add:focus-visible,.ts-lnk:focus-visible,.ts-btn:focus-visible,.ts-seg button:focus-visible,.ts-pills button:focus-visible{outline:3px solid #93b4ff;outline-offset:2px}'
  + '.ts-tab{display:flex;flex-direction:column;font-size:13px}.ts-tab div{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:6px;padding:6px 0;border-top:1px solid var(--line);align-items:center}.ts-tab div:first-child{border-top:0}.ts-tab span{color:var(--mut);font-weight:700}.ts-tab b{font-variant-numeric:tabular-nums;text-align:right}.ts-t3 div{grid-template-columns:1.2fr 1fr 1fr}.ts-t4 div{grid-template-columns:1.3fr 1fr 1fr 1fr}.ts-t5 div{grid-template-columns:1.6fr repeat(4,1fr);font-size:12px}.ts-t6 div{grid-template-columns:1fr repeat(5,1fr);font-size:12px}'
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
G.TS = { rumbo, flecha, densidad, enRecta, windy, meteoCorto, meteoHTML, conMeteo, OMET, mssDe, perfilSalto, sfvOpt, hSalto, potDe, nivel, EXPL, TT, SEC, ORDEN, calc: C, clave, grupo: histGrupo, navG, marcasUC, vista, detalle, informe, nav, form, clic, input, valida, limpia, desde, resumen, nuevoD, CSS, tiempo, fT, fDia, fDiaL, perfilFV, barras, linea, chipEst, serie, curva, compara, nuevaRef, refDesde, NC, ncRefs, ncK, ncNivel, ncTipo, ncRitmo, refSx };
})(typeof window !== 'undefined' ? window : globalThis);
