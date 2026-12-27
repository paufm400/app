// Cálculos sin pantalla: se prueban con node (pruebas/nucleo.js).
// Tiempos en milisegundos; aceleraciones en m/s².
const Nucleo = (() => {
  const media = a => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  const mediana = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (b[(n - 1) >> 1] + b[n >> 1]) / 2 : NaN; };
  const desv = a => { const m = media(a); return Math.sqrt(media(a.map(v => (v - m) ** 2))); };

  // Posición de reposo del acelerómetro (con gravedad) y su ruido
  function base(m) {
    const b = { x: media(m.map(s => s.x)), y: media(m.map(s => s.y)), z: media(m.map(s => s.z)) };
    b.ruido = Math.sqrt(media(m.map(s => dist(s, b) ** 2)));
    return b;
  }
  const dist = (s, b) => Math.hypot(s.x - b.x, s.y - b.y, s.z - b.z);

  // Primer empujón sobre el taco después del disparo t0.
  // o.umbral: lo que cuenta como movimiento. o.altavoz: lo que el propio disparo hace vibrar el móvil.
  const VENTANA_ALTAVOZ = 160;
  function detectaSalida(m, t0, o) {
    const quieto = m.filter(s => s.t >= t0 - 800 && s.t < t0 - 150);
    if (quieto.length < 5) return { tipo: 'sin-datos' };
    const b = base(quieto), umb = Math.max(o.umbral, 5 * b.ruido), alt = o.altavoz || 0;
    const v = m.filter(s => s.t >= t0 - 150 && s.t <= t0 + (o.max || 1500)).map(s => ({ t: s.t, d: dist(s, b) }));
    const curva = m.filter(s => s.t >= t0 - 300 && s.t <= t0 + 900).map(s => ({ t: s.t - t0, d: dist(s, b) }));
    const enAlt = t => t >= t0 && t < t0 + VENTANA_ALTAVOZ;
    for (let i = 0; i < v.length; i++) {
      const u = enAlt(v[i].t) ? Math.max(umb, 1.4 * alt) : umb;
      if (v[i].d <= u || (v[i + 1] && v[i + 1].d <= u * .6)) continue;
      // Hacia atrás, hasta donde empezó a subir
      const bajo = t => Math.max(3 * b.ruido, .25 * umb, enAlt(t) ? 1.1 * alt : 0);
      let j = i;
      while (j > 0 && v[j - 1].d > bajo(v[j - 1].t)) j--;
      let t = v[j].t;
      if (j > 0) {
        const p = v[j - 1], q = v[j], l = bajo(q.t);
        if (q.d > p.d && l > p.d) t = p.t + (q.t - p.t) * Math.min(1, (l - p.d) / (q.d - p.d));
      }
      const r = t - t0;
      return { tipo: r < (o.minimo ?? 100) ? 'nula' : 'ok', reaccion: r, pico: Math.max(...v.map(s => s.d)), curva, umbral: umb };
    }
    return { tipo: 'sin-movimiento', curva, umbral: umb };
  }

  // Relojes de dos móviles. El de meta pregunta (a), el de salida apunta (b, c) y vuelve (d).
  // Deriva supuesta entre relojes: 50 millonésimas.
  const DERIVA = 5e-5;
  class Relojes {
    constructor() { this.m = []; }
    vacia() { this.m = []; }
    apunta(a, b, c, d) {
      const vuelta = (d - a) - (c - b);
      if (!(vuelta >= 0) || vuelta > 5000) return;
      this.m.push({ dif: ((b - a) + (c - d)) / 2, vuelta, t: d });
      if (this.m.length > 300) this.m.splice(0, 100);
    }
    mejor(ahora) {
      let r = null;
      for (const s of this.m) { const e = s.vuelta / 2 + Math.abs(ahora - s.t) * DERIVA; if (!r || e < r.error) r = { dif: s.dif, error: e }; }
      return r;
    }
    aSalida(t) { const r = this.mejor(t); return r ? { t: t + r.dif, error: r.error } : null; }
  }

  // Cruce de la línea. Cada foto llega como tres columnas de luz (centro, izquierda y derecha).
  // Cuenta el cruce cuando algo alto y seguido (el tronco, no una mano) tapa la columna del centro.
  class Meta {
    constructor(alto = .2) { this.alto = alto; this.reinicia(); }
    reinicia() { this.f = null; this.prev = null; this.ocup = 0; this.libre = true; this.n = 0; }
    static tramo(col, fondo) {
      let mejor = 0, act = 0, hueco = 0, camb = 0;
      for (let i = 0; i < col.length; i++) {
        if (Math.abs(col[i] - fondo[i]) > 20) { act += 1 + hueco; hueco = 0; camb++; if (act > mejor) mejor = act; }
        else if (act && ++hueco > 2) { act = 0; hueco = 0; }
      }
      return { tramo: mejor / col.length, camb: camb / col.length };
    }
    foto(t, cols) {
      this.n++;
      if (!this.f) { this.f = cols.map(c => Float32Array.from(c)); return null; }
      const r = cols.map((c, i) => Meta.tramo(c, this.f[i])), v = r[0].tramo;
      const luz = r.every(x => x.camb > .75); // ha cambiado la luz de toda la imagen
      let a = v < this.alto / 2 ? .08 : 0;
      if (luz) a = 1;
      if (v >= this.alto) { this.ocup ||= t; if (t - this.ocup > 2000) a = .2; } else this.ocup = 0;
      if (a) this.f.forEach((f, k) => { for (let i = 0; i < f.length; i++) f[i] += a * (cols[k][i] - f[i]); });
      let cruce = null;
      if (this.n < 15 || luz) { this.prev = null; return null; }
      if (this.libre && v >= this.alto) {
        const p = this.prev;
        cruce = p && v > p.v ? p.t + (t - p.t) * Math.max(0, Math.min(1, (this.alto - p.v) / (v - p.v))) : t;
        this.libre = false; this.ult = t;
      } else if (!this.libre && v < this.alto / 2 && t - this.ult > 700) this.libre = true;
      this.prev = { t, v };
      this.v = v;
      return cruce;
    }
  }

  // Retardo de la cámara: destellos con hora conocida frente a la luz que ve la cámara
  function retardoCamara(luces, destellos) {
    const vs = luces.map(l => l.v), min = Math.min(...vs), max = Math.max(...vs);
    if (max - min < 25) return null;
    const medio = (min + max) / 2, r = [];
    for (const at of destellos) {
      const i = luces.findIndex((l, k) => k > 0 && l.t > at - 60 && l.v > medio && luces[k - 1].v <= medio);
      if (i > 0 && luces[i].t - at < 400) r.push((luces[i].t + luces[i - 1].t) / 2 - at);
    }
    return r.length >= 4 ? { ms: mediana(r), n: r.length, desv: desv(r) } : null;
  }

  // Primer movimiento de un arranque sin disparo (relevo). Se le van dando las muestras según llegan.
  // El reposo se mide sobre la marcha, porque quien espera el relevo se gira y se balancea antes de salir.
  // Solo cuenta si el movimiento sigue durante 300 ms; devuelve la hora en que empezó.
  class Arranque {
    constructor(umbral = 4) { this.u = umbral; this.vacia(); }
    vacia() { this.b = []; this.c = null; this.listo = true; }
    quieto(t, ms) { const w = this.b.filter(s => s.t >= t - ms); return w.length >= 8 && w[0].t < t - ms * .7 && Math.sqrt(media(w.map(s => dist(s, base(w)) ** 2))) < .9; }
    mete(s) {
      const b = this.b; if (b.length && s.t - b[b.length - 1].t > 300) this.vacia();
      this.b.push(s); while (this.b[0].t < s.t - 1500) this.b.shift();
      if (this.c) {
        if (s.t - this.c.t < 300) return null;
        const w = this.b.filter(x => x.t >= this.c.t && x.t <= this.c.t + 300), r = this.c; this.c = null;
        if ([0, 1, 2, 3].filter(k => w.some(x => x.t >= r.t + 75 * k && x.t <= r.t + 75 * (k + 1) && dist(x, r.base) > this.u * .7)).length < 4) return null; // un golpe suelto no dura
        this.listo = false; return r.t;
      }
      if (!this.listo) { if (this.quieto(s.t, 500)) this.listo = true; return null; }
      const q = this.b.filter(x => x.t >= s.t - 750 && x.t <= s.t - 220); if (q.length < 6) return null;
      const r = base(q), v = this.b.filter(x => x.t > s.t - 220).map(x => ({ t: x.t, d: dist(x, r) })), n = v.length;
      if (n < 3 || v[n - 1].d < this.u || v[n - 2].d < this.u * .6) return null;
      const bajo = Math.min(this.u * .5, Math.max(3 * r.ruido, .2 * this.u)); let j = n - 1; while (j > 0 && v[j - 1].d > bajo) j--;
      let t = v[j].t; if (j > 0 && v[j].d > v[j - 1].d) t = v[j - 1].t + (v[j].t - v[j - 1].t) * Math.max(0, Math.min(1, (bajo - v[j - 1].d) / (v[j].d - v[j - 1].d)));
      this.c = { t, base: r }; return null;
    }
  }

  // Atención en «Caza luces»: toques {t: segundo en que salió la luz, r: respuesta en ms} en tramos iguales.
  // Hay bajón cuando un tramo, y también la media de lo que queda, va un 15 % y 30 ms por encima del principio
  // (25 % y 60 ms en 10 s, que tiene pocos toques por tramo).
  const TRAMO = { 10: 2, 20: 4, 30: 5, 40: 8, 50: 10, 60: 10 };
  function atencion(toques, dur) {
    const paso = TRAMO[dur] || dur / 5, n = Math.round(dur / paso), tr = Array.from({ length: n }, () => []);
    toques.forEach(x => tr[Math.min(n - 1, Math.max(0, Math.floor(x.t / paso)))].push(x.r));
    const tramos = tr.map((v, i) => ({ de: i * paso, a: (i + 1) * paso, n: v.length, r: v.length ? media(v) : null }));
    let k = 1; while (k < n - 1 && tr.slice(0, k).flat().length < 6) k++; // el principio: los primeros tramos hasta juntar 6 toques
    const ini = tr.slice(0, k).flat(), fin = tr.slice(-Math.max(1, Math.round(n / 3))).flat(); if (ini.length < 3 || fin.length < 3) return { tramos };
    const inicio = media(ini), lim = dur > 10 ? Math.max(inicio * 1.15, inicio + 30) : Math.max(inicio * 1.25, inicio + 60); let baja = null;
    for (let i = k; i < n && baja == null; i++) if (tr[i].length > 1 && media(tr[i]) > lim && media(tr.slice(i).flat()) > lim) baja = tramos[i].de;
    return { tramos, inicio, final: media(fin), baja };
  }

  // Del disparo a la meta: descarta lo imposible (a más de 13 m/s de media)
  const posible = (dist, ms) => ms >= dist / 13 * 1000 && ms < 90000;

  return { media, mediana, desv, base, dist, detectaSalida, Relojes, Meta, retardoCamara, Arranque, atencion, posible };
})();
if (typeof module !== 'undefined') module.exports = Nucleo;
