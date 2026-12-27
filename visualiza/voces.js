// Grabaciones propias: las palabras clave con la voz de quien corre y su respiración. Se quedan en este aparato.
import { idb } from './video.js';
import * as S from './sonido.js';
export const llave = t => 'voz|' + String(t).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
export const RESP = [['resp|antes', 'Antes de salir', 'Tranquila y profunda, como en los tacos. Entre 5 y 10 segundos.', 15], ['resp|carrera', 'En carrera', 'Grábala al acabar una serie, o imitándola. Entre 10 y 20 segundos. Se repite hasta la meta y va subiendo.', 30]];
const $ = i => document.getElementById(i);
export async function cargaTodas() { try { const K = await idb('readonly', s => s.getAllKeys()); for (const k of K) if (/^(voz|resp)\|/.test(k)) { const r = await idb('readonly', s => s.get(k)); if (r?.d) S.ponGrabacion(k, r); } } catch {} }
export async function borra(k) { S.ponGrabacion(k, null); try { await idb('readwrite', s => s.delete(k)); } catch {} }

// quita el silencio de los lados, iguala el volumen y lo deja en mono de 16 bits
export function recorta(x, rate, pico = .8) {
  let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (m < .004) return null; const w = Math.round(rate * .02), alto = Math.max(.003, m * .06); let a = 0, b = x.length;
  const hay = i => { let s = 0; const f = Math.min(x.length, i + w); for (let j = i; j < f; j++) s += x[j] * x[j]; return Math.sqrt(s / (f - i)) > alto; };
  while (a + w < b && !hay(a)) a += w; while (b - w > a && !hay(b - w)) b -= w; a = Math.max(0, a - w * 2); b = Math.min(x.length, b + w * 4); const d = new Int16Array(b - a), f = w / 2; for (let i = a; i < b; i++) d[i - a] = Math.max(-1, Math.min(1, x[i] / m * pico * Math.min(1, (i - a) / f, (b - i) / f))) * 32767; return { rate, d };
}
let G = null;
const estado = (t, mal) => { $('gE').textContent = t; $('gE').classList.toggle('aviso', !!mal); };
const botones = () => { $('gEmp').textContent = G.rec ? 'Parar' : G.r ? 'Repetir' : 'Grabar'; $('gEmp').classList.toggle('viva', !!G.rec); $('gOir').hidden = $('gOk').hidden = !G.r || !!G.rec; };
function suelta() { if (!G) return; clearInterval(G.reloj); G.flujo?.getTracks().forEach(t => t.stop()); G.flujo = null; }
async function usa(blob) { const yo = G; estado('Preparando…'); let b = null; try { b = await S.lee(await blob.arrayBuffer()); } catch {} if (G !== yo) return; const r = b && recorta(b.getChannelData(0).subarray(0, Math.round(b.sampleRate * G.max)), b.sampleRate); G.r = r || G.r; botones(); if (!b) return estado('Este navegador no puede leer ese sonido. Prueba con otro archivo.', 1); if (!r) return estado('No se oye nada. Acércate más y repite.', 1); estado(`Listo: ${(r.d.length / r.rate).toFixed(1).replace('.', ',')} s. Escúchalo y guárdalo.`); S.suena(r); }
async function empieza() {
  S.despierta(); S.calla(); if (G.rec) return G.rec.stop(); const yo = G; let f;
  try { f = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
  catch (e) { return estado(e?.name === 'NotFoundError' ? 'No encuentro ningún micrófono. Puedes elegir un archivo.' : 'El micrófono no está disponible. Si acabas de dar permiso, toca Grabar otra vez. ' + (/claude/.test(location.hostname + document.referrer) ? 'Dentro de la app de Claude no funciona: abre el enlace en Safari o en Chrome, o elige un archivo grabado con el móvil.' : 'Si dijiste que no, dale permiso a esta página en los ajustes de Safari o de Chrome. También puedes elegir un archivo grabado con el móvil.'), 1); }
  if (G !== yo) return f.getTracks().forEach(t => t.stop()); G.flujo = f; const T = [], rec = G.rec = new MediaRecorder(f), t0 = Date.now(); rec.ondataavailable = e => e.data.size && T.push(e.data);
  rec.onstop = () => { suelta(); if (G !== yo) return; G.rec = null; botones(); usa(new Blob(T, { type: rec.mimeType })); }; rec.start(); botones();
  const di = () => { const s = (Date.now() - t0) / 1000; estado(`Grabando… ${Math.floor(s)} s`); if (s >= yo.max && rec.state === 'recording') rec.stop(); }; di(); G.reloj = setInterval(di, 200);
}
const cierra = () => { const g = G; suelta(); G = null; if (g?.rec?.state === 'recording') g.rec.stop(); S.calla(); if ($('grabador').open) $('grabador').close(); };
export function abre(k, titulo, texto, max, alGuardar) { G = { k, max, alGuardar, r: null }; $('gT').textContent = titulo; $('gX').textContent = texto; estado(''); botones(); $('grabador').showModal(); }
$('gEmp').onclick = empieza; $('gOir').onclick = () => { S.despierta(); S.suena(G.r); }; $('gNo').onclick = cierra; $('grabador').oncancel = e => { e.preventDefault(); cierra(); };
$('gF').onchange = e => { const f = e.target.files?.[0]; e.target.value = ''; if (f && G && !G.rec) { S.despierta(); usa(f); } };
$('gOk').onclick = async () => { const { k, r, alGuardar } = G; S.ponGrabacion(k, r); let bien = true; try { await navigator.storage?.persist?.(); } catch {} try { await idb('readwrite', s => s.put(r, k)); } catch { bien = false; } cierra(); alGuardar(bien); };
