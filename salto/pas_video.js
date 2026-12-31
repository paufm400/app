// Pasos con vídeo · leer el vídeo entero, fotograma a fotograma y por orden, tan deprisa como deje el aparato.
// Con MP4 o MOV se abre el archivo por dentro y se descodifica aquí (WebCodecs); si el navegador no puede, se va buscando cada fotograma como en Técnica.
const PV = (() => {
  const u32 = (d, o) => d.getUint32(o), u64 = (d, o) => d.getUint32(o) * 4294967296 + d.getUint32(o + 4), i64 = (d, o) => d.getInt32(o) * 4294967296 + d.getUint32(o + 4), t4 = (d, o) => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3)), hx = (x, n) => x.toString(16).toUpperCase().padStart(n, '0');
  const trozo = async (f, a, b) => new DataView(await f.slice(a, b).arrayBuffer());
  function cajas(d, a, b) { const L = []; for (let o = a; o + 8 <= b;) { let t = u32(d, o), h = 8; if (t === 1) { if (o + 16 > b) break; t = u64(d, o + 8); h = 16; } else if (t === 0) t = b - o; if (t < h) break; L.push({ k: t4(d, o + 4), a: o + h, b: Math.min(b, o + t) }); o += t; } return L; }
  const caja = (d, c, ...ks) => { for (const k of ks) c = c && cajas(d, c.a, c.b).find(x => x.k === k); return c || null; };

  // cómo se llama el códec y qué necesita el descodificador para arrancar
  function codec(d, e) {   // e: la entrada de «stsd»
    const z = { a: e.a + 78, b: e.b }, by = c => new Uint8Array(d.buffer.slice(d.byteOffset + c.a, d.byteOffset + c.b));
    if (e.k === 'avc1' || e.k === 'avc3') { const c = caja(d, z, 'avcC'); if (!c) return null; const u = by(c); return { codec: 'avc1.' + hx(u[1], 2) + hx(u[2], 2) + hx(u[3], 2), description: u }; }
    if (['hvc1', 'hev1', 'dvh1', 'dvhe'].includes(e.k)) {
      const c = caja(d, z, 'hvcC'); if (!c) return null; const u = by(c), esp = ['', 'A', 'B', 'C'][u[1] >> 6], alto = u[1] >> 5 & 1 ? 'H' : 'L'; let k = 0; for (let i = 0, v = (u[2] << 24 | u[3] << 16 | u[4] << 8 | u[5]) >>> 0; i < 32; i++) { k = (k * 2 + (v & 1)) >>> 0; v >>>= 1; }
      let r = []; for (let i = 6; i < 12; i++) r.push(u[i]); while (r.length && !r[r.length - 1]) r.pop(); return { codec: (e.k[0] === 'h' ? e.k : 'hvc1') + '.' + esp + (u[1] & 31) + '.' + k.toString(16).toUpperCase() + '.' + alto + u[12] + r.map(x => '.' + x.toString(16).toUpperCase()).join(''), description: u };
    }
    if (e.k === 'vp09') { const c = caja(d, z, 'vpcC'); if (!c) return null; const u = by(c); return { codec: 'vp09.' + [u[4], u[5], u[6] >> 4].map(x => String(x).padStart(2, '0')).join('.') }; }
    if (e.k === 'av01') { const c = caja(d, z, 'av1C'); if (!c) return null; const u = by(c), pr = u[1] >> 5, ni = u[1] & 31, ti = u[2] >> 7, hb = u[2] >> 6 & 1, tb = u[2] >> 5 & 1; return { codec: 'av01.' + pr + '.' + String(ni).padStart(2, '0') + (ti ? 'H' : 'M') + '.' + (hb ? (tb ? '12' : '10') : '08'), description: u.length > 4 ? u : undefined }; }
    return null;
  }
  // el índice del vídeo: de cada fotograma, dónde está, cuánto ocupa, a qué hora sale y si se puede empezar por él. También cuánto hay que girarlo
  async function indice(f) {
    const M = [], tope = f.size; let P = null, cfg = null, gi = 0, dD = {}, base = 0, n0 = 0, W = 0, H = 0;
    for (let o = 0, k0 = 0; o + 8 <= tope && k0 < 200000; k0++) {
      const c = await trozo(f, o, Math.min(tope, o + 16)); let t = u32(c, 0), h = 8; const k = t4(c, 4); if (!k0 && !['ftyp', 'moov', 'mdat', 'free', 'wide', 'skip', 'pnot'].includes(k)) return null; if (t === 1) { t = u64(c, 8); h = 16; } else if (t === 0) t = tope - o; if (t < h) break;
      if (k === 'moov' && !P) {
        const d = await trozo(f, o + h, Math.min(tope, o + t)), R = { a: 0, b: d.byteLength }, mh = caja(d, R, 'mvhd'), ev = mh ? u32(d, mh.a + (d.getUint8(mh.a) === 1 ? 20 : 12)) || 1 : 1;
        for (const tk of cajas(d, 0, d.byteLength).filter(x => x.k === 'trak')) {
          const hl = caja(d, tk, 'mdia', 'hdlr'); if (!hl || t4(d, hl.a + 8) !== 'vide') continue; const md = caja(d, tk, 'mdia', 'mdhd'), th = caja(d, tk, 'tkhd'), sb = caja(d, tk, 'mdia', 'minf', 'stbl'), sd = sb && caja(d, sb, 'stsd'); if (!md || !th || !sd) continue;
          const e = cajas(d, sd.a + 8, sd.b)[0]; cfg = e && codec(d, e); if (!cfg) return null; W = d.getUint16(e.a + 24); H = d.getUint16(e.a + 26); cfg.codedWidth = W; cfg.codedHeight = H;
          const v1 = d.getUint8(th.a) === 1, m = th.a + (v1 ? 52 : 40), a0 = d.getInt32(m) / 65536, b0 = d.getInt32(m + 4) / 65536; gi = (Math.round(Math.atan2(b0, a0) * 2 / Math.PI) + 4) % 4;
          P = { id: u32(d, th.a + (v1 ? 20 : 12)), ts: u32(d, md.a + (d.getUint8(md.a) === 1 ? 20 : 12)) || 1, mt: 0, vacio: 0 };
          const el = caja(d, tk, 'edts', 'elst'); if (el) { const w1 = d.getUint8(el.a) === 1, q = u32(d, el.a + 4); for (let i = 0, z = el.a + 8; i < q && z + (w1 ? 20 : 12) <= el.b; i++, z += w1 ? 20 : 12) { const du = w1 ? u64(d, z) : u32(d, z), mt = w1 ? i64(d, z + 8) : d.getInt32(z + 4); if (mt < 0) { P.vacio += du / ev; continue; } P.mt = mt; break; } }
          const st = caja(d, sb, 'stts'), ct = caja(d, sb, 'ctts'), sz = caja(d, sb, 'stsz'), sc = caja(d, sb, 'stsc'), co = caja(d, sb, 'stco'), c6 = caja(d, sb, 'co64'), ss = caja(d, sb, 'stss');
          if (sz && u32(d, sz.a + 8)) {
            const N = u32(d, sz.a + 8), f0 = u32(d, sz.a + 4); for (let i = 0; i < N; i++) M.push({ n: f0 || u32(d, sz.a + 12 + 4 * i), o: 0, d: 0, c: 0, k: ss ? 0 : 1 });
            let i = 0, t2 = 0; for (let q = 0, z = st.a + 8, C = u32(d, st.a + 4); q < C; q++, z += 8) for (let j = u32(d, z), de = u32(d, z + 4); j > 0 && i < N; j--) { M[i++].d = t2; t2 += de; } base = t2;
            if (ct) { i = 0; for (let q = 0, z = ct.a + 8, C = u32(d, ct.a + 4); q < C; q++, z += 8) for (let j = u32(d, z), x = d.getInt32(z + 4); j > 0 && i < N; j--) M[i++].c = x; }
            if (ss) for (let q = 0, C = u32(d, ss.a + 4); q < C; q++) { const x = M[u32(d, ss.a + 8 + 4 * q) - 1]; if (x) x.k = 1; }
            const X = co || c6, nc = u32(d, X.a + 4), ns = u32(d, sc.a + 4); i = 0; for (let q = 0, r = 0; q < nc && i < N; q++) { while (r + 1 < ns && u32(d, sc.a + 8 + 12 * (r + 1)) <= q + 1) r++; let z = co ? u32(d, X.a + 8 + 4 * q) : u64(d, X.a + 8 + 8 * q); for (let j = u32(d, sc.a + 12 + 12 * r); j > 0 && i < N; j--) { M[i].o = z; z += M[i++].n; } }
          }
          break;
        }
        if (!P) return null; const mx = caja(d, R, 'mvex'); if (mx) for (const x of cajas(d, mx.a, mx.b)) if (x.k === 'trex' && u32(d, x.a + 4) === P.id) dD = { d: u32(d, x.a + 12), n: u32(d, x.a + 16), f: u32(d, x.a + 20) };
      } else if (k === 'moof' && P) {   // lo que graba el navegador va a trozos
        const d = await trozo(f, o + h, Math.min(tope, o + t)); for (const tf of cajas(d, 0, d.byteLength).filter(x => x.k === 'traf')) {
          const th = caja(d, tf, 'tfhd'); if (!th || u32(d, th.a + 4) !== P.id) continue; const fl = u32(d, th.a) & 0xffffff; let q = th.a + 8, b0 = o, dd = dD.d, dn = dD.n, df = dD.f; if (fl & 1) { b0 = u64(d, q); q += 8; } if (fl & 2) q += 4; if (fl & 8) { dd = u32(d, q); q += 4; } if (fl & 16) { dn = u32(d, q); q += 4; } if (fl & 32) { df = u32(d, q); q += 4; }
          const td = caja(d, tf, 'tfdt'); if (td) base = d.getUint8(td.a) === 1 ? u64(d, td.a + 4) : u32(d, td.a + 4); let z = b0;
          for (const tr of cajas(d, tf.a, tf.b).filter(x => x.k === 'trun')) { const v = d.getUint8(tr.a), g = u32(d, tr.a) & 0xffffff, c1 = u32(d, tr.a + 4); let r = tr.a + 8, ff = null; if (g & 1) { z = b0 + d.getInt32(r); r += 4; } if (g & 4) { ff = u32(d, r); r += 4; } for (let i = 0; i < c1 && r <= tr.b; i++) { let du = dd, n = dn, x = i === 0 && ff != null ? ff : df, c = 0; if (g & 256) { du = u32(d, r); r += 4; } if (g & 512) { n = u32(d, r); r += 4; } if (g & 1024) { x = u32(d, r); r += 4; } if (g & 2048) { c = v ? d.getInt32(r) : u32(d, r); r += 4; } M.push({ n, o: z, d: base, c, k: x >>> 16 & 1 ? 0 : 1 }); z += n; base += du; } }
        }
      }
      o += t;
    }
    if (!P || M.length < 2 || !M[0].k) return null; M.forEach(m => { m.t = (m.d + m.c - P.mt) / P.ts + P.vacio; }); return { cfg, M, gi, W, H, n0 };
  }

  // V: { W, H: tamaño de trabajo (nunca más de 1280 de ancho); q: cuántas veces más fino es el vídeo; pts: la hora de cada fotograma; recorre(I, fn, ch): da por orden los fotogramas I, cada uno como { im, q }, listo para dibujar. Con ch = { w, h } y lectura directa llegan ya a ese tamaño, con su lienzo en x: mucho más rápido si solo se quieren pequeños }
  const ANCHO = 1280, medida = (w, h) => { const s = Math.min(1, ANCHO / Math.max(w, h)); return { W: Math.round(w * s), H: Math.round(h * s) }; };
  function descodifica(file, X, R, nota) {
    const orden = X.M.map((m, i) => i).filter(i => X.M[i].t > -R.dt / 2).sort((a, b) => X.M[a].t - X.M[b].t), sale = new Map(orden.map((i, n) => [i, n])), gir = X.gi % 2, w = gir ? X.H : X.W, h = gir ? X.W : X.H, V = Object.assign(medida(w, h), { N: orden.length, pts: orden.map(i => X.M[i].t), modo: 'directo', cierra() { V.fin = 1; } }); V.q = w / V.W;
    let lz = null, bl = null; const lee = async m => { if (!bl || m.o < bl.a || m.o + m.n > bl.b) { const a = m.o, b = Math.min(file.size, a + Math.max(m.n, 6 << 20)); bl = { a, b, u: new Uint8Array(await file.slice(a, b).arrayBuffer()) }; } return bl.u.subarray(m.o - bl.a, m.o - bl.a + m.n); };
    // siempre pasa por un lienzo, y ahí se endereza si el móvil grabó girado. Safari no hace caso del recorte al dibujar un VideoFrame (da la imagen entera aplastada), y del lienzo sí
    const pon = f => { const e = Math.min(1, 1920 / Math.max(w, h)); if (!lz) { lz = document.createElement('canvas'); lz.width = Math.round(w * e); lz.height = Math.round(h * e); } const c = lz.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.translate(lz.width / 2, lz.height / 2); c.rotate(X.gi * Math.PI / 2); c.drawImage(f, -(gir ? lz.height : lz.width) / 2, -(gir ? lz.width : lz.height) / 2, gir ? lz.height : lz.width, gir ? lz.width : lz.height); return { im: lz, q: lz.width / V.W }; };
    // en el iPhone se pasa antes por el lienzo grande, para que encoja igual que siempre; lo que se ahorra es sacar de la gráfica la imagen entera
    let lc = null; const encoge = (f, ch) => { if (!lc || lc.width !== ch.w || lc.height !== ch.h) { lc = document.createElement('canvas'); lc.width = ch.w; lc.height = ch.h; } const c = lc.getContext('2d'), a = gir ? ch.h : ch.w, b = gir ? ch.w : ch.h; c.imageSmoothingQuality = 'high'; c.setTransform(1, 0, 0, 1, 0, 0); if (typeof esIOS !== 'undefined' && esIOS) { const g = pon(f); c.drawImage(g.im, 0, 0, ch.w, ch.h); return { im: lc, q: ch.w / V.W, x: c }; } c.translate(ch.w / 2, ch.h / 2); c.rotate(X.gi * Math.PI / 2); c.drawImage(f, -a / 2, -b / 2, a, b); return { im: lc, q: ch.w / V.W, x: c }; };
    const directo = async (I, fn, ch) => {
      if (!I.length) return true; const quiere = new Set(I), Q = [], de = new Map(); let err = null, des = null, sigue = true, vive = Date.now(); const muerto = () => Date.now() - vive > 8000, avisa = () => { vive = Date.now(); if (des) { const d = des; des = null; d(); } }, duerme = ms => new Promise(s => { const to = setTimeout(() => { const d = des; des = null; if (d) d(); }, ms); des = () => { clearTimeout(to); s(); }; });   // sin quitar el reloj, los de antes despertaban a destiempo y un vídeo lento parecía parado
      const dec = new VideoDecoder({ output: f => { const n = de.get(f.timestamp); if (n != null && quiere.has(n)) Q.push([n, f]); else f.close(); avisa(); }, error: e => { err = e; avisa(); } }); dec.configure(Object.assign({ optimizeForLatency: false }, X.cfg)); dec.ondequeue = avisa;
      const saca = async () => { while (Q.length && sigue) { const [n, f] = Q.shift(); try { if (await fn(n, ch ? encoge(f, ch) : pon(f)) === false) sigue = false; } finally { f.close(); vive = Date.now(); } } };
      try {
        // por dónde empezar: el fotograma suelto anterior al primero que se quiere. Si hay un hueco grande, se salta al siguiente suelto
        const L = I.map(n => orden[n]).sort((a, b) => a - b); let i = -1; const atras = x => { while (x > 0 && !X.M[x].k) x--; return x; };
        for (let k = 0; k < L.length && sigue;) {
          const z = atras(L[k]); if (z > i) i = z; const m = X.M[i], ts = Math.round(m.t * 1e6) + 1e7; if (sale.has(i)) de.set(ts, sale.get(i)); dec.decode(new EncodedVideoChunk({ type: m.k ? 'key' : 'delta', timestamp: ts, data: await lee(m) })); while (k < L.length && L[k] <= i) k++; i++;
          await saca(); for (let v = 0; (dec.decodeQueueSize > 5 || Q.length) && !err && sigue; v++) { await duerme(400); await saca(); if (muerto()) throw new Error('el vídeo no avanza'); } if (err) throw err;
        }
        // los que faltan por salir (algunos se guardan dentro hasta el final)
        if (sigue) { let ya = false, mal = null; dec.flush().then(() => { ya = true; avisa(); }, e => { mal = e; ya = true; avisa(); }); for (let v = 0; !ya || Q.length; v++) { await saca(); if (!sigue) break; if (!ya) await duerme(200); if (muerto()) throw new Error('el vídeo no avanza'); } if (mal && sigue) throw mal; }
      } finally { Q.forEach(q => q[1].close()); try { dec.close(); } catch (e) { /* ya estaba */ } } return sigue;
    };
    // si el descodificador se para a medias (pasa en algún iPhone), se abre otro y se sigue por donde iba; si no avanza, se lee con el reproductor, más despacio
    let otro = null; const lento = () => otro || (otro = buscando(file, R)), cierra0 = V.cierra; V.cierra = () => { cierra0(); if (otro) otro.then(o => o.cierra(), () => {}); };
    V.recorre = async (I, fn, ch) => {
      let ult = -1, suyo = null, queda = I; const f2 = async (n, z) => { let r; try { r = await fn(n, z); } catch (e) { suyo = e; throw e; } ult = n; return r; };
      for (let k = 0; k < 5 && V.modo === 'directo' && !V.fin; k++) {
        const antes = ult; try { const r = await directo(queda, f2, ch); queda = I.filter(n => n > ult); if (r === false || !queda.length) return r; throw new Error('faltan fotogramas'); }
        catch (e) { if (suyo) throw e; V.fallo = (e && (e.message || e.name)) || 'sin motivo'; nota('se para en ' + ult + ' (' + V.fallo + ')'); queda = I.filter(n => n > ult); if (!queda.length) return true; if (ult === antes) break; }
      }
      if (V.fin) return false; if (!otro) nota('leo despacio'); let o; try { o = await lento(); } catch (e) { nota('despacio tampoco (' + (e && (e.message || e.name)) + ')'); otro = null; throw e; } if (V.modo === 'directo') { V.modo = 'buscando'; if (V.alLento) V.alLento(); }
      const L = queda.map(n => { const t = V.pts[n]; let a = 0, b = o.pts.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (o.pts[m] <= t) a = m; else b = m; } return Math.abs(o.pts[b] - t) < Math.abs(o.pts[a] - t) ? b : a; }); let i = 0; return o.recorre(L, (_, z) => f2(queda[i++], { im: z.im, q: o.W * o.q / V.W }));
    };
    return V;
  }
  async function buscando(file, R) {   // el camino lento: pedir cada fotograma al reproductor
    const c = document.createElement('div'); c.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;overflow:hidden;pointer-events:none'; document.body.appendChild(c); let L; try { L = await TC.lector(file, c, () => {}); } catch (e) { c.remove(); throw e; }
    const V = Object.assign(medida(L.w, L.h), { N: L.N, pts: L.pts, modo: 'buscando', cierra() { L.cierra(); c.remove(); } }); V.q = L.w / V.W; let turno = Promise.resolve(); V.recorre = (I, fn) => { const p = turno.then(async () => { for (const n of I) { await L.va(n); if (await fn(n, { im: L.v, q: V.q }) === false) return false; } return true; }); turno = p.catch(() => {}); return p; }; return V;
  }
  // nota(t): por dónde va, para poder contarlo si algo falla
  async function abre(file, nota = () => {}) {
    const R = await CM._.lee(file); let V = null; nota(R ? R.pts.length + ' fotogramas' : 'sin índice');
    if (typeof VideoDecoder !== 'undefined' && R) try { const X = await indice(file); if (X) { const s = await VideoDecoder.isConfigSupported(X.cfg); nota(X.cfg.codec + ' ' + X.W + '×' + X.H + ' giro ' + X.gi + (s && s.supported ? '' : ' no admitido')); if (s && s.supported) { V = descodifica(file, X, R, nota); let n = 0; let to; const va = await Promise.race([V.recorre([0, 1, 2].filter(i => i < V.N), () => { n++; }), new Promise(z => { to = setTimeout(z, 12000, 'tarda'); })]); clearTimeout(to); nota('prueba ' + n + (va === 'tarda' ? ' tarda' : '')); if (!n || va === 'tarda') V = null; /* si no arranca, al camino lento */ } } } catch (e) { nota('rápido no (' + (e && (e.message || e.name)) + ')'); V = null; }
    if (!V) { nota('leo despacio'); V = await buscando(file, R); } V.R = R || { fps: 30, dt: 1 / 30, cap: null }; V.fps = V.R.fps; return V;
  }
  return { abre, indice, medida };
})();
if (typeof module !== 'undefined') module.exports = PV;
