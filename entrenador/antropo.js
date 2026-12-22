/* Antropometría · módulo compartido por la app del atleta y la del entrenador.
   Las 26 medidas de la pestaña «Datos» de la hoja de cineantropometría (columnas E a AD, en el mismo orden) y sus fórmulas:
   Σ 6 y Σ 8 pliegues; % de grasa de Carter con Σ 6 (hombres 0,1051·Σ6 + 2,585; mujeres 0,1548·Σ6 + 3,58; de 18 a 60 años);
   masa grasa y masa libre de grasa; somatotipo de Heath-Carter (cada componente, como mínimo 0,1); somatocarta
   (X = ecto − endo, Y = 2·meso − endo − ecto) y asimetrías derecha/izquierda (|D − I| / mayor).
   Un registro: {id, dia, d:{alt, peso, pan_d … pnt, sx:'h'|'m'}, obs, arch:[{fid,n,tipo}], por: at|ent} */
(function (G) {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { if (v == null || v === '') return null; const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) && x > 0 ? x : null; };
const n = (x, d) => (x == null || !isFinite(x)) ? '—' : Number(x).toLocaleString('es-ES', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
const r = (x, d) => Math.round(x * Math.pow(10, d)) / Math.pow(10, d);
const sg = (x, d) => { const v = r(x, d); return v === 0 ? '=' : (v > 0 ? '+' : '−') + n(Math.abs(v), d); };
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const pD = iso => String(iso || '').split('-');
const fDia = iso => { const p = pD(iso); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0].slice(2) : ''; };
const fDiaL = iso => { const p = pD(iso); return p.length === 3 ? (+p[2]) + ' ' + MES[+p[1] - 1].slice(0, 3) + ' ' + p[0] : ''; };
const fMes = iso => { const p = pD(iso); return p.length === 3 ? MES[+p[1] - 1].slice(0, 3) + ' ' + p[0] : ''; };
const fMesC = iso => { const p = pD(iso); return p.length === 3 ? MES[+p[1] - 1].slice(0, 3) + ' ' + p[0].slice(2) : ''; };
const AZ = '#2f5fd0', NA = '#f97316', VE = '#16a34a', GR = '#94a3b8';

// ---------- las medidas ----------
const SECS = [
  ['Básicos', [['alt', 'Altura', 'cm'], ['peso', 'Peso', 'kg']]],
  ['Perímetros (cm)', [['pan', 'Pantorrilla', '', 'f'], ['mb', 'Muslo bajo', '', 'm'], ['mm', 'Muslo medio', '', 'm'], ['ma', 'Muslo alto', '', 'm'], ['br', 'Brazo relajado', '', 'm'],
    ['brc', 'Brazo derecho contraído', 'cm'], ['cin', 'Cintura', 'cm'], ['pec', 'Pecho', 'cm'], ['cue', 'Cuello', 'cm']]],
  ['Diámetros (cm)', [['hum', 'Biepicondíleo húmero', 'cm'], ['fem', 'Bicondíleo fémur', 'cm']]],
  ['Pliegues (mm)', [['bic', 'Bicipital', 'mm'], ['tri', 'Tricipital', 'mm'], ['sub', 'Subescapular', 'mm'], ['sup', 'Supraespinal', 'mm'], ['ili', 'Iliocrestal', 'mm'], ['abd', 'Abdominal', 'mm'], ['mus', 'Muslo', 'mm'], ['pnt', 'Pantorrilla', 'mm']]]
];
const ORDEN = [], NOM = {}, UNI = {}, BASE = {};
SECS.forEach(([, filas]) => filas.forEach(([k, nm, u, g]) => {
  if (u) { ORDEN.push(k); NOM[k] = nm; UNI[k] = u; BASE[k] = k; return; }
  [['d', 'derech'], ['i', 'izquierd']].forEach(([l, t]) => { const kk = k + '_' + l; ORDEN.push(kk); NOM[kk] = nm + ' ' + t + (g === 'f' ? 'a' : 'o'); UNI[kk] = 'cm'; BASE[kk] = k; });
}));
const PLI = ['bic', 'tri', 'sub', 'sup', 'ili', 'abd', 'mus', 'pnt'], S6K = ['tri', 'sub', 'sup', 'abd', 'mus', 'pnt'];
const PN = { bic: 'Bicipital', tri: 'Tricipital', sub: 'Subescapular', sup: 'Supraespinal', ili: 'Iliocrestal', abd: 'Abdominal', mus: 'Muslo', pnt: 'Pantorrilla' };
const PER = [['pan', 'Pantorrilla', 'f'], ['mb', 'Muslo bajo', 'm'], ['mm', 'Muslo medio', 'm'], ['ma', 'Muslo alto', 'm'], ['br', 'Brazo', 'm']];
const DIAM = ['hum', 'fem'];
// lo que se sale de esto es casi seguro un error al escribir (365 en vez de 36,5)
const rango = k => k === 'alt' ? [100, 230] : k === 'peso' ? [30, 200] : PLI.includes(k) ? [1, 60] : DIAM.includes(k) ? [3, 20] : [15, 150];

// ---------- cálculos (los de la hoja) ----------
function anios(nac, dia) { const a = Date.parse(nac), b = Date.parse(dia); return isFinite(a) && isFinite(b) ? (b - a) / (365.25 * 864e5) : null; }
function tipoSoma(s) {
  const V = { endo: s[0], meso: s[1], ecto: s[2] }, vs = s.slice();
  if (Math.max(...vs) - Math.min(...vs) <= 1) return 'Central';
  const o = ['endo', 'meso', 'ecto'].sort((a, b) => V[b] - V[a]);
  const SUS = { endo: 'Endomorfo', meso: 'Mesomorfo', ecto: 'Ectomorfo' }, ADJ = { endo: 'endomórfico', meso: 'mesomórfico', ecto: 'ectomórfico' };
  if (V[o[0]] - V[o[1]] <= 0.5) return { 'endo-meso': 'Mesomorfo-endomorfo', 'ecto-meso': 'Mesomorfo-ectomorfo', 'ecto-endo': 'Endomorfo-ectomorfo' }[[o[0], o[1]].sort().join('-')];
  if (V[o[1]] - V[o[2]] <= 0.5) return SUS[o[0]] + ' balanceado';
  return SUS[o[0]] + ' ' + ADJ[o[1]];
}
function calc(d, dia, nac) {
  d = d || {};
  const g = k => num(d[k]), todos = ks => ks.every(k => g(k) != null), suma = ks => todos(ks) ? ks.reduce((a, k) => a + g(k), 0) : null;
  const s6 = suma(S6K), s8 = suma(PLI), edad = nac ? anios(nac, dia) : null, peso = g('peso'), alt = g('alt');
  let grasa = null, sinGrasa = '';
  if (s6 == null) sinGrasa = 'faltan pliegues';
  else if (d.sx !== 'h' && d.sx !== 'm') sinGrasa = 'elige la fórmula';
  else if (edad != null && (edad < 18 || edad > 60)) sinGrasa = 'la fórmula es para 18 a 60 años';
  else grasa = d.sx === 'h' ? 0.1051 * s6 + 2.585 : 0.1548 * s6 + 3.58;
  const mg = grasa != null && peso ? peso * grasa / 100 : null, mlg = mg != null ? peso - mg : null;
  const s3 = alt && todos(['tri', 'sub', 'sup']) ? (g('tri') + g('sub') + g('sup')) * 170.18 / alt : null;
  const en = s3 != null ? Math.max(0.1, -0.7182 + 0.1451 * s3 - 0.00068 * s3 * s3 + 0.0000014 * s3 * s3 * s3) : null;
  const me = todos(['alt', 'hum', 'fem', 'brc', 'tri', 'pan_d', 'pnt']) ? Math.max(0.1, 0.858 * g('hum') + 0.601 * g('fem') + 0.188 * (g('brc') - g('tri') / 10) + 0.161 * (g('pan_d') - g('pnt') / 10) - 0.131 * alt + 4.5) : null;
  const hwr = alt && peso ? alt / Math.cbrt(peso) : null;
  const ec = hwr == null ? null : hwr >= 40.75 ? 0.732 * hwr - 28.58 : hwr > 38.25 ? 0.463 * hwr - 17.63 : 0.1;
  const soma = en != null && me != null && ec != null ? [en, me, ec] : null;
  const asim = PER.map(([k, nm, gen]) => { const a = g(k + '_d'), b = g(k + '_i'); return { k, nm, gen, d: a, i: b, a: a && b ? Math.abs(a - b) / Math.max(a, b) * 100 : null }; });
  const conA = asim.filter(x => x.a != null), mayor = conA.length ? conA.reduce((a, b) => b.a > a.a ? b : a) : null;
  return { s6, s8, grasa, sinGrasa, mg, mlg, peso, en, me, ec, soma, xy: soma ? [ec - en, 2 * me - en - ec] : null, tipo: soma ? tipoSoma(soma) : '', asim, mayor, faltan: ORDEN.filter(k => g(k) == null), edad };
}
// Temporada: de septiembre a agosto (la de 2023-24 va del 1-9-2023 al 31-8-2024).
const MES_INI = 9, tempDe = dia => { const p = pD(dia).map(Number); return p[1] >= MES_INI ? p[0] : p[0] - 1; }, tempLab = a => a + '-' + String(a + 1).slice(2);
// La medición más cercana a un año antes de la i (entre 9,5 y 14,5 meses antes); con key, solo las que tienen ese sumatorio.
function haceUn(L, i, R, key) {
  const t = Date.parse(L[i].dia) - 365.25 * 864e5; let b = -1, bd = 76 * 864e5;
  for (let j = 0; j < i; j++) { if (key && R[j][key] == null) continue; const d = Math.abs(Date.parse(L[j].dia) - t); if (d < bd) { bd = d; b = j; } }
  return b;
}
// El mejor sumatorio (el más bajo) de cada temporada, de la más antigua a la más nueva.
function temporadas(L, R, key) {
  const T = {};
  L.forEach((it, i) => { if (R[i][key] == null) return; const a = tempDe(it.dia), t = T[a] || (T[a] = { a, lab: tempLab(a), idx: [], mej: i }); t.idx.push(i); if (R[i][key] < R[t.mej][key]) t.mej = i; });
  return Object.values(T).sort((x, y) => x.a - y.a).map(t => Object.assign(t, { n: t.idx.length, v: R[t.mej][key] }));
}
const ordena = L => L.slice().sort((a, b) => a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : (a.t || 0) - (b.t || 0));
function frase(x) {
  if (!x || x.a == null) return '';
  if (r(x.a, 1) === 0) return (x.gen === 'f' ? 'La ' : 'El ') + x.nm.toLowerCase() + ' mide lo mismo en los dos lados.';
  const o = x.gen === 'f' ? 'a' : 'o', mas = x.d > x.i ? 'derech' : 'izquierd', menos = x.d > x.i ? 'izquierd' : 'derech';
  return (x.gen === 'f' ? 'La ' : 'El ') + x.nm.toLowerCase() + ' ' + mas + o + ' es un ' + n(x.a, 1) + ' % más grande que ' + (x.gen === 'f' ? 'la ' : 'el ') + menos + o;
}

// ---------- gráficas ----------
function pasoBonito(rg, k) { const c = [0.5, 1, 2, 2.5, 5, 10, 20, 25, 50]; return c.find(s => rg / s <= k) || 50; }
function evoSvg(P, o) {   // P: [{v, l, mejor, comp, ahora}] del más antiguo al más nuevo
  const vs = P.map(p => p.v).filter(v => v != null); if (vs.length < 2) return '';
  const W = 340, H = 176, pl = 34, pr = 14, pt = 26, pb = 26;
  let lo = Math.min(...vs), hi = Math.max(...vs); const pad = Math.max((hi - lo) * 0.3, 1);
  const st = pasoBonito(hi - lo + 2 * pad, 4); lo = Math.floor((lo - pad) / st) * st; hi = Math.ceil((hi + pad * 0.6) / st) * st; if (lo < 0) lo = 0;
  const k = P.length, x = i => k === 1 ? (pl + W - pr) / 2 : pl + 10 + i * (W - pl - pr - 20) / (k - 1), y = v => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo));
  let s = '<svg class="ts-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.titulo) + '">';
  for (let t = lo; t <= hi + 1e-9; t += st) s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(t).toFixed(1) + '" y2="' + y(t).toFixed(1) + '" stroke="currentColor" opacity=".12"/><text x="' + (pl - 5) + '" y="' + (y(t) + 3.5).toFixed(1) + '" font-size="10" text-anchor="end" fill="currentColor" opacity=".7">' + esc(n(t, st < 1 ? 1 : 0)) + '</text>';
  const ok = P.map((p, i) => [p, i]).filter(([p]) => p.v != null);
  s += '<path d="' + ok.map(([p, i], j) => (j ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ') + '" fill="none" stroke="' + AZ + '" stroke-width="2.5"/>';
  const paso = Math.ceil(k / 8);
  ok.forEach(([p, i]) => {
    if (p.comp) s += '<circle cx="' + x(i) + '" cy="' + y(p.v) + '" r="9" fill="none" stroke="' + NA + '" stroke-width="2.5"/>';
    s += '<circle cx="' + x(i) + '" cy="' + y(p.v) + '" r="' + (p.mejor || p.ahora ? 5.5 : 4) + '" fill="' + (p.mejor ? VE : AZ) + '"/>';
    if (k <= 10 || p.mejor || p.comp || p.ahora || i % paso === 0) s += '<text x="' + x(i) + '" y="' + (y(p.v) - 12) + '" font-size="11" font-weight="800" text-anchor="middle" fill="' + (p.mejor ? VE : 'currentColor') + '">' + esc(n(p.v, 1)) + '</text>';
  });
  P.forEach((p, i) => { if (k <= 7 || i % paso === 0 || i === k - 1) s += '<text x="' + x(i) + '" y="' + (H - 7) + '" font-size="10" text-anchor="middle" fill="currentColor" opacity="' + (p.ahora ? 1 : .75) + '"' + (p.ahora ? ' font-weight="800"' : '') + '>' + esc(p.l) + '</text>'; });
  return s + '</svg>';
}
function somaSvg(P, zoom) {   // P: [{xy, que:'ahora'|'comp'|'otro', l}]
  const W = 330, H = 300, AW = 306, AH = 276;
  let Z = { x0: -8, x1: 8, y0: -10, y1: 13 };
  if (zoom) {
    const xs = P.map(p => p.xy[0]), ys = P.map(p => p.xy[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    let sx = Math.max(4, Math.max(...xs) - Math.min(...xs) + 3), sy = Math.max(...ys) - Math.min(...ys) + 3;
    sx = Math.max(sx, sy * AW / AH); sy = sx * AH / AW;
    Z = { x0: cx - sx / 2, x1: cx + sx / 2, y0: cy - sy / 2, y1: cy + sy / 2 };
  }
  const px = x => 12 + (x - Z.x0) / (Z.x1 - Z.x0) * AW, py = y => 288 - (y - Z.y0) / (Z.y1 - Z.y0) * AH, Pt = (x, y) => px(x).toFixed(1) + ' ' + py(y).toFixed(1);
  let s = '<svg class="ts-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Somatocarta"><defs><clipPath id="anClip"><rect x="12" y="12" width="' + AW + '" height="' + AH + '"/></clipPath></defs><g clip-path="url(#anClip)">';
  if (zoom) for (let t = Math.ceil(Z.x0); t <= Z.x1; t++) s += '<line x1="' + px(t).toFixed(1) + '" x2="' + px(t).toFixed(1) + '" y1="12" y2="288" stroke="currentColor" opacity=".08"/>';
  if (zoom) for (let t = Math.ceil(Z.y0); t <= Z.y1; t++) s += '<line x1="12" x2="318" y1="' + py(t).toFixed(1) + '" y2="' + py(t).toFixed(1) + '" stroke="currentColor" opacity=".08"/>';
  s += '<path d="M' + Pt(0, 12) + 'Q' + Pt(-6.5, 6) + ' ' + Pt(-7, -6) + 'Q' + Pt(0, -12) + ' ' + Pt(7, -6) + 'Q' + Pt(6.5, 6) + ' ' + Pt(0, 12) + 'Z" fill="none" stroke="currentColor" opacity=".35" stroke-width="1.5"/>';
  s += '<path d="M' + Pt(0, -9) + 'L' + Pt(0, 12) + 'M' + Pt(-7, -6) + 'L' + Pt(5, 4.2857) + 'M' + Pt(-5, 4.2857) + 'L' + Pt(7, -6) + '" stroke="currentColor" opacity=".2" stroke-width="1"/>';
  const otros = P.filter(p => p.que === 'otro');
  if (otros.length) {
    const ruta = P.filter(p => p.que !== 'nada');
    s += '<path d="' + ruta.map((p, i) => (i ? 'L' : 'M') + Pt(p.xy[0], p.xy[1])).join(' ') + '" fill="none" stroke="' + GR + '" stroke-width="1.5" stroke-dasharray="3 3"/>';
    otros.forEach(p => { s += '<circle cx="' + px(p.xy[0]).toFixed(1) + '" cy="' + py(p.xy[1]).toFixed(1) + '" r="3.5" fill="' + GR + '"/>'; });
  }
  s += '</g>';
  const tx = (t, x, y, anc, col, w) => '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" font-size="11" font-weight="' + (w || 800) + '" text-anchor="' + anc + '" fill="' + col + '">' + esc(t) + '</text>';
  if (!zoom) s += tx('MESOMORFO', px(0), py(12) - 4 < 12 ? 22 : py(12) - 4, 'middle', 'currentColor') + tx('ENDOMORFO', px(-7) - 2, py(-6) + 16, 'start', 'currentColor') + tx('ECTOMORFO', px(7) + 2, py(-6) + 16, 'end', 'currentColor');
  else {
    for (let t = Math.ceil(Z.x0); t <= Z.x1; t++) s += '<text x="' + px(t).toFixed(1) + '" y="298" font-size="9.5" text-anchor="middle" fill="currentColor" opacity=".6">' + t + '</text>';
    for (let t = Math.ceil(Z.y0); t <= Z.y1; t++) s += '<text x="9" y="' + (py(t) + 3).toFixed(1) + '" font-size="9.5" text-anchor="end" fill="currentColor" opacity=".6">' + t + '</text>';
  }
  const a = P.find(p => p.que === 'ahora'), c = P.find(p => p.que === 'comp');
  if (otros.length) { const p0 = otros[0]; s += tx(p0.l, px(p0.xy[0]) + 7, py(p0.xy[1]) + 4, 'start', 'currentColor', 700); }
  if (c) { s += '<circle cx="' + px(c.xy[0]).toFixed(1) + '" cy="' + py(c.xy[1]).toFixed(1) + '" r="6" fill="' + NA + '"/>'; s += tx(c.l, px(c.xy[0]) - 9, py(c.xy[1]) + (a && c.xy[1] <= a.xy[1] ? 14 : -8), 'end', '#c2410c'); }
  if (a) { s += '<circle cx="' + px(a.xy[0]).toFixed(1) + '" cy="' + py(a.xy[1]).toFixed(1) + '" r="6" fill="' + AZ + '"/>'; s += tx(a.l, px(a.xy[0]) + 9, py(a.xy[1]) + (c && c.xy[1] > a.xy[1] ? 14 : -8), 'start', AZ); }
  return s + '</svg>';
}

// ---------- vista ----------
const btnV = (arg, t, on, cls) => '<button type="button" class="' + (cls || 'ts-lnk') + '" data-act="anv" data-arg="' + esc(arg) + '"' + (on != null ? ' aria-pressed="' + !!on + '"' : '') + '>' + t + '</button>';
const quien = (it, o) => it.por === 'ent' ? (it.pn ? (o.pid && it.pid === o.pid ? 'La apuntaste tú' : 'La apuntó ' + it.pn) : o.quien === 'ent' && !o.pid ? 'La apuntaste tú' : 'La apuntó tu entrenador') : (o.quien === 'ent' ? 'La apuntó el atleta' : 'La apuntaste tú');
const puedeCambiar = (it, o) => !o.lee && (o.quien === 'ent' ? !o.pid || it.pid === o.pid : it.por !== 'ent');
function difCls(dif, mejor) { if (!mejor || r(dif, 1) === 0) return 'an-neu'; return (mejor === 'menos' ? dif < 0 : dif > 0) ? 'an-mej' : 'an-peor'; }
function kp(t, va, vc, d, u, mejor, cFe, extra) {
  const v = va == null ? '—' : n(va, d) + u;
  let sm = extra || '';
  if (va != null && vc != null) { const dif = va - vc; sm = esc(cFe) + ': ' + n(vc, d) + u + ' · <em class="' + difCls(dif, mejor) + '">' + sg(dif, d) + u + '</em>'; }
  return '<div><span>' + esc(t) + '</span><b>' + v + '</b>' + (sm ? '<small>' + sm + '</small>' : '') + '</div>';
}
function vacio(o) {
  return '<div class="ts-card"><h3>Todavía no hay mediciones</h3><p class="ts-nota">Cineantropometría (ISAK): peso, perímetros, diámetros y pliegues. Con cada medición salen solos el sumatorio de pliegues, el % de grasa, el somatotipo y las asimetrías, y su evolución.</p></div>' + anadir(o);
}
function anadir(o) {
  if (!o.puede) return '';
  if (o.quien === 'ent') return '<div class="ts-card"><h3>Añadir una medición</h3><p class="ts-nota">La apuntas tú. Al atleta le sale como «de tu entrenador» y no la puede cambiar.</p><button class="ts-btn" data-act="anNuevo" data-arg="mano">Añadir una medición</button></div>';
  return '<div class="ts-card"><h3>Añadir una medición</h3><p class="ts-nota">Te mide tu entrenador y la apuntas tú en el móvil, o subes una foto de la hoja. Son las 26 medidas de siempre: el sumatorio, el somatotipo, el % de grasa y las asimetrías salen solos.</p>'
    + '<button class="ts-btn" data-act="anNuevo" data-arg="mano">Lo apunto yo mientras me miden</button><button class="ts-btn ts-sec" data-act="anNuevo" data-arg="foto">Con una foto de la hoja</button>'
    + '<p class="ts-sub">Con la foto, de momento las medidas las pasa tu entrenador o las pasas tú; que la app las lea sola llegará con el asistente.</p></div>';
}
function vista(items, V, o) {
  o = o || {};
  const L = ordena(items || []);
  if (V.det) { const it = L.find(x => x.id === V.det); if (it) return detalle(it, L, o); V.det = null; }
  if (V.lista) return lista(L, o);
  if (!L.length) return vacio(o);
  const N = V.suma === 8 ? 8 : 6, key = N === 8 ? 's8' : 's6', R = L.map(it => calc(it.d, it.dia, o.nac)), ult = L.length - 1, su = o.quien === 'ent' ? 'Su' : 'Tu';
  const TT = temporadas(L, R, key);
  if (V.tcmp != null) { const j = TT.findIndex(t => t.a === +V.tcmp); if (j > 0) { V.base = L[TT[j].mej].id; V.comp = L[TT[j - 1].mej].id; } V.tcmp = null; V.elige = false; }
  let ia = V.base ? L.findIndex(x => x.id === V.base) : -1; if (ia < 0) ia = ult;
  const esUlt = ia === ult, A = L[ia], RA = R[ia];
  let ci = V.comp ? L.findIndex(x => x.id === V.comp) : -1; if (ci < 0 || ci >= ia) ci = ia - 1;
  const C = ci >= 0 ? L[ci] : null, RC = C ? R[ci] : null, h1 = ia > 0 ? haceUn(L, ia, R, null) : -1;
  const mesRep = {}; L.forEach(it => { const m = fMesC(it.dia); mesRep[m] = (mesRep[m] || 0) + 1; });
  const et = it => mesRep[fMesC(it.dia)] > 1 ? fDia(it.dia) : fMesC(it.dia), cFe = C ? et(C) : '', etA = et(A), nA = esUlt ? 'Ahora' : etA;
  let mej = -1; R.forEach((x, i) => { if (x[key] != null && (mej < 0 || x[key] < R[mej][key])) mej = i; });
  let h = '<p class="ts-sub">Cineantropometría (ISAK) · ' + L.length + (L.length === 1 ? ' medición' : ' mediciones' + ' desde ' + fMes(L[0].dia)) + ' · la última, ' + fDiaL(L[ult].dia) + '</p>';
  if (L.length > 2) h += '<div class="an-grupo"><span class="an-gt">Medición principal:</span><div class="an-base"><b>' + esc(fDiaL(A.dia)) + '</b><small>' + (esUlt ? 'la última' : 'no es la última') + '</small>'
    + btnV('elige', V.elige ? 'Cerrar' : 'Elegir otra') + (esUlt ? '' : btnV('base:', 'Volver a la última')) + '</div>'
    + (V.elige ? '<div class="ts-pills">' + L.map((it, i) => ({ it, i })).reverse().map(({ it, i }) => '<button type="button" data-act="anv" data-arg="base:' + esc(it.id) + '" aria-pressed="' + (i === ia) + '">' + (i === mej ? '★ ' : '') + esc(et(it)) + '</button>').join('') + '</div>' : '') + '</div>';
  if (RA.faltan.length) h += '<div class="ts-aviso">' + (esUlt ? 'A la última medición' : 'A la medición del ' + esc(fDiaL(A.dia))) + ' le faltan ' + RA.faltan.length + (RA.faltan.length === 1 ? ' medida' : ' medidas') + ': ' + esc(RA.faltan.slice(0, 6).map(k => NOM[k].toLowerCase()).join(', ') + (RA.faltan.length > 6 ? '…' : '.')) + (puedeCambiar(A, o) && o.puede ? ' ' + '<button class="ts-lnk" data-act="anEditar" data-arg="' + esc(A.id) + '">Completarla</button>' : '') + '</div>';
  if (C) h += '<div class="an-grupo"><span class="an-gt">Comparar ' + (esUlt ? '«ahora» (' + esc(etA) + ')' : 'la de ' + esc(etA)) + ' con:</span><div class="ts-pills">' + L.slice(0, ia).map((it, i) => ({ it, i })).reverse().map(({ it, i }) => '<button type="button" data-act="anv" data-arg="comp:' + esc(it.id) + '" aria-pressed="' + (i === ci) + '">' + (i === mej ? '★ ' : '') + esc(et(it)) + (i === h1 ? ' · hace 1 año' : '') + '</button>').join('') + '</div></div>';
  else if (L.length > 1) h += '<p class="ts-sub">Es la primera medición: no hay ninguna anterior con la que compararla.</p>';
  h += '<div class="an-grupo"><span class="an-gt">Sumatorio de pliegues:</span><div class="ts-seg an-seg2">' + btnV('suma:6', 'Σ 6', N === 6, 'an-sb') + btnV('suma:8', 'Σ 8', N === 8, 'an-sb') + '</div><p class="ts-sub">' + (N === 8 ? 'Σ 8: bicipital, tricipital, subescapular, supraespinal, iliocrestal, abdominal, muslo y pantorrilla. El % de grasa (Carter) se calcula siempre con Σ 6.' : 'Σ 6: los de Carter (sin bicipital ni iliocrestal). Con Σ 8 se suman los dos.') + '</p></div>';
  // resumen
  const som = x => x.soma ? x.soma.map(v => n(v, 1)).join(' · ') : '—';
  const M = mej >= 0 ? R[mej] : null;
  h += '<div class="ts-card"><div class="an-kpis">'
    + kp('Peso', RA.peso, RC && RC.peso, 1, ' kg', null, cFe)
    + kp('Σ ' + N + ' pliegues', RA[key], RC && RC[key], 1, ' mm', 'menos', cFe, RA[key] == null ? 'faltan pliegues' : '')
    + kp(N === 8 ? 'Grasa (Carter, con Σ 6)' : 'Grasa (Carter)', RA.grasa, RC && RC.grasa, 1, ' %', 'menos', cFe, RA.grasa == null ? RA.sinGrasa : '')
    + kp('Masa libre de grasa', RA.mlg, RC && RC.mlg, 1, ' kg', 'mas', cFe, RA.mlg == null ? (RA.grasa == null ? 'con el % de grasa' : 'falta el peso') : '')
    + '<div><span>Somatotipo</span><b>' + som(RA) + '</b><small>' + esc(RA.tipo || 'endo · meso · ecto') + (RC && RC.soma ? ' · ' + esc(cFe) + ': ' + som(RC) : '') + '</small></div>'
    + (M ? '<div><span>Tu mejor Σ ' + N + '</span><b>' + n(M[key], 1) + ' mm</b><small>' + esc(fMes(L[mej].dia)) + (mej !== ia && RA[key] != null ? ' · ' + (esUlt ? 'ahora' : esc(etA)) + ' <em class="an-neu">' + sg(RA[key] - M[key], 1) + ' mm</em>' : mej === ia ? (esUlt ? ' · es la de ahora' : ' · es esta') : '') + '</small></div>' : '')
    + '</div><p class="ts-sub">Cambio = ' + (esUlt ? 'ahora' : esc(etA)) + ' − comparación. Un cambio no es, por sí solo, una mejora.</p></div>';
  // evolución del sumatorio
  if (L.length > 1 && R.filter(x => x[key] != null).length > 1) {
    h += '<div class="ts-card"><div class="ts-ch"><h3>Σ ' + N + ' pliegues (mm)</h3>' + (M ? '<span class="an-best">★ Tu mejor: ' + n(M[key], 1) + ' · ' + esc(fMes(L[mej].dia)) + '</span>' : '') + '</div>'
      + evoSvg(L.map((it, i) => ({ v: R[i][key], l: et(it), mejor: i === mej, comp: i === ci, ahora: i === ia })), { titulo: 'Evolución del sumatorio de ' + N + ' pliegues' })
      + '<p class="ts-ley"><i class="an-dot" style="background:' + VE + '"></i>Tu mejor (menos pliegues)<i class="an-ring"></i>Con la que comparas</p></div>';
  }
  // por temporadas: el mejor Σ de cada una y el cambio frente a la anterior
  if (TT.length > 1) {
    const MB = TT.reduce((a, t) => t.v < a.v ? t : a);
    h += '<div class="ts-card"><h3>Por temporadas · Σ ' + N + ' (mm)</h3><p class="ts-sub">' + su + ' mejor Σ ' + N + ' de cada temporada (de septiembre a agosto) y el cambio frente a la temporada anterior.</p>'
      + evoSvg(TT.map(t => ({ v: t.v, l: t.lab, mejor: t === MB, comp: false, ahora: t.idx.indexOf(ia) >= 0 })), { titulo: 'Mejor sumatorio de ' + N + ' pliegues de cada temporada' })
      + '<div class="an-tem"><div class="an-th"><span>Temporada</span><span>Mejor Σ ' + N + '</span><span>Cambio</span><span></span></div>'
      + TT.map((t, j) => { const p = j > 0 ? TT[j - 1] : null, d = p ? t.v - p.v : null;
        return '<div><span><b>' + t.lab + '</b><small>' + t.n + (t.n === 1 ? ' medición' : ' mediciones') + '</small></span><span><b>' + (t === MB ? '★ ' : '') + n(t.v, 1) + '</b><small>' + esc(fDiaL(L[t.mej].dia)) + '</small></span><em class="' + (d == null ? 'an-neu' : difCls(d, 'menos')) + '">' + (d == null ? '' : sg(d, 1)) + '</em>'
          + (p ? '<button type="button" class="ts-lnk" data-act="anv" data-arg="tcmp:' + t.a + '" aria-label="Comparar la mejor de ' + t.lab + ' con la mejor de ' + p.lab + '">Comparar</button>' : '<span></span>') + '</div>'; }).reverse().join('')
      + '</div><p class="ts-sub">«Comparar» pone arriba la mejor de esa temporada frente a la mejor de la anterior. Un cambio no es, por sí solo, una mejora.</p></div>';
  }
  // pliegue a pliegue
  const PK = N === 8 ? PLI : S6K, va = PK.map(k => num(A.d[k])), vc = PK.map(k => C ? num(C.d[k]) : null), todas = va.concat(vc).filter(v => v != null);
  if (todas.length) {
    const lo = Math.max(0, Math.floor(Math.min(...todas) - 1)), hi = Math.max(...todas) * 1.08, w = v => Math.max(3, (v - lo) / (hi - lo) * 100).toFixed(1);
    h += '<div class="ts-card"><h3>Pliegue a pliegue (mm)</h3><p class="ts-ley"><i class="an-dot" style="background:' + AZ + '"></i>' + (esUlt ? 'Ahora' : esc(fDiaL(A.dia))) + (C ? '<i class="an-dot" style="background:' + NA + '"></i>' + esc(fDiaL(C.dia)) : '') + '</p><div class="an-pls">'
      + PK.map((k, j) => {
        const a = va[j], c = vc[j], d = a != null && c != null ? a - c : null;
        const bar = (v, col) => v == null ? '<div class="an-bar"><span class="an-sin">—</span></div>' : '<div class="an-bar"><i style="width:' + w(v) + '%;background:' + col + '"></i><b>' + n(v, 1) + '</b></div>';
        return '<div class="an-pl"><span>' + PN[k] + '</span><div>' + bar(a, AZ) + (C ? bar(c, NA) : '') + '</div><em class="' + (d == null ? 'an-neu' : difCls(d, 'menos')) + '">' + (d == null ? '' : sg(d, 1)) + '</em></div>';
      }).join('')
      + '</div>' + (lo > 0 ? '<p class="ts-sub">Las barras empiezan en ' + lo + ' mm para que se vean las diferencias.</p>' : '') + '</div>';
  }
  // somatocarta
  if (RA.xy) {
    const zoom = V.zoom !== false, tod = !!V.todas, P = [];
    L.forEach((it, i) => { if (!R[i].xy) return; const que = i === ia ? 'ahora' : i === ci ? 'comp' : tod ? 'otro' : null; if (que || tod) P.push({ xy: R[i].xy, que: que || 'otro', l: i === ia && esUlt ? 'Ahora · ' + et(it) : et(it) }); });
    const tab = [[nA, RA, 'an-az']].concat(RC && RC.soma ? [[cFe, RC, 'an-na']] : []);
    h += '<div class="ts-card"><div class="ts-ch"><h3>Somatocarta (Heath-Carter)</h3>' + btnV('zoom', zoom ? 'Ver entera' : 'Acercar', null, 'ts-btn ts-sec an-pq') + '</div>'
      + somaSvg(P, zoom)
      + (L.filter((x, i) => R[i].xy).length > 2 ? btnV('todas', tod ? 'Solo ahora y la comparación' : 'Ver todas mis mediciones', null) : '')
      + '<div class="ts-tab ts-t4 an-soma"><div><span></span><span>Endo</span><span>Meso</span><span>Ecto</span></div>'
      + tab.map(([t, x, cl]) => '<div><span class="' + cl + '">' + esc(t) + '</span><b>' + n(x.en, 1) + '</b><b>' + n(x.me, 1) + '</b><b>' + n(x.ec, 1) + '</b></div>').join('')
      + (RC && RC.soma ? '<div><span>Cambio</span><b>' + sg(RA.en - RC.en, 1) + '</b><b>' + sg(RA.me - RC.me, 1) + '</b><b>' + sg(RA.ec - RC.ec, 1) + '</b></div>' : '') + '</div>'
      + '<p class="ts-nota">' + esc(nA) + ': <b>' + esc(RA.tipo) + '</b>' + (RC && RC.tipo && RC.tipo !== RA.tipo ? ' (' + esc(cFe) + ': ' + esc(RC.tipo.toLowerCase()) + ')' : '') + '.</p></div>';
  } else if (R.some(x => x.xy)) {
    const falt = ['alt', 'peso', 'tri', 'sub', 'sup', 'hum', 'fem', 'brc', 'pan_d', 'pnt'].filter(k => num(A.d[k]) == null);
    h += '<div class="ts-card"><h3>Somatocarta (Heath-Carter)</h3><p class="ts-nota">Para el somatotipo de ' + (esUlt ? 'la última medición' : 'esta medición') + ' faltan: ' + esc(falt.map(k => NOM[k].toLowerCase()).join(', ')) + '. Cuando esté completa, saldrá aquí con las anteriores.</p></div>';
  }
  // perímetros D/I
  const per = RA.asim.filter(x => x.d != null || x.i != null);
  if (per.length) {
    h += '<div class="ts-card"><h3>Perímetros: derecha e izquierda (cm)</h3><div class="ts-tab an-per"><div><span></span><span>Der.</span><span>Izq.</span><span>Diferencia</span></div>'
      + per.map(x => { const xc = RC ? RC.asim.find(y => y.k === x.k) : null;
        return '<div><span>' + esc(x.nm) + '</span><b>' + n(x.d, 1) + '</b><b>' + n(x.i, 1) + '</b><b' + (x.a != null && x.a >= 2.5 ? ' class="an-alto"' : '') + '>' + (x.a == null ? '—' : n(x.a, 1) + ' %') + (xc && xc.a != null ? '<small>' + esc(cFe) + ': ' + n(xc.a, 1) + ' %</small>' : '') + '</b></div>'; }).join('')
      + '</div>';
    if (RA.mayor) { const altos = RA.asim.filter(x => x.a != null && x.a >= 2.5);
      h += '<p class="ts-nota">' + esc(frase(RA.mayor)) + (RA.mayor.a >= 2.5 ? ': es la diferencia más alta, por encima del 2,5 %.' : ': es la diferencia más alta.') + (altos.length > 1 ? ' También pasan del 2,5 %: ' + esc(altos.filter(x => x !== RA.mayor).map(x => x.nm.toLowerCase()).join(', ')) + '.' : RA.mayor.a < 2.5 ? ' Todas por debajo del 2,5 %.' : ' Las demás, por debajo.') + '</p>'; }
    h += '</div>';
  }
  h += '<button class="ts-add" data-act="anv" data-arg="lista">Ver todas las mediciones (' + L.length + ')</button>';
  return h + anadir(o);
}
function lista(L, o) {
  let h = '<div class="ts-acc">' + btnV('volver', '‹ Volver') + '</div><div class="ts-card"><h3>' + (o.quien === 'ent' ? 'Sus mediciones' : 'Tus mediciones') + '</h3>';
  h += L.slice().reverse().map(it => { const x = calc(it.d, it.dia, o.nac);
    return '<button class="ts-fila" data-act="anv" data-arg="det:' + esc(it.id) + '"><span class="ts-fi"><b>' + esc(fDiaL(it.dia)) + '</b><small>' + esc((it.por === 'ent' ? (it.pn ? (o.pid && it.pid === o.pid ? 'Tuya' : 'De ' + it.pn) : o.quien === 'ent' && !o.pid ? 'Tuya' : 'De tu entrenador') : (o.quien === 'ent' ? 'Del atleta' : 'Tuya')) + (x.faltan.length ? ' · faltan ' + x.faltan.length : '') + (it.sinEnviar ? ' · sin enviar' : '')) + '</small></span><span class="ts-fd"><b>' + (x.s6 != null ? 'Σ6 ' + n(x.s6, 1) : '—') + '</b><small>' + (x.peso ? n(x.peso, 1) + ' kg' : '') + '</small></span></button>'; }).join('');
  return h + '</div>' + anadir(o);
}
function detalle(it, L, o) {
  const i = L.indexOf(it), P = i > 0 ? L[i - 1] : null, X = calc(it.d, it.dia, o.nac), Y = P ? calc(P.d, P.dia, o.nac) : null, pf = P ? fMesC(P.dia) : '';
  let h = '<div class="ts-acc">' + btnV('volver', '‹ Volver') + '</div><div class="ts-card"><div class="ts-ch"><h3>Medición del ' + esc(fDiaL(it.dia)) + '</h3>' + (it.sinEnviar ? '<span class="ts-chip ts-p">Sin enviar</span>' : '') + '</div><p class="ts-sub">' + esc(quien(it, o)) + (P ? ' · frente a la de ' + esc(fDiaL(P.dia)) : '') + '</p>';
  if (X.faltan.length) h += '<div class="ts-aviso">Faltan ' + X.faltan.length + ': ' + esc(X.faltan.map(k => NOM[k].toLowerCase()).join(', ')) + '.</div>';
  const som = x => x && x.soma ? x.soma.map(v => n(v, 1)).join(' · ') : '—';
  h += '<div class="an-kpis">' + kp('Σ 6 pliegues', X.s6, Y && Y.s6, 1, ' mm', 'menos', pf) + kp('Σ 8 pliegues', X.s8, Y && Y.s8, 1, ' mm', 'menos', pf)
    + kp('Grasa (Carter)', X.grasa, Y && Y.grasa, 1, ' %', 'menos', pf, X.grasa == null ? X.sinGrasa : '') + kp('Masa libre de grasa', X.mlg, Y && Y.mlg, 1, ' kg', 'mas', pf)
    + '<div><span>Somatotipo</span><b>' + som(X) + '</b><small>' + esc(X.tipo || '') + '</small></div>'
    + '<div><span>Mayor asimetría</span><b>' + (X.mayor ? n(X.mayor.a, 1) + ' %' : '—') + '</b><small>' + (X.mayor ? esc(X.mayor.nm) + (X.mayor.a >= 2.5 ? ' · por encima del 2,5 %' : '') : 'derecha e izquierda') + '</small></div></div>';
  h += SECS.map(([t, filas]) => '<p class="ts-st">' + esc(t) + '</p><div class="ts-tab ts-t4"><div><span></span><span>Ahora</span><span>' + (P ? esc(pf) : '') + '</span><span>' + (P ? 'Cambio' : '') + '</span></div>'
    + filas.map(([k, nm, u]) => (u ? [k] : [k + '_d', k + '_i']).map(kk => { const a = num(it.d[kk]), b = P ? num(P.d[kk]) : null;
      return '<div><span>' + esc(u ? nm : NOM[kk]) + '</span><b>' + n(a, 1) + '</b><b>' + (P ? n(b, 1) : '') + '</b><b>' + (a != null && b != null ? sg(a - b, 1) : '') + '</b></div>'; }).join('')).join('') + '</div>').join('');
  h += '<p class="ts-sub">Fórmula de grasa: ' + (it.d.sx === 'h' ? 'Carter, hombres' : it.d.sx === 'm' ? 'Carter, mujeres' : 'sin elegir') + '.</p>';
  if (it.obs) h += '<p class="ts-nota"><b>Notas:</b> ' + esc(it.obs) + '</p>';
  if ((it.arch || []).length) h += '<p class="ts-st">Archivos</p>' + it.arch.map(a => '<div class="ts-acc"><span>📎 ' + esc(a.n) + '</span><button class="ts-lnk" data-act="anArch" data-arg="' + esc(a.fid) + '">Abrir</button></div>').join('');
  h += '</div>';
  if (o.quien === 'ent') h += '<div class="ts-card"><h3>Pasarla a tu hoja</h3><p class="ts-nota">Copia las 26 medidas en el orden de la pestaña «Datos» y pégalas en la columna E (Altura) de una fila nueva. La fecha y el nombre van en A y B, y el sexo en AK' + (it.d.sx ? ' («' + (it.d.sx === 'h' ? 'Hombre' : 'Mujer') + '»)' : '') + '.</p><button class="ts-btn ts-sec" data-act="anCopiar" data-arg="' + esc(it.id) + '">Copiar para tu hoja</button></div>';
  if (o.puede && puedeCambiar(it, o)) h += '<div class="ts-acc3"><button class="ts-btn" data-act="anEditar" data-arg="' + esc(it.id) + '">Cambiar</button><button class="ts-btn ts-sec" data-act="anBorrar" data-arg="' + esc(it.id) + '">Borrar</button></div>';
  else if (o.quien === 'at') h += '<p class="ts-sub">La apuntó ' + esc(it.pn || 'tu entrenador') + '. Si ves algún error, díselo a tu entrenador.</p>';
  return h;
}
function nav(arg, V) {
  const s = String(arg), i = s.indexOf(':'), a = i < 0 ? s : s.slice(0, i), b = i < 0 ? '' : s.slice(i + 1);
  if (a === 'comp') V.comp = b;
  else if (a === 'base') { V.base = b; V.elige = false; }
  else if (a === 'elige') V.elige = !V.elige;
  else if (a === 'tcmp') V.tcmp = b;
  else if (a === 'gord') V.gord = b;
  else if (a === 'suma') V.suma = +b === 8 ? 8 : 6;
  else if (a === 'zoom') V.zoom = V.zoom === false;
  else if (a === 'todas') V.todas = !V.todas;
  else if (a === 'det') V.det = b;
  else if (a === 'lista') V.lista = true;
  else if (a === 'volver') { if (V.det) V.det = null; else V.lista = false; }
}

// ---------- formulario ----------
const val = (F, k) => { const v = F.d[k]; return v == null ? '' : String(v); };
function avisoDe(k, F, o) {
  const x = num(F.d[k]); if (x == null) return String(F.d[k] || '').trim() ? 'No es un número.' : '';
  const [mn, mx] = rango(BASE[k]); if (x < mn || x > mx) return 'Revisa: ' + n(x, 1) + ' ' + UNI[k] + ' parece un error.';
  const a = o.antes ? num(o.antes[k]) : null; if (a == null) return '';
  const lim = PLI.includes(k) ? 0.35 : 0.04, d = x - a; if (Math.abs(d) / a <= lim) return '';
  return '¿Seguro? ' + n(Math.abs(d), 1) + ' ' + UNI[k] + (d < 0 ? ' menos' : ' más') + ' que en ' + o.antesMes + ' (' + n(a, 1) + '). Vuelve a medir o corrígelo.';
}
function avisoFila(base, F, o) {
  if (NOM[base]) return avisoDe(base, F, o);
  const d = avisoDe(base + '_d', F, o), i = avisoDe(base + '_i', F, o);
  return d ? 'Derecha: ' + d : i ? 'Izquierda: ' + i : '';
}
const siguiente = F => ORDEN.find(k => num(F.d[k]) == null);
function progHtml(F) {
  const ll = ORDEN.filter(k => num(F.d[k]) != null).length, sig = siguiente(F);
  return '<div class="an-pt"><b>' + ll + ' de ' + ORDEN.length + ' medidas</b><span>' + (sig ? 'Ahora: ' + esc(NOM[sig].toLowerCase()) : 'Completa') + '</span></div><div class="an-pb"><i style="width:' + Math.round(ll / ORDEN.length * 100) + '%"></i></div>';
}
function cuenta(F, filas) { const ks = []; filas.forEach(([k, , u]) => u ? ks.push(k) : ks.push(k + '_d', k + '_i')); return ks.filter(k => num(F.d[k]) != null).length + ' de ' + ks.length; }
function calcHtml(F, o) {
  const X = calc(F.d, F.dia, o.nac), Y = o.antes ? calc(o.antes, o.antesDia, o.nac) : null, pf = o.antesMes || '';
  const fl = (t, v, s) => '<div><span>' + esc(t) + '</span><b>' + v + '</b><small>' + s + '</small></div>';
  const faltaP = ks => { const f = ks.filter(k => num(F.d[k]) == null).length; return 'faltan ' + f + ' pliegue' + (f === 1 ? '' : 's'); };
  const cmp = (v, w, d, u) => v != null && w != null ? esc(pf) + ': ' + n(w, d) + ' · ' + sg(v - w, d) + u : '';
  return '<p class="ts-st">Se calcula solo</p><div class="an-kpis">'
    + fl('Σ 6 pliegues', X.s6 != null ? n(X.s6, 1) + ' mm' : '—', X.s6 != null ? cmp(X.s6, Y && Y.s6, 1, '') : faltaP(S6K))
    + fl('Σ 8 pliegues', X.s8 != null ? n(X.s8, 1) + ' mm' : '—', X.s8 != null ? cmp(X.s8, Y && Y.s8, 1, '') : faltaP(PLI))
    + fl('Grasa (Carter)', X.grasa != null ? n(X.grasa, 1) + ' %' : '—', X.grasa != null ? cmp(X.grasa, Y && Y.grasa, 1, '') : esc(X.sinGrasa))
    + fl('Masa libre de grasa', X.mlg != null ? n(X.mlg, 1) + ' kg' : '—', X.mlg != null ? cmp(X.mlg, Y && Y.mlg, 1, '') : 'con el % de grasa y el peso')
    + fl('Somatotipo', X.soma ? X.soma.map(v => n(v, 1)).join(' · ') : '—', X.soma ? esc(X.tipo) : 'faltan medidas')
    + fl('Mayor asimetría', X.mayor ? n(X.mayor.a, 1) + ' %' : '—', X.mayor ? esc(X.mayor.nm) + (X.mayor.a >= 2.5 ? ' · por encima del 2,5 %' : '') : 'derecha e izquierda')
    + '</div>';
}
function inp(F, k, o, sig) {
  const av = avisoDe(k, F, o);
  return '<input id="an-' + k + '" data-ak="' + k + '" class="an-in' + (av ? ' an-avi' : k === sig ? ' an-sig' : '') + '" inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-label="' + esc(NOM[k] + ' (' + UNI[k] + ')') + '" value="' + esc(val(F, k)) + '">';
}
function form(F, o) {
  o = o || {};
  const sig = siguiente(F), A = o.antes, am = o.antesMes || '';
  let h = '<label class="ts-campo">Fecha<input type="date" data-af="dia" value="' + esc(F.dia || '') + '" max="' + esc(o.hoy || '') + '"></label>';
  h += '<div class="ts-grupo"><span class="ts-gt">Fórmula del % de grasa (Carter)</span><div class="ts-ops ts-ops2" role="group">' + [['h', 'Hombres'], ['m', 'Mujeres']].map(([v, t]) => '<button type="button" class="ts-op" data-act="an" data-arg="sx|' + v + '" aria-pressed="' + (F.d.sx === v) + '">' + t + '</button>').join('') + '</div></div>';
  h += '<div class="an-prog" data-an="prog">' + progHtml(F) + '</div>';
  if (A) h += '<p class="ts-sub">Debajo de cada medida, la de ' + esc(fDiaL(o.antesDia)) + '. Si una se aleja mucho, sale en naranja.</p>';
  SECS.forEach(([t, filas], si) => {
    h += '<div class="an-sec"><div class="an-sech"><b>' + esc(t) + '</b><span data-an="cnt' + si + '">' + cuenta(F, filas) + '</span></div>';
    if (filas.some(x => !x[2])) h += '<div class="an-f2 an-cab"><span></span><span>Der.</span><span>Izq.</span></div>';
    filas.forEach(([k, nm, u]) => {
      if (u) h += '<div class="an-f1"><label for="an-' + k + '"><b>' + esc(nm) + '</b>' + (A ? '<small>' + esc(am) + ': ' + n(num(A[k]), 1) + '</small>' : '') + '</label>' + inp(F, k, o, sig) + '<span class="an-u">' + u + '</span></div>';
      else h += '<div class="an-f2"><div><b>' + esc(nm) + '</b>' + (A ? '<small>' + esc(am) + ': ' + n(num(A[k + '_d']), 1) + ' · ' + n(num(A[k + '_i']), 1) + '</small>' : '') + '</div>' + inp(F, k + '_d', o, sig) + inp(F, k + '_i', o, sig) + '</div>';
      const av = avisoFila(k, F, o);
      h += '<p class="an-av" data-av="' + k + '"' + (av ? '' : ' hidden') + '>' + esc(av) + '</p>';
    });
    h += '</div>';
  });
  h += '<div class="an-calc" data-an="calc">' + calcHtml(F, o) + '</div>';
  h += '<label class="ts-campo">Notas<textarea data-af="obs" maxlength="2000" rows="3" placeholder="Quién mide, en qué condiciones…">' + esc(F.obs || '') + '</textarea></label>';
  return h;
}
function refresca(root, F, o) {
  const sig = siguiente(F);
  root.querySelectorAll('[data-ak]').forEach(el => { const k = el.dataset.ak, av = !!avisoDe(k, F, o); el.classList.toggle('an-avi', av); el.classList.toggle('an-sig', !av && k === sig); });
  root.querySelectorAll('[data-av]').forEach(p => { const t = avisoFila(p.dataset.av, F, o); p.textContent = t; p.hidden = !t; });
  const pg = root.querySelector('[data-an="prog"]'); if (pg) pg.innerHTML = progHtml(F);
  const cc = root.querySelector('[data-an="calc"]'); if (cc) cc.innerHTML = calcHtml(F, o);
  SECS.forEach(([, filas], si) => { const e = root.querySelector('[data-an="cnt' + si + '"]'); if (e) e.textContent = cuenta(F, filas); });
}
function input(el, F) {
  if (el.dataset.ak) { F.d[el.dataset.ak] = el.value; return true; }
  if (el.dataset.af) { F[el.dataset.af] = el.value; return true; }
  return false;
}
function clic(arg, F) { const [a, b] = String(arg).split('|'); if (a === 'sx') { F.d.sx = b; return true; } return false; }
function tecla(e) {   // «siguiente» del teclado: salta a la medida siguiente
  const el = e.target; if (e.key !== 'Enter' || !el || !el.dataset || !el.dataset.ak) return false;
  e.preventDefault(); const i = ORDEN.indexOf(el.dataset.ak), nx = i >= 0 && i < ORDEN.length - 1 ? document.getElementById('an-' + ORDEN[i + 1]) : null;
  if (nx) nx.focus(); else el.blur(); return true;
}
function valida(F) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(F.dia || '')) return 'Pon la fecha.';
  for (const k of ORDEN) { const t = String(F.d[k] == null ? '' : F.d[k]).trim(); if (!t) continue; const x = num(t); if (x == null) return 'Revisa ' + NOM[k].toLowerCase() + ': no es un número.'; const [mn, mx] = rango(BASE[k]); if (x < mn || x > mx) return 'Revisa ' + NOM[k].toLowerCase() + ': ' + n(x, 1) + ' ' + UNI[k] + ' parece un error.'; }
  if (!ORDEN.some(k => num(F.d[k]) != null) && !(F.arch || []).length) return 'Pon alguna medida o la foto de la hoja.';
  return null;
}
function limpia(F) {
  const d = {}; ORDEN.forEach(k => { const x = num(F.d[k]); if (x != null) d[k] = r(x, 2); }); if (F.d.sx === 'h' || F.d.sx === 'm') d.sx = F.d.sx;
  return { id: F.id || ('a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)), dia: F.dia, d, obs: String(F.obs || '').trim().slice(0, 2000), arch: (F.arch || []).slice(0, 10) };
}
function desde(it) { const d = {}; ORDEN.forEach(k => { if (it.d && it.d[k] != null) d[k] = String(it.d[k]).replace('.', ','); }); d.sx = (it.d && it.d.sx) || ''; return { id: it.id, dia: it.dia, d, obs: it.obs || '', arch: (it.arch || []).slice() }; }
function nuevo(items, hoy, modo) { const L = ordena(items || []), U = L[L.length - 1]; return { dia: hoy, d: { sx: U && U.d ? U.d.sx || '' : '' }, obs: '', arch: [], modo: modo || 'mano' }; }
function antesDe(items, F) {   // la medición anterior a la que se apunta
  const L = ordena(items || []).filter(x => x.id !== F.id && x.dia <= (F.dia || '9999'));
  const P = L[L.length - 1]; return P ? { antes: P.d || {}, antesDia: P.dia, antesMes: fMesC(P.dia) } : {};
}
function filaHoja(it) { return ORDEN.map(k => { const x = num(it.d && it.d[k]); return x == null ? '' : String(x).replace('.', ','); }).join('\t'); }
function resumen(items, nac) {
  const L = ordena(items || []); if (!L.length) return '';
  const A = L[L.length - 1], X = calc(A.d, A.dia, nac);
  return fDiaL(A.dia) + (X.s6 != null ? ' · Σ6 ' + n(X.s6, 1) + ' mm' : '') + (X.peso ? ' · ' + n(X.peso, 1) + ' kg' : '') + ' · ' + L.length + (L.length === 1 ? ' medición' : ' mediciones');
}
// ---------- el grupo (app del entrenador) ----------
// AT: [{id, nombre, sub, nac, items (null mientras carga), err}] · V: {suma, gord}. Cada fila abre su antropometría (data-act="ganAt").
function grupo(AT, V) {
  const N = V.suma === 8 ? 8 : 6, key = N === 8 ? 's8' : 's6', ord = ['sum', 'cam', 'fec', 'nom'].indexOf(V.gord) >= 0 ? V.gord : 'sum';
  const F = [], sinMed = [], car = [], mal = [];
  (AT || []).forEach(x => {
    if (x.items == null) { (x.err ? mal : car).push(x); return; }
    const L = ordena(x.items), R = L.map(it => calc(it.d, it.dia, x.nac)), ok = L.map((it, i) => i).filter(i => R[i][key] != null);
    if (!ok.length) { sinMed.push(x); return; }
    const u = ok[ok.length - 1]; let mej = ok[0]; ok.forEach(i => { if (R[i][key] < R[mej][key]) mej = i; });
    const h = haceUn(L, u, R, key), pr = ok.length > 1 ? ok[ok.length - 2] : -1, ref = h >= 0 ? h : pr;
    F.push({ x, L, u, mej, ref, anio: h >= 0, v: R[u][key], vm: R[mej][key], d: ref >= 0 ? R[u][key] - R[ref][key] : null, dia: L[u].dia });
  });
  const cmpN = (a, b) => String(a.x.nombre).localeCompare(String(b.x.nombre), 'es');
  F.sort(ord === 'nom' ? cmpN : ord === 'fec' ? (a, b) => (a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : cmpN(a, b)) : ord === 'cam' ? (a, b) => (a.d == null) - (b.d == null) || (a.d || 0) - (b.d || 0) || cmpN(a, b) : (a, b) => a.v - b.v || cmpN(a, b));
  const bg = (arg, t, on) => '<button type="button" class="' + (arg.slice(0, 5) === 'suma:' ? 'an-sb' : '') + '" data-act="gan" data-arg="' + esc(arg) + '" aria-pressed="' + !!on + '">' + t + '</button>';
  let o = '<div class="an-grupo"><span class="an-gt">Sumatorio de pliegues:</span><div class="ts-seg an-seg2">' + bg('suma:6', 'Σ 6', N === 6) + bg('suma:8', 'Σ 8', N === 8) + '</div></div>'
    + '<div class="an-grupo"><span class="an-gt">Ordenar por:</span><div class="ts-pills">' + [['sum', 'Σ más bajo'], ['cam', 'Más baja en un año'], ['fec', 'Hace más que no se mide'], ['nom', 'Nombre']].map(([k, t]) => bg('gord:' + k, t, ord === k)).join('') + '</div></div>';
  if (F.length) {
    const vs = F.map(f => f.v).concat(F.map(f => f.vm)), lo = Math.max(0, Math.floor(Math.min(...vs) - 2)), hi = Math.max(...vs) * 1.06, w = v => Math.max(2, (v - lo) / (hi - lo) * 100).toFixed(1);
    o += '<div class="ts-card"><h3>Σ ' + N + ' de su última medición (mm)</h3><div class="an-gl">'
      + F.map(f => { const lab = f.d == null ? 'solo una' : f.anio ? 'en 1 año' : 'desde ' + fMesC(f.L[f.ref].dia);
        return '<button type="button" class="an-ga" data-act="ganAt" data-arg="' + esc(f.x.id) + '"><span class="an-gn"><b>' + esc(f.x.nombre) + '</b><small>' + esc([f.x.sub, fDiaL(f.dia)].filter(Boolean).join(' · ')) + '</small></span>'
          + '<span class="an-gbar"><i style="width:' + w(f.v) + '%"></i>' + (f.mej !== f.u ? '<u style="left:' + w(f.vm) + '%" title="Su mejor"></u>' : '') + '<b>' + n(f.v, 1) + '</b></span>'
          + '<span class="an-gd"><em class="' + (f.d == null ? 'an-neu' : difCls(f.d, 'menos')) + '">' + (f.d == null ? '—' : sg(f.d, 1)) + '</em><small>' + esc(lab) + '</small></span>'
          + '<small class="an-gm">' + (f.mej === f.u ? '★ Es su mejor Σ ' + N : 'Su mejor: ' + n(f.vm, 1) + ' (' + esc(fMesC(f.L[f.mej].dia)) + ') · ' + sg(f.v - f.vm, 1) + ' mm') + '</small></button>'; }).join('')
      + '</div><p class="ts-ley"><i class="an-dot" style="background:' + AZ + '"></i>Su última<i class="an-tk"></i>Su mejor</p>'
      + '<p class="ts-sub">' + (lo > 0 ? 'Las barras empiezan en ' + lo + ' mm. ' : '') + 'El cambio es frente a su medición de hace un año (de 9,5 a 14,5 meses antes); si no la hay, frente a la anterior. Un cambio no es, por sí solo, una mejora.</p></div>';
  } else if (!car.length) o += '<div class="ts-card"><p class="ts-nota">Ninguno tiene todavía una medición con los ' + N + ' pliegues.</p></div>';
  if (car.length) o += '<p class="ts-sub" style="text-align:center">Cargando ' + car.length + (car.length === 1 ? ' atleta' : ' atletas') + '…</p>';
  if (sinMed.length) o += '<p class="ts-nota">Sin mediciones con los ' + N + ' pliegues: ' + esc(sinMed.map(x => x.nombre).join(', ')) + '.</p>';
  if (mal.length) o += '<p class="ts-nota">No se han podido cargar: ' + esc(mal.map(x => x.nombre).join(', ')) + '. <button type="button" class="ts-lnk" data-act="ganRe">Reintentar</button></p>';
  return o;
}
const CSS = '.an-grupo{display:flex;flex-direction:column;gap:6px}.an-gt{font-size:13px;font-weight:700;color:var(--mut)}.an-seg2{grid-template-columns:1fr 1fr}.an-seg2 .an-sb{min-height:40px;border:0;border-radius:9px;background:transparent;color:var(--mut);font-size:15px;font-weight:800;cursor:pointer}.an-seg2 .an-sb[aria-pressed=true]{background:var(--card);color:var(--ink);box-shadow:0 1px 3px rgba(29,35,48,.18)}'
  + '.an-kpis{display:grid;grid-template-columns:1fr 1fr;gap:6px}.an-kpis div{background:var(--chip);border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:1px;min-width:0}.an-kpis span{font-size:12px;color:var(--mut);font-weight:700}.an-kpis b{font-size:18px;font-weight:800;font-variant-numeric:tabular-nums}.an-kpis small{font-size:11.5px;color:var(--mut);line-height:1.35}'
  + '.an-kpis em,.an-pl em{font-style:normal;font-weight:800}.an-mej{color:#15803d}.an-peor{color:#b45309}.an-neu{color:var(--mut)}.an-best{font-size:12px;font-weight:800;color:#15803d}.an-az{color:#2f5fd0!important;font-weight:800!important}.an-na{color:#c2410c!important;font-weight:800!important}'
  + '.an-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-left:6px}.ts-ley .an-dot:first-child{margin-left:0}.an-ring{display:inline-block;width:10px;height:10px;border-radius:50%;border:2.5px solid #f97316;box-sizing:border-box;margin-left:10px}'
  + '.an-pls{display:flex;flex-direction:column;gap:8px}.an-pl{display:grid;grid-template-columns:92px 1fr 44px;gap:8px;align-items:center;font-size:13px}.an-pl>span{font-weight:700}.an-pl>div{display:flex;flex-direction:column;gap:3px}.an-pl em{text-align:right;font-size:12.5px}'
  + '.an-bar{display:flex;align-items:center;gap:5px;height:15px}.an-bar i{display:block;height:12px;border-radius:4px}.an-bar b{font-size:11.5px;font-variant-numeric:tabular-nums}.an-sin{font-size:11.5px;color:var(--mut)}'
  + '.an-per div{grid-template-columns:1.25fr .8fr .8fr 1.1fr}.an-per b small{display:block;font-size:10.5px;color:var(--mut);font-weight:600}.an-alto{color:#9a3412;background:#fff3e6;border-radius:6px;padding:2px 5px}.an-pq{min-height:38px;font-size:13px;padding:0 10px}'
  + '.an-prog{display:flex;flex-direction:column;gap:5px;position:sticky;top:0;z-index:3;background:var(--card);padding:6px 0}.an-pt{display:flex;justify-content:space-between;gap:8px;font-size:13px}.an-pt span{color:var(--pri);font-weight:800}.an-pb{height:8px;border-radius:999px;background:var(--chip);overflow:hidden}.an-pb i{display:block;height:100%;background:var(--pri);border-radius:999px}'
  + '.an-sec{display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--line);padding-top:10px}.an-sech{display:flex;justify-content:space-between;font-size:15px}.an-sech span{font-size:12.5px;color:var(--mut);font-weight:700}'
  + '.an-f1{display:grid;grid-template-columns:1fr 96px 30px;gap:8px;align-items:center}.an-f2{display:grid;grid-template-columns:1fr 84px 84px;gap:8px;align-items:center}.an-f1 label,.an-f2>div{display:flex;flex-direction:column;font-size:14px;min-width:0}.an-f1 small,.an-f2 small{font-size:11.5px;color:var(--mut)}.an-cab span{font-size:12px;font-weight:700;color:var(--mut);text-align:center}.an-u{font-size:12px;color:var(--mut);font-weight:700}'
  + '.an-in{width:100%;min-width:0;min-height:44px;box-sizing:border-box;border-radius:10px;padding:0 6px;font-family:inherit;font-size:17px;font-weight:700;text-align:center;font-variant-numeric:tabular-nums;color:var(--ink);border:1px solid var(--line);background:var(--card)}.an-in.an-sig{border:2px solid var(--pri);background:#f3f6fe}.an-in.an-avi{border:2px solid #f59e0b;background:#fff7ed}.an-in:focus{outline:3px solid #93b4ff;outline-offset:1px}'
  + '.an-av{margin:-2px 0 0;font-size:12.5px;font-weight:700;color:#9a3412}.an-calc{display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--line);padding-top:8px}'
  + '.an-base{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px}.an-base b{font-size:15px}.an-base small{font-size:12px;color:var(--mut)}'
  + '.an-tem{display:flex;flex-direction:column}.an-tem>div{display:grid;grid-template-columns:1fr 1fr 62px 78px;gap:6px;align-items:center;padding:7px 0;border-top:1px solid var(--line);font-size:13.5px}.an-tem>div>span{display:flex;flex-direction:column;min-width:0}.an-tem small{font-size:11.5px;color:var(--mut)}.an-tem b{font-variant-numeric:tabular-nums}.an-tem em{font-style:normal;font-weight:800;text-align:right}.an-tem .an-th{border-top:0;font-size:12px;font-weight:700;color:var(--mut);padding-top:0}.an-tem .ts-lnk{justify-self:end}'
  + '.an-gl{display:flex;flex-direction:column}.an-ga{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1.3fr) 58px;gap:4px 8px;align-items:center;width:100%;text-align:left;background:none;border:0;border-top:1px solid var(--line);padding:9px 0;color:inherit;font:inherit;cursor:pointer}.an-ga:first-child{border-top:0}'
  + '.an-gn{display:flex;flex-direction:column;min-width:0}.an-gn b{font-size:14.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.an-gn small,.an-gd small{font-size:11.5px;color:var(--mut)}.an-gm{grid-column:1/-1;font-size:11.5px;color:var(--mut)}'
  + '.an-gbar{position:relative;display:flex;align-items:center;gap:5px;height:18px}.an-gbar i{display:block;height:13px;border-radius:4px;background:#2f5fd0}.an-gbar u{position:absolute;top:0;width:3px;height:18px;margin-left:-1.5px;border-radius:2px;background:#16a34a}.an-gbar b{font-size:12.5px;font-weight:800;font-variant-numeric:tabular-nums}'
  + '.an-gd{display:flex;flex-direction:column;align-items:flex-end}.an-gd em{font-style:normal;font-weight:800;font-size:14px}.an-tk{display:inline-block;width:3px;height:12px;border-radius:2px;background:#16a34a;margin-left:10px;vertical-align:-1px}'
  + '@media (prefers-color-scheme:dark){.an-mej{color:#4ade80}.an-peor{color:#fbbf24}.an-best{color:#4ade80}.an-alto{background:#3a2a0a;color:#fde68a}.an-in.an-sig{background:#1c2540}.an-in.an-avi{background:#3a2a0a}.an-av{color:#fbbf24}.an-az{color:#93b4ff!important}.an-na{color:#fdba74!important}}';
G.AN = { ORDEN, NOM, UNI, SECS, calc, tipoSoma, vista, grupo, temporadas, haceUn, tempDe, nav, form, refresca, input, clic, tecla, valida, limpia, desde, nuevo, antesDe, filaHoja, resumen, ordena, fDiaL, CSS };
})(typeof window !== 'undefined' ? window : globalThis);
