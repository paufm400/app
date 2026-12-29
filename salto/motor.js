// Altura de salto · motor: encuentra cada vuelo en el vídeo, afina el fotograma del despegue y el de la caída, y hace las cuentas.
// Idea: con la cámara quieta, la foto del punto más alto enseña el suelo vacío. Comparando cada fotograma con esa foto, lo más bajo que cambia es el pie:
// en el aire dibuja una parábola y en el suelo se queda quieto. El primer fotograma en que deja de tocar es el despegue; el primero en que vuelve a tocar, la caída.
const SAL = (() => {
  const G = 9.81, mitad = L => { const s = L.slice().sort((a, b) => a - b), m = s.length >> 1; return !s.length ? null : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const sujeta = (x, a, b) => Math.max(a, Math.min(b, x));

  // cuánto baila el gris de un fotograma al siguiente sin que se mueva nada (compresión y poca luz)
  function ruido(F) { const D = [], paso = Math.max(1, Math.floor(F.length / 25)), n = F[0].length; for (let i = 1; i < F.length; i += paso) for (let p = 7; p < n; p += 211) D.push(Math.abs(F[i][p] - F[i - 1][p])); D.sort((a, b) => a - b); return D.length ? D[Math.floor(D.length * .6)] * 1.3 : 2; }
  // la fila más baja donde A y B son distintas en un trozo seguido de «r» puntos → { y, x } o null
  // con «s», lo que se compara es el borde (lo que cambia de s filas arriba a s filas abajo): la suela tiene un borde marcado y la sombra del suelo, no
  // «de»: por qué fila empezar, si ya se sabe que más abajo no hay nada. Un trozo de r seguidos toca por fuerza uno de cada r puntos: se miran esos, y solo donde cambia algo se mira alrededor
  function bajo(A, B, w, h, um, r, s, de) {
    const k = s ? s * w : 0, y0 = s ? h - 1 - s : h - 1, fin = s || 0;
    for (let y = de == null || de > y0 ? y0 : de; y >= fin; y--) {
      const o = y * w, z = o + w; let q = o + r - 1, tope = o;   // tope: a la izquierda de ahí ya está mirado
      while (q < z) {
        let d = s ? A[q + k] - A[q - k] - B[q + k] + B[q - k] : A[q] - B[q]; if (d <= um && d >= -um) { tope = q + 1; q += r; continue; }
        let a = q, e = q; while (a > tope) { d = s ? A[a - 1 + k] - A[a - 1 - k] - B[a - 1 + k] + B[a - 1 - k] : A[a - 1] - B[a - 1]; if (d <= um && d >= -um) break; a--; }
        while (e + 1 < z) { d = s ? A[e + 1 + k] - A[e + 1 - k] - B[e + 1 + k] + B[e + 1 - k] : A[e + 1] - B[e + 1]; if (d <= um && d >= -um) break; e++; }
        if (e - a + 1 >= r) return { y, x: (a + e) / 2 - o }; tope = e + 2; q = e + 1 + r;
      }
    } return null;
  }

  // ---------- 1. los vuelos, en pequeño ----------
  // F: fotogramas en gris de w × h; T: su hora en segundos de verdad → [{ m, des, cae, toca, g, H, q }] con índices de F
  function vuelos(F, w, h, T, o) {
    o = o || {}; const N = F.length; if (N < 12) return []; const ru = ruido(F), CO = [[0, 13], [0, 28], [1, 16], [1, 30], [1, 50]].map(([s, u]) => [s, sujeta(ru * 4 + 8, u, Math.max(u, 60))]), r = Math.max(3, Math.round(w * .012)), dt = (T[N - 1] - T[0]) / (N - 1), tol = Math.max(1.5, h * .007), S = [], pc = Math.max(1, Math.round(.016 / dt)), VE = new Map(), lim = Math.round(.56 / dt), qu = Math.max(2, Math.round(.03 / dt));
    for (const [bo, um] of CO) for (let c = 2; c < N - 2; c += pc) {
      // con un corte más exigente no puede salir nada por debajo de lo que salió con el anterior (van de menos a más): se empieza por esa fila
      const cl = bo * N + c, AN = VE.get(cl), B = new Map(), en = t => { let v = B.get(t); if (v !== undefined) return v; const a = AN && AN.get(t); v = a === null ? null : bajo(F[t], F[c], w, h, um, r, bo, a ? a.y : undefined); B.set(t, v); return v; }; VE.set(cl, B);
      // antes de mirarlo entero: a 60 ms el pie está más abajo a los dos lados que a 30 ms
      const p1 = Math.max(1, Math.round(.03 / dt)), p2 = Math.max(p1 + 1, Math.round(.06 / dt)); if (c - p2 < 0 || c + p2 >= N) continue; const a2 = en(c - p2), b2 = en(c + p2); if (!a2 || !b2) continue; const a1 = en(c - p1), b1 = en(c + p1); if ((a1 && a1.y > a2.y + tol) || (b1 && b1.y > b2.y + tol)) continue;
      const lado = s => { let mx = -1; const L = []; for (let k = p1; k <= lim; k++) { const t = c + s * k; if (t < 0 || t >= N) break; const v = en(t); L.push([t, v ? v.y : -1, v ? v.x : 0]); if (v && v.y > mx) mx = v.y; } if (mx < 0) return null; const j = L.findIndex((v, i) => v[1] >= mx - tol && L.slice(i, i + qu).every(u => u[1] >= mx - tol * 1.8)); return j < 0 ? null : { t: L[j][0], x: L[j][2], mx, L: L.slice(0, j) }; };
      const a = lado(-1), b = lado(1); if (!a || !b || a.L.length < 3 || b.L.length < 3 || Math.abs(a.mx - b.mx) > h * .035 + 1) continue;
      const g = Math.max(a.mx, b.mx), D = T[b.t] - T[a.t], m = (T[a.t] + T[b.t]) / 2; if (D < .12 || D > 1 || Math.abs(T[c] - m) > D * .2) continue;
      // ¿parábola? altura = H · (1 − (t/medio)²)
      let sx = 0, sy = 0, n = 0, my = 0; const P = a.L.concat(b.L).filter(v => v[1] >= 0).map(v => { const u = (T[v[0]] - m) / (D / 2), f = 1 - u * u, y = g - v[1]; sx += f * f; sy += f * y; my += y; n++; return [f, y]; }); if (n < 6) continue; const H = sy / sx; my /= n; let se = 0, st = 0; P.forEach(([f, y]) => { se += (y - H * f) ** 2; st += (y - my) ** 2; }); const q = 1 - se / (st || 1); if (q < .75 || H < h * .04) continue;
      const pm = 8 * H / (G * D * D); if (Math.abs(a.x - b.x) / pm > .6) continue;   // un paso al andar avanza mucho más que un salto
      S.push({ um, bo, c, des: a.t, cae: b.t, g, H, q, pm, x: (a.x + b.x) / 2, m: 0, s: q * Math.min(1, H / (h * .12)) - Math.abs(T[c] - m) / D });
    }
    S.sort((a, b) => b.s - a.s); const J = []; S.forEach(s => { if (!J.some(j => s.des < j.cae - 1 && s.cae > j.des + 1)) J.push(s); });
    // en lo más alto de un salto el suelo está vacío. Si entre dos candidatos se ve un pie en el suelo, uno es falso (levantar el talón al agacharse): se queda el que más sube
    J.sort((a, b) => b.H - a.H); for (let i = J.length - 1; i > 0; i--) if (J.slice(0, i).some(k => { const v = bajo(F[J[i].c], F[k.c], w, h, k.um, r, k.bo); return v && v.y > k.g - Math.max(tol * 3, k.H * .15); })) J.splice(i, 1);
    J.sort((a, b) => a.des - b.des);
    // cuándo tocó el suelo antes de despegar (drop jump y saltos seguidos): el pie venía de más arriba
    J.forEach((j, i) => {
      const y = t => { const v = bajo(F[t], F[j.c], w, h, j.um, r, j.bo); return v ? v.y : -1; }, an = i ? J[i - 1] : null; j.toca = null;
      if (an && T[j.des] - T[an.cae] < .8) { j.toca = an.cae; j.un = 1; return; }
      let f = 0; for (let t = j.des - 1; t >= 0 && T[j.des] - T[t] < 1; t--) { if (y(t) < j.g - tol * 2.2) { if (++f >= Math.max(3, Math.round(.02 / dt))) { const z = t + f; const alto = Math.max(0, t - Math.round(.05 / dt)); if (T[j.des] - T[z] > .06 && y(alto) < j.g - h * .02) j.toca = z; break; } } else f = 0; }
    });
    return J;
  }

  // ---------- 2. el fotograma exacto, en grande ----------
  // Q: [{ n, px }] seguidos, un recorte en gris de w × h; V: el mismo recorte con el suelo vacío; lado: 'des' (del suelo al aire) o 'cae' (del aire al suelo)
  // pm: píxeles por metro; pv: lo que se mueve el pie en un fotograma nada más despegar o justo antes de caer, en píxeles (sale de lo que dura el vuelo)
  // → { n, duda }: des = primer fotograma sin tocar; cae = primer fotograma tocando
  function afina(Q, V, w, h, lado, pm, rui, pv) {
    const L = lado === 'des' ? Q : Q.slice().reverse(), n = L.length, r = Math.max(3, Math.round(pm * .003)), u0 = sujeta(rui * 4 + 7, 12, 36), s = Math.max(1, Math.round(pm * .003)), k = s * w;   // L va siempre del suelo al aire
    // el corte, a media fuerza del borde de la suela, deja fuera la sombra
    const pisa = L.slice(0, Math.max(3, Math.floor(n * .3))), bo = (A, i) => Math.abs(A[i + k] - A[i - k] - V[i + k] + V[i - k]), r2 = Math.max(4, Math.round(pm * .012)), fu = pisa.filter((_, i) => i % 2 === 0).map(q => { const M = []; for (let y = s; y < h - s; y++) { const X = []; for (let x = 0; x < w; x++) { const v = bo(q.px, y * w + x); if (v > u0) X.push(v); } X.sort((a, b) => b - a); M.push(X[r2] || 0); } return M; }), fila = fu[0].map((_, y) => mitad(fu.map(M => M[y]))), C = Math.max(...fila.slice(Math.floor(fila.length * .45))), nada = Math.max(C, u0);
    // si con ese corte no sale claro (zapatilla y suelo parecidos), se prueba con otros; el que mejor dibuja la subida, gana
    let me = null; for (const f of [.5, .36, .25, .7]) { const z = conCorte(Math.max(u0 * (f < .4 ? .8 : 1), nada * f)); if (z && !z.duda) return z; if (z && (!me || z.res < me.res)) me = z; } return me;
    function conCorte(um) {
    const Y = L.map(q => { const b = bajo(q.px, V, w, h, um, r, s); return b ? b.y : -1; }), paso = i => (Y[i] - Y[i + 3]) / 3; if (Y.filter(y => y >= 0).length < n * .5) return null;
    // el pie echa a correr hacia arriba: antes, como mucho, gira sobre la punta
    let i0 = -1; for (let i = 2; i + 5 < n; i++) if (paso(i) > pv * .5 && paso(i + 1) > pv * .55 && paso(i + 2) > pv * .55) { i0 = i; break; } if (i0 < 0) return null;
    // dónde corta esa subida al suelo
    const S = Y.slice(Math.max(0, i0 - 4), i0 + 1), g = mitad(S), X = []; for (let i = i0 + 2; i <= Math.min(n - 1, i0 + 6); i++) if (Y[i] > s) X.push([i, Y[i]]); if (X.length < 2) return null; const mx = X.reduce((a, p) => a + p[0], 0) / X.length, my = X.reduce((a, p) => a + p[1], 0) / X.length, m = X.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / X.reduce((a, p) => a + (p[0] - mx) ** 2, 0), c = m < 0 ? mx + (g - my) / m : i0, res = Math.max(...X.map(p => Math.abs(p[1] - my - m * (p[0] - mx))));
    const i = sujeta(Math.ceil(c - .15), 1, n - 1), duda = res > pv * .8 || -m < pv * .55 || -m > pv * 1.7 || Math.abs(c - i0) > 2 || Math.max(...S) - Math.min(...S) > pv * 1.6 || C < u0 * 1.5; return { n: lado === 'des' ? L[i].n : L[i - 1].n, duda, c, Y, res };
    }
  }

  // ---------- 3. las cuentas ----------
  const altura = tv => G * tv * tv / 8 * 100;   // cm
  // puntos de una pierna de lado, en píxeles: { pun, tal, tob, rod, mus }
  const ang = (a, b, c) => { const x = Math.atan2(a[1] - b[1], a[0] - b[0]) - Math.atan2(c[1] - b[1], c[0] - b[0]); let d = Math.abs(x * 180 / Math.PI) % 360; return d > 180 ? 360 - d : d; };
  const rodilla = p => p && p.tob && p.rod && p.mus ? ang(p.tob, p.rod, p.mus) : null;
  const talon = (p, pm) => p && p.pun && p.tal && pm ? (p.pun[1] - p.tal[1]) / pm * 100 : null;   // cm que sube el talón sobre la punta
  // cuánto más bajo cae el cuerpo de lo que despegó (cm): rodilla más baja y muslo más inclinado. El muslo se toma tan largo como la espinilla
  function baja(d, c, pm, lat) {
    if (!d || !c || !pm || !d.rod || !c.rod || !d.pun || !c.pun) return null; const al = p => (p.pun[1] - p.rod[1]), k = al(d) - al(c); if (!lat || !d.mus || !c.mus || !d.tob || !c.tob) return k / pm * 100;
    const es = (Math.hypot(d.rod[0] - d.tob[0], d.rod[1] - d.tob[1]) + Math.hypot(c.rod[0] - c.tob[0], c.rod[1] - c.tob[1])) / 2, cs = p => (p.rod[1] - p.mus[1]) / (Math.hypot(p.mus[0] - p.rod[0], p.mus[1] - p.rod[1]) || 1); return (k + es * (cs(d) - cs(c))) / pm * 100;
  }
  // la altura de verdad si cae más bajo de lo que despegó: tv = subida + bajada, y la bajada es más larga
  const corrige = (tv, b) => { if (b == null) return null; const v = G * tv / 2 - b / 100 / tv; return v <= 0 ? 0 : v * v / (2 * G) * 100; };
  // un salto con sus fotogramas → todos sus números. t(n): la hora de verdad del fotograma n; ff: cuánto dura un fotograma
  function cuentas(j, t, ff, pm, lat) {
    const R = { tv: t(j.cae) - t(j.des) }; if (!(R.tv > 0)) return null; R.h = altura(R.tv); R.v = G * R.tv / 2; R.eh = G * R.tv / 4 * ff * 100;
    if (j.toca != null) { R.tc = t(j.des) - t(j.toca); if (R.tc > 0) { R.rsi = R.h / 100 / R.tc; R.rvc = R.tv / R.tc; } else R.tc = null; }
    const d = j.pd, c = j.pc; if (d && c) { if (lat) { R.rd = rodilla(d); R.rc = rodilla(c); R.td = talon(d, pm); R.tk = talon(c, pm); } R.baja = baja(d, c, pm, lat); if (R.baja != null) R.hc = R.baja > 0 ? corrige(R.tv, R.baja) : R.h; }
    R.v3 = veredicto(R, lat); return R;
  }
  // cortes propuestos por la app, no publicados: hasta 3 cm de caída más baja entra en lo que baila la medida
  const CORTE = { baja: 3, mucho: 7, rod: 15, tal: 4 };
  function veredicto(R, lat) {
    if (R.baja == null) return null; const M = []; if (lat) { if (R.rd != null && R.rd - R.rc > CORTE.rod) M.push('rodilla'); if (R.td != null && R.td - R.tk > CORTE.tal) M.push('talon'); } return { n: R.baja > CORTE.mucho ? 2 : R.baja > CORTE.baja ? 1 : 0, M };
  }
  // una tanda de saltos seguidos
  function serie(L) { const H = L.map(r => r.h), n = H.length, me = X => X.reduce((a, b) => a + b, 0) / X.length; if (n < 2) return null; const m = me(H), C = L.map(r => r.tc).filter(x => x > 0), S = L.map(r => r.rsi).filter(x => x > 0), z = { n, h: m, max: Math.max(...H), cv: Math.sqrt(H.reduce((a, x) => a + (x - m) ** 2, 0) / (n - 1)) / m * 100 }; if (C.length) z.tc = me(C); if (S.length) { z.rsi = me(S); z.rsiM = Math.max(...S); } if (n > 3) { const k = Math.max(1, Math.floor(n / 3)), a = me(H.slice(0, k)), b = me(H.slice(-k)); z.cae = (1 - b / a) * 100; } return z; }
  return { G, mitad, ruido, bajo, vuelos, afina, altura, ang, rodilla, talon, baja, corrige, cuentas, veredicto, serie, CORTE };
})();
if (typeof module !== 'undefined') module.exports = SAL;
