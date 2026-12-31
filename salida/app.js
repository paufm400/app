{
const VERSION = '0.13.0';
const $ = i => document.getElementById(i), ahora = () => performance.now(), espera = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const seg = (ms, d = 3) => (ms / 1000).toFixed(d).replace('.', ','); // coma decimal
const cent = ms => (Math.ceil(Math.round(ms) / 10) / 100).toFixed(2).replace('.', ','); // como en atletismo: a la centésima de arriba
const azar = (a, b) => a + Math.random() * (b - a), nid = () => Math.random().toString(36).slice(2, 9);
const DIST = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
const SENS = { alta: .4, media: .8, baja: 1.6 }, MSENS = { alta: .12, media: .2, baja: .32 };

/* ---------- Datos en este móvil ---------- */
const CLAVE = 'salida-y-crono-1';
const nuevo = () => ({ atletas: [], act: '', res: [], ent: [], aj: {} });
let D = nuevo();
try { D = { ...D, ...JSON.parse(localStorage.getItem(CLAVE) || '{}') }; } catch (e) {}
const A = D.aj = { antes: '10', puestos: '15', espera: 'normal', sonido: 'pistola', nula: '100', sens: 'media', altavoz: {}, retardo: {}, msens: 'media', dist: 30, juego: 'limpia', resp: 'tocar', reps: 5, tam: 20, modo: 'tocar', seg: 30, rv: 10, rm: 8, rvista: 'sitio', rnum: '3', rcamb: '1', rlado: 'izq', req: 'ESP', rresp: 'tocar', rsens: 'media', rdesc: '3', rvoz: 'si', rn: 5, ...D.aj };
const alDia = () => D.ent.forEach(e => { if (e.j === 'luces' && e.r === 'tocar') e.r = '30'; }); if (A.juego === 'baja') A.juego = 'limpia'; alDia(); // antes de la 0.3 siempre duraba 30 s
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(D)); } catch (e) { avisa('Este navegador no deja guardar los datos.'); } };
const atleta = id => (D.atletas.find(a => a.id === id) || {}).n || 'Sin nombre';

let tAviso; function avisa(t) { $('aviso').textContent = t; $('aviso').hidden = false; clearTimeout(tAviso); tAviso = setTimeout(() => $('aviso').hidden = true, 4500); }
let luzP; async function despierta() { try { if (!luzP || luzP.released) luzP = await navigator.wakeLock.request('screen'); } catch (e) {} }

/* ---------- Acelerómetro ---------- */
const mov = []; let movOn = false, movAct;
const horaEv = e => { const n = ahora(); return e.timeStamp > 0 && n - e.timeStamp >= 0 && n - e.timeStamp < 200 ? e.timeStamp : n; };
function alMover(e) {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
  mov.push({ t: horaEv(e), x: a.x, y: a.y, z: a.z }); if (mov.length > 1500) mov.splice(0, 500);
}
const permisosClaude = async que => { // en la página privada de Claude, primero pregunta Claude
  if (!Enlace.enClaude) return true;
  try { const p = await window.claude.use('permissions'); if (p) await p.request([que]); } catch (e) {}
};
async function activaMov() {
  if (movOn && mov.length && ahora() - mov[mov.length - 1].t < 1000) return true;
  if (typeof DeviceMotionEvent === 'undefined') return false;
  try {
    if (DeviceMotionEvent.requestPermission) {
      let r; try { r = await DeviceMotionEvent.requestPermission(); } catch (e) { await permisosClaude('motion'); r = await DeviceMotionEvent.requestPermission(); }
      if (r !== 'granted') return false;
    } else if (!movOn) permisosClaude('motion');
  } catch (e) { return false; }
  if (!movOn) { addEventListener('devicemotion', alMover); movOn = true; }
  const t = ahora(); while (ahora() - t < 1500) { await espera(50); if (mov.length && mov[mov.length - 1].t > t) return true; }
  return false;
}
const SINMOV = 'No me llega el movimiento del móvil. Ábrela en Safari o Chrome (no dentro de la app de Claude), pulsa otra vez y acepta el permiso de «Movimiento y orientación».';
const ult = ms => { const t = ahora() - ms; return mov.filter(s => s.t >= t); };

/* ---------- Pestañas ---------- */
function pestana(p) {
  document.querySelectorAll('#nav button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === p));
  for (const x of ['salida', 'meta', 'entrenar', 'marcas']) $('p-' + x).hidden = x !== p;
  if (p === 'marcas') pintaMarcas(); if (p === 'entrenar' && A.juego === 'relevo') pintaRelevo(); if (p === 'entrenar') $('equien').textContent = 'Entrena: ' + atleta(D.act);
  scrollTo(0, 0);
}
$('nav').onclick = e => { const b = e.target.closest('button'); if (b) pestana(b.dataset.p); };
function segm(id, ops, val, fn) {
  const pinta = v => $(id).innerHTML = ops.map(([k, t]) => `<button data-k="${k}" aria-pressed="${k == v}">${t}</button>`).join('');
  pinta(val); $(id).onclick = e => { const b = e.target.closest('button'); if (b) { pinta(b.dataset.k); fn(b.dataset.k); guarda(); } };
}
function pintaAtletas() {
  const h = '<option value="">Sin nombre</option>' + D.atletas.map(a => `<option value="${esc(a.id)}">${esc(a.n)}</option>`).join('');
  for (const i of ['atl', 'atl2']) { $(i).innerHTML = h; $(i).value = D.act; } Grupo.pinta();
}
for (const i of ['atl', 'atl2']) $(i).onchange = e => { D.act = e.target.value; guarda(); pintaAtletas(); if (i === 'atl2') pintaMarcas(); };
$('atlmas').onclick = () => { $('atlform').hidden = !$('atlform').hidden; if (!$('atlform').hidden) $('atlnom').focus(); };
$('atlform').onsubmit = e => { e.preventDefault(); const n = $('atlnom').value.trim(); if (!n) return; D.act = nid(); D.atletas.push({ id: D.act, n }); guarda(); pintaAtletas(); $('atlnom').value = ''; $('atlform').hidden = true; };
for (const k of ['antes', 'puestos', 'espera', 'sonido', 'nula']) { $('a-' + k).value = A[k]; $('a-' + k).onchange = e => { A[k] = e.target.value; guarda(); }; }
segm('sens', [['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']], A.sens, v => A.sens = v);

/* ---------- Dibujos de datos: números puestos y escala ajustada ---------- */
function ejeY(vs, abajo) {
  let a = Math.min(...vs), b = Math.max(...vs), m = (b - a) * .25 || Math.abs(b) * .1 || 1;
  a = abajo != null ? abajo : Math.max(0, a - m); return [a, b + m];
}
function linea(id, pts, f, vacio, ref) { // pts: {x: rótulo, y}
  const s = $(id), W = s.clientWidth || 340, H = 220; s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.style.height = pts.length ? '' : '50px'; if (!pts.length) return s.setAttribute('viewBox', `0 0 ${W} 50`), s.innerHTML = `<text class="s" x="0" y="30">${vacio}</text>`;
  if (!ref) pts = pts.slice(-Math.max(4, Math.floor(W / 52)));
  const [a, b] = ejeY(pts.map(p => p.y).concat(ref ? [ref.y] : [])), X = i => pts.length < 2 ? W / 2 : 28 + i * (W - 56) / (pts.length - 1), Y = v => 30 + (H - 66) * (1 - (v - a) / (b - a));
  s.innerHTML = `<path d="M0 ${H - 28}H${W}" stroke="var(--raya)"/>` + (ref ? `<path d="M0 ${Y(ref.y)}H${W}" stroke="var(--azul)" stroke-width="1.5" stroke-dasharray="5 4"/>` + (ref.i > 0 ? `<path d="M${(X(ref.i) + X(ref.i - 1)) / 2} 18V${H - 28}" stroke="var(--ink)" stroke-width="1.5"/><text x="${(X(ref.i) + X(ref.i - 1)) / 2 + (X(ref.i) < W / 2 ? 5 : -5)}" y="14" text-anchor="${X(ref.i) < W / 2 ? 'start' : 'end'}">Baja la atención</text>` : '') : '') + (pts.length > 1 ? `<path d="M${pts.map((p, i) => X(i).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join('L')}" fill="none" stroke="var(--pista)" stroke-width="2.5"/>` : '') +
    pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.y)}" r="4.5" fill="var(--pista)"/><text x="${X(i)}" y="${Y(p.y) - 11}" text-anchor="middle">${f(p.y)}</text><text class="s" x="${X(i)}" y="${H - 9}" text-anchor="middle">${esc(p.x)}</text>`).join('');
}
function barras(id, pts, f) { // pts: {x, y, mal}
  const s = $(id), W = s.clientWidth || 340, H = 220; s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.style.height = ''; const ys = pts.filter(p => p.y != null).map(p => p.y); if (!ys.length) return s.innerHTML = '';
  const [a, b] = ejeY(ys), w = W / pts.length, Y = v => 24 + (H - 54) * (1 - (v - a) / (b - a));
  s.innerHTML = `<path d="M0 ${H - 30}H${W}" stroke="var(--raya)"/>` + pts.map((p, i) => { const x = i * w + w / 2, an = Math.min(44, w * .66); return (p.y == null ? `<text class="s" x="${x}" y="${H - 38}" text-anchor="middle" font-size="12">${p.mal}</text>` : `<rect x="${x - an / 2}" y="${Y(p.y)}" width="${an}" height="${H - 30 - Y(p.y)}" fill="var(--pista)"/><text x="${x}" y="${Y(p.y) - 7}" text-anchor="middle">${f(p.y)}</text>`) + `<text class="s" x="${x}" y="${H - 11}" text-anchor="middle">${p.x}</text>`; }).join('');
}
function curva(r) {
  const s = $('gcurva'), W = s.clientWidth || 340, H = 220; s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const c = (r.curva || []).filter(p => p.t <= Math.max(500, (r.reaccion || 0) + 300)); if (c.length < 3) return s.innerHTML = '';
  const a = c[0].t, b = c[c.length - 1].t, M = Math.max(...c.map(p => p.d)) * 1.2 || 1, X = t => 34 + (W - 44) * (t - a) / (b - a), Y = d => 26 + (H - 56) * (1 - d / M);
  let h = ''; for (let t = Math.ceil(a / 100) * 100; t <= b; t += W < 480 ? 200 : 100) if (W >= 480 || t % 200 === 0) h += `<text class="s" x="${X(t)}" y="${H - 9}" text-anchor="middle">${seg(t, 1)}</text>`;
  for (const f of [.5, 1]) h += `<text class="s" x="0" y="${Y(M / 1.2 * f) + 4}">${(M / 1.2 * f).toFixed(1).replace('.', ',')}</text><path d="M34 ${Y(M / 1.2 * f)}H${W}" stroke="var(--raya)"/>`;
  h += `<path d="M34 ${Y(0)}H${W}" stroke="var(--raya)"/><path d="M${X(0)} 20V${Y(0)}" stroke="var(--ink)" stroke-width="2"/><text x="${X(0) - 5}" y="16" text-anchor="end">Disparo</text>`;
  h += `<path d="M${c.map(p => X(p.t).toFixed(1) + ' ' + Y(p.d).toFixed(1)).join('L')}" fill="none" stroke="var(--pista)" stroke-width="2.5" stroke-linejoin="round"/>`;
  if (r.reaccion != null) h += `<path d="M${X(r.reaccion)} 20V${Y(0)}" stroke="var(--azul)" stroke-width="2" stroke-dasharray="5 4"/><text x="${X(r.reaccion) + 5}" y="16" style="fill:var(--azul)">Empuja: ${seg(r.reaccion)} s</text>`;
  s.innerHTML = h;
}

/* ---------- Dar la salida ---------- */
const epoca = nid(); let ep = 0; // cambia si el reloj de este móvil se ha podido parar
let vez = 0, enCurso = false, run = null, ultR = null;
const metas = new Map();
const est = t => $('estado').textContent = t;
const ponCrono = h => $('crono').innerHTML = h;
function fase(f, txt) { if (run) run.fase = f; est(txt); aMetas(); }
const aMetas = extra => { if (hostOn) Enlace.envia({ t: 'run', run: runPub(), ...extra }); };
const runPub = () => run && { id: run.id, t0: run.t0, fase: run.fase, reac: run.reac };
function acaba() { enCurso = false; $('dar').hidden = false; $('parar').hidden = true; }
async function pausa(ms, v) { const f = ahora() + ms; while (ahora() < f) { if (v !== vez) throw 'parada'; await espera(Math.min(100, Math.max(1, f - ahora()))); } if (v !== vez) throw 'parada'; }

const SINSON = 'El móvil no ha dejado sonar el disparo. Toca otra vez para repetir. Mira también el volumen y el modo silencio.';
async function darSalida(mando) {
  if (enCurso) return;
  enCurso = true; Sonido.abre(); Sonido.preparaVoz(); despierta();
  const v = ++vez; $('dar').hidden = true; $('parar').hidden = false; ponCrono('0,000');
  run = { id: nid(), t0: null, fase: 'prep', cruces: {}, a: D.act };
  if (!await activaMov()) { fase('fallo', SINMOV); return acaba(); }
  if (v !== vez) return;
  try {
    if (!await Sonido.asegura()) { Sonido.reabre(); if (!await Sonido.asegura()) { if (v !== vez) return; fase('fallo', SINSON); return acaba(); } } if (v !== vez) return;
    let q = mando ? 0 : +A.antes;
    while (q > 0) { fase('prep', `Empieza en ${q} s`); await pausa(1000, v); q--; }
    fase('puestos', 'A sus puestos'); await Sonido.habla('A sus puestos'); await pausa(+A.puestos * 1000, v);
    fase('listos', 'Listos'); const tl = ahora(); Sonido.habla('Listos');
    const [e1, e2] = { corta: [1300, 1800], normal: [1500, 2300], varia: [1300, 3500] }[A.espera], obj = azar(e1, e2);
    let b = null, desde = 0; const umb = SENS[A.sens];
    for (;;) {
      await pausa(16, v); const n = ahora();
      if (!b) {
        const w = ult(400);
        if (n - tl > 900 && w.length > 8) { const x = Nucleo.base(w); if (x.ruido < umb * .45) { b = x; desde = n; } }
        if (n - tl > 6000) { fase('fallo', 'No se queda quieto. Repite la salida.'); Sonido.habla('En pie'); return acaba(); }
      } else {
        const w = mov.filter(s => s.t > desde), u = Math.max(umb, 5 * b.ruido), k = w.length;
        if (k > 1 && Nucleo.dist(w[k - 1], b) > u && Nucleo.dist(w[k - 2], b) > u) {
          Sonido.doble(); run.reac = null; fase('nula', 'Salida nula: se ha movido antes del disparo.'); ponCrono('Nula');
          pon({ tipo: 'antes' }); return acaba();
        }
        if (n - tl >= obj && n - desde >= 250) { if (Sonido.corre()) break; Sonido.abre(); if (n - tl > obj + 3000) { fase('fallo', SINSON); return acaba(); } }
      }
    }
    run.t0 = Sonido.suena(A.sonido, .05); fase('ya', '¡Ya!');
    await pausa(300, v); if (!Sonido.haSonado()) { run.t0 = null; fase('fallo', SINSON); return acaba(); }
    await pausa(1400, v);
    const r = Nucleo.detectaSalida(mov, run.t0, { umbral: umb, altavoz: A.altavoz[A.sonido] ?? .5, minimo: +A.nula });
    const nula = r.tipo === 'nula'; run.reac = r.reaccion ?? null;
    if (nula) { Sonido.doble(); fase('nula', 'Salida nula: por debajo de lo permitido.'); }
    else fase('medido', r.tipo === 'ok' ? 'Reacción medida.' : 'No he visto el empujón. Mira que el móvil esté bien sujeto o sube la sensibilidad.');
    ponCrono(r.reaccion != null ? seg(r.reaccion) + '<small>s</small>' : '—');
    pon(r);
  } catch (e) { if (e !== 'parada') { console.error(e); est('Algo ha fallado. Prueba otra vez.'); } }
  if (v === vez) acaba();
}
function pon(r) { // guarda y enseña
  ultR = r; run.res = { id: run.id, a: run.a, f: Date.now(), tipo: r.tipo, reac: r.reaccion != null ? Math.round(r.reaccion) : null, t: {} };
  D.res.push(run.res); juntaCruces(); guarda(); pintaResultado();
}
function juntaCruces() {
  if (!run || !run.res) return;
  run.res.t = {};
  if (run.res.tipo !== 'nula' && run.res.tipo !== 'antes') for (const m in run.cruces) {
    const c = Object.values(run.cruces[m]).filter(c => !c.borra && Nucleo.posible(c.dist, c.h - run.t0)).sort((a, b) => a.h - b.h)[0];
    if (c) run.res.t[c.dist] = Math.round(c.h - run.t0);
  }
}
function pintaResultado() {
  const r = run && run.res; $('resul').hidden = !r; if (!r) return;
  $('rtit').textContent = atleta(r.a);
  const ds = Object.keys(r.t).sort((a, b) => a - b);
  $('rnum').innerHTML = `<div><small>Reacción</small><b class="num">${r.reac != null ? seg(r.reac) : r.tipo === 'antes' ? 'Antes' : '—'}</b></div>` + ds.map(d => `<div><small>${d} m</small><b class="num">${cent(r.t[d])}</b></div>`).join('') +
    (ds.length && r.reac != null ? (d => `<div><small>${d} m sin la reacción</small><b class="num">${((r.t[d] - r.reac) / 1000).toFixed(2).replace('.', ',')}</b></div>`)(ds[ds.length - 1]) : '');
  $('rtxt').textContent = r.tipo === 'nula' ? 'Salida nula.' : r.tipo === 'antes' ? 'Se movió antes del disparo.' : hostOn && !ds.length ? 'Esperando a la meta.' : '';
  if (ds.length) ponCrono(cent(r.t[ds[ds.length - 1]]) + '<small>s</small>');
  if (ultR && ultR.curva) { $('gcurva').style.display = ''; curva(ultR); } else $('gcurva').style.display = 'none';
}
$('dar').onclick = () => darSalida();
function para(txt = 'Parada.') { if (!enCurso) return; vez++; Sonido.calla(); if (run && !run.res) run.t0 = null; fase('fallo', txt); acaba(); }
$('parar').onclick = () => para();
$('rborra').onclick = () => { D.res = D.res.filter(x => x !== run.res); run = null; guarda(); pintaResultado(); ponCrono('0,000'); est('Borrado.'); };

$('prueba').onclick = async () => {
  if (enCurso) return; Sonido.abre(); $('ptxt').textContent = 'No toques nada…'; $('prueba').disabled = true;
  if (!await activaMov()) $('ptxt').textContent = SINMOV; else {
    await espera(1200); const w = ult(700), b = Nucleo.base(w), ps = [];
    for (let i = 0; i < 2; i++) { const t = Sonido.suena(A.sonido, .05); await espera(1100); ps.push(Math.max(0, ...mov.filter(s => s.t > t - 40 && s.t < t + 300).map(s => Nucleo.dist(s, b)))); }
    const p = Math.max(...ps), hz = w.length > 1 ? Math.round((w.length - 1) / (w[w.length - 1].t - w[0].t) * 1000) : 0;
    if (b.ruido > .5 || p > 6) $('ptxt').textContent = 'Se ha movido mucho. Sujeta mejor el móvil y repite sin nadie en los tacos.';
    else { A.altavoz[A.sonido] = p; guarda(); $('ptxt').textContent = `Listo. El disparo mueve el móvil ${p.toFixed(2).replace('.', ',')} m/s² y ya se descuenta. Este móvil mide el movimiento ${hz} veces por segundo: la reacción sale con unos ${Math.max(1, Math.round(500 / hz))} ms de margen, arriba o abajo.`; }
  }
  $('prueba').disabled = false;
};
let vivoT; $('ver').onclick = async () => {
  if (vivoT) { clearInterval(vivoT); vivoT = 0; $('vivo').hidden = true; $('ver').textContent = 'Ver el movimiento'; return; }
  if (!await activaMov()) return $('ptxt').textContent = SINMOV;
  $('vivo').hidden = false; $('ver').textContent = 'Ocultar el movimiento'; let pico = 0;
  vivoT = setInterval(() => { const w = ult(900), b = Nucleo.base(w), d = Math.max(0, ...ult(130).map(s => Nucleo.dist(s, b))), u = SENS[A.sens]; pico = Math.max(d, pico * .97); $('bmov').style.width = Math.min(100, d / (u * 3) * 100) + '%'; $('bumb').style.left = '33.3%'; $('vtxt').textContent = `${d.toFixed(2).replace('.', ',')} m/s² · cuenta como movimiento desde ${String(u).replace('.', ',')}`; }, 100);
};

/* ---------- Móvil de los tacos: conexión ---------- */
let hostOn = false, cod;
function abreHost() {
  relFuera();
  cod = String(Math.floor(azar(100000, 999999))); hostOn = true; metas.clear(); $('hcon').hidden = false; $('habre').hidden = $('hsin').hidden = true;
  $('codigo').textContent = cod; despierta();
  if (Enlace.enClaude) { $('qr').hidden = true; $('hinst').textContent = 'En el otro móvil abre esta misma página con tu cuenta de Claude, entra en «Meta» y escribe el código.'; }
  else { const q = qrcode(0, 'M'); q.addData(location.href.split('#')[0] + '#sala-' + cod); q.make(); $('qr').innerHTML = q.createSvgTag({ scalable: true, margin: 0 }); $('hinst').textContent = 'Apunta con la cámara del otro móvil al cuadro, o abre allí la app, entra en «Meta» y escribe el código.'; }
  Enlace.abre('salida', cod, deMeta, (e, t) => { $('hest').textContent = t || (e === 'abierta' ? 'Listo para conectar.' : ''); });
}
$('habre').onclick = abreHost;
$('hcierra').onclick = () => { hostOn = false; Enlace.cierra(); metas.clear(); $('hcon').hidden = true; $('habre').hidden = $('hsin').hidden = false; };
function deMeta(m) {
  const b = ahora();
  if (m.t === 'codigo-usado') return abreHost();
  if (m.t === 'ping') {
    Enlace.envia({ t: 'pong', para: m.de, a: m.a, b, c: ahora(), ep: epoca + ep, run: runPub() });
    metas.set(m.de, { d: +m.dist || 0, err: m.err, cam: !!m.cam, v: b }); pintaMetas();
  }
  if (m.t === 'cruce' && run && typeof m.h === 'number' && DIST.includes(m.dist)) {
    if (m.run && m.run !== run.id) return Enlace.envia({ t: 'ok', para: m.de, cid: m.cid, n: m.n });
    (run.cruces[m.de] ||= {})[m.cid] = { h: m.h, dist: m.dist, borra: !!m.borra };
    juntaCruces(); guarda(); if (run.res) pintaResultado();
    Enlace.envia({ t: 'ok', para: m.de, cid: m.cid, n: m.n });
  }
  if (m.t === 'dar') { if (!movOn) { Enlace.envia({ t: 'aviso', para: m.de, txt: 'Antes pulsa «Probar el disparo» en el móvil de los tacos: hace falta un toque allí para usar el sonido y el movimiento.' }); } else darSalida(true); }
  if (m.t === 'parar') para('Parada desde la meta.');
  if (m.t === 'flash-res') avisa(m.ms != null ? `Cámara de meta ajustada: ${Math.round(m.ms)} ms de retraso, ya descontados.` : 'No ha visto bien los destellos. Acerca la cámara a esta pantalla y repite.');
}
function pintaMetas() {
  const n = ahora(); $('metas').innerHTML = [...metas].map(([, m]) => `<li><div><b class="num">${m.d} m</b> ${n - m.v > 6000 ? '<span class="mal">sin señal, guarda los tiempos y los manda al volver</span>' : `<span class="sua">${m.err != null ? 'relojes a ±' + Math.max(1, Math.round(m.err)) + ' ms' : 'ajustando relojes…'} · cámara ${m.cam ? 'encendida' : 'apagada'}</span>`}</div></li>`).join('');
  if (metas.size) $('hest').textContent = metas.size === 1 ? 'Un móvil conectado.' : metas.size + ' móviles conectados.';
}
setInterval(() => hostOn && metas.size && pintaMetas(), 2000);
$('hflash').onclick = async () => {
  if (!metas.size) return avisa('Primero conecta el móvil de meta y enciende su cámara.');
  Enlace.envia({ t: 'flash-ini' }); const f = $('destello'), ats = []; f.hidden = false; f.className = ''; await espera(1200);
  for (let i = 0; i < 8; i++) { const t = await new Promise(r => requestAnimationFrame(r)); f.className = 'on'; ats.push(t + 25); await espera(220); f.className = ''; await espera(azar(450, 700)); }
  f.hidden = true; await espera(300); Enlace.envia({ t: 'flash-fin', ats });
};

/* ---------- Móvil de meta ---------- */
const rel = new Nucleo.Relojes(); let metaOn = false, epH = '', runM = null, pings = 0, pend = [], cruces = [], rechazo;
let retirado = ''; // salida ya cerrada en esta pantalla
$('dist').innerHTML = DIST.map(d => `<button data-d="${d}">${d}</button>`).join('');
const pintaDist = () => $('dist').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.d === A.dist)); pintaDist();
$('dist').onclick = e => { const b = e.target.closest('button'); if (b) { A.dist = +b.dataset.d; guarda(); pintaDist(); ping(); } };
function conecta(c) {
  c = c.replace(/\D/g, ''); if (c.length !== 6) return $('mest').textContent = 'El código tiene 6 cifras.';
  if (hostOn) $('hcierra').click(); relFuera();
  metaOn = true; epH = ''; rel.vacia(); runM = null; pings = 0; $('mcod').value = c; despierta();
  Enlace.abre('meta', c, deSalida, (e, t) => { $('mest').textContent = t || 'Conectado. Ajustando relojes…'; if (e === 'abierta') { pings = 0; $('mdesc').hidden = true; $('mcone').hidden = false; } });
}
$('mcon').onclick = () => conecta($('mcod').value);
function ping() { if (metaOn) { const r = rel.mejor(ahora()); Enlace.envia({ t: 'ping', a: ahora(), dist: A.dist, err: r ? r.error : null, cam: camOn }); } }
(function late() { ping(); reenvia(); setTimeout(late, pings++ < 15 ? 180 : 1500); })();
function deSalida(m) {
  const d = ahora();
  if (m.t === 'pong') {
    if (m.ep !== epH) { epH = m.ep; rel.vacia(); }
    rel.apunta(m.a, m.b, m.c, d); const r = rel.mejor(d);
    if (r) $('mest').textContent = `Conectado. Relojes igualados a ±${Math.max(1, Math.round(r.error))} ms.`;
    nuevaRun(m.run);
  }
  if (m.t === 'run') nuevaRun(m.run);
  if (m.t === 'ok') { const c = pend.find(c => c.cid === m.cid); if (c && c.n === m.n) pend = pend.filter(x => x !== c); }
  if (m.t === 'aviso') avisa(m.txt);
  if (m.t === 'flash-ini') { luces = []; }
  if (m.t === 'flash-fin' && luces) {
    const r = rel.mejor(ahora()), x = r && luces.length > 20 ? Nucleo.retardoCamara(luces, m.ats.map(t => t - r.dif)) : null; luces = null;
    if (x) { A.retardo[tipoHora] = x.ms; guarda(); } meta.reinicia(); Enlace.envia({ t: 'flash-res', ms: x ? x.ms : null });
    avisa(x ? `Cámara ajustada: ${Math.round(x.ms)} ms de retraso.` : 'No he visto bien los destellos. Acércate a la pantalla del otro móvil y repite.');
  }
}
const FASES = { prep: 'Preparando la salida.', puestos: 'A sus puestos.', listos: 'Listos.', ya: 'Corriendo.', medido: 'Corriendo.', nula: 'Salida nula.', fallo: 'Salida parada.' };
function nuevaRun(r) { if (!r) return; if (!runM || runM.id !== r.id) { $('mtiempo').textContent = '0,00'; runM = { ...r }; } else Object.assign(runM, r); pintaMeta(); }
const enMarcha = () => runM && ['prep', 'puestos', 'listos'].includes(runM.fase);
const valido = c => { if (!runM || !runM.t0 || ['nula', 'fallo'].includes(runM.fase)) return null; const s = rel.aSalida(c.tl); if (!s) return null; const ms = s.t - runM.t0; return Nucleo.posible(c.dist, ms) ? ms : null; };
const cruceRun = () => cruces.find(c => !c.borra && valido(c) != null);
function pintaMeta() {
  const c = cruceRun(), f = runM && runM.fase;
  $('mfase').textContent = c ? `${c.dist} m${runM.reac != null ? ' · reacción ' + seg(runM.reac) : ''}` : f ? FASES[f] + (runM.reac != null && f !== 'nula' ? ' Reacción ' + seg(runM.reac) + '.' : '') : 'Esperando la salida.';
  if (c) $('mtiempo').textContent = cent(valido(c));
  $('mdar').textContent = enMarcha() ? 'Parar' : 'Dar la salida desde aquí'; $('mdar').classList.toggle('para', !!enMarcha());
}
(function corre() { if (metaOn && !$('p-meta').hidden && runM && runM.t0 && ['ya', 'medido'].includes(runM.fase) && !cruceRun()) { const s = rel.aSalida(ahora()); if (s && s.t > runM.t0 && s.t - runM.t0 < 60000) $('mtiempo').textContent = seg(s.t - runM.t0, 1); } requestAnimationFrame(corre); })();
$('mdar').onclick = () => { if (enMarcha()) Enlace.envia({ t: 'parar' }); else { Enlace.envia({ t: 'dar' }); clearTimeout(rechazo); } };
function reenvia() { for (const c of pend) { const s = rel.aSalida(c.tl); if (s) Enlace.envia({ t: 'cruce', cid: c.cid, n: c.n, h: s.t, dist: c.dist, borra: c.borra, run: c.run }); } }
function apunta(c) { c.n = (c.n || 0) + 1; if (!pend.includes(c)) pend.push(c); reenvia(); pintaMeta(); }
function cruza(tl, mano) {
  const c = { cid: nid(), tl, dist: A.dist, fotos: [], mano }; cruces.push(c); if (cruces.length > 6) cruces.shift();
  if (valido(c) == null && !(runM && runM.fase === 'ya')) c.suelto = true; // alguien pasa sin salida en marcha
  else c.run = runM.id;
  apunta(c); return c;
}
$('mmano').onclick = e => { cruza(horaEv(e), true); avisa('Marcado a mano. Tu propia reacción cuenta en el error: unas 2 décimas.'); };

/* Cámara */
const vid = $('vid'), tira = document.createElement('canvas'), tc = tira.getContext('2d', { willReadFrequently: true }); tira.width = 12; tira.height = 60;
let camOn = false, flujo, tipoHora = 'llega', luces = null, meta = new Nucleo.Meta(MSENS[A.msens]), anillo = [], libres = [], tf = [], revC = null, cogiendo = null;
segm('msens', [['alta', 'Poco cuerpo'], ['media', 'El tronco'], ['baja', 'Casi todo']], A.msens, v => { A.msens = v; meta.alto = MSENS[v]; });
$('mcam').onclick = async () => {
  if (camOn) { camOn = false; flujo.getTracks().forEach(t => t.stop()); $('marco').classList.add('no'); $('mbarra').hidden = true; $('mcam').textContent = 'Encender la cámara'; $('mcamt').textContent = ''; return; }
  try {
    const pide = () => navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 60 } } });
    try { flujo = await pide(); } catch (e) { if (!Enlace.enClaude) throw e; await permisosClaude('camera'); flujo = await pide(); }
  } catch (e) { return $('mcamt').textContent = 'No puedo usar la cámara. Ábrela en Safari o Chrome y acepta el permiso.'; }
  vid.srcObject = flujo; await vid.play().catch(() => {}); camOn = true; meta.reinicia(); tf = []; despierta();
  $('marco').classList.remove('no'); $('mbarra').hidden = false; $('mcam').textContent = 'Apagar la cámara'; sigue(); ping();
};
function sigue() { if (!camOn) return; if (vid.requestVideoFrameCallback) vid.requestVideoFrameCallback((n, i) => { try { foto(n, i); } finally { sigue(); } }); else requestAnimationFrame(n => { if (vid.currentTime !== sigue.u) { sigue.u = vid.currentTime; foto(n, {}); } sigue(); }); }
let nf = 0;
function foto(n, info) {
  const W = vid.videoWidth, H = vid.videoHeight; if (!W) return;
  const cap = info.captureTime, bien = cap > 0 && n - cap >= 0 && n - cap < 500; tipoHora = bien ? 'capta' : 'llega';
  const t0 = bien ? cap : n, t = t0 - (A.retardo[tipoHora] ?? (bien ? 0 : 45));
  const an = Math.max(4, W * .012); [.5, .08, .92].forEach((f, k) => tc.drawImage(vid, W * f - an / 2, 0, an, H, k * 4, 0, 4, 60));
  const p = tc.getImageData(0, 0, 12, 60).data, cols = [0, 1, 2].map(k => { const c = new Float32Array(60); for (let y = 0; y < 60; y++) { let s = 0; for (let x = 0; x < 4; x++) { const i = (y * 12 + k * 4 + x) * 4; s += p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11; } c[y] = s / 4; } return c; });
  if (luces) { luces.push({ t: t0, v: Nucleo.media([...cols[0]]) }); return; }
  // Guarda las últimas fotos para revisar el cruce
  const c = libres.pop() || document.createElement('canvas'), h = 360, w = Math.round(W / H * h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  c.getContext('2d').drawImage(vid, 0, 0, w, h); anillo.push({ t, c }); while (anillo.length > 24) libres.push(anillo.shift().c);
  const x = meta.foto(t, cols);
  if (x != null) { const cr = cruza(x); if (!cr.suelto || !metaOn) { cogiendo = { cr, hasta: t + 180 }; } }
  if (cogiendo && t >= cogiendo.hasta) {
    const cr = cogiendo.cr; cogiendo = null; cr.fotos = anillo.filter(f => f.t > cr.tl - 220); anillo = [];
    if (revC && revC !== cr) { revC.fotos.forEach(f => libres.push(f.c)); revC.fotos = []; }
    revisa(cr);
  }
  tf.push(n); if (tf.length > 60) tf.shift();
  if (++nf % 6 === 0) { $('mocu').style.width = Math.min(100, (meta.v || 0) * 100) + '%'; $('mumb').style.left = meta.alto * 100 + '%'; }
  if (nf % 30 === 0) { const fps = Math.round((tf.length - 1) / (tf[tf.length - 1] - tf[0]) * 1000); $('mcamt').textContent = `${fps} fotos por segundo${fps < 50 ? ': hay poca luz o el móvil no da más' : ''}. ${A.retardo[tipoHora] != null ? 'Retraso de la cámara ajustado.' : 'Falta ajustar el retraso de la cámara: apunta a la pantalla del otro móvil y pulsa allí «Ajustar la cámara de meta».'}`; }
}
/* Revisar el cruce: posición en fotos, con cuartos entre una y otra */
const enPos = (c, p) => { const i = Math.min(c.fotos.length - 1, Math.floor(p)), a = c.fotos[i], b = c.fotos[i + 1]; return b ? a.t + (b.t - a.t) * (p - i) : a.t; };
function revisa(c) {
  if (c.fotos.length < 2) return; revC = c; $('rev').hidden = false; $('fpos').max = c.fotos.length - 1;
  let i = c.fotos.findIndex(f => f.t > c.tl); if (i < 1) i = c.fotos.length - 1; const a = c.fotos[i - 1].t; c.pos0 = i - 1 + (c.tl - a) / (c.fotos[i].t - a);
  $('fpos').value = c.pos0; c.nt = c.tl; pintaFoto(+$('fpos').value, true);
}
function pintaFoto(p, igual) {
  const c = revC; if (!c || !c.fotos.length) return; const f = c.fotos[Math.min(c.fotos.length - 1, Math.round(p))], k = $('fcan'); k.width = f.c.width; k.height = f.c.height; k.getContext('2d').drawImage(f.c, 0, 0);
  c.nt = igual ? c.tl : enPos(c, p); const ms = valido({ ...c, tl: c.nt }); $('ftiem').textContent = ms != null ? cent(ms) + ' s' : 'Sin salida';
  const df = Math.round(c.nt - c.tl); $('fant').textContent = `Foto ${Math.round(p) + 1} de ${c.fotos.length}` + (df ? ` · ${df > 0 ? '+' : ''}${df} ms` : '');
}
$('fpos').oninput = e => pintaFoto(+e.target.value);
const mueve = d => { const e = $('fpos'); e.value = +e.value + d; pintaFoto(+e.value); }; $('fmenos').onclick = () => mueve(-.25); $('fmas').onclick = () => mueve(.25);
$('fok').onclick = () => { if (!revC) return; revC.tl = revC.nt; apunta(revC); avisa('Tiempo guardado.'); pintaFoto(+$('fpos').value, true); };
$('fno').onclick = () => { if (!revC) return; revC.borra = true; apunta(revC); $('rev').hidden = true; $('mtiempo').textContent = '0,00'; pintaMeta(); };

document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!J.hidden && A.juego === 'relevo') { $('jsal').click(); avisa('Parado: la pantalla se ha apagado o has cambiado de app.'); } para('Parada: la pantalla se ha apagado o has cambiado de app.'); return; } ep++; rel.vacia(); relC.vacia(); pings = 0; if (metaOn || hostOn || relOn || cuerpoOn) despierta(); });

/* ---------- Juegos ---------- */
const JUEGOS = [
  { id: 'limpia', n: 'Salida limpia', d: 'Siempre la pistola. La espera cambia un poco, como en carrera.' },
  { id: 'varias', n: 'Distintas salidas', d: 'Cambian el sonido y la espera, de 0,8 a 4 segundos.' },
  { id: 'pistola', n: 'Solo la pistola', d: 'Suenan otras cosas para engañarte. Responde solo al disparo.' },
  { id: 'luz', n: 'Pantalla verde', d: 'Sin sonido: sal cuando la pantalla cambie de color.' },
  { id: 'luces', n: 'Caza luces', d: 'Toca la luz que se enciende, de 10 segundos a un minuto. Verás si pierdes atención.' },
  { id: 'relevo', n: 'Salida del 4×100', d: 'Tu compañero viene corriendo. Arranca cuando pase por la marca del suelo.', c: 'relevo' },
  { id: 'schulte', n: 'Tabla de Schulte', d: 'Números desordenados. Tócalos en orden, del 1 al último.', c: 'orden' },
  { id: 'mezcla', n: 'Números y letras', d: 'Toca 1, A, 2, B, 3, C… Los colores cambian para despistarte.', c: 'orden' },
  { id: 'colores', n: 'Dos colores', d: 'Toca rojo 1, azul 1, rojo 2, azul 2… sin confundir el color.', c: 'orden' },
  { id: 'stroop', n: 'Tinta o palabra (Stroop)', d: 'Di el color de la tinta, no lo que pone. ROJO en azul es azul.', c: 'stroop' }];
const deConc = j => (JUEGOS.find(x => x.id === j) || {}).c;
const apart = j => { const c = deConc(j); return c === 'relevo' ? 'rel' : c ? 'con' : 'rea'; }, medAbs = v => Nucleo.media(v.map(Math.abs));
const claveR = j => j === 'relevo' ? A.rresp : j === 'luces' ? String(A.seg) : j === 'stroop' ? A.modo + A.tam : deConc(j) ? String(A.tam) : A.resp; // qué series se comparan entre sí
const MODO = { tocar: ['Tocar el color', 'Toca abajo el color de la tinta.'], voz: ['En voz alta', 'Di en voz alta el color de la tinta y toca «Bien» o «Fallo». Puede hacerlo otra persona.'] };
const RESP = { tocar: ['Tocar', 'Toca la pantalla en cuanto suene.'], soltar: ['Soltar', 'Deja el dedo apoyado, como la mano en la línea, y levántalo en cuanto suene.'], mover: ['Mover', 'Sujeta el móvil en la mano o en la cintura, quieto, y arranca en cuanto suene.'] };
const cita = (k, corta) => { const e = Estudios[k], u = 'https://doi.org/' + e[4]; return corta ? `<a href="${u}" target="_blank" rel="noopener">${e[0]}, ${e[1]}</a>` : `<li>${e[0]} (${e[1]}). ${e[2]}. <i>${e[3]}</i>. <a href="${u}" target="_blank" rel="noopener">doi.org/${e[4]}</a></li>`; };
$('blista').innerHTML = Object.keys(Estudios).sort((a, b) => Estudios[a][0].localeCompare(Estudios[b][0], 'es')).map(k => cita(k)).join('');
const ficha = j => { const f = Fichas[j]; return `<div class="ficha"><h3>Objetivo</h3><p>${f.obj}</p><h3>Para qué sirve</h3><p>${f.sirve}</p><h3>Qué dicen los estudios</h3><p>${f.dicen} (${f.ref.map(k => cita(k, true)).join('; ')})</p></div>`; };
const APART = { rea: 'Tiempo de reacción', con: 'Concentración', rel: 'Relevo 4×100' };
segm('japart', Object.entries(APART), apart(A.juego), v => { A.juego = { con: 'schulte', rel: 'relevo', rea: 'limpia' }[v]; pintaJuegos(); });
function pintaJuegos() {
  const ap = apart(A.juego); $('jtit').textContent = ap === 'rel' ? APART.rel : 'Juegos de ' + APART[ap].toLowerCase();
  $('jlista').innerHTML = JUEGOS.filter(j => apart(j.id) === ap).map(j => { const s = D.ent.filter(e => e.a === D.act && e.j === j.id && e.r === claveR(j.id)); const b = s.length ? j.id === 'luces' ? Math.max(...s.map(e => e.pts)) + ' luces' : j.c === 'relevo' ? '±' + seg(Math.min(...s.map(e => medAbs(e.ts)))) : j.c === 'orden' ? seg(Math.min(...s.map(e => e.pts)), 1) + ' s' : j.c ? seg(Math.min(...s.map(e => Nucleo.media(e.ts)))) : seg(Math.min(...s.flatMap(e => e.ts))) : ''; return `<button data-j="${j.id}" aria-pressed="${A.juego === j.id}"><b>${j.n}</b><span>${j.d}</span><em class="num">${b}</em></button>${A.juego === j.id ? ficha(j.id) : ''}`; }).join('');
  const con = deConc(A.juego); $('jresp').hidden = A.juego === 'luces' || !!con; $('jrel').hidden = con !== 'relevo'; $('jconc').hidden = !con || con === 'relevo'; if (con === 'relevo') pintaRelevo(); $('jdur').hidden = A.juego !== 'luces'; $('jvoz').hidden = con !== 'stroop'; $('jmt').textContent = MODO[A.modo][1]; $('jrt').textContent = RESP[A.resp][1];
}
$('jlista').onclick = e => { const b = e.target.closest('button'); if (b) { A.juego = b.dataset.j; guarda(); pintaJuegos(); } };
segm('jr', Object.entries(RESP).map(([k, v]) => [k, v[0]]), A.resp, v => { A.resp = v; pintaJuegos(); });
segm('jn', [[5, '5'], [10, '10'], [15, '15']], A.reps, v => A.reps = +v);
segm('jseg', [[10, '10 s'], [20, '20 s'], [30, '30 s'], [40, '40 s'], [50, '50 s'], [60, '1 min']], A.seg, v => { A.seg = +v; pintaJuegos(); });
segm('jtam', [[10, '10'], [20, '20'], [30, '30']], A.tam, v => { A.tam = +v; pintaJuegos(); });
segm('jmodo', Object.entries(MODO).map(([k, v]) => [k, v[0]]), A.modo, v => { A.modo = v; pintaJuegos(); });
let alTocar = null, alSoltar = null; const baraja = a => { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
let jv = 0, abajo = false, tResp = null, luzOn = null, toqueMal = 0;
const J = $('juego'), centro = (g, p = '') => $('jcent').innerHTML = `<div class="num">${g}</div><div>${p}</div>`;
J.onpointerdown = e => { if (e.target.id === 'jsal' || !e.isPrimary && e.pointerType) return; e.preventDefault(); if (alTocar) return alTocar(e.target, horaEv(e)); abajo = true; if (luzOn) { if (e.target === luzOn.el) { luzOn.fin(horaEv(e)); } else if (e.target.closest('#luces')) toqueMal++; return; } if (A.resp === 'tocar') tResp ??= horaEv(e); };
const sube = e => { if (alSoltar) return alSoltar(horaEv(e)); if (!abajo) return; abajo = false; if (A.resp === 'soltar') tResp ??= horaEv(e); }; addEventListener('pointerup', sube); addEventListener('pointercancel', sube);
J.oncontextmenu = e => e.preventDefault(); J.addEventListener('touchstart', e => { if (e.target.id !== 'jsal') e.preventDefault(); }, { passive: false });
$('jsal').onclick = () => { jv++; alTocar = alSoltar = null; J.hidden = true; Sonido.calla(); };
$('jugar').onclick = async () => {
  if (A.juego === 'relevo') return corre4x100();
  const v = ++jv, j = A.juego, dur = +A.seg, con = deConc(j), r = con ? claveR(j) : j === 'luces' ? 'tocar' : A.resp; Sonido.abre(); despierta();
  if (r === 'mover' && !await activaMov()) return avisa(SINMOV);
  J.hidden = false; J.className = ''; $('jprog').textContent = ''; $('jfin').hidden = true; $('jpie').textContent = '';
  const sigue = async ms => { const f = ahora() + ms; while (ahora() < f) { await espera(Math.min(12, Math.max(1, f - ahora()))); if (v !== jv) throw 0; } };
  const hasta = async fn => { while (!fn()) await sigue(12); };
  const oye = !con && j !== 'luces' && j !== 'luz', ts = [], reps = [], toques = []; let nulas = 0, pts = 0;
  if (con) {
    try { centro('Atento', con === 'stroop' ? 'El color de la tinta, no la palabra' : JUEGOS.find(x => x.id === j).d); J.className = con === 'stroop' ? 'neutro' : ''; await sigue(2600); $('jcent').style.display = 'block'; const f = await (con === 'orden' ? ordena(j, hasta) : stroop(hasta)); alTocar = null; $('jcent').style.display = ''; J.hidden = true; finConc(j, r, f); }
    catch (e) { alTocar = null; $('jcent').style.display = ''; if (e !== 0) { console.error(e); J.hidden = true; } }
    return;
  }
  try {
    const tec = () => `v${VERSION} · ${Sonido.datos()}`; // para saber qué pasa si alguien manda una captura
    const conSonido = async () => { // no se sigue hasta que el sonido funcione de verdad
      while (oye) {
        const va = await Sonido.asegura(); if (v !== jv) throw 0; if (va) return;
        let dado = false; J.className = ''; centro('Sin sonido', 'Toca la pantalla para activarlo.'); alTocar = () => { Sonido.reabre(); dado = true; }; await hasta(() => dado); alTocar = null; abajo = false;
      }
    };
    await conSonido(); centro('Atento', j === 'luces' ? 'Toca la luz amarilla' : j === 'luz' ? 'Responde cuando la pantalla cambie de color' : RESP[r][1]); await sigue(oye ? 1500 : 1800);
    if (oye) { centro('Así suena', '¿No oyes el disparo? Quita el modo silencio y sube el volumen.'); await sigue(300); Sonido.suena('tiro'); await sigue(2300); }
    if (j === 'luces') {
      $('jcent').style.display = 'block'; $('jcent').innerHTML = '<div id="luces">' + '<i></i>'.repeat(9) + '</div>'; const is = [...$('luces').children]; let k = -1; toqueMal = 0; const ini = ahora(), fin = ini + dur * 1000;
      while (ahora() < fin) {
        let n; do n = Math.floor(Math.random() * 9); while (n === k); k = n; await sigue(azar(120, 450)); let t = null; const el = is[k];
        const a = await new Promise(f => requestAnimationFrame(f)); el.className = 'on'; luzOn = { el, fin: x => t ??= x };
        await hasta(() => t != null || ahora() > fin); luzOn = { el: null, fin() {} }; el.className = ''; if (t != null) { ts.push(Math.max(1, t - a - 16)); toques.push({ t: (a - ini) / 1000, r: ts[ts.length - 1] }); pts++; } $('jprog').textContent = `${pts} luces · ${Math.max(0, Math.ceil((fin - ahora()) / 1000))} s`;
      }
      nulas = toqueMal;
    } else {
      let lista = Array(+A.reps).fill(1); if (j === 'pistola') { lista = [...lista, ...Array(Math.ceil(A.reps / 2)).fill(0)].sort(() => Math.random() - .5); }
      for (let i = 0; i < lista.length; i++) {
        $('jprog').textContent = `${i + 1} de ${lista.length}`; $('jpie').textContent = ''; await conSonido(); J.className = '';
        if (r === 'soltar' && !abajo) { centro('Apoya', 'Pon el dedo y no lo levantes'); await hasta(() => abajo); }
        let b = null; if (r === 'mover') { centro('Quieto', ''); await hasta(() => { const w = ult(450); if (w.length < 8) return false; const x = Nucleo.base(w); return x.ruido < .5 && (b = x); }); }
        J.className = 'toca'; tResp = null; centro('Listos'); if (oye) Sonido.suena('listos');
        const tl = ahora(), w = j === 'varias' ? azar(800, 4000) + 400 : azar(1300, 2500); let pronto = false;
        while (ahora() - tl < w) { await sigue(10); if (r === 'mover' && ahora() - tl > 700) { const m = ult(60); if (m.length > 1 && m.every(s => Nucleo.dist(s, b) > 2.5)) tResp = ahora(); } if (tResp != null) { pronto = true; break; } }
        let txt, mal = '';
        if (pronto) mal = 'Antes'; else {
          let t0; if (j === 'luz') { t0 = await new Promise(f => requestAnimationFrame(f)) + 16; J.className = 'ya'; centro('¡Ya!'); }
          else { const son = !lista[i] ? ['palmada', 'silbato', 'bocina'][Math.floor(Math.random() * 3)] : j === 'varias' ? ['tiro', 'pitido', 'palmada', 'silbato', 'bocina'][Math.floor(Math.random() * 5)] : 'tiro'; t0 = Sonido.suena(son, .03); }
          let t = null;
          if (r === 'mover') { await sigue(1100); const x = Nucleo.detectaSalida(mov, t0, { umbral: 2.5, altavoz: .8, max: 1000 }); t = x.reaccion ?? null; }
          else { const f = ahora() + 1200; while (tResp == null && ahora() < f) await sigue(8); t = tResp != null ? tResp - t0 : null; }
          if (oye) { await sigue(Math.max(0, t0 + 220 - ahora())); if (!Sonido.haSonado()) { J.className = ''; centro('No ha sonado', 'Esta no cuenta. La repetimos.'); $('jpie').textContent = tec(); await sigue(1600); i--; continue; } }
          if (!lista[i]) { if (t != null) mal = 'No era'; else txt = 'Bien'; }
          else if (t == null) mal = 'Tarde'; else if (t < 100) mal = 'Antes'; else { ts.push(t); txt = seg(t); reps.push({ y: t }); }
        }
        if (mal) { nulas++; reps.push({ y: null, mal: mal === 'Antes' ? 'nula' : mal === 'Tarde' ? 'tarde' : 'no era' }); if (oye && mal === 'Tarde') $('jpie').textContent = tec(); J.className = 'falla'; centro(mal, mal === 'Antes' ? 'Salida nula' : mal === 'No era' ? 'Solo vale la pistola' : oye ? 'No he visto respuesta. ¿Has oído el disparo?' : 'No he visto respuesta'); }
        else { J.className = 'ya'; centro(txt, txt === 'Bien' ? 'No era la pistola' : 'segundos'); }
        await sigue(1300);
      }
    }
  } catch (e) { luzOn = null; $('jcent').style.display = ''; if (e !== 0) { console.error(e); J.hidden = true; } return; }
  luzOn = null; $('jcent').style.display = ''; J.hidden = true; if (j === 'luces') finLuces(dur, ts, nulas, pts, toques); else finJuego(j, r, ts, nulas, pts, reps);
};
/* Concentración: tablas en orden y Stroop */
const FICHAS = ['#ffffff', '#ffd43a', '#7fd6a0', '#9cc3ff', '#ffa99c'];
async function ordena(j, hasta) {
  const n = +A.tam, col = n === 10 ? 2 : n === 20 ? 4 : 5; let orden;
  if (j === 'schulte') orden = Array.from({ length: n }, (_, i) => ({ t: String(i + 1) }));
  else orden = Array.from({ length: n }, (_, i) => { const k = i >> 1; return j === 'mezcla' ? { t: i % 2 ? String.fromCharCode(65 + k) : String(k + 1) } : { t: String(k + 1), c: i % 2 ? '#2458c9' : '#c81e26', q: i % 2 ? 'azul ' : 'rojo ' }; });
  $('jcent').innerHTML = `<div id="tabla" style="grid-template-columns:repeat(${col},minmax(0,1fr));grid-auto-rows:minmax(0,1fr)">${baraja(orden.map((o, i) => ({ ...o, i }))).map(o => `<i data-i="${o.i}"${o.c ? ` style="background:${o.c};color:#fff"` : ''}>${o.t}</i>`).join('')}</div>`;
  const cs = [...$('tabla').children], pinta = () => { if (j === 'mezcla') cs.forEach(c => c.style.background = FICHAS[Math.floor(Math.random() * FICHAS.length)]); }; pinta();
  const ini = await new Promise(f => requestAnimationFrame(f)), ts = []; let k = 0, fallos = 0, ant = ini;
  alTocar = (el, t) => {
    if (k >= n || el.dataset.i == null) return; const bien = +el.dataset.i === k;
    el.className = ''; el.offsetWidth; el.className = bien ? 'si' : 'no'; setTimeout(() => el.className = '', 220);
    if (!bien) { fallos++; $('jpie').textContent = 'Toca: ' + (orden[k].q || '') + orden[k].t; return; }
    $('jpie').textContent = ''; ts.push(Math.max(1, t - ant)); ant = t; k++; pinta();
  };
  await hasta(() => { $('jprog').textContent = `${seg(Math.max(0, ahora() - ini), 1)} s · fallos ${fallos}`; return k >= n; });
  return { ts, fallos, pts: Math.round(ant - ini) };
}
const TINTAS = [['Rojo', '#ff4b3e'], ['Azul', '#4d8dff'], ['Verde', '#2fc25b'], ['Amarillo', '#ffd43a']];
async function stroop(hasta) {
  const n = +A.tam, voz = A.modo === 'voz', ts = [], igual = [], dist = []; let fallos = 0, prev = -1;
  const lista = baraja(Array.from({ length: n }, (_, i) => i < Math.round(n / 3))); // un tercio coincide, para comparar
  $('jcent').innerHTML = `<div id="stroop"><div id="palabra" class="num"></div><div id="botones">${voz ? '<i data-r="si" style="background:#fff">Bien</i><i data-r="no" style="background:#8a8a8a">Fallo</i>' : TINTAS.map((c, i) => `<i data-r="${i}" aria-label="${c[0]}" style="background:${c[1]}"></i>`).join('')}</div></div>`;
  for (let i = 0; i < n; i++) {
    $('jprog').textContent = `${i + 1} de ${n} · fallos ${fallos}`; let tinta; do tinta = Math.floor(Math.random() * 4); while (tinta === prev); prev = tinta;
    const pal = lista[i] ? tinta : (tinta + 1 + Math.floor(Math.random() * 3)) % 4; let r = null, tr;
    const t0 = await new Promise(f => requestAnimationFrame(f)) + 16; $('palabra').textContent = TINTAS[pal][0].toUpperCase(); $('palabra').style.color = TINTAS[tinta][1]; $('palabra').dataset.t = tinta;
    alTocar = (el, t) => { if (r == null && el.dataset.r != null && t > t0 + 80) { r = el.dataset.r; tr = t; } };
    await hasta(() => r != null); alTocar = () => {}; const bien = voz ? r === 'si' : +r === tinta, t = tr - t0;
    if (bien) { ts.push(t); (lista[i] ? igual : dist).push(t); $('jpie').textContent = ''; } else { fallos++; $('jpie').textContent = 'Era ' + TINTAS[tinta][0].toLowerCase(); }
    $('palabra').textContent = ''; const f = ahora() + 350; await hasta(() => ahora() > f);
  }
  return { ts, fallos, igual, dist, pts: igual.length && dist.length ? Math.round(Nucleo.media(dist) - Nucleo.media(igual)) : 0 };
}
/* Ranking de grupo: una serie cuenta si está completa y limpia */
function aRanking(j, r, v, vale, falta) {
  const el = $('jfr'); el.textContent = ''; if (!Grupo.dentro || (j === 'stroop' && !r.startsWith('tocar'))) return; // en voz alta lo juzga otra persona: no cuenta
  if (!vale) { el.textContent = 'Esta serie no cuenta para el ranking' + (falta ? `: solo ${falta}.` : '.'); return; }
  Grupo.marca(`s|${j}|${r}`, v, el);
}
function finConc(j, r, x) {
  const orden = deConc(j) === 'orden', s = v => v.length ? seg(Nucleo.media(v)) : '—', caj = [];
  $('jfin').hidden = false; $('jft').textContent = JUEGOS.find(q => q.id === j).n; $('gjuego').style.display = '';
  if (x.ts.length) { D.ent.push({ id: nid(), a: D.act, f: Date.now(), j, r, ts: x.ts.map(Math.round), nulas: x.fallos, pts: x.pts }); guarda(); }
  aRanking(j, r, orden ? x.pts : Nucleo.media(x.ts), x.ts.length >= 10 && (orden || x.fallos <= x.ts.length * .1), 'con un 10 % de fallos como mucho');
  if (orden) {
    caj.push(['Tiempo total', seg(x.pts, 1) + ' s'], ['Media por toque', s(x.ts)], ['Toque más lento', seg(Math.max(...x.ts))], ['Fallos', x.fallos]);
    const g = []; for (let i = 0; i < x.ts.length; i += 5) g.push({ x: `${i + 1} a ${i + 5}`, y: x.ts.slice(i, i + 5).reduce((a, b) => a + b, 0) });
    barras('gjuego', g, y => seg(y, 1)); $('jfx').textContent = 'Segundos en cada cinco toques.';
  } else {
    const hay = x.igual.length && x.dist.length; caj.push(['Media', s(x.ts)], ['Fallos', x.fallos], ['Lo que te frena la palabra', hay ? (x.pts > 0 ? '+' : x.pts < 0 ? '−' : '') + seg(Math.abs(x.pts)) : '—']);
    barras('gjuego', [{ x: 'Palabra = tinta', y: x.igual.length ? Nucleo.media(x.igual) : null, mal: '—' }, { x: 'Palabra ≠ tinta', y: x.dist.length ? Nucleo.media(x.dist) : null, mal: '—' }], seg); $('jfx').textContent = 'Media en segundos de las respuestas correctas.';
  }
  $('jfn').innerHTML = caj.map(([a, b]) => `<div><small>${a}</small><b class="num">${b}</b></div>`).join(''); pintaJuegos(); $('jfin').scrollIntoView({ block: 'start' });
}
function finLuces(dur, ts, fuera, pts, toques) {
  const x = Nucleo.atencion(toques, dur), hay = x.inicio != null, dif = hay ? Math.round(x.final - x.inicio) : 0;
  $('jfin').hidden = false; $('jft').textContent = 'Caza luces · ' + (dur === 60 ? '1 min' : dur + ' s');
  if (ts.length) { D.ent.push({ id: nid(), a: D.act, f: Date.now(), j: 'luces', r: String(dur), ts: ts.map(Math.round), nulas: fuera, pts }); guarda(); }
  aRanking('luces', String(dur), pts - fuera, pts > fuera, '');
  $('jfn').innerHTML = [['Al principio', hay ? seg(x.inicio) : '—'], ['Al final', hay ? seg(x.final) : '—'], ['Media', ts.length ? seg(Nucleo.media(ts)) : '—'], ['Luces', pts], ['Toques fuera', fuera]].map(([a, b]) => `<div><small>${a}</small><b class="num">${b}</b></div>`).join('');
  const g = x.tramos.filter(t => t.r != null), i = g.findIndex(t => t.de === x.baja); $('gjuego').style.display = '';
  linea('gjuego', g.map(t => ({ x: t.a + ' s', y: t.r })), seg, 'Sin toques que enseñar.', hay ? { y: x.inicio, i: x.baja != null ? i : -1 } : null);
  $('jfx').textContent = !hay ? 'Hacen falta más toques para ver la evolución.' : (x.baja != null ? `Tu atención empieza a bajar hacia el segundo ${x.baja}: pasas de ${seg(x.inicio)} a ${seg(x.final)}. ` : dif >= 30 ? `Acabas ${seg(dif)} s más lento, pero sin un momento claro de bajada. ` : 'Mantienes la atención hasta el final. ') + 'Cada punto es la media de esos segundos y la línea azul, tu ritmo del principio. En una sola serie es orientativo: mira si se repite.';
  pintaJuegos(); $('jfin').scrollIntoView({ block: 'start' });
}
function finJuego(j, r, ts, nulas, pts, reps) {
  const n = JUEGOS.find(x => x.id === j).n; $('jfin').hidden = false; $('jft').textContent = n;
  if (ts.length) { D.ent.push({ id: nid(), a: D.act, f: Date.now(), j, r, ts: ts.map(Math.round), nulas, pts }); guarda(); }
  aRanking(j, r, Nucleo.media(ts), ts.length >= 5 && !nulas, 'sin fallos');
  $('jfn').innerHTML = (ts.length ? [['Media', seg(Nucleo.media(ts))], ['Mejor', seg(Math.min(...ts))]] : []).concat([['Entre la mejor y la peor', ts.length ? seg(Math.max(...ts) - Math.min(...ts)) : '—'], ['Fallos', nulas]]).map(([a, b]) => `<div><small>${a}</small><b class="num">${b}</b></div>`).join('');
  $('gjuego').style.display = ''; barras('gjuego', reps.slice(-15).map((p, i) => ({ ...p, x: Math.max(0, reps.length - 15) + i + 1 })), y => y >= 0 && reps.length > 8 && innerWidth < 600 ? Math.round(y) : seg(y));
  $('jfx').textContent = reps.length > 8 && innerWidth < 600 ? 'En milésimas de segundo.' : 'En segundos.'; pintaJuegos(); $('jfin').scrollIntoView({ block: 'start' });
}

/* ---------- Relevo 4×100 ---------- */
const RRESP = { tocar: ['Tocar', 'Toca la pantalla cuando el compañero esté justo encima de la marca.'], soltar: ['Soltar', 'Deja el dedo apoyado y levántalo cuando esté justo encima de la marca.'], mover: ['Mover este móvil', 'Con el móvil en la mano, mira la pantalla y arranca de verdad cuando esté encima de la marca.'], otro: ['Con otro móvil', 'Arranca de verdad mirando una pantalla fija, con el otro móvil en la cintura.'] };
const RVISTA = { sitio: ['Desde tu sitio', 'Le ves venir de frente, como cuando esperas en la zona. La marca está en tu calle.'], lado: ['Desde la marca', 'Le ves pasar de lado, como si estuvieras de pie junto a la marca. Es más fácil: va bien para empezar. Aquí los metros hasta la marca no cambian lo que ves.'], fuera: ['Desde fuera', 'Te ves a ti, en tu calle, y a tu compañero llegando por detrás. La cámara está en alto, delante de ti.'] };
const RCAMB = { 1: ['1.º, en curva', 'Primer cambio: tu compañero llega por la curva. Cada calle de fuera espera más de 4 m por delante de la de dentro.'], 2: ['2.º, en recta', 'Segundo cambio: tu compañero llega por la recta. Cada calle de fuera espera casi 4 m por delante de la de dentro.'], 3: ['3.º, en curva', 'Tercer cambio: tu compañero llega por la segunda curva. Cada calle de fuera espera solo 1 m por delante de la de dentro.'] };
const RNUM = { 1: ['Solo el tuyo', 'Solo corre tu compañero.'], 3: ['3 equipos', 'Dos equipos más, para despistarte.'], 5: ['5 equipos', 'Cuatro equipos más. Es lo más parecido a una final.'] };
const RSENS = { alta: 2.5, media: 4, baja: 6.5 };
const coma = (n, d) => n.toFixed(d).replace('.', ','), cmTxt = n => Math.round(Math.abs(n)) + ' cm';
segm('rvista', Object.entries(RVISTA).map(([k, v]) => [k, v[0]]), A.rvista, v => { A.rvista = v; pintaRelevo(); });
$('req').innerHTML = Object.entries(Corredor.EQUIPOS).map(([k, e]) => `<option value="${k}">${e.n}</option>`).join(''); if (!Corredor.EQUIPOS[A.req]) A.req = 'ESP'; $('req').value = A.req; $('req').onchange = e => { A.req = e.target.value; sincCorr(); guarda(); pintaRelevo(); };
/* Personalizar al compañero */
let verCara = false;
// Corredores guardados: { id, n, fig, eq, v: m/s, m: metros hasta la marca }. Lo que se cambia se guarda en el elegido (A.rc); sin elegido, es uno sin nombre.
if (!Array.isArray(D.corr)) D.corr = [];
const corr = () => D.corr.find(c => c.id === A.rc);
const sincCorr = () => { const c = corr(); if (c) { c.fig = A.rfig; c.eq = A.req; c.v = +A.rv; c.m = +A.rm; } };
const quien = () => corr() ? corr().n : 'tu ' + comp();
const comp = () => A.rfig.cuerpo === 'm' ? 'compañera' : 'compañero', elComp = (el = 'El ', la = 'La ') => corr() ? corr().n : (A.rfig.cuerpo === 'm' ? la : el) + comp();
function pintaFig() {
  const R = Corredor.RASGOS; A.rfig = Corredor.figura(A.rfig);
  segm('fvista', [['no', 'Cuerpo entero'], ['si', 'Cara']], verCara ? 'si' : 'no', v => { verCara = v === 'si'; pintaRelevo(); });
  segm('fcuerpo', Object.entries(R.cuerpo), A.rfig.cuerpo, v => ponFig('cuerpo', v));
  for (const k of ['piel', 'color', 'ojos']) { const d = $('f' + k); d.innerHTML = Object.entries(R[k]).map(([v, [n, c]]) => `<button data-f="${k}" data-x="${v}" aria-label="${n}" title="${n}" aria-pressed="${A.rfig[k] === v}" style="--c:${c}"></button>`).join(''); $('fn' + k).textContent = R[k][A.rfig[k]][0]; }
  for (const k of ['pelo', 'cara', 'nariz', 'barba', 'extra']) { const d = $('f' + k); d.innerHTML = Object.entries(R[k]).map(([v, n]) => `<option value="${v}">${n}</option>`).join(''); d.value = A.rfig[k]; d.onchange = () => ponFig(k, d.value); }
  $('reqc').textContent = `Camiseta de ${quien()}`; $('fazar').textContent = 'Al azar';
}
function ponFig(k, v) { A.rfig = { ...A.rfig, [k]: v }; if (['ojos', 'cara', 'nariz', 'barba'].includes(k)) verCara = true; if (k === 'cuerpo') verCara = false; sincCorr(); guarda(); const f = document.activeElement, q = f && f.dataset && f.dataset.f ? `[data-f=${f.dataset.f}][data-x=${f.dataset.x}]` : null; pintaFig(); if (q) $('jrel').querySelector(q)?.focus({ preventScroll: true }); pintaRelevo(); }
$('jrel').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) ponFig(b.dataset.f, b.dataset.x); });
$('fazar').onclick = () => { const f = {}; for (const [k, o] of Object.entries(Corredor.RASGOS)) { const c = Object.keys(o); f[k] = c[Math.floor(Math.random() * c.length)]; } if (f.cuerpo === 'm') f.barba = 'no'; A.rfig = f; A.rc = ''; guarda(); pintaFig(); pintaCorr(); pintaRelevo(); }; // no toca los guardados
function pintaCorr() {
  const c = corr(); if (!c) A.rc = ''; delete $('kborra').dataset.s; $('kborra').textContent = 'Borrar corredor';
  $('klista').innerHTML = D.corr.map(x => `<button data-c="${esc(x.id)}" aria-pressed="${x.id === A.rc}"><canvas></canvas><span>${esc(x.n)}</span><small></small></button>`).join('') + (D.corr.length ? `<button data-c="" aria-pressed="${!c}"><b aria-hidden="true">+</b><span>${c ? 'Nuevo' : 'Sin guardar'}</span></button>` : '');
  $('knada').hidden = !!D.corr.length; $('kact').hidden = !c; $('knomt').textContent = c ? 'Nombre' : 'Guárdalo con un nombre'; $('knom').value = c ? c.n : ''; $('kok').textContent = c ? 'Cambiar nombre' : 'Guardar';
  if (c) $('kauto').textContent = `Los cambios se guardan solos en ${c.n}.`; dibujaCorr();
}
function dibujaCorr() { $('kvel').textContent = `Velocidad de ${quien()}`; $('kvm').hidden = !corr(); if (corr()) $('kvm').textContent = `La velocidad y la marca se guardan solas en ${corr().n}.`;
  for (const b of $('klista').querySelectorAll('button')) { const x = D.corr.find(c => c.id === b.dataset.c), k = b.querySelector('canvas'); if (x) b.querySelector('small').textContent = x.v ? `${coma(x.v, x.v * 10 % 1 ? 2 : 1)} m/s\n${coma(x.m, x.m % 1 ? 2 : 0)} m` : ''; if (x && k.clientWidth) Relevo.escena(...lienzo(k), { vista: 'cara', lado: 'izq', marca: 3.4, v: 10, s: 0, hay: true, eq: x.eq, fig: x.fig }); } }
$('klista').onclick = e => {
  const b = e.target.closest('[data-c]'); if (!b) return; A.rc = b.dataset.c; const c = corr();
  if (c) { A.rfig = Corredor.figura(c.fig); A.req = Corredor.EQUIPOS[c.eq] ? c.eq : 'ESP'; $('req').value = A.req; if (c.v >= 4 && c.v <= 13) A.rv = c.v; if (c.m >= 3 && c.m <= 30) A.rm = c.m; sincCorr(); }
  guarda(); pintaFig(); pintaCorr(); pintaRelevo(); $('klista').querySelector(`[data-c="${A.rc}"]`)?.focus({ preventScroll: true }); if (!c) $('fig').scrollIntoView();
};
$('kform').onsubmit = e => {
  e.preventDefault(); const n = $('knom').value.trim().replace(/\s+/g, ' '); if (!n) return avisa('Escribe un nombre.');
  if (D.corr.some(x => x.id !== A.rc && x.n.toLocaleLowerCase('es') === n.toLocaleLowerCase('es'))) return avisa(`Ya hay un corredor que se llama ${n}.`);
  const c = corr(); if (c) c.n = n; else { A.rc = nid(); D.corr.push({ id: A.rc, n, fig: A.rfig, eq: A.req, v: +A.rv, m: +A.rm }); }
  guarda(); $('knom').blur(); pintaFig(); pintaCorr(); pintaRelevo(); avisa(c ? 'Nombre cambiado.' : `${n} ya está guardado.`);
};
$('kborra').onclick = e => dosToques(e.currentTarget, () => { D.corr = D.corr.filter(x => x.id !== A.rc); A.rc = ''; guarda(); pintaFig(); pintaCorr(); pintaRelevo(); });
pintaFig(); pintaCorr();
segm('rcamb', Object.entries(RCAMB).map(([k, v]) => [k, v[0]]), A.rcamb, v => { A.rcamb = v; pintaRelevo(); });
segm('requi', Object.entries(RNUM).map(([k, v]) => [k, v[0]]), A.rnum, v => { A.rnum = v; pintaRelevo(); });
/* Los demás equipos: selección y rasgos al azar, distintos del tuyo */
function rasgosAzar(cuerpo) { const f = {}; for (const [k, o] of Object.entries(Corredor.RASGOS)) { const c = Object.keys(o); f[k] = c[Math.floor(Math.random() * c.length)]; } f.cuerpo = cuerpo; if (cuerpo === 'm') f.barba = 'no'; return f; }
function equipos() { const L = Object.keys(Corredor.EQUIPOS).filter(k => k !== A.req), c = Corredor.figura(A.rfig).cuerpo; return Array.from({ length: +A.rnum - 1 }, () => ({ eq: L.splice(Math.floor(Math.random() * L.length), 1)[0], fig: rasgosAzar(c), fig2: rasgosAzar(c) })); }
const YO = () => ({ ...Corredor.DE_SALIDA, cuerpo: Corredor.figura(A.rfig).cuerpo, pelo: Corredor.figura(A.rfig).cuerpo === 'm' ? 'coleta' : 'corto' });
let muestra = [], muestraDe = '';
segm('rlado', [['izq', 'Izquierda'], ['der', 'Derecha']], A.rlado, v => { A.rlado = v; pintaRelevo(); });
segm('rresp', Object.entries(RRESP).map(([k, v]) => [k, v[0]]), A.rresp, v => { A.rresp = v; if ((v === 'mover' || v === 'otro') && +A.rdesc < 10) $('rdesc').value = A.rdesc = '10'; pintaJuegos(); });
segm('rsens', [['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']], A.rsens, v => { A.rsens = v; arr.u = RSENS[v]; });
segm('rn', [[5, '5'], [10, '10'], [15, '15']], A.rn, v => A.rn = +v);
for (const [i, k] of [['rdesc', 'rdesc'], ['rvoz', 'rvoz']]) { $(i).value = A[k]; $(i).onchange = () => { A[k] = $(i).value; guarda(); }; }
const ponV = n => { if (isFinite(n)) A.rv = Math.round(Math.max(4, Math.min(13, n)) * 100) / 100; else avisa('Escribe un número, por ejemplo 9,5.'); sincCorr(); guarda(); pintaRelevo(); };
const ponM = n => { if (isFinite(n)) A.rm = Math.round(Math.max(3, Math.min(30, n)) * 100) / 100; else avisa('Escribe un número, por ejemplo 7,5.'); sincCorr(); guarda(); pintaRelevo(); };
const leeN = i => { const x = $(i).value.trim().replace(',', '.'); return x === '' ? NaN : +x; };
$('rv').onchange = () => ponV(leeN('rv')); $('rt').onchange = () => { const t = leeN('rt'); ponV(t > 0 ? 10 / t : NaN); }; $('rm').onchange = () => ponM(leeN('rm'));
$('jrel').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v) ponV(Math.round((A.rv + .1 * b.dataset.v) * 10) / 10); if (b.dataset.m) ponM(A.rm + .25 * b.dataset.m); });
function lienzo(c) { const W = c.clientWidth, H = c.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(W * k) || c.height !== Math.round(H * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); } const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); return [g, W, H]; }
function pintaRelevo() {
  const v = +A.rv; $('rv').value = coma(v, v * 10 % 1 ? 2 : 1); $('rt').value = coma(10 / v, 2); $('rm').value = coma(+A.rm, 2);
  $('rkm').textContent = `${coma(v * 3.6, 1)} km/h. Cada 0,01 s de error son ${Math.round(v)} cm.`; $('rkm2').textContent = `De 3 a 30 m.${+A.rm > 15 ? ' A más de 15 m es muy difícil acertar: unos centímetros casi no se notan en la pantalla.' : ''}`; $('rvt').textContent = RVISTA[A.rvista][1]; $('rrt').textContent = RRESP[A.rresp][1];
  $('rotro').hidden = A.rresp !== 'otro'; $('rsensc').hidden = A.rresp !== 'otro' && A.rresp !== 'mover';
  $('rcbt').textContent = RCAMB[A.rcamb][1]; const total = +A.rnum; $('rnt').textContent = RNUM[A.rnum][1] + (total > 1 ? ` Unos pasan antes que el tuyo y otros después: mira solo tu raya, la amarilla.${A.rvista === 'lado' ? ' En esta vista corren todos al otro lado, para que no te tapen.' : ''}` : '');
  const de = [A.rnum, A.req, Corredor.figura(A.rfig).cuerpo].join(); if (de !== muestraDe) { muestraDe = de; muestra = equipos(); }
  const otros = Relevo.rivales(total, { v, marca: +A.rm, vista: A.rvista, lado: A.rlado }, (a, b) => (a + b) / 2).map((r, i) => ({ ...r, ...muestra[i], s: [-4.2, -1.6, -5.4, -2.4][i] }));
  dibujaCorr(); if ($('rprev').clientWidth) Relevo.escena(...lienzo($('rprev')), { cambio: +A.rcamb, vista: A.rvista, lado: A.rlado, marca: +A.rm, v, s: -3, hay: true, eq: A.req, fig: A.rfig, yo: YO(), otros }), Relevo.escena(...lienzo($('reqv')), { vista: verCara ? 'cara' : 'sitio', lado: 'izq', marca: 3.4, v: 10, s: 0, hay: true, eq: A.req, fig: A.rfig });
}

/* El móvil que enseña al compañero espera al del cuerpo */
const arr = new Nucleo.Arranque(RSENS[A.rsens]); let relOn = false, cuerpo = null, movs = [];
function relFuera() { if (relOn) { relOn = false; cuerpo = null; Enlace.cierra(); $('rcon').hidden = true; $('rabre').hidden = false; } }
function abreRel() {
  if (hostOn) $('hcierra').click(); if (metaOn) { metaOn = false; $('mdesc').hidden = false; $('mcone').hidden = true; $('mest').textContent = ''; }
  const c = String(Math.floor(azar(100000, 999999))); relOn = true; cuerpo = null; movs = []; despierta(); $('rabre').hidden = true; $('rcon').hidden = false; $('rcod').textContent = c;
  if (Enlace.enClaude) $('rqr').hidden = true; else { const q = qrcode(0, 'M'); q.addData(location.href.split('#')[0] + '#cuerpo-' + c); q.make(); $('rqr').innerHTML = q.createSvgTag({ scalable: true, margin: 0 }); $('rqr').firstChild.style = 'width:170px;height:170px;background:#fff;padding:8px;border-radius:8px;display:block'; }
  Enlace.abre('salida', c, m => {
    const b = ahora(); if (!relOn) return; if (m.t === 'codigo-usado') return abreRel();
    if (m.t === 'cping') { cuerpo = { de: m.de, v: b, on: !!m.on, q: +m.q || 0, err: m.err }; Enlace.envia({ t: 'pong', para: m.de, a: m.a, b, c: ahora(), ep: epoca + ep, u: RSENS[A.rsens] }); }
    if (m.t === 'arranque' && typeof m.h === 'number' && isFinite(m.h)) { Enlace.envia({ t: 'ok', para: m.de, n: m.n }); if (!movs.some(x => x.n === m.n && x.de === m.de)) movs.push({ n: m.n, de: m.de, h: m.h }); if (movs.length > 50) movs.shift(); }
  }, (e, t) => { if (!cuerpo) $('rest').textContent = t || 'Esperando al otro móvil…'; });
}
$('rabre').onclick = abreRel;
const hayCuerpo = () => cuerpo && ahora() - cuerpo.v < 2500;
setInterval(() => { if (relOn && cuerpo) $('rest').textContent = !hayCuerpo() ? 'Sin señal del móvil del cuerpo.' : !cuerpo.on ? 'Conectado. Pulsa «Activar el movimiento» en el otro móvil.' : cuerpo.err == null ? 'Conectado. Ajustando relojes…' : `Listo. Relojes igualados a ±${Math.max(1, Math.round(cuerpo.err))} ms.`; }, 500);

/* El móvil del cuerpo: nota el arranque y manda la hora, en el reloj del otro */
const relC = new Nucleo.Relojes(), arrC = new Nucleo.Arranque(); let cuerpoOn = false, cMov = false, epC = '', nC = 0, cola = [], leido = 0, tC, eC = '';
const nuevas = () => { const r = mov.filter(s => s.t > leido); if (r.length) leido = r[r.length - 1].t; return r; };
function abreCuerpo(c) {
  c = c.replace(/\D/g, ''); if (c.length !== 6) return avisa('El código tiene 6 cifras.'); if (hostOn) $('hcierra').click(); metaOn = false; relFuera();
  cuerpoOn = true; cMov = false; epC = ''; nC = 0; cola = []; relC.vacia(); $('cuerpo').hidden = false; $('cact').hidden = false; $('cnum').textContent = ''; $('cest').textContent = 'Conectando…'; let k = 0;
  Enlace.abre('meta', c, m => {
    const d = ahora(); if (m.t === 'ok') cola = cola.filter(x => x.n !== m.n);
    if (m.t === 'pong') { if (m.ep !== epC) { epC = m.ep; relC.vacia(); } relC.apunta(m.a, m.b, m.c, d); if (m.u > 0) arrC.u = m.u; }
  }, (e, t) => { eC = e; k = 0; $('cest').textContent = (t || 'Conectado.').replace('el móvil de los tacos', 'la pantalla'); });
  clearTimeout(tC); (function late() {
    if (!cuerpoOn) return; const n = ahora();
    if (cMov) for (const s of nuevas()) { const t = arrC.mete(s); if (t != null) { cola.push({ n: ++nC, t }); if (cola.length > 20) cola.shift(); $('cnum').textContent = 'Arranque ' + nC; } }
    const r = relC.mejor(n); if (k++ % 5 === 0 || k < 60 && k % 2) { Enlace.envia({ t: 'cping', a: ahora(), on: cMov && mov.length > 0 && n - mov[mov.length - 1].t < 500, q: arrC.quieto(n, 1200) ? 1 : 0, err: r && relC.m.length > 5 ? r.error : null }); }
    if (r && relC.m.length > 5) { if (eC === 'abierta') $('cest').textContent = cMov ? `Listo. Relojes igualados a ±${Math.max(1, Math.round(r.error))} ms.` : 'Conectado. Falta activar el movimiento.'; if (k % 4 === 0 || cola.some(x => !x.v)) for (const x of cola) { x.v = 1; Enlace.envia({ t: 'arranque', n: x.n, h: relC.aSalida(x.t).t }); } }
    tC = setTimeout(late, 60);
  })();
}
$('cact').onclick = async () => { despierta(); if (await activaMov()) { cMov = true; leido = ahora(); arrC.vacia(); $('cact').hidden = true; } else $('ctxt').textContent = SINMOV; };
$('csal').onclick = e => dosToques(e.target, () => { cuerpoOn = false; Enlace.cierra(); $('cuerpo').hidden = true; if (/^#cuerpo/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); });
$('rsoy').onsubmit = e => { e.preventDefault(); abreCuerpo($('rsoyc').value); };

const PASA = 800; // fuera de ±0,8 s no es una salida medida
async function corre4x100() {
  const v = ++jv, r = A.rresp, vel = +A.rv, marca = +A.rm, vista = A.rvista, lado = A.rlado, cambio = +A.rcamb; if (A.rvoz === 'si') { Sonido.abre(); Sonido.preparaVoz(); } despierta();
  if (r === 'mover' && !await activaMov()) return avisa(SINMOV);
  if (r === 'otro' && !(hayCuerpo() && cuerpo.on && cuerpo.err != null)) return avisa('Primero conecta el móvil del cuerpo y activa allí el movimiento.');
  J.hidden = false; J.className = 'pista'; $('jcent').innerHTML = '<canvas id="rlienzo"></canvas><div id="rres"></div>'; $('jfin').hidden = true; $('jpie').textContent = ''; $('jprog').textContent = '';
  const cv = $('rlienzo'), dice = (a = '', b = '') => $('rres').innerHTML = a || b ? `<div class="num">${a}</div>${b}` : '';
  const cuadro = () => new Promise(f => requestAnimationFrame(f)).then(t => { if (v !== jv) throw 0; return t; });
  const eqs = equipos(), yo = YO(); let otros = [];
  const sortea = () => { otros = Relevo.rivales(+A.rnum, { v: vel, marca, vista, lado }, azar).map((r, i) => ({ ...r, ...eqs[i] })); }; sortea();
  const pinta = (s, hay) => { for (const r of otros) r.s = (s / vel - r.dt) * r.v; Relevo.escena(...lienzo(cv), { cambio, vista, lado, marca, v: vel, s, hay, eq: A.req, fig: A.rfig, yo, otros }); };
  const hasta = async (fn, quieta = true) => { let W = 0; while (!fn()) { await cuadro(); if (quieta && W !== cv.clientWidth + cv.clientHeight) { W = cv.clientWidth + cv.clientHeight; pinta(-99, false); } } };
  const pausa = async (ms, q) => { const f = ahora() + ms; await hasta(() => ahora() > f, q); };
  let dedo = false, resp = null; alTocar = (el, t) => { dedo = true; if (r === 'tocar') resp ??= t; }; alSoltar = t => { if (dedo && r === 'soltar') resp ??= t; dedo = false; };
  const reps = [], N = +A.rn; let repes = 0;
  if (r === 'mover') { arr.u = RSENS[A.rsens]; arr.vacia(); leido = ahora(); }
  const lee = () => { if (r === 'mover') for (const s of nuevas()) { const t = arr.mete(s); if (t != null) resp ??= t; } };
  try {
    dice('', 'Arranca cuando pase por la raya amarilla.'); await pausa(2200);
    for (let i = 0; i < N; i++) {
      $('jprog').textContent = `${i + 1} de ${N}`; $('jpie').textContent = ''; dice();
      if (r === 'soltar' && !dedo) { dice('Apoya', 'Pon el dedo y no lo levantes.'); await hasta(() => dedo); }
      if (r === 'mover') { dice('Quieto', 'En posición, mirando la pantalla.'); await hasta(() => { lee(); return arr.quieto(ahora(), 900); }); }
      if (r === 'otro') { dice('En posición', `Quédate quieto y viene ${esc(quien())}.`); let q = 0; await hasta(() => { if (!hayCuerpo()) { q = 0; $('jpie').textContent = 'Sin señal del móvil del cuerpo'; } else { $('jpie').textContent = ''; if (!cuerpo.q || !cuerpo.on) q = 0; else q ||= ahora(); } return q && ahora() - q > 1000; }); if (A.rvoz === 'si') Sonido.habla('Preparado', 900); }
      resp = null; movs = []; dice(); sortea(); pinta(-99, false); await pausa(azar(700, 2200)); if (r !== 'mover') resp = null; else { lee(); resp = null; } if (r === 'soltar' && !dedo) { i--; continue; }
      // Cada vez aparece a una distancia distinta: así no vale contar desde que se le ve
      let t0 = await cuadro(), ant = t0, per = 16.7, saltos = 0; const tc = t0 + azar(2600, 3900), ini = ahora(); const cola = r === 'mover' || r === 'otro' ? 700 : 0;
      while (true) {
        const t = await cuadro(), dt = t - ant; ant = t; if (dt > 4 && dt < 40) per += .1 * (dt - per);
        // Se dibuja dónde estará cuando la pantalla enseñe este cuadro
        pinta((t + per - tc) * vel / 1000, true);
        lee(); if (r === 'otro') { const x = movs.find(x => x.h > ini && x.h < tc + PASA); if (x) resp = x.h; }
        if (dt > 90 && Math.abs(t - tc) < 900) saltos++;
        if (resp != null || ahora() > tc + PASA + cola) break;
      }
      const x = resp != null ? Relevo.mide(resp, tc, vel) : null; let txt;
      if (r === 'otro' && !x && !hayCuerpo()) { dice('Repetimos', 'Se ha perdido la señal del móvil del cuerpo.'); await pausa(2500); i--; continue; }
      if (saltos && repes < 5) { repes++; dice('Repetimos', 'La pantalla se ha trabado y esta no vale.'); await pausa(2000); i--; continue; }
      if (!x || x.ms > PASA) { reps.push({ mal: 'no sales' }); pinta(-99, false); dice('No has salido', `${esc(elComp())} ya ha pasado.`); txt = 'No has salido'; }
      else if (x.ms < -PASA) { reps.push({ mal: 'antes' }); pinta(-99, false); dice('Muy pronto', `Le faltaban ${coma(-x.cm / 100, 1)} m para la marca.`); txt = 'Muy pronto'; }
      else {
        const cm = Math.round(x.cm); reps.push({ ms: x.ms, cm: x.cm }); Relevo.foto(...lienzo(cv), { marca, v: vel, s: x.cm / 100, lado, eq: A.req, fig: A.rfig });
        dice(cm === 0 ? 'Clavada' : cmTxt(cm), cm === 0 ? 'Justo en la marca.' : cm > 0 ? `Tarde ${seg(x.ms)} s. ${esc(elComp())} se ha metido ${cmTxt(cm)}.` : `Pronto ${seg(-x.ms)} s. Le faltaban ${cmTxt(cm)} para la marca.`);
        txt = cm === 0 ? 'Clavada' : `${cm > 0 ? 'Tarde' : 'Pronto'}, ${Math.abs(cm)} centímetros`;
      }
      if (A.rvoz === 'si') Sonido.habla(txt, 2500);
      const f = ahora() + (i < N - 1 ? Math.max(3, +A.rdesc) : 3) * 1000; await hasta(() => { lee(); if (i < N - 1) $('jpie').textContent = `Siguiente en ${Math.max(1, Math.ceil((f - ahora()) / 1000))} s`; return ahora() > f; }, false); if (r === 'soltar') dedo = false; pinta(-99, false);
    }
  } catch (e) { if (v === jv) alTocar = alSoltar = null; if (e !== 0) { console.error(e); J.hidden = true; avisa('Algo ha fallado. Prueba otra vez.'); } return; }
  alTocar = alSoltar = null; J.hidden = true; J.className = ''; fin4x100(r, vel, marca, reps);
}
function fin4x100(r, vel, marca, reps) {
  const b = reps.filter(x => x.ms != null), ms = b.map(x => x.ms), cm = b.map(x => x.cm), sg = n => n > 0 ? 'Tarde' : 'Pronto';
  $('jfin').hidden = false; $('jft').textContent = `Salida del 4×100 · ${coma(vel, vel * 10 % 1 ? 2 : 1)}\u00a0m/s`; $('gjuego').style.display = '';
  if (b.length) { D.ent.push({ id: nid(), a: D.act, f: Date.now(), j: 'relevo', r, ts: ms.map(Math.round), nulas: reps.length - b.length, pts: Math.round(medAbs(cm)), v: vel, m: marca, eqs: +A.rnum, vi: A.rvista, cb: +A.rcamb, ...(corr() ? { c: corr().id, cn: corr().n } : {}) }); guarda(); } // c: quién traía el testigo; cn: su nombre, por si luego se borra
  aRanking('relevo', r, medAbs(ms), b.length >= 5 && b.length === reps.length, 'saliendo en todas las repeticiones');
  const mc = Nucleo.media(cm), disp = Nucleo.desv(cm);
  $('jfn').innerHTML = (b.length ? [['Error medio', cmTxt(medAbs(cm))], ['En tiempo', seg(medAbs(ms)) + ' s'], ['Tendencia', Math.abs(mc) < 5 ? 'Centrado' : sg(mc) + ' ' + cmTxt(mc)], ['Regularidad', '± ' + cmTxt(disp)]] : []).concat([['Sin medir', reps.length - b.length]]).map(([a, c]) => `<div><small>${a}</small><b class="num" style="font-size:34px">${c}</b></div>`).join('');
  barrasSigno('gjuego', reps.map((x, i) => ({ x: i + 1, y: x.cm, mal: x.mal })));
  $('jfx').textContent = `En centímetros. Hacia arriba, sales tarde y ${elComp('el ', 'la ')} se ha metido; hacia abajo, sales pronto y le faltaba para llegar. ` + (b.length > 2 ? Math.abs(mc) > disp ? `Fallas casi siempre hacia el mismo lado: ${mc > 0 ? 'intenta salir un poco antes' : 'espera un poco más'}. ` : 'Tus fallos van a los dos lados: busca primero repetir igual. ' : '') + `La pantalla y el sensor pueden variar unos 0,02 s, que aquí son ${Math.round(vel * 2)} cm.`;
  pintaJuegos(); $('jfin').scrollIntoView({ block: 'start' });
}
function barrasSigno(id, pts) { // cero en medio: tarde arriba, pronto abajo
  const s = $(id), W = s.clientWidth || 340, H = 260; s.style.height = H + 'px'; s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const ys = pts.filter(p => p.y != null).map(p => p.y), a = Math.min(0, ...ys), b = Math.max(0, ...ys), k = (H - 90) / (b - a || 1), Y = v => 34 + (b - v) * k, L = 0, w = (W - L) / pts.length, tam = w < 30 ? 11 : 13;
  s.innerHTML = pts.map((p, i) => { const x = L + i * w + w / 2, an = Math.min(44, w * .66); return (p.y == null ? `<text class="s" x="${x}" y="${Y(0) - 6}" text-anchor="middle">—</text>` : `<rect x="${x - an / 2}" y="${Math.min(Y(0), Y(p.y))}" width="${an}" height="${Math.max(1, Math.abs(Y(p.y) - Y(0)))}" fill="${p.y > 0 ? 'var(--pista)' : 'var(--azul)'}"/><text x="${x}" y="${p.y >= 0 ? Y(p.y) - 6 : Y(p.y) + 16}" text-anchor="middle" style="font-size:${tam}px">${p.y > 0 ? '+' : p.y < 0 ? '−' : ''}${Math.round(Math.abs(p.y))}</text>`) + `<text class="s" x="${x}" y="${H - 6}" text-anchor="middle" style="font-size:${tam}px">${p.x}</text>`; }).join('') + `<path d="M0 ${Y(0)}H${W}" stroke="var(--ink)" stroke-width="1.5"/>`;
}

/* ---------- Marcas ---------- */
const dia = f => { const d = new Date(f); return d.getDate() + '/' + (d.getMonth() + 1); };
$('mjuego').innerHTML = ['rea', 'con', 'rel'].map(ap => `<optgroup label="${APART[ap]}">` + JUEGOS.filter(j => apart(j.id) === ap).flatMap(j => j.c === 'relevo' ? Object.entries(RRESP).map(([k, v]) => `<option value="relevo|${k}">4×100, error medio · ${v[0].toLowerCase()}</option>`) : j.c === 'orden' ? [10, 20, 30].map(n => `<option value="${j.id}|${n}">${j.n} · ${n}</option>`) : j.c ? Object.keys(MODO).flatMap(m => [10, 20, 30].map(n => `<option value="${j.id}|${m}${n}">Stroop · ${MODO[m][0].toLowerCase()} · ${n}</option>`)) : j.id === 'luces' ? [10, 20, 30, 40, 50, 60].map(n => `<option value="luces|${n}">Caza luces · ${n === 60 ? '1 min' : n + ' s'}</option>`) : Object.entries(RESP).map(([k, v]) => `<option value="${j.id}|${k}">${j.n} · ${v[0].toLowerCase()}</option>`)).join('') + '</optgroup>').join(''); $('mjuego').onchange = pintaEnt;
let mCorr = null; // corredor elegido en Marcas: null, todos; '', sin nombre
function porCorredor(es) { // junta las series del relevo por quién traía el testigo, de menor a mayor error
  const g = new Map(); for (const e of es) { const k = e.c || ''; if (!g.has(k)) g.set(k, []); g.get(k).push(e); }
  const cuenta = (id, L) => { const c = D.corr.find(x => x.id === id), ult = L[L.length - 1], ms = L.flatMap(e => e.ts), cm = L.flatMap(e => e.ts.map(t => t * e.v / 10)); return { id, n: id == null ? 'Todos' : !id ? 'Sin nombre' : c ? c.n : `${ult.cn || 'Corredor'} (borrado)`, sal: cm.length, err: medAbs(cm), ms: medAbs(ms), ten: Nucleo.media(cm) }; };
  const F = [...g].map(([id, L]) => cuenta(id, L)).sort((a, b) => a.err - b.err); return F.length > 1 ? [cuenta(null, es), ...F] : F;
}
function pintaEnt() {
  const [j, r] = $('mjuego').value.split('|'); let es = D.ent.filter(e => e.a === D.act && e.j === j && e.r === r); const F = j === 'relevo' && es.length ? porCorredor(es) : [];
  if (!F.some(f => f.id === mCorr)) mCorr = F.length ? F[0].id : null;
  $('mrel').hidden = !F.length; $('mrlis').innerHTML = F.map(f => `<button data-mc="${f.id == null ? '*' : esc(f.id)}" aria-pressed="${f.id === mCorr}"><span><b>${esc(f.n)}</b><small>${f.sal} ${f.sal === 1 ? 'salida' : 'salidas'}${f.sal < 10 ? ' · aún pocas' : ''}</small></span><span><b class="num">${cmTxt(f.err)}</b><small>${seg(f.ms)} s</small></span><span><b class="num">${Math.abs(f.ten) < 5 ? 'Centrado' : cmTxt(f.ten)}</b><small>${Math.abs(f.ten) < 5 ? 'menos de 5 cm' : f.ten > 0 ? 'tarde' : 'pronto'}</small></span></button>`).join('');
  if (F.length) { $('mrgt').textContent = `Error medio de cada serie, en segundos: ${F.find(f => f.id === mCorr).n}`; if (mCorr != null) es = es.filter(e => (e.c || '') === mCorr); }
  linea('gent', es.map(e => ({ x: dia(e.f), y: deConc(j) === 'orden' ? e.pts : j === 'relevo' ? medAbs(e.ts) : Nucleo.media(e.ts) })), deConc(j) === 'orden' ? v => seg(v, 1) : seg, 'Todavía no hay series de este juego.');
}
$('mrlis').onclick = e => { const b = e.target.closest('[data-mc]'); if (!b) return; const k = b.dataset.mc; mCorr = k === '*' ? null : k; pintaEnt(); $('mrlis').querySelector(`[data-mc="${k}"]`)?.focus({ preventScroll: true }); };
function pintaMarcas() {
  const R = D.res.filter(r => r.a === D.act), b = R.filter(r => r.tipo === 'ok');
  const dat = b.length ? [['Mejor', seg(Math.min(...b.map(r => r.reac)))], ['Media de las 5 últimas', seg(Nucleo.media(b.slice(-5).map(r => r.reac)))], ['Nulas', `${R.filter(r => r.tipo === 'nula' || r.tipo === 'antes').length} de ${R.length}`]] : [];
  $('mreac').innerHTML = dat.map(([a, c]) => `<div><small>${a}</small><b class="num">${c}</b></div>`).join('');
  linea('greac', b.map(r => ({ x: dia(r.f), y: r.reac })), seg, 'Da la primera salida y aparecerá aquí.');
  const m = DIST.map(d => [d, Math.min(...R.filter(r => r.t && r.t[d]).map(r => r.t[d]))]).filter(x => isFinite(x[1]));
  $('mdist').innerHTML = m.length ? m.map(([d, t]) => `<div><small>${d} m</small><b class="num">${cent(t)}</b></div>`).join('') : '<p class="sua" style="grid-column:1/-1">Conecta un móvil en meta para tener tiempos.</p>';
  $('mlista').innerHTML = R.length ? [...R].reverse().slice(0, 60).map(r => `<li><div><span class="num">${r.reac != null ? seg(r.reac) : r.tipo === 'antes' ? 'Antes' : '—'}</span>${Object.entries(r.t || {}).map(([d, t]) => ` · ${d} m <span class="num">${cent(t)}</span>`).join('')}<br><small>${new Date(r.f).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${r.tipo === 'nula' || r.tipo === 'antes' ? ' · nula' : ''}</small></div><button data-b="${esc(r.id)}">Borrar</button></li>`).join('') : '<li>Aún no hay salidas.</li>';
  $('latl').innerHTML = D.atletas.map(a => `<li><div>${esc(a.n)}</div><button data-q="${esc(a.id)}">Quitar</button></li>`).join('') || '<li>Añade atletas en «Salida».</li>'; pintaEnt();
}
const dosToques = (b, fn) => { if (b.dataset.s) return fn(); b.dataset.s = 1; const t = b.textContent; b.textContent = '¿Seguro?'; setTimeout(() => { delete b.dataset.s; b.textContent = t; }, 3000); };
$('mlista').onclick = e => { const b = e.target.closest('[data-b]'); if (b) dosToques(b, () => { D.res = D.res.filter(r => r.id !== b.dataset.b); guarda(); pintaMarcas(); }); };
$('latl').onclick = e => { const b = e.target.closest('[data-q]'); if (b) dosToques(b, () => { const q = b.dataset.q; D.atletas = D.atletas.filter(a => a.id !== q); D.res = D.res.filter(r => r.a !== q); D.ent = D.ent.filter(r => r.a !== q); if (D.act === q) D.act = ''; guarda(); pintaAtletas(); pintaMarcas(); }); };
async function baja(nombre, txt, tipo) {
  try {
    if (Enlace.enClaude) { const d = await window.claude.use('downloads'); if (!d) return avisa('Aquí no se pueden guardar archivos.'); return await d.save({ filename: nombre, data: txt }); }
    const f = new File([txt], nombre, { type: tipo }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f] });
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } catch (e) { if (e.name !== 'AbortError' && e.code !== 'declined') avisa('No se ha podido guardar.'); }
}
const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
$('csv').onclick = () => { const q = s => { s = String(s); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }; baja(`salidas-${hoy()}.csv`, '\ufeff' + [['Atleta', 'Fecha', 'Resultado', 'Reacción (s)', ...DIST.map(d => d + ' m')].join(';'), ...D.res.map(r => [q(atleta(r.a)), new Date(r.f).toLocaleString('es-ES').replace(',', ''), { ok: 'válida', nula: 'nula', antes: 'nula (antes del disparo)' }[r.tipo] || 'sin reacción', r.reac != null ? seg(r.reac) : '', ...DIST.map(d => r.t && r.t[d] ? cent(r.t[d]) : '')].join(';'))].join('\r\n'), 'text/csv'); };
$('copia').onclick = () => baja(`salida-y-crono-${hoy()}.json`, JSON.stringify(D), 'application/json');
$('trae').onclick = () => $('farch').click();
$('farch').onchange = async e => {
  try {
    const x = JSON.parse(await e.target.files[0].text()); if (!Array.isArray(x.res) || !Array.isArray(x.atletas)) throw 0; const n = v => typeof v === 'number' && isFinite(v), idOk = v => typeof v === 'string' && /^[a-z0-9]+$/i.test(v);
    const pon = (k, ok) => (x[k] || []).filter(ok).forEach(o => { if (!D[k].some(p => p.id === o.id)) D[k].push(o); D[k].sort((a, b) => (a.f || 0) - (b.f || 0)); });
    pon('atletas', o => o.id && typeof o.n === 'string'); pon('res', o => o.id && n(o.f) && (o.reac == null || n(o.reac)) && Object.values(o.t || {}).every(n) && Object.keys(o.t || {}).every(d => DIST.includes(+d))); pon('ent', o => o.id && n(o.f) && n(o.pts ?? 0) && Array.isArray(o.ts) && o.ts.length && o.ts.every(n) && (o.j !== 'relevo' || n(o.v)) && (o.c == null || idOk(o.c)));
    pon('corr', o => idOk(o.id) && typeof o.n === 'string' && o.n.trim() && Corredor.EQUIPOS[o.eq] && (o.v == null || n(o.v)) && (o.m == null || n(o.m))); D.corr.forEach(c => { c.fig = Corredor.figura(c.fig); });
    alDia(); guarda(); pintaAtletas(); pintaCorr(); pintaMarcas(); avisa('Copia recuperada.');
  } catch (z) { avisa('Ese archivo no es una copia de esta app.'); } e.target.value = '';
};

/* ---------- Arranque ---------- */
pintaAtletas(); pintaJuegos(); pestana('salida');
Grupo.monta({ el: $('ranking'), app: 's', perfil: () => D.act, nombre: () => D.act ? atleta(D.act) : '', ve: () => pestana('marcas'),
  que: 'Cada juego tiene su ranking, y la salida del 4×100 también.', cuenta: 'Cuenta tu mejor serie de cada juego, si es completa y sin fallos. En Caza luces, cada toque fuera resta una luz.',
  pruebas: () => [...$('mjuego').querySelectorAll('option')].filter(x => !/^stroop\|voz/.test(x.value)).map(x => ({ k: 's|' + x.value, n: x.textContent, de: x.parentElement.label })), ahora: () => `s|${A.juego}|${claveR(A.juego)}`,
  f: (k, v) => { const [, j] = k.split('|'); return j === 'luces' ? v + (v === 1 ? ' luz' : ' luces') : deConc(j) === 'orden' ? seg(v, 1) + ' s' : j === 'relevo' ? `± ${seg(v)} s` : seg(v) + ' s'; } });
let anc = innerWidth; addEventListener('resize', () => { if (innerWidth === anc) return; anc = innerWidth; if (!$('p-marcas').hidden) pintaMarcas(); if (!$('p-salida').hidden) pintaResultado(); if (!$('p-entrenar').hidden && A.juego === 'relevo') pintaRelevo(); });
const cu = /^#cuerpo-(\d{6})$/.exec(location.hash); if (cu && !Enlace.enClaude) abreCuerpo(cu[1]);
const s = /^#sala-(\d{6})$/.exec(location.hash); if (s) { pestana('meta'); if (!Enlace.enClaude) conecta(s[1]); }
if (!Enlace.enClaude && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
/* Descargar: solo en la web y si aún no está instalada */
if (!Enlace.enClaude && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone) {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), movil = ios || /Android/.test(navigator.userAgent); let ev = null;
  $('instala').hidden = false; $(ios ? 'iIos' : movil ? 'iOtro' : 'iPc').hidden = false;
  if (!movil) { const q = qrcode(0, 'M'); q.addData(location.href.split(/[?#]/)[0]); q.make(); $('iQr').innerHTML = q.createSvgTag({ scalable: true, margin: 0 }); }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; $('bInstala').hidden = false; $('iOtro').hidden = true; if (!movil) $('bInstala').textContent = 'Descargar en este ordenador'; });
  $('bInstala').onclick = async () => { if (!ev) return; ev.prompt(); const r = await ev.userChoice; ev = null; $('bInstala').hidden = true; if (r.outcome !== 'accepted') $('iOtro').hidden = false; };
  addEventListener('appinstalled', () => { $('instala').hidden = true; avisa('App descargada. La tienes en la pantalla de inicio.'); });
}
document.title = 'Salida y crono'; window.VERSION_APP = VERSION;
}
