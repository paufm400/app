{
const $ = i => document.getElementById(i), { C, encaje } = Musica;
const SEG = [10, 15, 20, 30, 40, 50, 60], esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const reloj = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const corto = s => s === 60 ? '1 min' : s < 60 ? s + ' s' : reloj(s);

// ---------- ajustes, recordados en este móvil ----------
const A = Object.assign({ prep: 10, t: 20, d: 10, r: 8, s: 1, ds: 60, can: 'arranque', voz: 'm', vmus: 75, vvoz: 90, modo: 'baja' }, (() => { try { return JSON.parse(localStorage.getItem('tabata1')) || {}; } catch { return {}; } })());
const guarda = () => { try { localStorage.setItem('tabata1', JSON.stringify(A)); } catch {} };
const PRE = [['Clásico', 20, 10, 8], ['Corto', 10, 10, 10], ['Mitad y mitad', 30, 30, 8], ['Fuerza', 40, 20, 8], ['Largo', 60, 30, 6]];
const AJ = [
  { k: 't', n: 'Trabajo', c: '--rojo', min: 5, max: 120, p: 5, chips: 1 }, { k: 'd', n: 'Descanso', c: '--azul', min: 0, max: 120, p: 5, chips: 1 },
  { k: 'r', n: 'Rondas', min: 1, max: 30, p: 1 }, { k: 'prep', n: 'Cuenta atrás', min: 5, max: 60, p: 5 },
  { k: 's', n: 'Series', min: 1, max: 10, p: 1 }, { k: 'ds', n: 'Entre series', min: 10, max: 180, p: 10 } ];
const fila = a => `<div class="aj" id="f-${a.k}"><div class="cab"><strong>${a.c ? `<i style="background:var(${a.c})"></i>` : ''}${a.n}</strong><div class="mm"><button data-k="${a.k}" data-m="-1" aria-label="${a.n}: menos">−</button><output id="v-${a.k}"></output><button data-k="${a.k}" data-m="1" aria-label="${a.n}: más">+</button></div></div>${a.chips ? `<div class="chips" style="--c:var(${a.c})" role="group" aria-label="${a.n}, segundos">${SEG.map(x => `<button data-k="${a.k}" data-v="${x}" aria-label="${corto(x)}">${x === 60 ? "1'" : x}</button>`).join('')}</div>` : ''}</div>`;
$('ajustes').innerHTML = AJ.slice(0, 2).map(fila).join('') + '<div class="par">' + AJ.slice(2).map(fila).join('') + '</div>';
$('pre').innerHTML = PRE.map((p, i) => `<button data-i="${i}">${p[0]} ${p[1]}/${p[2]}</button>`).join('');

function fases() {
  const F = [{ f: 'p', d: A.prep, r: 1, s: 1 }]; let t = 0;
  for (let s = 1; s <= A.s; s++) for (let r = 1; r <= A.r; r++) {
    F.push({ f: 't', d: A.t, r, s });
    if (r < A.r) { if (A.d) F.push({ f: 'd', d: A.d, r: r + 1, s }); } else if (s < A.s) F.push({ f: 'd', d: A.ds, r: 1, s: s + 1, entre: true });
  }
  for (const x of F) { x.t = t; t += x.d; } F.total = t; return F;
}
// Disco de pesas: goma negra, aro de rondas y buje de acero
function disco(svg, lista, i, frac) {
  const tot = lista.reduce((s, x) => s + x.d, 0), R = 84, P = 2 * Math.PI * R; let a = 0;
  const arcos = lista.map((x, j) => { const l = x.d / tot * P, hueco = lista.length > 1 ? Math.min(2, l * .25) : 0, col = x.f === 't' ? '#ff4a45' : '#5c93ff';
    const h = i === undefined ? 1 : j < i ? 0 : j === i ? 1 - frac : 1, tr = (o, q) => q > 0 ? `<circle cx="100" cy="100" r="${R}" fill="none" stroke="${col}" stroke-opacity="${o}" stroke-width="14" stroke-dasharray="${q} ${P}" stroke-dashoffset="${-(a + (l - hueco) - q)}" transform="rotate(-90 100 100)"/>` : '';
    const s = tr(.22, l - hueco) + tr(1, (l - hueco) * h); a += l; return s; }).join('');
  svg.innerHTML = `<circle cx="100" cy="100" r="99" fill="#141414"/><circle cx="100" cy="100" r="95.5" fill="none" stroke="#3b3b3b" stroke-width="1.5"/>${arcos}<circle cx="100" cy="100" r="72" fill="#1f1f1f"/><path d="M34 72a72 72 0 0 1 132 0" transform="translate(0 -1)" fill="none" stroke="#4a4a4a" stroke-width="1.2"/>`;
}
function pinta() {
  for (const a of AJ) {
    $('v-' + a.k).textContent = a.k === 'r' || a.k === 's' ? A[a.k] : corto(A[a.k]);
    for (const b of $('f-' + a.k).querySelectorAll('button')) if (b.dataset.v) b.setAttribute('aria-pressed', +b.dataset.v === A[a.k]); else b.disabled = +b.dataset.m < 0 ? A[a.k] <= a.min : A[a.k] >= a.max;
  }
  $('f-ds').style.opacity = A.s > 1 ? 1 : .45;
  [...$('pre').children].forEach((b, i) => b.setAttribute('aria-pressed', PRE[i][1] === A.t && PRE[i][2] === A.d && PRE[i][3] === A.r));
  const F = fases(); $('total').textContent = reloj(F.total - A.prep);
  $('resumen').textContent = `${A.r} ${A.r > 1 ? 'rondas' : 'ronda'}${A.s > 1 ? ` × ${A.s} series` : ''}`;
  disco($('vista'), F.filter(x => x.f !== 'p' && !x.entre && x.s === 1));
  $('vmus').value = A.vmus; $('vvoz').value = A.vvoz; $('voz').value = A.voz; $('modo').value = A.modo;
  pintaCan();
}
const cambia = () => { guarda(); pinta(); calienta(); };
$('ajustes').onclick = e => { const b = e.target.closest('button'); if (!b) return; const a = AJ.find(x => x.k === b.dataset.k); A[a.k] = b.dataset.v ? +b.dataset.v : Math.min(a.max, Math.max(a.min, Math.round((A[a.k] + b.dataset.m * a.p) / a.p) * a.p)); if (a.k === 'r' || a.k === 's') A[a.k] = Math.max(1, A[a.k]); callaPrueba(); cambia(); };
$('pre').onclick = e => { const b = e.target.closest('button'); if (!b) return; [, A.t, A.d, A.r] = PRE[b.dataset.i]; callaPrueba(); cambia(); };

// ---------- canciones propias (se quedan en este móvil) ----------
let mias = [];
const bd = new Promise(ok => { try { const q = indexedDB.open('tabata', 1); q.onupgradeneeded = () => q.result.createObjectStore('can', { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); q.onblocked = () => ok(null); } catch { ok(null); } });
const op = async (m, f) => { const d = await bd; if (!d) throw Error('sin almacén'); return new Promise((ok, mal) => { const t = d.transaction('can', m), q = f(t.objectStore('can')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => mal(t.error); }); };
const guardaCan = async c => { try { await op('readwrite', s => s.put({ id: c.id, n: c.n, dur: c.dur, ini: c.ini, buf: c.buf })); return true; } catch { return false; } };
const mia = () => mias.find(c => c.id === A.can);
const PLAY = '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="18" fill="var(--ink)"/><path d="M14 10.5v15l12-7.5z" fill="var(--bg)"/></svg>', STOP = '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="18" fill="var(--rojo)"/><path d="M12 12h12v12H12z" fill="#fff"/></svg>';
let probando = null;
const li = (id, n, sub, der, quita) => `<li class="${A.can === id ? 'si' : ''}"><button class="oir" data-oir="${esc(id)}" aria-label="${probando === id ? 'Parar' : 'Escuchar'} ${esc(n)}">${probando === id ? STOP : PLAY}</button><button class="eli" data-eli="${esc(id)}" aria-pressed="${A.can === id}"><b>${esc(n)}</b><span>${sub}</span>${der}</button>${quita ? `<button class="quita" data-quita="${esc(id)}" aria-label="Quitar ${esc(n)}">Quitar</button>` : ''}</li>`;
const ritmo = c => `<span class="rit" aria-hidden="true">${[...Array(16)].map((_, i) => { const v = q => typeof c[q] === 'string' && c[q][i] !== '.'; return `<i style="height:${v('k') ? 100 : v('s') || v('c') ? 72 : v('h') || v('r') || v('o') ? 38 : 14}%"></i>`; }).join('')}</span>`;
function pintaCan() {
  const m = mia(); if (!m && !C.some(c => c.id === A.can) && cargadas) A.can = 'arranque';
  $('mias').innerHTML = mias.map(c => li(c.id, c.n, reloj(c.dur), '', true)).join('');
  $('lista').innerHTML = C.map(c => li(c.id, c.n, `${c.g}, ${Math.round(encaje(c.bpm, A.t).bpm)} ppm`, ritmo(c))).join('');
  $('opc').hidden = !m; if (m) { $('ini').max = Math.max(0, Math.floor(m.dur - 5)); $('ini').value = m.ini; $('iniv').textContent = reloj(m.ini); }
  const c = m || C.find(c => c.id === A.can) || C[0]; $('elegida').textContent = c.n;
  $('elegida2').textContent = `${corto(A.t)} / ${A.d ? corto(A.d) : 'sin descanso'}, ${A.r}${A.s > 1 ? ' × ' + A.s : ''}`;
}
let cargadas = false;
const listas = op('readonly', s => s.getAll()).then(r => { mias = r; }, () => {}).then(() => { cargadas = true; pinta(); });
const avisa = t => { $('aviso').textContent = t; $('aviso').hidden = !t; };
$('archivo').onchange = async e => {
  const fs = [...e.target.files]; e.target.value = ''; avisa(''); const x = audio();
  for (const f of fs) {
    try {
      const buf = await f.arrayBuffer(), au = await x.decodeAudioData(buf.slice(0));
      if (au.duration < 5) { avisa(`«${f.name}» dura menos de 5 segundos. Elige una canción más larga.`); continue; }
      const c = { id: 'mia-' + Date.now() + Math.random().toString(36).slice(2, 6), n: f.name.replace(/\.[^.]+$/, ''), dur: au.duration, ini: 0, buf };
      mias.push(c); abierta = { id: c.id, au }; A.can = c.id; callaPrueba(); cambia();
      if (!await guardaCan(c)) avisa(`«${c.n}» se puede usar ahora, pero no cabe o no se deja guardar: al cerrar la app habrá que añadirla otra vez.`);
    } catch { avisa(`No se puede abrir «${f.name}». Prueba con un MP3, M4A o WAV normal; las canciones descargadas dentro de Spotify o Apple Music van protegidas y no sirven.`); }
  }
};
let abierta = null; // solo se tiene descomprimida la canción en uso
async function abre(c) { if (abierta?.id !== c.id) { abierta = null; abierta = { id: c.id, au: await audio().decodeAudioData(c.buf.slice(0)) }; }
  if (!abierta.g) { const d = abierta.au.getChannelData(0); let s = 0, n = 0; for (let i = 0; i < d.length; i += 37) { s += d[i] * d[i]; n++; } abierta.g = Math.min(2.5, .24 / (Math.sqrt(s / n) + .01)); } return abierta; }
document.body.addEventListener('click', async e => {
  const b = e.target.closest('[data-oir],[data-eli],[data-quita]'); if (!b) return; const { oir, eli, quita } = b.dataset;
  if (eli) { if (A.can !== eli) { A.can = eli; if (probando !== eli) callaPrueba(); cambia(); enfoca('eli', eli); } }
  if (oir) { if (probando === oir) callaPrueba(); else await prueba(oir); enfoca('oir', oir); }
  if (quita) {
    if (b.dataset.seguro) { mias = mias.filter(c => c.id !== quita); if (A.can === quita) A.can = 'arranque'; if (probando === quita) callaPrueba(); if (abierta?.id === quita) abierta = null; cambia(); op('readwrite', s => s.delete(quita)).catch(() => {}); }
    else { b.dataset.seguro = 1; b.textContent = '¿Seguro?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.seguro; b.textContent = 'Quitar'; } }, 3000); }
  }
});
const enfoca = (k, id) => document.querySelector(`[data-${k}="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
$('ini').oninput = e => { const c = mia(); if (!c) return; c.ini = +e.target.value; $('iniv').textContent = reloj(c.ini); };
$('ini').onchange = () => { const c = mia(); if (!c) return; guardaCan(c); if (probando === c.id) prueba(c.id); };
$('modo').onchange = e => { A.modo = e.target.value; guarda(); };
$('voz').onchange = async e => { A.voz = e.target.value; guarda(); if (A.voz !== 'no') { const x = audio(); await voces(); suena(A.voz + 'prep', x.currentTime + .05, salVoz); } };
$('vmus').oninput = e => { A.vmus = +e.target.value; volumen(); guarda(); }; $('vvoz').oninput = e => { A.vvoz = +e.target.value; volumen(); guarda(); };

// ---------- audio ----------
let X, salMus, salVoz, clips = null, mudo;
const nivel = v => Math.pow(v / 100, 1.7);
function volumen() { if (X) { salMus.gain.setTargetAtTime(nivel(A.vmus) * .9, X.currentTime, .03); salVoz.gain.setTargetAtTime(nivel(A.vvoz) * 1.25, X.currentTime, .03); } }
function audio() {
  if (!X) {
    try { navigator.audioSession.type = 'playback'; } catch {}
    X = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' });
    const lim = X.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 4; lim.ratio.value = 14; lim.attack.value = .002; lim.release.value = .12; const sal = X.createGain(); sal.gain.value = .8; lim.connect(sal); sal.connect(X.destination);
    salMus = X.createGain(); salVoz = X.createGain(); salMus.gain.value = nivel(A.vmus) * .9; salVoz.gain.value = nivel(A.vvoz) * 1.25; salMus.connect(lim); salVoz.connect(lim);
    // Un audio mudo en bucle: en iPhone hace que suene aunque el móvil esté en silencio
    const w = new DataView(new ArrayBuffer(8044)); [0x52494646, 0, 0x57415645, 0x666d7420].forEach((v, i) => w.setUint32(i * 4, v)); w.setUint32(4, 8036, true); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true); w.setUint32(24, 8000, true); w.setUint32(28, 8000, true); w.setUint16(32, 1, true); w.setUint16(34, 8, true); w.setUint32(36, 0x64617461); w.setUint32(40, 8000, true); for (let i = 44; i < 8044; i++) w.setUint8(i, 128);
    mudo = new Audio(URL.createObjectURL(new Blob([w], { type: 'audio/wav' }))); mudo.loop = true;
  }
  if (X.state !== 'running' && !(S && S.pausa)) X.resume().catch(() => {});
  return X;
}
const crudo = fetch('voz.json').then(r => r.json()).catch(() => []);
async function voces() {
  if (clips) return clips; const m = {}, x = audio();
  await Promise.all((await crudo).map(async c => { try {
    const s = atob(c.b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    const b = await x.decodeAudioData(u.buffer), d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .006) i++; b.ini = Math.max(0, i / b.sampleRate - .004); m[c.v + c.k] = b; } catch {} }));
  for (const [k, f, d, g] of [['tic', 880, .11, .5], ['ya', 1320, .55, .6], ['alto', 660, .5, .55]]) {
    const n = Math.round(d * x.sampleRate), b = x.createBuffer(1, n, x.sampleRate), o = b.getChannelData(0); b.ini = 0;
    for (let i = 0; i < n; i++) { const t = i / x.sampleRate, f2 = k === 'alto' && t > .2 ? f * .75 : f; o[i] = (Math.sin(6.2832 * f2 * t) + .3 * Math.sin(6.2832 * 3 * f2 * t)) * g * Math.min(1, t * 300, (d - t) * 25) * (k === 'alto' && t > .17 && t < .2 ? 0 : 1); }
    m['#' + k] = b; }
  return clips = m;
}
function suena(k, t, dst) { const b = clips?.[k]; if (!b) return null; const s = X.createBufferSource(); s.buffer = b; s.connect(dst); s.start(Math.max(t, X.currentTime), b.ini); return s; }

// Compositor en segundo plano; si el navegador no lo deja, en la propia página
let W, turno = 0; const espera = new Map(), hechas = new Map();
try { W = new Worker('synth.js'); W.onmessage = e => { const { n, r, error } = e.data, p = espera.get(n); espera.delete(n); if (p) error ? p[1](Error(error)) : p[0](r); }; W.onerror = () => { W = null; for (const [, p] of espera) p[1](Error('worker')); espera.clear(); }; } catch { W = null; }
function trozo(can, tipo, seg, v = 0) {
  const k = [can, tipo, seg, v].join(); if (hechas.has(k)) return hechas.get(k);
  for (const x of hechas.keys()) if (!x.startsWith(can + ',')) hechas.delete(x); if (hechas.size > 9) hechas.delete(hechas.keys().next().value);
  const aqui = async () => Musica.componer(can, tipo, seg, v);
  const p = (W ? new Promise((a, b) => { espera.set(++turno, [a, b]); W.postMessage({ n: turno, a: [can, tipo, seg, v] }); }).catch(aqui) : aqui()).then(r => { const b = new AudioBuffer({ numberOfChannels: 2, length: r[0].length, sampleRate: Musica.SR }); b.copyToChannel(r[0], 0); b.copyToChannel(r[1], 1); return b; });
  p.catch(() => hechas.delete(k)); hechas.set(k, p); return p;
}
const necesita = () => { const m = [['p', 'd', A.prep], ['t0', 't', A.t, 0], ['t1', 't', A.t, A.r * A.s > 1 && A.t <= 60 ? 1 : 0]]; if (A.d && A.r > 1) m.push(['d', 'd', A.d]); if (A.s > 1) m.push(['ds', 'd', A.ds]); return m; };
let hCal; const calienta = () => { clearTimeout(hCal); hCal = setTimeout(() => { if (!mia()) for (const [, ...a] of necesita()) trozo(A.can, ...a).catch(() => {}); }, 350); };

let pr = null, nPr = 0;
function callaPrueba() { nPr++; if (pr) { const { s, g } = pr; pr = null; g.gain.setTargetAtTime(0, X.currentTime, .02); try { s.stop(X.currentTime + .15); } catch {} } if (probando) { probando = null; pintaCan(); } }
async function prueba(id) {
  callaPrueba(); const x = audio(), n = nPr; mudo.play().catch(() => {}); A.can = id; guarda(); probando = id; pintaCan();
  try {
    const m = mia(), g = x.createGain(); g.connect(salMus); let b, ini = 0; if (m) { const a = await abre(m); b = a.au; g.gain.value = a.g; ini = m.ini; } else b = await trozo(id, 't', A.t, 0);
    if (n !== nPr) return; const s = x.createBufferSource(); s.buffer = b; s.connect(g); s.start(x.currentTime + .03, ini, m ? 20 : undefined); s.onended = () => { if (pr?.s === s) callaPrueba(); }; pr = { s, g };
  } catch { if (n === nPr) { callaPrueba(); avisa('No se ha podido abrir esta canción. Quítala y vuelve a añadirla.'); } }
}

// ---------- el tabata en marcha: todo va con el reloj del audio ----------
let S = null, luz = null;
const ANIMO = ['vamos', 'aguanta', 'fuerte', 'sigue'];
function avisos(F) { // [segundo, sonido, es voz]
  const Q = [], p = (t, k, v) => Q.push([t, k, v]), v = A.voz === 'no' ? null : A.voz;
  F.forEach((x, i) => {
    const fin = x.t + x.d, sig = F[i + 1], cuenta = n => { for (let j = Math.min(n, Math.ceil(x.d) - 1); j >= 1; j--) { p(fin - j, '#tic'); v && p(fin - j + .03, v + 'n' + j, 1); } };
    if (x.f === 't') {
      p(x.t, '#ya'); v && p(x.t + .1, v + 'ya', 1); cuenta(3);
      if (v && x.d >= 30) p(x.t + x.d / 2, v + 'mitad', 1); else if (v && x.d >= 15) p(x.t + x.d * .45, v + ANIMO[(x.r + x.s) % 4], 1);
      if (v && x.d >= 25) p(fin - 10, v + 'diez', 1);
      if (!sig) { p(fin, '#alto'); v && p(fin + .3, v + 'fin', 1); }
    } else {
      if (x.f === 'd') { p(x.t, '#alto'); v && p(x.t + .15, v + (x.entre ? 'descs' : 'desc'), 1); }
      const n = x.f === 'p' ? 5 : 3; cuenta(n); if (!v) return;
      if (x.f === 'p') { if (x.d >= 8) p(x.t + .6, v + 'prep', 1); }
      else if (x.d >= 5) p(Math.max(x.t + 1.02, fin - 4.7), v + (x.entre ? (x.s === A.s ? 'ultserie' : 's' + x.s) : x.r === A.r ? 'ultima' : 'r' + x.r), 1);
    }
  });
  return Q.sort((a, b) => a[0] - b[0]);
}
const ahora = () => Math.max(0, X.currentTime - S.t0);
function desde(t) { // coloca el tabata en el segundo t y (re)programa el sonido
  if (S.bus) { const b = S.bus; b.g.gain.setTargetAtTime(0, X.currentTime, .015); const f = S.fuentes; setTimeout(() => { f.forEach(s => { try { s.stop(); } catch {} }); b.g.disconnect(); b.v.disconnect(); }, 120); f.forEach(s => { try { s.stop(X.currentTime + .1); } catch {} }); b.v.gain.value = 0; }
  const g = X.createGain(), lp = X.createBiquadFilter(), du = X.createGain(), v = X.createGain(); lp.type = 'lowpass'; lp.frequency.value = 18000; lp.connect(g); g.connect(du); du.connect(salMus); v.connect(salVoz);
  S.bus = { g, lp, du, v }; S.fuentes = []; S.t0 = X.currentTime + .08 - t; S.iF = S.F.findIndex(x => x.t + x.d > t + .001); S.iQ = S.Q.findIndex(q => q[0] >= t - .02); if (S.iQ < 0) S.iQ = S.Q.length; S.cont = null; S.apaga = false; programa();
}
function programa() {
  if (!S || S.pausa) return; const { g, lp, du, v } = S.bus, H = ahora() + 75, y = t => Math.max(X.currentTime, S.t0 + t);
  while (S.iF >= 0 && S.iF < S.F.length && S.F[S.iF].t < H) {
    const x = S.F[S.iF++], t = Math.max(x.t, X.currentTime + .08 - S.t0), dentro = t - x.t, s = X.createBufferSource(), trab = x.f === 't';
    if (!S.mia) { s.buffer = S.B[x.f === 'p' ? 'p' : trab ? 't' + (x.r + 1) % 2 : x.entre ? 'ds' : 'd']; s.connect(lp); s.start(y(t), dentro); S.fuentes.push(s); g.gain.setValueAtTime(1, y(t)); continue; }
    // Canción propia
    const { au, g: gan } = S.mia, ini = Math.min(S.ini, au.duration - 4), L = au.duration - ini, hecho = S.F.filter(z => z.t < x.t && (S.modo === 'para' ? z.f === 't' : z.f !== 'p')).reduce((a, z) => a + z.d, 0), pon = (dst, dur) => { s.buffer = au; s.loop = true; s.loopStart = ini; s.loopEnd = au.duration; s.connect(dst); s.start(y(t), ini + ((S.modo === 'vuelve' ? 0 : hecho) + dentro) % L); if (dur) s.stop(y(x.t + x.d) + .12); S.fuentes.push(s); };
    if (S.modo === 'baja') {
      if (x.f !== 'p' && !S.cont) { S.cont = s; pon(lp); }
      if (x.f !== 'p') { g.gain.setTargetAtTime(gan * (trab ? 1 : .4), y(t), .05); lp.frequency.setTargetAtTime(trab ? 18000 : 900, y(t), .07); }
    } else if (trab) { const e = X.createGain(); e.gain.setValueAtTime(0, y(t)); e.gain.linearRampToValueAtTime(gan, y(t) + .02); e.gain.setTargetAtTime(0, y(x.t + x.d) - .02, .025); e.connect(lp); pon(e, true); }
  }
  while (S.iQ < S.Q.length && S.Q[S.iQ][0] < H) { const [t, k, voz] = S.Q[S.iQ++], s = suena(k, S.t0 + t, v); if (s) { S.fuentes.push(s); if (voz) { du.gain.setTargetAtTime(.42, y(t - .04), .025); du.gain.setTargetAtTime(1, y(t + clips[k].duration - .1), .09); } } }
  const fin = S.F.total; if (!S.apaga && H > fin) { S.apaga = true; g.gain.setTargetAtTime(0, y(fin), .03); }
}
async function vela(si) { try { if (si) { if (!luz) { luz = await navigator.wakeLock.request('screen'); luz.addEventListener('release', () => { luz = null; }); } } else { await luz?.release(); luz = null; } } catch {} }
let hP;
async function empieza() {
  callaPrueba(); avisa(''); const x = audio(), b = $('empieza'); mudo.play().catch(() => {}); b.disabled = true; b.textContent = 'Cargando';
  try {
    const m = mia(), F = fases(), st = { F, Q: avisos(F), modo: A.modo, ini: m?.ini || 0, pausa: false }; await voces();
    if (m) st.mia = await abre(m); else { const n = necesita(), r = await Promise.all(n.map(([, ...a]) => trozo(A.can, ...a))); st.B = Object.fromEntries(n.map((q, i) => [q[0], r[i]])); }
    if (x.state !== 'running') await Promise.race([x.resume(), new Promise(r => setTimeout(r, 800))]);
    S = st; desde(0); $('marcha').hidden = false; document.body.style.overflow = 'hidden'; $('atras').hidden = $('salta').hidden = false; $('pausa').textContent = 'Pausa'; $('fin').textContent = 'Salir'; $('pausa').focus({ preventScroll: true });
    vela(true); clearInterval(hP); hP = setInterval(() => { if (S && !S.pausa && !document.hidden && X.state !== 'running') X.resume().catch(() => {}); programa(); dibuja(); }, 200); cuadro();
  } catch (e) { console.error(e); S = null; avisa('No se ha podido preparar la música. Prueba otra vez o elige otra canción.'); $('aviso').scrollIntoView({ block: 'center' }); }
  b.disabled = false; b.textContent = 'Empezar';
}
const NOM = { p: 'Prepárate', t: 'Trabajo', d: 'Descanso' }, pon = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
function cuadro() { if (!S) return; dibuja(); requestAnimationFrame(cuadro); }
let ult = 0;
function dibuja() {
  if (!S || S.cierre) return; const F = S.F, t = Math.max(0, ahora() - (X.outputLatency || 0));
  if (t >= F.total) { S.cierre = true; $('marcha').dataset.f = 'p'; pon('fase', 'Terminado'); pon('ronda', `${A.r * A.s} ${A.r * A.s > 1 ? 'rondas completadas' : 'ronda completada'}`); pon('num', reloj(F.total - A.prep)); $('num').className = 'l'; pon('queda', 'Buen trabajo'); pon('sig', ''); disco($('aro'), F.filter(x => x.f !== 'p' && !x.entre && x.s === 1)); $('atras').hidden = $('salta').hidden = true; $('pausa').textContent = 'Repetir'; $('fin').textContent = 'Volver'; vela(false); return; }
  const i = F.findIndex(x => t < x.t + x.d), x = F[i], q = Math.ceil(x.t + x.d - t - .001), sig = F[i + 1];
  $('marcha').dataset.f = x.f; pon('fase', x.entre ? 'Entre series' : NOM[x.f]);
  pon('ronda', (x.f === 't' ? 'Ronda ' : 'Viene la ronda ') + `${x.r} de ${A.r}` + (A.s > 1 ? `, serie ${x.s} de ${A.s}` : ''));
  const n = q >= 60 ? reloj(q) : String(q); pon('num', n); $('num').className = n.length > 2 ? 'l' : ''; pon('queda', S.pausa ? 'En pausa' : `Quedan ${reloj(F.total - t)}`);
  pon('sig', sig ? `Después: ${sig.f === 't' ? 'trabajo' : sig.entre ? 'descanso entre series' : 'descanso'}, ${corto(sig.d)}` : 'Es la última. ¡Hasta el final!');
  const h = performance.now(); if (h - ult > 60) { ult = h; const l = F.filter(z => z.f !== 'p' && !z.entre && z.s === x.s), j = l.indexOf(x); disco($('aro'), l, x.f === 'p' || x.entre ? 0 : j, j < 0 ? 0 : (t - x.t) / x.d); }
}
async function pausa() { if (!S) return; if (S.cierre) { cierra(); return empieza(); } S.pausa = !S.pausa; $('pausa').textContent = S.pausa ? 'Seguir' : 'Pausa'; if (S.pausa) { await X.suspend(); vela(false); } else { await X.resume(); vela(true); programa(); } dibuja(); }
async function mueve(d) { if (!S || S.cierre) return; const t = ahora(), F = S.F, i = Math.max(0, F.findIndex(x => t < x.t + x.d)); let j = i + d; if (d < 0 && t - F[i].t > 2) j = i; if (S.pausa) await pausa(); if (j >= F.length) return cierra(); desde(F[Math.max(0, j)].t); dibuja(); }
function cierra() { clearInterval(hP); if (S) { const s = S; S = null; s.fuentes.forEach(f => { try { f.stop(); } catch {} }); s.bus.g.disconnect(); s.bus.v.disconnect(); } if (X.state !== 'running') X.resume().catch(() => {}); mudo.pause(); vela(false); $('marcha').hidden = true; document.body.style.overflow = ''; $('empieza').focus({ preventScroll: true }); }
$('empieza').onclick = empieza; $('pausa').onclick = pausa; $('salta').onclick = () => mueve(1); $('atras').onclick = () => mueve(-1); $('fin').onclick = cierra;
addEventListener('keydown', e => { if (!S) return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) pausa(); } else if (e.key === 'ArrowRight') mueve(1); else if (e.key === 'ArrowLeft') mueve(-1); else if (e.key === 'Escape') cierra(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && !S.pausa && !S.cierre) { X.resume().catch(() => {}); vela(true); programa(); } });
window.__tabata = { get S() { return S; }, get X() { return X; }, get clips() { return clips; }, avisos, fases, A };
pinta(); calienta();
}
