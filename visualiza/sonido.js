// Sonidos hechos aquí mismo: disparo, apoyos, viento, respiración, público y la voz de salida.
let A = null, ruido, sal, llave, viento, publico, ajustes = { mudo: 0, fondo: 'todo', pasos: 1, voz: 1, aire: 1 };
export const cfgSonido = o => { Object.assign(ajustes, o); if (!A) return; llave.gain.setTargetAtTime(ajustes.mudo ? 0 : 1, A.currentTime, .02); if (!conViento()) viento.g.gain.setTargetAtTime(0, A.currentTime, .1); if (!conPublico()) publico.g.gain.setTargetAtTime(0, A.currentTime, .1); if (!ajustes.aire) quitaAire(.1); if (ajustes.mudo || !ajustes.voz) try { speechSynthesis.cancel(); } catch {} };
const conViento = () => ajustes.fondo === 'viento' || ajustes.fondo === 'todo', conPublico = () => ajustes.fondo === 'publico' || ajustes.fondo === 'todo';
export function despierta() {
  if (A) { A.resume?.(); return; }
  try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const n = A.sampleRate * 2, b = ruido = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  sal = A.createDynamicsCompressor(); llave = A.createGain(); llave.gain.value = ajustes.mudo ? 0 : 1; sal.connect(llave).connect(A.destination);   // todo lo de la carrera pasa por esta llave: cerrada, no suena nada
  const lazo = (tipo, f, q) => { const s = A.createBufferSource(), x = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; s.loop = true; x.type = tipo; x.frequency.value = f; x.Q.value = q; g.gain.value = 0; s.connect(x).connect(g).connect(sal); s.start(); return { x, g }; };
  viento = lazo('bandpass', 420, .5); publico = lazo('bandpass', 900, .35);
}
function golpe(f, dur, vol, tipo = 'lowpass', q = .7, pan = 0, luego = 0) { if (!A) return; const t = A.currentTime + luego, s = A.createBufferSource(), x = A.createBiquadFilter(), g = A.createGain(); s.buffer = ruido; x.type = tipo; x.frequency.value = f; x.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); let z = s.connect(x).connect(g); if (A.createStereoPanner) { const p = A.createStereoPanner(); p.pan.value = pan; z = z.connect(p); } z.connect(sal); s.start(t, Math.random()); s.stop(t + dur + .02); }
// el disparo: chasquido seco, cuerpo y el eco que vuelve de la grada
export function disparo() { if (!A) return; golpe(9000, .05, 3.2, 'lowpass', .5); golpe(2600, .14, 2.6, 'bandpass', .5); golpe(260, .4, 2.4); for (const [s, f, v, p] of [[.11, 1700, .5, .6], [.19, 1200, .34, -.6], [.31, 800, .22, .4], [.47, 560, .13, -.3]]) golpe(f, .34, v, 'lowpass', .6, p, s); }
export const paso = (pie, v, mio = 1) => { if (ajustes.pasos) { const p = pie === 'D' ? .3 : -.3; golpe(300 + v * 40, .13, (1.1 + v * .13) * mio, 'lowpass', .8, p); golpe(1500 + v * 90, .06, (.5 + v * .06) * mio, 'bandpass', .8, p); } };
export const roce = () => golpe(1500, .22, .12, 'bandpass', .6);
// ---------- grabaciones propias ----------
const GR = new Map(), BU = new Map(); let lazoR = null, lazoK = '', sueltos = [];
export const ponGrabacion = (k, r) => { BU.delete(k); r ? GR.set(k, r) : GR.delete(k); }, hayGrabacion = k => GR.has(k);
const aBuffer = r => { const b = A.createBuffer(1, r.d.length, r.rate), c = b.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = r.d[i] / 32768; return b; };
const buf = k => { if (!BU.has(k)) BU.set(k, aBuffer(GR.get(k))); return BU.get(k); };
export const lee = datos => new Promise((s, n) => { if (!A) return n(new Error('sin audio')); const p = A.decodeAudioData(datos, s, n); p?.catch?.(n); });
function toca(b, vol, bucle, a = sal) { const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.loop = !!bucle; g.gain.value = vol; s.connect(g).connect(a); s.start(); sueltos.push(s); s.onended = () => { sueltos = sueltos.filter(q => q !== s); }; return { s, g }; }
export const suena = r => { if (!A) return; calla(); toca(typeof r === 'string' ? buf(r) : aBuffer(r), .95, false, A.destination); };   // escuchar una grabación: suena aunque la carrera vaya en silencio
// ---------- respiración: la grabada, si la hay, o una hecha aquí ----------
function aire(dentro, dur, vol, cuando = 0) { if (!A) return; const t = A.currentTime + cuando, g = A.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * (dentro ? .6 : .18)); g.gain.linearRampToValueAtTime(vol * .55, t + dur * .75); g.gain.linearRampToValueAtTime(.0001, t + dur); g.connect(sal);
  for (const [f0, f1, q, v] of dentro ? [[900, 1500, 1.6, .8], [2300, 3300, 1.4, .8]] : [[760, 480, 1.3, 1.5], [1700, 1150, 1.6, .7]]) { const s = A.createBufferSource(), x = A.createBiquadFilter(), k = A.createGain(); s.buffer = ruido; s.loop = true; x.type = 'bandpass'; x.Q.value = q; x.frequency.setValueAtTime(f0, t); x.frequency.linearRampToValueAtTime(f1, t + dur); k.gain.value = v; s.connect(x).connect(k).connect(g); s.start(t, Math.random()); s.stop(t + dur + .05); sueltos.push(s); s.onended = () => { sueltos = sueltos.filter(q => q !== s); }; } }
export function respiraAntes(seg) { if (!A || !ajustes.aire) return; if (GR.has('resp|antes')) { pon('resp|antes', .8); return; } if (seg < 3.4) return aire(1, 1.2, .3); for (let t = 0; t + 3.2 < seg; t += 4) { aire(1, 1.3, .3, t); aire(0, 1.7, .34, t + 1.45); } }
function pon(k, vol) { if (lazoK === k) return; quitaAire(.05); lazoR = toca(buf(k), .0001, true); lazoR.g.gain.setTargetAtTime(vol, A.currentTime, .12); lazoK = k; }
export function quitaAire(seg = .25) { if (!lazoR) return; const { s, g } = lazoR, t = A.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, seg / 3); s.stop(t + seg + .05); lazoR = null; lazoK = ''; }
// una respiración cada cuatro apoyos: dos para coger aire y dos para soltarlo. f: parte de la carrera que llevas. dur: segundos por apoyo
export function respiraPaso(n, dur, f) { if (!A || !ajustes.aire) return; const vol = .16 + .42 * f; if (GR.has('resp|carrera')) { pon('resp|carrera', vol * 1.5); lazoR.g.gain.setTargetAtTime(.25 + .75 * f, A.currentTime, .4); lazoR.s.playbackRate.setTargetAtTime(.95 + .2 * f, A.currentTime, .4); return; } if (n % 2 === 0) aire(n % 4 === 0, Math.min(.75, dur * 1.85), vol * (n % 4 === 0 ? .8 : 1)); }
export function ambiente(v, emocion) { if (!A) return; const t = A.currentTime; viento.g.gain.setTargetAtTime(conViento() ? Math.min(.2, v * v * .0021) : 0, t, .15); viento.x.frequency.setTargetAtTime(260 + v * 62, t, .2); publico.g.gain.setTargetAtTime(conPublico() ? emocion * .13 : 0, t, .5); }
export function calla() { if (A) { viento.g.gain.setTargetAtTime(0, A.currentTime, .2); publico.g.gain.setTargetAtTime(0, A.currentTime, .4); } lazoR = null; lazoK = ''; for (const s of sueltos) try { s.stop(); } catch {} sueltos = []; try { speechSynthesis.cancel(); } catch {} }
// si la palabra está grabada, sale con esa voz
export function di(texto, siempre, k) { if (ajustes.mudo || (!siempre && !ajustes.voz)) return; if (A && k && GR.has(k)) { toca(buf(k), 1.25); return; } try { const u = new SpeechSynthesisUtterance(texto); u.lang = 'es-ES'; const v = speechSynthesis.getVoices().find(x => x.lang?.startsWith('es')); if (v) u.voice = v; u.rate = 1.05; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {} }
