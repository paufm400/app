// Visualiza tu carrera · el relevo: la serie de salidas del 4×100, en la pantalla o con gafas de realidad virtual. Lo guardado se queda en este aparato.
import { Vector3, Euler } from './three.module.min.js';
import { Escena } from './relevo-escena.js';
import { Detector } from './relevo-detector.js';
import { DE_SALIDA, EQUIPOS, RASGOS } from './rasgos.js';
import { SEDES } from './mundo.js';
import { CAMBIO, NULA, NADIE, recorrido, rapidez, tarda, fallo, resumen } from './relevo-calculo.js';
import { Entero, VISTAS } from './relevo-entero.js';
import { MODELOS } from './relevo-modelo.js';
import * as S2 from './sonido.js';
import * as S from './relevo-sonido.js';
const $ = i => document.getElementById(i), coma = (n, d = 1) => n.toFixed(d).replace('.', ','), mm = (a, b, x) => Math.max(a, Math.min(b, x)), azar = (a, b) => a + Math.random() * (b - a);
const DE = { cambio: 1, calle: 5, sx: 'H', eq: 'ESP', v: 9.5, marca: 7.5, varia: 'igual', cinta: 'ancha', n: 10, modo: 'cabeza', ajuste: 0, sala: true, fig: 'real', publico: true, son: true, que: 'entero', sitio: 'todas', auto: true, M: [10, 10, 9], riv: 7, nivel: 'parejos', vis: 'detras' };
// lo elegido en la otra parte de la app: la pista, el sonido y quién corre
let VC; const leeVC = () => { try { return JSON.parse(localStorage.getItem('vc-gustos')) || {}; } catch { return {}; } }; VC = leeVC(); const LUZ = () => { const v = leeVC(); return { noche: v.luz !== 'dia', compe: v.compe || 'auto' }; };   // de noche y las vallas, como en la pestaña de la carrera
const MODOS = { cabeza: ['Con la cabeza', 'Sin nada más. Cuenta cuando la cabeza se va hacia delante.'], tobillo: ['Mando en el tobillo', 'Ata un mando al tobillo de atrás. Cuenta cuando ese pie se levanta, como en los estudios con selecciones.'], gatillo: ['Con el gatillo', 'Aprietas el gatillo del mando al salir. Sirve para probar sin correr.'] };
let G; try { G = { ...DE, ...JSON.parse(localStorage.relevoGafas || '{}') }; } catch { G = { ...DE }; }
const PISTAS = Object.entries(SEDES).filter(([, s]) => s.cfg.ovalo !== 200).map(([k, s]) => [k, s.cfg]), cabe = k => PISTAS.some(p => p[0] === k); if (!cabe(G.sede)) G.sede = cabe(VC.sede) ? VC.sede : 'marbella';
if (!CAMBIO[G.cambio]) G.cambio = 1; if (!EQUIPOS[G.eq]) G.eq = 'ESP'; if (!MODOS[G.modo]) G.modo = 'cabeza'; for (const [k, a, b] of [['v', 6, 12], ['marca', 4, 12], ['ajuste', -200, 200], ['calle', 1, 8], ['n', 1, 20]]) G[k] = Number.isFinite(+G[k]) ? mm(a, b, +G[k]) : DE[k];
for (const m of Object.values(MODELOS)) { const [a, b] = m.rango, ok = (t, x) => Number.isFinite(+t) && t >= a && t <= b ? +t : x; G[m.kT] = Object.fromEntries(['H', 'M'].map(s => [s, m.T0[s].map((x, i) => ok(G[m.kT]?.[s]?.[i], x))])); G[m.kM] = [0, 1, 2].map(i => mm(...m.marcas, +G[m.kM]?.[i] || (m.kM === 'M' ? 10 : 6))); }
const REP = [['media', 'Equilibrado'], ['rapida', 'Sale fuerte'], ['final', 'Se guarda']]; G.E4 = [0, 1, 2, 3].map(i => REP.some(r => r[0] === G.E4?.[i]) ? G.E4[i] : 'media'); if (!['entero', 'largo', 'salida'].includes(G.que)) G.que = 'entero'; const entero = () => G.que !== 'salida', Mo = () => MODELOS[G.que] || MODELOS.entero, lee = s => { const q = s.trim().replace(',', '.').split(':'); return q.length > 1 ? 60 * q[0] + parseFloat(q[1]) : parseFloat(q[0]); }; if (!['todas', 0, 1, 2, 3].includes(G.sitio)) G.sitio = 'todas';
const guarda = () => { try { localStorage.relevoGafas = JSON.stringify(G); } catch {} };
G.fgH = { ...DE_SALIDA, piel: 'p4', pelo: 'corto', color: 'negro', ...G.fgH, cuerpo: 'h' }; G.fgM = { ...DE_SALIDA, piel: 'p3', pelo: 'coleta', color: 'castano', ...G.fgM, cuerpo: 'm' };

// ---------- ajustes ----------
function seg(id, L, k) { const c = $(id), p = () => { for (const b of c.children) b.setAttribute('aria-pressed', String(G[k]) === b.dataset.k); }; c.innerHTML = L.map(([v, t]) => `<button type="button" data-k="${v}">${t}</button>`).join(''); c.onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = L.find(l => String(l[0]) === b.dataset.k)[0]; G[k] = v; p(); cambia(); }; p(); }
function pintaNum() { $('oV').textContent = coma(+G.v) + ' m/s'; $('oM').textContent = coma(+G.marca) + ' m'; $('oA').textContent = (G.ajuste > 0 ? '+' : '') + G.ajuste + ' ms'; $('nModo').textContent = MODOS[G.modo][1]; }
function pintaAjustes() {
  seg('cCambio', Object.entries(CAMBIO).map(([k, c]) => [+k, `${c.n} · ${c.d}`]), 'cambio'); seg('cSx', [['H', 'Hombre'], ['M', 'Mujer']], 'sx'); seg('cFig', [['real', 'Realista'], ['dibujo', 'Dibujo']], 'fig'); seg('cSede', PISTAS.map(([k, c]) => [k, c.lugar]), 'sede'); seg('cVar', [['igual', 'Siempre igual'], ['cambia', 'Cambia un poco']], 'varia'); seg('cCinta', [['ancha', 'Ancha, se ve mejor'], ['real', 'De 5 × 40 cm']], 'cinta'); seg('cN', [[5, '5'], [10, '10'], [15, '15']], 'n'); seg('cModo', Object.entries(MODOS).map(([k, m]) => [k, m[0]]), 'modo');
  seg('cQue', [['entero', '4×100 entero'], ['largo', '4×400 entero'], ['salida', 'Salida del 4×100']], 'que'); seg('cSitio', [['todas', 'Los tres'], [1, 'Primero'], [2, 'Segundo'], [3, 'Tercero'], [0, 'Solo mirar']], 'sitio'); seg('cRiv', [[7, 'Siete'], [3, 'Tres'], [0, 'Ninguno']], 'riv'); seg('cNiv', [['peores', 'Más lentos'], ['parejos', 'Parejos'], ['mejores', 'Más rápidos']], 'nivel'); seg('cVis', VISTAS, 'vis'); seg('cAuto', [[true, 'Propuesta'], [false, 'A mano']], 'auto');
  $('calle').innerHTML = Array.from({ length: 8 }, (_, i) => `<option>${i + 1}</option>`).join(''); $('eq').innerHTML = Object.entries(EQUIPOS).map(([k, e]) => `<option value="${k}">${e.n}</option>`).join('');
  for (const k of ['calle', 'eq', 'v', 'marca', 'ajuste']) { $(k).value = G[k]; $(k).oninput = () => { G[k] = k === 'eq' ? $(k).value : +$(k).value; cambia(); }; } $('sala').checked = G.sala; $('sala').onchange = () => { G.sala = $('sala').checked; guarda(); }; for (const k of ['publico', 'son']) { $(k).checked = G[k]; $(k).onchange = () => { G[k] = $(k).checked; cambia(); }; } pintaLook(); pintaEquipo(); pintaNum();
}
// el equipo: los 100 m de cada posta y las tres marcas
function pintaEquipo() {
  document.body.dataset.que = G.que; const m = Mo(), l = G.que === 'largo', Q = G[m.kT][G.sx]; if (G.auto && entero()) G[m.kM] = m.propone(Q, G.sx, l ? G.E4 : []); const M = G[m.kM]; $('tEquipo').textContent = `Lo que hace cada posta en ${m.dist}${l ? ', saliendo de tacos' : ''}`; $('malT').textContent = `Escribe un tiempo entre ${m.rango[0]} y ${m.rango[1]} segundos${l ? ', o con minutos, como 1:02,5' : ''}.`; $('nAuto').textContent = l ? 'La propuesta es la salida con la que el testigo pierde menos tiempo en el cambio. En el 4×400 se recibe mirando: la marca es una ayuda, porque quien llega viene con fatiga. Sale de una simulación: comprueba en la pista con las vuestras.' : 'Saliendo justo cuando pisa la marca, la propuesta entrega el testigo antes del metro 18 de la zona. Si quien recibe corre más que quien llega, es más corta. Sale de una simulación: comprueba en la pista con las vuestras.';
  $('reparto').innerHTML = G.E4.map((e, i) => `<label>${i + 1}.ª posta<select data-i="${i}">${REP.map(([k, t]) => `<option value="${k}"${k === e ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`).join('');
  $('tiempos').innerHTML = Q.map((t, i) => `<label>${i + 1}.ª posta<input inputmode="decimal" autocomplete="off" data-i="${i}" value="${coma(t, 2)}"></label>`).join(''); $('marcas').innerHTML = M.map((m, i) => `<label class="lab" for="mk${i}">${i + 1}.${i === 1 ? 'º' : 'er'} cambio <output>${coma(m)} m</output></label><input type="range" id="mk${i}" data-i="${i}" min="${Mo().marcas[0]}" max="${Mo().marcas[1]}" step="0.1" value="${m}"${G.auto ? ' disabled' : ''}>`).join('');
  $('notaSitio').textContent = G.sitio === 'todas' ? 'En cada cambio pasas a estar en el sitio de quien recibe, y sales tú. Con las gafas puestas solo se puede hacer uno: será el primero.' : G.sitio ? 'Los otros dos cambios salen solos, con el error pequeño de cualquiera.' : 'Los tres cambios salen solos.';
}
$('tiempos').onchange = e => { const i = +e.target.dataset.i, m = Mo(), t = lee(e.target.value), ok = t >= m.rango[0] && t <= m.rango[1]; $('malT').hidden = ok; if (ok) { G[m.kT][G.sx][i] = t; cambia(); } };
$('reparto').onchange = e => { G.E4[+e.target.dataset.i] = e.target.value; cambia(); };
$('marcas').oninput = e => { const i = +e.target.dataset.i; const M = G[Mo().kM]; M[i] = +e.target.value; e.target.previousElementSibling.querySelector('output').textContent = coma(M[i]) + ' m'; guarda(); clearTimeout(pide); pide = setTimeout(monta, 150); };
// el aspecto de quien llega: se elige aquí o se copia del tuyo
function pintaLook() { const Y = G['fg' + G.sx], nom = x => Array.isArray(x) ? x[0] : x; for (const k of ['piel', 'pelo', 'color']) { const s = $('l-' + k); s.innerHTML = Object.entries(RASGOS[k]).map(([v, t]) => `<option value="${v}"${v === Y[k] ? ' selected' : ''}>${nom(t)}</option>`).join(''); s.onchange = () => { Y[k] = s.value; cambia(); }; } $('notaFig').hidden = G.fig !== 'real'; }
$('comoYo').onclick = () => { VC = leeVC(); const Y = VC['fg' + G.sx]; if (Y) G['fg' + G.sx] = { ...Y, cuerpo: G.sx === 'M' ? 'm' : 'h' }; if (EQUIPOS[VC.eq]) G.eq = VC.eq; if (VC.fig) G.fig = VC.fig === 'real' ? 'real' : 'dibujo'; pintaAjustes(); cambia(); };
let E, lista = false, pide = 0;
function cambia() { pintaEquipo(); guarda(); pintaNum(); pintaLook(); S.calla(!G.son); clearTimeout(pide); pide = setTimeout(monta, 60); }
async function monta() { clearTimeout(pide); pide = 0; { const z = LUZ(); if (E.id !== G.sede || z.noche !== E.luz.noche) { $('estado').textContent = 'Montando la pista…'; await new Promise(s => setTimeout(s, 30)); } E.sede(G.sede, z); } E.ponCalidad(leeVC().cal || 'auto'); if (lista) estado(); EN.S.calla(!G.son); if (entero()) { if (!E.el) await unMonta(); E.el.g.visible = E.marcas.visible = false; E.otra = (w, h) => EN.camara(w, h); return EN.monta(); } E.otra = null; EN.quita(); E.marcas.visible = true; const si = await unMonta(); if (E.el) E.el.g.visible = true; if (si) X.t0 = null; return si; }
async function unMonta() { const si = await E.monta({ cambio: G.cambio, calle: G.calle, marca: G.marca, cinta: G.cinta, sx: G.sx, eq: G.eq, fg: { ...G['fg' + G.sx] }, fig: G.fig, publico: G.publico }); return si; }

// ---------- la serie ----------
// fases: muestra → (coloca) → vuelve → espera → viene → sales → resultado → … → fin
const X = { fase: 'muestra', R: [], fps: [0, 0], t: 0, t0: null }, D0 = 58, det = new Detector('cabeza');
const gafas = () => E.R.xr.isPresenting, ir = f => { X.fase = f; X.desde = X.t; };
function dice(t, sub = '', col) { if (gafas()) return; $('grande').innerHTML = ''; $('grande').style.color = col || '#fff'; $('grande').append(t); if (sub) { const s = document.createElement('small'); s.textContent = sub; $('grande').append(s); } }
const largo = c => Math.abs(c) < 100 ? Math.abs(c) + ' cm' : coma(Math.abs(c) / 100, 2) + ' m';
const firma = r => r.ms == null ? [r.nula, '', '#ffb3a3'] : [r.ms === 0 ? 'Exacto' : `${Math.abs(r.ms)} ms ${r.ms > 0 ? 'tarde' : 'pronto'}`, `Estaba ${largo(r.cm)} ${r.cm >= 0 ? 'pasada la marca' : 'antes de la marca'}`, Math.abs(r.ms) <= 50 ? '#9df0c8' : '#ffe14a'];
function empieza() { S.calla(!G.son); S.despierta(); X.R = []; X.total = G.n; X.fps = [0, 0]; E.mira = [0, 0]; $('resul').hidden = true; document.body.classList.add('corre'); if (entero()) { X.fase = 'entero'; EN.empieza(X.t); $('bDeja').hidden = false; $('bEmpieza').blur(); return; } $('bDeja').hidden = false; $('bEmpieza').blur(); prepara(); }
function prepara() { X.v = Math.round(G.v * (G.varia === 'cambia' ? azar(.96, 1.04) : 1) * 100) / 100; X.D = Math.min(D0 + azar(-5, 5), 100 * G.cambio - 20 - G.marca + 8); X.tc = tarda(X.v, X.D); X.pausa = azar(1, 2.8); X.tr = null; E.vista = 'espera'; E.error(null); X.aqui = null; ir('vuelve'); }
function responde(t) {   // t: segundo de la salida, en el reloj de la escena
  if (X.fase !== 'viene' || X.tr != null) return; const u = t - X.t0, f = u - X.tc; if (f > NADIE) return nadie(); X.tr = u; let r; if (f < NULA) r = { ms: null, nula: 'Nula: demasiado pronto' }; else r = fallo(X.v, X.D, Math.max(0, u)); r.v = X.v; X.R.push(r); X.r = r; ir('sales'); $('bSal').hidden = true; S.aviso(r.ms != null && Math.abs(r.ms) <= 50);
}
function nadie() { X.r = { ms: null, nula: 'No has salido', v: X.v }; X.R.push(X.r); X.tr = X.tc; ir('sales'); $('bSal').hidden = true; S.aviso(false); }
function acaba() {
  const Q = resumen(X.R); X.Q = Q; ir('fin'); if (X.R.length) { pintaResul(Q); try { const L = JSON.parse(localStorage.relevoGafasSeries || '[]'); L.push({ f: Date.now(), cambio: G.cambio, v: G.v, marca: G.marca, con: gafas() ? G.modo : 'pantalla', ms: X.R.map(r => r.ms) }); localStorage.relevoGafasSeries = JSON.stringify(L.slice(-200)); } catch {} }
  if (!gafas()) fuera();
}
function fuera() { if (entero()) { S2.calla(); S.calla(!G.son); EN.fase = 'muestra'; EN.mues = null; EN.flash = null; EN.xr = null; $('crono').hidden = $('bSalta').hidden = true; } ir('muestra'); X.t0 = null; E.vista = 'espera'; E.error(null); E.real(false); E.aro.visible = false; E.ponCartel(0, false); E.ponCartel(1, false); document.body.classList.remove('corre'); $('bSal').hidden = $('bDeja').hidden = true; dice(''); estado(); if (!$('resul').hidden) $('resul').scrollIntoView({ block: 'start' }); }
const estado = () => { $('estado').textContent = lista ? `${entero() ? `El ${Mo().n} entero` : 'Salida del 4×100'} en ${SEDES[G.sede].cfg.lugar}. Arrastra para mirar.` : 'Montando la pista…'; };
const tend = Q => Math.abs(Q.sesgo) < 15 ? 'Sin tendencia clara a salir pronto ni tarde.' : `De media, ${Math.abs(Q.sesgo)} ms ${Q.sesgo > 0 ? 'tarde' : 'pronto'}.`;
function pintaResul(Q) {
  $('resul').hidden = false; $('resul').querySelector('h2').textContent = 'La última serie'; $('rCambios').hidden = true; $('rGrande').textContent = Q.n ? `${Q.ms} ms de error medio` : 'Ninguna salida válida'; const im = X.fps[1] > 1 && gafas() ? ` Las gafas han ido a ${Math.round(X.fps[0] / X.fps[1])} imágenes por segundo.` : '';
  $('rTexto').textContent = (Q.n ? `El compañero, a ${largo(Q.cm)} de la marca de media. ${Q.bien} de ${X.R.length} a 50 ms o menos. ${tend(Q)}` : '') + im;
  $('rLista').innerHTML = X.R.map((r, i) => `<li><span>${i + 1}.ª</span>${r.ms == null ? `<b class="mal">${r.nula.split(':')[0]}</b>` : `<b class="${Math.abs(r.ms) <= 50 ? 'bien' : ''}">${r.ms > 0 ? '+' : r.ms < 0 ? '−' : ''}${Math.abs(r.ms)} ms</b>`}</li>`).join('');
}

// ---------- cada imagen ----------
const P = new Vector3(), F = new Vector3(), A = new Euler(), W = new Vector3();
function cabeza() { const c = E.cam; A.setFromQuaternion(c.quaternion, 'YXZ'); return { x: c.position.x, y: c.position.y, z: c.position.z, giro: A.y }; }   // en las gafas, three pone aquí la cabeza dentro de la sala
function paso(ahora, cuadro) {
  const dt = Math.max(0, Math.min(.1, ahora - X.t)); if (X.fase !== 'muestra' && gafas() && ahora > X.t) { X.fps[0]++; X.fps[1] += ahora - X.t; } X.t = ahora; if (!lista || !E.el) return; if (entero()) { if (gafas()) { S.oye(E.cam.getWorldPosition(P), E.cam.getWorldDirection(F)); } return EN.paso(ahora, cuadro); } const q = X.t - X.desde, g = gafas(), c = g ? cabeza() : null, s = c ? E.enSala(c) : null;
  if (g) S.oye(E.cam.getWorldPosition(P), E.cam.getWorldDirection(F));
  let x = 0, v = 0;
  const corre = u => { x = recorrido(X.v, u); v = rapidez(X.v, u); };
  if (X.fase === 'muestra') { X.t0 ??= ahora; const V0 = G.v, D = Math.min(30, 100 * G.cambio - 20 - G.marca + 8), u = (ahora - X.t0) % (tarda(V0, D) + 1.6); X.v = V0; X.D = D; corre(u); }
  else if (X.fase === 'vuelve') {   // con las gafas, empieza sola cuando llevas un momento en tu sitio
    if (!g) { if (q > .5) { ir('espera'); } } else { const en = Math.hypot(s.f, s.l) < .45; X.aqui = en ? X.aqui ?? ahora : null; if (en && X.R.length) E.real(false); if (X.aqui != null && ahora - X.aqui > (X.R.length ? .8 : 1.2)) { E.real(false); ir('espera'); } }
  } else if (X.fase === 'espera') { if (q > X.pausa) { X.t0 = ahora; det.modo = G.modo; det.reset(); ir('viene'); $('bSal').hidden = g; } }
  if (X.fase === 'viene') {
    const u = ahora - X.t0; corre(u);
    if (g && G.modo !== 'gatillo') { const t = det.mete(ahora, s, pie(cuadro)); if (t != null) responde(t + G.ajuste / 1000); }
    if (X.fase === 'viene' && u > X.tc + NADIE) nadie();
  }
  if (X.fase === 'sales') { const d = ahora - X.desde; corre(Math.max(X.tr + d, ahora - X.t0)); if (g && G.sala && X.ra && d > .25) E.real(true); if (d > (g ? .9 : .45)) { ir('resultado'); E.error(X.r.ms != null ? X.r.cm / 100 : null); E.foto = X.r.ms != null ? X.r.cm / 100 : 0; if (!g) { E.vista = 'foto'; dice(...firma(X.r)); } } }
  if (X.fase === 'resultado') {
    corre(X.tr); v = Math.max(v, .6); const ya = X.R.length >= X.total;
    if (!g) { if (X.t - X.desde > 2.6) ya ? acaba() : prepara(); }
    else { const en = Math.hypot(s.f, s.l) < .6; if (en) { E.real(false); X.visto ??= ahora; } if (X.visto && ahora - X.visto > 2.6) { X.visto = null; ya ? acaba() : prepara(); } else if (ya && X.t - X.desde > 6) { X.visto = null; acaba(); } }
  }
  if (X.fase === 'fin') { corre(X.tr ?? 0); }
  if (!E.esReal) { const p = E.pon(x, X.D, v, X.v, dt); if (p && X.fase !== 'resultado' && X.fase !== 'fin') S.paso(W.copy(p), v); } E.testigo.visible = true;
  g ? cartel(c, s) : (X.fase !== 'muestra' && ($('estado').textContent = `Salida ${Math.min(X.total, X.R.length + (['sales', 'resultado'].includes(X.fase) ? 0 : 1))} de ${X.total}`), ['vuelve', 'espera'].includes(X.fase) && dice('Listos', 'Toca cuando pise la marca'), X.fase === 'viene' && dice(''));
}
// el mando del tobillo es el que está más abajo
function pie(cuadro) { if (G.modo !== 'tobillo' || !cuadro) return null; const ref = E.R.xr.getReferenceSpace(); let m = null; for (const i of cuadro.session.inputSources) { if (!i.gripSpace || i.hand) continue; const p = cuadro.getPose(i.gripSpace, ref)?.transform.position; if (p && (!m || p.y < m.y)) m = p; } return m && m.y < .6 ? E.enSala(m) : null; }

// ---------- lo que se lee dentro de las gafas ----------
function cartel(c, s) {
  const f = X.fase, r = X.r, n = X.R.length, A1 = '#ffe14a'; let L = null, atras = false;
  if (f === 'coloca') L = [['Ponte donde tengas sitio libre delante', 60], ['Mira hacia donde vas a correr', 60], ['y aprieta el gatillo', 84, A1]];
  else if (f === 'vuelve') L = X.aqui == null ? [[`Salida ${n + 1} de ${X.total}`, 90], ['Vuelve al círculo amarillo', 64, A1]] : [[`Salida ${n + 1} de ${X.total}`, 90], ['Gírate y busca a tu compañero', 64, A1]];
  else if (f === 'espera' && X.t - X.desde < 1) L = [[`Salida ${n + 1} de ${X.total}`, 90], ['Gírate y busca a tu compañero', 64, A1]];
  else if (f === 'sales') L = [['Frena', 170, A1]];
  else if (f === 'resultado') { const [a, b, col] = firma(r); L = [[a, 120, col], [b || 'Repite en la siguiente', 60], [Math.hypot(s.f, s.l) < .6 ? 'Gírate y mira dónde estaba' : 'Vuelve al círculo amarillo', 50, '#c9cff5']]; atras = true; }
  else if (f === 'fin') { const Q = X.Q; L = Q?.n ? [[`${Q.ms} ms de error medio`, 100], [`${Q.bien} de ${n} a 50 ms o menos`, 58], [tend(Q), 46, '#c9cff5'], ['Gatillo: otra serie', 58, A1]] : [['Serie acabada', 100], ['Gatillo: otra serie', 58, A1]]; }
  if (G.modo === 'tobillo' && ['vuelve'].includes(f) && X.sinPie) L.push(['No encuentro el mando del tobillo', 46, '#ffb3a3']);
  E.aro.visible = f !== 'coloca' && f !== 'viene'; if (L) E.escribe(L);
  // delante de ti, hacia la carrera; en el resultado, también hacia atrás, al otro lado del compañero
  const ref = E.ref, y = mm(1.1, 1.7, c.y - .05), lejos = f === 'sales' ? 2.4 : Math.max(2.4, s.f + 2.4); if (f !== X.fc) { X.fc = f; X.lejos = lejos; } const d = f === 'sales' || f === 'resultado' ? Math.max(X.lejos, s.f + 1.6) : 2.4; X.lejos = Math.max(X.lejos, d);
  const pos = f === 'coloca' ? W.set(c.x - Math.sin(c.giro) * 2.2, y, c.z - Math.cos(c.giro) * 2.2) : W.set(ref.x + ref.f[0] * d, y, ref.z + ref.f[1] * d); E.ponCartel(0, !!L, pos, E.sala.localToWorld(F.set(pos.x - (pos.x - c.x), y, pos.z - (pos.z - c.z))));
  const B = atras && !E.esReal; if (B) { const la = CAMBIO[G.cambio].trae < 0 ? 1 : -1, p = E.sala.localToWorld(P.set(ref.x - ref.f[0] * 4.4 - ref.f[1] * 1.2 * la, y + .15, ref.z - ref.f[1] * 4.4 + ref.f[0] * 1.2 * la)).clone(); E.ponCartel(1, true, p, E.cam.getWorldPosition(F)); } else E.ponCartel(1, false);
}

// ---------- entrar y salir de las gafas ----------
async function gafasOn() {
  S.calla(!G.son); S.despierta(); const o = { requiredFeatures: ['local-floor'], optionalFeatures: ['bounded-floor', 'hand-tracking'] }; let ses = null; X.ra = false;
  try { if (G.sala && await navigator.xr.isSessionSupported('immersive-ar').catch(() => false)) { ses = await navigator.xr.requestSession('immersive-ar', o); X.ra = ses.environmentBlendMode === 'alpha-blend'; } } catch { ses = null; }
  try { ses ??= await navigator.xr.requestSession('immersive-vr', o); await E.R.xr.setSession(ses); } catch (e) { $('hayGafas').textContent = 'No se ha podido entrar en las gafas: ' + e.message; return; }
  E.cam.fov = 70; if (entero()) { EN.ra = X.ra; EN.xr = 'coloca'; EN.fase = 'muestra'; X.fase = 'entero'; $('resul').hidden = true; await EN.monta(); EN.xr = 'coloca'; E.recoloca();
    ses.addEventListener('select', () => EN.gatillo()); ses.addEventListener('selectstart', () => EN.gatillo(true)); ses.addEventListener('squeeze', () => { E.real(false); EN.fase = 'muestra'; EN.xr = 'coloca'; S2calla(); }); ses.addEventListener('end', () => { E.an = 0; E.cam.position.set(0, 0, 0); E.cam.quaternion.identity(); E.recoloca(); fuera(); monta(); }); return; }
  X.R = []; X.total = G.n; X.fps = [0, 0]; $('resul').hidden = true; ir('coloca');
  ses.addEventListener('select', () => { if (X.fase === 'coloca' || X.fase === 'fin') { const c = cabeza(); if (X.fase === 'coloca') E.recoloca([c.x, c.z, c.giro]); E.real(false); X.R = []; X.total = G.n; X.fps = [0, 0]; prepara(); } });
  ses.addEventListener('selectstart', () => { if (G.modo === 'gatillo' && X.fase === 'viene') responde(X.t + G.ajuste / 1000); });
  ses.addEventListener('squeeze', () => { if (!['viene', 'sales'].includes(X.fase)) { E.real(false); X.R.length && X.fase !== 'fin' ? 0 : X.R = []; ir('coloca'); } });
  ses.addEventListener('end', () => { const hechas = X.R.length && X.fase !== 'fin'; E.an = 0; if (hechas) { const Q = resumen(X.R); pintaResul(Q); } E.cam.position.set(0, 0, 0); E.cam.quaternion.identity(); E.recoloca(); fuera(); });
}
async function miraGafas() { let hay = false; try { hay = !!navigator.xr && (await navigator.xr.isSessionSupported('immersive-vr') || await navigator.xr.isSessionSupported('immersive-ar')); } catch {} $('bGafas').hidden = !hay; $('bEmpieza').textContent = hay ? 'Probar en la pantalla' : 'Empezar'; $('hayGafas').textContent = hay ? 'Gafas encontradas. Toca «Entrar con las gafas».' : 'Aquí no hay gafas. Abre esta misma página en el navegador de unas Meta Quest y saldrá el botón para entrar.'; }

// ---------- arranque ----------
pintaAjustes();
try { E = new Escena($('lienzo'), G.sede, LUZ()); } catch (e) { $('estado').textContent = 'Este aparato no puede mostrar la pista en 3D.'; throw e; }
const EN = new Entero({ E, G, $, S, dice, firma, coma, cabeza, pie, det, fuera }), S2calla = () => S2.calla();
window.RG = { EN, E, X, G, det, paso, monta, responde };
const toca = e => { const en = entero(); if (!(en ? EN.toca : X.fase === 'viene') || gafas()) return; e.preventDefault(); const t0 = e.timeStamp / 1000, t = Math.abs(t0 - performance.now() / 1000) < .5 ? t0 : performance.now() / 1000; en ? EN.responde(t) : responde(t); };
let ar = null; $('escena').addEventListener('pointerdown', e => { if (e.target.closest('#bDeja,#bSalta,#abajo')) return; if (X.fase === 'viene' || (entero() && EN.toca)) return toca(e); ar = [e.clientX, e.clientY]; });
addEventListener('pointermove', e => { if (!ar || gafas()) return; const k = .004; E.mira = [E.mira[0] + (e.clientX - ar[0]) * k, mm(-.9, .9, E.mira[1] + (e.clientY - ar[1]) * k)]; ar = [e.clientX, e.clientY]; }); for (const q of ['pointerup', 'pointercancel']) addEventListener(q, () => { ar = null; });
addEventListener('keydown', e => { if (e.repeat) return; if ((e.code === 'Space' || e.code === 'Enter') && (X.fase === 'viene' || X.fase === 'entero')) toca(e); if (e.code === 'Escape' && X.fase !== 'muestra' && !gafas()) X.R.length && !entero() ? acaba() : fuera(); });
$('bEmpieza').onclick = async () => { if (pide) await monta(); empieza(); }; $('bGafas').onclick = async () => { if (pide) await monta(); gafasOn(); }; $('bSalta').onclick = () => EN.salta(); $('bDeja').onclick = () => X.R.length && !entero() ? acaba() : fuera();
document.addEventListener('visibilitychange', () => { if (document.hidden && !gafas() && !['muestra', 'fin'].includes(X.fase)) { X.R.length && !entero() ? acaba() : fuera(); } });
// el reloj es el del momento en que la imagen se ve: así lo que se mide y lo que se mira van a la vez
E.R.setAnimationLoop((t, cuadro) => { paso((cuadro?.predictedDisplayTime ?? t) / 1000, cuadro); if (gafas() && X.fase === 'vuelve') X.sinPie = G.modo === 'tobillo' && !pie(cuadro); const c = $('lienzo'); E.pinta(c.clientWidth, c.clientHeight); });
miraGafas(); navigator.xr?.addEventListener?.('devicechange', miraGafas);
await monta(); lista = true; $('bEmpieza').disabled = false; estado();
