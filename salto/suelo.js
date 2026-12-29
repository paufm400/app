// Altura de salto · salto horizontal: dónde pisa el talón y a cuánto está de la línea de batida. Las cuentas, sin página.
// La distancia sale de marcas puestas en el suelo a metros sabidos. Con dos, en la misma línea del salto y con la cámara de frente a ellas;
// con cuatro (dos a cada lado), la perspectiva se deshace entera y da igual por dónde caiga o que la cámara esté algo torcida.
const LAR = (() => {
  const S = typeof SAL !== 'undefined' ? SAL : require('./motor.js');
  // ---------- 1. de la imagen al suelo ----------
  function proy(A, B) {   // la proyección que lleva cuatro puntos A a cuatro puntos B
    const M = []; A.forEach(([x, y], i) => { const [u, v] = B[i]; M.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
    for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (Math.abs(M[p][c]) < 1e-9) return null; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < 8; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 9; k++) M[r][k] -= f * M[c][k]; } }
    const h = M.map((r, i) => r[8] / r[i]); return ([x, y]) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w, w]; };
  }
  // K: { p: [cerca de la línea, lejos, (al otro lado) cerca, lejos], m: [metros, metros] } → { d(punto) en metros, raya(metros) → dos puntos de la imagen } o null
  function regla(K) {
    if (!K || !(K.m[1] - K.m[0] > .2)) return null; const [a, b, c, e] = K.p, [m, n] = K.m;
    if (K.p.length < 4) { const x = b[0] - a[0], y = b[1] - a[1], l = x * x + y * y; if (l < 400) return null; const q = Math.sqrt(l), h = q * .1; return { d: p => m + ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / l * (n - m), raya: d => { const u = (d - m) / (n - m), X = a[0] + x * u, Y = a[1] + y * u; return [[X, Y - h], [X, Y + h]]; }, px: q / (n - m) }; }
    // las marcas de un lado no pueden cruzarse con las del otro
    const z = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]), G = [z(a, b, e), z(b, e, c), z(e, c, a), z(c, a, b)]; if (!(G.every(v => v > 50) || G.every(v => v < -50))) return null;
    const T = [[m, 0], [n, 0], [m, 1], [n, 1]], I = proy([a, b, c, e], T), O = proy(T, [a, b, c, e]); if (!I || !O) return null; return { d: p => I(p)[0], raya: d => { const p = O([d, 0]), q = O([d, 1]); return p[2] > 0 && q[2] > 0 ? [p.slice(0, 2), q.slice(0, 2)] : null; }, px: Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(e[0] - c[0], e[1] - c[1])) / (n - m) };
  }

  // ---------- 2. la caída, en pequeño ----------
  // compara cada fotograma con uno de antes, cuando el cuerpo está en el aire y el suelo de la caída sigue vacío: el pie baja deprisa y de golpe se queda quieto
  // → { cae, c, x, y, dir, alto } con índices de F, o null
  function cae(F, w, h, T) {
    const N = F.length; if (N < 12) return null; const ru = S.ruido(F), dt = (T[N - 1] - T[0]) / (N - 1), u = s => Math.max(1, Math.round(s / dt)), r = Math.max(3, Math.round(w * .01)), tol = Math.max(1.5, h * .01), P = [], paso = u(.025), qu = Math.max(2, u(.08)), mx = u(.36);
    // lo alto que llega lo que se mueve (la cabeza) y su centro: al caer de un salto baja el cuerpo entero; al andar, no
    const kc = Math.max(1, u(.03)), uc = Math.max(18, ru * 3 + 8), ce = []; for (let t = 0; t < N; t++) { const A = F[Math.max(0, t - kc)], B = F[Math.min(N - 1, t + kc)], f = new Uint32Array(h); let n = 0, X = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.abs(A[y * w + x] - B[y * w + x]) > uc) { n++; X += x; f[y]++; } let a = 0; while (a < h && f[a] < 3) a++; ce.push(n > w * h * .0006 ? { x: X / n, a } : null); }
    const cab = t => S.mitad([t - 1, t, t + 1].map(q => ce[q]).filter(Boolean).map(q => q.a)), baja = t => { const D = []; for (const q of [.1, .15]) { const a = cab(t), b = cab(t - u(q)); if (a != null && b != null) D.push((a - b) / q); } return D.length ? Math.min(...D) * .12 : 0; };
    // y llega avanzando: al agacharse para saltar también baja el cuerpo, pero casi no va hacia los lados (en alturas del cuerpo por segundo: cae a más de 2, se agacha a menos de 0,3)
    const va = (t, y) => { const A = [], q0 = Math.max(0, t - u(.3)); for (let q = q0; q <= t; q++) if (ce[q]) A.push([T[q], ce[q].x, ce[q].a]); if (A.length < 3) return 0; const p = A[0], z = A[A.length - 1], al = y - S.mitad(A.map(q => q[2])); return z[0] - p[0] < .04 ? 0 : Math.abs(z[1] - p[1]) / (z[0] - p[0]) / Math.max(h * .12, al); };
    for (const um of [18, 34]) { const U = Math.max(um, Math.min(60, ru * 4 + 8)); for (let c = 0; c < N - qu - 4; c += paso) {
      const Y = [], fin = Math.min(N - 1, c + mx); for (let t = c + 1; t <= fin; t++) Y.push(S.bajo(F[t], F[c], w, h, U, r, 1));
      const b = Y.map(v => v ? v.y : -1); let j = -1; for (let i = u(.05); i + qu < b.length; i++) { const V = Y.slice(i, i + qu); if (V.some(v => !v) || b[i] < 0) continue; const g = S.mitad(V.map(v => v.y)); if (Math.abs(b[i] - g) <= tol && V.every(v => Math.abs(v.y - g) <= tol) && Math.max(...V.map(v => v.x)) - Math.min(...V.map(v => v.x)) < w * .06) { j = i; break; } } if (j < 0) continue;
      const g = b[j], an = b.slice(0, j).filter((v, i) => v >= 0 && i >= j - u(.09)); if (an.length < 2) continue; const cai = g - Math.min(...an); let sal = 0; for (let i = Math.max(1, j - u(.09)); i <= j; i++) if (b[i - 1] >= 0) sal = Math.max(sal, Math.abs(b[i] - b[i - 1])); const cu = Math.max(0, baja(c + 1 + j)); if (cai < h * .03 || sal > Math.max(4, cai * .6) || cu < h * .015 || b.slice(0, j).some(v => v > g + tol) || va(c + 1 + j, g) < .7) continue; P.push({ cae: c + 1 + j, c, x: Y[j].x, y: g, s: Math.sqrt(Math.min(cai, h * .15) * cu), um: U });
    } }
    if (!P.length) return null;
    // con el umbral alto se ve la zapatilla; con el bajo, también la sombra del cuerpo, que cae más atrás. El bajo solo vale si el alto no ve nada claro
    const mejor = B => Math.max(0, ...B.map(p => p.s)), P2 = P.filter(p => p.um === 34), Pz = mejor(P2) > mejor(P) * .7 ? P2 : P, M = mejor(Pz), L = Pz.filter(p => p.s > M * .88), t1 = Math.max(...L.map(p => p.cae)); const Q = L.filter(p => t1 - p.cae < u(.06)).sort((a, b) => b.s - a.s), o = Q[0]; if (Q.length < 2 && P.length > 1) o.flojo = 1; o.cae = Math.round(S.mitad(Q.map(q => q.cae)));
    // hacia dónde va y cuánto abulta: el centro de lo que se mueve
    const C = []; for (let t = Math.max(0, o.cae - u(.3)); t <= o.cae; t++) if (ce[t]) C.push([t, ce[t].x, ce[t].a]);
    if (C.length > 2) { const mt = C.reduce((a, q) => a + q[0], 0) / C.length, m = C.reduce((a, q) => a + q[1], 0) / C.length; o.dir = C.reduce((a, q) => a + (q[0] - mt) * (q[1] - m), 0) >= 0 ? 1 : -1; } else o.dir = 1; const a = S.mitad(C.map(q => q[2])); o.alto = Math.max(h * .12, o.y - (a == null ? h * .3 : a)); return o;
  }

  // ---------- 3. el talón, en grande ----------
  // Q: recortes en gris con el pie ya quieto; V: el mismo recorte con el suelo vacío; dir: hacia dónde salta (1, −1); e: píxeles que levanta la zapatilla; x0: por dónde pisa
  // se mira cuánto cambia la luz respecto al suelo vacío: la sombra la baja por igual y con el borde suave; la zapatilla corta de golpe
  // → { p: [x, y] del punto del pie más cercano a la línea de batida, baila } o null
  function talon(Q, V, w, h, dir, e, x0, rui) {
    const s = Math.max(1, Math.round(e * .05)), k = s * w, R = [], N = w * h;
    const sua = I => { const O = new Float32Array(N); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const o = y * w + x; O[o] = (I[o] * 2 + I[o - 1] + I[o + 1] + I[o - w] + I[o + w] + (I[o - w - 1] + I[o - w + 1] + I[o + w - 1] + I[o + w + 1]) / 2) / 8; } return O; }, V2 = sua(V);
    for (const A0 of Q) {
      const A = sua(A0), L = new Float32Array(N); for (let i = 0; i < N; i++) L[i] = Math.log((A[i] + 12) / (V2[i] + 12)) * 100; const E = new Float32Array(N), m = s + 2, T = []; for (let y = m; y < h - m; y++) for (let x = m; x < w - m; x++) { const o = y * w + x; E[o] = Math.max(Math.abs(L[o + k] - L[o - k]), Math.abs(L[o + s] - L[o - s])); }
      // la fuerza del canto de la zapatilla: de lo más marcado de la parte de abajo
      for (let i = Math.floor(N * .3); i < N; i += 3) if (E[i] > 6) T.push(E[i]); if (T.length < e) continue; T.sort((a, b) => b - a); const um = Math.max(9 + rui * 1.5, T[Math.min(T.length - 1, Math.round(e * 2))] * .42);
      // lo más bajo con canto: una fila con varios puntos seguidos; y desde ahí, el trozo seguido hacia atrás
      const mi = Math.max(3, Math.round(e * .2)); let b = null; for (let y = h - m - 1; y >= m && !b; y--) { let c = 0; for (let x = m; x < w - m; x++) if (E[y * w + x] > um) { if (++c >= mi) { b = { y, x: x - mi / 2 }; break; } } else c = 0; } if (!b) continue;
      const y0 = Math.max(m, Math.round(b.y - e)), n = new Uint16Array(w), hondo = new Int32Array(w).fill(-1); for (let y = y0; y <= b.y; y++) for (let x = m; x < w - m; x++) if (E[y * w + x] > um) { n[x]++; hondo[x] = y; }
      const hue = Math.max(2, Math.round(e * .25)); let f = Math.round(b.x), va = 0; for (let q = f; q >= 0 && q < w && va <= hue; q -= dir) if (n[q] >= Math.max(2, e * .08)) { f = q; va = 0; } else va++;
      let Y = -1; for (let q = 0; q <= Math.max(3, e * .2); q++) { const z = f + dir * q; if (z >= 0 && z < w) Y = Math.max(Y, hondo[z]); } R.push([f + dir * s, Y - s]);
    }
    return R.length ? { p: [S.mitad(R.map(q => q[0])), S.mitad(R.map(q => q[1]))], baila: Math.max(...R.map(q => q[0])) - Math.min(...R.map(q => q[0])) } : null;
  }
  // ---------- 4. los conos, solos ----------
  // L: varios fotogramas en color { data } de w × h repartidos por el vídeo → el fondo quieto, sin quien salta (la mitad de cada punto)
  function fondo(L, w, h) { const n = L.length, O = new Uint8Array(w * h * 3), q = new Uint8Array(n); for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) { for (let j = 0; j < n; j++) { const v = L[j][i * 4 + k]; let z = j; while (z > 0 && q[z - 1] > v) { q[z] = q[z - 1]; z--; } q[z] = v; } O[i * 3 + k] = q[n >> 1]; } return O; }
  // manchas pequeñas de un color que no tiene el suelo de alrededor. o: { x, y: el talón, alto: el cuerpo, dir, m: [metros, metros] }, en estos píxeles
  // → { p: los puntos en el orden de regla(), duda } o null
  function conos(B, w, h, o) {
    const N = w * h, pm = o.alto / 1.5, U = new Float32Array(N), V = new Float32Array(N), r = Math.max(6, Math.round(pm * .22)), y0 = Math.max(0, Math.round(o.y - o.alto * .6)), y1 = Math.min(h, Math.round(o.y + o.alto * .6)); for (let i = 0; i < N; i++) { U[i] = B[i * 3] - B[i * 3 + 1]; V[i] = (B[i * 3] + B[i * 3 + 1]) / 2 - B[i * 3 + 2]; }
    const suma = A => { const I = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let c = 0; for (let x = 0; x < w; x++) { c += A[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + c; } } return I; }, IU = suma(U), IV = suma(V), D = new Float32Array(N), T = [];
    // lo de alrededor, a la misma altura: así el borde del foso no cuenta
    const med = (I, x, y) => { const a = Math.max(0, x - r), b = Math.min(w, x + r + 1), c = Math.max(0, y - 1), d = Math.min(h, y + 2); return (I[d * (w + 1) + b] - I[c * (w + 1) + b] - I[d * (w + 1) + a] + I[c * (w + 1) + a]) / ((b - a) * (d - c)); };
    for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) { const i = y * w + x; D[i] = Math.hypot(U[i] - med(IU, x, y), V[i] - med(IV, x, y)); if (i % 7 === 0) T.push(D[i]); } T.sort((a, b) => a - b); const um = Math.max(26, T[Math.floor(T.length * .9)] * 3), ya = new Uint8Array(N), M = [];
    for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (ya[i] || D[i] < um) continue; const P = [i]; ya[i] = 1; let a = x, b = x, c = y, d = y, u = 0, v = 0; for (let k = 0; k < P.length; k++) { const p = P[k], X = p % w, Y = (p - X) / w; a = Math.min(a, X); b = Math.max(b, X); c = Math.min(c, Y); d = Math.max(d, Y); u += U[p]; v += V[p]; for (let e = -1; e <= 1; e++) for (let g = -1; g <= 1; g++) { const X2 = X + e, Y2 = Y + g; if (X2 < 0 || X2 >= w || Y2 < y0 || Y2 >= y1) continue; const q = Y2 * w + X2; if (!ya[q] && D[q] >= um && Math.hypot(U[q] - u / (k + 1), V[q] - v / (k + 1)) < 42) { ya[q] = 1; P.push(q); } } }
      const an = b - a + 1, al = d - c + 1, n = P.length; if (n < 8 || al < pm * .02 || al > pm * .5 || an > pm * .5 || an > al * 5 || al > an * 9 || n / (an * al) < .35 || a < 2 || b > w - 3) continue;
      // el pie del cono: el centro de sus filas de abajo
      const f = P.filter(p => Math.floor(p / w) >= d - Math.max(1, al * .2)).map(p => p % w); M.push({ x: (Math.min(...f) + Math.max(...f)) / 2, y: d, al, u: u / n, v: v / n, s: Math.sqrt(n) }); }
    // parejas: mismo color, parecido tamaño, y separadas lo que toca según lo que mide el cuerpo
    const PA = [], es = (o.m[1] - o.m[0]) * pm; for (const a of M) for (const b of M) { if ((b.x - a.x) * o.dir <= 0) continue; const se = Math.hypot(b.x - a.x, b.y - a.y), co = Math.hypot(a.u - b.u, a.v - b.v), ta = Math.max(a.s, b.s) / Math.min(a.s, b.s), ra = Math.abs(Math.log(se / es)); if (co > 40 || ta > 2 || ra > .55 || Math.abs(b.y - a.y) > se * .35) continue; PA.push({ a, b, m: ra + co / 60 + (ta - 1) * .5, y: (a.y + b.y) / 2 }); }
    // cuatro: una pareja más cerca y otra más lejos que el talón
    let me = null, n4 = 0; for (const p of PA) for (const q of PA) { if (p.a === q.a || p.b === q.b || p.a === q.b || p.b === q.a || p.y - q.y < pm * .06 || Math.hypot(p.a.u - q.a.u, p.a.v - q.a.v) > 45 || o.y > p.y + pm * .08 || o.y < q.y - pm * .08) continue; const K = [p.a, p.b, q.a, q.b].map(z => [z.x, z.y]), G = regla({ p: K, m: o.m }); if (!G) continue; n4++; const m = p.m + q.m; if (!me || m < me.m) me = { m, K }; } if (me && me.m < 1.6) return { p: me.K, duda: n4 > 1 };
    const L = PA.map(p => { const u = (o.x - p.a.x) / (p.b.x - p.a.x), yl = p.a.y + (p.b.y - p.a.y) * u; return { ...p, m: p.m + Math.abs(yl - o.y) / pm * 1.5, le: Math.abs(yl - o.y) / pm }; }).filter(p => p.le < .45).sort((a, b) => a.m - b.m); if (!L.length || L[0].m > 1.2) return null; return { p: [[L[0].a.x, L[0].a.y], [L[0].b.x, L[0].b.y]], duda: (L[1] && L[1].m < L[0].m + .25) || L[0].le > .2 };
  }

  // ---------- 5. sin conos: el salto entero y la talla ----------
  // antes de saltar está de pie y quieto: lo que mide de la cabeza al suelo da los píxeles por metro, y la punta del pie, la batida
  // → { n: fotograma de pie, alto: píxeles de pie, x, y: dónde pisa } o null si no se ve la batida
  function batida(F, w, h, T, o) {
    const N = F.length, dt = (T[N - 1] - T[0]) / (N - 1), ru = S.ruido(F), um = Math.max(20, ru * 4 + 8), V = F[o.cae], tol = h * .02, r = Math.max(3, Math.round(w * .01)); let me = null; const lim = o.cae - Math.round(.25 / dt), Q = []; if (lim < 3) return null;
    for (let t = 0; t < lim; t += Math.max(1, Math.round(.03 / dt))) { const b = S.bajo(F[t], V, w, h, um, r, 1); if (!b || Math.abs(b.y - o.y) > h * .12) continue; if ((o.x - b.x) * o.dir < o.alto * .5) continue; const A = o.alto * .35; let c = -1; for (let y = 0; y < b.y && c < 0; y++) { let n = 0; for (let x = Math.max(0, Math.round(b.x - A)); x < Math.min(w, b.x + A); x++) if (Math.abs(F[t][y * w + x] - V[y * w + x]) > um) n++; if (n >= 3) c = y; } if (c > 1) Q.push({ n: t, alto: b.y - c + 1, x: b.x, y: b.y }); } if (Q.length < 4) return null;
    // al principio está de pie con los brazos abajo; luego se agacha, los sube o se pone de puntas, y ya no vale
    const pi = Q.slice(0, Math.max(3, Math.ceil(Q.length / 3))).sort((a, b) => a.alto - b.alto); me = pi[pi.length >> 1]; return Q.filter(q => Math.abs(q.x - me.x) < w * .05 && Math.abs(q.y - me.y) < tol * 2).length >= 4 ? { ...me, fin: Q[Q.length - 1].n } : null;
  }
  return { proy, regla, cae, talon, fondo, conos, batida };
})();
if (typeof module !== 'undefined') module.exports = LAR;
