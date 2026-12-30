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
  const PI = Math.PI;
  // Lo que se puede elegir. La primera opción de cada lista es la de salida (menos la piel).
  const RASGOS = {
    cuerpo: { h: 'Hombre', m: 'Mujer' },
    piel: { p1: ['Muy clara', '#f3cfb3'], p2: ['Clara', '#e2b08a'], p3: ['Morena clara', '#c98f63'], p4: ['Morena', '#a5683f'], p5: ['Oscura', '#7a4a2c'], p6: ['Muy oscura', '#50301f'] },
    pelo: { corto: 'Corto', rapado: 'Rapado', calvo: 'Sin pelo', rizado: 'Rizado', afro: 'Afro', media: 'Media melena', largo: 'Largo suelto', coleta: 'Coleta', mono: 'Moño', trenzas: 'Dos trenzas', rastas: 'Rastas' },
    color: { negro: ['Negro', '#1d1310'], castano: ['Castaño', '#4d2c1a'], claro: ['Castaño claro', '#86572f'], rubio: ['Rubio', '#d9ab4e'], platino: ['Rubio muy claro', '#eedba6'], rojo: ['Pelirrojo', '#a8431c'], gris: ['Canoso', '#a5a3a0'], rosa: ['Rosa', '#e0559b'], azul: ['Azul', '#2f6fd0'] },
    ojos: { marron: ['Marrones', '#4a2a16'], miel: ['Miel', '#9a6a24'], verde: ['Verdes', '#4b7d48'], azul: ['Azules', '#3f7fb8'], gris: ['Grises', '#7d8a92'] },
    cara: { media: 'Ovalada', fina: 'Fina', ancha: 'Ancha' },
    nariz: { media: 'Mediana', fina: 'Fina', ancha: 'Ancha' },
    barba: { no: 'Sin barba', dias: 'De tres días', perilla: 'Perilla', completa: 'Barba completa' },
    extra: { no: 'Nada', cinta: 'Cinta en el pelo', gafas: 'Gafas de sol' }
  };
  const DE_SALIDA = { cuerpo: 'h', piel: 'p4', pelo: 'corto', color: 'negro', ojos: 'marron', cara: 'media', nariz: 'media', barba: 'no', extra: 'no' };
  const figura = f => Object.fromEntries(Object.keys(RASGOS).map(k => [k, f && Object.hasOwn(RASGOS[k], f[k]) ? f[k] : DE_SALIDA[k]]));
  const mezcla = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const oscuro = (c, k = .74) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const luz = (c, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');
  // Altura sobre la cadera, medio ancho, medio fondo y adelanto de cada corte
  const TRONCO = [[-.075, .1, .085, 0], [-.05, .142, .112, -.008], [0, .153, .118, -.012], [.07, .143, .1, 0], [.14, .13, .092, .004], [.22, .14, .1, .006], [.31, .162, .114, .01], [.39, .177, .114, .008], [.45, .178, .096, 0], [.49, .158, .078, -.006], [.525, .105, .062, -.01], [.555, .06, .054, -.006]];
  const CABEZA = [[-.128, .022, .022, .05], [-.115, .042, .042, .04], [-.085, .062, .066, .026], [-.045, .073, .083, .014], [0, .08, .094, .004], [.045, .083, .099, -.004], [.08, .075, .089, -.006], [.106, .055, .064, -.006], [.12, .026, .034, -.006], [.125, .006, .008, -.006]];
  const TRONCA = [[-.075, .108, .09, -.004], [-.05, .152, .118, -.014], [0, .16, .122, -.016], [.07, .14, .098, 0], [.14, .117, .085, .004], [.22, .126, .094, .008], [.275, .142, .114, .02], [.32, .15, .118, .022], [.38, .156, .1, .012], [.45, .156, .084, 0], [.49, .136, .07, -.006], [.525, .088, .056, -.01], [.555, .05, .047, -.006]]; // mujer
  const corte = (T, h) => { let i = 0; while (i < T.length - 2 && h > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], u = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + u * (b[k] - v)); };
  // Perfil de cada tramo: [parte del hueso, grosor, desvío hacia delante]
  const MUSLO = [[0, .098, 0], [.25, .094, .008], [.55, .078, .01], [.8, .06, .004], [1, .056, 0]], MALLA = [[0, .102, 0], [.25, .098, .008], [.48, .086, .01]], PIERNA = [[0, .055, 0], [.22, .059, -.016], [.42, .053, -.014], [.7, .037, -.003], [1, .031, 0]];
  const BRAZO = [[0, .051, 0], [.2, .052, 0], [.5, .046, .004], [.8, .038, 0], [1, .036, 0]], ANTE = [[0, .037, 0], [.25, .04, 0], [.65, .031, 0], [1, .025, 0]];

  // B: articulaciones de Relevo.cuerpo. P: del cuerpo al mundo. cam: la cámara vista desde el cuerpo [adelante, arriba, derecha]
  function dibuja(g, B, P, C, cam, eq, lado, fig) {
    const Y = figura(fig), M = Y.cuerpo === 'm', PIEL = RASGOS.piel[Y.piel][1], PIEL2 = oscuro(PIEL, .8), PELO = RASGOS.color[Y.color][1], GR = M ? .88 : 1; // GR: grosor de brazos y piernas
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
      for (let i = 0; i < perfil.length - 1; i++) cono(en(perfil[i]), en(perfil[i + 1]), perfil[i][1] * GR, perfil[i + 1][1] * GR, tinte);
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
        if (n === 'D' && !B.sin) cono(suma(m, [-.055, -.05, 0]), suma(m, [.15, .135, 0]), .019, .019, '#ffe14d'); // testigo
        cono(man, m, .03, .037, piel); if (fino && !contorno) for (let i = 0; i < 4; i++) { const t = (i - 1.5) * .017; cono(suma(m, [.012 + t * .7, .02 + t, .01]), suma(m, [.03 + t * .7, .004 + t, .01]), .0095, .009, i % 2 ? oscuro(piel, .9) : piel); }
      });
    }
    const T = solido(M ? TRONCA : TRONCO, B.cadera, eje, giro), DEL = PI / 2, ATR = -PI / 2;
    mete(hz(B.homD, B.homI, B.cadD, B.cadI), () => {
      cono(suma(B.cue, [-.005, -.03, 0]), suma(B.cab, [-.012, -.05, 0]), .05 * GR, .046 * GR, PIEL2);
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
    // Cabeza: la forma de la cara cambia por debajo de las cejas
    const an = { fina: .9, media: 1, ancha: 1.12 }[Y.cara] * (M ? .95 : 1), CAB = CABEZA.map(([h, a, b, f]) => [h, a * (h < .045 ? an : 1 + (an - 1) * .4), b, f]), H = solido(CAB, B.cab, [.03, 1, 0], () => 0), f0 = 2 * PI * B.f;
    const bulto = { corto: 1.05, rizado: 1.17, afro: 1.62, media: 1.14, largo: 1.12, coleta: 1.04, mono: 1.04, trenzas: 1.05, rastas: 1.12 }[Y.pelo], cae = Y.pelo === 'media' || Y.pelo === 'largo' || Y.pelo === 'rastas', bajo = Y.pelo === 'media' ? -.125 : cae ? -.1 : -.065;
    const globo = Array.from({ length: 17 }, (_, i) => { const t = -Math.cos(i / 16 * PI), q = Math.sqrt(Math.max(.004, 1 - t * t)); return [.05 + .145 * t, .148 * q, .148 * q, -.026]; });
    const G = bulto && solido(Y.pelo === 'afro' ? globo : CAB.filter(c => c[0] > bajo - .001).map(([h, a, b, f]) => { const c = cae && h < 0 ? [.09, .092, -.022] : [a, b, f]; return [h > .06 ? h + (bulto - 1) * .11 : h, c[0] * bulto, c[1] * bulto, c[2] - (bulto - 1) * .04]; }), B.cab, [.03, 1, 0], () => 0);
    const de = (a, u, d) => [B.cab[0] + a, B.cab[1] + u, d], cadena = (ps, rs, col) => { for (let i = 0; i < ps.length - 1; i++) cono(ps[i], ps[i + 1], rs[i], rs[i + 1], Array.isArray(col) ? col[i % 2] : col); };
    const vai = (k, x = 0) => Math.sin(f0 + x) * k, bote = k => Math.cos(2 * f0) * k; // el pelo se mueve con la zancada
    const zTr = hz(B.homD, B.homI, B.cadD, B.cadI), detras = lado ? zTr - .02 : zTr + .05;
    if (Y.pelo === 'largo') mete(detras, () => { for (const [d, k] of [[-.07, 0], [.07, 1], [0, 2]]) cadena([de(-.06, .02, d * .8), de(-.1, -.1, d * 1.15 + vai(.012, k)), de(-.15, -.21 + bote(.01), d * 1.3 + vai(.03, k)), de(-.21, -.31 + bote(.025), d * 1.1 + vai(.05, k))], [.06, .06, .05, .014], PELO); });
    if (Y.pelo === 'rastas') mete(detras, () => { for (let i = 0; i < 9; i++) { const d = (i - 4) * .025; cadena([de(-.05, .02, d * .8), de(-.1, -.09, d * 1.2 + vai(.01, i)), de(-.14, -.17 + bote(.012), d * 1.35 + vai(.022, i * .7)), de(-.19, -.25 - (i % 3) * .012 + bote(.022), d * 1.4 + vai(.035, i * .7))], [.018, .017, .016, .012], i % 2 ? PELO : luz(PELO, .12)); } });
    if (Y.pelo === 'coleta') mete(lado ? detras : hz(B.cab) + .1, () => { cadena([de(-.095, .055, 0), de(-.16, .045 + bote(.012), vai(.03)), de(-.21, -.03 + bote(.03), vai(.075)), de(-.235, -.13 + bote(.045), vai(.115)), de(-.24, -.2 + bote(.05), vai(.14))], [.026, .038, .037, .026, .008], PELO); cono(de(-.1, .056, 0), de(-.115, .055, 0), .029, .029, E.det); });
    if (Y.pelo === 'mono') mete(hz(B.cab) + .02, () => { cono(de(-.075, .115, 0), de(-.082, .125, 0), .047, .044, PELO); });
    if (Y.pelo === 'trenzas') for (const l of [-1, 1]) mete(lado ? detras : zTr + .05, () => { const p = []; for (let i = 0; i < 9; i++) { const t = i / 8; p.push(de(-.045 - .1 * t, -.05 - .26 * t + bote(.03 * t), l * (.07 + .055 * t) + vai(.05 * t, l))); } cadena(p, [.024, .023, .023, .022, .021, .02, .019, .016, .014], [PELO, luz(PELO, .13)]); cono(p[7], p[8], .019, .015, E.det); });
    mete(hz(B.cab) - .1, () => {
      const orejas = () => { for (const a of [.12, PI - .12]) if (H.mira(0, a) > .12) { const p = H.pt(-.012, a - Math.sign(Math.cos(a)) * .3), r = esc(p), q = xy(p), m = H.mira(0, a); g.fillStyle = PIEL2; g.beginPath(); g.ellipse(q[0], q[1], Math.max(.5, .019 * r * Math.min(1, m + .35)), .029 * r, 0, 0, 7); g.fill(); g.fillStyle = PIEL; g.beginPath(); g.ellipse(q[0], q[1], .011 * r * m, .019 * r, 0, 0, 7); g.fill(); } };
      const rizos = () => { for (const [h, n] of [[.0, 7], [.045, 9], [.085, 9], [.118, 6]]) for (let i = 0; i < n; i++) { const a = -PI / 2 + (i / (n - 1) - .5) * 2 * (h < .02 ? 1.45 : h < .06 ? 1.95 : PI); if (H.mira(h, a) < -.35) continue; const p = H.pt(h, a); cono(p, suma(p, [0, .012, 0]), .03, .027, (i + (h > .05)) % 2 ? PELO : luz(PELO, .1)); } };
      H.base(PIEL);
      if (G) G.base(PELO); if (Y.pelo === 'rizado') rizos();
      if (contorno) return;
      if (Y.pelo === 'rapado') H.zona(-.06, .125, mezcla(PIEL, PELO, .62), h => [ATR, h < -.03 ? 1 + (h + .06) * 14 : PI]);
      // La cara, encima del pelo, hasta la frente
      const fr = Y.pelo === 'rizado' ? .066 : Y.pelo === 'media' || Y.pelo === 'largo' ? .074 : .084, an2 = cae ? 1.12 : 1.42;
      if (Y.pelo !== 'calvo') H.zona(cae ? -.128 : -.066, fr, PIEL, h => [DEL, h < .03 ? (cae ? an2 : an2 - (h + .035) * 2) : (an2 - .13) * Math.sqrt(Math.max(0, 1 - ((h - .03) / (fr - .03)) ** 2))]);
      if (!cae && Y.pelo !== 'afro') orejas();
      if (Y.barba !== 'no') { const col = Y.barba === 'dias' ? mezcla(PIEL, PELO, .32) : mezcla(PIEL, PELO, .9), pe = Y.barba === 'perilla';
        H.zona(-.128, pe ? -.052 : -.03, col, h => [DEL, pe ? (h < -.09 ? 1.2 : .5) : h < -.056 ? 1.55 : 1.55 * Math.max(0, 1 - (h + .056) / .05)]); // mejillas y bigote
        if (!pe) for (const s of [-1, 1]) H.zona(-.06, .01, col, h => [DEL + s * 1.22, .2]);
        if (!pe) H.zona(-.05, -.012, PIEL, h => [DEL, 1.02 * Math.sqrt(Math.max(0, (h + .05) / .038))]); }
      if (fino) {
        const r = esc(B.cab), fz = H.mira(0, DEL), iris = RASGOS.ojos[Y.ojos][1], ceja = Y.pelo === 'calvo' ? oscuro(PIEL, .5) : ['platino', 'rubio', 'rosa', 'azul'].includes(Y.color) ? mezcla(oscuro(PIEL, .55), PELO, .3) : mezcla(PELO, PIEL, .12);
        const linea = (ps, col, w) => { const c = ps.map(([h, a]) => xy(H.pt(h, a))); g.strokeStyle = col; g.lineWidth = w * r; g.lineCap = 'round'; g.beginPath(); g.moveTo(...c[0]); g.quadraticCurveTo(...c[1], ...c[2]); g.stroke(); };
        for (const s of [-1, 1]) { const a = DEL + s * .48, m = H.mira(.005, a); if (m < .12) continue; const p = xy(H.pt(.006, a)), e = Math.min(1, m + .1), alto = M ? .0105 : .0092;
          g.fillStyle = '#fff'; g.beginPath(); g.ellipse(p[0], p[1], .0168 * r * e, alto * r, 0, 0, 7); g.fill();
          const i = xy(H.pt(.006, DEL + s * .45)); g.fillStyle = iris; g.beginPath(); g.arc(i[0], i[1], .0086 * r * Math.max(.6, e), 0, 7); g.fill(); g.fillStyle = '#120a07'; g.beginPath(); g.arc(i[0], i[1], .0042 * r * Math.max(.6, e), 0, 7); g.fill();
          linea([[.008, DEL + s * .27], [.024, DEL + s * .48], [M ? .013 : .009, DEL + s * (M ? .74 : .69)]], '#1a0f0b', M ? .0052 : .0032);
          linea([[.027, DEL + s * .22], [.036, DEL + s * .5], [.027, DEL + s * .76]], ceja, M ? .0062 : .0088); }
        if (fz > -.15) {
          const an = { fina: .0105, media: .0142, ancha: .019 }[Y.nariz] * (M ? .92 : 1), punta = suma(H.pt(-.034, DEL), [.005, 0, 0]);
          cono(suma(H.pt(-.002, DEL), [-.006, 0, 0]), punta, .007, an, fz > .5 ? oscuro(PIEL, .92) : PIEL);
          if (fz > .3) for (const s of [-1, 1]) { const q = xy(suma(H.pt(-.041, DEL), [.006, 0, s * an * .5])); g.fillStyle = oscuro(PIEL, .5); g.beginPath(); g.ellipse(q[0], q[1], an * .24 * r, .0026 * r, 0, 0, 7); g.fill(); }
          if (fz > .1) { const lab = mezcla(PIEL, '#a8323a', M ? .5 : .3); linea([[-.072, DEL - .34], [-.081, DEL], [-.072, DEL + .34]], lab, M ? .0125 : .0095); linea([[-.069, DEL - .38], [-.078, DEL], [-.069, DEL + .38]], oscuro(PIEL, .42), .0032); }
        }
      }
      if (Y.extra === 'gafas') { H.zona(.004, .016, '#17181c', () => [DEL, 1.5]); H.zona(-.016, .025, '#17181c', h => [DEL, .98 - 14 * Math.abs(h - .008) ** 1.2 * 2]); if (fino) H.zona(.008, .019, '#5c86a8', () => [DEL - .5, .28]); }
      if (Y.extra === 'cinta') H.zona(.046, .066, E.det === PIEL ? '#fff' : E.det, () => bulto > 1.1 ? [DEL, 1.3] : [DEL, PI]);
      H.sombra();
    });
    piezas.sort((a, b) => b[0] - a[0]); contorno = true; piezas.forEach(p => p[1]()); contorno = false; piezas.forEach(p => p[1]());
  }
  return { EQUIPOS, RASGOS, DE_SALIDA, figura, dibuja };
})();
if (typeof module !== 'undefined') module.exports = Corredor;
