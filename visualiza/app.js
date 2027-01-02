// Visualiza tu carrera · la pantalla
import { PRUEBAS, ESTRATEGIAS, usaPista, calles, aCalle, enCubierta, cubierta, puntos, nombreTramo, acumulados, ritmoVallas, carrera, META, RI } from './carrera.js';
import { DE_SALIDA, EQUIPOS, RASGOS, ROPA, figura } from './rasgos.js';
import { NIVELES, ESTR, propuesta, campo, colorRival, puestos, llegada, sortea, hayVaiven, sorteaRitmos } from './rivales.js';
import { repartePasos, frecuencias, leeCarreras, patron, suma } from './patron.js';
import { Simula, CAMARAS } from './simula.js';
import { SEDES } from './mundo.js';
import { Video } from './video.js';
import * as S from './sonido.js';
import { CALIDADES, cual } from './calidad.js';
import { arranca, cansa } from './mirada.js';
import * as Voz from './voces.js';
const VER = '1.7.0', $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'), n = (x, d = 0) => x.toFixed(d).replace('.', ',');
const fT = s => { s = Math.round(s * 100) / 100; const m = Math.floor(s / 60), r = s - m * 60; return m ? m + ':' + (r < 10 ? '0' : '') + n(r, 2) : n(s, 2); };
const leeT = x => { const q = String(x).trim().replace(',', '.').match(/^(?:(\d+)[:'’ ])?\s*(\d+(?:\.\d+)?)\s*(?:s|")?$/); if (!q) return null; const m = +(q[1] || 0), s = +q[2]; return m && s >= 60 ? null : m * 60 + s; };
const CL = { '60 m': [[0, 'Empuja'], [20, 'Arriba'], [45, 'Hasta el final']], '100 m': [[0, 'Empuja'], [30, 'Arriba'], [60, 'Suelta'], [85, 'Hasta el final']], '200 m': [[0, 'Empuja'], [50, 'Curva'], [100, 'Sal lanzando'], [150, 'Suelta']], '400 m': [[0, 'Empuja'], [60, 'Suelta'], [200, 'Ritmo'], [250, 'Frecuencia'], [300, 'Brazos'], [350, 'Cadera alta']], '800 m': [[0, 'Sal con ritmo'], [115, 'Calle uno'], [200, 'Suelta'], [400, 'Sigo aquí'], [500, 'Cerca'], [600, 'Ahora'], [700, 'Brazos']], '400 m vallas': [[0, 'Empuja'], [35, 'Ataca la primera'], [120, 'Ritmo'], [220, 'Sigue atacando'], [300, 'Cadera alta'], [365, 'Todo']], '110 m vallas': [[0, 'Empuja'], [11, 'Ataca'], [45, 'Ritmo'], [97, 'Corre']] }; CL['100 m vallas'] = CL['110 m vallas'];

// ---------- lo que se guarda en este aparato ----------
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem('vc-' + k)) ?? d; } catch { return d; } }, pon = (k, v) => { try { localStorage.setItem('vc-' + k, JSON.stringify(v)); return true; } catch { return false; } };
const de0 = (p, sx) => { sx = PRUEBAS[p].sexo || sx; return { p, sx, marca: PRUEBAS[p].obj[sx], calle: p === '800 m' ? 4 : 5, est: ESTRATEGIAS[p][0][0], liebre: 500, rivales: true, nivel: 'gano', rl: null, ac: null, pasos: null, pt: null, pat: null, pie: 'D', claves: CL[p].map(x => [...x]) }; };
let P = lee('plan', null); if (!P || !PRUEBAS[P.p]) P = de0('400 m', 'M');
let G = { sMega: 1, sGente: 1, sPasos: 1, sVoz: 1, sPublico: 1, sAire: 1, numeros: 1, vista: 'ojos', cam: 'detras', mudo: 0, xr: 'grada', borde: 1, fig: 'dibujo', sal: 'todo', tP: 'normal', tL: 'var', cal: 'auto', quieta: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0, ...lee('gustos', {}) }, memoria = lee('memoria', {}); G.fondo ??= G.sPublico ? 'todo' : 'viento'; if (!SEDES[G.sede]) G.sede = 'marbella'; usaPista(SEDES[G.sede].cfg.ovalo);
// qué pruebas se corren en cada pista, y la más parecida cuando la elegida no se puede
const cabe = p => cubierta ? enCubierta(p) : p !== '60 m', OTRA = { '100 m': '60 m', '100 m vallas': '60 m', '110 m vallas': '60 m', '400 m vallas': '400 m', '60 m': '100 m' }; if (!cabe(P.p)) { G.sede = P.p === '60 m' ? 'valencia' : 'marbella'; usaPista(SEDES[G.sede].cfg.ovalo); }
if (!G.fgM) {   // la primera vez: se aprovecha lo que hubiera elegido en versiones anteriores
  const i = { '#f3d0b3': 'p1', '#b57a50': 'p3', '#7d4d31': 'p5', '#4e3122': 'p6' }[G.piel] || 'p2', c = { '#1b1512': 'negro', '#a8693a': 'claro', '#dcb56a': 'rubio', '#b8b8bd': 'gris' }[G.pelo] || 'castano', b = { ...DE_SALIDA, piel: i, color: c };
  G.fgM = { ...b, cuerpo: 'm', pelo: G.coleta === false ? 'corto' : 'coleta' }; G.fgH = { ...b, cuerpo: 'h' }; G.eq = Object.keys(EQUIPOS).find(k => EQUIPOS[k].liso && EQUIPOS[k].cam === G.color && k !== 'C1') || 'ESP'; G.fig = 'dibujo'; for (const k of ['color', 'piel', 'pelo', 'coleta']) delete G[k];
}
const FG = () => G['fg' + P.sx], LOOK = () => ({ eq: G.eq, fg: FG(), ...(P.sx === 'M' && G.fig === 'real' ? { ropa: G.ropa } : {}) }); let deCerca = false, vistoSx = '';
const guardaPlan = () => { pon('plan', P); memoria[P.p + P.sx] = P; pon('memoria', memoria); }, guardaG = () => pon('gustos', G);
const autoAc = () => acumulados(P.p, P.sx, P.marca, P.est), autoPasos = () => PRUEBAS[P.p].v ? ritmoVallas(P.p, P.sx, P.marca) : PRUEBAS[P.p].pasos[P.sx], AC = () => P.ac || autoAc(), PA = () => PRUEBAS[P.p].v ? P.pasos || autoPasos() : P.pt || repartePasos(P.p, P.pasos || autoPasos(), AC());

// ---------- 3D ----------
let sim = null; try { sim = new Simula($('lienzo'), G.sede); sim.cam = G.cam; sim.fig = G.fig; sim.verGente = !!G.sGente; sim.tranquila = !!G.quieta; sim.ponCalidad(G.cal); } catch (e) { console.error(e); $('lienzo').hidden = true; $('orden').style.fontSize = '20px'; $('orden').textContent = 'Este navegador no puede pintar en 3D. Los ojos cerrados y los vídeos sí funcionan.'; }
const V = { ojos: new Video($('vOjos'), 'ojos'), fuera: new Video($('vFuera'), 'fuera') };
let C = null, R = [];
const nivel = () => P.rivales === false ? 'no' : P.nivel || 'gano', ord = q => q + (P.sx === 'M' ? '.ª' : '.º');
let ritmos = null, sorteo = null;   // la carrera sorpresa que toca: se sortea al dar la salida
function monta() { const o = { ...P, calle: miCalle(), nivel: nivel(), ac: AC(), pasos: PA(), look: LOOK(), pu: P.azar ? sorteo?.pu : P.pu, gusto: sorteo?.gusto, vaiven: ritmos }; o.C = C = carrera(o); o.campo = R = campo(o); if (sim) sim.monta(o); if (vistoSx !== P.sx) { vistoSx = P.sx; pintaQuien(); } }

// ---------- ajustes ----------
const chips = (id, L, sel, f) => { $(id).innerHTML = L.map(([k, t]) => `<button type="button" data-k="${esc(k)}" aria-pressed="${String(k) === String(sel)}">${esc(t)}</button>`).join(''); $(id).onclick = e => { const b = e.target.closest('button'); if (b) f(b.dataset.k); }; };
function cambia(o, auto) { Object.assign(P, o); if (auto) { P.ac = P.pat = null; if (auto > 1) P.pasos = P.pt = null; } guardaPlan(); pintaTodo(); }
function otraPrueba(p, sx) { sx = PRUEBAS[p].sexo || sx; P = memoria[p + sx] || de0(p, sx); guardaPlan(); pintaTodo(); cargaVideos(); }
const miCalle = () => aCalle(P.p, P.calle);   // en la cubierta hay menos calles: la tuya no se pierde
// ---------- la pista ----------
function pintaSedes() { $('cSede').innerHTML = Object.entries(SEDES).map(([k, { cfg: c }]) => `<button type="button" data-k="${k}" aria-pressed="${k === G.sede}"><i style="--p:${c.col.pista};--f:${c.interior || '#5f9150'}"></i><span><b>${esc(c.lugar)}</b>${esc(c.nombre)}${c.ovalo === 200 ? ', cubierta de 200 m' : ''}</span></button>`).join(''); }
$('cSede').onclick = e => { const b = e.target.closest('button'); if (b) cambiaSede(b.dataset.k); };
function cambiaSede(k) {
  if (k === G.sede || !SEDES[k] || X.modo !== 'muestra') return; $('notaSede').textContent = 'Montando la pista…';
  setTimeout(() => { ponSede(k); const antes = P.p; if (!cabe(P.p)) otraPrueba(OTRA[P.p], P.sx); else pintaTodo(); notaSede(antes); }, 30);
}
// la carrera que se abre puede no caber en la pista puesta (o llevar la suya guardada): se cambia la pista, no la carrera
function sedePara(k) { if (!SEDES[k]) k = cabe(P.p) ? G.sede : P.p === '60 m' ? 'valencia' : 'marbella'; if (k === G.sede) return; ponSede(k); notaSede(); }
function ponSede(k) { G.sede = k; guardaG(); usaPista(SEDES[k].cfg.ovalo); pintaSedes(); if (sim) { sim.sede(k); sim.lib.publico.visible = !!G.sPublico; } S.cfgSonido({ dentro: cubierta }); }
function notaSede(antes) { $('notaSede').textContent = (antes && antes !== P.p ? `Aquí no hay ${antes}: te he puesto ${P.p}. ` : '') + (cubierta ? 'Pista de 200 m, con las curvas en cuesta y seis calles; la recta de 60 m tiene ocho. En el 400 se sale de la calle 3 a la 6, se corre por calles dos curvas y luego se va a la cuerda. Los ritmos salen de carreras al aire libre: pon aquí tu marca de pista cubierta.' : ''); }
function pintaTodo() {
  const Q = PRUEBAS[P.p]; sorteo = ritmos = null; monta();
  chips('cPrueba', Object.keys(PRUEBAS).filter(cabe).map(k => [k, k]), P.p, k => otraPrueba(k, P.sx)); chips('cSexo', Q.sexo ? [[Q.sexo, Q.sexo === 'H' ? 'Hombres' : 'Mujeres']] : [['M', 'Mujeres'], ['H', 'Hombres']], P.sx, k => k !== P.sx && otraPrueba(P.p, k));
  $('marca').value = fT(P.marca); $('malaMarca').hidden = true; $('calle').innerHTML = calles(P.p).map(c => `<option${c === miCalle() ? ' selected' : ''}>${c}</option>`).join('');
  $('cEst').innerHTML = ESTRATEGIAS[P.p].map(([k, t, d]) => `<button type="button" data-k="${k}" aria-pressed="${k === P.est}"><b>${t}</b>${d}</button>`).join('');
  $('opLiebre').hidden = !(P.p === '800 m' && P.est === 'liebre'); chips('cLiebre', [[400, '400 m'], [500, '500 m'], [600, '600 m']], P.liebre, k => cambia({ liebre: +k }));
  $('notaEst').textContent = (P.p === '800 m' ? 'En el 800 el reparto es una propuesta para ajustar: en la base de datos no hay parciales de esta prueba.' : 'El reparto sale de la base de datos, con las carreras de tu franja de marca.');
  pintaSalida(); pintaPatron(); pintaRitmo(); pintaRivales(); pintaPasos(); pintaClaves(); $('resumen').textContent = `${P.p}, ${fT(C.T)}, calle ${miCalle()}. ${ESTRATEGIAS[P.p].find(e => e[0] === P.est)[1]}.`;
}
$('cEst').onclick = e => { const b = e.target.closest('button'); if (b) cambia({ est: b.dataset.k }, 1); };
// si te pones en la calle de un rival, ese rival pasa a la que dejas
$('calle').onchange = e => { const c = +e.target.value; cambia({ calle: c, rl: P.rl && P.rl.map(r => r.c === c ? { ...r, c: P.calle } : r).sort((a, b) => a.c - b.c) }); };
$('marca').onchange = e => { const t = leeT(e.target.value), o = PRUEBAS[P.p].obj[P.sx], bien = t && t > o * .8 && t < o * 2; $('malaMarca').hidden = !!bien; if (!bien) { $('malaMarca').textContent = `No parece una marca de ${P.p}. Escríbela como ${fT(o)}.`; return; } if (P.pat && P.ac) { const T = P.ac[P.ac.length - 1]; cambia({ marca: t, ac: P.ac.map((q, i) => i === P.ac.length - 1 ? t : q / T * t) }); } else cambia({ marca: t }, 2); };

// ---------- la salida ----------
const TP = [['corto', 'Rápido', 8, 8], ['normal', 'Normal', 14, 14], ['largo', 'De campeonato', 22, 22], ['var', 'Sorpresa', 9, 22]], TP8 = [['corto', 'Rápido', 5, 5], ['normal', 'Normal', 7, 7], ['largo', 'Largo', 11, 11], ['var', 'Sorpresa', 5, 11]], TL = [['corto', 'Corto', 1.5, 1.5], ['normal', 'Normal', 2, 2], ['largo', 'Largo', 3, 3], ['var', 'Sorpresa', 1.4, 3.2]];
const nT = L => L.map(([k, t, a, b]) => [k, `${t}, ${a === b ? n(a, a % 1 ? 1 : 0) : n(a, a % 1 ? 1 : 0) + ' a ' + n(b, b % 1 ? 1 : 0)} s`]), saca = (L, k) => { const [, , a, b] = L.find(q => q[0] === k) || L[1]; return a + Math.random() * (b - a); };
function pintaSalida() { const t = PRUEBAS[P.p].tacos, todo = G.sal === 'todo', g = k => v => { G[k] = v; guardaG(); pintaSalida(); };
  chips('cSal', [['todo', t ? 'A sus puestos, listos y disparo' : 'A sus puestos y disparo'], ['disparo', 'Solo el disparo']], G.sal, g('sal')); $('opSal').hidden = $('opVoz').hidden = !todo;
  $('notaSal').textContent = todo ? (t ? 'De pie detrás de los tacos. Con «A sus puestos» te acercas, bajas las manos y metes los pies. Con «Listos» sube la cadera.' : 'De pie detrás de la línea. Con «A sus puestos» te acercas y te quedas a punto. En el 800 no hay «Listos».') : (t ? 'Empiezas ya en los tacos, con la cadera arriba. Nadie habla: solo suena el disparo.' : 'Empiezas ya en la línea. Nadie habla: solo suena el disparo.');
  $('lP').textContent = t ? 'De «A sus puestos» a «Listos»' : 'De «A sus puestos» al disparo'; chips('cP', nT(t ? TP : TP8), G.tP, g('tP')); $('lL').hidden = $('cL').hidden = todo && !t; $('lL').textContent = todo ? 'De «Listos» al disparo' : 'Espera hasta el disparo'; chips('cL', nT(todo ? TL : TL.map(([k, q, a, b]) => [k, q, a + 2, b + 2])), G.tL, g('tL'));
  $('juez').innerHTML = ['A sus puestos', ...(t ? ['Listos'] : [])].map(q => { const h = S.hayGrabacion(Voz.llave(q)); return `<button class="sec" data-j="${q}">${h ? 'Cambiar' : 'Grabar'} «${q}»</button>${h ? `<button class="sec" data-jq="${q}" aria-label="Quitar la grabación de ${q}">×</button>` : ''}`; }).join(''); }
$('juez').onclick = async e => { const { j, jq } = e.target.dataset; if (j) graba(Voz.llave(j), `Graba «${j}»`, 'Dilo como un juez de salidas: claro y sin prisa.', 5, pintaSalida); if (jq) { await Voz.borra(Voz.llave(jq)); pintaSalida(); } };

function pintaRitmo() {
  const ac = AC(), X = [0, ...puntos(P.p), PRUEBAS[P.p].D], tr = ac.map((t, i) => t - (i ? ac[i - 1] : 0)), v = tr.map((t, i) => (X[i + 1] - X[i]) / t), T = ac[ac.length - 1];
  const i2 = P.p === '800 m' ? 3 : ({ '400 m': 3, '200 m': 1, '100 m': 4, '60 m': 2 })[P.p]; let tx = '';
  if (i2 != null) tx = `Pasas por el ${X[i2 + 1]} en ${fT(ac[i2])}. La segunda mitad, en ${fT(T - ac[i2])}: ${n(Math.abs(T - 2 * ac[i2]), 2)} s más ${T - 2 * ac[i2] > 0 ? 'lenta' : 'rápida'}.`;
  else { const q = tr.slice(1, -1); tx = `Primera valla en ${fT(ac[0])}. De valla a valla, del más rápido (${n(Math.min(...q), 2)} s) al más lento (${n(Math.max(...q), 2)} s), ${n(Math.max(...q) - Math.min(...q), 2)} s.`; } $('lec').textContent = tx;
  $('tramos').innerHTML = tr.map((t, i) => `<label>${nombreTramo(P.p, i)}<input id="tr${i}" data-i="${i}" inputmode="decimal" value="${n(t, 2)}" autocomplete="off"><small>${fT(ac[i])}</small></label>`).join('');
  const dif = T - P.marca, mal = Math.abs(dif) > .005; $('cuadre').hidden = $('cuadra').hidden = !mal; $('cuadre').textContent = `Estos parciales suman ${fT(T)}, ${n(Math.abs(dif), 2)} s ${dif > 0 ? 'más' : 'menos'} que tu marca objetivo.`; $('cuadra').textContent = `Cuadrar a ${fT(P.marca)}`; $('auto').hidden = !P.ac;
  graf('graf', v, 'Velocidad de cada tramo (m/s)');
}
const GV = {};
function graf(id, datos, titulo) { if (datos) GV[id] = [datos, titulo]; const g = $(id), W = g.clientWidth || 320, H = 230, v = GV[id][0], k = v.length, a = Math.min(...v), b = Math.max(...v), m = (b - a || 1) * .16, y0 = a - m, y1 = b + m, L = 34, x = i => L + (W - L - 16) * (i + .5) / k, y = q => 26 + (H - 66) * (y1 - q) / (y1 - y0), pas = (W - L - 16) / k;
  const st = [.05, .1, .2, .25, .5, 1, 2].find(s => (y1 - y0) / s <= 5) || 2; let s = ''; for (let q = Math.ceil(y0 / st) * st; q <= y1; q += st) s += `<line x1="${L}" x2="${W}" y1="${y(q)}" y2="${y(q)}" stroke="var(--line)"/><text class="e" x="0" y="${y(q) + 4}">${n(q, st < .1 || st === .25 ? 2 : 1)}</text>`;
  s += `<polyline fill="none" stroke="var(--azul)" stroke-width="3" stroke-linejoin="round" points="${v.map((q, i) => x(i) + ',' + y(q)).join(' ')}"/>`; v.forEach((q, i) => { const baja = (!i || v[i - 1] > q) && (i === k - 1 || v[i + 1] > q); s += `<circle cx="${x(i)}" cy="${y(q)}" r="4.5" fill="var(--azul)"/><text x="${x(i) + (i && i < k - 1 && !baja ? v[i - 1] > q ? 11 : v[i + 1] > q ? -11 : 0 : 0)}" y="${y(q) + (baja ? 21 : -11)}" text-anchor="middle"${pas < 34 ? ' style="font-size:11.5px"' : ''}>${n(q, pas < 34 ? 1 : 2)}</text>`; const e = nombreTramo(P.p, i); if (pas > 52 || !(i % Math.ceil(52 / pas))) s += `<text class="e" x="${x(i)}" y="${H - 8}" text-anchor="middle">${pas > 74 || PRUEBAS[P.p].v ? e : 'a ' + e.split('–')[1]}</text>`; });
  g.innerHTML = `<svg role="img" aria-label="${GV[id][1]}"><text class="e" x="0" y="12">${GV[id][1]}</text>${s}</svg>`; }
const mide = new ResizeObserver(L => L.forEach(e => GV[e.target.id] && graf(e.target.id))); mide.observe($('graf')); mide.observe($('grafP'));
$('tramos').onchange = e => { const i = +e.target.dataset.i, t = leeT(e.target.value), ac = AC(), X = [0, ...puntos(P.p), PRUEBAS[P.p].D]; if (!t || (X[i + 1] - X[i]) / t > 12.6 || (X[i + 1] - X[i]) / t < 1.5) return pintaRitmo(); const d = t - (ac[i] - (i ? ac[i - 1] : 0)); if (Math.abs(d) < .0051) return; cambia({ ac: ac.map((q, j) => j >= i ? q + d : q) }); };
$('cuadra').onclick = () => { const a = AC(), T = a[a.length - 1]; cambia({ ac: a.map(q => q / T * P.marca) }); }; $('auto').onclick = () => cambia(P.pat ? { pt: null, ...(PRUEBAS[P.p].v ? { pasos: null } : {}) } : {}, 1);

const punto = c => `<i class="punto" style="background:${c}"></i>`, corredor = r => r.yo ? 'Tú' : esc(r.n || 'Calle ' + r.c);
function pintaRivales() {
  const N = nivel(), Q = PRUEBAS[P.p], o8 = P.p === '800 m';
  chips('cRiv', NIVELES.map(([k, t]) => [k, k === 'no' && o8 && P.est === 'liebre' ? 'Solo la liebre' : t]), N, k => cambia(k === 'no' ? { rivales: false } : { rivales: true, nivel: k, rl: k === 'mios' && !P.rl ? propuesta(N, P.calle, C.T) : P.rl }));
  $('notaRiv').textContent = N === 'no' ? '' : 'Cada rival corre su propia carrera, con su marca y su estrategia.' + (N === 'mios' ? ' Pon las de quienes corren contigo. Se guardan solo en este aparato.' : '') + (hayVaiven(P.p) ? ` En el 400 en pista cubierta cambian de ritmo sin plan, y cada salida es distinta. La calle ${R[0]?.c} es la más imprevisible${N === 'mios' ? '' : ': tampoco se sabe qué marca hará'}. Tú mantienes tu ritmo.` : '') + (!o8 ? '' : P.est === 'grupo' ? ' Hasta el 600 vais en grupo. Después, cada cual hace su final.' : P.est === 'liebre' ? ' Van detrás de la liebre hasta que se aparta, y la liebre ocupa una calle.' : ' Quien es de tu nivel te sigue y, si puede, te pasa al final.');
  $('rivales').innerHTML = N !== 'mios' ? '' : P.rl.map((r, i) => !calles(P.p).includes(r.c) || r.c === miCalle() ? '' : `<div class="riv${r.si ? '' : ' no'}"><label class="ca"><input type="checkbox" data-i="${i}" data-c="si" aria-label="Corre alguien por la calle ${r.c}"${r.si ? ' checked' : ''}>${punto(colorRival(r.c, G.eq))}Calle ${r.c}</label><input data-i="${i}" data-c="n" value="${esc(r.n)}" maxlength="24" placeholder="Nombre" aria-label="Nombre, calle ${r.c}" autocomplete="off"><input data-i="${i}" data-c="m" value="${fT(r.m)}" aria-label="Marca, calle ${r.c}" autocomplete="off"><select data-i="${i}" data-c="e" aria-label="Estrategia, calle ${r.c}">${ESTR.map(([k, t]) => `<option value="${k}"${k === r.e ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`).join('') + '<p id="malaRiv" class="aviso" hidden></p>';
  $('opPaso').hidden = !R.length; if (!R.length) return; const X = [...puntos(P.p), Q.D];
  chips('cAzar', [[0, 'La preparo yo'], [1, 'Sorpresa']], P.azar ? 1 : 0, k => cambia({ azar: +k })); $('opMeta').hidden = !P.azar; chips('cMeta', [[0, 'El previsto'], [1, 'También sorpresa']], P.metaAzar ? 1 : 0, k => cambia({ metaAzar: +k })); $('opLleg').hidden = !!(P.azar && P.metaAzar); $('puestos').hidden = !!P.azar; const ps = puestos(C.ac, R), donde = i => i === X.length - 1 ? 'Meta' : Q.v ? 'Valla ' + (i + 1) : X[i] + ' m', no = P.azar || !P.pu ? [] : ps.map((q, i) => P.pu[i] && Math.min(P.pu[i], R.length + 1) !== q.pu ? i : -1).filter(i => i >= 0);
  $('notaPu').textContent = P.azar ? 'Cada vez que das la salida, los demás hacen otra carrera: te adelantan, se te ponen delante o se quedan. Tú mantienes tu ritmo. No sabes qué va a pasar, y al terminar ves en qué puesto ibas en cada paso.' + (!P.metaAzar ? '' : N === 'mios' ? ' Tampoco sabes cómo vas a quedar: las marcas que has puesto pueden cambiar algo.' : ' Tampoco sabes cómo vas a quedar.') : 'Cambia el puesto en el paso que quieras. Tu ritmo no cambia: son los demás quienes se adelantan o se quedan.' + (N === 'mios' ? ' El de la meta sale de las marcas que has puesto.' : '');
  $('malPu').hidden = !no.length; $('malPu').textContent = no.length ? `No da tiempo a tanto cambio: ${no.map(i => `en ${i === X.length - 1 ? 'meta' : Q.v ? 'la valla ' + (i + 1) : 'el ' + X[i]} vas ${ord(ps[i].pu)}, no ${ord(Math.min(P.pu[i], R.length + 1))}`).join('; ')}. Repártelo en más pasos.` : ''; $('autoPu').hidden = !!P.azar || !(P.pu && P.pu.some(Boolean));
  $('puestos').innerHTML = ps.map((q, i) => `<div><span>${donde(i)}</span>${N === 'mios' && i === X.length - 1 ? `<b>${ord(q.pu)}</b>` : `<select data-i="${i}" aria-label="Puesto, ${donde(i)}">${Array.from({ length: R.length + 1 }, (_, k) => `<option value="${k + 1}"${k + 1 === q.pu ? ' selected' : ''}>${ord(k + 1)}</option>`).join('')}</select>`}<small>${Math.abs(q.dif) < .005 ? 'a la par' : q.dif > 0 ? 'a ' + n(q.dif, 2) + ' s' : n(-q.dif, 2) + ' s delante'}</small></div>`).join('');
  $('llegada').innerHTML = filas();
}
const filas = () => llegada(C, R, miCalle()).map((r, i) => `<li${r.yo ? ' class="yo"' : ''}><b>${i + 1}</b><span>${punto(r.yo ? EQUIPOS[G.eq].cam : colorRival(r.c, G.eq))}${corredor(r)}</span><span>${fT(r.T)}</span></li>`).join('');
$('puestos').onchange = e => { const i = +e.target.dataset.i, pu = Array.from({ length: C.ac.length }, (_, j) => P.pu?.[j] || null); pu[i] = +e.target.value; cambia({ pu }); $('puestos').querySelector(`[data-i="${i}"]`)?.focus({ preventScroll: true }); };
$('autoPu').onclick = () => cambia({ pu: null });
$('rivales').onchange = e => { const { i, c } = e.target.dataset, rl = P.rl.map(r => ({ ...r })), r = rl[+i]; if (!r) return; let v = e.target.value.trim();
  if (c === 'si') v = e.target.checked ? 1 : 0; if (c === 'm') { v = leeT(v); const o = PRUEBAS[P.p].obj[P.sx]; if (!(v > o * .8 && v < o * 2)) { e.target.value = fT(r.m); $('malaRiv').hidden = false; $('malaRiv').textContent = `No parece una marca de ${P.p}. Escríbela como ${fT(o)}.`; return; } }
  r[c] = v; cambia({ rl }); };

const fP = q => { q = Math.round(q * 100) / 100; return n(q, q % 1 ? (q * 10 % 1 ? 2 : 1) : 0); };
function pintaPasos() {
  const X = [0, ...puntos(P.p), PRUEBAS[P.p].D];
  const v = PRUEBAS[P.p].v, a = PA(), opPie = `<label class="pie">Primer apoyo desde ${PRUEBAS[P.p].tacos ? 'los tacos' : 'la salida'}<select id="pie"><option value="D"${P.pie === 'D' ? ' selected' : ''}>Pie derecho</option><option value="I"${P.pie === 'I' ? ' selected' : ''}>Pie izquierdo</option></select></label>`;
  $('autoP').hidden = !(P.pasos || P.pt); const F = frecuencias(P.p, a, AC()); graf('grafP', F, 'Frecuencia: pasos por segundo en cada tramo');
  $('pasos').innerHTML = (v ? a.map((q, i) => `<label>${i ? 'V' + i + '–V' + (i + 1) : 'A la V1'}<input id="pa${i}" data-i="${i}" inputmode="numeric" value="${q}" autocomplete="off"></label>`).join('') : `<label class="pie">Pasos en toda la carrera<input id="pa0" data-i="0" inputmode="decimal" value="${fP(suma(a))}" autocomplete="off"></label>` + a.map((q, i) => `<label>${nombreTramo(P.p, i)} m<input id="pt${i}" data-t="${i}" inputmode="decimal" value="${fP(q)}" autocomplete="off"><small>${n((X[i + 1] - X[i]) / q, 2)} m por paso</small></label>`).join('')) + opPie;
  if (v) { const L = C.vallas.map(q => q.ataca), izq = L.filter(q => q === 'I').length; $('notaPasos').textContent = `Con estos pasos atacas con la izquierda ${izq === 10 ? 'todas las vallas' : izq ? 'las vallas ' + L.map((q, i) => q === 'I' ? i + 1 : 0).filter(Boolean).join(', ') : 'ninguna valla'}${izq && izq < 10 ? ', y el resto con la derecha' : izq ? '' : ': todas con la derecha'}.${P.pasos ? '' : ' El ritmo de pasos es una propuesta por tu marca: pon el tuyo.'}`; }
  else { const D = PRUEBAS[P.p].D, t = suma(a), mx = F.indexOf(Math.max(...F)), u = F[F.length - 1]; $('notaPasos').textContent = `${n(D / t, 2)} m por paso y ${n(t / C.T, 2)} pasos por segundo de media. La frecuencia más alta, ${n(F[mx], 2)}, en ${nombreTramo(P.p, mx)} m${mx < F.length - 1 ? `; en el último tramo baja un ${n((1 - u / F[mx]) * 100, 1)} %` : ''}. Son los apoyos que oyes.${P.pt ? '' : ' El reparto es una propuesta: pon los tuyos si los has contado.'}`; }
}
$('pasos').onchange = e => { if (e.target.id === 'pie') return cambia({ pie: e.target.value }); const x = +e.target.value.replace(',', '.'), v = PRUEBAS[P.p].v, i = +e.target.dataset.i, a = PA(); if (e.target.dataset.t != null) { const j = +e.target.dataset.t, f = x / a[j]; if (!(f > .6 && f < 1.6)) return pintaPasos(); if (Math.abs(x - a[j]) < .0051) return; const b = [...a]; b[j] = x; return cambia({ pt: b }); } if (v) { const [lo, hi] = i ? (P.p === '400 m vallas' ? [11, 22] : [3, 5]) : (P.p === '400 m vallas' ? [18, 28] : [6, 10]); if (!Number.isInteger(x) || x < lo || x > hi) return pintaPasos(); const b = [...a]; b[i] = x; cambia({ pasos: b }); } else { const q = PRUEBAS[P.p].pasos[P.sx]; if (!(x > q * .7 && x < q * 1.45)) return pintaPasos(); const t = suma(a); if (Math.abs(x - t) < .0051) return; cambia({ pasos: x, pt: P.pt && P.pt.map(y => y / t * x) }); } };
$('autoP').onclick = () => cambia({ pasos: null, pt: null });

// ---------- el patrón de una carrera medida ----------
let traidas = null;
function pintaPatron() { const L = traidas; $('patron').innerHTML = (P.pat ? `<p><b>Sigues el patrón de ${esc(P.pat)}.</b> Si cambias la marca, el patrón se estira a la nueva. «Volver al automático», en Tu ritmo, lo quita.</p>` : '') + (!L ? '' : typeof L === 'string' ? `<p class="aviso">${esc(L)}</p>` : `<label>Quién<select id="quien">${L.map((r, i) => `<option value="${i}">${esc(r.nom)} · ${esc(r.p)} · ${fT(r.T)}${r.compe ? ' · ' + esc(r.compe) : ''}</option>`).join('')}</select></label><p id="patQ" class="nota"></p><div class="fila"><button class="lleno" id="patSu"></button><button class="sec" id="patMi"></button></div>`);
  if (L && typeof L !== 'string') { $('quien').onchange = quien; quien(); } }
const deQuien = () => { const r = traidas[+$('quien').value], sx = r.sx || P.sx, m = r.p === P.p && sx === P.sx ? P.marca : (memoria[r.p + sx] || {}).marca; return { r, sx, m }; };
function quien() { const { r, m } = deQuien(), N = PRUEBAS[r.p].v ? 10 : r.P.length, da = m && Math.abs(m - r.T) > .005; $('patQ').textContent = `Trae ${r.t.filter(Boolean).length} tiempos` + (r.conPasos === N ? ' y los pasos de todos los tramos.' : r.conPasos ? `, pero faltan pasos en ${N - r.conPasos} tramos: lo que falte se completa con la propuesta.` : '. Sin pasos: se quedan los que tienes.') + (r.t.every(Boolean) ? '' : ' Lo que no está medido se completa con el reparto medio.'); $('patSu').textContent = `Tal como fue, en ${fT(r.T)}`; $('patMi').hidden = !da; $('patMi').textContent = da ? `El mismo patrón, en ${fT(m)}` : ''; $('patSu').onclick = () => sigue(r.T); $('patMi').onclick = () => sigue(m); }
function sigue(marca) { const { r, sx } = deQuien(), q = patron(r, sx, marca), pat = r.nom + (r.compe ? ', ' + r.compe : ''), cambiaP = r.p !== P.p || sx !== P.sx; if (cambiaP) P = memoria[r.p + sx] || de0(r.p, sx); sedePara(); traidas = null; const v = PRUEBAS[r.p].v; if (v && q.pasos) { const [a, b, c, d] = r.p === '400 m vallas' ? [18, 28, 11, 22] : [6, 10, 3, 5]; if (!q.pasos.every((x, i) => i ? x >= c && x <= d : x >= a && x <= b)) q.pasos = null; }
  cambia({ marca, ac: q.ac, pat, ...(q.pasos ? (v ? { pasos: q.pasos } : { pt: q.pasos, pasos: null }) : {}) }); if (cambiaP) cargaVideos(); }
$('fPat').onchange = async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; let L = null; try { L = leeCarreras(await f.text()); } catch {} traidas = L === null ? 'Ese archivo no es de Análisis de Carreras y Técnica.' : L.length ? L : 'En ese archivo no hay carreras de estas pruebas con tiempos medidos.'; pintaPatron(); };


const PALABRAS = ['Empuja', 'Suelta', 'Ritmo', 'Frecuencia', 'Brazos', 'Cadera alta'];
function pintaClaves() { $('claves').innerHTML = P.claves.map(([m, t], i) => `<div class="clave"><input id="km${i}" data-i="${i}" data-c="0" inputmode="numeric" value="${m}" aria-label="Metro"><input id="kt${i}" data-i="${i}" data-c="1" value="${esc(t)}" maxlength="28" aria-label="Palabra"><button type="button" class="sec mic${t && S.hayGrabacion(Voz.llave(t)) ? ' con' : ''}" data-g="${i}" aria-label="${t && S.hayGrabacion(Voz.llave(t)) ? 'Tu voz: escuchar o cambiar' : 'Grabar'} ${esc(t)}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><button type="button" class="sec" data-q="${i}" aria-label="Quitar ${esc(t)}">×</button></div>`).join(''); const ya = new Set(P.claves.map(c => Voz.llave(c[1]))); chips('masClave', [...PALABRAS.filter(t => !ya.has(Voz.llave(t))).map(t => [t, t]), ['', 'Otra']], null, k => { const u = P.claves.length ? P.claves[P.claves.length - 1][0] : 0, m = Math.min(D() - 1, u + 20); P.claves.push([m, k]); guardaPlan(); pintaClaves(); $((k ? 'km' : 'kt') + (P.claves.length - 1)).focus(); }); }
$('claves').onchange = e => { const i = +e.target.dataset.i, c = +e.target.dataset.c; if (c) P.claves[i][1] = e.target.value.trim(); else { const m = parseInt(e.target.value); if (m >= 0 && m < PRUEBAS[P.p].D) P.claves[i][0] = m; P.claves.sort((a, b) => a[0] - b[0]); } guardaPlan(); pintaClaves(); };
const guardada = f => bien => { f(); if (!bien) $('resumen').textContent = 'La grabación no cabe en la memoria de este navegador: sirve hasta que cierres la app.'; };
function graba(k, t, x, max, f) { S.despierta(); Voz.abre(k, t, x, max, guardada(f)); if (S.hayGrabacion(k)) S.suena(k); }
$('claves').onclick = e => { const g = e.target.closest('[data-g]'); if (g) { const t = P.claves[+g.dataset.g][1]; if (!t) return $('kt' + g.dataset.g).focus(); return graba(Voz.llave(t), `Graba «${t}»`, 'Dilo como te lo dirías corriendo. Vale para todas las carreras en las que uses esta palabra.', 4, pintaClaves); } const q = e.target.dataset.q; if (q != null) { P.claves.splice(+q, 1); guardaPlan(); pintaClaves(); } };
function pintaResp() { $('resp').innerHTML = Voz.RESP.map(([k, t], i) => { const h = S.hayGrabacion(k); return `<div class="it"><span><b>${t}</b><br><span class="nota">${h ? 'Con tu respiración' : 'Sonido de la app'}</span></span><button class="sec" data-r="${i}">${h ? 'Cambiar' : 'Grabar'}</button>${h ? `<button class="sec" data-b="${i}">Quitar</button>` : '<span></span>'}</div>`; }).join(''); }
$('resp').onclick = async e => { const { r, b } = e.target.dataset; if (r != null) { const [k, t, x, m] = Voz.RESP[+r]; graba(k, 'Tu respiración: ' + t.toLowerCase(), x, m, pintaResp); } if (b != null) { await Voz.borra(Voz.RESP[+b][0]); S.calla(); pintaResp(); } };

// ---------- quién corre ----------
const FIGS = [['dibujo', 'Dibujo'], ['real', 'Realista']], DES = [['fPelo', 'pelo'], ['fCara', 'cara'], ['fNariz', 'nariz'], ['fBarba', 'barba'], ['fExtra', 'extra']], MUE = [['fPiel', 'piel', 'nPiel'], ['fColor', 'color', 'nColor'], ['fOjos', 'ojos', 'nOjos']];
// el retrato está muy abajo: al abrir se espera a que se vaya a ver
let reVisto = false; const retrata = () => requestAnimationFrame(() => sim?.retrato($('retrato'), deCerca)), veRetrato = () => { if (!reVisto) { reVisto = true; retrata(); } };
new IntersectionObserver((L, o) => { if (L.some(e => e.isIntersecting)) { o.disconnect(); veRetrato(); } }, { rootMargin: '500px' }).observe($('retrato')); $('quien').addEventListener('click', () => { reVisto = true; }, true);
function pintaQuien() {
  const Y = figura(FG()), op = (L, v) => L.map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join(''), E = Object.entries(EQUIPOS).map(([k, e]) => [k, e.n, e.liso]), dib = G.fig !== 'real';
  chips('cFig', FIGS, G.fig, k => { G.fig = k; guardaG(); if (sim) sim.fig = k; monta(); pintaQuien(); }); chips('cVista', [[0, 'Cuerpo entero'], [1, 'Cara']], deCerca ? 1 : 0, k => { deCerca = !!+k; pintaQuien(); });
  $('fEq').innerHTML = `<optgroup label="Selecciones">${op(E.filter(e => !e[2]), G.eq)}</optgroup><optgroup label="De un color">${op(E.filter(e => e[2]), G.eq)}</optgroup>`; for (const [id, k] of DES) $(id).innerHTML = op(Object.entries(RASGOS[k]), Y[k]);
  for (const [id, k, no] of MUE) { $(id).innerHTML = Object.entries(RASGOS[k]).map(([v, [t, c]]) => `<button type="button" data-k="${v}" style="background:${c}" aria-label="${t}" aria-pressed="${v === Y[k]}"></button>`).join(''); $(no).textContent = RASGOS[k][Y[k]][0]; }
  $('soloDib').hidden = !dib; $('notaReal').hidden = dib; $('lBarba').hidden = P.sx === 'M'; $('lRopa').hidden = dib || P.sx !== 'M'; $('fRopa').innerHTML = op(Object.entries(ROPA), G.ropa || 'malla'); if (reVisto) retrata();
}
function ponRasgo(k, v) { G['fg' + P.sx] = { ...FG(), [k]: v }; if (['ojos', 'cara', 'nariz', 'barba'].includes(k)) deCerca = true; guardaG(); monta(); pintaQuien(); }
for (const [id, k] of DES) $(id).onchange = e => ponRasgo(k, e.target.value);
for (const [id, k] of MUE) $(id).onclick = e => { const v = e.target.dataset.k; if (v) { ponRasgo(k, v); $(id).querySelector(`[data-k=${v}]`)?.focus({ preventScroll: true }); } };
$('fRopa').onchange = e => { G.ropa = e.target.value; deCerca = false; guardaG(); monta(); pintaQuien(); };
$('fEq').onchange = e => { G.eq = e.target.value; guardaG(); monta(); pintaQuien(); pintaRivales(); };
$('azar').onclick = () => { const f = Object.fromEntries(Object.entries(RASGOS).map(([k, L]) => { const c = Object.keys(L); return [k, c[Math.floor(Math.random() * c.length)]]; })); G['fg' + P.sx] = { ...f, cuerpo: P.sx === 'M' ? 'm' : 'h', barba: P.sx === 'M' ? 'no' : f.barba }; guardaG(); monta(); pintaQuien(); };

function pintaGustos() {
  chips('cMudo', [[0, 'Con sonido'], [1, 'Silencio total']], G.mudo ? 1 : 0, k => { G.mudo = +k; guardaG(); pintaGustos(); });
  chips('cFondo', [['viento', 'Viento'], ['publico', 'Público'], ['todo', 'Viento y público'], ['nada', 'Nada']], G.fondo, k => { G.fondo = k; guardaG(); pintaGustos(); });
  $('opSon').hidden = !!G.mudo; $('notaSon').textContent = G.mudo ? 'No suena nada: ni la salida, ni los pasos, ni la voz. La salida se ve en pantalla. Con los ojos cerrados no sabrás cuándo sales: para eso, pon el sonido.' : '';
  $('mudo').setAttribute('aria-pressed', !!G.mudo); $('mudo').setAttribute('aria-label', G.mudo ? 'Poner el sonido' : 'Quitar el sonido'); $('mudo').innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${G.mudo ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>'}</svg>`;
  const casillas = L => L.map(([k, t]) => `<label><input type="checkbox" id="g-${k}" data-k="${k}"${G[k] ? ' checked' : ''}>${t}</label>`).join('');
  $('inter').innerHTML = casillas([['sPasos', 'Los pasos'], ['sAire', 'La respiración'], ['sVoz', 'La voz de las palabras clave'], ['sMega', 'La megafonía y la campana (con público)']]); $('interP').innerHTML = casillas([['numeros', 'Ver los metros, el puesto y los parciales'], ['sPublico', 'Ver público en la grada'], ['sGente', 'Ver jueces, cestas y calentamiento'], ['quieta', 'Cámara tranquila en «Por mis ojos»: sin bote ni balanceo']]);
  chips('cCal', CALIDADES, G.cal, k => { G.cal = k; guardaG(); if (sim) sim.ponCalidad(k); pintaGustos(); }); $('notaCal').textContent = { auto: `Ahora, ${cual('auto')}: en móviles empieza en ligera y en ordenadores en alta.`, ligera: 'La más suave para el móvil y la que menos batería gasta.', alta: 'Luz más real, relieve en la pista y sombras finas. Para ordenadores y móviles potentes.', maxima: 'Añade el paso por la lente: los bordes se mueven con la velocidad. Necesita una buena tarjeta gráfica. Con las gafas se ve como la alta.' }[G.cal];
  document.body.classList.toggle('limpia', !G.numeros); S.cfgSonido({ mudo: G.mudo, fondo: G.fondo, pasos: G.sPasos, voz: G.sVoz, aire: G.sAire, mega: G.sMega }); if (sim) { sim.tranquila = !!G.quieta; sim.verGente = !!G.sGente; } if (sim) sim.lib.publico.visible = !!G.sPublico;
}
$('mudo').onclick = () => { G.mudo = G.mudo ? 0 : 1; guardaG(); pintaGustos(); toca(); };
$('inter').onchange = $('interP').onchange = e => { G[e.target.dataset.k] = e.target.checked ? 1 : 0; guardaG(); pintaGustos(); };

// ---------- vídeos ----------
async function cargaVideos() { const p = P.p; await Promise.all([V.ojos.carga(p), V.fuera.carga(p)]); if (p === P.p) pintaVideos(); }
const D = () => PRUEBAS[P.p].D, bien = v => v.listo(D());
function pintaVideos() { $('videos').innerHTML = [['ojos', 'Por mis ojos'], ['fuera', 'Desde fuera']].map(([k, t]) => { const v = V[k]; return `<div class="vid"><h3>${t} · ${P.p}</h3><p>${!v.hay ? 'Ahora se ve el dibujo en 3D.' : bien(v) ? 'Con tu vídeo: ' + esc(v.nombre) : 'Vídeo puesto. Falta marcar la salida y la meta.'}</p><div class="fila"><label class="lleno">${v.hay ? 'Cambiar vídeo' : 'Poner un vídeo'}<input type="file" id="f-${k}" data-f="${k}" accept="video/*"></label>${v.hay ? `<button class="sec" data-m="${k}">Marcas</button><button class="sec" data-q="${k}">Quitar</button>` : ''}</div></div>`; }).join(''); }
$('videos').onchange = async e => { const k = e.target.dataset.f, f = e.target.files?.[0]; if (!k || !f) return; const v = V[k]; v.pon({ b: f, M: {}, nombre: f.name }); pintaVideos(); marca(v); };
$('videos').onclick = async e => { const { m, q } = e.target.dataset; if (m) marca(V[m]); if (q) { await V[q].borra(); pintaVideos(); } };
let mk = null;
function marca(v) { const d = D(); mk = { v, M: { ...v.M }, vuelta: v.vuelta }; $('mT').textContent = 'Marca los pasos del vídeo'; const e = $('mV'); e.src = v.url; e.playbackRate = 1; e.onloadedmetadata = () => { $('mR').max = e.duration || 0; }; e.onerror = () => { $('mE').textContent = 'Este navegador no puede abrir el vídeo. Prueba con uno en MP4 (H.264).'; }; e.ontimeupdate = e.onseeked = () => { $('mR').value = e.currentTime; $('mS').textContent = n(e.currentTime, 2) + ' s'; }; $('mE').textContent = ''; pintaMarcas(d); $('marcador').showModal(); }
function pintaMarcas(d) { const fin = mk.vuelta ? 400 : d, L = [0, ...(PRUEBAS[P.p].v ? puntos(P.p) : d === 100 ? [50] : d === 200 ? [100] : [100, 200, 300, 400, 500, 600, 700]).filter(x => x < fin), fin];
  $('mP').innerHTML = (d === 800 ? `<label style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" id="mVu" style="width:22px;height:22px"${mk.vuelta ? ' checked' : ''}>El vídeo es de una sola vuelta: repetirla</label>` : '') + L.map((x, i) => `<div class="mp"><span>${x === 0 ? 'Salida' : x === fin ? (mk.vuelta ? 'Final de la vuelta' : 'Meta') : PRUEBAS[P.p].v ? 'Valla ' + i + ' (' + n(x, x % 1 ? 2 : 0) + ' m)' : x + ' m'}${x && x !== fin ? ', opcional' : ''}</span><b>${mk.M[x] != null ? n(mk.M[x], 2) + ' s' : '—'}</b><button class="sec" data-x="${x}">Marcar aquí</button></div>`).join(''); mk.L = L; }
$('mR').oninput = e => { $('mV').pause(); $('mV').currentTime = +e.target.value; };
$('marcador').onclick = e => { const { s, x } = e.target.dataset, v = $('mV'); if (s) { v.pause(); v.currentTime = Math.max(0, v.currentTime + +s); } if (x != null) { mk.M[x] = Math.round(v.currentTime * 1000) / 1000; $('mE').textContent = ''; pintaMarcas(D()); } if (e.target.id === 'mVu') { mk.vuelta = e.target.checked; pintaMarcas(D()); } };
const cierraM = () => { $('mV').pause(); $('mV').onerror = null; $('mV').removeAttribute('src'); $('marcador').close(); pintaVideos(); };
$('mNo').onclick = cierraM; $('mOk').onclick = async () => { const M = {}; mk.L.forEach(x => { if (mk.M[x] != null) M[x] = mk.M[x]; }); const q = mk.L.filter(x => M[x] != null), fin = mk.L[mk.L.length - 1]; if (M[0] == null || M[fin] == null) return $('mE').textContent = 'Marca al menos el principio y el final.'; if (!q.every((x, i) => !i || M[x] > M[q[i - 1]])) return $('mE').textContent = 'Alguna marca va antes que la anterior. Revísalas.'; const v = mk.v; v.M = M; v.vuelta = mk.vuelta; try { await v.guarda(); cierraM(); } catch { cierraM(); $('videos').insertAdjacentHTML('beforeend', '<p class="aviso">El vídeo no cabe en la memoria de este navegador. Sirve ahora, pero al volver a abrir la app habrá que ponerlo otra vez.</p>'); } };
$('marcador').oncancel = e => { e.preventDefault(); cierraM(); };

// ---------- la carrera ----------
const X = { modo: 'muestra', t: 0, vel: 1, pausa: false }; let ant = 0, visible = true, candado = null, ido = 0;
const quieta = matchMedia('(prefers-reduced-motion:reduce)').matches; new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe($('escena'));
const pintaVistas = () => { chips('vistas', [['ojos', 'Por mis ojos'], ['fuera', 'Desde fuera'], ['dos', 'Las dos']], G.vista, k => { G.vista = k; guardaG(); pintaVistas(); }); $('camara').textContent = CAMARAS.find(c => c[0] === G.cam)[1]; $('camara').hidden = G.vista === 'ojos'; };
$('camara').onclick = () => { const i = CAMARAS.findIndex(c => c[0] === G.cam); G.cam = CAMARAS[(i + 1) % 4][0]; if (sim) sim.cam = G.cam; guardaG(); pintaVistas(); };
const VEL = [[1, 'Tiempo real'], [.5, 'A la mitad'], [.25, 'Muy lento']]; $('lenta').onclick = () => { const i = VEL.findIndex(v => v[0] === X.vel); X.vel = VEL[(i + 1) % 3][0]; V.ojos.vel = V.fuera.vel = X.vel; $('lenta').textContent = VEL[(i + 1) % 3][1]; };
$('pausa').onclick = () => { X.pausa = !X.pausa; $('pausa').textContent = X.pausa ? 'Seguir' : 'Pausa'; if (X.pausa) S.calla(); };
let relojes = []; const luego = (f, ms) => relojes.push(setTimeout(f, ms));
async function sal(ciego) {
  relojes.forEach(clearTimeout); relojes = []; sorteo = ritmos = null; monta(); if (hayVaiven(P.p) && R.length) { ritmos = sorteaRitmos(R.length, C.ac.length); if (!P.azar) monta(); } if (P.azar && R.length) { sorteo = sortea(puestos(C.ac, R).map(q => q.pu), R.length, !!P.metaAzar); monta(); } S.despierta(); Object.assign(X, { sal: null, modo: 'orden', t: -1, orden: null, ciego, pausa: false, ap: 0, kl: 0, pa: 0, fin: false }); if (ciego) X.vel = 1; V.ojos.vel = V.fuera.vel = X.vel; $('lenta').textContent = VEL.find(v => v[0] === X.vel)[1]; $('pausa').textContent = 'Pausa';
  document.body.classList.add('corre'); $('fin').hidden = true; $('negro').hidden = !ciego; $('mandos').hidden = $('mudo').hidden = ciego; $('parcial').textContent = ''; $('palabra').classList.remove('on'); $('crono').textContent = '0,0'; $('metros').textContent = ''; $('hud').hidden = ciego; toca(); try { candado = await navigator.wakeLock?.request('screen'); } catch {}
  if (X.modo !== 'orden') return; const tacos = PRUEBAS[P.p].tacos, todo = G.sal === 'todo', ah = performance.now(), dice = t => { $('orden').textContent = t; S.di(t, 1, Voz.llave(t)); luego(() => { if ($('orden').textContent === t) $('orden').textContent = ''; }, 2600); };
  // instantes: «A sus puestos», «Listos» y disparo. Con los ojos cerrados se deja algo más para cerrarlos
  const pu = ciego ? 4 : 2.5, seg = todo ? saca(tacos ? TP : TP8, G.tP) : 0, li = todo ? (tacos ? pu + seg : null) : 0, ya = todo ? (tacos ? li + saca(TL, G.tL) : pu + seg) : (ciego ? 4 : 2) + saca(TL, G.tL); X.sal = { ah, pu: todo ? pu : null, seg, li, ya, tacos };
  if (todo) { luego(() => S.megafonia('silencio'), 200); luego(() => dice('A sus puestos'), pu * 1000); if (tacos) luego(() => dice('Listos'), li * 1000); const r0 = pu + 1.4, r1 = (tacos ? li : ya) - .4; luego(() => S.respiraAntes(r1 - r0), r0 * 1000); luego(() => S.quitaAire(.4), r1 * 1000); }
  luego(() => { $('orden').textContent = G.mudo ? '¡Ya!' : ''; if (G.mudo) luego(() => { $('orden').textContent = ''; }, 800); S.quitaAire(.05); S.disparo(); X.modo = 'corre'; X.t = 0; X.t0 = performance.now(); }, ya * 1000);
}
// cómo está la salida ahora mismo, para el dibujo y para el público, que se calla
function orden() { const o = X.sal; if (!o) return { li: 9, ini: true }; const s = (performance.now() - o.ah) / 1000; S.ambiente(0, o.li != null && s >= o.li ? .03 : o.pu != null && s > o.pu ? .14 : .4, publicoEn()); return { s: s - (o.pu ?? 0), seg: o.seg || 9, li: o.pu == null ? 9 : o.li != null && s >= o.li ? s - o.li : null, ini: s < .15 }; }
function deja() { relojes.forEach(clearTimeout); relojes = []; X.modo = 'muestra'; X.t = 0; S.calla(); $('orden').textContent = ''; $('fin').hidden = true; $('negro').hidden = true; $('palabra').classList.remove('on'); document.body.classList.remove('corre'); try { candado?.release(); } catch {} candado = null; for (const k of ['ojos', 'fuera']) V[k].el.pause(); }
$('salida').onclick = () => sal(false); $('cerrados').onclick = () => sal(true); $('cierra').onclick = e => { e.stopPropagation(); deja(); };
const toca = () => { ido = performance.now() + 3200; $('mandos').classList.remove('ido'); };
// arrastrar para mirar alrededor; con los ojos cerrados, tocar es llegar a meta
let dedo = null; $('escena').addEventListener('pointerdown', e => { if (!document.body.classList.contains('corre') || e.target.closest('button,#fin')) return toca(); if (X.ciego && X.modo === 'corre') return meta((performance.now() - X.t0) / 1000); toca(); dedo = [e.clientX, e.clientY]; });
addEventListener('pointermove', e => { if (!dedo || !sim) return; sim.mira[0] = Math.max(-2.4, Math.min(2.4, sim.mira[0] + (e.clientX - dedo[0]) * .005)); sim.mira[1] = Math.max(-.7, Math.min(.7, sim.mira[1] + (e.clientY - dedo[1]) * .004)); dedo = [e.clientX, e.clientY]; }); for (const q of ['pointerup', 'pointercancel']) addEventListener(q, () => dedo = null);
addEventListener('keydown', e => { if (!document.body.classList.contains('corre') || $('marcador').open) return; if (e.key === 'Escape') deja(); else if (e.key === ' ') { e.preventDefault(); if (X.ciego) { if (X.modo === 'corre') meta((performance.now() - X.t0) / 1000); } else $('pausa').click(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && X.modo === 'corre' && !sim?.xr) { if (X.ciego) deja(); else if (!X.pausa) $('pausa').click(); } });
function meta(t) { X.modo = 'fin'; S.calla(); const I = lee('intentos', []), d = t - C.T; I.unshift({ f: Date.now(), p: P.p, m: C.T, t, ...(Grupo.dentro ? { r: 1 } : {}) }); pon('intentos', I.slice(0, 60)); pintaIntentos(); const pc = Math.abs(d) / C.T * 100;
  acaba(`<h2>En tu cabeza has tardado</h2><div class="gr">${fT(t)}</div><p><b>${n(Math.abs(d), 2)} s ${d > 0 ? 'más' : 'menos'}</b> que tu ${fT(C.T)} (${n(pc, 1)} %).</p><p>${pc <= 2 ? 'Clavado: el ritmo que imaginas es el de tu carrera.' : d < 0 ? 'Vas más deprisa en la cabeza que en la pista. Prueba a notar cada apoyo, sobre todo en la parte final.' : 'Vas más despacio en la cabeza que en la pista. Mira antes la carrera a tiempo real y repite.'}</p><p id="finR" role="status"></p>`); aRanking(I); }
// Cuenta la media de tres intentos seguidos de la misma prueba, para que no gane un acierto de suerte
const claveG = p => 'v|' + p.replace(/^\d\d /, '0$&'); // el servidor espera tres cifras: «060 m»
function aRanking(I) { if (!Grupo.dentro) return; const L = []; for (const i of I) { if (L.length === 3 || i.p !== I[0].p || !i.r) break; L.push(i); } if (L.length < 3) { $('finR').textContent = `Para el ranking cuentan tres intentos seguidos de la misma prueba: llevas ${L.length}.`; return; } Grupo.marca(claveG(I[0].p), L.reduce((a, i) => a + Math.abs(i.t - i.m) / i.m * 100, 0) / 3, $('finR')); }
function acaba(h) { $('fin').innerHTML = h + '<div class="fila" style="margin:16px 0 0"><button class="lleno" id="otra">Otra vez</button><button class="sec" id="sale">Volver</button></div>'; $('fin').hidden = false; $('otra').onclick = () => sal(X.ciego); $('sale').onclick = deja; $('otra').focus({ preventScroll: true }); }

function sucesos(t0, t1) { if (X.ciego && Grupo.dentro) return; // con ranking, los pasos y la respiración dirían cuándo es la meta
    // lo que pasa entre dos instantes: apoyos, vallas, palabras y parciales
  const A = C.apoyos; while (X.ap < A.length && A[X.ap].t <= t1) { const a = A[X.ap++], v = C.en(a.t)[1]; if (v > .8) { S.paso(a.pie, v, 1, cansa(C, a.t)); if (a.t > 1.6) S.respiraPaso(X.ap, (a.t - (A[X.ap - 2]?.t ?? a.t - .25)) / X.vel, Math.min(1, a.t / C.T)); } }
  for (const v of C.vallas) if (v.t0 > t0 && v.t0 <= t1) S.roce();
  if (sim && !X.ciego) otros(t0, t1);
  if (!X.ciego) {   // la megafonía y la campana, que con los ojos cerrados darían pistas del tiempo
    const pasa = m => C.en(t0)[0] < m && C.en(t1)[0] >= m, Ll = Math.min(C.T, ...R.map(r => r.C.T)), M = sim?.S && sim.oye({ x: META, z: RI }); if (P.p === '800 m' && pasa(398)) { if (G.sMega && M) S.campana(M); luego(() => S.megafonia('vuelta'), 900); } if (D() >= 400 && pasa(D() - 98)) S.megafonia('recta'); if (t0 < Ll && t1 >= Ll) S.megafonia('meta');
  }
  const d = C.en(t1)[0]; if (!X.ciego) while (X.kl < P.claves.length && P.claves[X.kl][0] <= d) { const k = P.claves[X.kl++]; if (k[1]) { $('palabra').textContent = k[1]; $('palabra').classList.add('on'); if (X.vel === 1) S.di(k[1], 0, Voz.llave(k[1])); luego(() => $('palabra').textContent === k[1] && $('palabra').classList.remove('on'), 1900); } }
  while (X.pa < C.ac.length - 1 && C.ac[X.pa] <= t1) { const i = X.pa++, x = puntos(P.p)[i]; if ((P.p === '100 m' && x % 50) || (P.p === '60 m' && x !== 30)) continue; $('parcial').textContent = `${PRUEBAS[P.p].v ? 'V' + (i + 1) : x + ' m'}  ${fT(C.ac[i])}`; }
}
// los pasos de los cuatro rivales más cercanos, cada uno desde su sitio; y alguna valla que rozan
function otros(t0, t1) {
  if (sim.riv.length !== R.length || !sim.S) return; const L = sim.riv.map((r, i) => { const q = sim.oye(i); return [i, q, Math.hypot(...q)]; }).filter(q => q[2] < 16).sort((a, b) => a[2] - b[2]).slice(0, 4);
  L.forEach(([i, q], k) => { const r = sim.riv[i], a = arranca(r.c, t0, .17), b = arranca(r.c, t1, .17); for (const p of r.C.apoyos) { if (p.t > b) break; if (p.t > a && p.t < r.C.T + 1.5) S.pasoDe(k, q, r.C.en(p.t)[1]); } for (const [j, v] of r.C.vallas.entries()) if (v.t0 + .2 > a && v.t0 + .2 <= b && (r.c * 7 + j * 11 + Math.round(r.C.T * 100)) % 17 === 0) S.tocaValla(k, q); });
}
const publicoEn = () => { const p = sim?.S && sim.lib.grada; return p ? sim.oye({ x: p[0], z: p[2] }) : null; };
function cuadro(ms) {
  requestAnimationFrame(cuadro); if (!sim?.xr) imagen(ms);
}
function imagen(ms) {
  const gaf = sim?.xr, real = (ms - ant) / 1000, dt = Math.min(.1, real); if (!gaf && X.modo === 'muestra' && (!visible || dt < .03 || $('marcador').open)) return; ant = ms; let d2 = dt;
  if (X.modo === 'muestra') { if (!quieta) X.t += dt; if (X.t > C.T * .985 || X.t < 1) X.t = 4.2; if (quieta) X.t = 6; }
  else if (X.modo === 'corre' && !X.pausa) { const a = X.t; X.t = a + Math.min(1, real) * X.vel; d2 = X.t - a;   // con el reloj de verdad, aunque el móvil vaya justo
    sucesos(a, X.t); const [, v] = C.en(X.t), f = X.t / C.T; X.ciego && Grupo.dentro ? S.ambiente(5, .3) : S.ambiente(v, Math.max(.25 + .75 * f * f, .85 * Math.exp(-X.t / 1.8)), publicoEn()); $('crono').textContent = n(Math.min(X.t, C.T), X.t >= C.T ? 2 : 1); const mio = C.en(X.t)[0], pu = 1 + R.filter(r => X.t >= C.T ? r.C.T < C.T - .0049 : r.C.en(X.t)[0] > mio + .01).length; $('metros').textContent = Math.min(D(), Math.floor(mio)) + ' m' + (R.length && mio > 15 ? ' · ' + ord(pu) : '');
    if (X.t >= C.T) $('crono').textContent = fT(C.T); else if (X.t >= 60) $('crono').textContent = fT(X.t).slice(0, -1);
    if (!X.ciego && !X.fin && X.t > C.T + 3.4) { X.fin = true; S.calla(); const m = puntos(P.p), i = { '400 m': 3, '800 m': 3, '200 m': 1, '100 m': 4, '60 m': 2 }[P.p]; acaba(`<h2>Meta${R.length ? ': ' + ord(1 + llegada(C, R, miCalle()).findIndex(r => r.yo)) : ''}</h2><div class="gr">${fT(C.T)}</div>${R.length ? `<ol class="lista">${filas()}</ol>${P.azar || P.pu ? `<p>Tu puesto en cada paso: ${puestos(C.ac, R).map((q, j) => `${j === C.ac.length - 1 ? 'meta' : PRUEBAS[P.p].v ? 'V' + (j + 1) : m[j]} <b>${ord(q.pu)}</b>`).join(' · ')}</p>` : ''}` : ''}<p>${i != null ? `Paso por el ${m[i]} en ${fT(C.ac[i])} y segunda mitad en ${fT(C.T - C.ac[i])}.` : `Primera valla en ${fT(C.ac[0])} y décima en ${fT(C.ac[9])}.`}</p><p>¿Cómo lo has notado? Repítela con los ojos cerrados y mira si clavas el tiempo.</p>`); }
    if (X.ciego && X.t > C.T * 1.6 + 5) meta(X.t); }
  else if (X.pausa) d2 = 0;
  if (X.modo !== 'muestra' && ms > ido) $('mandos').classList.toggle('ido', !X.pausa && $('fin').hidden); else $('mandos').classList.remove('ido');
  if (!dedo && sim) { sim.mira[0] *= .93; sim.mira[1] *= .93; }
  if (gaf) { const q = X.modo === 'muestra'; sim.pon(q || X.modo === 'orden' ? -1 : X.t, q ? { s: 0, seg: 9, li: null } : X.modo === 'orden' ? orden() : null); sim.gafas.pinta(dt, G.xr, G.borde, letreroXR(ms)); return; }
  const w = $('escena').clientWidth, h = $('escena').clientHeight; if (!w || (X.ciego && X.modo !== 'muestra')) return;
  const vis = X.modo === 'muestra' ? 'fuera' : G.vista, ap = vis === 'dos' && w > h * 1.15, L = vis === 'dos' ? (ap ? [['ojos', 0, 0, w / 2 - 1, h], ['fuera', w / 2 + 1, 0, w / 2 - 1, h]] : [['ojos', 0, 0, w, h / 2 - 1], ['fuera', 0, h / 2 + 1, w, h / 2 - 1]]) : [[vis, 0, 0, w, h]];
  const [d, v] = C.en(Math.max(0, X.t)), Q = []; for (const k of ['ojos', 'fuera']) { const q = L.find(l => l[0] === k), z = V[k], si = X.modo !== 'muestra' && q && bien(z); if (z.el.hidden === !!si) z.el.hidden = !si; if (si) { const s = z.el.style; s.left = q[1] + 'px'; s.top = q[2] + 'px'; s.width = q[3] + 'px'; s.height = q[4] + 'px'; z.mueve(d, v, D(), X.modo === 'corre' && !X.pausa); } else { if (!z.el.paused) z.el.pause(); if (q) Q.push(q); } }
  if (sim && Q.length) { sim.cam = X.modo === 'muestra' ? 'lado' : G.cam; sim.pon(X.modo === 'orden' ? -1 : X.t, X.modo === 'orden' ? orden() : null); sim.pinta(Q, w, h, d2); }
}

function pintaIntentos() { const I = lee('intentos', []).slice(0, 8); $('intentos').innerHTML = I.length ? I.map(i => { const d = i.t - i.m; return `<div class="it"><span>${esc(i.p)}, objetivo ${fT(i.m)}<br><span class="nota">${new Date(i.f).toLocaleDateString('es', { day: 'numeric', month: 'long' })}</span></span><b>${fT(i.t)}</b><span>${d > 0 ? '+' : '−'}${n(Math.abs(d), 2)} s</span></div>`; }).join('') : '<p class="nota">Aquí saldrá cada intento, con lo que te has ido de tu marca.</p>'; }
function pintaGuardadas() { const L = lee('guardadas', []); $('guardadas').innerHTML = L.length ? L.map((q, i) => `<div class="it"><span><b>${esc(q.nom)}</b><br><span class="nota">${esc(q.P.p)}, ${fT(q.P.marca)}</span></span><button class="sec" data-a="${i}">Abrir</button><button class="sec" data-q="${i}">Borrar</button></div>`).join('') : '<p class="nota">Guarda una carrera con su marca, su estrategia y sus palabras para volver a ella.</p>'; }
$('guarda').onclick = () => { const L = lee('guardadas', []), nom = $('nombre').value.trim() || P.p + ' en ' + fT(P.marca); L.unshift({ nom, sede: G.sede, P: JSON.parse(JSON.stringify(P)) }); if (pon('guardadas', L)) $('nombre').value = ''; pintaGuardadas(); };
$('guardadas').onclick = e => { const { a, q } = e.target.dataset, L = lee('guardadas', []); if (a != null) { P = L[+a].P; sedePara(L[+a].sede); guardaPlan(); pintaTodo(); cargaVideos(); scrollTo({ top: 0, behavior: quieta ? 'auto' : 'smooth' }); } if (q != null) { L.splice(+q, 1); pon('guardadas', L); pintaGuardadas(); } };

Grupo.monta({ el: $('ranking'), app: 'v', que: 'Gana quien, con los ojos cerrados, tarda más parecido a su marca.', cuenta: 'Cuenta tu mejor media de tres intentos seguidos con los ojos cerrados, en la misma prueba. Es el tanto por ciento que te vas de tu marca, así que se puede comparar con marcas distintas. En el grupo, estos intentos van sin pasos ni respiración, porque dirían cuándo llega la meta.',
  pruebas: () => Object.keys(PRUEBAS).map(p => ({ k: claveG(p), n: p })), ahora: () => claveG(P.p), f: (k, v) => n(v, 2) + ' %' });
$('ver').textContent = VER; pintaSedes(); notaSede(); S.cfgSonido({ dentro: cubierta }); pintaGustos(); pintaTodo(); pintaVistas(); pintaIntentos(); pintaGuardadas(); pintaVideos(); pintaResp(); cargaVideos(); Voz.cargaTodas().then(() => { pintaSalida(); pintaClaves(); pintaResp(); }); requestAnimationFrame(cuadro);

// ---------- con las gafas ----------
const VXR = [['grada', 'Desde la grada'], ['ojos', 'Por mis ojos']];
function pintaXR() { chips('cXR', VXR, G.xr, k => { G.xr = k; guardaG(); pintaXR(); }); $('notaXR').textContent = G.xr === 'ojos' ? 'Vas dentro de la carrera, a la velocidad de verdad. Como tu cuerpo no se mueve, puede marear, sobre todo en la curva.' : 'Te quedas en la grada y giras la cabeza para seguir la carrera. Es la que menos marea.'; $('interX').hidden = G.xr !== 'ojos'; $('interX').innerHTML = `<label><input type="checkbox" id="g-borde"${G.borde ? ' checked' : ''}>Oscurecer los bordes al correr, para marear menos</label>`; $('g-borde').onchange = e => { G.borde = e.target.checked ? 1 : 0; guardaG(); }; }
async function miraXR() { let hay = false; try { hay = !!sim && !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr'); } catch {} $('gafas').hidden = !hay; $('hayGafas').textContent = hay ? 'Gafas encontradas. Toca «Entrar con las gafas», arriba, en la pista.' : 'Aquí no hay gafas. Abre esta misma página en el navegador de unas Meta Quest y saldrá el botón para entrar.'; }
let parc = ['', 0];
function letreroXR(ms) {   // lo que se lee dentro: renglones [texto, tamaño, color]
  const A1 = '#ffe14a', o = $('orden').textContent, p = $('palabra'), q = $('parcial').textContent; if (X.modo === 'muestra') return [[`${P.p}, ${fT(C.T)}`, 110], ['Mira hacia delante', 64], ['y aprieta el gatillo para salir', 64, A1]];
  if (!$('fin').hidden) return [[$('fin').querySelector('h2')?.textContent || 'Meta', 90], [$('fin').querySelector('.gr')?.textContent || '', 170, A1], ['Gatillo: otra vez', 54]]; if (o) return [[o, 150]]; if (X.modo !== 'corre') return null;
  if (q !== parc[0]) parc = [q, ms]; if (p.classList.contains('on')) return [[p.textContent, 130]]; return G.numeros && q && ms - parc[1] < 2000 ? [[q, 110, A1]] : null;
}
$('gafas').onclick = async () => {
  S.despierta(); deja(); let ses; try { ses = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] }); await sim.gafas.entra(ses, ms => { if (!sim.xr) return; if (Math.abs(ms - ant) > 1000) ant = ms; imagen(ms); }); } catch (e) { ses?.end().catch(() => {}); $('hayGafas').textContent = 'No se ha podido entrar en las gafas: ' + e.message; $('hayGafas').scrollIntoView({ block: 'center' }); return; }
  X.vel = 1; ses.addEventListener('select', () => { if (X.modo === 'muestra' || !$('fin').hidden) { if (X.modo === 'muestra') sim.gafas.recoloca(); sal(false); } }); ses.addEventListener('squeeze', () => { if (X.modo !== 'muestra') deja(); }); ses.addEventListener('end', () => { deja(); ant = performance.now(); });
};
pintaXR(); miraXR(); navigator.xr?.addEventListener?.('devicechange', miraXR);
window.VC = { X, sim, V, S, get C() { return C; }, get P() { return P; }, get R() { return R; }, sal, deja };   // para las pruebas
