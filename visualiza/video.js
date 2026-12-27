// Vídeos propios (gafas o cámara): se guardan solo en este aparato y se pasan a la velocidad de la carrera, con marcas de distancia.
export const idb = (modo, f) => new Promise((s, n) => { let q; try { q = indexedDB.open('visualiza-carrera', 1); } catch (e) { return n(e); } q.onupgradeneeded = () => q.result.createObjectStore('v'); q.onerror = () => n(q.error); q.onsuccess = () => { const t = q.result.transaction('v', modo), r = f(t.objectStore('v')); t.oncomplete = () => { s(r.result); q.result.close(); }; t.onerror = t.onabort = () => n(t.error); }; });
export class Video {
  constructor(el, cual) { this.el = el; this.cual = cual; this.M = {}; this.vuelta = false; this.hay = false; }
  async carga(prueba) { this.clave = prueba + '|' + this.cual; this.quitaDeLaVista(); let r = null; try { r = await idb('readonly', s => s.get(prueba + '|' + this.cual)); } catch {} if (r && this.clave === prueba + '|' + this.cual) this.pon(r); return this.hay; }
  quitaDeLaVista() { this.hay = false; this.M = {}; this.nombre = ''; this.vuelta = false; this.el.pause(); this.el.removeAttribute('src'); if (this.url) URL.revokeObjectURL(this.url); this.url = null; this.b = null; }
  pon(r) { this.quitaDeLaVista(); this.b = r.b; this.M = r.M || {}; this.vuelta = !!r.vuelta; this.nombre = r.nombre || 'vídeo'; this.url = URL.createObjectURL(r.b); this.el.src = this.url; this.el.muted = true; this.el.playsInline = true; this.el.load(); this.hay = true; }
  async guarda() { const r = { b: this.b, M: this.M, vuelta: this.vuelta, nombre: this.nombre }; await idb('readwrite', s => s.put(r, this.clave)); }
  async borra() { this.quitaDeLaVista(); try { await idb('readwrite', s => s.delete(this.clave)); } catch {} }
  puntos() { return Object.entries(this.M).map(([m, t]) => [+m, t]).sort((a, b) => a[0] - b[0]); }
  listo(D) { const L = this.puntos(), fin = this.vuelta ? 400 : D; return this.hay && L.length > 1 && L[0][0] === 0 && L[L.length - 1][0] === fin && L.every((p, i) => !i || p[1] > L[i - 1][1]); }
  // segundo del vídeo que toca a los d metros, y segundos de vídeo por metro
  en(d, D) { const L = this.puntos(); if (this.vuelta) d = d >= D ? 400 + d - D : d % 400; let i = 0; while (i < L.length - 2 && L[i + 1][0] <= d) i++; const k = (L[i + 1][1] - L[i][1]) / (L[i + 1][0] - L[i][0]); return [L[i][1] + (d - L[i][0]) * k, k]; }
  mueve(d, v, D, corre) { const e = this.el, [t, k] = this.en(d, D); if (e.readyState < 1) return; const x = Math.min(t, (e.duration || 1e9) - .05), dif = x - e.currentTime;
    if (!corre || v < .3) { if (!e.paused) e.pause(); if (Math.abs(dif) > .04 && !e.seeking) e.currentTime = x; return; }
    if (Math.abs(dif) > .35 && !e.seeking) e.currentTime = x; const r = Math.max(.1, Math.min(8, k * v * (this.vel || 1) + dif * 1.2)); if (Math.abs(e.playbackRate - r) > .015) try { e.playbackRate = r; } catch {} if (e.paused) e.play().catch(() => {}); }
}
