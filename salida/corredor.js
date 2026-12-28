// El compañero del relevo: dibujo con volumen y camisetas. Colores simplificados de cada selección, sin escudos ni marcas.
const Corredor = (() => {
  // cam: camiseta, det: detalle, pan: malla, let: letras, dis: diseño
  const EQUIPOS = {
    ESP: { n: 'España', cam: '#d3051f', det: '#ffc914', pan: '#d3051f', let: '#ffc914', dis: 'lados' },
    GER: { n: 'Alemania', cam: '#f5f5f2', det: '#d8121f', pan: '#1b1b1d', let: '#1b1b1d', dis: 'pecho', dt2: '#ffc914' },
    BEL: { n: 'Bélgica', cam: '#c8102e', det: '#1b1b1d', pan: '#1b1b1d', let: '#ffd447', dis: 'lados' },
    BRA: { n: 'Brasil', cam: '#ffd91f', det: '#0a8f43', pan: '#1c4aa8', let: '#0a7a3a', dis: 'lados' },
    CAN: { n: 'Canadá', cam: '#dc1e2b', det: '#ffffff', pan: '#1b1b1d', let: '#ffffff', dis: 'lados' },
    USA: { n: 'Estados Unidos', cam: '#1d2b5c', det: '#e02a3a', pan: '#1d2b5c', let: '#ffffff', dis: 'pecho', dt2: '#ffffff' },
    FRA: { n: 'Francia', cam: '#2146a8', det: '#ffffff', pan: '#2146a8', let: '#ffffff', dis: 'pecho', dt2: '#e02a3a' },
    GBR: { n: 'Gran Bretaña', cam: '#f5f5f2', det: '#d8182f', pan: '#1b2a5e', let: '#1b2a5e', dis: 'pecho', dt2: '#1b2a5e' },
    ITA: { n: 'Italia', cam: '#1f74d1', det: '#ffffff', pan: '#1f74d1', let: '#ffffff', dis: 'lados' },
    JAM: { n: 'Jamaica', cam: '#ffd21f', det: '#0b8a45', pan: '#1b1b1d', let: '#1b1b1d', dis: 'lados' },
    JPN: { n: 'Japón', cam: '#f5f5f2', det: '#d8121f', pan: '#d8121f', let: '#d8121f', dis: 'lados' },
    NED: { n: 'Países Bajos', cam: '#ff7a1a', det: '#ffffff', pan: '#1b2a5e', let: '#ffffff', dis: 'lados' },
    POL: { n: 'Polonia', cam: '#f5f5f2', det: '#d8182f', pan: '#d8182f', let: '#d8182f', dis: 'pecho', dt2: '#d8182f' },
    POR: { n: 'Portugal', cam: '#c8102e', det: '#0b7a3e', pan: '#0b7a3e', let: '#ffd447', dis: 'lados' }
  };
  const PIEL = '#a5683f', PIEL2 = '#84502f', PELO = '#1d1310', PI = Math.PI;
  const oscuro = (c, k = .74) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const luz = (c, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');
  // Altura sobre la cadera, medio ancho, medio fondo y adelanto de cada corte
  const TRONCO = [[-.075, .1, .085, 0], [-.05, .142, .112, -.008], [0, .153, .118, -.012], [.07, .143, .1, 0], [.14, .13, .092, .004], [.22, .14, .1, .006], [.31, .162, .114, .01], [.39, .177, .114, .008], [.45, .178, .096, 0], [.49, .158, .078, -.006], [.525, .105, .062, -.01], [.555, .06, .054, -.006]];
  const CABEZA = [[-.128, .022, .022, .05], [-.115, .042, .042, .04], [-.085, .062, .066, .026], [-.045, .073, .083, .014], [0, .08, .094, .004], [.045, .083, .099, -.004], [.08, .075, .089, -.006], [.106, .055, .064, -.006], [.12, .026, .034, -.006], [.125, .006, .008, -.006]];
  const corte = (T, h) => { let i = 0; while (i < T.length - 2 && h > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], u = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + u * (b[k] - v)); };
  // Perfil de cada tramo: [parte del hueso, grosor, desvío hacia delante]
  const MUSLO = [[0, .098, 0], [.25, .094, .008], [.55, .078, .01], [.8, .06, .004], [1, .056, 0]], MALLA = [[0, .102, 0], [.25, .098, .008], [.48, .086, .01]], PIERNA = [[0, .055, 0], [.22, .059, -.016], [.42, .053, -.014], [.7, .037, -.003], [1, .031, 0]];
  const BRAZO = [[0, .051, 0], [.2, .052, 0], [.5, .046, .004], [.8, .038, 0], [1, .036, 0]], ANTE = [[0, .037, 0], [.25, .04, 0], [.65, .031, 0], [1, .025, 0]];

  // B: articulaciones de Relevo.cuerpo. P: del cuerpo al mundo. cam: la cámara vista desde el cuerpo [adelante, arriba, derecha]
  function dibuja(g, B, P, C, cam, eq, lado) {
    const E = EQUIPOS[eq] || EQUIPOS.ESP, ojo = p => C.ojo(P(p)), xy = p => C.pon(ojo(p)), esc = p => C.f / ojo(p)[2], tam = esc([0, 1.2, 0]), fino = tam > 45, borde = Math.max(.7, Math.min(2.4, tam * .011)); // tam: puntos por metro
    let contorno = false; const TINTA = 'rgb(33,20,16)';
    const cono = (a, b, ra, rb, col) => { // tramo redondo que se afina
      const A = xy(a), D = xy(b), x = contorno ? borde : 0, r1 = ra * esc(a) + x, r2 = rb * esc(b) + x, an = Math.atan2(D[1] - A[1], D[0] - A[0]);
      g.fillStyle = contorno ? TINTA : col; g.beginPath(); g.arc(A[0], A[1], r1, an + PI / 2, an - PI / 2); g.arc(D[0], D[1], r2, an - PI / 2, an + PI / 2); g.fill();
    };
    const tramo = (a, b, perfil, col) => {
      const n = [a[1] - b[1], b[0] - a[0]], l = Math.hypot(...n) || 1, sg = 1, en = ([t, , o]) => [a[0] + t * (b[0] - a[0]) + sg * o * n[0] / l, a[1] + t * (b[1] - a[1]) + sg * o * n[1] / l, a[2] + t * (b[2] - a[2])];
      let tinte = col;
      if (fino && !contorno) { // luz de arriba a la izquierda, atravesada al hueso
        const A = xy(a), D = xy(b), dx = D[0] - A[0], dy = D[1] - A[1], L = Math.hypot(dx, dy); let nx = -.6, ny = -.8; if (L > 6) { nx = -dy / L; ny = dx / L; if (nx * -.7 + ny * -.7 < 0) { nx = -nx; ny = -ny; } }
        const mx = (A[0] + D[0]) / 2, my = (A[1] + D[1]) / 2, r = perfil[0][1] * esc(a); tinte = g.createLinearGradient(mx + nx * r, my + ny * r, mx - nx * r, my - ny * r); tinte.addColorStop(0, luz(col, .13)); tinte.addColorStop(.45, col); tinte.addColorStop(1, oscuro(col, .74));
      }
      for (let i = 0; i < perfil.length - 1; i++) cono(en(perfil[i]), en(perfil[i + 1]), perfil[i][1], perfil[i + 1][1], tinte);
    };
    // Cuerpo hecho de cortes ovalados; las zonas se pintan sobre su superficie. Ángulo: 0 su derecha, 90° delante
    const solido = (T, base, eje, giro) => {
      const marco = h => { const c = corte(T, h), t = giro(h), s = [Math.sin(t), 0, Math.cos(t)], f = [Math.cos(t), 0, -Math.sin(t)], o = [0, 1, 2].map(i => base[i] + eje[i] * h + f[i] * c[3]), v = [0, 1, 2].map(i => cam[i] - o[i]), k = (a, b) => a[0] * b[0] + a[2] * b[2]; return { c, s, f, o, m: Math.atan2(k(v, f) / c[2], k(v, s) / c[1]) }; };
      const pt = (h, a, K = marco(h)) => [0, 1, 2].map(i => K.o[i] + K.c[1] * Math.cos(a) * K.s[i] + K.c[2] * Math.sin(a) * K.f[i]);
      const camino = (h0, h1, fn, N = 14) => { // fn(h) → [ángulo central, medio ancho] o nada si da toda la vuelta
        const I = [], D = []; for (let i = 0; i <= N; i++) {
          const h = h0 + (h1 - h0) * i / N, K = marco(h); let a = K.m - PI / 2, b = K.m + PI / 2;
          const [c, w] = fn ? fn(h) : [0, PI]; if (w < PI) { if (w <= 0) { const z = Math.max(a, Math.min(b, c + 2 * PI * Math.round((K.m - c) / 2 / PI))); a = b = z; } else { const z = c + 2 * PI * Math.round((K.m - c) / 2 / PI); const na = Math.max(a, z - w), nb = Math.min(b, z + w); if (na > nb) a = b = z > K.m ? b : a; else { a = na; b = nb; } } }
          I.push(xy(pt(h, a, K))); D.push(xy(pt(h, b, K)));
        }
        g.beginPath(); [...I, ...D.reverse()].forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
      };
      return { marco, pt, zona(h0, h1, col, fn) { if (contorno) return; camino(h0, h1, fn); g.fillStyle = col; g.fill(); },
        base(col) { camino(T[0][0], T[T.length - 1][0], null, 26); g.lineJoin = 'round'; if (contorno) { g.fillStyle = g.strokeStyle = TINTA; g.lineWidth = 2 * borde; g.stroke(); } else g.fillStyle = col; g.fill(); },
        sombra() { if (contorno || !fino) return; const K = marco(T[Math.floor(T.length / 2)][0]), w = Math.max(...T.map(t => t[1])), p = xy(pt(K.c[0], K.m, K)), r = w * 1.05 * esc(K.o), q = g.createLinearGradient(p[0] - r, p[1] - r * .5, p[0] + r, p[1] + r * .5); q.addColorStop(0, 'rgba(255,255,255,.13)'); q.addColorStop(.4, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(20,8,10,.3)'); camino(T[0][0], T[T.length - 1][0], null, 26); g.fillStyle = q; g.fill(); },
        mira(h, a) { const K = marco(h), v = [0, 1, 2].map(i => cam[i] - K.o[i]), l = Math.hypot(v[0], v[2]); const n = [0, 2].map(i => Math.cos(a) * K.s[i] + Math.sin(a) * K.f[i]); return (n[0] * v[0] + n[1] * v[2]) / l; } };
    };
    const suma = (a, b) => a.map((v, i) => v + b[i]), hz = (...p) => p.reduce((s, x) => s + ojo(x)[2], 0) / p.length;
    const eje = [Math.sin(B.inc), Math.cos(B.inc), 0], giro = h => B.giro * (Math.max(0, Math.min(1, (h - .02) / .4)) * 1.5 - .5), piezas = [], mete = (k, fn) => piezas.push([k, fn]);
    for (const n of ['D', 'I']) {
      const o = n === 'D' ? 'I' : 'D', L = lado && ojo(B['cad' + n])[2] > ojo(B['cad' + o])[2], piel = L ? PIEL2 : PIEL, pan = L ? oscuro(E.pan) : E.pan, det = L ? oscuro(E.det) : E.det;
      const [cad, rod, tob, pun, hom, cod, man] = ['cad', 'rod', 'tob', 'pun', 'hom', 'cod', 'man'].map(k => B[k + n]);
      let d = [pun[0] - tob[0], pun[1] - tob[1] + .05]; const l = Math.hypot(...d); d = d.map(v => v / l); const ab = [d[1], -d[0]], pie = (a, b) => [tob[0] + d[0] * a + ab[0] * b, tob[1] + d[1] * a + ab[1] * b, tob[2]];
      mete(hz(tob, pun), () => { const z = L ? '#c9c4bf' : '#fbfaf7'; cono(pie(-.045, .045), pie(.17, .055), .032, .024, z); cono(pie(-.012, .01), pie(.09, .042), .036, .03, z); if (fino) cono(pie(-.05, .068), pie(.175, .07), .011, .01, det); });
      mete(hz(rod, tob), () => tramo(rod, tob, PIERNA, piel));
      mete(hz(cad, rod), () => { tramo(cad, rod, MUSLO, piel); tramo(cad, rod, MALLA, pan); });
      mete(hz(hom, cod), () => tramo(hom, cod, BRAZO, piel));
      mete(hz(cod, man), () => {
        tramo(cod, man, ANTE, piel); const w = [man[0] - cod[0], man[1] - cod[1], man[2] - cod[2]].map(v => v / .27), m = suma(man, w.map(v => v * .035));
        if (n === 'D') cono(suma(m, [-.055, -.05, 0]), suma(m, [.15, .135, 0]), .019, .019, '#ffe14d'); // testigo
        cono(man, m, .03, .037, piel); if (fino && !contorno) for (let i = 0; i < 4; i++) { const t = (i - 1.5) * .017; cono(suma(m, [.012 + t * .7, .02 + t, .01]), suma(m, [.03 + t * .7, .004 + t, .01]), .0095, .009, i % 2 ? oscuro(piel, .9) : piel); }
      });
    }
    const T = solido(TRONCO, B.cadera, eje, giro), DEL = PI / 2, ATR = -PI / 2;
    mete(hz(B.homD, B.homI, B.cadD, B.cadI), () => {
      cono(suma(B.cue, [-.005, -.03, 0]), suma(B.cab, [-.012, -.05, 0]), .05, .046, PIEL2);
      T.base(PIEL); T.zona(-.075, .085, E.pan); T.zona(.075, .53, E.cam);
      if (E.dis === 'lados') { for (const c of [0, PI]) T.zona(.075, .43, E.det, h => [c, .36 + .16 * Math.cos((h - .075) / .355 * PI * 2)]); }
      if (E.dis === 'pecho') { T.zona(.2, .235, E.det); T.zona(.165, .2, E.dt2); }
      T.zona(.062, .085, E.det);
      const sisa = h => h < .35 ? 0 : .72 * Math.sqrt(Math.min(1, (h - .35) / .13)), del = h => h < .4 ? 0 : .78 * Math.sqrt(Math.min(1, (h - .4) / .1)), atr = h => h < .45 ? 0 : .8 * Math.sqrt(Math.min(1, (h - .45) / .06)), rib = .07;
      for (const [c, f, h0] of [[0, sisa, .35], [PI, sisa, .35], [DEL, del, .4], [ATR, atr, .45]]) { T.zona(h0 - .012, .555, E.det, h => [c, f(h + .012) + (f(h + .012) ? rib : 0)]); T.zona(h0, .555, PIEL, h => [c, f(h)]); }
      if (!contorno) { // siglas en el pecho, pegadas a la camiseta
        const mira = T.mira(.3, DEL); if (mira > .3 && tam > 22) { const K = T.marco(.3), c = xy(T.pt(.3, DEL, K)), a = xy(suma(T.pt(.3, DEL, K), K.s.map(v => -v * .1))), b = xy(T.pt(.36, DEL)); g.save(); g.transform((a[0] - c[0]) / 100, (a[1] - c[1]) / 100, (c[0] - b[0]) / 60, (c[1] - b[1]) / 60, c[0], c[1]); g.font = '800 92px "Barlow Condensed",Barlow,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = E.let; g.fillText(eq in EQUIPOS ? eq : 'ESP', 0, 0, 190); g.restore(); }
      }
      T.sombra();
    });
    const H = solido(CABEZA, B.cab, [.03, 1, 0], () => 0);
    mete(hz(B.cab) - .1, () => {
      H.base(PIEL); if (contorno) return;
      H.zona(-.075, .125, PELO, h => [ATR, h < -.03 ? .9 + (h + .075) * 12 : PI]); // pelo y, encima, la cara hasta la frente
      H.zona(-.035, .084, PIEL, h => [DEL, h < .03 ? 1.42 - (h + .035) * 2 : 1.29 * Math.sqrt(Math.max(0, 1 - ((h - .03) / .054) ** 2))]);
      for (const a of [.12, PI - .12]) if (H.mira(0, a) > .12) { const p = H.pt(-.012, a - Math.sign(Math.cos(a)) * .3), r = esc(p); const q = xy(p); g.fillStyle = PIEL2; g.beginPath(); g.ellipse(q[0], q[1], Math.max(.5, .019 * r * Math.min(1, H.mira(0, a) + .35)), .029 * r, 0, 0, 7); g.fill(); g.fillStyle = PIEL; g.beginPath(); g.ellipse(q[0], q[1], .011 * r * H.mira(0, a), .019 * r, 0, 0, 7); g.fill(); }
      if (fino) {
        for (const s of [-1, 1]) { const a = DEL + s * .48, m = H.mira(.005, a); if (m < .12) continue; const p = xy(H.pt(.006, a)), r = esc(B.cab), e = Math.min(1, m + .1);
          g.fillStyle = '#fff'; g.beginPath(); g.ellipse(p[0], p[1], .0165 * r * e, .0092 * r, 0, 0, 7); g.fill(); const i = xy(H.pt(.006, DEL + s * .44)); g.fillStyle = '#20120d'; g.beginPath(); g.arc(i[0], i[1], .0078 * r * Math.max(.6, e), 0, 7); g.fill();
          g.strokeStyle = PELO; g.lineWidth = .0085 * r; g.lineCap = 'round'; const c = [.24, .48, .72].map((x, k) => xy(H.pt([.026, .033, .027][k], DEL + s * x))); g.beginPath(); g.moveTo(...c[0]); g.quadraticCurveTo(...c[1], ...c[2]); g.stroke(); }
        if (H.mira(0, DEL) > -.15) { const n0 = suma(H.pt(-.004, DEL), [-.006, 0, 0]), n1 = suma(H.pt(-.036, DEL), [.006, 0, 0]); cono(n0, n1, .008, .0145, H.mira(0, DEL) > .5 ? oscuro(PIEL, .9) : PIEL); const c = [-.38, 0, .38].map(x => xy(H.pt(x ? -.069 : -.078, DEL + x))); if (H.mira(0, DEL) > .1) { g.strokeStyle = '#5d2a20'; g.lineWidth = .009 * esc(B.cab); g.beginPath(); g.moveTo(...c[0]); g.quadraticCurveTo(...c[1], ...c[2]); g.stroke(); } }
      }
      H.sombra();
    });
    piezas.sort((a, b) => b[0] - a[0]); contorno = true; piezas.forEach(p => p[1]()); contorno = false; piezas.forEach(p => p[1]());
  }
  return { EQUIPOS, dibuja };
})();
if (typeof module !== 'undefined') module.exports = Corredor;
