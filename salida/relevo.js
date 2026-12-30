// Salida del relevo 4×100: el compañero llega corriendo y hay que arrancar cuando pasa por la marca.
// Mundo en metros. Tú estás en z = 0; la marca, en z = M; el compañero viene de z grande hacia ti.
// s = metros que el tronco del compañero ha pasado de la marca (negativo: aún no ha llegado).
const Relevo = (() => {
  const mide = (tMov, tCruce, v) => ({ ms: tMov - tCruce, cm: (tMov - tCruce) * v / 10 });
  const zancada = v => 2 * v / (3 + .14 * v); // dos pasos: a 10 m/s, 4,4 pasos por segundo
  const APOYO = .76; // lo que avanza el cuerpo con el pie en el suelo; así el pie no patina
  const VUELO = [[0, -.44, .15, .9], [.18, -.6, .42, 1.5], [.4, -.25, .62, 1.3], [.62, .25, .55, .6], [.8, .5, .36, .1], [.92, .46, .16, 0], [1, .32, .08, 0]];
  function tobillo(f, S) { // f: fase 0..1 desde que pisa
    const du = APOYO / S;
    if (f < du) { const u = f / du, w = Math.max(0, (u - .55) / .45); return [.32 - APOYO * u, .08 + .07 * w * w, .9 * w]; }
    const u = (f - du) / (1 - du); let i = 0; while (i < VUELO.length - 2 && u > VUELO[i + 1][0]) i++;
    const a = VUELO[i], b = VUELO[i + 1], p = VUELO[i - 1] || a, q = VUELO[i + 2] || b, h = b[0] - a[0], t = (u - a[0]) / h;
    return [1, 2, 3].map(k => { const ma = (b[k] - p[k]) / (b[0] - p[0]) * h, mb = (q[k] - a[k]) / (q[0] - a[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * ma + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * mb; });
  }
  // Articulaciones en [adelante, arriba, a su derecha], con el tronco en 0
  function cuerpo(recorrido, v, hombro = .18) {
    const S = zancada(v), fase = x => ((x % 1) + 1) % 1, fD = fase(recorrido / S), giro = .2 * Math.cos(2 * Math.PI * (fD + .5 - .84)), o = { S, giro, f: fD }; // giro: hombros, al revés que la cadera
    const cad = .9 + .02 * Math.cos(4 * Math.PI * fD + 1), inc = .1, tr = .46, L = .455; o.inc = inc; o.cadera = [0, cad, 0];
    for (const [n, f, l] of [['D', fD, 1], ['I', fase(fD + .5), -1]]) {
      const [ax, ay, pie] = tobillo(f, S), hx = 0, hy = cad, dx = ax - hx, dy = ay - hy, d = Math.min(Math.hypot(dx, dy), 2 * L - .004), g = Math.atan2(dy, dx), k = Math.acos(d / 2 / L);
      const kx = hx + L * Math.cos(g + k), ky = hy + L * Math.sin(g + k), tx = hx + d * Math.cos(g), ty = hy + d * Math.sin(g);
      o['cad' + n] = [hx, hy, .1 * l]; o['rod' + n] = [kx, ky, .09 * l]; o['tob' + n] = [tx, ty, .07 * l]; o['pun' + n] = [tx + .2 * Math.cos(pie), ty - .05 - .2 * Math.sin(pie) * .8, .08 * l];
      const th = .12 + .82 * Math.cos(2 * Math.PI * (f + .5 - .84)), fl = 1.6 + .25 * Math.cos(2 * Math.PI * (f + .5 - .84)), hbx = Math.sin(inc) * tr + hombro * l * Math.sin(giro), hby = cad + Math.cos(inc) * tr;
      const cx = hbx + .29 * Math.sin(th), cy = hby - .29 * Math.cos(th);
      o['hom' + n] = [hbx, hby, hombro * l]; o['cod' + n] = [cx, cy, (hombro + .055) * l]; o['man' + n] = [cx + .27 * Math.sin(th + fl), cy - .27 * Math.cos(th + fl), .15 * l];
    }
    o.cue = [Math.sin(inc) * (tr + .08), cad + Math.cos(inc) * (tr + .08), 0]; o.cab = [Math.sin(inc) * (tr + .1) + .035, cad + tr + .235, 0];
    return o;
  }

  // Quien espera el testigo, ya agachado y con los pies separados
  function espera(hombro = .18) {
    const cad = .8, inc = .42, tr = .46, L = .455, o = { S: 1, f: 0, giro: .12, inc, cadera: [0, cad, 0], sin: 1 }; // sin: aún no lleva testigo
    for (const [n, l, px, py, pie, th] of [['D', 1, -.34, .11, .55, .5], ['I', -1, .3, .08, 0, -.75]]) {
      const dy = py - cad, d = Math.min(Math.hypot(px, dy), 2 * L - .004), g = Math.atan2(dy, px), k = Math.acos(d / 2 / L), hx = Math.sin(inc) * tr + hombro * l * Math.sin(o.giro), hy = cad + Math.cos(inc) * tr, cx = hx + .29 * Math.sin(th), cy = hy - .29 * Math.cos(th);
      o['cad' + n] = [0, cad, .1 * l]; o['rod' + n] = [L * Math.cos(g + k), cad + L * Math.sin(g + k), .1 * l]; o['tob' + n] = [d * Math.cos(g), cad + d * Math.sin(g), .1 * l]; o['pun' + n] = [d * Math.cos(g) + .2 * Math.cos(pie), py - .05 - .16 * Math.sin(pie), .11 * l];
      o['hom' + n] = [hx, hy, hombro * l]; o['cod' + n] = [cx, cy, (hombro + .06) * l]; o['man' + n] = [cx + .27 * Math.sin(th + 1.2), cy - .27 * Math.cos(th + 1.2), .17 * l];
    }
    o.cue = [Math.sin(inc) * (tr + .08), cad + Math.cos(inc) * (tr + .08), 0]; o.cab = [Math.sin(inc) * (tr + .1) + .06, cad + Math.cos(inc) * tr + .23, 0];
    return o;
  }
  // t: segundos desde que arranca. Devuelve el cuerpo y lo que ha avanzado
  function arranque(t, hombro) {
    const E = espera(hombro); if (t <= 0) return [E, 0]; const v = 9 * (1 - Math.exp(-t / .9)), x = 9 * (t - .9 * (1 - Math.exp(-t / .9))), C = cuerpo(x, Math.max(3.5, v), hombro), u = Math.min(1, t / .3), w = u * u * (3 - 2 * u), m = (a, b) => a + (b - a) * w;
    return [Object.fromEntries(Object.keys(E).map(k => [k, Array.isArray(E[k]) ? E[k].map((q, i) => m(q, C[k][i])) : m(E[k], C[k])])), x];
  }
  // Los otros equipos de una salida. n: equipos en total. Cada uno con su calle, su marca, su velocidad y su momento: unos pasan antes que el tuyo y otros después
  function rivales(n, o, az) {
    const k = n - 1, l = o.lado === 'der' ? -1 : 1, calles = o.vista === 'lado' ? [1, 2, 3, 4].slice(0, k).map(i => -i * l) : [-1, 1, -2, 2].slice(0, k); // de lado, solo al otro lado: si no, taparían al tuyo
    const antes = az(0, 1) < .5 ? 0 : 1; return calles.map((c, i) => ({ c, v: o.v * az(.95, 1.05), m: Math.max(2.5, o.marca + az(-.8, .8)), dt: (i % 2 === antes ? -1 : 1) * az(.12, .7) }));
  }

  /* La pista de verdad: rectas de 84,39 m, calles de 1,22 m y radio 36,5 m. Tú vas por la calle 5. Se mide hacia atrás desde donde esperas, 20 m antes del centro de la zona.
     x: metros a tu derecha (hacia fuera de la pista); e: metros hacia atrás, medidos en tu calle. Los cambios 1 y 3 son en curva; el 2, en recta */
  const RECTA = 84.39, R0 = 36.5 + 1.22 * 4.5, r1 = c => 36.8 + 1.22 * (4 + c); // r1: radio con el que se mide cada calle
  const pista = cambio => {
    const largo = cambio === 1 ? (2 * Math.PI * 4.88 + 80) / r1(0) * R0 : cambio === 3 ? Math.PI * R0 - 35.61 / r1(0) * R0 : 80, k = cambio === 2 ? 0 : 1; // lo que queda por detrás hasta que acaba la curva (o la recta)
    const giro = e => k ? Math.min(e, largo) / R0 : Math.max(0, e - largo) / R0;
    const punto = (x, e) => { const g = giro(e), r = R0 + x, s = k ? Math.max(0, e - largo) : Math.min(e, largo), z0 = k ? 0 : s, q = k ? s : 0; return [-R0 + r * Math.cos(g) - q * Math.sin(g), z0 + r * Math.sin(g) + q * Math.cos(g)]; };
    // Dónde espera cada calle respecto a la tuya: las de fuera, más adelante
    const w = c => 1.22 * (4 + c), an = c => cambio === 1 ? (2 * Math.PI * w(c) + 80) / r1(c) : -35.61 / r1(c), sitio = c => k ? (an(0) - an(c)) * R0 : -Math.PI * 1.22 * c;
    return { curva: k, largo, giro, punto, sitio, en: (c, u) => sitio(c) + (k ? u * R0 / (R0 + 1.22 * c) : u) }; // en: a u metros por detrás de quien espera en la calle c
  };
  const LLANO = { curva: 0, giro: () => 0, punto: (x, e) => [x, e], sitio: () => 0, en: (c, u) => u }, PISTAS = { 1: pista(1), 2: pista(2), 3: pista(3) };
  const deCambio = o => o.vista === 'foto' || o.vista === 'cara' ? LLANO : PISTAS[o.cambio] || PISTAS[2];

  function camara(c, W, H) {
    const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    const F = [sy * cp, sp, cy * cp], R = [-cy, 0, sy], U = [-sy * sp, cp, -cy * sp], k = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    return { f: c.f, ojo: p => { const d = [p[0] - c.x, p[1] - c.y, p[2] - c.z]; return [k(d, R), k(d, U), k(d, F)]; }, pon: q => [W * (c.cx ?? .5) + c.f * q[0] / q[2], H * (c.cy ?? .5) - c.f * q[1] / q[2]] };
  }
  // «sitio»: lo que ves al girarte. «lado»: de pie junto a la marca. «foto»: de lado y sin perspectiva, para el resultado.
  function vista(o, W, H) {
    const l = o.lado === 'der' ? -1 : 1, M = o.marca, T = deCambio(o), hacia = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
    const abre = (p, f) => T.curva ? Math.min(.55 * Math.atan(W / 2 / f), Math.max(0, hacia(p, T.punto(0, M)) - hacia(p, T.punto(0, M + 32))) / 2) : 0; // en curva se mira algo hacia dentro, por donde llega
    if (o.vista === 'foto') { const f = o.ppm * 200; return { x: 200, y: 0, z: M - o.centro, yaw: -Math.PI / 2, pitch: 0, f, cx: W > H ? .68 : .5, cy: .77 }; }
    if (o.vista === 'cara') { const f = Math.min(1.9 * H, 2.6 * W), x = -.62, z = M - 1.35; return { x, y: 1.62, z, yaw: Math.atan2(-x, 1.35), pitch: 0, f, cy: .5 }; }
    if (o.vista === 'lado') { const f = Math.min(.555 * W, .95 * H), a = Math.atan(.34 * W / f), p = T.punto(3.3 * l, M); return { x: p[0], y: 1.5, z: p[1], yaw: Math.atan2(-l * Math.cos(a), Math.sin(a)) - T.giro(M), pitch: -.12, f, cy: .45 }; }
    if (o.vista === 'fuera') { const ad = -T.sitio(1), at = 3.4 + .9 * ad, f = Math.min((1.18 + .08 * ad) * W, .85 * H), y = 3.4 + .22 * ad, p = T.punto(-.75 * l, -at); return { x: p[0], y, z: p[1], yaw: T.curva ? hacia(p, [0, 0]) - .6 * Math.atan(W / 2 / f) : hacia(p, T.punto(0, M)), pitch: -Math.atan2(y - .7, at + .7 + .55 * M), f, cy: .5 }; } // ad: lo que se adelanta la calle de fuera; la cámara se aparta para que quepa
    // Sin zoom: la misma lente para cualquier marca, así lo que está más lejos se ve más lejos
    const p = [-.5 * l, 0], f = Math.min(2.2 * W, 1.15 * H); return { x: p[0], y: 1.55, z: 0, yaw: hacia(p, T.punto(0, M)) - abre(p, f), pitch: 0, f, cy: .36 };
  }
  // Dibuja la escena. o: {vista, cambio (1, 2 o 3), lado, marca, v, s, hay (si se ve el compañero), eq (selección), fig (rasgos), otros (los demás equipos: {c: calle, v, m: su marca, s, eq, fig, fig2})}
  function escena(g, W, H, o) {
    const T = deCambio(o), V = vista(o, W, H), C = camara(V, W, H), CERCA = .25, foto = o.vista === 'foto', fuera = o.vista === 'fuera', otros = foto || o.vista === 'cara' ? [] : o.otros || [];
    const poli = (ps, col) => {
      let q = ps.map(C.ojo); const r = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (a[2] >= CERCA) r.push(a); if ((a[2] >= CERCA) !== (b[2] >= CERCA)) { const t = (CERCA - a[2]) / (b[2] - a[2]); r.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), CERCA]); } });
      if (r.length < 3) return; g.fillStyle = col; g.beginPath(); r.map(C.pon).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.fill();
    };
    const suelo = (x0, x1, z0, z1, col) => { // sigue la curva a trozos, más cortos cerca
      const E = [z0]; if (T !== LLANO) for (let e = z0; e < z1 - 1;) { e += Math.max(1, Math.min(8, Math.abs(e) / 9)); if (e < z1) E.push(e); } E.push(z1);
      const l = x => E.map(e => { const p = T.punto(x, e); return [p[0], 0, p[1]]; }); poli([...l(x0), ...l(x1).reverse()], col);
    };
    g.fillStyle = '#d5e6ee'; g.fillRect(0, 0, W, H);
    const m = o.marca, lin = m - o.s, cal = i => -.61 + 1.22 * i;
    if (foto) { const y = C.pon(C.ojo([0, 0, m]))[1]; g.fillStyle = '#a93a26'; g.fillRect(0, y, W, H); g.fillStyle = '#fff'; g.fillRect(0, y + 26, W, 3); g.fillStyle = '#ffd43a'; const p = C.pon(C.ojo([0, 0, m])); const an = Math.max(5, .05 * o.ppm); g.fillRect(p[0] - an / 2, y, an, 26); }
    else {
      const far = 400, hz = C.pon(C.ojo([V.x + far * Math.sin(V.yaw), V.y, V.z + far * Math.cos(V.yaw)]))[1], b = .045 * C.f;
      g.fillStyle = '#6f8b97'; g.fillRect(0, hz - b, W, b + 1); g.fillStyle = '#5c7681'; for (let x = 0; x < W; x += b * 1.6) g.fillRect(x, hz - b * 1.25, b * .9, b * .3); g.fillStyle = '#5f8f4e'; g.fillRect(0, hz, W, H - hz);
      suelo(cal(-4), cal(5), -20, 180, '#a93a26'); suelo(cal(0), cal(1), -20, 180, '#b5452f');
      for (let i = -4; i <= 5; i++) suelo(cal(i) - .025, cal(i) + .025, -20, 180, '#fff');
      const cinta = (i, m, col) => { const e = T.en(i, m); if (o.vista === 'lado') return suelo(cal(i) + .03, cal(i + 1) - .03, e - .08, e + .08, col); const p = T.punto(i * 1.22, e), D = Math.hypot(p[0] - V.x, p[1] - V.z), g2 = Math.max(.08, 1.75 * D * D / (C.f * V.y)); suelo(cal(i) + .03, cal(i + 1) - .03, e - D + 1 / (1 / D + g2 / D / D), e - D + 1 / (1 / D - g2 / D / D), col); };
      for (const r of otros) cinta(r.c, r.m, '#e9e4df'); // las de los demás, blancas: la tuya es la única amarilla. La marca: cinta de 16 cm; de lejos, algo más ancha para que se vea (al menos 3,5 puntos)
      cinta(0, m, '#ffd43a');
    }
    const D = typeof Corredor !== 'undefined' ? Corredor : require('./corredor.js'), hom = fig => fig && fig.cuerpo === 'm' ? .158 : .18, L = [];
    const mete = (B, c, u, eq, fig, v = 0) => { const e = T.en(c, u), [x, z] = T.punto(c * 1.22, e), g = T.giro(e); L.push({ B, x, z, g, eq, fig, inc: g ? .0014 * v * v : 0, d: Math.hypot(x - V.x, z - V.z) }); }; // u: metros que le faltan hasta donde esperan; inc: se inclina hacia dentro en la curva
    if (o.hay) mete(cuerpo(o.s, o.v, hom(o.fig)), 0, lin, o.eq, o.fig, o.v);
    if (o.hay) for (const r of otros) mete(cuerpo(r.s, r.v, hom(r.fig)), r.c, r.m - r.s, r.eq, r.fig, r.v);
    if (fuera) { mete(espera(hom(o.yo)), 0, 0, o.eq, o.yo); for (const r of otros) { const [B, x] = arranque(o.hay ? r.s / r.v : 0, hom(r.fig2)); mete(B, r.c, -x, r.eq, r.fig2, x > 1 ? 6 : 0); } } // tú y quienes esperan al lado
    L.sort((a, b) => b.d - a.d); for (const q of L) uno(q);
    function uno(q) {
    const B = q.B, cg = Math.cos(q.g), sg = Math.sin(q.g), ci = Math.cos(q.inc), si = Math.sin(q.inc), P = ([a, u, d]) => { const f = d * ci - u * si, h = u * ci + d * si; return [q.x + f * cg + a * sg, h, q.z + f * sg - a * cg]; };
    const vx = V.x - q.x, vz = V.z - q.z, cf = vx * cg + vz * sg, cam = [vx * sg - vz * cg, V.y * ci - cf * si, cf * ci + V.y * si]; // la cámara vista desde el cuerpo
    if (Math.min(...Object.values(B).filter(Array.isArray).map(p => C.ojo(P(p))[2])) < CERCA) return;
    const e = C.ojo([q.x, 1, q.z]), an = C.f / e[2], px = C.pon(e)[0]; if (px < -an || px > W + an) return; // no cabe en la pantalla
    if (!foto) { // sombra justo debajo del tronco: señala el punto que cuenta
      const c = []; for (let i = 0; i < 24; i++) { const t = i / 24 * 2 * Math.PI; c.push([q.x + .3 * Math.cos(t), .002, q.z + .2 * Math.sin(t)]); } poli(c, 'rgba(31,21,18,.45)');
    }
    D.dibuja(g, B, P, C, cam, q.eq, foto || o.vista === 'lado', q.fig);
    }
  }
  // Foto del momento en que arrancaste: compañero, marca y distancia
  function foto(g, W, H, o) {
    const s = o.s, ancho = Math.abs(s) + 1.9, ppm = Math.min(W * (W > H ? .6 : 1) / ancho, H * (W > H ? .36 : .24)), centro = s / 2; // el compañero viene por la izquierda
    escena(g, W, H, { ...o, vista: 'foto', hay: true, ppm, centro });
    const C = camara(vista({ ...o, vista: 'foto', ppm, centro }, W, H), W, H), y0 = C.pon(C.ojo([0, 0, o.marca]))[1], xm = C.pon(C.ojo([0, 0, o.marca]))[0], xa = C.pon(C.ojo([0, 0, o.marca - s]))[0], yt = y0 - ppm * 1.95;
    g.lineWidth = 2; g.setLineDash([6, 5]); g.strokeStyle = '#1f1512'; for (const x of [xm, xa]) { g.beginPath(); g.moveTo(x, yt); g.lineTo(x, y0); g.stroke(); } g.setLineDash([]);
    const y = y0 + 44; g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(xm, y - 9); g.lineTo(xm, y + 9); g.moveTo(xa, y - 9); g.lineTo(xa, y + 9); g.moveTo(xm, y); g.lineTo(xa, y); g.stroke();
    g.font = '600 20px Barlow,system-ui,sans-serif'; g.textAlign = 'center'; const t = Math.round(Math.abs(s) * 100) + ' cm', w = g.measureText(t).width; g.fillText(t, Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, (xm + xa) / 2)), y + 28);
    return { xm, xa, ppm };
  }
  return { mide, zancada, tobillo, cuerpo, espera, arranque, rivales, pista: PISTAS, camara, vista, escena, foto, APOYO };
})();
if (typeof module !== 'undefined') module.exports = Relevo;
