// Altura de salto · leer un vídeo: los vuelos, el fotograma exacto, las fotos y los puntos de la pierna. Todo en el aparato.
const MIRA = (() => {
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, rx = c => c.getContext('2d', { willReadFrequently: true });
  const gris = (x, w, h) => { const d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h); for (let i = 0, p = 0; i < g.length; i++, p += 4) g[i] = (d[p] * 77 + d[p + 1] * 150 + d[p + 2] * 29) >> 8; return g; };
  const pausa = () => new Promise(s => setTimeout(s, 0));
  // la velocidad de verdad: a cuántas imágenes por segundo se grabó y cuánto se ha estirado el archivo
  function escala(v) { const R = v.V.R, e = v.fpsE ? { k: Math.min(1, R.fps / v.fpsE), fps: v.fpsE } : CM._.escalaDe(R, 240); v.k = e.k; v.fps = e.fps; v.fArch = R.fps; v.lento = e.fps < 100; }
  async function abre(v) { if (!v.V) { if (!v.Vp) v.Vp = PV.abre(v.file, t => { (v.tr = v.tr || []).push(t); if (v.alDia) v.alDia(); }).finally(() => { v.Vp = null; }); const V = await v.Vp; if (!v.V) { v.V = V; escala(v); } } return v.V; }
  const hora = v => n => v.V.pts[Math.max(0, Math.min(v.V.N - 1, n))] * v.k, dura = v => v.V.R.dt * v.k;

  async function busca(v, dice) {
    const V = await abre(v), e = 288 / Math.max(V.W, V.H), w = Math.round(V.W * e), h = Math.round(V.H * e), paso = Math.max(1, Math.round(v.fps / 120), Math.ceil(V.N / 3000)), I = [], F = [], T = [], c = lienzo(w, h), x = rx(c), t = hora(v); x.imageSmoothingQuality = 'high';
    for (let i = 0; i < V.N; i += paso) I.push(i);
    await V.recorre(I, (n, o) => { if (!o.x) x.drawImage(o.im, 0, 0, V.W * o.q, V.H * o.q, 0, 0, w, h); F.push(gris(o.x || x, w, h)); T.push(t(n)); if (F.length % 24 === 0) { dice('Buscando los saltos', F.length / I.length * .6); return pausa(); } }, { w, h });
    if (F.length < 12) throw new Error('corto'); const ru = SAL.ruido(F), S = V.H / h; let J = SAL.vuelos(F, w, h, T); v.sup = 0;
    // el archivo va a 30 o a 60 y no dice a cuánto se grabó: ¿a qué velocidad la caída es la de la gravedad y el vuelo dura lo de un salto?
    if (!v.fpsE && v.k === 1 && v.lento) { const nota = Q => Math.max(0, ...Q.map(j => { const d = (j.T || T)[j.cae] - (j.T || T)[j.des]; return j.q - (d < .3 ? (.3 - d) * 2.5 : d > .75 ? (d - .75) * 2.5 : 0); })); let me = { n: nota(J) - .02, J, fps: 0 }; for (const fp of [240, 120]) { if (fp < v.fArch * 1.8) continue; const kk = v.fArch / fp, T2 = T.map(t => t * kk), Q = SAL.vuelos(F, w, h, T2); Q.forEach(j => { j.T = T2; }); const n = nota(Q); if (n > me.n + .03) me = { n, J: Q, fps: fp }; } if (me.fps) { J = me.J; v.fpsE = v.sup = me.fps; escala(v); const kk = v.k; for (let i = 0; i < T.length; i++) T[i] *= kk; J.forEach(j => { delete j.T; }); } } const ma = Math.max(0, ...J.map(j => T[j.cae] - T[j.des])); if (!['DJ', 'DJR', 'RB'].includes(v.ex)) J = J.filter(j => T[j.cae] - T[j.des] > ma * .6);   // el rebotito de después de caer no es un intento
    v.quieta = movida(F, w, h, Math.min(ru, 5)) < .88; const L = []; for (let i = 0; i < J.length; i++) { dice('Afinando el salto ' + (i + 1) + ' de ' + J.length, .6 + i / J.length * .15); L.push(await afina(v, J[i], I, T, S, ru)); }
    // en los seguidos, la caída de uno es el toque del siguiente
    L.forEach((j, i) => { if (J[i].un && i) j.toca = L[i - 1].cae; }); return L;
  }
  // ¿se ha movido la cámara? De los cuadros del fondo que tienen dibujo (cantos), cuántos cambian: quien salta tapa unos pocos; si se mueve la cámara, cambian casi todos
  function movida(F, w, h, ru) { const D = [], a = F[0], B = 12; for (const i of [F.length >> 2, F.length >> 1, (F.length * 3) >> 2, F.length - 1]) { let t = 0, c = 0; const b = F[i]; for (let y = 0; y + B < h; y += B) for (let x = 0; x + B < w; x += B) { let g = 0, d = 0; for (let k = 0; k < B; k++) for (let l = 0; l < B; l++) { const p = (y + k) * w + x + l; g += Math.abs(a[p] - a[p + 1]) + Math.abs(a[p] - a[p + w]); d += Math.abs(a[p] - b[p]); } g /= B * B; d /= B * B; if (g < 4 + ru * 3) continue; t++; if (d > 2 + ru * 1.5 + g * .2) c++; } D.push(t > 5 ? c / t : 0); } return SAL.mitad(D); }

  async function afina(v, j, I, T, S, ru) {
    const V = v.V, dt = dura(v), pm = j.pm * S, tv = T[j.cae] - T[j.des], pv = pm * SAL.G * tv / 2 * dt, y0 = Math.max(0, Math.round(j.g * S - Math.max(V.H * .12, pm * .13))), h = Math.min(V.H, Math.round(j.g * S + V.H * .035)) - y0, xa = Math.max(0, Math.round(j.x * S - Math.max(pm * .6, V.W * .2))), w = Math.min(V.W, Math.round(j.x * S + Math.max(pm * .6, V.W * .2))) - xa, sue = Math.max(5, Math.min(30, Math.round(.066 / dt))), aire = Math.max(6, Math.min(20, Math.round(.05 / dt)));
    const d = I[j.des], c = I[j.cae], z = j.toca != null && !j.un ? I[j.toca] : null, m = I[j.c], K = new Map(), cv = lienzo(w, h), x = rx(cv), N = new Set([m]), va = (a, b) => { for (let i = Math.max(0, a); i <= Math.min(V.N - 1, b); i++) N.add(i); }; va(d - sue, d + aire); va(c - aire, c + sue); if (z != null) va(z - aire, z + sue);
    await V.recorre([...N].sort((a, b) => a - b), (n, o) => { x.drawImage(o.im, xa * o.q, y0 * o.q, w * o.q, h * o.q, 0, 0, w, h); K.set(n, gris(x, w, h)); });
    const q = (a, b) => { const L = []; for (let i = Math.max(0, a); i <= Math.min(V.N - 1, b); i++) if (K.has(i)) L.push({ n: i, px: K.get(i) }); return L; }, va0 = K.get(m), ve = (a, b, l) => { try { return SAL.afina(q(a, b), va0, w, h, l, pm, ru, pv); } catch (e) { return null; } }, A = ve(d - sue, d + aire, 'des'), B = ve(c - aire, c + sue, 'cae'), Z = z != null ? ve(z - aire, z + sue, 'cae') : null, r = { des: A ? A.n : d, cae: B ? B.n : c, toca: z == null ? null : Z ? Z.n : z, du: {}, x: j.x * S, g: j.g * S, pmG: pm };
    if (!A || A.duda) r.du.des = 1; if (!B || B.duda) r.du.cae = 1; if (z != null && (!Z || Z.duda)) r.du.toca = 1; return r;
  }

  // ---------- las fotos y los puntos ----------
  const foto = async (v, n) => { const V = v.V, c = lienzo(V.W, V.H), x = rx(c); await V.recorre([n], (_, o) => { x.drawImage(o.im, 0, 0, V.W * o.q, V.H * o.q, 0, 0, V.W, V.H); }); return c; };
  const MED = [123.675, 116.28, 103.53], DES = [58.395, 57.12, 57.375]; let lm = null;
  function entrada(im, q, B) {   // el recorte B {x, y, w, h} como lo quiere el detector
    if (!lm) lm = lienzo(192, 256); let { x, y, w, h } = B; const cx = x + w / 2, cy = y + h / 2; if (w / h > .75) h = w / .75; else w = h * .75; w *= 1.25; h *= 1.25; const c = rx(lm); c.fillStyle = '#7a7466'; c.fillRect(0, 0, 192, 256); c.imageSmoothingQuality = 'high';
    const X = cx - w / 2, Y = cy - h / 2, e = 192 / w; c.save(); c.setTransform(e, 0, 0, e, -X * e, -Y * e); const W = (im.displayWidth || im.width) / q, H = (im.displayHeight || im.height) / q; c.drawImage(im, 0, 0, W, H); c.restore();
    const d = c.getImageData(0, 0, 192, 256).data, n = 192 * 256, T = new Float32Array(3 * n); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) T[k * n + i] = (d[i * 4 + k] - MED[k]) / DES[k]; return { T, X, Y, w, h };
  }
  async function pose(P, im, q, B) { const e = entrada(im, q, B), [a, b] = await P.mira(e.T, [1, 3, 256, 192]), O = []; for (let k = 0; k < 26; k++) { let i = 0, j = 0; for (let z = 1; z < 384; z++) if (a[k * 384 + z] > a[k * 384 + i]) i = z; for (let z = 1; z < 512; z++) if (b[k * 512 + z] > b[k * 512 + j]) j = z; O.push([e.X + i / 384 * e.w, e.Y + j / 512 * e.h, Math.min(a[k * 384 + i], b[k * 512 + j])]); } return O; }
  const PIE = { I: { mus: 11, rod: 13, tob: 15, pun: 20, tal: 24 }, D: { mus: 12, rod: 14, tob: 16, pun: 21, tal: 25 } }, NOM = ['pun', 'tal', 'tob', 'rod', 'mus'], coge = (O, l) => { const p = {}; NOM.forEach(k => { const q = O[PIE[l][k]]; p[k] = [q[0], q[1]]; }); return p; }, fe = (O, l) => Math.min(...['rod', 'tob', 'tal', 'pun'].map(k => O[PIE[l][k]][2]));
  const caja = (v, j) => { const pm = j.pmG, y = Math.max(0, j.g - pm * .95), w = pm * .7; return { x: j.x - w / 2, y, w, h: Math.min(v.V.H, j.g + pm * .04) - y }; };
  async function dos(P, c, B) {   // dos miradas: la segunda, ajustada a lo que vio la primera
    let O = await pose(P, c, 1, B); const K = [11, 12, 13, 14, 15, 16, 20, 21, 24, 25].map(k => O[k]).filter(q => q[2] > .25); if (K.length < 5) return O; const X = K.map(q => q[0]), Y = K.map(q => q[1]), m = c.height * .05, x = Math.min(...X) - m, y = Math.min(...Y) - m; return pose(P, c, 1, { x, y, w: Math.max(...X) + m - x, h: Math.max(...Y) + m - y });
  }
  // puntos de salida cuando no se ven solos: una pierna de pie sobre el suelo, para arrastrarlos
  const molde = (v, j) => { const m = j.pmG, X = x => Math.max(0, Math.min(v.V.W, j.x + x * m)), Y = y => Math.max(0, j.g - y * m); return { pun: [X(.08), Y(0)], tal: [X(-.12), Y(.12)], tob: [X(-.07), Y(.16)], rod: [X(-.02), Y(.55)], mus: [X(-.05), Y(.85)] }; };
  const mini = (c, l) => { const e = l / Math.max(c.width, c.height), m = lienzo(Math.round(c.width * e), Math.round(c.height * e)), x = m.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, m.width, m.height); return m.toDataURL('image/jpeg', .74); };
  async function fotos(v, j, P, cual) {
    for (const [e, n, p, f] of [['des', j.des - 1, 'pd', 'fd'], ['cae', j.cae, 'pc', 'fc']]) { if (cual && cual !== e) continue; const c = await foto(v, Math.max(0, n)); j[f] = mini(c, 640); j['_' + p] = null; if (P) try { j['_' + p] = await dos(P, c, caja(v, j)); } catch (x) { /* sin puntos */ } }
    const a = j._pd, b = j._pc, l = v.lado || (a && b ? fe(a, 'I') + fe(b, 'I') >= fe(a, 'D') + fe(b, 'D') ? 'I' : 'D' : a || b ? fe(a || b, 'I') >= fe(a || b, 'D') ? 'I' : 'D' : 'I'); j.lado = l;
    for (const [p, O] of [['pd', a], ['pc', b]]) { if (cual && (cual === 'des') !== (p === 'pd')) continue; const ok = O && fe(O, l) >= .28; j[p] = O && fe(O, l) > .15 ? coge(O, l) : molde(v, j); j.pOk = j.pOk || {}; j.pOk[p] = ok ? 1 : 0; } delete j._pd; delete j._pc;
  }
  // la rodilla en el tiempo: antes de despegar (CMJ, SJ) o durante el apoyo (drop jump) → { t: [s hasta el despegue], a: [grados] }
  async function rodilla(v, j, P) {
    if (!P || v.vis !== 'lat' || !j.pOk || !j.pOk.pd) return; const dt = dura(v), re = j.toca != null, ini = re ? j.toca : j.des - Math.round(1.15 / dt), pa = Math.max(1, Math.round((re ? .022 : .045) / dt)), I = []; for (let n = j.des - 1; n >= Math.max(0, ini); n -= pa) I.unshift(n); if (I.length < 5) return;
    const B = caja(v, j); B.x -= B.w * .1; B.w *= 1.2; const Q = [], t = hora(v); await v.V.recorre(I, async (n, o) => { Q.push(pose(P, o.im, o.q, B).then(O => [t(n) - t(j.des), fe(O, j.lado) > .2 ? SAL.rodilla(coge(O, j.lado)) : null])); if (Q.length % 6 === 0) await Q[Q.length - 6]; }); const L = (await Promise.all(Q)).filter(q => q[1] != null); if (L.length < Math.max(5, I.length * .6)) return;
    const a = L.map((q, i) => SAL.mitad(L.slice(Math.max(0, i - 1), i + 2).map(z => z[1]))); j.ser = { t: L.map(q => +q[0].toFixed(3)), a: a.map(x => Math.round(x)) }; const mn = Math.min(...a); j.min = mn; if (!re && L.length > 8) j.contra = SAL.mitad(a.slice(0, Math.floor(a.length / 3))) - mn;
  }
  // el detector se carga una vez: si ya se estaba bajando por detrás, el último que lo pide ve por dónde va
  let oye = () => {}; const detector = f => { if (f) oye = f; return PMO.carga((k, x) => oye(k, x), 'contar'); };
  // buscar los saltos por detrás, mientras se ponen los atletas. Se hace sobre una copia: si luego cambia algo que afecte (el ejercicio o la velocidad), se busca de nuevo.
  // sigue(a) dice si todavía hace falta. Si el descodificador se atasca, se corta y se cierra el vídeo: al analizar se abre otra vez y se lee deprisa
  const llaveA = v => (['DJ', 'DJR', 'RB'].includes(v.ex) ? 1 : 0) + ' ' + (v.fpsE || 0), DA = ['fpsE', 'sup', 'k', 'fps', 'fArch', 'lento', 'quieta'];
  function adelanta(v, sigue) {
    const q = { ...v }, a = v.ade = { k: llaveA(v), dice: null, u: null }, V = v.V; a.p = busca(q, (t, p) => { if (V.modo !== 'directo' || !sigue(a)) throw new Error('corta'); a.u = [t, p]; if (a.dice) a.dice(t, p); }).then(J => { a.J = J; a.q = q; return J; }).finally(() => { if (V.modo !== 'directo' && v.V === V) { V.cierra(); v.V = null; } });
    return a.p.then(J => { if (J.length && !v.ptos && sigue(a)) detector().catch(() => {}); }, () => { if (v.ade === a) v.ade = null; });
  }
  async function busca1(v, dice) {
    const a = v.ade; v.ade = null; if (!a || a.k !== llaveA(v)) return busca(v, dice); a.dice = dice; if (a.u && !a.J) dice(...a.u);
    let J; try { J = await a.p; } catch (e) { if (e.message !== 'corta') throw e; return busca(v, dice); }
    if (a.k !== llaveA(v)) return busca(v, dice); await abre(v); DA.forEach(k => { v[k] = a.q[k]; }); return J;
  }
  async function todo(v, dice) {
    const J = await busca1(v, dice); let P = null; if (J.length && v.alto) v.alto(J); if (J.length) { if (v.ptos) J.forEach((j, i) => { j.pre = v.ptos[i]; }); else try { P = await detector((k, x) => dice(k === 'baja' ? 'Bajando el detector de la pierna, solo la primera vez: ' + Math.round((x || 0) * 100) + ' % de 43 MB' : 'Preparando el detector', .75 + (x || 0) * .05)); } catch (e) { v.sinDet = 1; } }
    for (let i = 0; i < J.length; i++) { const j = J[i]; dice('Rodilla y talón, salto ' + (i + 1) + ' de ' + J.length, .8 + i / J.length * .2); await fotos(v, j, P); if (j.pre) { j.pd = j.pre.pd; j.pc = j.pre.pc; j.pOk = { pd: 1, pc: 1 }; delete j.pre; } else if (i < 4 || j.toca != null) await rodilla(v, j, P); } return J;
  }
  // salto horizontal: la caída, el talón y la foto. Hay un salto por vídeo
  async function largo(v, dice) {
    const V = await abre(v), e = 288 / Math.max(V.W, V.H), w = Math.round(V.W * e), h = Math.round(V.H * e), paso = Math.max(1, Math.round(v.fps / 120), Math.ceil(V.N / 2400)), I = [], F = [], t = hora(v), T = [], c = lienzo(w, h), x = rx(c); x.imageSmoothingQuality = 'high'; for (let i = 0; i < V.N; i += paso) I.push(i);
    await V.recorre(I, (n, o) => { if (!o.x) x.drawImage(o.im, 0, 0, V.W * o.q, V.H * o.q, 0, 0, w, h); F.push(gris(o.x || x, w, h)); T.push(t(n)); if (F.length % 24 === 0) { dice('Buscando la caída', F.length / I.length * .7); return pausa(); } });
    if (F.length < 12) throw new Error('corto'); dice('Buscando la caída', .72); await pausa(); const ru = SAL.ruido(F); v.quieta = movida(F, w, h, Math.min(ru, 5)) < .88; let o = LAR.cae(F, w, h, T), kk = 1; if (!o && v.lento) for (const fp of [240, 120]) { if (fp < v.fArch * 1.8) continue; kk = v.fArch / fp; o = LAR.cae(F, w, h, T.map(q => q * kk)); if (o) break; } if (!o) return [];
    const S = V.H / h, dt = dura(v) * (o && kk) || 1 / 120, y = o.y * S, X = o.x * S, pm = o.alto * S / 1.5, x0 = Math.max(0, Math.round(X - pm * (o.dir > 0 ? .7 : 1.1))), W = Math.min(V.W, Math.round(X + pm * (o.dir > 0 ? 1.1 : .7))) - x0, y0 = Math.max(0, Math.round(y - pm * .3)), H = Math.min(V.H, Math.round(y + pm * .12)) - y0, cae = I[o.cae], ref = I[o.c], K = [], cv = lienzo(W, H), xc = rx(cv), a = cae + Math.round(.05 / dt), pa = Math.max(1, Math.round(.015 / dt)), N = [ref]; let vac = null; for (let k = 0; k < 5; k++) N.push(Math.min(V.N - 1, a + k * pa));
    // de paso, nueve fotogramas en color para buscar los conos y, si se ve la batida, los de antes de saltar
    const ce = Math.min(1, 1280 / V.W), cw = Math.round(V.W * ce), ch = Math.round(V.H * ce), cc = lienzo(cw, ch), xk = rx(cc), Co = new Set(Array.from({ length: 9 }, (_, k) => Math.round((k + .5) / 9 * (V.N - 1)))), LC = [], ba = LAR.batida(F, w, h, T.map(q => q * kk), o), bw = Math.round(pm * .9), bx = ba ? Math.max(0, Math.min(V.W - bw, Math.round(ba.x * S - bw / 2))) : 0, by = ba ? Math.max(0, Math.round(ba.y * S - pm * .3)) : 0, bh = ba ? Math.min(V.H - by, Math.round(pm * .42)) : 0, cb = ba && lienzo(bw, bh), xb = ba && rx(cb), Bn = new Set(ba ? [0, 1, 2].map(k => I[Math.max(0, ba.n - k)]) : []), KB = []; let vb = null;
    dice('Buscando el talón', .8); const NN = new Set(N); await V.recorre([...new Set([...N, ...Co, ...Bn])].sort((p, q) => p - q), (n, z) => { if (Co.has(n)) { xk.drawImage(z.im, 0, 0, V.W * z.q, V.H * z.q, 0, 0, cw, ch); LC.push(xk.getImageData(0, 0, cw, ch).data); } if (ba && (Bn.has(n) || n === N[3])) { xb.drawImage(z.im, bx * z.q, by * z.q, bw * z.q, bh * z.q, 0, 0, bw, bh); const g = gris(xb, bw, bh); if (Bn.has(n)) KB.push(g); else vb = g; } if (!NN.has(n)) return; xc.drawImage(z.im, x0 * z.q, y0 * z.q, W * z.q, H * z.q, 0, 0, W, H); const g = gris(xc, W, H); if (n === ref) vac = g; else K.push(g); });
    const q = vac && LAR.talon(K, vac, W, H, o.dir, pm * .09, X - x0, ru), j = { hor: 1, cae, n: Math.min(V.N - 1, a + pa), tal: q ? [q.p[0] + x0, q.p[1] + y0] : [X, y], dir: o.dir, alto: o.alto * S, du: {} }; if (!q || q.baila > pm * .06 || o.flojo) j.du.tal = 1; const f = await foto(v, j.n); dice('Buscando los conos', .84); await pausa(); v.con = { B: LAR.fondo(LC, cw, ch), w: cw, h: ch, e: ce, o: { x: j.tal[0] * ce, y: j.tal[1] * ce, alto: j.alto * ce, dir: o.dir } }; if (vb && KB.length) { const z = LAR.talon(KB, vb, bw, bh, -o.dir, pm * .09, ba.x * S - bx, ru); if (z) j.bat = { p: [z.p[0] + bx, z.p[1] + by], alto: ba.alto * S }; } fotoH(v, j, f); v.mini = mini(f, 240);
    // el detector no manda: solo avisa si ve el talón en otro sitio
    if (!v.ej) try { const P = await detector((k, z) => dice(k === 'baja' ? 'Bajando el detector de la pierna, solo la primera vez: ' + Math.round((z || 0) * 100) + ' % de 43 MB' : 'Preparando el detector', .85 + (z || 0) * .1)), A = j.alto, O = await dos(P, f, { x: j.tal[0] - A * .55, y: Math.max(0, j.tal[1] - A), w: A * 1.1, h: Math.min(V.H, j.tal[1] + A * .08) - Math.max(0, j.tal[1] - A) }), L = [24, 25].map(k => O[k]).filter(z => z[2] > .35); if (L.length && Math.min(...L.map(z => Math.abs(z[0] - j.tal[0]))) > pm * .1) j.du.tal = 1; } catch (z) { v.sinDet = 1; }
    return [j];
  }
  return { largo, movida, abre, adelanta, llaveA, escala, hora, dura, todo, fotos, foto, molde, mini, lienzo, NOM };
})();
