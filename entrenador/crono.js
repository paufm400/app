/* Temporizador · módulo de la app de los atletas (una parte de Hoy, si quieren) y de Entrenador (pantalla para el grupo).
   Cuenta con el reloj del móvil, no con los avisos del navegador: si se bloquea o se recarga, al volver sigue por donde toca.
   Con el móvil bloqueado no se puede asegurar que suene. Nada sale del aparato.
   Fila:  {t:'Calentamiento', s:1500} o {t:'Fuerza', n:5, s:180, tx:'Sentadilla × 3', p:120, auto:1}   (s y p, en segundos; p = pausa después)
   CR.deBloque(b, nombre)        → filas de una parte del plan (b.cir = [{n, s, tx, p}] o, si no, b.min)
   CR.pasos(filas, seguido)      → lo que se cuenta, paso a paso. «esp»: al acabar espera a que se toque «Siguiente»
   CR.monta({clave, alFin(id, min), grupo, fin})  una vez al abrir la app: recupera el que estuviera en marcha
   CR.abre({id, tit, filas, seguido}) · CR.activo() → id o null · CR.lee("1'30") → 90 · CR.dur(90) → 1'30 */
(function (G) {
'use strict';
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0'), MIN = 60000, CADUCA = 3 * 3600000;

// ---------- tiempos ----------
// «3'», «1'30», «2:30», «90"», «90 s», «3 min», «3» (hasta 10, minutos) o «90» (más de 10, segundos), como en las series del Cuantificador
function lee(x) {
  x = String(x == null ? '' : x).trim().toLowerCase().replace(/[’´`′]/g, "'").replace(/[”″]/g, '"').replace(/''/g, '"').replace(/,/g, '.').replace(/\s+/g, ''); let m, s = null;
  if ((m = /^(\d+):(\d{1,2})$/.exec(x))) s = +m[1] * 60 + +m[2];
  else if ((m = /^(\d+(?:\.\d+)?)(?:'|min)(?:(\d{1,2})"?)?$/.exec(x))) s = +m[1] * 60 + (+m[2] || 0);
  else if ((m = /^(\d+(?:\.\d+)?)(?:"|s|seg)$/.exec(x))) s = +m[1];
  else if ((m = /^(\d+(?:\.\d+)?)$/.exec(x))) s = +m[1] <= 10 ? +m[1] * 60 : +m[1];
  return s > 0 && s <= 4 * 3600 ? Math.round(s) : null;
}
const dur = s => { s = Math.round(s); return s < 60 ? s + '"' : Math.floor(s / 60) + "'" + (s % 60 ? p2(s % 60) : ''); };
const reloj = s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + p2(m) : m) + ':' + p2(s % 60); };
const ent = (x, a, b) => Math.max(a, Math.min(b, Math.round(+x || 0)));

// ---------- de filas a pasos ----------
function cirDe(b) { return (Array.isArray(b && b.cir) ? b.cir : []).filter(c => c && c.n > 0 && c.s > 0); }
function deBloque(b, nom) {
  const C = cirDe(b), t = nom || (b && b.tit) || 'Parte';
  if (C.length) return C.map((c, i) => ({ t, n: ent(c.n, 1, 60), s: c.s, tx: c.tx || '', p: i < C.length - 1 ? c.p || 0 : 0, auto: i < C.length - 1 ? 1 : 0 }));
  const m = +(b && b.min) || 0; return m > 0 ? [{ t, s: Math.round(m * 60) }] : [];
}
function pasos(F, seguido) {
  const P = []; (F || []).forEach(f => {
    if (!(f && f.s > 0)) return; const n = f.n ? ent(f.n, 1, 60) : 0;
    if (n) for (let k = 1; k <= n; k++) P.push({ t: f.t, r: k, n, s: f.s, tx: f.tx || '' }); else P.push({ t: f.t, s: f.s, tx: f.tx || '' });
    if (f.p > 0) P.push({ t: f.t, s: f.p, pausa: 1 });
    if (!f.auto && !seguido) P[P.length - 1].esp = 1;
  }); return P;
}
const total = P => P.reduce((a, p) => a + p.s, 0);

// ---------- el motor: E = {id, tit, P, i, est, fin, q, corr, des, dur, tT}; est: listo · va · pausa · tope (se acabó el tiempo y espera) ----------
const nuevo = (id, tit, P) => ({ id, tit, P, i: 0, est: 'listo', fin: 0, q: P[0].s * 1000, corr: 0, des: 0, dur: P[0].s * 1000, tT: 0 });
const quedaMs = (E, t) => E.est === 'va' ? Math.max(0, E.fin - t) : E.est === 'tope' ? 0 : E.q;
function pon(E, i, t) { E.i = i; E.est = 'va'; E.des = t; E.dur = E.P[i].s * 1000; E.fin = t + E.dur; }
const suma = (E, t) => { if (E.est === 'va') E.corr += Math.max(0, Math.min(t, E.fin) - E.des); };
// pasa solo de ronda en ronda; devuelve lo que ha pasado: [{k:'paso'|'tope', t}]
function avanza(E, t) {
  const O = []; while (E.est === 'va' && t >= E.fin) {
    const f = E.fin; suma(E, f);
    if (E.P[E.i].esp || E.i >= E.P.length - 1) { E.est = 'tope'; E.tT = f; O.push({ k: 'tope', t: f }); } else { pon(E, E.i + 1, f); O.push({ k: 'paso', t: f }); }
  } return O;
}
const HAZ = {
  empieza(E, t) { pon(E, E.i, t); },
  pausa(E, t) { if (E.est !== 'va') return; suma(E, t); E.q = E.fin - t; E.est = 'pausa'; },
  sigue(E, t) { if (E.est !== 'pausa') return; E.est = 'va'; E.des = t; E.fin = t + E.q; },
  mas(E, t) { if (E.est === 'va') { E.fin += MIN; E.dur += MIN; } else if (E.est === 'tope') { E.est = 'va'; E.des = t; E.fin = t + MIN; E.dur = MIN; } else { E.q += MIN; E.dur += MIN; } },
  salta(E, t) { if (E.i >= E.P.length - 1) return; suma(E, t); pon(E, E.i + 1, t); },
  atras(E, t) { const l = E.dur - quedaMs(E, t); suma(E, t); pon(E, l > 3000 || !E.i ? E.i : E.i - 1, t); }
};
const minutos = (E, t) => { const c = E.corr + (E.est === 'va' ? Math.max(0, Math.min(t, E.fin) - E.des) : 0); return Math.max(1, Math.round(c / MIN)); };
const faltaMs = (E, t) => quedaMs(E, t) + E.P.slice(E.i + 1).reduce((a, p) => a + p.s * 1000, 0);

// ---------- sonido ----------
let cx = null, soplo = null;
function abreSon() { // siempre desde un toque
  try {
    if (O.grupo && navigator.audioSession) navigator.audioSession.type = 'playback';   // la pantalla del grupo suena aunque el iPhone esté en silencio; la del atleta no le corta su música
    if (!cx) cx = new (G.AudioContext || G.webkitAudioContext)();
    if (cx.state !== 'running') cx.resume().catch(() => {});
  } catch (e) { cx = null; }
}
// un soplo que no se oye mantiene despierto el altavoz del móvil: si no, se come los pitidos cortos
function sopla(si) {
  try {
    if (!si || !cx) { if (soplo) { soplo.stop(); soplo = null; } return; } if (soplo) return;
    const b = cx.createBuffer(1, cx.sampleRate * 2, cx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = .0012 * (Math.random() * 2 - 1);
    soplo = cx.createBufferSource(); soplo.buffer = b; soplo.loop = true; soplo.connect(cx.destination); soplo.start();
  } catch (e) { soplo = null; }
}
function pita(L, vib) { // L = [[cuándo, cuánto, Hz]]
  if (mudo) return; try { if (vib && navigator.vibrate) navigator.vibrate(vib); } catch (e) {}
  if (!cx || cx.state !== 'running') return; pitidos += L.length;
  try { L.forEach(([a, l, hz]) => { const o = cx.createOscillator(), g = cx.createGain(), t = cx.currentTime + .03 + a; o.type = 'square'; o.frequency.value = hz; g.gain.setValueAtTime(.5, t); g.gain.setValueAtTime(.5, t + l - .03); g.gain.linearRampToValueAtTime(0, t + l); o.connect(g).connect(cx.destination); o.start(t); o.stop(t + l); }); } catch (e) {}
}
const SON = { tic: () => pita([[0, .13, 880]]), ya: () => pita([[0, .6, 1320]], 400), aviso: () => pita([[0, .15, 880], [.25, .15, 880]], [120, 100, 120]), tope: () => pita([[0, .35, 1320], [.5, .35, 1320], [1, .7, 1320]], [350, 150, 350, 150, 600]) };

// ---------- pantalla ----------
const CSS = `#crono{position:fixed;inset:0;z-index:90;background:#0f1320;color:#fff;display:flex;flex-direction:column;gap:1.5vh;padding:calc(env(safe-area-inset-top) + 12px) 16px calc(env(safe-area-inset-bottom) + 14px);font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow:auto}
#crono[data-e=pausa]{background:#2b3040}#crono[data-e=tope]{background:#9f1239}#crono[data-d="1"]{background:#14532d}
#crono *{box-sizing:border-box;min-width:0}#crono button{font:inherit;color:#fff;cursor:pointer;border:0;border-radius:14px;min-height:52px;padding:0 10px;font-weight:800;font-size:16px;background:rgba(255,255,255,.16)}
#crono button:focus-visible,#cronop:focus-visible{outline:3px solid #fde68a;outline-offset:2px}#crono button:disabled{opacity:.35;cursor:default}
#crono .c-a{display:flex;align-items:center;gap:8px}#crono .c-a b{flex:1;font-size:14px;overflow-wrap:anywhere;opacity:.85}#crono .c-a button{min-height:44px;font-size:14px}
#crono .c-m{flex:1 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.2vh;text-align:center}
#crono .c-f{font-size:clamp(24px,min(8vw,8vh),72px);font-weight:800;line-height:1.1;overflow-wrap:anywhere}#crono .c-r{font-size:clamp(20px,min(6.5vw,6.5vh),56px);font-weight:800;color:#fde68a}
#crono .c-n{font-size:clamp(84px,min(29vw,27vh),440px);line-height:1;font-weight:800;letter-spacing:-.03em;font-variant-numeric:tabular-nums}#crono .c-n.lar{font-size:clamp(64px,min(21vw,27vh),340px)}#crono .c-n.ya{color:#fde047}
#crono .c-x{font-size:clamp(18px,min(5vw,5vh),44px);font-weight:700;line-height:1.25;overflow-wrap:anywhere;max-width:26em}#crono .c-s{font-size:clamp(14px,min(3.6vw,3.4vh),28px);opacity:.85;font-weight:600}
#crono .c-b{width:min(100%,900px);height:12px;border-radius:99px;background:rgba(255,255,255,.18);overflow:hidden}#crono .c-b i{display:block;height:100%;background:#fff;border-radius:99px}
#crono .c-p{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:min(100%,900px);margin:0 auto}#crono .c-p .c-pri{grid-column:1/-1;background:#16a34a;min-height:64px;font-size:20px}#crono .c-p .c-2{grid-column:span 2}
@media(max-width:350px){#crono .c-p{gap:6px}#crono .c-p button{font-size:14px;padding:0 4px}#crono .c-p .c-pri{font-size:18px}}
@media(max-height:520px){#crono{gap:4px;padding-top:calc(env(safe-area-inset-top) + 6px);padding-bottom:calc(env(safe-area-inset-bottom) + 8px)}#crono .c-m{gap:2px}#crono .c-n{font-size:min(29vw,34vh)}#crono .c-n.lar{font-size:min(21vw,34vh)}#crono .c-b{height:6px}#crono .c-p{grid-template-columns:repeat(6,1fr)}#crono .c-p .c-pri{grid-column:span 2;min-height:52px;font-size:17px}}
#cronop{position:fixed;left:14px;bottom:calc(80px + env(safe-area-inset-bottom));z-index:30;border:0;border-radius:99px;background:#0f1320;color:#fff;font:800 15px Inter,system-ui,sans-serif;padding:0 16px;min-height:48px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35);font-variant-numeric:tabular-nums;border:1px solid rgba(255,255,255,.35)}#cronop[data-e=tope]{background:#9f1239}
html.crono-ab{overflow:hidden}`;
let O = {}, E = null, chico = false, mudo = false, clave = '', tm = 0, ultS = null, luz = null, pitidos = 0, seguro = false, foco = null;
const guarda = () => { if (!clave) return; try { if (E) localStorage.setItem(clave, JSON.stringify({ E, chico, mudo, t: Date.now() })); else localStorage.removeItem(clave); } catch (e) {} };
async function luces() { const si = !!E && E.est === 'va' && !chico && document.visibilityState === 'visible';
  try { if (si && (!luz || luz.released) && navigator.wakeLock) { luz = null; const l = await navigator.wakeLock.request('screen'); luz = l; } else if (!si && luz) { const l = luz; luz = null; await l.release(); } } catch (e) {} }
const nomPaso = p => p.pausa ? 'Pausa' : p.t + (p.n ? ' · ronda ' + p.r + ' de ' + p.n : '');
const horaFin = t => { const d = new Date(t + faltaMs(E, t)); return d.getHours() + ':' + p2(d.getMinutes()); };
const sub = t => E.est === 'tope' ? 'Se ha acabado hace ' + reloj((t - E.tT) / 1000) : (E.P.length > 1 ? 'Todo: ' + reloj(faltaMs(E, t) / 1000) + ' · acaba' : 'Acaba') + (E.est === 'va' ? '' : 'ría') + ' a las ' + horaFin(t);
function html(t) {
  const p = E.P[E.i], ult = E.i >= E.P.length - 1, sig = E.P[E.i + 1], B = (k, n, c, d) => '<button type="button" data-cr="' + k + '"' + (c ? ' class="' + c + '"' : '') + (d ? ' disabled' : '') + '>' + n + '</button>', FIN = O.fin || 'Terminar';
  return '<div class="c-a"><b>⏱ ' + esc(E.tit) + '</b>' + '<button type="button" data-cr="mudo" aria-pressed="' + mudo + '" aria-label="' + (mudo ? 'Activar el sonido' : 'Quitar el sonido') + '">' + (mudo ? '🔇' : '🔊') + '</button>'
    + (O.grupo && document.documentElement.requestFullscreen ? '<button type="button" data-cr="llena" aria-label="Pantalla completa">⛶</button>' : '') + B('chico', 'Minimizar') + '</div>'
    + '<div class="c-m"><div class="c-f">' + esc(p.pausa ? 'Pausa' : p.t) + '</div>' + (p.n ? '<div class="c-r">Ronda ' + p.r + ' de ' + p.n + '</div>' : '')
    + '<div class="c-n" role="timer"></div><div class="c-b"><i></i></div>' + (E.est === 'tope' ? '<div class="c-x">¡Tiempo!</div>' : p.tx ? '<div class="c-x">' + esc(p.tx) + '</div>' : '')
    + '<div class="c-s" data-s></div>' + (sig ? '<div class="c-s">Después: ' + esc(nomPaso(sig)) + ' (' + dur(sig.s) + ')' + '</div>' : '') + '</div><div class="c-p">'
    + (E.est === 'listo' ? B('empieza', '▶ Empezar', 'c-pri') + B('quita', 'Quitar', 'c-2') + B('mas', '+1 min', 'c-2')
      : E.est === 'tope' ? (ult ? B('acaba', FIN, 'c-pri') : B('salta', 'Siguiente: ' + esc(nomPaso(sig)), 'c-pri')) + B('atras', '↺ Repetir') + B('mas', '+1 min') + (ult ? B('quita', 'Quitar', 'c-2') : B('acaba', 'Acabar ya', 'c-2'))
      : B(E.est === 'va' ? 'pausa' : 'sigue', E.est === 'va' ? '⏸ Parar' : '▶ Seguir', 'c-pri') + B('atras', '‹ Atrás') + B('mas', '+1 min') + B('salta', 'Sig. ›', '', ult) + B('acaba', 'Acabar')) + '</div>';
}
function cifras(t) {
  const q = quedaMs(E, t) / 1000, tx = reloj(q), c = document.getElementById('crono'), pl = document.getElementById('cronop');
  if (c) { const n = c.querySelector('.c-n'); if (n.textContent !== tx) { n.textContent = tx; n.className = 'c-n' + (tx.length > 5 ? ' lar' : '') + (E.est === 'va' && q <= 10 ? ' ya' : ''); }
    c.querySelector('.c-b i').style.width = (E.dur ? Math.min(100, q * 100000 / E.dur) : 0).toFixed(1) + '%'; const s = c.querySelector('[data-s]'), st = sub(t); if (s.textContent !== st) s.textContent = st; }
  if (pl) { const p = E.P[E.i], x = '⏱ ' + (p.pausa ? 'Pausa' : p.n ? 'Ronda ' + p.r + '/' + p.n : p.t.slice(0, 22)) + ' · ' + (E.est === 'tope' ? '¡tiempo!' : tx + (E.est === 'pausa' ? ' (parado)' : '')); if (pl.textContent !== x) pl.textContent = x; }
}
function pinta() {
  let c = document.getElementById('crono'), pl = document.getElementById('cronop'); const t = Date.now();
  document.documentElement.classList.toggle('crono-ab', !!E && !chico);
  if (!E || chico) { if (c) c.remove(); } if (!E || !chico) { if (pl) pl.remove(); }
  if (!E) return;
  if (chico) { if (!pl) { pl = document.createElement('button'); pl.id = 'cronop'; pl.type = 'button'; pl.dataset.cr = 'grande'; pl.title = 'Abrir el temporizador'; document.body.appendChild(pl); } pl.dataset.e = E.est; }
  else { const nu = !c, k = !nu && c.contains(document.activeElement) ? document.activeElement.dataset.cr : null;
    if (nu) { c = document.createElement('div'); c.id = 'crono'; c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', 'Temporizador'); document.body.appendChild(c); }
    c.dataset.e = E.est; c.dataset.d = E.est === 'va' && E.P[E.i].pausa ? '1' : ''; c.innerHTML = html(t);
    if (nu || k) { const b = (k && c.querySelector('[data-cr=' + k + ']:not(:disabled)')) || c.querySelector('.c-pri'); if (b) b.focus({ preventScroll: true }); } }
  cifras(t);
}
function tic() {
  if (!E) return; const t = Date.now(), H = avanza(E, t);
  if (H.length) { const h = H[H.length - 1]; if (t - h.t < 1500) SON[h.k === 'tope' ? 'tope' : 'ya'](); ultS = null; guarda(); pinta(); sopla(E.est === 'va'); luces(); return; }
  if (E.est === 'va') { const s = Math.ceil((E.fin - t) / 1000); if (s !== ultS) { const an = ultS; ultS = s; if (an != null && an - s <= 2) { if (s <= 3 && s > 0) SON.tic(); else if (s === 60 && E.dur >= 5 * MIN) SON.aviso(); } } }
  cifras(t);
}
function marcha() { clearInterval(tm); tm = E ? setInterval(tic, 200) : 0; ultS = null; guarda(); pinta(); sopla(!!E && E.est === 'va' && !mudo); luces(); }
function cierra() { E = null; chico = false; try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {} marcha(); if (foco && document.contains(foco)) foco.focus({ preventScroll: true }); foco = null; }
function toca(k) {
  if (!E) return; const t = Date.now(); if (k !== 'mudo' || mudo) abreSon(); avanza(E, t);
  if (k === 'chico' || k === 'grande') { chico = k === 'chico'; if (chico) try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {} marcha(); return; }
  if (k === 'mudo') { mudo = !mudo; marcha(); if (!mudo) setTimeout(SON.tic, 150); return; }
  if (k === 'llena') { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {} return; }
  if (k === 'quita') { cierra(); return; }
  if (k === 'acaba') { if (E.est !== 'tope' && !G.confirm('¿Acabar ya?')) return; const id = E.id, m = minutos(E, Date.now()); cierra(); if (O.alFin) O.alFin(id, m); return; }
  if (HAZ[k]) { HAZ[k](E, t); marcha(); if (k === 'empieza' || k === 'salta') setTimeout(SON.ya, 60); }
}
function abre(o) {
  const P = pasos(o.filas, o.seguido); if (!P.length) return false;
  if (E && E.id === o.id && !o.nuevo) { chico = false; marcha(); return true; }
  if (E && E.est !== 'listo' && !G.confirm('Ya hay un temporizador en marcha (' + E.tit + '). ¿Lo quitas y abres este?')) return false;
  foco = document.activeElement; E = nuevo(o.id, o.tit || 'Temporizador', P); chico = false; marcha(); return true;
}
function monta(o) {
  O = o || {}; clave = O.clave || '';
  if (!seguro) { seguro = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-cr]'); if (b && !b.disabled) toca(b.dataset.cr); });
    document.addEventListener('pointerdown', () => { if (E && (!cx || cx.state !== 'running')) { abreSon(); sopla(E.est === 'va' && !mudo); } });
    document.addEventListener('keydown', e => { if (!E || chico) return; if (e.key === 'Escape') toca('chico');
      else if (e.key === 'Tab') { const L = [...document.querySelectorAll('#crono button:not(:disabled)')], a = L.indexOf(document.activeElement); if (L.length) { e.preventDefault(); L[(a + (e.shiftKey ? -1 : 1) + L.length) % L.length].focus(); } } });
    document.addEventListener('visibilitychange', () => { if (!E) return; if (document.visibilityState === 'visible') { if (cx && cx.state !== 'running') cx.resume().catch(() => {}); tic(); } luces(); }); }
  try { const g = JSON.parse(localStorage.getItem(clave) || 'null'), t = Date.now();
    if (g && g.E && Array.isArray(g.E.P) && g.E.P[g.E.i]) { avanza(g.E, t); if (g.E.est !== 'listo' && t - (g.E.est === 'tope' ? g.E.tT : g.E.est === 'va' ? t : g.t) < CADUCA) { E = g.E; chico = !!g.chico; mudo = !!g.mudo; marcha(); } else localStorage.removeItem(clave); } } catch (e) {}
}
G.CR = { lee, dur, reloj, cirDe, deBloque, pasos, total, monta, abre, activo: () => E ? E.id : null, _: { nuevo, avanza, HAZ, minutos, faltaMs, quedaMs, est: () => E, pitidos: () => pitidos } };
})(typeof window !== 'undefined' ? window : globalThis);
