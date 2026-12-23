/* Entrenos (paso U) · los tiempos y cargas que cada atleta apunta en «Hoy» (almacén 3.3, documento «Mis entrenos»),
   para buscarlos, ver los parecidos y comparar dos en Entrenador: dos suyos, o uno suyo con el de otra persona del grupo.
   Un entreno: {id, k: 'car'|'fue', dia, ti, rp: [{d, zn, col, s}], tt: [[seg…]], ej: [{n, s, r, kg, v}]}.
   Con varios atletas, cada entreno lleva además {aid, an} (de quién es y su nombre).
   Entrenador v1.45: también los de sus diarios antiguos que reconoce diarios.js ({pas: 1, o, sen, rpe, rec}); el mismo entreno de otro año
   (3×3×300 = 9 × 300 m) es «parecido», y al comparar salen sus sensaciones y lo que apuntó esos días (o.diario). */
(function (G) {
'use strict';
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (v, d) => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('es-ES', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
const nf1 = v => v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('es-ES', { maximumFractionDigits: 1 });
const norm = s => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '');
const fecha = iso => new Date(String(iso) + 'T12:00:00');
// tiempos: menos de 60 s con centésimas («12,35»); si no, 1'32"4
function tT(t, d) {
  if (t == null || !isFinite(t)) return '—';
  d = d == null ? 2 : d; const k = Math.pow(10, d); t = Math.round(t * k) / k;
  if (t < 60) return nf(t, d);
  const m = Math.floor(t / 60), r = (t - m * 60).toFixed(d).split('.');
  return m + "'" + r[0].padStart(2, '0') + '"' + (r[1] || '');
}
const tr = t => tT(t, t != null && t < 60 ? 2 : 1);
const dist = d => nf(+d || 0);
const fDia = (iso, hoy) => { const f = fecha(iso); return f.getDate() + ' ' + MES[f.getMonth()].slice(0, 3) + (String(iso).slice(0, 4) !== String(hoy || '').slice(0, 4) ? ' ' + f.getFullYear() : ''); };
const media = x => { const v = (x.tt || []).flat().filter(t => t > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const ejTxt = e => [e.s && e.r ? nf1(e.s) + ' × ' + nf1(e.r) : e.r ? nf1(e.r) + ' rep.' : e.s ? nf1(e.s) + ' series' : '', e.kg != null ? nf1(e.kg) + ' kg' : '', e.v != null ? nf(e.v, 2) + ' m/s' : ''].filter(Boolean).join(' · ');
// lo que se busca: título, fecha, mes, año, distancias y zonas, ejercicios y el nombre del atleta
function hay(x, hoy) {
  const f = fecha(x.dia);
  return norm([x.ti, fDia(x.dia, hoy), MES[f.getMonth()], f.getFullYear(), (x.rp || []).map(g => (g.zn || '') + ' ' + g.d + 'm').join(' '), (x.ej || []).map(e => e.n).join(' '), x.an || ''].join(' '));
}
function match(x, q, hoy) { const w = String(q || '').trim().split(/\s+/).filter(Boolean).map(norm); if (!w.length) return true; const h = hay(x, hoy); return w.every(p => h.includes(p)); }
// la «forma» de una sesión: carrera = distancias y zonas de sus series (3 × 300 Z6…); fuerza = sus ejercicios
function forma(x) {
  if (x.k === 'fue') return (x.ej || []).map(e => norm(e.n)).filter(Boolean).sort().join('+');
  return (x.rp || []).map((g, i) => ((x.tt || [])[i] || []).filter(t => t > 0).length + 'x' + (+g.d || 0) + norm(g.zn || '')).join('+');
}
// parecidos: mismo nombre de sesión o misma forma (en fuerza, al menos un ejercicio en común)
function parecido(a, b) {
  if (a === b || a.k !== b.k) return false;
  if (norm(a.ti) && norm(a.ti) === norm(b.ti)) return true;
  if (G.DZ && G.DZ.mismo(a, b)) return true;
  if (a.k === 'fue') { const A = new Set((a.ej || []).map(e => norm(e.n)).filter(Boolean)); return (b.ej || []).some(e => A.has(norm(e.n))); }
  const fa = forma(a); return !!fa && fa === forma(b);
}
const quien = (x, o) => (o && o.varios && x.an ? ' · ' + esc(x.an) : '') + (x.pas ? ' · 📓 ' + esc((G.DZ && G.DZ.ORG[x.o]) || 'antes') + (x.ia ? ' (asistente)' : '') : '');
const senTxt = x => x.sen || x.rpe != null ? '<div class="eg-sen">💬 ' + esc([x.sen || '', x.rpe != null ? 'RPE ' + nf1(x.rpe) : ''].filter(Boolean).join(' · ')) + '</div>' : '';
function carCard(x, sel, o) {
  const m = media(x), hoy = o && o.hoy;
  return '<div class="card eg-ent"><div class="eg-fila"><div><small class="mut">' + esc(fDia(x.dia, hoy)) + quien(x, o) + '</small><h3>' + esc(x.ti || 'Carrera') + '</h3></div><button class="eg-cmpb" data-act="egCmp" data-arg="' + esc(x.uid || x.id) + '" aria-pressed="' + !!sel + '">' + (sel ? '✓ Comparando' : 'Comparar') + '</button></div>'
    + (x.rp || []).map((g, gi) => { const T = ((x.tt || [])[gi] || []).filter(t => t > 0); if (!T.length) return ''; return '<div class="eg-gl"><span class="eg-z" style="background:' + esc(g.col || '#9ca3af') + '"></span>' + esc(dist(g.d) + ' m' + (g.zn ? ' · ' + g.zn : '')) + ': <b>' + T.map(tr).join(' · ') + '</b>' + (g.s ? ' <span class="mut">(marcado ' + tr(g.s) + ')</span>' : '') + '</div>'; }).join('')
    + (typeof CM !== 'undefined' && x.pv ? '<div class="eg-gl" style="line-height:1.6">' + CM.parcHTML(x) + '</div>' : '') + (m == null ? '<div class="eg-gl mut">Sin tiempos apuntados</div>' : '') + (x.rec ? '<div class="eg-gl mut">Descansos: ' + esc(x.rec) + '</div>' : '') + senTxt(x)
    + '<div class="eg-pie">' + (m ? '<span class="mut">Media ' + tr(m) + '</span>' : '<span></span>') + '<button class="lnk" data-act="egPar" data-arg="' + esc(x.uid || x.id) + '">Parecidos ›</button></div></div>';
}
function fueCard(x, sel, o) {
  const hoy = o && o.hoy;
  return '<div class="card eg-ent"><div class="eg-fila"><div><small class="mut">' + esc(fDia(x.dia, hoy)) + quien(x, o) + '</small><h3>' + esc(x.ti || 'Fuerza') + '</h3></div><button class="eg-cmpb" data-act="egCmp" data-arg="' + esc(x.uid || x.id) + '" aria-pressed="' + !!sel + '">' + (sel ? '✓ Comparando' : 'Comparar') + '</button></div>'
    + (x.ej || []).map(e => '<div class="eg-gl"><b>' + esc(e.n) + '</b> · ' + esc(ejTxt(e) || '—') + '</div>').join('') + senTxt(x)
    + '<div class="eg-pie"><span></span><button class="lnk" data-act="egPar" data-arg="' + esc(x.uid || x.id) + '">Parecidos ›</button></div></div>';
}
const reps = x => { const o = []; (x.rp || []).forEach((g, gi) => ((x.tt || [])[gi] || []).forEach((t, ri) => o.push({ l: dist(g.d) + ' m · ' + (ri + 1) + '.ª', t }))); return o; };
const colTit = (x, o, otro) => { let n = ''; if (o && o.varios && x.an) { n = String(x.an).split(' ')[0]; if (otro && otro.an && otro.an !== x.an && String(otro.an).split(' ')[0] === n) n = String(x.an); n += ' · '; } return esc(n + fDia(x.dia, o && o.hoy)); };
const difTxt = (d, u) => d == null ? '—' : (d < 0 ? '−' : d > 0 ? '+' : '') + nf(Math.abs(d), 2) + (u || '');
// comparar dos: carrera, repetición a repetición; fuerza, ejercicio a ejercicio (kilos y velocidad)
// al comparar, debajo: sus sensaciones de cada día y lo que apuntó (o.diario(x) devuelve ese texto ya en HTML)
function cmp(a, b, o) {
  if (a.dia > b.dia || (a.dia === b.dia && String(a.an || '') > String(b.an || ''))) [a, b] = [b, a];
  const h = cmp0(a, b, o), dz = x => '<div><b>' + colTit(x, o, x === a ? b : a) + '</b>' + (x.sen ? '<p style="margin:4px 0">💬 ' + esc(x.sen) + '</p>' : '<p class="mut" style="margin:4px 0">Sin sensaciones apuntadas</p>')
    + (x.rpe != null ? '<p style="margin:2px 0">RPE ' + nf1(x.rpe) + '</p>' : '') + (o.diario ? o.diario(x) || '' : '') + '</div>';
  if (!o.diario && !a.sen && !b.sen && a.rpe == null && b.rpe == null) return h;
  return h.slice(0, -6) + '<h3 class="eg-h3">Sensaciones y diario</h3><div class="eg-dias">' + dz(a) + dz(b) + '</div></div>';
}
function cmp0(a, b, o) {
  if (a.dia > b.dia || (a.dia === b.dia && String(a.an || '') > String(b.an || ''))) [a, b] = [b, a];
  const mismo = norm(a.ti) === norm(b.ti);
  let h = '<div class="card"><div class="eg-fila"><h2>Comparar</h2><button class="lnk" data-act="egCmpX">Quitar</button></div><p class="mut peq" style="margin-top:0">' + (mismo ? esc(a.ti || '') : esc(fDia(a.dia, o.hoy) + ': ' + (a.ti || '')) + '<br>' + esc(fDia(b.dia, o.hoy) + ': ' + (b.ti || ''))) + (o.varios && a.an !== b.an ? '<br>' + esc((a.an || '') + ' frente a ' + (b.an || '')) : '') + '</p>';
  if (a.k === 'fue') {
    const ns = []; [a, b].forEach(x => (x.ej || []).forEach(e => { const k = norm(e.n); if (k && !ns.some(z => z[0] === k)) ns.push([k, e.n]); }));
    const de = (x, k) => (x.ej || []).filter(e => norm(e.n) === k).reduce((m, e) => !m || (e.kg || 0) > (m.kg || 0) ? e : m, null);
    h += '<div class="eg-tab eg-t4"><div class="eg-th"><span>Ejercicio</span><b>' + colTit(a, o, b) + '</b><b>' + colTit(b, o, a) + '</b><b>Diferencia</b></div>';
    ns.forEach(([k, n]) => { const x = de(a, k), y = de(b, k), dk = x && y && x.kg != null && y.kg != null ? y.kg - x.kg : null, dv = x && y && x.v != null && y.v != null ? y.v - x.v : null;
      h += '<div><span>' + esc(n) + '</span><b>' + esc(x ? ejTxt(x) || '—' : '—') + '</b><b>' + esc(y ? ejTxt(y) || '—' : '—') + '</b><b' + (dk == null && dv == null ? '' : (dk || 0) > 0 || (dk === 0 && dv > 0) ? ' class="eg-mej"' : (dk || 0) < 0 || (dk === 0 && dv < 0) ? ' class="eg-peor"' : '') + '>' + ([dk != null ? (dk > 0 ? '+' : dk < 0 ? '−' : '') + nf1(Math.abs(dk)) + ' kg' : '', dv != null ? difTxt(dv, ' m/s') : ''].filter(Boolean).join(' · ') || '—') + '</b></div>'; });
    return h + '</div><p class="mut peq">En verde, más kilos (o, con los mismos, más velocidad) en el de la derecha.</p></div>';
  }
  const A1 = reps(a), B1 = reps(b), n = Math.max(A1.length, B1.length);
  h += '<div class="eg-tab eg-t4"><div class="eg-th"><span>Repetición</span><b>' + colTit(a, o, b) + '</b><b>' + colTit(b, o, a) + '</b><b>Diferencia</b></div>';
  for (let i = 0; i < n; i++) { const x = A1[i], y = B1[i], ta = x && x.t > 0 ? x.t : null, tb = y && y.t > 0 ? y.t : null, d = ta && tb ? tb - ta : null;
    h += '<div><span>' + esc((x || y).l) + '</span><b>' + tr(ta) + '</b><b>' + tr(tb) + '</b><b' + (d == null ? '' : d < 0 ? ' class="eg-mej"' : d > 0 ? ' class="eg-peor"' : '') + '>' + difTxt(d, ' s') + '</b></div>'; }
  const ma = media(a), mb = media(b), dm = ma && mb ? mb - ma : null;
  h += '<div class="eg-tot"><span>Media</span><b>' + tr(ma) + '</b><b>' + tr(mb) + '</b><b' + (dm == null ? '' : dm < 0 ? ' class="eg-mej"' : dm > 0 ? ' class="eg-peor"' : '') + '>' + difTxt(dm, ' s') + '</b></div></div>';
  return h + '<p class="mut peq">En verde, más rápido el de la derecha' + (o.varios && a.an !== b.an ? '' : ' (el más reciente)') + '.</p></div>';
}
// progreso de una sesión que se repite (la media de cada día) o de un ejercicio (la carga más alta de cada día)
function grupos(L, key) { const m = new Map(); for (const x of L) { const k = key(x); if (!k) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return [...m.entries()].filter(([, v]) => v.length >= 2).sort((a, b) => b[1].length - a[1].length); }
function progCar(L, S, o) {
  const Gs = grupos(L.filter(x => media(x) != null), x => (G.DZ && G.DZ.clave(x)) || norm(x.ti)); if (!Gs.length || !G.TS) return '';
  const sel = Gs.find(([k]) => k === S.pt) || Gs[0], P = sel[1].slice().sort((a, b) => a.dia < b.dia ? -1 : 1).slice(-12);
  return '<div class="card"><h2>Su progreso</h2>' + (Gs.length > 1 ? '<div class="pills" role="group" aria-label="Qué sesión">' + Gs.slice(0, 6).map(([k, v]) => '<button class="pill" data-act="egPt" data-arg="' + esc(k) + '" aria-pressed="' + (k === sel[0]) + '">' + esc(v[0].ti) + '</button>').join('') + '</div>' : '<p class="mut peq" style="margin-top:0">' + esc(P[0].ti) + '</p>')
    + G.TS.linea(P.map(x => ({ l: fDia(x.dia, o.hoy).replace(/ \d{4}$/, ''), v: media(x) })), { fmt: tr, titulo: 'Progreso en ' + P[0].ti }) + '<p class="mut peq">La media de cada día. Más abajo, más rápido.</p></div>';
}
function progFue(L, S, o) {
  const m = new Map();
  for (const x of L) for (const e of x.ej || []) { const k = norm(e.n); if (!k || e.kg == null) continue; if (!m.has(k)) m.set(k, { n: e.n, P: new Map() }); const q = m.get(k), pv = q.P.get(x.dia); if (!pv || e.kg > pv.kg) q.P.set(x.dia, { kg: e.kg, v: e.v }); }
  const Gs = [...m.entries()].filter(([, q]) => q.P.size >= 2).sort((a, b) => b[1].P.size - a[1].P.size); if (!Gs.length || !G.TS) return '';
  const sel = Gs.find(([k]) => k === S.ej) || Gs[0], D = [...sel[1].P.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).slice(-12), vs = D.map(([, p]) => p.v);
  return '<div class="card"><h2>La evolución de sus cargas</h2>' + (Gs.length > 1 ? '<div class="pills" role="group" aria-label="Qué ejercicio">' + Gs.slice(0, 8).map(([k, q]) => '<button class="pill" data-act="egEj" data-arg="' + esc(k) + '" aria-pressed="' + (k === sel[0]) + '">' + esc(q.n) + '</button>').join('') + '</div>' : '<p class="mut peq" style="margin-top:0">' + esc(sel[1].n) + '</p>')
    + G.TS.linea(D.map(([d, p]) => ({ l: fDia(d, o.hoy).replace(/ \d{4}$/, ''), v: p.kg })), { fmt: nf1, titulo: 'Kilos en ' + sel[1].n }) + '<p class="mut peq">La carga más alta de cada día, en kg.</p>'
    + (vs.filter(v => v != null).length >= 2 ? G.TS.linea(D.map(([d, p]) => ({ l: fDia(d, o.hoy).replace(/ \d{4}$/, ''), v: p.v })).filter(p => p.v != null), { fmt: v => nf(v, 2), titulo: 'Velocidad en ' + sel[1].n }) + '<p class="mut peq">Su velocidad media, en m/s.</p>' : '') + '</div>';
}
// la vista: S = {k, q, cmp: [uid, uid], pt, ej, par: uid, todos}; L = sus entrenos (o los de todos, con aid y an); o = {hoy, varios, cargando, nombre}
function vista(L, S, o) {
  o = o || {}; L = (L || []).map(x => x.uid ? x : Object.assign({ uid: (x.aid ? x.aid + ':' : '') + x.id }, x));
  const T = L.filter(x => x.k === S.k);
  let h = '';
  const C = (S.cmp || []).map(u => L.find(x => x.uid === u)).filter(Boolean);
  if (C.length === 2) h += cmp(C[0], C[1], o); else if (C.length === 1) h += '<p class="mut peq" style="text-align:center">Toca «Comparar» en otro entreno' + (o.varios ? ' (suyo o de otra persona)' : '') + '.</p>';
  let F, tit = '';
  if (S.par) { const ref = L.find(x => x.uid === S.par); F = ref ? T.filter(x => x === ref || parecido(ref, x)) : T; if (ref) tit = '<div class="card"><div class="eg-fila"><p style="margin:0"><b>' + (F.length - 1) + '</b> parecido' + (F.length - 1 === 1 ? '' : 's') + ' a <b>' + esc(ref.ti || '') + '</b> del ' + esc(fDia(ref.dia, o.hoy)) + (o.varios && ref.an ? ' (' + esc(ref.an) + ')' : '') + '</p><button class="lnk" data-act="egParX">Quitar</button></div><p class="mut peq" style="margin:4px 0 0">' + (ref.k === 'fue' ? 'Con algún ejercicio en común' : 'Con el mismo nombre o las mismas series (distancias y zonas)') + (o.varios ? ', de todo el grupo.' : '.') + '</p></div>'; }
  else F = T.filter(x => match(x, S.q, o.hoy));
  F = F.slice().sort((a, b) => a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : 0);
  if (o.cargando && !T.length) return h + '<div class="card"><p class="mut">Cargando sus entrenos…</p></div>';
  if (!F.length) return h + tit + '<div class="card"><p class="mut">' + (S.q && String(S.q).trim() && !S.par ? 'Nada con «' + esc(String(S.q).trim()) + '».' : S.k === 'car' ? 'Aún no ha apuntado tiempos de carrera en «Hoy».' : 'Aún no ha apuntado cargas de fuerza en «Hoy».') + '</p></div>';
  const propios = o.varios ? F.filter(x => !o.aid || x.aid === o.aid) : F;
  if (!S.par && !o.varios) h += S.k === 'car' ? progCar(propios, S, o) : progFue(propios, S, o);
  h += tit + F.slice(0, 60).map(x => (S.k === 'car' ? carCard : fueCard)(x, (S.cmp || []).includes(x.uid), o)).join('');
  return h + (F.length > 60 ? '<p class="mut peq" style="text-align:center">Salen los 60 más recientes: busca para ver otros.</p>' : '');
}
function cab(S, o) {
  return '<div class="seg3 eg-seg" role="group" aria-label="Carrera o fuerza">' + [['car', 'Carrera'], ['fue', 'Fuerza']].map(([k, n]) => '<button class="pill" data-act="egK" data-arg="' + k + '" aria-pressed="' + (S.k === k) + '">' + n + '</button>').join('') + '</div>'
    + '<input type="search" class="inp eg-q" id="egq" value="' + esc(S.q || '') + '" placeholder="' + (S.k === 'car' ? 'Buscar: 300, Z6, diciembre…' : 'Buscar: sentadilla, franja…') + '" aria-label="Buscar en sus entrenos" enterkeyhint="search">'
    + (o && o.grupo ? '<label class="eg-chk"><input type="checkbox" data-act="egTodos"' + (S.todos ? ' checked' : '') + '> Buscar también en el resto del grupo</label>' : '');
}
const CSS = '.eg-ent h3{margin:2px 0 6px;font-size:16px}.eg-fila{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.eg-fila h2{margin:0}'
  + '.eg-cmpb{border:1px solid var(--line,#d6dae1);background:transparent;color:inherit;border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}.eg-cmpb[aria-pressed="true"]{background:#2f5fd0;color:#fff;border-color:#2f5fd0}'
  + '.eg-gl{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:14px;margin:3px 0}.eg-z{width:10px;height:10px;border-radius:3px;flex:none}'
  + '.eg-pie{display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:13px}'
  + '.eg-tab>div{display:grid;grid-template-columns:1.3fr 1fr 1fr 1fr;gap:6px;padding:5px 0;border-top:1px solid var(--line,#e5e7eb);font-size:13px;align-items:center}.eg-tab>div b{text-align:right;font-weight:700}.eg-th{font-size:12px;opacity:.75;border-top:0!important}'
  + '.eg-tot{display:grid;grid-template-columns:1.3fr 1fr 1fr 1fr;gap:6px;padding:6px 0;border-top:2px solid currentColor;font-size:13px;font-weight:800}.eg-tot b{text-align:right}.eg-mej{color:#16a34a}.eg-peor{color:#dc2626}'
  + '.eg-sen{font-size:13px;margin:4px 0 0}.eg-h3{margin:12px 0 4px;font-size:15px}.eg-dias{display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:13px}.eg-dias>div{min-width:0;overflow-wrap:anywhere}'
  + '.eg-seg{display:grid;grid-template-columns:1fr 1fr;gap:6px}.eg-q{width:100%;margin-top:10px;box-sizing:border-box}.eg-chk{display:flex;gap:8px;align-items:center;margin-top:10px;font-size:14px}';
G.EG = { norm, media, tr, forma, parecido, match, vista, cab, cmp, CSS };
})(typeof window !== 'undefined' ? window : globalThis);
