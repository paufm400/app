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

  function camara(c, W, H) {
    const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    const F = [sy * cp, sp, cy * cp], R = [-cy, 0, sy], U = [-sy * sp, cp, -cy * sp], k = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    return { f: c.f, ojo: p => { const d = [p[0] - c.x, p[1] - c.y, p[2] - c.z]; return [k(d, R), k(d, U), k(d, F)]; }, pon: q => [W * (c.cx ?? .5) + c.f * q[0] / q[2], H * (c.cy ?? .5) - c.f * q[1] / q[2]] };
  }
  // «sitio»: lo que ves al girarte. «lado»: de pie junto a la marca. «foto»: de lado y sin perspectiva, para el resultado.
  function vista(o, W, H) {
    const l = o.lado === 'der' ? -1 : 1, M = o.marca;
    if (o.vista === 'foto') { const f = o.ppm * 200; return { x: 200, y: 0, z: M - o.centro, yaw: -Math.PI / 2, pitch: 0, f, cx: W > H ? .68 : .5, cy: .77 }; }
    if (o.vista === 'cara') { const f = Math.min(1.9 * H, 2.6 * W), x = -.62, z = M - 1.35; return { x, y: 1.62, z, yaw: Math.atan2(-x, 1.35), pitch: 0, f, cy: .5 }; }
    if (o.vista === 'lado') { const f = Math.min(.555 * W, .95 * H), a = Math.atan(.34 * W / f); return { x: 3.3 * l, y: 1.5, z: M, yaw: Math.atan2(-l * Math.cos(a), Math.sin(a)), pitch: -.12, f, cy: .45 }; }
    if (o.vista === 'fuera') { const f = Math.min(1.2 * W, .8 * H), x = -.75 * l, y = 3.5, z = -3.7; return { x, y, z, yaw: Math.atan2(-x, M - z), pitch: -Math.atan2(y - .7, 4.4 + .55 * M), f, cy: .5 }; }
    // Sin zoom: la misma lente para cualquier marca, así lo que está más lejos se ve más lejos
    const x = -.5 * l; return { x, y: 1.55, z: 0, yaw: Math.atan2(-x, M), pitch: 0, f: Math.min(2.2 * W, 1.15 * H), cy: .36 };
  }
  // Dibuja la escena. o: {vista, lado, marca, v, s, hay (si se ve el compañero), eq (selección), fig (rasgos), otros (los demás equipos: {c: calle, v, m: su marca, s, eq, fig, fig2})}
  function escena(g, W, H, o) {
    const V = vista(o, W, H), C = camara(V, W, H), CERCA = .25, foto = o.vista === 'foto', fuera = o.vista === 'fuera', otros = foto || o.vista === 'cara' ? [] : o.otros || [];
    const poli = (ps, col) => {
      let q = ps.map(C.ojo); const r = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (a[2] >= CERCA) r.push(a); if ((a[2] >= CERCA) !== (b[2] >= CERCA)) { const t = (CERCA - a[2]) / (b[2] - a[2]); r.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), CERCA]); } });
      if (r.length < 3) return; g.fillStyle = col; g.beginPath(); r.map(C.pon).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.fill();
    };
    const suelo = (x0, x1, z0, z1, col) => poli([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], col);
    g.fillStyle = '#d5e6ee'; g.fillRect(0, 0, W, H);
    const m = o.marca, lin = m - o.s, cal = i => -.61 + 1.22 * i;
    if (foto) { const y = C.pon(C.ojo([0, 0, m]))[1]; g.fillStyle = '#a93a26'; g.fillRect(0, y, W, H); g.fillStyle = '#fff'; g.fillRect(0, y + 26, W, 3); g.fillStyle = '#ffd43a'; const p = C.pon(C.ojo([0, 0, m])); const an = Math.max(5, .05 * o.ppm); g.fillRect(p[0] - an / 2, y, an, 26); }
    else {
      const far = 400, hz = o.vista === 'lado' ? C.pon(C.ojo([0, 1.5, m + far]))[1] : C.pon(C.ojo([V.x, V.y, far]))[1], b = .045 * C.f;
      g.fillStyle = '#6f8b97'; g.fillRect(0, hz - b, W, b + 1); g.fillStyle = '#5c7681'; for (let x = 0; x < W; x += b * 1.6) g.fillRect(x, hz - b * 1.25, b * .9, b * .3); g.fillStyle = '#5f8f4e'; g.fillRect(0, hz, W, H - hz);
      suelo(cal(-4), cal(5), -20, 180, '#a93a26'); suelo(cal(0), cal(1), -20, 180, '#b5452f');
      for (let i = -4; i <= 5; i++) suelo(cal(i) - .025, cal(i) + .025, -20, 180, '#fff');
      const cinta = (i, m, col) => { if (o.vista === 'lado') return suelo(cal(i) + .03, cal(i + 1) - .03, m - .08, m + .08, col); const D = m - V.z, g2 = Math.max(.08, 1.75 * D * D / (C.f * V.y)); suelo(cal(i) + .03, cal(i + 1) - .03, V.z + 1 / (1 / D + g2 / D / D), V.z + 1 / (1 / D - g2 / D / D), col); };
      for (const r of otros) cinta(r.c, r.m, '#e9e4df'); // las de los demás, blancas: la tuya es la única amarilla. La marca: cinta de 16 cm; de lejos, algo más ancha para que se vea (al menos 3,5 puntos)
      cinta(0, m, '#ffd43a');
    }
    const D = typeof Corredor !== 'undefined' ? Corredor : require('./corredor.js'), hom = fig => fig && fig.cuerpo === 'm' ? .158 : .18, L = [];
    const mete = (B, x, z, eq, fig) => L.push({ B, x, z, eq, fig, d: Math.hypot(x - V.x, z - V.z) });
    if (o.hay) mete(cuerpo(o.s, o.v, hom(o.fig)), 0, lin, o.eq, o.fig);
    if (o.hay) for (const r of otros) mete(cuerpo(r.s, r.v, hom(r.fig)), r.c * 1.22, r.m - r.s, r.eq, r.fig);
    if (fuera) { mete(espera(hom(o.yo)), 0, 0, o.eq, o.yo); for (const r of otros) { const [B, x] = arranque(o.hay ? r.s / r.v : 0, hom(r.fig2)); mete(B, r.c * 1.22, -x, r.eq, r.fig2); } } // tú y quienes esperan al lado
    L.sort((a, b) => b.d - a.d); for (const q of L) uno(q);
    function uno(q) {
    const B = q.B, P = ([a, u, d]) => [q.x + d, u, q.z - a];
    if (Math.min(...Object.values(B).filter(Array.isArray).map(p => C.ojo(P(p))[2])) < CERCA) return;
    const e = C.ojo([q.x, 1, q.z]), an = C.f / e[2], px = C.pon(e)[0]; if (px < -an || px > W + an) return; // no cabe en la pantalla
    if (!foto) { // sombra justo debajo del tronco: señala el punto que cuenta
      const c = []; for (let i = 0; i < 24; i++) { const t = i / 24 * 2 * Math.PI; c.push([q.x + .3 * Math.cos(t), .002, q.z + .2 * Math.sin(t)]); } poli(c, 'rgba(31,21,18,.45)');
    }
    D.dibuja(g, B, P, C, [q.z - V.z, V.y, V.x - q.x], q.eq, foto || o.vista === 'lado', q.fig);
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
  return { mide, zancada, tobillo, cuerpo, espera, arranque, rivales, camara, vista, escena, foto, APOYO };
})();
if (typeof module !== 'undefined') module.exports = Relevo;
