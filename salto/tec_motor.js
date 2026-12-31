// Técnica · motor: el vídeo fotograma a fotograma, los ángulos y los tiempos de apoyo, y la lámina (lo que se ve en pantalla y lo que se graba).
const TC = (() => {
  const conRV = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
  const espera = (el, ev, ms) => new Promise((s, n) => { const q = () => { clearTimeout(to); el.removeEventListener(ev, si); el.removeEventListener('error', no); }, si = () => { q(); s(); }, no = () => { q(); n(new Error('error')); }, to = setTimeout(() => { q(); n(new Error('tarda')); }, ms || 15000); el.addEventListener(ev, si); el.addEventListener('error', no); });
  const media = L => L.reduce((a, b) => a + b, 0) / L.length, mitad = L => L.slice().sort((a, b) => a - b)[L.length >> 1];

  // ---------- el vídeo: siempre se sabe qué fotograma se está viendo ----------
  // al(que): 'foto' cuando hay un fotograma nuevo en pantalla, 'anda' y 'para'
  async function lector(file, caja, al) {
    const v = document.createElement('video'), url = URL.createObjectURL(file); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disablePictureInPicture = true; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true'); caja.appendChild(v);
    const L = { v, url, file, i: 0, off: 0, hasta: null, vivo: true, R: null }; let quiere = null, yendo = false, rv = 0, visto = null, sordo = 0, turno = 0;   // visto: la hora del último fotograma que ha salido de verdad
    L.cierra = () => { L.vivo = false; clearInterval(rv); try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { /* ya estaba */ } v.remove(); URL.revokeObjectURL(url); };
    const pon = (t, seguro) => new Promise(ok => {
      let mt = null, vis = !seguro || !conRV, ido = false, hecho = false;
      const fin = () => { if (!hecho && ido && vis) { hecho = true; clearTimeout(to); ok(mt); } }, sk = () => { v.removeEventListener('seeked', sk); ido = true; if (!vis) setTimeout(() => { vis = true; fin(); }, 90); fin(); };
      const to = setTimeout(() => { ido = vis = true; v.removeEventListener('seeked', sk); fin(); }, 2500);
      if (conRV) v.requestVideoFrameCallback((_, m) => { visto = mt = m.mediaTime; vis = true; fin(); });
      if (Math.abs(v.currentTime - t) < 1e-7) { if (visto == null || !L.R || L.cerca(visto - L.off) === L.cerca(t - L.off - L.R.dt / 2)) { ido = vis = true; fin(); return; } t += 2e-4; }   // ya está ahí; si se ve otro fotograma, se le hace buscar
      v.addEventListener('seeked', sk); v.currentTime = t;
    });
    const medio = i => { const P = L.R.pts, a = P[i], b = i + 1 < P.length ? P[i + 1] : a + L.R.dt; return Math.max(0, L.off + (a + Math.min(b, a + L.R.dt * 1.5)) / 2); };
    L.cerca = t => { const P = L.R.pts; let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m] <= t) a = m; else b = m; } return Math.abs(P[b] - t) < Math.abs(P[a] - t) ? b : a; };
    try {
      const R = await CM._.lee(file), m = espera(v, 'loadeddata', 25000); v.src = url; v.load();
      if (esIOS) { try { await v.play(); v.pause(); } catch (e) { /* se pinta al moverse */ } }
      await m; if (!isFinite(v.duration)) { v.currentTime = 1e7; try { await espera(v, 'seeked', 6000); } catch (e) { /* sigue */ } v.currentTime = 0; try { await espera(v, 'seeked', 4000); } catch (e) { /* sigue */ } }
      if (R) {   // la hora del archivo y la del navegador pueden no empezar igual
        L.R = R; const P = R.pts, N = P.length;
        if (!conRV) L.off = -P[0]; else {
          await pon(medio(Math.min(4, N - 1)), true); const m0 = await pon(0, true); if (m0 != null && Math.abs(m0 - P[0]) > 2e-3) L.off = m0 - P[0];
          let mal = 0; const D = []; for (const q of [0.12, 0.5, 0.85]) { const i = Math.min(N - 2, Math.max(1, Math.round(N * q))), x = await pon(medio(i), true); if (x == null) continue; const e = x - P[i] - L.off; if (Math.abs(e) > R.dt * 0.6) mal++; else D.push(e); }
          L.fia = mal < 2; if (mal > 1) L.off = 0; else if (D.length && Math.abs(mitad(D)) > 1e-3) L.off += mitad(D);
        }
      } else { L.aprox = true; const dt = 1 / 30, P = []; for (let t = 0; t < v.duration; t += dt) P.push(t); L.R = { pts: P, dt, fps: 30, cap: null, dur: v.duration }; }
    } catch (e) { L.cierra(); throw e; }
    L.w = v.videoWidth || 16; L.h = v.videoHeight || 9; L.N = L.R.pts.length; L.pts = L.R.pts; L.r = [0, L.N - 1]; L.trozo = (a, b) => { const i = L.cerca(a), j = L.cerca(b); if (j > i) L.r = [i, j]; };   // r: de qué fotograma a cuál se puede mover (un vídeo con varios atletas)
    L.t = () => L.pts[L.i];
    const topa = () => { const tp = L.hasta != null ? L.hasta : L.r[1] < L.N - 1 ? L.r[1] : null; if (tp != null && L.i >= tp) { const h = tp, fin = L.hasta == null; L.hasta = null; v.pause(); L.i = h; pon(medio(h), true).then(() => { if (L.vivo) { al('foto'); if (fin) al('para'); if (L.alTope) { const f = L.alTope; L.alTope = null; f(); } } }); return true; } return false; };
    if (conRV) { const g = (_, m) => { if (!L.vivo) return; visto = m.mediaTime; if (!v.paused && L.hasta !== -1) { L.i = L.cerca(m.mediaTime - L.off); if (topa()) { v.requestVideoFrameCallback(g); return; } } al('foto'); v.requestVideoFrameCallback(g); }; v.requestVideoFrameCallback(g); }
    else rv = setInterval(() => { if (!v.paused) { L.i = L.cerca(v.currentTime - L.off); if (!topa()) al('foto'); } }, 25);
    v.addEventListener('ended', () => { if (!L.vivo) return; L.i = L.N - 1; al('foto'); al('para'); if (L.alTope) { const f = L.alTope; L.alTope = null; L.hasta = null; f(); } });
    // al quedarse quieto: que lo que se ve sea el fotograma pedido. En el iPhone el aviso del fotograma nuevo a veces no llega (sobre todo al volver a la app) y se quedaba la imagen de antes
    const repinta = () => { const n = ++turno; for (const ms of [0, 90, 300]) setTimeout(() => { if (L.vivo && n === turno && v.paused) al('foto'); }, ms); };
    const bien = i => visto != null && L.cerca(visto - L.off) === i, para = ms => new Promise(s => setTimeout(s, ms));
    async function asegura(i) {
      if (!conRV || !L.fia || sordo > 2) return; const aun = () => L.vivo && v.paused && L.i === i && quiere == null;
      for (let n = 0; n < 2; n++) { for (let k = 0; k < 6 && !bien(i); k++) { await para(25); if (!aun()) return; } if (bien(i)) { sordo = 0; return; } const t = medio(i); await pon(Math.max(0, t - L.R.dt * .2), true); if (!aun()) return; await pon(t, true); if (!aun()) return; }
      if (bien(i)) sordo = 0; else sordo++;   // si nunca avisa, se deja de insistir
    }
    L.despierta = () => { if (!L.vivo || !v.paused) return; visto = null; sordo = 0; L.ve(L.i); };   // al volver a la app
    L.ve = i => {   // pide un fotograma; si llegan muchos seguidos, solo se busca el último
      if (!v.paused) { v.pause(); al('para'); } L.i = Math.max(L.r[0], Math.min(L.r[1], Math.round(i))); quiere = L.i;
      if (!yendo) (async () => { yendo = true; try { while (quiere != null && L.vivo) { const q = quiere; quiere = null; await pon(medio(q)); if (L.vivo) al('foto'); if (quiere == null && L.vivo && v.paused) await asegura(q); } if (L.vivo) repinta(); } finally { yendo = false; } })();
    };
    L.va = async (i, ya) => { v.pause(); quiere = null; L.i = Math.max(L.r[0], Math.min(L.r[1], Math.round(i))); const q = L.i; await pon(medio(q), true); if (ya) { turno++; if (visto != null) L.i = L.cerca(visto - L.off); return; } if (L.vivo && L.i === q) await asegura(q); if (L.vivo) repinta(); };
    L.anda = async r => { if (L.i >= L.r[1] - 1) await L.va(L.r[0]); try { v.playbackRate = Math.min(16, Math.max(0.0625, r)); } catch (e) { v.playbackRate = 1; } await v.play(); al('anda'); };
    L.pausa = () => { if (v.paused) return; v.pause(); L.hasta = null; al('para'); L.ve(L.i); };
    L.corre = (i, r) => new Promise((s, n) => { L.hasta = i; L.alTope = s; if (L.i >= i) { L.hasta = null; L.alTope = null; return s(); } L.anda(r).catch(e => { L.hasta = null; L.alTope = null; n(e); }); });
    await L.va(0); return L;
  }

  // ---------- medir: los puntos van de 0 a 1 en cada eje; los ángulos se calculan en píxeles ----------
  const PRE = {   // [nombre, qué se toca]
    ang: [['Rodilla', 'cadera, rodilla y tobillo'], ['Cadera', 'hombro, cadera y rodilla'], ['Tobillo', 'rodilla, tobillo y punta del pie'], ['Entre muslos', 'una rodilla, la cadera y la otra rodilla'], ['Codo', 'hombro, codo y muñeca'], ['', 'tres puntos: el del medio es el vértice']],
    inc: [['Tronco', 'cadera y hombro'], ['Muslo', 'cadera y rodilla'], ['Tibia', 'tobillo y rodilla'], ['Pelvis', 'una cadera y la otra'], ['Hombros', 'un hombro y el otro'], ['', 'dos puntos']]
  };
  const HOR = new Set(['Pelvis', 'Hombros']);
  // el cuerpo entero (k 'cue'): P, los puntos en su orden; H, los huesos [a, b, lado]; A, los ángulos que salen [clave, nombre, tipo, puntos, lado, color]. Un punto [a, b] es el medio entre los dos
  const CU = {
    lat: { P: ['la cabeza', 'el hombro', 'la cadera', 'la rodilla izquierda', 'el tobillo izquierdo', 'la punta del pie izquierdo', 'la rodilla derecha', 'el tobillo derecho', 'la punta del pie derecho', 'el codo izquierdo', 'la muñeca izquierda', 'el codo derecho', 'la muñeca derecha'],
      H: [[0, 1, ''], [1, 9, 'I'], [9, 10, 'I'], [1, 11, 'D'], [11, 12, 'D'], [1, 2, ''], [2, 3, 'I'], [3, 4, 'I'], [4, 5, 'I'], [2, 6, 'D'], [6, 7, 'D'], [7, 8, 'D']], PAR: [[3, 6], [4, 7], [5, 8], [9, 11], [10, 12]],
      A: [['tro', 'Tronco', 'inc', [2, 1], ''], ['mus', 'Entre muslos', 'ang', [3, 2, 6], '', 4], ['rod', 'Rodilla', 'ang', [2, 3, 4], 'I'], ['rod', 'Rodilla', 'ang', [2, 6, 7], 'D'], ['cad', 'Cadera', 'ang', [1, 2, 3], 'I'], ['cad', 'Cadera', 'ang', [1, 2, 6], 'D'], ['msl', 'Muslo', 'inc', [2, 3], 'I'], ['msl', 'Muslo', 'inc', [2, 6], 'D'], ['tib', 'Tibia', 'inc', [4, 3], 'I'], ['tib', 'Tibia', 'inc', [7, 6], 'D'], ['tob', 'Tobillo', 'ang', [3, 4, 5], 'I'], ['tob', 'Tobillo', 'ang', [6, 7, 8], 'D'], ['cod', 'Codo', 'ang', [1, 9, 10], 'I'], ['cod', 'Codo', 'ang', [1, 11, 12], 'D']],
      V: ['tro', 'mus', 'rod'], T: [['tro', 'Tronco'], ['mus', 'Entre muslos'], ['rod', 'Rodillas'], ['cad', 'Caderas'], ['msl', 'Muslos'], ['tib', 'Tibias'], ['tob', 'Tobillos'], ['cod', 'Codos']] },
    fro: { P: ['la cabeza', 'su hombro izquierdo', 'su hombro derecho', 'su cadera izquierda', 'su cadera derecha', 'la rodilla izquierda', 'el tobillo izquierdo', 'la rodilla derecha', 'el tobillo derecho', 'el codo izquierdo', 'la muñeca izquierda', 'el codo derecho', 'la muñeca derecha'],
      H: [[0, [1, 2], ''], [1, 2, ''], [1, 9, 'I'], [9, 10, 'I'], [2, 11, 'D'], [11, 12, 'D'], [[1, 2], [3, 4], ''], [3, 4, ''], [3, 5, 'I'], [5, 6, 'I'], [4, 7, 'D'], [7, 8, 'D']], PAR: [[1, 2], [3, 4], [5, 7], [6, 8], [9, 11], [10, 12]],
      A: [['hom', 'Hombros', 'inc', [2, 1], ''], ['pel', 'Pelvis', 'inc', [4, 3], '', 4], ['tro', 'Tronco', 'inc', [[3, 4], [1, 2]], '', 2], ['rod', 'Rodilla', 'ang', [3, 5, 6], 'I'], ['rod', 'Rodilla', 'ang', [4, 7, 8], 'D'], ['cod', 'Codo', 'ang', [1, 9, 10], 'I'], ['cod', 'Codo', 'ang', [2, 11, 12], 'D']],
      V: ['hom', 'pel', 'tro', 'rod'], T: [['hom', 'Hombros'], ['pel', 'Pelvis'], ['tro', 'Tronco'], ['rod', 'Rodillas'], ['cod', 'Codos']] }
  }, viC = v => v === 'lat' ? 'lat' : 'fro', ptoC = (f, i) => Array.isArray(i) ? f.p[i[0]] && f.p[i[1]] ? [(f.p[i[0]][0] + f.p[i[1]][0]) / 2, (f.p[i[0]][1] + f.p[i[1]][1]) / 2] : null : f.p[i];
  const verC = (A, v) => A.cu && A.cu[v] || CU[v].V;   // qué ángulos se dibujan
  // los ángulos de un cuerpo, como si se hubieran marcado uno a uno. todo: también los que no se dibujan
  function abre(f, A, todo) {
    const S = verC(A, f.v); return CU[f.v].A.filter(a => (todo || S.includes(a[0])) && a[3].every(i => ptoC(f, i))).map(([k, n, t, q, l, co]) => ({ k: t, nom: n + (l === 'I' ? ' izq.' : l === 'D' ? ' der.' : ''), b: n, cu: k, c: l === 'I' ? 3 : l === 'D' ? 5 : co == null ? f.c : co, p: q.map(i => ptoC(f, i)), du: f.d && q.flat().some(i => f.d.includes(i)) ? 1 : 0 }));
  }
  const mide = (f, A) => { const r = mide0(f, A); if (f.du && r.v != null) r.tx = '≈' + r.tx; return r; };   // ≈: depende de un punto que la app no ve claro y nadie ha revisado
  function mide0(f, A) {   // {v, tx, un, lado}
    const p = f.p.map(q => [q[0] * A.v.w, q[1] * A.v.h]), gr = 180 / Math.PI;
    if (f.k === 'ang' && p.length === 3) { const a = Math.atan2(p[0][1] - p[1][1], p[0][0] - p[1][0]), b = Math.atan2(p[2][1] - p[1][1], p[2][0] - p[1][0]); let d = Math.abs(a - b) * gr; if (d > 180) d = 360 - d; return { v: d, tx: Math.round(d) + '°', lado: '' }; }
    if (f.k === 'inc' && p.length === 2) {
      const dx = p[1][0] - p[0][0], dy = p[1][1] - p[0][1]; if (!dx && !dy) return { v: 0, tx: '0°', lado: '' };
      if (HOR.has(f.b || f.nom)) { const g = Math.atan2(dy, Math.abs(dx) || 1e-9) * gr, d = Math.min(90, Math.abs(g)), der = dx >= 0 ? dy > 0 : dy < 0; return { v: d, tx: Math.round(d) + '°', lado: Math.round(d) ? 'cae a la ' + (der ? 'derecha' : 'izquierda') : 'nivelada', hor: 1 }; }
      const ab = (f.b || f.nom) === 'Muslo' || (!f.nom && dy > 0), d = Math.atan2(Math.abs(dx), ab ? dy : -dy) * gr, s = Math.sign(dx);
      return { v: d, tx: Math.round(d) + '°', ab, lado: Math.round(d) && s ? (A.vis === 'lat' && f.nom ? (s * (A.dir || 1) > 0 ? 'adelante' : 'atrás') : s > 0 ? 'a la derecha' : 'a la izquierda') : 'vertical' };
    }
    if (f.k === 'dis' && p.length === 2) { const l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]); if (f.m > 0) return { v: f.m, tx: nV(f.m, f.m < 10 && Math.abs(f.m * 1000 % 10) > .1 ? 3 : 2) + ' m', lado: 'referencia', l }; const e = f.esc; return e > 0 ? { v: l * e, tx: nV(l * e, 2) + ' m', lado: '', l } : { v: null, tx: '? m', lado: '', l }; }
    return { v: null, tx: f.tx || '', lado: '' };
  }
  const MIDE = new Set(['ang', 'inc', 'dis']), nomF = f => f.nom || { ang: 'Ángulo', inc: 'Inclinación', dis: 'Distancia', fle: 'Flecha', lap: 'Lápiz', lin: 'Línea', cir: 'Círculo', tex: 'Texto', cue: 'Cuerpo entero' }[f.k];

  // ---------- apoyos: contacto, vuelo y frecuencia, en tiempo real ----------
  function apoyos(A) {
    const k = A.v.k || 1, L = (A.ap || []).filter(x => x.b > x.a).sort((x, y) => x.a - y.a);
    return L.map((x, i) => { const y = L[i + 1], tv = y && y.a > x.b ? (y.a - x.b) * k : null, ok = tv != null && tv < 0.6; return { p: x.p, a: x.a, b: x.b, tc: (x.b - x.a) * k, tv: ok ? tv : null, fr: ok ? 1 / ((y.a - x.a) * k) : null }; });
  }
  function resumen(A) {
    const L = apoyos(A), de = p => L.filter(x => x.p === p).map(x => x.tc), V = L.map(x => x.tv).filter(x => x != null), F = L.map(x => x.fr).filter(x => x != null), m = q => q.length ? media(q) : null;
    return { n: L.length, L, tc: m(L.map(x => x.tc)), tv: m(V), fr: m(F), I: m(de('I')), D: m(de('D')), err: 1 / (A.v.fps || 30) };
  }
  // en un instante: qué fase es y cuánto lleva. Se queda lo último medido
  function fase(A, t) {
    const k = A.v.k || 1, L = apoyos(A); let r = null; for (let i = 0; i < L.length; i++) { const x = L[i], y = L[i + 1]; if (t < x.a - 1e-6) break;
      if (t < x.b - 1e-6) r = { act: 'c', p: x.p, c: (t - x.a) * k, v: i && L[i - 1].tv != null ? L[i - 1].tv : null }; else if (x.tv != null && t < y.a - 1e-6) r = { act: 'v', p: x.p, c: x.tc, v: (t - x.b) * k }; else r = { act: '', p: x.p, c: x.tc, v: x.tv }; } return r;
  }
  const crono = (A, t) => A.cero == null ? null : Math.max(0, (Math.min(t, A.fin != null && A.fin > A.cero ? A.fin : 1e9) - A.cero) * (A.v.k || 1));
  const decT = A => (A.v.fps || 30) >= 100 ? 3 : 2;
  const fC = (x, d) => { const m = Math.floor(x / 60); return m ? m + ':' + (x - m * 60 < 10 ? '0' : '') + nV(x - m * 60, d) : nV(x, d); };

  // ---------- dibujar ----------
  const COL = ['#ffd60a', '#ff5a4f', '#3ddc6b', '#4cc2ff', '#ffffff', '#ff9f3a'], COLN = ['Amarillo', 'Rojo', 'Verde', 'Azul', 'Blanco', 'Naranja'];
  function encaja(b, w, h, vw, llena) {
    const s = (llena ? Math.max : Math.min)(b.w / w, b.h / h) * vw.z, W = w * s, H = h * s, cl = (c, L, B) => L <= B + .5 ? .5 : Math.min(1 - B / L / 2, Math.max(B / L / 2, c)), cx = cl(vw.x, W, b.w), cy = cl(vw.y, H, b.h);
    return { s, W, H, x0: b.x + b.w / 2 - cx * W, y0: b.y + b.h / 2 - cy * H, cx, cy };
  }
  const caja = (x, X, Y, w, h, r, c) => { x.fillStyle = c; x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, h, r); else x.rect(X, Y, w, h); x.fill(); };
  const FN = '"Barlow",system-ui,sans-serif', FC = '"BarlowC","Barlow",system-ui,sans-serif';
  // una etiqueta que no pisa a las demás ni se sale: prueba varios sitios alrededor
  function etiqueta(x, L1, L2, px, py, ang, r, e, col, B, Q, K) {
    x.font = '700 ' + 19 * e + 'px ' + FC; const a1 = x.measureText(L2).width; x.font = '600 ' + 12.5 * e + 'px ' + FN; const a2 = L1 ? x.measureText(L1).width : 0, w = Math.max(a1, a2) + 14 * e, h = (L1 ? 38 : 27) * e; let m = null;
    const TR = []; for (const d of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, 3.14]) for (const g of K ? [1, 1.6, 2.3, 3.2, 4.3] : [1, 1.6, 2.3]) TR.push([d, g]);
    for (const [d, g] of TR) { const R = r * g, cx = px + Math.cos(ang + d) * (R + w / 2 * Math.abs(Math.cos(ang + d))), cy = py + Math.sin(ang + d) * (R + h / 2 * Math.abs(Math.sin(ang + d))), X = Math.max(B.x + 3 * e, Math.min(B.x + B.w - w - 3 * e, cx - w / 2)), Y = Math.max(B.y + 3 * e, Math.min(B.y + B.h - h - 3 * e, cy - h / 2)); let mal = Math.hypot(X + w / 2 - cx, Y + h / 2 - cy) * .6 + Math.abs(d) * 6 * e + (g - 1) * 9 * e; Q.forEach(q => { const ox = Math.min(X + w, q.x + q.w) - Math.max(X, q.x), oy = Math.min(Y + h, q.y + q.h) - Math.max(Y, q.y); if (ox > 0 && oy > 0) mal += (K ? 130 : 60) * e + ox * oy / (12 * e); }); if (K) for (const q of K) if (q[0] > X - 2 * e && q[0] < X + w + 2 * e && q[1] > Y - 2 * e && q[1] < Y + h + 2 * e) mal += 11 * e; if (px > X && px < X + w && py > Y && py < Y + h) mal += 200 * e; if (!m || mal < m.mal) m = { X, Y, mal }; }
    Q.push({ x: m.X, y: m.Y, w, h }); caja(x, m.X, m.Y, w, h, 6 * e, 'rgba(8,13,28,.82)'); x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    if (L1) { x.font = '600 ' + 12.5 * e + 'px ' + FN; x.fillStyle = '#dfe6f5'; x.fillText(L1, m.X + w / 2, m.Y + 14.5 * e); } x.font = '700 ' + 19 * e + 'px ' + FC; x.fillStyle = col; x.fillText(L2, m.X + w / 2, m.Y + h - 6.5 * e);
  }
  // o: {sel, pend (a medias), Q (sitios ocupados), op (0-1)}
  function forma(x, f, P, e, A, B, o) {
    const c = COL[f.c] || COL[0], p = f.p.map(q => P(q)), tr = (fn, g) => { x.lineCap = x.lineJoin = 'round'; x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = g + 2.4 * e; x.beginPath(); fn(); x.stroke(); x.strokeStyle = c; x.lineWidth = g; x.beginPath(); fn(); x.stroke(); };
    const lin = (a, b, g) => tr(() => { x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); }, g || 3 * e), pto = (a, r) => { x.fillStyle = 'rgba(0,0,0,.5)'; x.beginPath(); x.arc(a[0], a[1], r + 1.2 * e, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(a[0], a[1], r, 0, 7); x.fill(); }, Q = o.Q;
    if (!p.length) return;
    if (f.k === 'cue') {   // los huesos, los ángulos elegidos y, en el editor, los puntos por revisar
      const D = CU[f.v], C = l => l === 'I' ? 3 : l === 'D' ? 5 : f.c, sub = Object.assign({}, o, { sel: null }), d = f.d || [];
      D.H.forEach(([a, b, l]) => { const u = ptoC(f, a), v = ptoC(f, b); if (u && v) { forma(x, { k: 'lin', c: C(l), p: [u, v], g: o.fino ? 5 : 3 }, P, e, A, B, sub); if (o.K) for (let i = 1; i < 6; i++) { const g = P([u[0] + (v[0] - u[0]) * i / 6, u[1] + (v[1] - u[1]) * i / 6]); o.K.push(g); } } });
      if (!o.fino) { const G = abre(f, A), co = o.corto || G.length > 4 ? 1 : 0; G.forEach(g => { g.co = co; forma(x, g, P, e, A, B, sub); }); }   // con muchos, o en fotos pequeñas, solo el número: el color y el sitio dicen cuál es
      if (o.K) o.K.push(...p); const lado = i => { const h = D.H.find(q => q[2] && (q[0] === i && f.v !== 'lat' || q[1] === i)); return h ? h[2] : ''; };
      p.forEach((q, i) => { x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.arc(q[0], q[1], (i ? 4.4 : 6) * e, 0, 7); x.fill(); x.fillStyle = COL[C(lado(i))] || COL[0]; x.beginPath(); x.arc(q[0], q[1], (i ? 3.2 : 4.8) * e, 0, 7); x.fill();
        if (o.man || o.sel === f) { const du = d.includes(i); x.lineWidth = 2 * e; x.strokeStyle = du ? '#ff5a4f' : '#fff'; x.beginPath(); x.arc(q[0], q[1], (du ? 10 : 7.5) * e, 0, 7); x.stroke(); if (du) { x.font = '700 ' + 17 * e + 'px ' + FC; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineWidth = 3 * e; x.strokeStyle = 'rgba(0,0,0,.7)'; x.strokeText('?', q[0], q[1] - 13 * e); x.fillStyle = '#ff5a4f'; x.fillText('?', q[0], q[1] - 13 * e); } } });
      return;
    }
    if (f.k === 'lap') { if (p.length < 2) pto(p[0], 1.8 * e); else tr(() => { x.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length - 1; i++) x.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); x.lineTo(p[p.length - 1][0], p[p.length - 1][1]); }, 3.4 * e); }
    else if (f.k === 'tex') { x.font = '700 ' + 17 * e + 'px ' + FN; const T = String(f.tx || '').split('\n'), w = Math.max(...T.map(t => x.measureText(t).width)) + 16 * e, h = (T.length * 21 + 9) * e, X = Math.max(B.x + 3 * e, Math.min(B.x + B.w - w - 3 * e, p[0][0] - w / 2)), Y = Math.max(B.y + 3 * e, Math.min(B.y + B.h - h - 3 * e, p[0][1] - h / 2)); caja(x, X, Y, w, h, 7 * e, 'rgba(8,13,28,.8)'); x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; T.forEach((t, i) => x.fillText(t, X + w / 2, Y + (21 * i + 20) * e)); Q.push({ x: X, y: Y, w, h }); }
    else if (p.length < 2) pto(p[0], 4.5 * e);
    else if (f.k === 'lin') lin(p[0], p[1], (f.g || 3) * e);
    else if (f.k === 'fle') { const a = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), g = 15 * e, l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), q = [p[1][0] - Math.cos(a) * Math.min(l, g * .7), p[1][1] - Math.sin(a) * Math.min(l, g * .7)]; lin(p[0], q, 4 * e); tr(() => { x.moveTo(p[1][0], p[1][1]); x.lineTo(p[1][0] - Math.cos(a - .5) * g, p[1][1] - Math.sin(a - .5) * g); x.lineTo(p[1][0] - Math.cos(a + .5) * g, p[1][1] - Math.sin(a + .5) * g); x.closePath(); }, 2 * e); x.fillStyle = c; x.fill(); }
    else if (f.k === 'cir') { const r = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]); tr(() => x.arc(p[0][0], p[0][1], r, 0, 7), 3.2 * e); }
    else if (f.k === 'dis') { const a = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]) + Math.PI / 2, t = 7 * e, cr = q => [[q[0] - Math.cos(a) * t, q[1] - Math.sin(a) * t], [q[0] + Math.cos(a) * t, q[1] + Math.sin(a) * t]]; lin(p[0], p[1], 2.6 * e); [p[0], p[1]].forEach(q => { const [u, v] = cr(q); lin(u, v, 2.6 * e); }); const m = mide(f, A); o.et.push(() => etiqueta(x, f.nom || (f.m ? 'Referencia' : ''), m.tx, (p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, Math.abs(Math.sin(a)) > .5 ? Math.PI / 2 : 0, 12 * e, e, c, B, Q, o.K)); }
    else if (f.k === 'ang') {
      lin(p[0], p[1]); if (p.length === 3) {
        lin(p[1], p[2]); const a = Math.atan2(p[0][1] - p[1][1], p[0][0] - p[1][0]), b = Math.atan2(p[2][1] - p[1][1], p[2][0] - p[1][0]); let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const r = Math.max(14 * e, Math.min(26 * e, Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) * .45, Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) * .45));
        x.fillStyle = c; x.globalAlpha *= .32; x.beginPath(); x.moveTo(p[1][0], p[1][1]); x.arc(p[1][0], p[1][1], r, a, a + d, d < 0); x.closePath(); x.fill(); x.globalAlpha /= .32; tr(() => x.arc(p[1][0], p[1][1], r, a, a + d, d < 0), 2 * e); const m = mide(f, A); o.et.push(() => etiqueta(x, f.co ? '' : f.nom || '', m.tx, p[1][0], p[1][1], a + d / 2 + Math.PI, 13 * e, e, c, B, Q, o.K));
      } p.forEach(q => pto(q, 4 * e));
    } else if (f.k === 'inc') {
      const m = mide(f, A), l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), a = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), ref = m.hor ? (Math.abs(a) > Math.PI / 2 ? Math.PI : 0) : m.ab ? Math.PI / 2 : -Math.PI / 2; let d = a - ref; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      x.setLineDash([7 * e, 7 * e]); lin(p[0], [p[0][0] + Math.cos(ref) * l, p[0][1] + Math.sin(ref) * l], 1.8 * e); x.setLineDash([]); const r = Math.max(16 * e, Math.min(l * .55, 44 * e));
      x.fillStyle = c; x.globalAlpha *= .3; x.beginPath(); x.moveTo(p[0][0], p[0][1]); x.arc(p[0][0], p[0][1], r, ref, ref + d, d < 0); x.closePath(); x.fill(); x.globalAlpha /= .3; lin(p[0], p[1]); p.forEach(q => pto(q, 4 * e)); o.et.push(() => etiqueta(x, f.co ? '' : f.nom || '', m.tx, p[1][0], p[1][1], ref + d / 2 + (d >= 0 ? .9 : -.9), 16 * e, e, c, B, Q, o.K));
    }
    if (o.sel === f) p.forEach((q, i) => { if (f.k === 'lap' && i && i < p.length - 1) return; x.lineWidth = 2 * e; x.strokeStyle = '#fff'; x.beginPath(); x.arc(q[0], q[1], 11 * e, 0, 7); x.stroke(); x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 1 * e; x.beginPath(); x.arc(q[0], q[1], 12.6 * e, 0, 7); x.stroke(); });
  }
  function formas(x, F, P, e, A, B, o) { o = Object.assign({ Q: [] }, o); if (F.some(f => f.k === 'cue')) o.K = []; o.et = []; F.forEach(f => forma(x, f, P, e, A, B, o)); o.et.forEach(g => g()); }

  // ---------- la lámina ----------
  const parte = (x, s, w, max) => { const L = []; String(s).split('\n').forEach(q => { let l = ''; q.split(/\s+/).filter(Boolean).forEach(p => { const n = l ? l + ' ' + p : p; if (l && x.measureText(n).width > w) { L.push(l); l = p; } else l = n; }); if (l) L.push(l); }); if (L.length > max) { L.length = max; L[max - 1] = L[max - 1].replace(/.{0,2}$/, '…'); } return L; };
  const cabeT = (x, s, w, z, pes, fam, min) => { let q = z; for (;;) { x.font = pes + ' ' + q + 'px ' + fam; if (x.measureText(s).width <= w || q <= (min || z * .55)) break; q -= z * .04; } while (s.length > 3 && x.measureText(s).width > w) s = s.slice(0, -2).replace(/…$/, '') + '…'; return s; };
  const MED = { v: [1080, 1920], c: [1080, 1080] };
  function tamano(fmt, w, h, lig) { let t = MED[fmt] || (w >= h ? [1920, Math.round(1920 * h / w)] : [Math.round(1920 * w / h), 1920]); if (!MED[fmt]) { const g = Math.min(1, Math.max(w, h) / 1920 < .66 ? .667 : 1); t = [t[0] * g, t[1] * g]; } if (lig) t = [t[0] * 2 / 3, t[1] * 2 / 3]; return t.map(q => Math.round(q / 2) * 2); }
  // dónde va el vídeo. banda: hay sitio libre arriba y abajo; si no, los textos van encima del vídeo
  function sitio(W, H, fmt, w, h, llena) {
    const u = Math.min(W, H) / 1080, al = fmt === 'v' ? 250 * u : 44 * u, ba = fmt === 'v' ? 380 * u : 44 * u; if (fmt === 'ed') return { b: { x: 0, y: 0, w: W, h: H }, u, al: 0, ba: 0, llena: false, banda: false };
    if (llena || h / w >= H / W * .9) return { b: { x: 0, y: 0, w: W, h: H }, u, al, ba, llena: true, banda: false };
    const vh = Math.min(W * h / w, H); if (fmt === 'v') { const lib = H - al - ba - 175 * u - 190 * u, bh = Math.min(vh, lib); return { b: { x: 0, y: al + 175 * u + (lib - bh) * .12, w: W, h: bh }, u, al, ba, llena: false, banda: true }; }
    if (vh < H * .73) return { b: { x: 0, y: 148 * u, w: W, h: vh }, u, al: 26 * u, ba: 12 * u, llena: false, banda: true }; return { b: { x: 0, y: 0, w: W, h: H }, u, al, ba, llena: false, banda: false };
  }
  // q: {fmt, llena, src, A, t, vw, F, sel, pend, op, ver:{cro,con,txt,tit,mar}, tit, sub, cap:{n,tx}, firma, logo, vel, dedo}
  function lamina(x, W, H, q) {
    const A = q.A, S = sitio(W, H, q.fmt, A.v.w, A.v.h, q.llena), b = S.b, u = S.u, E = encaja(b, A.v.w, A.v.h, q.vw, S.llena), ed = q.fmt === 'ed', e = ed ? q.e : 2.75 * u, P = p => [E.x0 + p[0] * E.W, E.y0 + p[1] * E.H], Q = [], V = q.ver || {};
    x.globalAlpha = 1; x.fillStyle = ed ? '#05070d' : '#0c1630'; x.fillRect(0, 0, W, H); x.save(); x.beginPath(); x.rect(b.x, b.y, b.w, b.h); x.clip(); if (q.src) try { x.drawImage(q.src, E.x0, E.y0, E.W, E.H); } catch (_) { /* aún sin imagen */ }
    if (!ed && !S.banda) { const g = (y0, y1, a) => { const d = x.createLinearGradient(0, y0, 0, y1); d.addColorStop(0, 'rgba(6,11,26,' + a + ')'); d.addColorStop(1, 'rgba(6,11,26,0)'); x.fillStyle = d; x.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }; if ((V.tit && q.tit) || V.cro || V.con) g(0, S.al + 330 * u, .8); }
    const BF = ed ? b : { x: Math.max(b.x, E.x0), y: S.banda ? b.y : S.al + 230 * u, w: Math.min(b.w, E.W), h: S.banda ? b.h : H - S.al - S.ba - 230 * u };
    if (q.F && q.F.length) { x.globalAlpha = q.op == null ? 1 : q.op; formas(x, q.F, P, e, A, BF, { sel: q.sel, Q, man: q.man }); x.globalAlpha = 1; } if (q.F2 && q.F2.length) formas(x, q.F2, P, e, A, BF, { sel: q.sel, Q, man: q.man });
    if (q.dedo) { x.strokeStyle = '#fff'; x.lineWidth = 3 * e; x.fillStyle = 'rgba(226,113,29,.4)'; const d = P(q.dedo); x.beginPath(); x.arc(d[0], d[1], 13 * e, 0, 7); x.fill(); x.stroke(); }
    x.restore(); x.textBaseline = 'alphabetic';
    const fa0 = V.con ? fase(A, q.t) : null, fa = fa0 && (fa0.act || ed || !A.ap.length || q.t <= Math.max(...A.ap.map(z => z.b)) + .5 / (A.v.k || 1)) ? fa0 : null, cr = V.cro ? crono(A, q.t) : null, d = decT(A);
    if (ed) {   // en el editor, un cartel pequeño arriba
      let X = 10 * e; const cel = (t, v, c) => { x.font = '600 ' + 12 * e + 'px ' + FN; const w1 = x.measureText(t).width; x.font = '700 ' + 20 * e + 'px ' + FC; const w = Math.max(w1, x.measureText(v.replace(/\d/g, '8')).width) + 16 * e; caja(x, X, 10 * e, w, 42 * e, 7 * e, 'rgba(8,13,28,.78)'); x.textAlign = 'left'; x.fillStyle = '#dfe6f5'; x.font = '600 ' + 12 * e + 'px ' + FN; x.fillText(t, X + 8 * e, 25 * e); x.fillStyle = c; x.font = '700 ' + 20 * e + 'px ' + FC; x.fillText(v, X + 8 * e, 45 * e); X += w + 6 * e; };
      if (cr != null) cel('Crono', fC(cr, d), '#fff'); if (fa) { cel('Contacto' + (fa.p ? ' ' + fa.p : ''), nV(fa.c, 3), fa.act === 'c' ? '#ffb27a' : '#fff'); if (fa.v != null) cel('Vuelo', nV(fa.v, 3), fa.act === 'v' ? '#9fd4ff' : '#fff'); } return { S, E, e };
    }
    const mx = 54 * u, an = W - 2 * mx;
    if (V.tit && q.tit) { const ty = S.banda && q.fmt !== 'v' ? S.al : S.al + 8 * u, zt = q.fmt === 'v' ? 76 : 54; x.fillStyle = '#e2711d'; x.fillRect(mx, ty, 10 * u, (q.sub ? zt + 46 : zt) * u); x.textAlign = 'left'; x.fillStyle = '#fff'; const at = an - 34 * u - (V.mar && q.fmt === 'c' && S.banda ? 330 * u : V.mar && q.logo && q.fmt !== 'v' ? 210 * u : 0), s = cabeT(x, q.tit, at, zt * u, 700, FC); x.fillText(s, mx + 32 * u, ty + zt * .8 * u); if (q.sub) { x.fillStyle = '#c9d6f0'; const s2 = cabeT(x, q.sub, at, 36 * u, 600, FN); x.fillText(s2, mx + 32 * u, ty + (zt + 38) * u); } }
    // abajo: el crono grande y, al lado, contacto y vuelo
    const ct = S.banda ? 1 : .74, uc = u * ct, y1 = S.banda ? b.y + b.h + (q.fmt === 'v' ? 34 : 14) * u : S.al + (V.tit && q.tit ? (q.fmt === 'v' ? 84 : 62) + (q.sub ? 54 : 8) : 0) * u; let hayD = false;
    { let X = mx; if (cr != null) { hayD = true; x.textAlign = 'left'; const z = 150 * uc; x.font = '700 ' + z + 'px ' + FC; const s = fC(cr, d), an8 = [...s].reduce((a, c) => a + x.measureText(/\d/.test(c) ? '8' : c).width, 0); x.fillStyle = '#fff'; let q1 = X; [...s].forEach(c => { const w = x.measureText(/\d/.test(c) ? '8' : c).width; x.fillText(c, q1 + (w - x.measureText(c).width) / 2, y1 + z * .8); q1 += w; }); x.font = '600 ' + 46 * uc + 'px ' + FN; x.fillStyle = '#c9d6f0'; x.fillText('s', X + an8 + 10 * uc, y1 + z * .8); X += an8 + 74 * uc; }
      if (fa) { hayD = true; const L = [['Contacto' + (fa.p ? (fa.p === 'I' ? ' izq.' : ' der.') : ''), fa.c, fa.act === 'c', '#ffa15c']].concat(fa.v != null || cr == null ? [['Vuelo', fa.v, fa.act === 'v', '#8cc9ff']] : []), dw = Math.min(250 * uc, (W - mx - X - 16 * uc * (L.length - 1)) / L.length); L.forEach(([t, v, ac, c], i) => { const X1 = X + i * (dw + 16 * uc); caja(x, X1, y1 + 4 * uc, dw, 116 * uc, 12 * uc, ac ? 'rgba(255,255,255,.17)' : 'rgba(255,255,255,.07)'); x.fillStyle = c; x.fillRect(X1, y1 + 4 * uc, 7 * uc, 116 * uc); x.textAlign = 'left'; x.fillStyle = '#dfe6f5'; const s = cabeT(x, t, dw - 30 * uc, 30 * uc, 600, FN); x.fillText(s, X1 + 20 * uc, y1 + 40 * uc); x.fillStyle = ac ? c : '#fff'; const s2 = cabeT(x, v == null ? '—' : nV(v, 3) + ' s', dw - 30 * uc, 62 * uc, 700, FC); x.fillText(s2, X1 + 20 * uc, y1 + 101 * uc); }); } }
    // la explicación: debajo del crono si cabe; si no, encima del vídeo, en el hueco donde menos tape
    if (V.txt && q.cap && (q.cap.n || q.cap.tx)) {
      let c = q.cap.en; const suelo = H - S.ba - (V.mar && !S.banda ? (q.fmt === 'v' ? 40 : 12) * u : S.banda && q.fmt === 'v' ? 40 * u : 0), y0 = S.banda ? b.y + b.h + (hayD ? (q.fmt === 'v' ? 178 : 140) : 24) * u : y1 + (hayD ? 112 : 8) * u;
      const haz = (an, z, max) => { x.font = '700 ' + 1.1 * z + 'px ' + FC; const N = q.cap.n ? parte(x, q.cap.n, an - 40 * u, 2) : [], wn = Math.max(0, ...N.map(s => x.measureText(s).width)); x.font = '600 ' + z + 'px ' + FN; const L = q.cap.tx ? parte(x, q.cap.tx, an - 40 * u, max) : [], w = Math.min(an, Math.max(wn, ...L.map(s => x.measureText(s).width)) + 52 * u); return { N, L, z, w, h: (.4 + N.length * 1.15 + L.length * 1.25 + .4) * z, X: mx, Y: 0 }; };
      if (!c && S.banda) for (const z of [40, 36, 32]) { const k = haz(an, z * u, 4); if (y0 + k.h <= suelo) { c = k; k.Y = y0; k.fuera = 1; break; } }
      if (!c) {
        const G = []; let lo = null; (q.F || []).forEach(f => { const M = f.p.map(P); if (f.k === 'tex') return; M.forEach((r, i) => { if (!lo || r[1] > lo[1]) lo = r; const t = M[i + 1]; for (let g = 0; g < (t && f.k !== 'lap' ? 8 : 1); g++) G.push(t ? [r[0] + (t[0] - r[0]) * g / 8, r[1] + (t[1] - r[1]) * g / 8] : r); }); }); if (lo) G.push([lo[0] - 50 * u, lo[1] + 40 * u], [lo[0], lo[1] + 55 * u], [lo[0] + 90 * u, lo[1] + 40 * u]);
        const xs = G.map(r => r[0]), K = [haz(an, 40 * u, 4)], ii = Math.min(...xs) - 46 * u - mx, dd = W - mx - Math.max(...xs) - 46 * u; if (G.length) { if (dd > 290 * u && dd < an * .85) { const k = haz(dd, 36 * u, 7); k.X = W - mx - k.w; K.push(k); } if (ii > 290 * u && ii < an * .85) K.push(haz(ii, 36 * u, 7)); }
        const a0 = S.banda ? b.y + 14 * u : y0, a1 = S.banda ? b.y + b.h - 14 * u : suelo; let mej = 1e9; K.forEach((k, n) => { for (let y = a1 - k.h, v = 0; y >= a0; y -= 40 * u, v += .12) { const m = 18 * u, mal = v + (n ? 1.5 : 0) + G.filter(r => r[0] > k.X - m && r[0] < k.X + k.w + m && r[1] > y - m && r[1] < y + k.h + m).length * 2 + Q.filter(e => e.x < k.X + k.w && e.x + e.w > k.X && e.y < y + k.h && e.y + e.h > y).length * 5; if (mal < mej) { mej = mal; c = Object.assign({}, k, { Y: y }); } } }); if (!c) c = Object.assign(K[0], { Y: a1 - K[0].h });
      }
      const z = c.z; let yy = c.Y + .25 * z; x.globalAlpha = q.op == null ? 1 : q.op; caja(x, c.X, c.Y, c.w, c.h, 14 * u, c.fuera ? 'rgba(255,255,255,.08)' : 'rgba(8,13,28,.84)'); x.textAlign = 'left'; x.font = '700 ' + 1.1 * z + 'px ' + FC; x.fillStyle = '#ffa15c'; c.N.forEach(s => { x.fillText(s, c.X + 26 * u, yy + .98 * z); yy += 1.15 * z; }); x.font = '600 ' + z + 'px ' + FN; x.fillStyle = '#fff'; c.L.forEach(s => { x.fillText(s, c.X + 26 * u, yy + z); yy += 1.25 * z; }); x.globalAlpha = 1; q.cap.en = c;
    }
    if (q.vel) { x.font = '700 ' + 34 * u + 'px ' + FC; const w = x.measureText(q.vel).width + 28 * u, yv = S.banda ? b.y + 14 * u : y1 + 22 * u + (y1 < S.al + 60 * u && q.logo && q.fmt !== 'v' ? 60 * u : 0); caja(x, W - mx - w, yv, w, 50 * u, 10 * u, 'rgba(8,13,28,.72)'); x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText(q.vel, W - mx - w + 14 * u, yv + 37 * u); }
    if (V.mar) { const tx = [q.firma, 'Análisis de Carreras y Técnica'].filter(Boolean).join('  ·  '), yb = q.fmt === 'v' ? (S.banda ? H - S.ba + 4 * u : H - S.ba + 26 * u) : H - 16 * u, lh = 56 * u; let X = W - mx; x.textAlign = 'right'; x.fillStyle = '#c9d6f0'; const s = cabeT(x, tx, an * (q.fmt === 'v' ? .8 : hayD ? .4 : .7), 28 * u, 600, FN); if (q.fmt !== 'v' && S.banda) { const ap = 'Análisis de Carreras y Técnica'; if (q.logo || !q.firma) x.fillText(cabeT(x, ap, 340 * u, 28 * u, 600, FN), X, S.al + 36 * u); else { x.fillText(cabeT(x, q.firma, 340 * u, 30 * u, 700, FN), X, S.al + 36 * u); x.fillText(cabeT(x, ap, 340 * u, 28 * u, 600, FN), X, S.al + 72 * u); } } else { if (!S.banda) { x.shadowColor = 'rgba(0,0,0,.75)'; x.shadowBlur = 8 * u; } x.fillText(s, X, yb); x.shadowBlur = 0; x.shadowColor = 'transparent'; } if (q.logo) { const r = Math.min(190 * u / q.logo.width, lh / q.logo.height), lw = q.logo.width * r, lj = q.logo.height * r, ly = q.fmt === 'v' ? yb - lj + 10 * u : S.al + (S.banda ? 52 * u : 0); const wt = x.measureText(s).width; x.drawImage(q.logo, q.fmt === 'v' ? W - mx - wt - lw - 20 * u : W - mx - lw, q.fmt === 'v' ? ly : ly, lw, lj); } }
    return { S, E, e };
  }
  return { lector, mide, MIDE, nomF, PRE, HOR, CU, viC, verC, abre, ptoC, apoyos, resumen, fase, crono, decT, fC, COL, COLN, encaja, formas, sitio, lamina, tamano, conRV, espera, media, caja, cabeT, FC, FN };
})();
