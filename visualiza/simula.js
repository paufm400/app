// Junta la carrera, el estadio y los cuerpos, y pinta cada instante por los ojos del atleta, desde fuera o las dos cosas.
import * as T from './three.module.min.js';
import { PRUEBAS, REAC, RI, alto, carrera, curvasCalle, lugar, nCalles } from './carrera.js';
import { campo, liebre, sitios } from './rivales.js';
import { creaMundo, sueltaMundo } from './mundo.js';
import { Gafas } from './gafas.js';
import { atrasTacos, entre } from './atleta.js';
import { Figura, cargaFigura, hayFigura } from './figura.js';
import { Dibujo } from './dibujo.js';
import { arranca, cansa, inclina, llega } from './mirada.js';
import { Lente, aplica } from './calidad.js';
import { colores, eqRival, rasgosRival } from './rasgos.js';
const suave = u => (u = Math.max(0, Math.min(1, u)), u * u * (3 - 2 * u));
const SRGB = Array.from({ length: 256 }, (_, i) => { const v = i / 255; return Math.round(255 * (v < .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)); });
const ZAPAS = ['#f4f4f4', '#ff5a36', '#39d98a', '#ffe04a', '#e83e8c'];
export const CAMARAS = [['detras', 'Desde atrás'], ['lado', 'De lado'], ['grada', 'Desde la grada'], ['dron', 'Desde arriba']];

// la salida, en segundos desde «A sus puestos»: se acerca, pasa por delante de los tacos, baja las manos, mete los pies y espera. re: lo que tarda de más cada atleta
export function prepara(o, tacos, re = 0) {   // o: {s, seg (hasta «Listos» o el disparo), li (segundos desde «Listos», o null)}
  const en = (p, q, u, m) => { const z = entre(p, q, u); return { x: z.h[0], v: 0, n: 0, q: z, m }; };
  if (o.li != null) return tacos ? en('tacos', 'listos', o.li / .55 - re * .15, 1) : { x: 0, v: 0, n: 0, q: ['pie', 'pie', 0], m: 0 };
  const X0 = tacos ? -2.4 : -3, sobra = Math.max(0, o.seg - 8), s = o.s - re - Math.min(3, sobra * .2) - .7, and = tacos ? 2.3 : 2.5, u = Math.max(0, Math.min(1, s / and)), fin = tacos ? -.2 : 0, x = X0 + (fin - X0) * (u < .5 ? u * (.6 + .8 * u) : 1 - (1 - u) * (.6 + .8 * (1 - u)));
  if (u <= 0) return { x: X0, v: 0, n: 0, q: ['recto', 'recto', 0], m: 0 }; if (u < 1) return { x, v: 1.2, n: (x - X0) / .6, q: null, m: tacos ? suave(u) * .7 : 0 };
  const w = s - and; if (!tacos) return { x: 0, v: 0, n: 0, q: ['recto', 'pie', w / .7], m: 0 };
  return w < 1.2 ? en('arriba', 'manos', w / 1.2, .7 + .3 * suave(w / 1.2)) : en('manos', 'tacos', (w - 1.3) / 1.5, 1);
}

export class Simula {
  constructor(lienzo, sede, luz = {}) {   // luz: {noche, compe}
    this.R = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' }); this.R.shadowMap.enabled = true; this.R.shadowMap.type = T.PCFShadowMap; this.R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.R.setScissorTest(true); this.R.autoClear = true;
    this.lib = {}; this.id = sede; this.luz = luz; this.E = creaMundo(this.lib, sede, luz); this.cO = new T.PerspectiveCamera(72, 1, .07, 5000); this.cF = new T.PerspectiveCamera(42, 1, .3, 5000); this.mira = [0, 0]; this.riv = []; this.cam = 'detras'; this.fig = 'dibujo';
  }
  // cambia de pista: se monta la nueva y se suelta todo lo de la anterior. Hay que llamar después a monta()
  sede(id, luz = this.luz) {
    if (id === this.id && !!luz.noche === !!this.luz.noche) return; this.luz = luz; const cu = [this.yo, ...this.riv.map(r => r.a), ...(this.lie ? [this.lie.a] : [])].filter(Boolean), V = this.E; cu.forEach(a => V.remove(a.g)); sueltaMundo(V, this.lib); this.id = id; this.lib = {}; this.E = creaMundo(this.lib, id, luz); cu.forEach(a => this.E.add(a.g)); if (this.calidad) aplica(this, this.calidad);
  }
  // la figura que toca: la realista si se quiere y ya está cargada; si no, el dibujo. o: {sx, eq, fg, zapas}
  cuerpo(o, fina) { return this.fig === 'real' && hayFigura(o.sx) ? new Figura({ ...o, ...colores(o.fg, o.eq) }, fina) : new Dibujo(o, fina); }
  // o: {p, sx, ac, pasos, pie, calle, est, liebre, rivales, nivel, rl, look}
  monta(o) {
    this.o = o; if (this.fig === 'real' && !hayFigura(o.sx)) cargaFigura(o.sx).then(() => { if (this.o.sx === o.sx) this.monta(this.o); }).catch(() => { this.fig = 'dibujo'; }); const Q = PRUEBAS[o.p], cu = o.sx + (this.fig === 'real' && hayFigura(o.sx)) + JSON.stringify(o.look); this.C = o.C || carrera(o); this.recta = !!Q.recta;
    if (!this.yo || this.cu !== cu) { if (this.yo) this.quita(this.yo); this.yo = this.cuerpo({ ...o.look, sx: o.sx }, true); this.E.add(this.yo.g); this.cu = cu; }
    // hacer un cuerpo es lo que más cuesta: los que ya hay y visten igual se aprovechan, empezando de cero su postura
    const hay = new Map(); for (const r of [...this.riv, ...(this.lie ? [this.lie] : [])]) hay.set(r.a.traje, r.a);
    const real = this.fig === 'real' && hayFigura(o.sx), F = o.campo || campo(o), nuevo = c => { const m = { sx: o.sx, eq: eqRival(c, o.look.eq), fg: rasgosRival(c, o.sx), zapas: ZAPAS[(c - 1) % 5] }, k = c + '|' + real + JSON.stringify(m); let a = hay.get(k); if (a) { hay.delete(k); a.ult = null; a.yS = 0; } else { a = this.cuerpo(m); a.traje = k; this.E.add(a.g); } return a; };
    this.riv = F.map(r => ({ a: nuevo(r.c), c: r.c, C: r.C })); this.sit = null; this.lie = null;
    if (curvasCalle(o.p)) { if (o.p === '800 m' && o.est === 'liebre') { const c = Array.from({ length: nCalles(o.p) }, (_, i) => i + 1).find(q => q !== o.calle && !F.some(r => r.c === q)); this.lie = { a: nuevo(c), c, L: o.liebre || 500, z: o.sx === 'H' ? 2.1 : 1.9 }; }
      this.sit = sitios([this.C, ...this.riv.map(r => r.C)], [o.calle, ...this.riv.map(r => r.c)], this.lie); }
    hay.forEach(a => this.quita(a));
    this.lib.monta(o.p, o.sx, o.calle, !o.rivales, c => (c === o.calle ? o.pie : c % 2 ? 'D' : 'I') === 'D' ? -1 : 1); this.suY = null; this.cs = null;
  }
  quita(a) { this.E.remove(a.g); a.tira(); a.g.traverse(q => { if (!q.geometry?.userData.comun) q.geometry?.dispose(); if (!q.material?.userData.comun) q.material?.dispose(); }); }
  // la figura de cerca, en otro lienzo: de cuerpo entero o la cara
  retrato(c, cara) {
    const W = Math.round(c.clientWidth * 2), H = Math.round(c.clientHeight * 2); if (!W || !this.o) return; c.width = W; c.height = H;
    const E = new T.Scene(), a = this.cuerpo({ ...this.o.look, sx: this.o.sx }, true), k = new T.PerspectiveCamera(cara ? 17 : 24, W / H, .1, 20), L = new T.DirectionalLight(0xfff2e0, 2), D = new T.WebGLRenderTarget(W, H, { samples: 4 }), d = new Uint8Array(W * H * 4), R = this.R; E.background = new T.Color('#d5e6ee'); E.add(new T.HemisphereLight(0xffffff, 0x9098b0, 2.3), L, a.g); L.position.set(3, 5, -4);
    a.pon({ fase: 10.02, pie: 'D', v: cara ? 0 : 8.5, quieto: cara ? ['recto', 'recto', 0] : null }); a.g.updateMatrixWorld(true); const m = cara ? a.cab.localToWorld(new T.Vector3(a.ojo[0] - .07, a.ojo[1] - .02, 0)) : new T.Vector3(0, .9, 0); k.position.copy(m).add(cara ? new T.Vector3(1.5, .06, -.85) : new T.Vector3(3.9, .35, -2.9)); k.lookAt(m);
    const s = R.getScissorTest(); R.setScissorTest(false); R.setRenderTarget(D); R.render(E, k); R.readRenderTargetPixels(D, 0, 0, W, H, d); R.setRenderTarget(null); R.setScissorTest(s); this.w = 0; const g = c.getContext('2d'), I = g.createImageData(W, H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = ((H - 1 - y) * W + x) * 4, q = (y * W + x) * 4; I.data[q] = SRGB[d[p]]; I.data[q + 1] = SRGB[d[p + 1]]; I.data[q + 2] = SRGB[d[p + 2]]; I.data[q + 3] = 255; } g.putImageData(I, 0, 0); E.remove(a.g); this.E.add(a.g); this.quita(a); D.dispose();
  }
  // dónde está el atleta y cómo, a los t segundos (antes de 0: en los tacos o de pie)
  estado(t) { const [d, v] = this.C.en(Math.max(0, t)); return { t, d, v, fase: this.C.fase(t), valla: this.C.valla(t) }; }
  ponCalidad(k) { aplica(this, k); }
  // dónde suena algo visto desde la cabeza: metros a la derecha y hacia delante. p: un punto o el número de rival
  oye(p) { const g = this.yo.g.position, a = this.S.s[2] + (this.mira[0] || 0), q = typeof p === 'number' ? this.riv[p].a.g.position : p, x = q.x - g.x, z = q.z - g.z; return [Math.sin(a) * x + Math.cos(a) * z, Math.cos(a) * x - Math.sin(a) * z]; }
  lado(t, i = 0) { return this.sit ? this.sit(i, t) : 0; }   // metros hacia fuera: 0 tú, 1… los rivales
  coloca(a, C, calle, t, d, v, lado, fase, orden, re = 0) {   // orden: la salida, mientras no se corre
    const s = lugar(this.o.p, calle, d, lado), Q = PRUEBAS[this.o.p], pie0 = this.o.pie, n = Math.floor(fase), p = t < REAC ? prepara(t >= 0 || !orden ? { li: 9 } : orden, Q.tacos, re) : null, bl = t < (Q.tacos ? REAC : .7) ? 1 - Math.exp(-this.dtp / (t < REAC ? .09 : .045)) : 1; if (p && p.v) { fase = p.n; v = p.v; }
    const ot = pie0 === 'D' ? 'I' : 'D', pie = p && p.v ? (Math.floor(p.n) % 2 ? pie0 : ot) : C && n > 0 ? C.apoyos[Math.min(n, C.apoyos.length) - 1].pie : n % 2 ? pie0 : ot, va = C && t >= REAC ? C.vuelo(fase) : null, x = p ? p.x : Q.tacos ? atrasTacos(d) : 0, erg = p ? 1 : Q.tacos ? suave((d + 2) / 30) : suave((d + 9) / 16);
    a.pon({ fase, pie, v, va, erg, altura: Q.v ? Q.v.h[this.o.sx] : 0, L: p ? .6 : C ? C.largo(n) : null, taco: !p && Q.tacos && n < 1 ? x + d : null, quieto: p && p.q, can: C && !p ? cansa(C, t) : 0, mete: C && !p ? llega(C, t) : 0, blando: this.salta ? 1 : bl });
    a.g.position.set(s[0], alto(s[0], s[1]), -s[1]); a.g.rotation.order = 'YXZ'; a.g.rotation.y = s[2]; a.g.rotation.x = s[3] ? -Math.min(RI < 30 ? .24 : .13, v * v / (RI + 1.5) / 9.8 * .62) : 0; if (x) { a.g.position.x += Math.cos(s[2]) * x; a.g.position.z -= Math.sin(s[2]) * x; } if (x) a.g.position.y = alto(a.g.position.x, -a.g.position.z); if (p) this.mir = p.m; return s;
  }
  pon(t, orden) {
    const ah = performance.now(); this.salta = !this.tu || ah - this.tu > 400 || (orden && orden.ini); this.dtp = Math.min(.1, (ah - (this.tu || ah)) / 1000); this.tu = ah;
    const S = this.S = this.estado(t), o = this.o; S.s = this.coloca(this.yo, this.C, o.calle, t, S.d, S.v, S.la = this.lado(t), S.fase, orden); S.mir = this.mir;
    this.riv.forEach((r, i) => { const s = arranca(r.c, t, REAC), [d, v] = r.C.en(Math.max(0, s)); r.d = d; this.coloca(r.a, r.C, r.c, s, d, v, this.lado(t, i + 1), r.C.fase(s), orden, .15 + ((r.c * 37) % 10) * .1); });
    const L = this.lie; if (L) { const q = liebre(L.L, S.d); L.a.g.visible = q.hay; this.coloca(L.a, null, L.c, t, q.d, S.v, this.lado(t, this.riv.length + 1), t < REAC ? 0 : q.d / L.z + .37, orden, .3); }
    this.lib.tacos.visible = PRUEBAS[o.p].D < 400 || S.d < 60;   // se vuelve a pasar por la salida: los jueces los quitan en cuanto te vas
    if (this.lib.gente) { this.lib.gente.g.visible = this.verGente !== false; this.lib.gente.pon(t, orden && orden.li != null); } this.lib.sigue(S.s[0], S.s[1]); if (this.lib.led) this.lib.led.quieta = this.tranquila; this.lib.pasa(performance.now() / 1000); return S;
  }
  camaras(dt) {
    const S = this.S, o = this.o, Q = PRUEBAS[o.p], g = this.yo.g, e = this.yo.esc, up = new T.Vector3(0, 1, 0), ade = new T.Vector3(Math.cos(S.s[2]), 0, -Math.sin(S.s[2])), der = new T.Vector3(-ade.z, 0, ade.x);
    g.updateMatrixWorld(true); const ojo = this.yo.cab.localToWorld(new T.Vector3(...this.yo.ojo)), qui = S.t < REAC;
    // ojos: la mirada va al suelo en los tacos y se levanta con el cuerpo; en vallas, al listón. La cabeza bota menos que la cadera, y casi nada con «Cámara tranquila»
    const nat = this.tranquila ? 0 : 1, ya = dt > 0 && dt <= .2, can = qui ? 0 : cansa(this.C, S.t), base = g.position, h = ojo.y; this.suY = this.suY == null || !ya ? h : this.suY + (h - this.suY) * Math.min(1, dt * (S.valla ? 26 : 9)); const c = this.cO, f = ojo.clone().sub(base).dot(ade), k0 = nat ? .5 : .9; c.position.copy(base).addScaledVector(ade, f - .03); c.position.y = this.suY * k0 + h * (1 - k0);
    const corre = S.v > .5 && !S.valla ? suave(S.v / 5) * nat * (1 + .7 * can) : 0; c.position.addScaledVector(der, Math.sin(S.fase * Math.PI) * .012 * corre);
    const meta = inclina({ d: S.d, tacos: Q.tacos, quieto: qui ? S.mir : null, ojo: c.position.y - base.y, vallas: this.C.vallas, alto: Q.v ? Q.v.h[o.sx] : 0, pasa: !!S.valla }) - .22 * (qui ? 0 : llega(this.C, S.t)); this.incl = this.incl == null || !ya ? meta : this.incl + (meta - this.incl) * Math.min(1, dt * (S.t > this.C.T - .4 ? 14 : 7));
    const le = Math.max(.9, Math.min(26, (c.position.y - base.y) / Math.tan(Math.max(.04, -this.incl)))), m = lugar(o.p, o.calle, S.d + le, S.la), pt = new T.Vector3(m[0], c.position.y, -m[1]); c.up.copy(up); c.lookAt(pt);
    c.rotateY(this.mira[0]); c.rotateX(this.incl + this.mira[1] + Math.cos(S.fase * 2 * Math.PI) * .0035 * corre); c.rotateZ((S.s[3] ? Math.min(RI < 30 ? .13 : .075, S.v * S.v / (RI + 1.5) / 9.8 * .36) : 0) + Math.sin(S.fase * Math.PI) * .006 * corre); c.fov = 66 + Math.min(9, S.v) * 1.2 + (qui && Q.tacos ? 8 * S.mir : 0);
    // desde fuera
    const k = this.cF, p = base.clone(), cen = p.clone().setY(p.y + 1.05 * e); let pos, fov = 42, mi = cen; const v = Math.min(1, S.v / 7);
    if (this.cam === 'detras') { pos = p.clone().addScaledVector(ade, -5.4).addScaledVector(der, .9); pos.y = p.y + 2.15; mi = cen.clone().addScaledVector(ade, 3); fov = 50; }
    else if (this.cam === 'lado') { pos = p.clone().addScaledVector(der, S.s[3] ? -7.5 : -7).addScaledVector(ade, 2.6); pos.y = p.y + 1.45; mi = cen.clone().addScaledVector(ade, .3); fov = 42; }
    else if (this.cam === 'grada') { pos = new T.Vector3(...this.lib.grada); fov = Math.max(5, Math.min(46, 2 * Math.atan(3.4 / pos.distanceTo(p)) * 57.3 * 1.5)); }
    else { pos = p.clone().addScaledVector(ade, -17); pos.y = this.lib.dron; mi = p.clone().addScaledVector(ade, 7); fov = 48; }
    if (this.cs && this.cs.n === this.cam && dt > 0 && dt < .2 && this.cam !== 'grada') { const w = Math.min(1, dt * 14); this.cs.a += Math.atan2(Math.sin(S.s[2] - this.cs.a), Math.cos(S.s[2] - this.cs.a)) * Math.min(1, dt * 5); const A = new T.Vector3(Math.cos(this.cs.a), 0, -Math.sin(this.cs.a)), D = new T.Vector3(-A.z, 0, A.x), r = pos.clone().sub(p), x = r.dot(ade), z = r.dot(der); pos = p.clone().addScaledVector(A, x).addScaledVector(D, z).setY(pos.y); } else this.cs = { n: this.cam, a: S.s[2] };
    k.position.copy(pos); k.up.copy(up); k.lookAt(mi); k.fov = fov; if (this.cam !== 'grada') { k.rotateY(this.mira[0]); k.rotateX(this.mira[1]); }
  }
  get xr() { return this.R.xr.isPresenting; }
  get gafas() { return this._g ??= new Gafas(this); }
  // por los ojos se ven las manos al subir: se levantan un poco solo en esa vista
  brazos(k) { if (this.S.t < REAC) return; for (const l of ['D', 'I']) { const b = this.yo.B[l]; b.h.rotation.z += k * (this.S.valla ? -.5 : .34); b.h.rotation.x += k * (l === 'D' ? -.2 : .2); b.c.rotation.z -= k * (this.S.valla ? 0 : .3); } this.yo.tr.position.x -= k * .05; this.yo.medios(); }
  // L: [['ojos'|'fuera', x, y, ancho, alto (px, desde arriba)]]
  pinta(L, w, h, dt) {
    // si el móvil no llega a unas 37 imágenes por segundo, de noche dan sombra menos torres; y si no basta, se baja la nitidez un escalón (nunca por debajo de 1)
    const ya = performance.now(), hueco = ya - (this.ya || 0); this.ya = ya; if (hueco < 250) { this.nG = (this.nG || 0) + 1; this.sG = (this.sG || 0) + hueco; if (this.nG === 45) { const pr = this.R.getPixelRatio(); if (this.sG / 45 > 27 && !this.lib.focos?.ahorra() && pr > 1) { this.R.setPixelRatio(Math.max(1, pr * .8)); this.w = 0; } this.nG = this.sG = 0; } } else this.nG = this.sG = 0;
    const r = this.R; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; r.setSize(w, h, false); } this.camaras(dt); this.lib.reloj(Math.max(0, Math.min(this.S.t, this.C.T)).toFixed(1).replace('.', ','));
    for (const [q, x, y, a, b] of L) { const c = q === 'ojos' ? this.cO : this.cF, f0 = c.fov; c.aspect = a / b; if (a < b) c.fov = Math.min(100, 2 * Math.atan(Math.tan(f0 * Math.PI / 360) * (q === 'ojos' ? Math.min(1.42, b / a) : Math.min(1.35, b / a))) * 180 / Math.PI); c.updateProjectionMatrix(); this.yo.verCab(q !== 'ojos'); if (q === 'ojos') this.brazos(1); r.setViewport(x, h - y - b, a, b); r.setScissor(x, h - y - b, a, b); r.render(this.E, c); if (q === 'ojos') this.brazos(-1); if (this.calidad === 'maxima') (this.lente ??= new Lente()).pasa(r, x, h - y - b, a, b, q === 'ojos' ? Math.min(1, this.S.v / 9.5) * (this.tranquila ? .4 : 1) : 0); c.fov = f0; }
    this.yo.verCab(true);
  }
}
