// Cámara y tiempos con vídeo · módulo compartido (app del atleta y Entrenador).
// Todo se hace en el móvil: el vídeo no se sube a ningún sitio; a la ficha solo pasan los tiempos.
(function (G) {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { if (v == null || v === '') return null; const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : null; };
const n = (x, d) => (x == null || !isFinite(x)) ? '—' : Number(x).toLocaleString('es-ES', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
const mediana = L => { if (!L.length) return null; const s = L.slice().sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// 5,983 · 1:02,345 (siempre con coma; lo entienden las casillas de los tests)
function fS(t, dec) {
  if (t == null || !isFinite(t)) return '—';
  const D = dec == null ? 2 : dec, k = Math.pow(10, D), u = Math.round(Math.abs(t) * k), s = u / k, m = Math.floor(s / 60 + 1e-9), r = (s - m * 60).toFixed(D).replace('.', ',');
  return (t < 0 && u ? '−' : '') + (m ? m + ':' + r.padStart(D ? D + 3 : 2, '0') : r);
}

// ---------- la hora exacta de cada fotograma: MP4 / MOV ----------
const trozo = async (f, a, b) => new DataView(await f.slice(a, b).arrayBuffer());
const u32 = (d, o) => d.getUint32(o), u64 = (d, o) => d.getUint32(o) * 4294967296 + d.getUint32(o + 4), i64 = (d, o) => d.getInt32(o) * 4294967296 + d.getUint32(o + 4);
const t4 = (d, o) => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3));
function cajas(d, a, b) {   // [{k, a, b, n}] con el contenido de cada caja entre a y b
  const L = [];
  for (let o = a; o + 8 <= b;) {
    let t = u32(d, o), h = 8;
    if (t === 1) { if (o + 16 > b) break; t = u64(d, o + 8); h = 16; } else if (t === 0) t = b - o;
    if (t < h) break;
    L.push({ k: t4(d, o + 4), n: u32(d, o + 4), a: o + h, b: Math.min(b, o + t) }); o += t;
  }
  return L;
}
const caja = (d, a, b, k) => cajas(d, a, b).find(x => x.k === k) || null;
const baja = (d, c, ...ks) => { for (const k of ks) { c = c && caja(d, c.a, c.b, k); } return c; };
function pista(d, tk, escMov) {
  const p = { id: 0, tipo: '', ts: 1, dts: [], cts: [], tam: null, mt: 0, vacio: 0, dDur: 0, dTam: 0 };
  const hd = caja(d, tk.a, tk.b, 'tkhd'); if (hd) p.id = u32(d, hd.a + (d.getUint8(hd.a) === 1 ? 20 : 12));
  const md = caja(d, tk.a, tk.b, 'mdia'); if (!md) return p;
  const mh = caja(d, md.a, md.b, 'mdhd'); if (mh) p.ts = u32(d, mh.a + (d.getUint8(mh.a) === 1 ? 20 : 12)) || 1;
  const hl = caja(d, md.a, md.b, 'hdlr'); if (hl) p.tipo = t4(d, hl.a + 8);
  const el = baja(d, tk, 'edts', 'elst');
  if (el) {
    const v1 = d.getUint8(el.a) === 1, c = u32(d, el.a + 4);
    for (let i = 0, o = el.a + 8; i < c && o + (v1 ? 20 : 12) <= el.b; i++, o += v1 ? 20 : 12) {
      const du = v1 ? u64(d, o) : u32(d, o), mt = v1 ? i64(d, o + 8) : d.getInt32(o + 4);
      if (mt < 0) { p.vacio += du / (escMov || 1); continue; }
      p.mt = mt; break;
    }
  }
  const sb = baja(d, md, 'minf', 'stbl'); if (!sb) return p;
  const st = caja(d, sb.a, sb.b, 'stts');
  if (st) { const c = u32(d, st.a + 4); let t = 0; for (let i = 0, o = st.a + 8; i < c && o + 8 <= st.b; i++, o += 8) { const k = u32(d, o), de = u32(d, o + 4); for (let j = 0; j < k; j++) { p.dts.push(t); t += de; } } p.fin = t; }
  const ct = caja(d, sb.a, sb.b, 'ctts');
  if (ct) { const c = u32(d, ct.a + 4); for (let i = 0, o = ct.a + 8; i < c && o + 8 <= ct.b; i++, o += 8) { const k = u32(d, o), x = d.getInt32(o + 4); for (let j = 0; j < k; j++) p.cts.push(x); } }
  if (p.tipo === 'soun') {   // para oír el disparo: dónde está cada trozo de audio
    const sz = caja(d, sb.a, sb.b, 'stsz'), sc = caja(d, sb.a, sb.b, 'stsc'), co = caja(d, sb.a, sb.b, 'stco'), c6 = caja(d, sb.a, sb.b, 'co64'), sd = caja(d, sb.a, sb.b, 'stsd');
    if (sz) { const f = u32(d, sz.a + 4), c = u32(d, sz.a + 8); p.tam = []; for (let i = 0; i < c; i++) p.tam.push(f || u32(d, sz.a + 12 + 4 * i)); }
    if (sc) { const c = u32(d, sc.a + 4); p.stsc = []; for (let i = 0, o = sc.a + 8; i < c && o + 12 <= sc.b; i++, o += 12) p.stsc.push([u32(d, o), u32(d, o + 4)]); }
    if (co || c6) { const x = co || c6, c = u32(d, x.a + 4); p.off = []; for (let i = 0; i < c; i++) p.off.push(co ? u32(d, x.a + 8 + 4 * i) : u64(d, x.a + 8 + 8 * i)); }
    if (sd) { const e = cajas(d, sd.a + 8, sd.b)[0]; if (e) { p.cod = e.k; p.asc = asc(d, e); } }
  }
  return p;
}
function asc(d, e) {   // la configuración del AAC (dentro de «esds», a veces dentro de «wave»)
  const v = d.getUint16(e.a + 8), z = e.a + (v === 1 ? 44 : v === 2 ? 64 : 28); let es = caja(d, z, e.b, 'esds');
  if (!es) { const w = caja(d, z, e.b, 'wave'); if (w) es = caja(d, w.a, w.b, 'esds'); }
  if (!es) return null;
  const des = o => { let l = 0, q = o + 1; for (let i = 0; i < 4; i++) { const x = d.getUint8(q++); l = l << 7 | x & 127; if (!(x & 128)) break; } return { t: d.getUint8(o), a: q, b: q + l }; };
  try {
    const e3 = des(es.a + 4); if (e3.t !== 3) return null; const fl = d.getUint8(e3.a + 2); let o = e3.a + 3 + (fl & 128 ? 2 : 0) + (fl & 32 ? 2 : 0); if (fl & 64) o += 1 + d.getUint8(o);
    const e4 = des(o); if (e4.t !== 4) return null; const e5 = des(e4.a + 13); if (e5.t !== 5) return null;
    const x = d.getUint8(e5.a) << 8 | d.getUint8(e5.a + 1), fr = x >> 7 & 15, ch = x >> 3 & 15; return fr < 13 && ch > 0 ? { fr, ch } : null;
  } catch (_) { return null; }
}
function capturaFps(d, a, b) {   // a cuántos fps grabó de verdad: lo apuntan Android y Samsung en los vídeos a cámara lenta
  const ud = caja(d, a, b, 'udta');
  for (const me of [caja(d, a, b, 'meta'), ud && caja(d, ud.a, ud.b, 'meta')]) {
    if (!me) continue;
    const z = me.a + 8 <= me.b && t4(d, me.a + 4) === 'hdlr' ? me.a : me.a + 4, ks = caja(d, z, me.b, 'keys'), il = caja(d, z, me.b, 'ilst');
    if (ks && il) {
      const c = u32(d, ks.a + 4), N = []; for (let i = 0, o = ks.a + 8; i < c && o + 8 <= ks.b; i++) { const t = u32(d, o); let s = ''; for (let q = o + 8; q < o + t && q < ks.b; q++) s += String.fromCharCode(d.getUint8(q)); N.push(s); if (t < 8) break; o += t; }
      for (const it of cajas(d, il.a, il.b)) if (N[it.n - 1] === 'com.android.capture.fps') { const da = caja(d, it.a, it.b, 'data'); if (da) { const ty = u32(d, da.a); let f = null; if (ty === 23) f = d.getFloat32(da.a + 8); else if (ty === 1) { let x = ''; for (let q = da.a + 8; q < da.b; q++) x += String.fromCharCode(d.getUint8(q)); f = parseFloat(x); } if (f >= 20 && f <= 2000) return f; } }
    }
  }
  const sm = ud && caja(d, ud.a, ud.b, 'smta');
  if (sm) { const sa = caja(d, sm.a + 4, sm.b, 'saut'); if (sa && sa.b - sa.a >= 6) { const m = d.getUint8(sa.a + 5); if (m === 12) return 240; if (m === 13) return 120; } }
  return null;
}
async function leeMp4(f) {
  const tope = f.size, P = {}; let mv = null, escMov = 1, cap = null, vi = null, au = null, k0 = 0, frag = 0;
  for (let o = 0; o + 8 <= tope && k0 < 200000; k0++) {
    const c = await trozo(f, o, Math.min(tope, o + 16)); let t = u32(c, 0), h = 8; const k = t4(c, 4);
    if (!k0 && !['ftyp', 'moov', 'mdat', 'free', 'wide', 'skip', 'pnot'].includes(k)) return null;
    if (t === 1) { t = u64(c, 8); h = 16; } else if (t === 0) t = tope - o;
    if (t < h) break;
    if (k === 'moov' && !mv) {
      const d = await trozo(f, o + h, Math.min(tope, o + t)), b = d.byteLength; mv = d;
      const mh = caja(d, 0, b, 'mvhd'); if (mh) escMov = u32(d, mh.a + (d.getUint8(mh.a) === 1 ? 20 : 12)) || 1;
      for (const tk of cajas(d, 0, b).filter(x => x.k === 'trak')) { const p = pista(d, tk, escMov); P[p.id] = p; if (p.tipo === 'vide' && !vi) vi = p; if (p.tipo === 'soun' && (!au || (!au.asc && p.asc))) au = p; }
      const mx = caja(d, 0, b, 'mvex'); if (mx) for (const x of cajas(d, mx.a, mx.b)) if (x.k === 'trex') { const p = P[u32(d, x.a + 4)]; if (p) { p.dDur = u32(d, x.a + 12); p.dTam = u32(d, x.a + 16); } }
      cap = capturaFps(d, 0, b);
    } else if (k === 'moof') {
      frag++; const d = await trozo(f, o + h, Math.min(tope, o + t));
      for (const tf of cajas(d, 0, d.byteLength).filter(x => x.k === 'traf')) {
        const th = caja(d, tf.a, tf.b, 'tfhd'); if (!th) continue; const fl = u32(d, th.a) & 0xffffff, p = P[u32(d, th.a + 4)]; if (!p) continue;
        let q = th.a + 8, dd = p.dDur; if (fl & 1) q += 8; if (fl & 2) q += 4; if (fl & 8) { dd = u32(d, q); q += 4; }
        const td = caja(d, tf.a, tf.b, 'tfdt'); let base = td ? (d.getUint8(td.a) === 1 ? u64(d, td.a + 4) : u32(d, td.a + 4)) : (p.fin || 0);
        for (const tr of cajas(d, tf.a, tf.b).filter(x => x.k === 'trun')) {
          const v = d.getUint8(tr.a), g = u32(d, tr.a) & 0xffffff, c = u32(d, tr.a + 4); let r = tr.a + 8; if (g & 1) r += 4; if (g & 4) r += 4;
          for (let i = 0; i < c && r <= tr.b; i++) { let du = dd, ct = 0; if (g & 256) { du = u32(d, r); r += 4; } if (g & 512) r += 4; if (g & 1024) r += 4; if (g & 2048) { ct = v ? d.getInt32(r) : u32(d, r); r += 4; } p.dts.push(base); p.cts[p.dts.length - 1] = ct; base += du; }
        }
        p.fin = base;
      }
    }
    o += t;
  }
  if (!vi || !vi.dts.length) return null;
  const pres = p => p.dts.map((x, i) => (x + (p.cts[i] || 0) - p.mt) / p.ts + p.vacio);
  const pts = pres(vi).sort((a, b) => a - b), dt = dtDe(pts);
  if (au && au.dts.length) { au.t0 = (au.dts[0] - au.mt) / au.ts + au.vacio; if (frag || !au.tam || !au.stsc || !au.off) au.asc = null; }
  return { cont: 'mp4', pts: pts.filter(t => t > -dt / 2), cap, au: au && au.dts.length ? au : null };
}
// ---------- WebM (lo que graba Chrome en algunos móviles) ----------
async function leeWebm(f) {
  if (f.size > 700 * 1048576) return null;
  const c = await trozo(f, 0, 4); if (c.byteLength < 4 || u32(c, 0) !== 0x1A45DFA3) return null;
  const d = new DataView(await f.arrayBuffer()), N = d.byteLength;
  const id = o => { const x = d.getUint8(o), l = x >= 128 ? 1 : x >= 64 ? 2 : x >= 32 ? 3 : 4; let v = 0; for (let i = 0; i < l; i++) v = v * 256 + d.getUint8(o + i); return [v, l]; };
  const vi = (o, crudo) => { const x = d.getUint8(o); let l = 1; while (l <= 8 && !(x & (256 >> l))) l++; let v = x & ((256 >> l) - 1), todo = v === (256 >> l) - 1; for (let i = 1; i < l; i++) { const y = d.getUint8(o + i); if (y !== 255) todo = false; v = v * 256 + y; } return [todo && !crudo ? Infinity : v, l]; };
  const ui = (a, b) => { let v = 0; for (let i = a; i < b; i++) v = v * 256 + d.getUint8(i); return v; };
  let esc2 = 1e6, pv = null, base = 0; const T = [];
  const anda = (a, b) => {
    for (let o = a; o + 2 <= b;) {
      const [k, l] = id(o), [t, m] = vi(o + l), z = o + l + m, fin = Math.min(b, t === Infinity ? b : z + t);
      if (k === 0x18538067 || k === 0x1549A966 || k === 0x1654AE6B || k === 0x1F43B675 || k === 0xA0) {
        if (k === 0x1F43B675 && t === Infinity) { o = z; continue; }   // sin tamaño: sigue leyendo aquí mismo
        anda(z, fin);
      } else if (k === 0x2AD7B1) esc2 = ui(z, fin);
      else if (k === 0xE7) base = ui(z, fin);
      else if (k === 0xAE) { let nu = 0, ti = 0; for (let q = z; q + 2 <= fin;) { const [kk, ll] = id(q), [tt, mm] = vi(q + ll), zz = q + ll + mm; if (kk === 0xD7) nu = ui(zz, zz + tt); else if (kk === 0x83) ti = ui(zz, zz + tt); q = zz + tt; } if (ti === 1 && pv == null) pv = nu; }
      else if (k === 0xA3 || k === 0xA1) { const [tr, mm] = vi(z, true); if (tr === pv) T.push((base + d.getInt16(z + mm)) * esc2 / 1e9); }
      if (t === Infinity) { o = N; break; } o = z + t;
    }
  };
  try { anda(0, N); } catch (_) { }
  return T.length ? { cont: 'webm', pts: T.sort((a, b) => a - b), cap: null, au: null } : null;
}
const dtDe = P => { const D = []; for (let i = 1; i < P.length; i++) if (P[i] > P[i - 1]) D.push(P[i] - P[i - 1]); return mediana(D) || 1 / 30; };
const NOM = [24, 25, 30, 48, 50, 60, 100, 120, 200, 240, 480, 960];
const fpsNom = f => { const c = NOM.reduce((a, b) => Math.abs(b - f) < Math.abs(a - f) ? b : a); return Math.abs(c - f) / c < 0.035 ? c : Math.round(f * 10) / 10; };
async function lee(f) {
  let R = null; try { R = await leeMp4(f); } catch (_) { R = null; }
  if (!R) try { R = await leeWebm(f); } catch (_) { R = null; }
  if (!R || R.pts.length < 2) return null;
  const P = R.pts, dt = dtDe(P); let sal = 0; for (let i = 1; i < P.length; i++) if (P[i] - P[i - 1] > dt * 1.6) sal++;
  R.dt = dt; R.fps = fpsNom((P.length - 1) / (P[P.length - 1] - P[0]) > 0.9 / dt ? (P.length - 1) / (P[P.length - 1] - P[0]) : 1 / dt); R.saltos = sal; R.dur = P[P.length - 1] - P[0] + dt; return R;
}
// el tiempo real por cada segundo de vídeo: 1 si se ve a velocidad normal; 0,125 si se grabó a 240 y el archivo va a 30.
// Devuelve {k, fps, duda}: con duda, hay que preguntar cómo se ve
function escalaDe(R, elegido) {
  if (R.cap && R.fps < R.cap * 0.7) return { k: R.fps / R.cap, fps: fpsNom(R.cap), auto: true };
  if (R.fps >= elegido * 0.8 || R.fps >= 100) return { k: 1, fps: R.fps };
  return { k: 1, fps: R.fps, duda: true };
}

// ---------- el disparo por el sonido ----------
function adts(p, tr) {   // junta los trozos de AAC con su cabecera, para poder oírlos sin leer el vídeo entero
  const { fr, ch } = p.asc; let tot = 0; for (const x of p.tam) tot += x + 7; const u = new Uint8Array(tot); let o = 0;
  for (const { u8, tams } of tr) { let q = 0; for (const s of tams) { const l = s + 7; u[o] = 0xFF; u[o + 1] = 0xF1; u[o + 2] = 1 << 6 | fr << 2 | ch >> 2; u[o + 3] = (ch & 3) << 6 | l >> 11; u[o + 4] = l >> 3 & 255; u[o + 5] = (l & 7) << 5 | 31; u[o + 6] = 0xFC; u.set(u8.subarray(q, q + s), o + 7); q += s; o += l; } }
  return u;
}
async function sacaAac(f, p) {
  const tr = []; let i = 0, r = 0;
  for (let c = 0; c < p.off.length && i < p.tam.length; c++) {
    while (r + 1 < p.stsc.length && p.stsc[r + 1][0] <= c + 1) r++;
    const tams = p.tam.slice(i, i + p.stsc[r][1]); i += tams.length; const t = tams.reduce((a, b) => a + b, 0);
    tr.push({ u8: new Uint8Array(await f.slice(p.off[c], p.off[c] + t).arrayBuffer()), tams });
  }
  return adts(p, tr);
}
function golpes(x, sr) {   // los arranques bruscos de sonido (un disparo, una claqueta, una palmada): [{t, f}] por orden de fuerza
  const w = Math.max(1, Math.round(sr / 1000)), N = Math.floor((x.length - 1) / w), e = new Float32Array(N); let mx = 0;
  for (let j = 0; j < N; j++) { let s = 0; for (let i = j * w + 1; i <= (j + 1) * w; i++) { const y = x[i] - x[i - 1]; s += y * y; } e[j] = Math.sqrt(s / w); if (e[j] > mx) mx = e[j]; }
  if (!(mx > 0)) return [];
  const ac = new Float64Array(N + 1); for (let j = 0; j < N; j++) ac[j + 1] = ac[j] + e[j];
  const L = [];
  for (let j = 0; j < N; j++) { const a = Math.max(0, j - 80), b = Math.max(0, j - 2), bg = b > a ? (ac[b] - ac[a]) / (b - a) : 0; const pk = Math.max(e[j], e[j + 1] || 0, e[j + 2] || 0); if (e[j] > 4 * bg + mx * 0.02 && pk > mx * 0.12) { L.push({ t: j * w / sr, f: pk / (bg + mx * 0.02) * pk }); j += 60; } }
  return L.sort((a, b) => b.f - a.f).slice(0, 5);
}
async function disparos(f, R) {   // tiempos del vídeo (s) donde suena un golpe, del más claro al menos
  const AC = G.OfflineAudioContext || G.webkitOfflineAudioContext; if (!AC) return null;
  const cx = new AC(1, 48000, 48000), dec = b => new Promise((ok, ko) => { const p = cx.decodeAudioData(b, ok, ko); if (p && p.then) p.then(ok, ko); });
  let bf = null, t0 = 0;
  if (R && R.au && R.au.asc) try { bf = await dec((await sacaAac(f, R.au)).buffer); t0 = R.au.t0; } catch (_) { bf = null; }
  if (!bf) { if (f.size > 150 * 1048576) return null; try { bf = await dec(await f.arrayBuffer()); t0 = 0; } catch (_) { return null; } }
  let x = bf.getChannelData(0); if (bf.numberOfChannels > 1) { const y = bf.getChannelData(1), z = new Float32Array(x.length); for (let i = 0; i < z.length; i++) z[i] = (x[i] + y[i]) / 2; x = z; }
  return golpes(x, bf.sampleRate).map(g => ({ t: g.t + t0, f: g.f })).filter(g => g.t > 0);
}
const vSon = tc => 331.3 + 0.606 * (tc == null ? 20 : tc);   // m/s

// ---------- buscar en la imagen: el fogonazo o el primer movimiento ----------
// L: muestras [Float32Array de grises]; devuelve el índice del primer cambio claro frente a cómo estaba al principio
function cambio(L, o) {
  const N = L.length, b = Math.min(o.base || 6, N - 2); if (b < 2) return -1; const C = L[0].length, bs = new Float32Array(C);
  for (let i = 0; i < b; i++) for (let c = 0; c < C; c++) bs[c] += L[i][c] / b;
  const top = Math.max(3, Math.round(C * (o.parte || 0.03))), s = L.map(x => { const df = new Float32Array(C); for (let c = 0; c < C; c++) df[c] = Math.abs(x[c] - bs[c]); df.sort(); let t = 0; for (let c = C - top; c < C; c++) t += df[c]; return t / top; });
  const mu = s.slice(0, b).reduce((a, x) => a + x, 0) / b, sd = Math.sqrt(s.slice(0, b).reduce((a, x) => a + (x - mu) * (x - mu), 0) / b), um = Math.max(mu + (o.sd || 6) * sd, mu * 2, mu + (o.min || 5)), g = o.seguidos || 1;
  for (let i = b; i + g <= N; i++) { let ok = true; for (let j = 0; j < g; j++) if (s[i + j] <= um) { ok = false; break; } if (ok) return i; }
  return -1;
}
// conos en su sitio: con el móvil quieto, desde dónde hay que mirar cada marca para que caiga justo cuando el atleta pasa por ella
const conos = (xs, D, s, xc) => xs.map(x => xc + (x - xc) * (D - s) / D);

// ---------- qué se mide: cada test, competición o serie, en puntos ----------
const TS = () => G.TS;
const FPS = [60, 120, 240];
const errTxt = f => '±' + n(1 / f, 3) + ' s';
const recFps = D => D >= 600 ? 60 : D > 110 ? 120 : 240;   // cortos y vallas cortas, 240; hasta 400, 120; más largo, 60
const memFps = D => { const k = D >= 600 ? 'l' : D > 110 ? 'm' : 'c'; let g = {}; try { g = JSON.parse(localStorage.getItem('cam-fps') || '{}') || {}; } catch (_) { } return { k, g, v: FPS.includes(g[k]) ? g[k] : recFps(D) }; };
const metros = xs => xs.map(x => ({ et: n(x) + ' m', m: x }));
// F es el formulario de un test o una competición (el mismo de «Añadir un test»)
function deTest(F) {
  const T = TS(), d = F.d || (F.d = T.nuevoD(F.tipo)), tp = F.tipo, o = { de: 'test', tipo: tp, F, dec: 2, sal: 'mov', tit: (T.TT[tp] || {}).n || 'Test' };
  if (tp === 'compe') {
    const v = T.esVallas(d.prueba), P = T.puntos(d);
    Object.assign(o, { tit: d.prueba, sub: v ? 'vallas y meta' : 'cada ' + d.tramo + ' m', dist: P[P.length - 1], sal: 'luz', gun: true, vallas: v, pasos: !!d.pasos, pierna: d.prueba === '400 m vallas', oficial: T.tiempo(d.marca) });
    o.tandas = [{ id: 0, et: d.prueba, pts: P.map((x, i) => ({ et: v ? T.VALLAS[i] : n(x) + ' m', m: x })) }];
  } else if (T.SERIES[tp]) { const [D, s] = T.SERIES[tp], P = []; for (let x = s; x <= D; x += s) P.push(x); Object.assign(o, { dist: D, sub: 'cada ' + s + ' m', tandas: [{ id: 0, et: D + ' m', pts: metros(P) }] }); }
  else if (tp === 'l30') Object.assign(o, { dist: 30, dec: 3, sal: 'paso', lanz: true, sub: 'cada 10 m', tandas: [{ id: 0, et: '30 m', pts: metros([10, 20, 30]) }] });
  else if (tp === 'l20') Object.assign(o, { dist: 20, dec: 3, sal: 'paso', lanz: true, sub: 'hasta 3 intentos', tandas: [0, 1, 2].map(i => ({ id: i, et: 'Intento ' + (i + 1), pts: metros([20]) })) });
  else if (tp === 'p30' || tp === 'c30') Object.assign(o, { dist: 30, dec: 3, sub: 'cada 5 m', tandas: [{ id: 0, et: '30 m', pts: metros([5, 10, 15, 20, 25, 30]) }] });
  else return null;
  return o;
}
const sirve = tp => tp === 'compe' || tp === 'l30' || tp === 'l20' || tp === 'p30' || tp === 'c30' || !!(TS() && TS().SERIES[tp]);
const SALTX = { mov: 'primer movimiento', luz: 'fogonazo o humo de la pistola', son: 'sonido del disparo', ofi: 'tiempo oficial (contando hacia atrás desde la meta)', paso: 'al pasar por la línea de 0 m' };
// pasa lo medido al formulario: a partir de aquí es un test normal (gráficas, comparaciones, validar…)
function aTest(F, R) {
  const d = F.d, tp = F.tipo, T0 = R.tandas[0];
  const f = (t, D) => t == null ? '' : fS(t, D);
  if (tp === 'compe') {
    d.t = T0.t.map(t => f(t, 2)); if (R.oficial != null && !String(d.marca || '').trim()) d.marca = fS(R.oficial, 2);
    if (R.p && R.p.some(x => x)) { d.pasos = true; d.p = T0.t.map((_, i) => R.p[i] ? String(R.p[i]) : (d.p || [])[i] || ''); }
    if (R.at && R.at.some(x => x)) d.at = T0.t.map((_, i) => R.at[i] || (d.at || [])[i] || '').slice(0, 10);
  } else if (TS().SERIES[tp]) { d.fmt = 'acu'; d.t = T0.t.map(t => f(t, 2)); }
  else if (tp === 'l30') d.t = T0.t.map((t, i) => { const a = i ? T0.t[i - 1] : 0; return t == null || a == null ? '' : f(t - a, 3); });
  else if (tp === 'l20') d.t = [0, 1, 2].map(i => { const x = R.tandas.find(y => y.id === i); return x && x.t[0] != null ? f(x.t[0], 3) : (d.t || [])[i] || ''; });
  else d.t = T0.t.map(t => f(t, 3));
  if (tp !== 'compe' && !TS().SERIES[tp]) d.sis = 'Vídeo';
  d.cam = { fps: R.fps, err: Math.round(R.err * 1e4) / 1e4, sal: R.sal }; if (R.reac != null) d.cam.reac = R.reac;
  return F;
}
// para el informe: cómo se midió
function notaCam(c) {
  if (!c || typeof c !== 'object' || !(c.fps > 0)) return '';
  return '🎥 Medido con vídeo a ' + n(+c.fps, c.fps % 1 ? 1 : 0) + ' fps (±' + n(+c.err || 1 / c.fps, 3) + ' s en cada tiempo)' + (SALTX[c.sal] ? '. Salida: ' + SALTX[c.sal] + (c.reac != null ? ', con ' + n(+c.reac, 3) + ' s de reacción sumados' : '') : '') + '.';
}
// las cuentas: de marcas en el vídeo a tiempos. T.m[0] es la salida; T.m[1…], los puntos. k: tiempo real por segundo de vídeo
function calcula(T, o) {
  if (T.fijo) return T.fijo;
  const N = T.pts.length, k = o.k || 1, m = i => T.m[i] ? T.m[i].t : null; let ini = m(0), sal = o.sal;
  if (o.sal === 'ofi') { const fin = m(N); ini = fin != null && o.oficial > 0 ? fin - o.oficial / k : null; }
  const mas = o.sal === 'mov' && o.reac > 0 ? o.reac : 0;
  return { t: T.pts.map((_, i) => { const x = m(i + 1); return x == null || ini == null ? null : (x - ini) * k + mas; }), ini, sal, fps: o.fps, err: 1 / o.fps, n: T.pts.filter((_, i) => m(i + 1) != null).length };
}
const desorden = t => { let a = 0; for (let i = 0; i < t.length; i++) if (t[i] != null) { if (t[i] <= a) return i; a = t[i]; } return -1; };

// ---------- las series de un entreno (b: bloque de carrera del plan, con rp; it: lo ya apuntado) ----------
const nRep = g => Math.max(1, Math.min(15, Math.round(g.n || 1)));
function deSerie(b, it, sub) {
  const G0 = (b.rp || []).filter(g => g.d), D = Math.max(...G0.map(g => +g.d)), un = G0.length === 1, tandas = [];
  (b.rp || []).forEach((g, gi) => { if (g.d) for (let ri = 0; ri < nRep(g); ri++) { const y = it && ((it.tt || [])[gi] || [])[ri]; tandas.push({ id: gi + '|' + ri, et: (ri + 1) + '.ª' + (un ? '' : ' · ' + n(+g.d) + ' m'), d: +g.d, pts: [{ et: n(+g.d) + ' m', m: +g.d }], ya: y > 0 ? y : null }); } });
  return tandas.length ? { de: 'serie', tit: G0.map(g => nRep(g) + ' × ' + n(+g.d) + ' m').join(' + '), sub: sub || b.tit || '', dist: D, dec: 2, sal: 'mov', parc: [0].concat([10, 50, 100, 200].filter(x => x < D && D / x <= 10).slice(-3)), tandas, boton: 'Guardar estos tiempos' } : null;
}
// junta lo medido con lo que ya había: tt, los tiempos; pv, los parciales acumulados de cada repetición [[metros, segundos]…]; cam, cómo se midió
function aSerie(b, it, R) {
  const c2 = t => Math.round(t * 100) / 100, tt = b.rp.map((g, gi) => g.d ? Array.from({ length: nRep(g) }, (_, ri) => { const y = it && ((it.tt || [])[gi] || [])[ri]; return y > 0 ? y : null; }) : []), pv = b.rp.map((_, gi) => ((it && it.pv) || [])[gi] || []).map(a => Array.isArray(a) ? a.slice() : []);
  R.tandas.forEach(x => { const [gi, ri] = String(x.id).split('|').map(Number), P = x.pts.map((p, i) => [p.m, x.t[i]]).filter(p => p[1] != null).map(p => [p[0], c2(p[1])]), f = x.t[x.t.length - 1]; if (!tt[gi]) return; if (f != null) tt[gi][ri] = c2(f); while (pv[gi].length < ri) pv[gi].push(null); pv[gi][ri] = f != null && P.length > 1 ? P : null; });
  return Object.assign({ tt }, pvLimpia(tt, pv), { cam: { fps: R.fps, err: Math.round(R.err * 1e4) / 1e4, sal: R.sal } });
}
// un parcial solo vale si acaba en el tiempo que hay apuntado (si lo cambias a mano, se quita)
function pvLimpia(tt, pv) { const q = (tt || []).map((a, gi) => a.map((t, ri) => { const p = ((pv || [])[gi] || [])[ri]; return Array.isArray(p) && p.length > 1 && t > 0 && Math.abs(p[p.length - 1][1] - t) < 0.06 ? p : null; })); return q.some(a => a.some(Boolean)) ? { pv: q } : {}; }
// «cada 100 m: 14,20 · 14,65 · 15,10»
function parcTxt(p) { if (!Array.isArray(p) || p.length < 2) return ''; let a = 0, m = 0; const L = p.map(([x, t]) => { const r = [x - m, t - a]; m = x; a = t; return r; }), ig = L.every(r => Math.abs(r[0] - L[0][0]) < 0.01); return (ig ? 'cada ' + n(L[0][0]) + ' m: ' : '') + L.map(r => (ig ? '' : n(r[0]) + ' m ') + fS(r[1], 2)).join(' · '); }
function parcHTML(it) { return ((it && it.pv) || []).map((a, gi) => (a || []).map((p, ri) => { const x = parcTxt(p); return x ? '<div>🎥 ' + (ri + 1) + '.ª' + ((it.rp || []).filter(g => g.d).length > 1 ? ' de ' + n(+it.rp[gi].d) + ' m' : '') + ', ' + esc(x) + '</div>' : ''; }).join('')).join(''); }

// ---------- la mini app ----------
let S = null, ULT = null, raiz = null, V = null;   // S: lo que se está midiendo · ULT: el último vídeo abierto (para otro atleta u otra repetición)
const iOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
const andr = () => /Android/.test(navigator.userAgent);
const $ = s => raiz && raiz.querySelector(s);
const IC = { x: '<path d="M6 6l12 12M18 6L6 18"/>', play: '<path d="M8 5v14l11-7z" fill="currentColor"/>', pau: '<path d="M8 5v14M16 5v14" stroke-width="3"/>', mas: '<path d="M12 5v14M5 12h14"/>', men: '<path d="M5 12h14"/>', vid: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 10l6-3v10l-6-3z"/>', car: '<path d="M4 19V6a1 1 0 011-1h5l2 2h7a1 1 0 011 1v11a1 1 0 01-1 1H5a1 1 0 01-1-1z"/>', ok: '<path d="M5 13l4 4L19 7"/>' };
const ic = (k, z) => '<svg viewBox="0 0 24 24" width="' + (z || 22) + '" height="' + (z || 22) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>';
const bt = (a, t, c, x) => '<button type="button" class="cmx-b ' + (c || '') + '" data-cm="' + esc(a) + '"' + (x || '') + '>' + t + '</button>';
const seg = (L, v, a) => '<div class="cmx-seg" style="grid-template-columns:repeat(' + L.length + ',1fr)">' + L.map(([k, t, s]) => '<button type="button" data-cm="' + a + '|' + k + '" aria-pressed="' + (String(k) === String(v)) + '"><b>' + t + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</button>').join('') + '</div>';
let avT = 0;
function dice(t, ms) { const e = $('.cmx-av'); if (!e) return; e.textContent = t; e.hidden = false; clearTimeout(avT); avT = setTimeout(() => { e.hidden = true; }, ms || 3200); }

// o: {tit, sub, dist, tandas, dec, sal, gun, lanz, vallas, pasos, pierna, oficial, alListo(R), boton} · o sin tandas: pregunta qué se mide
function abrir(o) {
  cierra(true);
  if (!document.getElementById('cmx-css')) { const c = document.createElement('style'); c.id = 'cmx-css'; c.textContent = CSS_CAM; document.head.appendChild(c); }
  raiz = document.createElement('div'); raiz.className = 'cmx'; raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', 'true'); raiz.setAttribute('aria-label', 'Cámara y tiempos con vídeo');
  raiz.innerHTML = '<div class="cmx-c"></div><div class="cmx-av" role="status" hidden></div>'; document.body.appendChild(raiz); document.documentElement.classList.add('cmx-on');
  raiz.addEventListener('click', alClic); raiz.addEventListener('input', alInput); raiz.addEventListener('change', alInput); document.addEventListener('keydown', tecla, true);
  try { history.pushState({ cam: 1 }, ''); S0.hist = true; } catch (_) { S0.hist = false; }
  addEventListener('popstate', atras);
  if (o.tandas) prepara(o); else { S = { o, que: { sec: 'compe', tipo: 'compe', prueba: '400 m vallas' } }; va('que'); }
}
const S0 = { hist: false };
function prepara(o) {
  const m = memFps(o.dist || 100);
  S = { o, T: o.tandas.map(t => ({ id: t.id, et: t.et, sub: t.sub || '', pts: t.pts, m: {}, pre: {}, fijo: null, ya: t.ya == null ? null : t.ya })), ti: 0, act: 0, sal: o.sal || 'mov', oficial: o.oficial || null, reac: null, disp: null, fps: m.v, k: 1, i: 0, zoom: 1, px: 0, py: 0, roi: null, vel: 1, salto: true, p: [], at: [], pre: null };
  const j = S.T.findIndex(t => t.ya == null); S.ti = j < 0 ? 0 : j; if (o.lib) S.sal = 'mov';
  va('fuente');
}
function atras() { if (!raiz) return; S0.hist = false; if (hayMarcas() && !confirm('¿Salir sin guardar los tiempos?')) { try { history.pushState({ cam: 1 }, ''); S0.hist = true; } catch (_) { } return; } cierra(); }
const hayMarcas = () => !!(S && S.T && S.T.some(t => Object.keys(t.m).length || t.fijo));
function cierra(callado) {
  paraCam(); if (!raiz) return; removeEventListener('popstate', atras); document.removeEventListener('keydown', tecla, true);
  if (V) { try { V.pause(); V.removeAttribute('src'); V.load(); } catch (_) { } V = null; }
  raiz.remove(); raiz = null; S = null; document.documentElement.classList.remove('cmx-on');
  if (S0.hist) { S0.hist = false; try { history.back(); } catch (_) { } }
}
function va(p) { S.pant = p; if (p !== 'graba') paraCam(); if (p !== 'marca' && V) { V.pause(); } const c = $('.cmx-c'); $('.cmx-av').hidden = true; c.className = 'cmx-c cmx-' + p; c.innerHTML = PANT[p](); c.scrollTop = 0; if (p === 'marca') montaVideo(); if (p === 'graba') abreCam(); }
const cab = (t, s, x) => '<header class="cmx-h"><button type="button" class="cmx-ic" data-cm="' + (x || 'sal') + '" aria-label="' + (x ? 'Volver' : 'Cerrar') + '">' + (x ? '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>' : ic('x')) + '</button><div class="cmx-t"><b>' + esc(t) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</div>';
const PANT = {
  que() {
    const q = S.que, T = TS(), F = q.F || (q.F = { tipo: q.tipo, sec: q.sec, d: T.nuevoD(q.tipo) }); if (q.tipo === 'compe' && F.d.prueba !== q.prueba) { F.d.prueba = q.prueba; F.d.tramo = (T.TRAMOS[q.prueba] || [0])[0] || 50; }
    let o = cab('Tiempos con vídeo', 'Qué vas a medir') + '</header><div class="cmx-s">';
    o += '<p class="cmx-p">Grabas o abres un vídeo, marcas la salida y cada punto, y los tiempos pasan a sus gráficas.</p>';
    o += '<h3>Competición</h3><div class="cmx-ops">' + T.PRUEBAS.map(p => '<button type="button" data-cm="qp|' + p + '" aria-pressed="' + (q.tipo === 'compe' && q.prueba === p) + '">' + p + '</button>').join('') + '</div>';
    if (q.tipo === 'compe' && !T.esVallas(q.prueba)) o += '<p class="cmx-m">Parciales cada</p>' + seg((T.TRAMOS[q.prueba] || []).map(x => [x, x + ' m']), F.d.tramo, 'qtr');
    o += '<h3>Test</h3><div class="cmx-ops">' + ['p30', 'l30', 'l20', 'c30', 's150', 's300', 's350', 's600'].map(t => '<button type="button" data-cm="qt|' + t + '" aria-pressed="' + (q.tipo === t) + '">' + esc(T.TT[t].n) + '</button>').join('') + '</div>';
    o += '<h3>Otra cosa</h3><div class="cmx-ops"><button type="button" data-cm="qt|libre" aria-pressed="' + (q.tipo === 'libre') + '">Cronómetro libre</button></div>' + (q.tipo === 'libre' ? '<p class="cmx-m">Marca lo que quieras y mira los tiempos. No se guarda en ningún test: sirve para probar tu cámara (graba un cronómetro y mira si cuadra).</p>' : '');
    return o + '</div><footer class="cmx-f">' + bt('qok', 'Seguir', 'cmx-pri') + '</footer>';
  },
  fuente() {
    const o0 = S.o, E = S.fps, D = o0.dist || 100, lento = E > 60;
    let o = cab(o0.tit, [o0.sub, S.T.length > 1 ? S.T[S.ti].et : ''].filter(Boolean).join(' · ')) + '</header><div class="cmx-s">';
    if (ULT) o += '<div class="cmx-k"><b>El vídeo de antes sigue aquí</b><p class="cmx-m">' + esc(ULT.n) + ' · ' + n(ULT.R ? ULT.R.fps : 0, (ULT.R ? ULT.R.fps : 0) % 1 ? 1 : 0) + ' fps. Úsalo para otra persona de la misma carrera u otra repetición.</p>' + bt('ult', 'Seguir con ese vídeo', 'cmx-sec') + '</div>';
    o += '<h3>Fotogramas por segundo</h3>' + seg(FPS.map(f => [f, f + ' fps', errTxt(f)]), E, 'fps');
    o += '<p class="cmx-m">' + (E === 240 ? 'Lo mejor para cortos, vallas y salidas: cada tiempo baila solo 4 milésimas.' : E === 120 ? 'Bien para 200 y 400 m: 8 milésimas y vídeos la mitad de grandes que a 240.' : 'Vale para series y pruebas largas. Es lo que da la cámara dentro de la app.') + (E !== recFps(D) ? ' Para esto te recomiendo ' + recFps(D) + '.' : '') + '</p>';
    if (lento) {
      o += '<div class="cmx-k"><b>1. Graba con la cámara del móvil, en cámara lenta</b><ol class="cmx-l">'
        + (iOS() ? '<li>Cámara › <b>Cámara lenta</b>. Toca el número de arriba para poner <b>' + E + '</b> (o en Ajustes › Cámara › Grabar a cámara lenta).</li>' : andr() ? '<li>Cámara › Vídeo o «Más» › <b>Cámara lenta</b>, a <b>' + E + ' fps</b> (en algunos móviles sale como «1/8×»).</li><li>Si solo tiene «súper lenta» automática, no sirve para medir: usa la normal.</li>' : '<li>En el móvil, <b>Cámara lenta</b> a <b>' + E + ' fps</b>, y pasa el vídeo a este ordenador sin convertirlo.</li>')
        + '<li>Empieza a grabar antes de la salida y no pares hasta la meta.</li></ol><b>2. Ábrelo aquí</b>' + bt('abre', ic('car') + ' Abrir el vídeo', 'cmx-pri') + '</div>'
        + '<p class="cmx-m">La cámara dentro de la app casi nunca pasa de 60: ' + bt('graba', 'grabar aquí igualmente', 'cmx-lnk') + '</p>';
    } else o += '<div class="cmx-dos">' + bt('graba', ic('vid') + ' Grabar aquí', 'cmx-pri') + bt('abre', ic('car') + ' Abrir un vídeo', 'cmx-sec') + '</div>';
    if (o0.parc) o += '<h3>Parciales de cada repetición</h3>' + seg(o0.parc.map(x => [x, x ? 'Cada ' + x + ' m' : 'Solo el total']), S.parc || 0, 'parc');
    if (o0.tipo === 'compe') o += '<h3>Marca oficial (si la sabes)</h3><input class="cmx-in" data-ci="oficial" inputmode="decimal" placeholder="52,28" value="' + (S.oficial ? fS(S.oficial, 2) : '') + '" aria-label="Marca oficial"><p class="cmx-m">Con ella puedes sacar los parciales aunque la salida no se vea: se cuenta hacia atrás desde la meta.</p>';
    o += '<details class="cmx-d"><summary>Cómo colocar el móvil</summary><ul class="cmx-l"><li>Quieto (trípode o apoyado), en horizontal y con buena luz.</li>'
      + (o0.vallas ? '<li>Sigue a quien corre girando el móvil: lo que marcas es cuándo toca el suelo después de cada valla.</li>' : D <= 30 ? '<li>De lado, a 10 m o más de la calle, a la altura de la mitad del recorrido.</li><li>El cono de cada marca no va en su sitio exacto: mira abajo dónde ponerlo.</li>' : '<li>Sigue a quien corre girando el móvil y marca cuando el pecho llega a cada línea.</li>')
      + (o0.gun ? '<li>Para usar el disparo, que se vea la pistola. Si no se ve, vale el sonido o el tiempo oficial.</li>' : '') + '<li>No hagas zoom mientras grabas.</li></ul></details>';
    if (D <= 30 && !o0.lib) o += conosHTML();
    return o + '<p class="cmx-m cmx-pie">El vídeo no se sube: se mira en este móvil y a la ficha solo pasan los tiempos.</p></div><input type="file" accept="video/*,.mov,.mp4,.webm" class="cmx-file" hidden>';
  },
  graba() {
    return '<video class="cmx-cam" playsinline muted autoplay></video>' + cab('Grabar', S.o.tit, 'fuente') + '<span class="cmx-fps" data-r="fps">Abriendo la cámara…</span></header><div class="cmx-gr"><b class="cmx-crono" data-r="crono" hidden>0,0</b><p class="cmx-m" data-r="gtx">Pon el móvil quieto y en horizontal.</p><div class="cmx-gb">' + bt('marcaViva', 'Marca<small>al vuelo</small>', 'cmx-viva', ' disabled') + '<button type="button" class="cmx-rec" data-cm="rec" aria-label="Empezar a grabar" disabled><i></i></button><span></span></div></div>';
  },
  marca() {
    return cab(S.o.tit, '', 'fuente') + '<span class="cmx-fps" data-r="fps"></span>' + bt('fin', 'Tiempos', 'cmx-pri cmx-mini') + '</header>'
      + '<div class="cmx-g"><div class="cmx-v"><div class="cmx-vz"></div><div class="cmx-roi" hidden></div><div class="cmx-car" data-r="car">Abriendo el vídeo…</div></div>'
      + '<div class="cmx-p2"><div class="cmx-clk"><b data-r="t">0,000</b><small data-r="f"></small>' + bt('zoom|-1', ic('men', 20), 'cmx-ic', ' aria-label="Alejar la imagen"') + bt('zoom|1', ic('mas', 20), 'cmx-ic', ' aria-label="Acercar la imagen"') + '</div><div class="cmx-tand" data-r="tand"></div><input type="range" class="cmx-rg" data-ci="barra" min="0" max="1" value="0" step="1" aria-label="Posición del vídeo"><div class="cmx-jog" data-r="jog" role="slider" aria-label="Rueda: arrastra para ir fotograma a fotograma" tabindex="0"><i></i><span>arrastra: fotograma a fotograma</span></div>'
      + '<div class="cmx-ct">' + bt('va|-10', '−10', '', ' aria-label="10 fotogramas atrás"') + bt('va|-1', '−1', '', ' aria-label="Un fotograma atrás"') + '<button type="button" class="cmx-b cmx-play" data-cm="play" aria-label="Reproducir">' + ic('play', 26) + '</button>' + bt('va|1', '+1', '', ' aria-label="Un fotograma adelante"') + bt('va|10', '+10', '', ' aria-label="10 fotogramas adelante"') + bt('vel', '1×', 'cmx-vel', ' aria-label="Velocidad"') + '</div>'
      + '<div class="cmx-pts" data-r="pts"></div><div data-r="her"></div><div class="cmx-f2">' + bt('marcar', '', 'cmx-pri cmx-gran') + '</div></div></div>';
  },
  fin() { return finHTML(); }
};
function conosHTML() {
  const c = S.con || (S.con = { D: 10, s: 1 }), P = S.T[0].pts.map(p => p.m), xs = S.o.lanz ? [0].concat(P) : P, D0 = S.o.dist, L = conos(xs, c.D, c.s, D0 / 2);
  return '<details class="cmx-d"' + (S.conAb ? ' open' : '') + ' data-con="1"><summary>Dónde poner los conos</summary><p class="cmx-m">El móvil ve en diagonal los conos que no tiene delante. Puestos aquí, cada uno tapa al atleta justo cuando pasa por su marca.</p><div class="cmx-dos"><label class="cmx-la">Del móvil a la calle (m)<input class="cmx-in" data-ci="conD" inputmode="decimal" value="' + esc(String(c.D).replace('.', ',')) + '"></label><label class="cmx-la">De los conos a la calle (m)<input class="cmx-in" data-ci="conS" inputmode="decimal" value="' + esc(String(c.s).replace('.', ',')) + '"></label></div><div class="cmx-tb" data-r="con">' + conosTb(xs, L) + '</div><p class="cmx-m">Con el móvil a la altura de los ' + n(D0 / 2, 1) + ' m y los conos en su lado de la calle. Metros desde la línea de 0.</p></details>';
}
const conosTb = (xs, L) => '<div><span>Marca</span><b>Cono en</b></div>' + xs.map((x, i) => '<div><span>' + n(x) + ' m</span><b>' + n(L[i], 2) + ' m</b></div>').join('');

// ---------- abrir el vídeo y moverse por él ----------
const ptsDe = (d, p) => { const L = []; if (p) for (let x = p; x < d - 1e-9; x += p) L.push(x); L.push(d); return metros(L); };
const T0 = () => S.T[S.ti];
const espera = (el, ev, ms) => new Promise((ok, ko) => { const q = () => { clearTimeout(to); el.removeEventListener(ev, si); el.removeEventListener('error', no); }, si = () => { q(); ok(); }, no = () => { q(); ko(new Error('error')); }, to = setTimeout(() => { q(); ko(new Error('tarda')); }, ms || 15000); el.addEventListener(ev, si); el.addEventListener('error', no); });
const conRV = () => 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
async function carga(file, extra) {
  const vivas = S.T.filter(t => Object.keys(t.m).length);
  if (vivas.length && S.f && S.f.file !== file) {
    if (S.T.length > 1) vivas.forEach(t => { const r = calcula(t, ctx()); if (r.n) t.fijo = r; t.m = {}; });
    else { if (!confirm('Se borran las marcas del vídeo de antes. ¿Seguir?')) return; vivas.forEach(t => { t.m = {}; }); }
  }
  const yo = S; S.f = Object.assign({ file, n: file.name || 'vídeo', url: URL.createObjectURL(file), R: null, off: 0, golpes: undefined }, extra || {}); S.i = 0; S.zoom = 1; S.px = S.py = 0; S.roi = null; S.act = 0;
  if (ULT && ULT.url !== S.f.url) { try { URL.revokeObjectURL(ULT.url); } catch (_) { } ULT = null; }
  if (V) { V = null; }
  va('marca'); const f = S.f;
  try {
    const R = await lee(file); if (S !== yo || S.f !== f) return;
    await nuevoVideo(f); if (S !== yo || S.f !== f) return;
    if (R) { f.R = R; await cuadra(f); } else { f.R = await aOjo(f); f.aprox = true; }
    if (S !== yo || S.f !== f) return;
    ULT = f; const e = escalaDe(f.R, S.fps); f.k = e.k; f.fps = e.fps; f.duda = !!e.duda && !f.grabado; f.auto = !!e.auto;
    if (T0().fijo || T0().ya != null) { const j = S.T.findIndex(t => !t.fijo && t.ya == null); if (j >= 0) S.ti = j; }
    listo();
  } catch (e) { if (S === yo && S.f === f) falla(e); }
}
function falla(e) {
  const c = $('[data-r="car"]'); if (!c) return; c.hidden = false;
  c.innerHTML = '<b>' + (e && e.message === 'tarda' ? 'El vídeo tarda demasiado en abrirse' : 'Este navegador no puede abrir este vídeo') + '</b><small>' + (iOS() ? 'Prueba a guardarlo en Archivos y abrirlo desde ahí.' : 'Suele pasar con los vídeos de iPhone (HEVC) fuera del iPhone. Ábrelo en el móvil que lo grabó.') + '</small>' + bt('fuente', 'Elegir otro', 'cmx-sec');
}
async function nuevoVideo(f) {
  V = document.createElement('video'); V.muted = true; V.playsInline = true; V.setAttribute('playsinline', ''); V.preload = 'auto'; V.disablePictureInPicture = true; const v = V, z = $('.cmx-vz'); if (z) { z.innerHTML = ''; z.appendChild(v); }
  const m = espera(v, 'loadeddata', 25000); v.src = f.url; v.load();
  if (iOS()) { try { await v.play(); v.pause(); } catch (_) { } }   // en iPhone no se pinta el primer fotograma hasta que se le da a reproducir
  await m; if (!isFinite(v.duration)) { v.currentTime = 1e7; try { await espera(v, 'seeked', 6000); } catch (_) { } v.currentTime = 0; try { await espera(v, 'seeked', 4000); } catch (_) { } }
}
// el fotograma que de verdad está en pantalla: lo dice el navegador
function pon(t, seguro) {
  const v = V; return new Promise(ok => {
    if (!v) return ok(null); let mt = null, vis = !seguro || !conRV(), ido = false, hecho = false;
    const fin = () => { if (!hecho && ido && vis) { hecho = true; clearTimeout(to); ok(mt); } }, sk = () => { v.removeEventListener('seeked', sk); ido = true; if (!vis) setTimeout(() => { vis = true; fin(); }, 90); fin(); };
    const to = setTimeout(() => { ido = vis = true; v.removeEventListener('seeked', sk); fin(); }, 2500);
    if (conRV()) v.requestVideoFrameCallback((_, m) => { mt = m.mediaTime; vis = true; fin(); });
    if (Math.abs(v.currentTime - t) < 1e-7) { ido = vis = true; fin(); return; }
    v.addEventListener('seeked', sk); v.currentTime = t;
  });
}
const medio = i => { const P = S.f.R.pts, a = P[i], b = i + 1 < P.length ? P[i + 1] : a + S.f.R.dt; return Math.max(0, S.f.off + (a + Math.min(b, a + S.f.R.dt * 1.5)) / 2); };
async function cuadra(f) {   // la hora del archivo y la del navegador pueden no empezar igual: se mira el primer fotograma y se comprueba con otros tres
  const P = f.R.pts, N = P.length; f.off = 0; if (!conRV()) { f.off = -P[0]; return; }
  await pon(medio(Math.min(4, N - 1)), true); const m0 = await pon(0, true); if (m0 != null && Math.abs(m0 - P[0]) > 2e-3) f.off = m0 - P[0];
  let mal = 0; const D = [];
  for (const q of [0.12, 0.5, 0.85]) { const i = Math.min(N - 2, Math.max(1, Math.round(N * q))), m = await pon(medio(i), true); if (m == null) continue; const e = m - P[i] - f.off; if (Math.abs(e) > f.R.dt * 0.6) mal++; else D.push(e); }
  if (mal > 1) { f.off = 0; f.dudoso = true; } else if (D.length && Math.abs(mediana(D)) > 1e-3) f.off += mediana(D);
}
async function aOjo(f) {   // archivo que no se sabe leer: se mide el ritmo de fotogramas reproduciendo un poco
  const v = V, M = []; if (conRV()) { let sigue = true; const g = (_, m) => { M.push(m.mediaTime); if (sigue) v.requestVideoFrameCallback(g); }; v.requestVideoFrameCallback(g); v.playbackRate = 0.25; try { await v.play(); } catch (_) { } await new Promise(r => setTimeout(r, 1500)); v.pause(); sigue = false; v.playbackRate = 1; }
  const dt = M.length > 4 ? dtDe(M) : 1 / 30, P = []; for (let t = 0; t < v.duration; t += dt) P.push(t); return { cont: '?', pts: P, dt, fps: fpsNom(1 / dt), cap: null, au: null, saltos: 0, dur: v.duration };
}
const ctx = () => ({ k: S.f && S.f.k || 1, fps: S.f && S.f.fps || S.fps, sal: S.sal, oficial: S.oficial, reac: S.reac });
function listo() {
  const c = $('[data-r="car"]'); if (c) c.hidden = true; const rg = $('.cmx-rg'); if (rg) rg.max = S.f.R.pts.length - 1;
  if (S.f.pre) { S.f.pre.forEach((t, j) => { if (j <= T0().pts.length) T0().pre[j] = t; }); S.f.pre = null; }
  else if (S.o.gun && S.f.ini && !T0().m[0]) { T0().m[0] = Object.assign({}, S.f.ini.m); S.sal = S.f.ini.sal; S.act = 1; dice('He puesto la misma salida que antes: es el mismo vídeo.'); }
  if (S.f.duda) return preguntaLenta();
  pinta(); ve(T0().pre[0] != null ? cerca(T0().pre[0] - 0.4) : T0().m[0] ? cerca(T0().m[0].t) : 0);
  if (S.f.auto) dice('Venía a cámara lenta (grabado a ' + n(S.f.fps) + ', guardado a ' + n(S.f.R.fps) + '): los tiempos salen ya en tiempo real.', 5200);
  else if (S.f.grabado && S.f.fps < S.fps * 0.8) dice('La cámara ha grabado a ' + n(S.f.fps, S.f.fps % 1 ? 1 : 0) + ' fps: cada tiempo baila ' + errTxt(S.f.fps) + '.', 5200);
  else if (S.f.aprox) dice('No sé leer los fotogramas de este archivo: los tiempos son aproximados.', 5200);
  else if (S.f.R.saltos > S.f.R.pts.length * 0.05) dice('A este vídeo le faltan fotogramas (el móvil no llegaba). Los tiempos siguen bien, pero con menos detalle.', 5200);
}
function preguntaLenta() {
  const c = $('[data-r="car"]'), f = S.f; c.hidden = false; c.classList.add('cmx-larga');
  c.innerHTML = '<b>El vídeo llega a ' + n(f.R.fps, f.R.fps % 1 ? 1 : 0) + ' fps, no a ' + S.fps + '</b><small>El móvil lo ha convertido o no se grabó a cámara lenta. ¿Cómo se ve?</small>'
    + bt('lenta|1', 'A velocidad normal<small>Sigo, con ' + errTxt(f.R.fps) + '</small>', 'cmx-sec') + bt('lenta|2', 'Entero a cámara lenta<small>Lo paso a tiempo real: grabado a ' + S.fps + '</small>', 'cmx-sec') + bt('lenta|3', 'Trozos normales y trozos lentos<small>Así no se puede medir</small>', 'cmx-sec');
}
function lentaNo() {
  const c = $('[data-r="car"]');
  c.innerHTML = '<b>Hace falta el vídeo original</b><small>' + (andr() ? 'Ábrelo directamente desde la Galería o Archivos, sin pasarlo antes por WhatsApp ni editarlo.' : 'En Fotos: Compartir › <b>Exportar original sin modificar</b> › Guardar en Archivos, y ábrelo desde Archivos. No lo pases por WhatsApp.') + '</small>' + bt('abre', 'Abrir el original', 'cmx-pri') + bt('fuente', 'Volver', 'cmx-sec') + '<input type="file" accept="video/*,.mov,.mp4,.webm" class="cmx-file" hidden>';
}
function cerca(t) { const P = S.f.R.pts; let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m] <= t) a = m; else b = m; } return Math.abs(P[b] - t) < Math.abs(P[a] - t) ? b : a; }
let quiere = null, yendo = false;
function ve(i) {   // pide un fotograma; si llegan muchos seguidos, solo se busca el último
  if (!S || !S.f || !S.f.R) return; if (V && !V.paused) V.pause();
  S.i = Math.max(0, Math.min(S.f.R.pts.length - 1, Math.round(i))); pintaT(); quiere = S.i; if (!yendo) (async () => { yendo = true; try { while (quiere != null && V && S && S.f) { const q = quiere; quiere = null; await pon(medio(q)); } } finally { yendo = false; } })();
}
function play() {
  if (!V || !S.f || !S.f.R) return; if (!V.paused) { V.pause(); return; }
  const v = V, f = S.f; if (S.i >= f.R.pts.length - 2) { S.i = 0; v.currentTime = 0; }
  const r = S.vel / f.k; try { v.playbackRate = Math.min(16, Math.max(0.0625, r)); } catch (_) { v.playbackRate = 1; }
  const pb = $('[data-cm="play"]'), pinB = on => { if (pb) { pb.innerHTML = ic(on ? 'pau' : 'play', 26); pb.setAttribute('aria-label', on ? 'Parar' : 'Reproducir'); } };
  const paso = m => { if (S && S.f === f) { S.i = cerca(m - f.off); pintaT(); } }, g = (_, m) => { if (V !== v || v.paused) return; paso(m.mediaTime); v.requestVideoFrameCallback(g); };
  if (conRV()) v.requestVideoFrameCallback(g); else v.ontimeupdate = () => paso(v.currentTime);
  v.onpause = () => { v.ontimeupdate = null; pinB(false); if (S && S.f === f && quiere == null) ve(cerca(v.currentTime - f.off)); }; v.play().then(() => pinB(true), () => dice('El navegador no me deja reproducirlo'));
}

// ---------- marcar ----------
const criterio = j => { const o = S.o, p = T0().pts[j - 1]; return o.lib ? 'Marca el momento que quieras.' : o.vallas ? (p.et === 'Meta' ? 'Meta: el primer fotograma en que el pecho llega a la línea.' : 'Primer fotograma en que el pie toca el suelo después de la valla.') : 'Primer fotograma en que el pecho llega a ' + p.et + '.'; };
function marca() {
  const T = T0(), f = S.f; if (!f || !f.R) return; if (V && !V.paused) V.pause();
  if (T.fijo || T.ya != null) { dice('Esta ya está medida. Pulsa «Volver a medirla» si quieres repetirla.'); return; }
  if (S.act === 0 && S.sal === 'ofi') { S.act = 1; pinta(); saltaA(1); return; }
  if (S.act > 0 && S.o.lib && S.act > T.pts.length) T.pts.push({ et: 'Marca ' + S.act, m: S.act });
  const ds = S.sal === 'son' && f.gt != null ? f.gt - (S.disp || 0) / vSon() : null;
  T.m[S.act] = { t: S.act === 0 && ds != null && cerca(ds) === S.i ? ds : f.R.pts[S.i] }; if (S.act === 0) S.f.ini = S.sal === 'luz' || S.sal === 'son' ? { m: T.m[0], sal: S.sal } : null;
  if (navigator.vibrate) try { navigator.vibrate(15); } catch (_) { }
  trasMarca();
}
function trasMarca() {
  const T = T0(), N = T.pts.length, des = desorden(calcula(T, ctx()).t);
  if (des >= 0) dice(T.pts[des].et + ' queda antes que lo anterior: revísalo.', 4200);
  if (S.o.lib) { S.act = Math.max(...Object.keys(T.m).map(Number)) + 1; if (S.act > N) T.pts.push({ et: 'Marca ' + S.act, m: S.act }); pinta(); return; }
  let j = -1; for (let i = S.act + 1; i <= N; i++) if (!T.m[i]) { j = i; break; }
  if (j < 0) for (let i = S.sal === 'ofi' ? 1 : 0; i <= N; i++) if (!T.m[i]) { j = i; break; }
  if (j < 0) { S.act = N; pinta(); const q = S.T.findIndex((t, i) => i !== S.ti && !t.fijo && t.ya == null && !Object.keys(t.m).length); dice(q >= 0 ? 'Hecho: ' + T.et + '. Sigue con ' + S.T[q].et + ' o mira los tiempos.' : 'Todo marcado: pulsa «Tiempos».'); return; }
  S.act = j; pinta(); saltaA(j);
}
// para no buscar a mano: se adelanta hasta un poco antes de donde tocaría el siguiente punto
function previsto(j) {
  const T = T0(), k = ctx().k, M = [[0, 0]].concat(T.pts.map((p, i) => [i + 1, p.m])).map(([i, m]) => ({ i, m, t: T.m[i] ? T.m[i].t : null }));
  if (T.pre[j] != null) return T.pre[j] - 0.25 / k; if (S.o.lib || j < 1) return null;
  const A = M.filter(x => x.t != null && x.i < j), b = A[A.length - 1], a = A[A.length - 2], q = M[j].m; if (!b) return null;
  if (a && b.i > 1 || a && a.i > 0) { const v = (b.m - a.m) / (b.t - a.t); return v > 0 ? b.t + (q - b.m) / v * 0.9 : null; }
  if (S.oficial > 0 && S.o.dist) return b.t + (q - b.m) / (S.o.dist / (S.oficial / k)) * 0.9;
  return S.o.lanz ? b.t + (q - b.m) / 11 / k : b.i === 0 ? b.t + (q / 7 + 0.6) * 0.8 / k : b.t + (q - b.m) / 10 * 0.9 / k;
}
function saltaA(j) { if (!S.salto) return; const t = previsto(j); if (t != null) { const i = cerca(t); if (i > S.i || T0().pre[j] != null) ve(i); } }

// ---------- buscar la salida ----------
function gris(roi) {   // la zona elegida, en 32×32 grises
  const c = S.cv || (S.cv = document.createElement('canvas')); c.width = c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }), W = V.videoWidth, H = V.videoHeight, r = roi || { x: 0, y: 0, w: 1, h: 1 };
  x.drawImage(V, r.x * W, r.y * H, r.w * W, r.h * H, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data, g = new Float32Array(1024); for (let i = 0; i < 1024; i++) g[i] = 0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]; return g;
}
async function busca() {
  if (S.busca) { S.busca.no = true; return; } const f = S.f, luz = S.sal === 'luz', B = S.busca = { no: false }, a = S.i, N = f.R.pts.length, fr = f.fps, yo = S; if (V && !V.paused) V.pause();
  const paso = luz ? 1 : Math.max(1, Math.round(fr / 60)), max = Math.min(luz ? Math.ceil(fr * 0.9) + 8 : Math.ceil(fr * 3.2), N - 1 - a), L = [], I = [], pide = async i => { await pon(medio(i), true); return gris(S.roi); }, et = p => { const e = $('[data-cm="busca"]'); if (e) e.textContent = 'Buscando… ' + p + ' % (parar)'; };
  while (quiere != null || yendo) await new Promise(r => setTimeout(r, 20));
  let r = -1; const o = luz ? { base: 6, sd: 8, min: 9, parte: 0.02 } : { base: 8, sd: 6, min: 4, parte: 0.03, seguidos: 3 };
  try {
    for (let i = a; i <= a + max && !B.no && S === yo && S.f === f; i += paso) {
      L.push(await pide(i)); I.push(i); if (L.length % 5 === 0) et(Math.round(100 * (i - a) / Math.max(1, max)));
      if (L.length > o.base + 3 && L.length % 4 === 0) { const j = cambio(L, o); if (j >= 0) { r = j; break; } }
    }
    if (r < 0 && !B.no) r = cambio(L, o);
    if (r >= 0) {
      let ii = I[r];
      if (paso > 1) { const bs = L.slice(0, o.base), f0 = Math.max(a, ii - 2 * paso), X = [], XI = []; for (let i = f0; i <= ii + 3; i++) { if (i >= N) break; X.push(await pide(i)); XI.push(i); } const j = cambio(bs.concat(X), o); if (j >= o.base) ii = XI[j - o.base]; }
      if (S !== yo || S.f !== f) return; S.busca = null; ve(ii); pintaHer(); dice(luz ? 'Aquí cambia la imagen: comprueba que es el fogonazo o el humo y marca la salida.' : 'Primer movimiento claro. Comprueba con −1 y +1, y marca la salida.', 4600); return;
    }
    if (S === yo && !B.no) dice(luz ? 'No veo el fogonazo desde aquí. Ponte justo antes y toca la pistola en la imagen.' : 'No veo que se mueva desde aquí. Ponte justo antes y toca al atleta en la imagen.', 4600);
    if (S === yo) ve(a);
  } finally { if (S === yo) { S.busca = null; pintaHer(); } }
}
async function oye(sig) {
  const f = S.f, yo = S; if (f.k !== 1) { dice('En un vídeo guardado a cámara lenta el sonido no va en su sitio.'); return; }
  if (f.golpes === undefined) { dice('Escuchando el vídeo…', 9000); let g = null; try { g = await disparos(f.file, f.R); } catch (_) { } if (S !== yo || S.f !== f) return; f.golpes = g; f.gi = 0; } else if (sig && f.golpes && f.golpes.length) f.gi = (f.gi + 1) % f.golpes.length;
  if (!f.golpes || !f.golpes.length) { dice(f.golpes ? 'No oigo ningún disparo claro.' : 'No puedo oír este vídeo (¿sin sonido?).'); pintaHer(); return; }
  const g = f.golpes[f.gi], d = S.sal === 'son' ? (S.disp || 0) / vSon() : 0; f.gt = g.t; ve(cerca(g.t - d)); pintaHer();
  dice(S.sal === 'son' ? 'Suena aquí. Si es el disparo, marca la salida.' : 'Suena por aquí: el fogonazo está unos fotogramas antes.', 4200);
}

// ---------- pintar la pantalla de marcar ----------
function pintaT() {
  if (!S || S.pant !== 'marca' || !S.f || !S.f.R) return; const T = T0(), c = ctx(), t = S.f.R.pts[S.i], ini = T.fijo ? null : calcula(T, c).ini;
  const e = $('[data-r="t"]'); if (e) e.textContent = ini != null ? fS((t - ini) * c.k, 3) : fS((t - S.f.R.pts[0]) * c.k, 3);
  const g = $('[data-r="f"]'); if (g) g.textContent = (ini != null ? 'desde la salida' : 'del vídeo') + '\nfotograma ' + (S.i + 1);
  const r = $('.cmx-rg'); if (r && document.activeElement !== r) r.value = S.i; else if (r && +r.value !== S.i) r.value = S.i;
  const j = $('[data-r="jog"]'); if (j) { j.style.setProperty('--x', (-(S.i * 7) % 70) + 'px'); j.setAttribute('aria-valuenow', S.i); }
}
function pinta() {
  if (!S || S.pant !== 'marca') return; const T = T0(), f = S.f, c = ctx();
  const fp = $('[data-r="fps"]'); if (fp) fp.textContent = f && f.R ? n(c.fps, c.fps % 1 ? 1 : 0) + ' fps' + (f.aprox ? ' ≈' : '') : '';
  const td = $('[data-r="tand"]'); if (td) { td.hidden = S.T.length < 2; td.innerHTML = S.T.length < 2 ? '' : S.T.map((t, i) => { const r = calcula(t, c), u = r.t[r.t.length - 1]; return '<button type="button" data-cm="tan|' + i + '" aria-pressed="' + (i === S.ti) + '"><b>' + esc(t.et) + '</b><small>' + (u != null ? fS(u, S.o.dec) : t.ya != null ? fS(t.ya, S.o.dec) : '—') + '</small></button>'; }).join(''); }
  const R = calcula(T, c), pt = $('[data-r="pts"]');
  if (pt) {
    pt.innerHTML = [{ et: S.o.lanz ? '0 m' : 'Salida' }].concat(T.pts).map((p, i) => { const hay = T.fijo ? i > 0 && R.t[i - 1] != null : i === 0 ? !!T.m[0] || S.sal === 'ofi' : !!T.m[i], tx = i === 0 ? (S.sal === 'ofi' && !T.fijo ? 'oficial' : hay || T.fijo ? '0' : '·') : hay ? (R.t[i - 1] != null ? fS(R.t[i - 1], S.o.dec) : '✓') : T.pre[i] != null ? '≈' : '·'; return '<button type="button" data-cm="pt|' + i + '" class="' + (hay ? 'cmx-hay' : '') + '" aria-pressed="' + (i === S.act) + '"><b>' + esc(p.et) + '</b><small>' + tx + '</small></button>'; }).join('');
    const a = pt.querySelector('[aria-pressed=true]'); if (a) pt.scrollLeft = Math.max(0, a.offsetLeft - pt.clientWidth / 2 + a.offsetWidth / 2);
  }
  pintaHer(); pintaT(); pintaZ();
}
function pintaHer() {
  const h = $('[data-r="her"]'), b = $('[data-cm="marcar"]'); if (!h || !b || !S.f || !S.f.R) { if (b) b.disabled = true; return; } const T = T0(), o = S.o, a = S.act; b.disabled = false; let x = '';
  if (T.fijo || T.ya != null) { h.innerHTML = '<p class="cmx-m">' + esc(T.et) + ': ya está medida.</p>' + bt('otra', 'Volver a medirla', 'cmx-sec'); b.disabled = true; b.textContent = 'Ya medida'; return; }
  if (a === 0) {
    if (o.lanz) x = '<p class="cmx-m">Salida lanzada: el primer fotograma en que el pecho llega a la línea de 0 m.</p>';
    else if (o.lib) x = '<p class="cmx-m">Marca el momento de empezar a contar.</p>';
    else {
      const M = o.gun ? [['luz', 'Pistola'], ['son', 'Sonido'], ['mov', 'Movimiento'], ['ofi', 'Oficial']] : [['mov', 'Movimiento'], ['paso', 'Línea'], ['son', 'Sonido']];
      x = seg(M, S.sal, 'salm');
      const bb = bt('busca', S.busca ? 'Buscando…' : 'Buscar automático', 'cmx-sec');
      if (S.sal === 'luz') x += '<p class="cmx-m">El primer fotograma con luz o humo. Ponte justo antes, toca la pistola en la imagen y pulsa buscar.</p><div class="cmx-dos">' + bt('oye', 'Ir al disparo', 'cmx-sec') + bb + '</div>';
      else if (S.sal === 'mov') x += '<p class="cmx-m">El primer movimiento. Ponte cuando está quieto, toca al atleta en la imagen y pulsa buscar.</p><div class="cmx-dos">' + bb + (o.gun ? '<input class="cmx-in" data-ci="reac" inputmode="decimal" placeholder="Reacción: 0,158" aria-label="Tiempo de reacción oficial" value="' + (S.reac ? fS(S.reac, 3) : '') + '">' : '') + '</div>';
      else if (S.sal === 'son') x += '<p class="cmx-m">El sonido tarda: pon a cuántos metros del móvil estaba y lo descuento.</p><div class="cmx-dos"><input class="cmx-in" data-ci="disp" inputmode="decimal" placeholder="Metros: 20" aria-label="Metros hasta el disparo" value="' + (S.disp ? n(S.disp, S.disp % 1 ? 1 : 0) : '') + '">' + bt(S.f.golpes && S.f.golpes.length > 1 ? 'oyeOtro' : 'oye', S.f.golpes && S.f.golpes.length > 1 ? 'Otro sonido' : 'Buscar automático', 'cmx-sec') + '</div>';
      else if (S.sal === 'ofi') x += '<p class="cmx-m">No hace falta ver la salida: marca la meta y cuento hacia atrás con la marca oficial.</p><input class="cmx-in" data-ci="oficial" inputmode="decimal" placeholder="Marca oficial: 52,28" aria-label="Marca oficial" value="' + (S.oficial ? fS(S.oficial, 2) : '') + '">';
      else x += '<p class="cmx-m">El primer fotograma en que el pecho llega a la línea de salida.</p>';
    }
  } else {
    x = '<p class="cmx-m">' + criterio(a) + '</p>';
    const i = a - 1; if (o.pasos || (o.pierna && i < 10)) x += '<div class="cmx-ps">' + (o.pasos ? '<span>Pasos ' + (i ? 'desde ' + esc(T.pts[i - 1].et) : 'desde la salida') + '</span>' + bt('pas|-1', '−', 'cmx-ch', ' aria-label="Un paso menos"') + '<b>' + (S.p[i] || '–') + '</b>' + bt('pas|1', '+', 'cmx-ch', ' aria-label="Un paso más"') : '') + (o.pierna && i < 10 ? '<span class="cmx-pi">Ataque' + ['I', 'D'].map(k => bt('at|' + k, k, 'cmx-ch', ' aria-pressed="' + (S.at[i] === k) + '" aria-label="Ataca con la ' + (k === 'I' ? 'izquierda' : 'derecha') + '"')).join('') + '</span>' : '') + '</div>';
  }
  if (T.m[a]) x += '<div class="cmx-qt">' + bt('quita', 'Quitar esta marca', 'cmx-lnk') + '</div>';
  else if (a > 0 && !o.lib) x += '<label class="cmx-sa"><input type="checkbox" data-ci="salto"' + (S.salto ? ' checked' : '') + '> Al marcar, saltar hasta cerca del siguiente punto</label>';
  h.innerHTML = x; const et = a === 0 ? (o.lanz ? '0 m' : 'la salida') : (T.pts[a - 1] || { et: 'aquí' }).et;
  b.textContent = a === 0 && S.sal === 'ofi' ? 'Seguir' : (T.m[a] ? 'Cambiar ' + et + ' a este fotograma' : 'Marcar ' + et);
}
function caja0() { const st = $('.cmx-v'), v = V; if (!st || !v || !v.videoWidth) return null; const a = st.getBoundingClientRect(), b = v.getBoundingClientRect(), k = Math.min(b.width / v.videoWidth, b.height / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k; return { x: b.left + (b.width - w) / 2, y: b.top + (b.height - h) / 2, w, h, ax: a.left, ay: a.top }; }
function pintaZ() {
  const z = $('.cmx-vz'), r = $('.cmx-roi'); if (!z) return; const st = $('.cmx-v'), w = st.clientWidth, h = st.clientHeight, mx = (S.zoom - 1) * w / 2, my = (S.zoom - 1) * h / 2;
  S.px = Math.max(-mx, Math.min(mx, S.px)); S.py = Math.max(-my, Math.min(my, S.py)); z.style.transform = 'translate(' + S.px + 'px,' + S.py + 'px) scale(' + S.zoom + ')';
  const c = S.roi && S.act === 0 && (S.sal === 'luz' || S.sal === 'mov') && caja0(); r.hidden = !c; if (c) { r.style.left = c.x - c.ax + S.roi.x * c.w + 'px'; r.style.top = c.y - c.ay + S.roi.y * c.h + 'px'; r.style.width = S.roi.w * c.w + 'px'; r.style.height = S.roi.h * c.h + 'px'; }
}
function zoom(d) { const L = [1, 1.5, 2, 3, 4, 6]; let i = L.reduce((b, x, j) => Math.abs(x - S.zoom) < Math.abs(L[b] - S.zoom) ? j : b, 0); i = Math.max(0, Math.min(L.length - 1, i + d)); const k = L[i] / S.zoom; S.zoom = L[i]; S.px *= k; S.py *= k; pintaZ(); }
function montaVideo() {
  const z = $('.cmx-vz'); if (V && S.f && S.f.R && z && V.parentNode !== z) { z.appendChild(V); listo2(); } else if (!S.f) { va('fuente'); return; }
  const st = $('.cmx-v'), P = new Map(); let g = null;
  st.addEventListener('pointerdown', e => { if (e.target.closest('button,input,.cmx-car')) return; P.set(e.pointerId, e); try { st.setPointerCapture(e.pointerId); } catch (_) { } g = { x: e.clientX, y: e.clientY, px: S.px, py: S.py, mov: false, z: S.zoom, d: 0 }; if (P.size === 2) { const [a, b] = [...P.values()]; g.d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); g.mov = true; } });
  st.addEventListener('pointermove', e => {
    if (!P.has(e.pointerId) || !g) return; P.set(e.pointerId, e);
    if (P.size === 2 && g.d) { const [a, b] = [...P.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z1 = Math.max(1, Math.min(8, g.z * d / g.d)), k = z1 / S.zoom; S.zoom = z1; S.px *= k; S.py *= k; pintaZ(); return; }
    const dx = e.clientX - g.x, dy = e.clientY - g.y; if (Math.abs(dx) + Math.abs(dy) > 8) g.mov = true; if (g.mov && S.zoom > 1 && !g.d) { S.px = g.px + dx; S.py = g.py + dy; pintaZ(); }
  });
  const fin = e => { const era = P.delete(e.pointerId); if (era && g && !g.mov && e.type === 'pointerup') toca(e.clientX, e.clientY); if (!P.size) g = null; };
  st.addEventListener('pointerup', fin); st.addEventListener('pointercancel', fin);
  const jg = $('[data-r="jog"]'); let j0 = null; jg.addEventListener('pointerdown', e => { if (!S.f || !S.f.R) return; j0 = { x: e.clientX, i: S.i }; try { jg.setPointerCapture(e.pointerId); } catch (_) { } }); jg.addEventListener('pointermove', e => { if (j0) { const i = j0.i - Math.round((e.clientX - j0.x) / 7); if (i !== S.i) ve(i); } }); const jf = () => { j0 = null; }; jg.addEventListener('pointerup', jf); jg.addEventListener('pointercancel', jf);
}
function listo2() { const c = $('[data-r="car"]'); if (c) c.hidden = true; const rg = $('.cmx-rg'); if (rg) rg.max = S.f.R.pts.length - 1; pinta(); ve(S.i); }
function toca(x, y) {   // tocar la imagen: dónde mirar para buscar la salida
  if (!S.f || !S.f.R || S.act !== 0 || (S.sal !== 'luz' && S.sal !== 'mov')) return; const c = caja0(); if (!c) return; const u = (x - c.x) / c.w, v = (y - c.y) / c.h; if (u < 0 || v < 0 || u > 1 || v > 1) return;
  const h = Math.min(1, (S.sal === 'luz' ? 0.22 : 0.42) / Math.sqrt(S.zoom)), w = Math.min(1, h * c.h / c.w); S.roi = { x: Math.max(0, Math.min(1 - w, u - w / 2)), y: Math.max(0, Math.min(1 - h, v - h / 2)), w, h }; pintaZ();
}

// ---------- los tiempos ----------
function resultado() {
  const c = ctx(), TT = S.T.map(t => ({ t, r: calcula(t, c) })).filter(x => x.r.n > 0 && x.r.t.some(y => y != null)); if (!TT.length) return null;
  const R0 = TT.find(x => x.t === T0()) || TT[0];
  return { tandas: TT.map(x => ({ id: x.t.id, et: x.t.et, pts: x.t.pts, t: x.r.t })), fps: Math.min(...TT.map(x => x.r.fps)), err: Math.max(...TT.map(x => x.r.err)), sal: R0.r.sal, oficial: S.oficial, reac: S.sal === 'mov' && S.reac ? S.reac : null, p: S.p, at: S.at };
}
function finHTML() {
  const o = S.o, R = resultado(), T = TS(); let h = cab('Tiempos', o.tit, 'marca') + '</header><div class="cmx-s">';
  if (!R) return h + '<p class="cmx-p">' + (S.sal === 'ofi' && !(S.oficial > 0) ? 'Falta la marca oficial.' : S.sal === 'ofi' ? 'Falta marcar la meta.' : 'Falta marcar la salida y al menos un punto.') + '</p></div><footer class="cmx-f">' + bt('marca', 'Volver al vídeo', 'cmx-pri') + '</footer>';
  R.tandas.forEach(x => {
    const L = []; let a = 0, m = 0, et = o.lanz ? '0' : 'Salida', ok = true; x.pts.forEach((p, i) => { const t = x.t[i]; if (t == null) { return; } L.push({ et: p.et, acu: t, par: t - a, m: p.m - m, de: et, hasta: p.et }); if (t <= a) ok = false; a = t; m = p.m; et = p.et; });
    if (R.tandas.length > 1) h += '<h3>' + esc(x.et) + '</h3>'; if (!ok) h += '<p class="cmx-mal">Hay puntos en desorden: vuelve al vídeo y revísalos.</p>';
    h += '<div class="cmx-tb cmx-t4"><div><span>Punto</span><b>Tiempo</b><b>Parcial</b>' + (o.lib ? '' : '<b>m/s</b>') + '</div>' + L.map(y => '<div><span>' + esc(y.et) + '</span><b>' + fS(y.acu, o.dec) + '</b><b>' + fS(y.par, o.dec) + '</b>' + (o.lib ? '' : '<b>' + (y.par > 0 && y.m > 0 ? n(y.m / y.par, 2) : '—') + '</b>') + '</div>').join('') + '</div>';
    const G1 = L.filter(y => y.par > 0 && y.m > 0); if (T && T.barras && !o.lib && ok && G1.length > 1) h += '<div class="cmx-gf"><p class="cmx-m">Velocidad en cada tramo (m/s)</p>' + T.barras(G1.map(y => ({ l: y.hasta.replace(' m', ''), v: y.m / y.par, c: y.m / y.par === Math.max(...G1.map(z => z.m / z.par)) ? '#16a34a' : undefined })), { titulo: 'Velocidad en cada tramo', fmt: v => n(v, 2) }) + '</div>';
    const fin = x.t[x.t.length - 1]; if (S.oficial > 0 && o.tipo === 'compe' && fin != null && R.sal !== 'ofi') { const df = fin - S.oficial; h += '<div class="cmx-k"><b>Medido ' + fS(fin, 2) + ' · oficial ' + fS(S.oficial, 2) + '</b><p class="cmx-m">' + (Math.abs(df) <= 2 * R.err + 0.01 ? 'Cuadran: ' + fS(Math.abs(df), 3) + ' s de diferencia.' : (df < 0 ? 'Sale ' + fS(-df, 2) + ' s más rápido' : 'Sale ' + fS(df, 2) + ' s más lento') + ' que el oficial. ' + (R.sal === 'mov' && df < 0 ? 'Con el primer movimiento falta el tiempo de reacción.' : 'Mira si la salida está bien marcada.')) + '</p>' + (Math.abs(df) > 0.005 ? bt('cuadra', 'Cuadrar con el oficial', 'cmx-sec') : '') + '</div>'; }
  });
  h += '<p class="cmx-m">' + esc(notaCam({ fps: R.fps, err: R.err, sal: o.lib ? '' : R.sal, reac: R.reac })) + '</p>' + (S.f && S.f.aprox ? '<p class="cmx-mal">No he podido leer los fotogramas de este archivo: los tiempos son aproximados.</p>' : '');
  h += '<div class="cmx-dos">' + bt('copia', 'Copiar', 'cmx-sec') + (S.f && S.f.grabado ? bt('guarda', 'Guardar el vídeo', 'cmx-sec') : bt('marca', 'Volver al vídeo', 'cmx-sec')) + '</div>';
  return h + '</div><footer class="cmx-f">' + (o.alListo ? bt('pasa', o.boton || 'Usar estos tiempos', 'cmx-pri') : bt('sal', 'Cerrar', 'cmx-pri')) + '</footer>';
}
function textoR() { const R = resultado(); if (!R) return ''; return S.o.tit + '\n' + R.tandas.map(x => (R.tandas.length > 1 ? x.et + ': ' : '') + x.pts.map((p, i) => x.t[i] == null ? '' : p.et + ' ' + fS(x.t[i], S.o.dec)).filter(Boolean).join(' · ')).join('\n') + '\n' + notaCam({ fps: R.fps, err: R.err, sal: S.o.lib ? '' : R.sal, reac: R.reac }); }

// ---------- grabar aquí ----------
let CAM = null;
function paraCam() { const c = CAM; CAM = null; if (!c) return; c.fuera = true; clearInterval(c.tm); try { if (c.mr && c.mr.state !== 'inactive') c.mr.stop(); } catch (_) { } if (c.st) c.st.getTracks().forEach(t => t.stop()); if (c.wl) try { c.wl.release(); } catch (_) { } }
async function abreCam() {
  const yo = S, c = CAM = { fuera: false, marcas: [] }, di = t => { const e = $('[data-r="gtx"]'); if (e) e.innerHTML = t; }, md = navigator.mediaDevices;
  if (!md || !md.getUserMedia || !G.MediaRecorder) { di('Este navegador no deja grabar aquí. Graba con la cámara del móvil y abre el vídeo.'); const f = $('[data-r="fps"]'); if (f) f.textContent = ''; return; }
  const vd = { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: S.fps } }, au = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
  try { try { c.st = await md.getUserMedia({ video: vd, audio: au }); } catch (e) { if (e && e.name === 'NotAllowedError' && !(await sinMicro())) throw e; c.st = await md.getUserMedia({ video: vd }); } }
  catch (e) { if (S !== yo || c.fuera) return; const f = $('[data-r="fps"]'); if (f) f.textContent = ''; di((e && e.name === 'NotAllowedError' ? 'No hay permiso para la cámara: actívalo en los ajustes del navegador.' : e && e.name === 'NotReadableError' ? 'Otra app está usando la cámara: ciérrala y vuelve a entrar.' : 'No encuentro ninguna cámara.') + ' También puedes grabar con la cámara del móvil y abrir el vídeo.'); return; }
  if (S !== yo || c.fuera || CAM !== c) { c.st.getTracks().forEach(t => t.stop()); return; }
  const tr = c.st.getVideoTracks()[0]; let g = {}; try { const q = tr.getCapabilities ? tr.getCapabilities() : {}, mx = q.frameRate && q.frameRate.max; g = tr.getSettings(); if (mx && g.frameRate < S.fps * 0.9 && mx >= S.fps * 0.9) { await tr.applyConstraints(Object.assign({}, vd, { frameRate: { min: S.fps * 0.9, ideal: S.fps } })).catch(() => { }); g = tr.getSettings(); } } catch (_) { }
  const v = $('.cmx-cam'); if (!v) return; v.srcObject = c.st; v.play().catch(() => { }); const fr = Math.round(g.frameRate || 0), f = $('[data-r="fps"]'); if (f) f.textContent = fr ? fr + ' fps' : '';
  if (fr && fr < S.fps * 0.8) di('La cámara da aquí <b>' + fr + ' fps</b>, no ' + S.fps + '. Para ' + S.fps + ', graba con la cámara del móvil en cámara lenta.'); else di('Pon el móvil quieto y en horizontal. Empieza a grabar antes de la salida.');
  const r = $('.cmx-rec'); if (r) r.disabled = false;
}
async function sinMicro() { try { const q = await navigator.permissions.query({ name: 'camera' }); return q.state === 'granted'; } catch (_) { return false; } }
function rec() {
  const c = CAM; if (!c || !c.st) return; if (c.mr) { if (c.mr.state !== 'inactive') c.mr.stop(); return; }
  const M = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x)), yo = S, B = [];
  try { c.mr = new MediaRecorder(c.st, Object.assign({ videoBitsPerSecond: 14e6, videoKeyFrameIntervalDuration: 500 }, M ? { mimeType: M } : {})); } catch (_) { try { c.mr = new MediaRecorder(c.st); } catch (e) { dice('Este navegador no deja grabar'); return; } }
  const mr = c.mr; mr.ondataavailable = e => { if (e.data && e.data.size) B.push(e.data); };
  mr.onstop = () => { clearInterval(c.tm); if (S !== yo || c.fuera && !c.quiere) return; const ty = (mr.mimeType || M || 'video/mp4').split(';')[0], h = new Date(), f = new File([new Blob(B, { type: ty })], 'video-' + h.toISOString().slice(0, 10) + '-' + String(h.getHours()).padStart(2, '0') + String(h.getMinutes()).padStart(2, '0') + (/webm/.test(ty) ? '.webm' : '.mp4'), { type: ty }), pre = c.marcas.length ? c.marcas.slice() : null; paraCam(); if (!f.size) { dice('No se ha grabado nada: prueba otra vez'); va('graba'); return; } carga(f, { grabado: true, pre }); };
  mr.onerror = () => dice('Se ha cortado la grabación'); mr.start(); c.t0 = performance.now(); mr.onstart = () => { c.t0 = performance.now(); };
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => { c.wl = w; }, () => { }); } catch (_) { }
  const k = $('[data-r="crono"]'), b = $('.cmx-rec'), m = $('[data-cm="marcaViva"]'); if (k) k.hidden = false; if (b) { b.classList.add('cmx-on1'); b.setAttribute('aria-label', 'Parar de grabar'); } if (m) m.disabled = false; const g = $('[data-r="gtx"]'); if (g) g.textContent = '«Marca» es opcional: toca en la salida y en cada punto, y luego lo afinas en el vídeo.';
  c.tm = setInterval(() => { const s = (performance.now() - c.t0) / 1000; if (k) k.textContent = fS(s, 1); if (s > 900 && mr.state !== 'inactive') mr.stop(); }, 100);
}
function marcaViva() { const c = CAM; if (!c || !c.mr || c.mr.state !== 'recording') return; c.marcas.push((performance.now() - c.t0) / 1000); if (navigator.vibrate) try { navigator.vibrate(25); } catch (_) { } const T = T0(), j = c.marcas.length - 1; dice(j === 0 ? 'Salida' : j <= T.pts.length ? T.pts[j - 1].et : 'Más marcas que puntos', 900); }
async function guarda() {
  const f = S.f && S.f.file; if (!f) return; try { if (navigator.canShare && navigator.canShare({ files: [f] }) && (iOS() || andr())) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = S.f.url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
}

// ---------- toques ----------
function alClic(e) {
  const b = e.target.closest('[data-cm]'); if (!b || b.disabled || !S) return; const [a, ...r] = b.dataset.cm.split('|'), g = r.join('|'), T = S.T && T0();
  if (a === 'sal') { if (hayMarcas() && !confirm('¿Salir sin guardar los tiempos?')) return; cierra(); }
  else if (a === 'qp') { S.que.tipo = 'compe'; S.que.sec = 'compe'; S.que.prueba = g; S.que.F = null; repinta(); }
  else if (a === 'qt') { S.que.tipo = g; S.que.sec = 'carrera'; S.que.F = null; if (g === 'libre') S.que.F = { tipo: 'libre', d: {} }; repinta(); }
  else if (a === 'qtr') { S.que.F.d.tramo = +g; repinta(); }
  else if (a === 'qok') { const q = S.que, o = S.o; if (q.tipo === 'libre') { prepara({ de: 'libre', lib: true, tit: 'Cronómetro libre', dec: 3, dist: 100, tandas: [{ id: 0, et: 'Marcas', pts: [{ et: 'Marca 1', m: 1 }] }] }); return; } const F = Object.assign({ dia: o.hoy || '', obs: '', arch: [] }, q.F), t = deTest(F); t.boton = o.boton; t.alListo = R => { aTest(F, R); if (o.alTest) o.alTest(F, R); }; prepara(t); }
  else if (a === 'fps') { const m = memFps(S.o.dist || 100); S.fps = +g; m.g[m.k] = +g; try { localStorage.setItem('cam-fps', JSON.stringify(m.g)); } catch (_) { } repinta(); }
  else if (a === 'parc') { S.parc = +g; S.T.forEach((t, i) => { if (!t.fijo && !Object.keys(t.m).length) t.pts = ptsDe(S.o.tandas[i].d, S.parc < S.o.tandas[i].d ? S.parc : 0); }); repinta(); }
  else if (a === 'abre') { const f = $('.cmx-file'); if (f) { f.value = ''; f.click(); } }
  else if (a === 'ult') { S.f = ULT; if (S.fps !== ULT.fps && FPS.includes(ULT.fps)) S.fps = ULT.fps; S.act = 0; S.i = 0; S.f.pre = null; V = null; va('marca'); const f = S.f, yo = S; nuevoVideo(f).then(() => { if (S === yo && S.f === f) { f.duda = f.duda && f.k === 1 && !f.visto; listo(); } }, x => { if (S === yo) falla(x); }); }
  else if (a === 'graba') va('graba'); else if (a === 'rec') rec(); else if (a === 'marcaViva') marcaViva();
  else if (a === 'fuente') { if (CAM && CAM.mr && CAM.mr.state === 'recording' && !confirm('¿Dejar de grabar y perder el vídeo?')) return; if (S.f && !S.f.R) { S.f = null; V = null; } va('fuente'); }
  else if (a === 'marca') { if (S.f && S.f.R) va('marca'); else va('fuente'); }
  else if (a === 'lenta') { const f = S.f; if (g === '3') return lentaNo(); f.duda = false; f.visto = true; if (g === '2') { f.k = f.R.fps / S.fps; f.fps = S.fps; } else { f.k = 1; f.fps = f.R.fps; } const c = $('[data-r="car"]'); c.hidden = true; c.classList.remove('cmx-larga'); listo(); }
  else if (!S.T) return;
  else if (a === 'va') ve(S.i + +g); else if (a === 'play') play();
  else if (a === 'vel') { const L = [1, 0.5, 0.25, 0.1]; S.vel = L[(L.indexOf(S.vel) + 1) % L.length]; b.textContent = { 1: '1×', 0.5: '½×', 0.25: '¼×', 0.1: '⅒×' }[S.vel]; if (V && S.f && S.f.k) try { V.playbackRate = Math.min(16, Math.max(0.0625, S.vel / S.f.k)); } catch (_) { } }
  else if (a === 'zoom') zoom(+g); else if (a === 'marcar') marca();
  else if (a === 'pt') { S.act = +g; pinta(); if (T.m[S.act]) ve(cerca(T.m[S.act].t)); else if (S.act > 0) saltaA(S.act); }
  else if (a === 'tan') { S.ti = +g; S.act = 0; const t = T0(); if (!t.fijo && t.ya == null && S.o.lanz !== true && t.m[0]) S.act = 1; pinta(); }
  else if (a === 'otra') { T.fijo = null; T.ya = null; T.m = {}; S.act = 0; pinta(); }
  else if (a === 'salm') { S.sal = g; S.act = 0; pinta(); } else if (a === 'busca') busca(); else if (a === 'oye') oye(false); else if (a === 'oyeOtro') oye(true);
  else if (a === 'quita') { delete T.m[S.act]; if (S.act === 0 && S.f) S.f.ini = null; pinta(); }
  else if (a === 'pas') { const i = S.act - 1, v = +S.p[i] || 0; S.p[i] = v ? Math.max(0, v + +g) || null : +g > 0 ? (i > 1 && S.p[i - 1] && i < T.pts.length - 1 ? S.p[i - 1] : 1) : null; pintaHer(); }
  else if (a === 'at') { const i = S.act - 1; S.at[i] = S.at[i] === g ? '' : g; pintaHer(); }
  else if (a === 'fin') { if (V) V.pause(); va('fin'); }
  else if (a === 'cuadra') { S.sal = 'ofi'; va('fin'); dice('Ahora se cuenta hacia atrás desde la meta con la marca oficial.'); }
  else if (a === 'copia') { const t = textoR(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => dice('Copiado'), () => dice('No se ha podido copiar')); }
  else if (a === 'guarda') guarda();
  else if (a === 'pasa') { const R = resultado(), o = S.o; if (!R) return; const mal = R.tandas.find(x => desorden(x.t) >= 0); if (mal) { dice(mal.pts[desorden(mal.t)].et + ' queda antes que lo anterior: revísalo antes de guardar.', 4200); return; } cierra(); o.alListo(R); }
}
function repinta() { const s = $('.cmx-s'), y = s ? s.scrollTop : 0, p = S.pant; va(p); const z = $('.cmx-s'); if (z) z.scrollTop = y; }
function alInput(e) {
  const el = e.target; if (!S) return; if (el.classList.contains('cmx-file')) { if (e.type === 'change' && el.files && el.files[0]) { const f = el.files[0]; if (f.type && !/^video\//.test(f.type)) { dice('Eso no es un vídeo'); return; } carga(f); } return; }
  const k = el.dataset.ci; if (!k) return;
  if (k === 'barra') { if (e.type === 'input') ve(+el.value); }
  else if (k === 'salto') { S.salto = el.checked; if (S.salto && S.act) saltaA(S.act); }
  else if (k === 'oficial') { S.oficial = TS().tiempo(el.value); if (S.pant === 'marca') pintaT(); }
  else if (k === 'reac') { const x = num(el.value); S.reac = x > 0 && x < 1 ? x : null; }
  else if (k === 'disp') { const x = num(el.value); S.disp = x >= 0 ? x : null; if (e.type === 'change' && S.f && S.f.gt != null) ve(cerca(S.f.gt - (S.disp || 0) / vSon())); }
  else if (k === 'conD' || k === 'conS') { S.con[k === 'conD' ? 'D' : 's'] = num(el.value) || 0; S.conAb = true; const c = S.con, P = S.T[0].pts.map(p => p.m), xs = S.o.lanz ? [0].concat(P) : P, t = $('[data-r="con"]'); if (t) t.innerHTML = c.D > c.s && c.s >= 0 ? conosTb(xs, conos(xs, c.D, c.s, S.o.dist / 2)) : '<p class="cmx-m">El móvil tiene que quedar más lejos que los conos.</p>'; }
}
function tecla(e) {
  if (!raiz || !S) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const b = $('.cmx-h [data-cm]'); if (b) b.click(); return; }
  if (S.pant !== 'marca' || !S.f || !S.f.R || S.f.duda) return; const en = document.activeElement, esc1 = en && (en.tagName === 'INPUT' && en.type !== 'range' && en.type !== 'checkbox'); if (esc1) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); ve(S.i + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 10 : 1)); }
  else if (e.key === ' ' && !(en && en.tagName === 'BUTTON')) { e.preventDefault(); play(); } else if (e.key === 'Enter' && !(en && en.tagName === 'BUTTON')) { e.preventDefault(); marca(); }
}
addEventListener('resize', () => { if (S && S.pant === 'marca' && S.T) pintaZ(); });

const CSS_CAM = '.cmx-on,.cmx-on body{overflow:hidden!important}.cmx{position:fixed;inset:0;z-index:99990;background:#0b0f1a;color:#eef1f8;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--ink:#eef1f8;--card:#161c2b;--mut:#a7b0c4;--line:#2c354b;--chip:#222a3e;--pri:#5b8cff;--soft:#1c2540;color-scheme:dark;-webkit-tap-highlight-color:transparent}'
  + '.cmx *{box-sizing:border-box}.cmx [hidden]{display:none!important}.cmx-c{position:absolute;inset:0;display:flex;flex-direction:column;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}'
  + '.cmx-h{display:flex;align-items:center;gap:8px;padding:8px 10px;flex:none;position:relative;z-index:2}.cmx-t{flex:1;min-width:0;display:flex;flex-direction:column}.cmx-t b{font-size:16px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cmx-t small{font-size:12.5px;color:var(--mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
  + '.cmx-ic{flex:none;width:44px;height:44px;display:grid;place-items:center;border:0;border-radius:12px;background:#ffffff14;color:inherit;cursor:pointer;padding:0}.cmx-fps{flex:none;font-size:12.5px;font-weight:800;background:#ffffff1f;border-radius:999px;padding:5px 10px}.cmx-fps:empty{display:none}'
  + '.cmx-s{flex:1;overflow:auto;padding:4px 16px 20px;display:flex;flex-direction:column;gap:12px;width:100%;max-width:640px;margin:0 auto}.cmx-s>*{flex:none}.cmx h3{margin:8px 0 -2px;font-size:14px;font-weight:800;color:inherit}.cmx p{margin:0}.cmx-p{font-size:15px;line-height:1.5}.cmx-m{font-size:13px;line-height:1.45;color:var(--mut)}.cmx-m b{color:var(--ink)}.cmx-pie{margin-top:4px!important}.cmx-mal{font-size:13.5px;font-weight:700;color:#fecaca;background:#5b1a1f;border-radius:12px;padding:10px 12px}'
  + '.cmx-f{flex:none;padding:10px 16px 14px;width:100%;max-width:640px;margin:0 auto;display:flex}.cmx-f .cmx-b{flex:1}.cmx-b{min-height:46px;border:0;border-radius:12px;background:#ffffff14;color:inherit;font:inherit;font-size:15px;font-weight:800;padding:0 14px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-align:center}.cmx-b small{display:block;font-size:11.5px;font-weight:600;opacity:.8}.cmx-b:disabled{opacity:.45;cursor:default}'
  + '.cmx-pri{background:#2f66e8;color:#fff}.cmx-sec{background:#ffffff14;border:1px solid var(--line)}.cmx-lnk{min-height:40px;background:none;padding:0;color:#9dbcff;font-size:13.5px;text-decoration:underline;font-weight:700}.cmx-mini{min-height:40px;padding:0 12px;font-size:14px}.cmx button:focus-visible,.cmx input:focus-visible,.cmx summary:focus-visible,.cmx-jog:focus-visible{outline:3px solid #9dbcff;outline-offset:2px}'
  + '.cmx-k{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:10px}.cmx-k>b{font-size:15px}.cmx-l{margin:0;padding-left:20px;font-size:14px;line-height:1.5;display:flex;flex-direction:column;gap:6px}.cmx-dos{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cmx-dos>:only-child{grid-column:1/3}'
  + '.cmx-seg{display:grid;gap:4px;background:#ffffff10;border-radius:14px;padding:4px}.cmx-seg button{min-height:44px;border:0;border-radius:10px;background:none;color:var(--mut);font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px 2px}.cmx-seg b{font-size:13.5px;font-weight:800}.cmx-seg small{font-size:11.5px}.cmx-seg button[aria-pressed=true]{background:#2f66e8;color:#fff}'
  + '.cmx-ops{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}.cmx-ops button{min-height:46px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:inherit;font:inherit;font-size:13.5px;font-weight:700;padding:4px 6px;cursor:pointer;line-height:1.25}.cmx-ops button[aria-pressed=true]{border-color:#7ea6ff;background:#22386f}'
  + '.cmx-in{width:100%;min-height:46px;border:1px solid var(--line);border-radius:12px;background:#0f1524;color:inherit;font:inherit;font-size:16px;padding:0 12px}.cmx-in::placeholder{color:#8b95ab}.cmx-la{display:flex;flex-direction:column;justify-content:space-between;gap:4px;font-size:12.5px;color:var(--mut)}.cmx-d{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:4px 14px}.cmx-d summary{min-height:44px;display:flex;align-items:center;font-weight:800;cursor:pointer}.cmx-d[open]{padding-bottom:14px}.cmx-d>*+*{margin-top:8px}'
  + '.cmx-tb{display:flex;flex-direction:column;font-size:14px;font-variant-numeric:tabular-nums;background:var(--card);border-radius:14px;padding:4px 14px}.cmx-d .cmx-tb{padding:0;background:none}.cmx-tb div{display:grid;grid-template-columns:1.2fr 1fr;gap:8px;padding:9px 0;border-top:1px solid var(--line)}.cmx-tb div:first-child{border-top:0;font-size:12.5px;color:var(--mut)}.cmx-tb b{text-align:right}.cmx-t4 div{grid-template-columns:1.2fr repeat(auto-fit,minmax(40px,1fr))}.cmx-t4 div{grid-template-columns:1.2fr 1fr 1fr 1fr}.cmx-t4 div:has(>:nth-child(3):last-child){grid-template-columns:1.2fr 1fr 1fr}.cmx-gf{background:var(--card);border-radius:14px;padding:12px 10px}.cmx-gf svg{width:100%;height:auto;display:block}.cmx-gf .ts-ley{font-size:12px;color:var(--mut)}'
  + '.cmx-av{position:absolute;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 64px);z-index:9;background:#f8fafc;color:#111827;font-weight:700;font-size:13.5px;line-height:1.35;border-radius:12px;padding:10px 14px;width:max-content;max-width:min(92vw,460px);text-align:center;box-shadow:0 8px 24px #0008;pointer-events:none}'
  // marcar
  + '.cmx-marca~.cmx-av{left:10px;transform:none;top:calc(env(safe-area-inset-top) + 6px);max-width:min(calc(100vw - 118px),460px);text-align:left}.cmx-g{flex:1;min-height:0;display:flex;flex-direction:column}.cmx-v{flex:1;min-height:120px;position:relative;overflow:hidden;background:#000;touch-action:none}.cmx-vz{position:absolute;inset:0;transform-origin:50% 50%}.cmx-vz video{width:100%;height:100%;object-fit:contain;display:block}.cmx-roi{position:absolute;border:2px solid #facc15;border-radius:8px;box-shadow:0 0 0 1px #0009;pointer-events:none}'
  + '.cmx-clk{display:flex;align-items:center;gap:8px}.cmx-clk b{font-size:28px;line-height:1.1;font-weight:800;font-variant-numeric:tabular-nums;min-width:96px}.cmx-clk small{flex:1;font-size:11.5px;line-height:1.3;color:var(--mut);white-space:pre-line}.cmx-clk .cmx-ic{height:40px;min-height:40px}.cmx-car{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:#0b0f1af2;text-align:center;padding:14px;font-size:15px;overflow:auto;z-index:3}.cmx-car small{font-size:13px;color:#c3cbdb;max-width:420px}.cmx-car .cmx-b{flex-direction:column;gap:0;width:100%;max-width:420px;padding:6px 12px}.cmx-car.cmx-larga{position:fixed;inset:calc(env(safe-area-inset-top) + 60px) 0 0;z-index:5}'
  + '.cmx-p2{flex:0 1 auto;min-height:0;overflow-y:auto;scrollbar-width:none;padding:6px 12px 10px;display:flex;flex-direction:column;gap:8px;width:100%;max-width:760px;margin:0 auto}.cmx-p2>*{flex:none}.cmx-rg{width:100%;height:26px;margin:0;accent-color:#5b8cff;touch-action:none}.cmx-jog{height:34px;border-radius:10px;background:#ffffff0d;position:relative;overflow:hidden;touch-action:none;cursor:ew-resize;display:grid;place-items:center;font-size:12px;font-weight:700;color:#cdd5e4;user-select:none;-webkit-user-select:none}.cmx-jog i{position:absolute;inset:0;background:repeating-linear-gradient(90deg,#ffffff2e 0 1px,transparent 1px 7px);background-position-x:var(--x,0);-webkit-mask:linear-gradient(90deg,#000,#0000 28% 72%,#000);mask:linear-gradient(90deg,#000,#0000 28% 72%,#000)}.cmx-jog span{position:relative;pointer-events:none}'
  + '.cmx-ct{display:grid;grid-template-columns:1fr 1fr 1.3fr 1fr 1fr 1fr;gap:6px}.cmx-ct .cmx-b{padding:0;font-variant-numeric:tabular-nums}.cmx-play{background:#ffffff26}.cmx-pts,.cmx-tand{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;position:relative}.cmx-pts::-webkit-scrollbar,.cmx-tand::-webkit-scrollbar{display:none}.cmx-pts button,.cmx-tand button{flex:none;min-width:62px;min-height:46px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:inherit;font:inherit;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:2px 8px;white-space:nowrap}.cmx-pts b,.cmx-tand b{font-size:13px}.cmx-pts small,.cmx-tand small{font-size:12px;font-variant-numeric:tabular-nums;color:var(--mut)}.cmx-pts .cmx-hay{background:#12321f;border-color:#2c7a48}.cmx-pts .cmx-hay small{color:#a7f3c4}.cmx-pts button[aria-pressed=true],.cmx-tand button[aria-pressed=true]{border:2px solid #7ea6ff}'
  + '[data-r=her]{display:flex;flex-direction:column;gap:8px}.cmx-f2{display:flex;position:sticky;bottom:0;background:#0b0f1a;z-index:1}.cmx-gran{flex:1;min-height:54px;font-size:17px}.cmx-ps{display:flex;align-items:center;gap:6px;font-size:13px;color:var(--mut);flex-wrap:wrap}.cmx-ps>b{min-width:26px;text-align:center;font-size:18px;color:var(--ink);font-variant-numeric:tabular-nums}.cmx-ch{min-height:44px;min-width:44px;padding:0;font-size:17px}.cmx-ch[aria-pressed=true]{background:#2f66e8}.cmx-pi{margin-left:auto;display:flex;align-items:center;gap:6px;color:var(--mut)}.cmx-sa{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--mut);min-height:30px}.cmx-sa input{width:20px;height:20px;accent-color:#5b8cff}.cmx-qt{display:flex}.cmx-qt .cmx-lnk{min-height:32px}'
  // grabar
  + '.cmx-cam{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}.cmx-gr{margin-top:auto;position:relative;z-index:2;padding:16px;background:linear-gradient(#0000,#000c 40%);display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}.cmx-gr .cmx-m{color:#e5e9f2;max-width:460px}.cmx-crono{font-size:34px;line-height:1;font-variant-numeric:tabular-nums}.cmx-gb{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:16px;width:100%;max-width:460px}.cmx-viva{flex-direction:column;gap:0;min-height:60px;background:#ffffff2b}.cmx-rec{width:76px;height:76px;border-radius:50%;border:4px solid #fff;background:none;padding:0;display:grid;place-items:center;cursor:pointer}.cmx-rec i{width:56px;height:56px;border-radius:50%;background:#ef4444;transition:.15s}.cmx-rec.cmx-on1 i{width:30px;height:30px;border-radius:7px}.cmx-rec:disabled{opacity:.4}'
  + '@media (orientation:landscape) and (max-height:560px),(min-width:900px){.cmx-g{flex-direction:row}.cmx-p2{width:min(46%,430px);max-width:none;margin:0;overflow:auto}.cmx-v{min-height:0}.cmx-f2{padding-top:4px;margin-top:auto}}'
  + '@media (max-height:640px) and (orientation:portrait){.cmx-jog{height:28px}.cmx-p2{gap:6px;padding-bottom:6px}.cmx-gran{min-height:48px}}@media (prefers-reduced-motion:reduce){.cmx-rec i{transition:none}}';

G.CM = { abrir, cierra, deTest, aTest, deSerie, aSerie, pvLimpia, parcTxt, parcHTML, sirve, notaCam, fS, abierta: () => !!raiz, ultimo: () => ULT, _: { lee, escalaDe, golpes, cambio, conos, calcula, disparos, estado: () => S, video: () => V, ve, carga } };
})(typeof window !== 'undefined' ? window : globalThis);
