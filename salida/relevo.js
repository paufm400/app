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
    // Sin zoom: la misma lente para cualquier marca, así lo que está más lejos se ve más lejos
    const x = -.5 * l; return { x, y: 1.55, z: 0, yaw: Math.atan2(-x, M), pitch: 0, f: Math.min(2.2 * W, 1.15 * H), cy: .36 };
  }
  // Dibuja la escena. o: {vista, lado, marca, v, s, hay (si se ve el compañero), eq (selección), fig (rasgos)}
  function escena(g, W, H, o) {
    const C = camara(vista(o, W, H), W, H), CERCA = .25, foto = o.vista === 'foto';
    const poli = (ps, col) => {
      let q = ps.map(C.ojo); const r = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (a[2] >= CERCA) r.push(a); if ((a[2] >= CERCA) !== (b[2] >= CERCA)) { const t = (CERCA - a[2]) / (b[2] - a[2]); r.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), CERCA]); } });
      if (r.length < 3) return; g.fillStyle = col; g.beginPath(); r.map(C.pon).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.fill();
    };
    const suelo = (x0, x1, z0, z1, col) => poli([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], col);
    g.fillStyle = '#d5e6ee'; g.fillRect(0, 0, W, H);
    const m = o.marca, lin = m - o.s, cal = i => -.61 + 1.22 * i;
    if (foto) { const y = C.pon(C.ojo([0, 0, m]))[1]; g.fillStyle = '#a93a26'; g.fillRect(0, y, W, H); g.fillStyle = '#fff'; g.fillRect(0, y + 26, W, 3); g.fillStyle = '#ffd43a'; const p = C.pon(C.ojo([0, 0, m])); const an = Math.max(5, .05 * o.ppm); g.fillRect(p[0] - an / 2, y, an, 26); }
    else {
      const far = 400, hz = o.vista === 'lado' ? C.pon(C.ojo([0, 1.5, m + far]))[1] : C.pon(C.ojo([0, 1.55, far]))[1], b = .045 * C.f;
      g.fillStyle = '#6f8b97'; g.fillRect(0, hz - b, W, b + 1); g.fillStyle = '#5c7681'; for (let x = 0; x < W; x += b * 1.6) g.fillRect(x, hz - b * 1.25, b * .9, b * .3); g.fillStyle = '#5f8f4e'; g.fillRect(0, hz, W, H - hz);
      suelo(cal(-3), cal(5), -20, 180, '#a93a26'); suelo(cal(0), cal(1), -20, 180, '#b5452f');
      for (let i = -3; i <= 5; i++) suelo(cal(i) - .025, cal(i) + .025, -20, 180, '#fff');
      const g2 = o.vista === 'lado' ? .08 : Math.max(.08, 1.75 * m * m / (C.f * 1.55)), a = 1 / (1 / m + g2 / m / m), z = 1 / (1 / m - g2 / m / m); // la marca: cinta de 16 cm; de lejos, algo más ancha para que se vea (al menos 3,5 puntos)
      suelo(cal(0) + .03, cal(1) - .03, a, z, '#ffd43a');
    }
    if (!o.hay) return;
    const B = cuerpo(o.s, o.v, o.fig && o.fig.cuerpo === 'm' ? .158 : .18), P = ([a, u, d]) => [d, u, lin - a], V = vista(o, W, H);
    if (Math.min(...Object.values(B).filter(Array.isArray).map(p => C.ojo(P(p))[2])) < CERCA) return;
    if (!foto) { // sombra justo debajo del tronco: señala el punto que cuenta
      const c = []; for (let i = 0; i < 24; i++) { const t = i / 24 * 2 * Math.PI; c.push([.3 * Math.cos(t), .002, lin + .2 * Math.sin(t)]); } poli(c, 'rgba(31,21,18,.45)');
    }
    (typeof Corredor !== 'undefined' ? Corredor : require('./corredor.js')).dibuja(g, B, P, C, [lin - V.z, V.y, V.x], o.eq, foto || o.vista === 'lado', o.fig);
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
  return { mide, zancada, tobillo, cuerpo, camara, vista, escena, foto, APOYO };
})();
if (typeof module !== 'undefined') module.exports = Relevo;
