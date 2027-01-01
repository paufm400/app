// Los apoyos del compañero, desde donde está: con auriculares o con las gafas se oye por dónde llega y a qué distancia.
let A = null, ruido, mudo = false;
export const calla = m => { mudo = m; };
export function despierta() {
  if (A) { A.resume?.(); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const n = A.sampleRate, b = ruido = A.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
}
export function oye(p, f) { if (!A) return; const L = A.listener, v = [p.x, p.y, p.z], w = [f.x, f.y, f.z, 0, 1, 0]; if (L.positionX) { ['positionX', 'positionY', 'positionZ'].forEach((k, i) => { L[k].value = v[i]; }); ['forwardX', 'forwardY', 'forwardZ', 'upX', 'upY', 'upZ'].forEach((k, i) => { L[k].value = w[i]; }); } else { L.setPosition(...v); L.setOrientation(...w); } }
export function paso(p, v) {
  if (mudo || !A || A.state !== 'running') return; const t = A.currentTime, P = A.createPanner(); P.panningModel = 'HRTF'; P.distanceModel = 'inverse'; P.refDistance = 2.5; P.rolloffFactor = 1.1; if (P.positionX) { P.positionX.value = p.x; P.positionY.value = .1; P.positionZ.value = p.z; } else P.setPosition(p.x, .1, p.z); P.connect(A.destination);
  for (const [tipo, f, dur, vol] of [['lowpass', 260 + v * 38, .13, 2.2], ['bandpass', 1500 + v * 90, .06, 1.1]]) { const s = A.createBufferSource(), x = A.createBiquadFilter(), g = A.createGain(); s.buffer = ruido; x.type = tipo; x.frequency.value = f; x.Q.value = .8; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(x).connect(g).connect(P); s.start(t, Math.random() * .8); s.stop(t + dur + .02); }
  setTimeout(() => P.disconnect(), 400);
}
export function aviso(bien) { if (mudo || !A || A.state !== 'running') return; const t = A.currentTime; (bien ? [660, 990] : [330]).forEach((f, i) => { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.0001, t + i * .1); g.gain.exponentialRampToValueAtTime(.16, t + i * .1 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .1 + .22); o.connect(g).connect(A.destination); o.start(t + i * .1); o.stop(t + i * .1 + .25); }); }
