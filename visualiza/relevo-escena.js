// La pista a tamaño real, el compañero que llega, la marca y el sitio donde se espera. La misma escena para la pantalla y para las gafas.
import * as T from './three.module.min.js';
import { creaMundo, sueltaMundo } from './mundo.js';
import { aplica } from './calidad.js';
import { junta } from './junta.js';
import { alto } from './carrera.js';
import { Figura, cargaFigura, hayFigura } from './figura.js';
import { Dibujo } from './dibujo.js';
import { colores } from './rasgos.js';
import { P, CAMBIO, ESPERA, entrada, punto, pasos } from './relevo-calculo.js';
const V = (s, h = 0) => new T.Vector3(s[0], alto(s[0], s[1]) + h, -s[1]), OJOS = { H: 1.66, M: 1.56 };
const AMARILLO = '#ffe14a', NARANJA = '#ff7a1a';

export class Escena {
  constructor(lienzo, sede, luz = {}) {
    const R = this.R = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.xr.enabled = true; R.xr.setReferenceSpaceType('local-floor'); R.xr.setFoveation(.7);
    this.luz = luz; this.pista(sede);
    this.cam = new T.PerspectiveCamera(70, 1, .1, 5000); this.sala = new T.Group(); this.sala.add(this.cam); this.E.add(this.sala);   // sala: el suelo de verdad de quien lleva las gafas, puesto sobre la pista
    this.marcas = new T.Group(); this.E.add(this.marcas); this.mira = [0, 0]; this.fov = 62;
    const aro = new T.Mesh(new T.RingGeometry(.3, .37, 40), new T.MeshBasicMaterial({ color: AMARILLO, transparent: true, depthTest: false })), fle = new T.Mesh(new T.ShapeGeometry(new T.Shape([[-.12, 0], [.12, 0], [0, .24]].map(p => new T.Vector2(...p)))), aro.material); fle.position.y = .46; this.aro = new T.Group(); const pl = new T.Group(); pl.add(aro, fle); pl.rotation.x = -Math.PI / 2; this.aro.add(pl); aro.renderOrder = fle.renderOrder = 50; this.aro.visible = false; this.sala.add(this.aro);
    this.carteles = [this.cartel(), this.cartel(true)]; this.sala.add(this.carteles[0].m); this.E.add(this.carteles[1].m);
  }
  // la pista sola, con lo que no se mueve unido en pocas mallas
  pista(id) { this.id = id; this.lib = {}; this.E = creaMundo(this.lib, id, this.luz); this.lib.monta(P, 'H', 5, true); this.lib.tacos.visible = false; this.E.updateMatrixWorld(true); junta(this.E, [this.lib.publico, this.lib.tacos, ...this.lib.tartanes]); if (this.calidad) aplica(this, this.calidad); }
  ponCalidad(k) { if (!this.R.xr.isPresenting) aplica(this, k); }   // la misma calidad que la pestaña de la carrera
  sede(id, luz = this.luz) { if (id === this.id && !!luz.noche === !!this.luz.noche) { if (luz.compe !== this.luz.compe) this.lib.compe(luz.compe); this.luz = luz; return; } this.luz = luz; const V = this.E, mio = [this.sala, this.marcas, this.carteles[1].m, this.el?.g].filter(Boolean); mio.forEach(q => V.remove(q)); sueltaMundo(V, this.lib); this.pista(id); mio.forEach(q => this.E.add(q)); }
  cartel(otro) { const c = otro ? this.carteles0.c : document.createElement('canvas'); if (!otro) { c.width = 1024; c.height = 512; } const t = otro ? this.carteles0.t : new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(1.5, .75), new T.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, fog: false })); m.renderOrder = 60; m.visible = false; const q = { c, t, m }; if (!otro) this.carteles0 = q; return q; }
  // L: renglones [texto, tamaño, color]
  escribe(L) { const k = JSON.stringify(L); if (k === this.dicho) return; this.dicho = k; const { c, t } = this.carteles0, g = c.getContext('2d'); g.clearRect(0, 0, 1024, 512); g.fillStyle = 'rgba(17,21,44,.9)'; g.beginPath(); g.roundRect(0, 0, 1024, 512, 40); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; const al = L.reduce((a, l) => a + l[1] * 1.22, 0); let y = 256 - al / 2; for (const [x, z, col] of L) { let q = z; g.font = `700 ${q}px "Barlow Condensed",Barlow,sans-serif`; while (g.measureText(x).width > 950 && q > 20) { q -= 2; g.font = `700 ${q}px "Barlow Condensed",Barlow,sans-serif`; } g.fillStyle = col || '#fff'; g.fillText(x, 512, y + z * .61); y += z * 1.22; } t.needsUpdate = true; }

  // un trozo de cinta pegado en el suelo de una calle
  pinta1(G, q, an, la, color) { const m = new T.Mesh(new T.PlaneGeometry(an, la), new T.MeshLambertMaterial({ color, depthWrite: false })); m.geometry.rotateZ(q[2]); m.geometry.rotateX(-Math.PI / 2); m.position.copy(V(q)); m.renderOrder = 30; m.receiveShadow = true; G.add(m); return m; }

  // o: {cambio, calle, marca (m), cinta: 'ancha'|'real', sx, eq, fg}
  async monta(o) {
    this.o = o; if (o.fig === 'real' && !hayFigura(o.sx)) await cargaFigura(o.sx); if (this.o !== o) return; this.lib.publico.visible = o.publico !== false; const k = o.sx + o.fig + o.eq + CAMBIO[o.cambio].mano + JSON.stringify(o.fg);
    if (this.traje !== k) { if (this.el) { this.E.remove(this.el.g); this.el.tira(); this.el.g.traverse(q => { if (!q.geometry?.userData.comun) q.geometry?.dispose(); if (!q.material?.userData.comun) q.material?.dispose(); }); } const a = this.el = o.fig === 'real' ? new Figura({ sx: o.sx, ...colores(o.fg, o.eq), zapas: '#ffe04a' }, true) : new Dibujo({ sx: o.sx, eq: o.eq, fg: o.fg, zapas: '#ffe04a' }, true); this.E.add(a.g); this.traje = k;
      const t = this.testigo = new T.Mesh(new T.CylinderGeometry(.019, .019, .29, 14), new T.MeshStandardMaterial({ color: '#e8402a', roughness: .35 })); t.rotation.z = Math.PI / 2; t.position.set(.07, -.33, 0); t.castShadow = true; a.N['c' + CAMBIO[o.cambio].mano].add(t); }
    const s0 = this.s0 = entrada(o.cambio), sm = this.sm = s0 - o.marca, C = CAMBIO[o.cambio], G = this.marcas; G.traverse(q => q.geometry?.dispose()); G.clear();
    const pinta = (s, l, ...x) => this.pinta1(G, punto(o.calle, s, l), ...x);
    for (const [s, d] of [[s0, 1], [s0 + 30, -1]]) for (const l of [-1, 1]) { pinta(s, l * .46, .05, .24, '#f2cf45'); pinta(s + d * .16, l * .56, .32, .05, '#f2cf45'); }   // dónde empieza y acaba la zona
    o.cinta === 'real' ? pinta(sm, 0, .05, .4, AMARILLO) : pinta(sm, 0, .16, 1.1, AMARILLO);
    this.tira = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: NARANJA, depthWrite: false, side: T.DoubleSide })); this.tira.renderOrder = 31; this.tira.visible = false; this.tira.frustumCulled = false; G.add(this.tira);
    const w = this.w = punto(o.calle, s0 + ESPERA, C.espera); this.sitio = V(w); this.lib.sigue(...punto(o.calle, sm)); this.ult = null; this.vista = 'espera';
    this.recoloca(); return true;
  }
  // pone el suelo de la sala sobre la pista: donde está la cabeza queda el sitio de espera, y hacia donde mira, la carrera. cab: [x, z, giro] en la sala
  recoloca(cab = [0, 0, 0]) { const a = this.w[2] - Math.PI / 2 - cab[2], c = Math.cos(a), s = Math.sin(a), S = this.sala; S.rotation.y = a; S.position.set(this.sitio.x - (cab[0] * c + cab[1] * s), this.sitio.y, this.sitio.z - (-cab[0] * s + cab[1] * c)); this.ref = { x: cab[0], z: cab[1], f: [-Math.sin(cab[2]), -Math.cos(cab[2])] }; this.aro.position.set(cab[0], .01, cab[1]); this.aro.rotation.y = cab[2]; S.updateMatrixWorld(true); }
  // de la sala a {f: metros hacia la carrera, l: a la derecha, y}
  enSala(p) { const r = this.ref, x = p.x - r.x, z = p.z - r.z; return { f: x * r.f[0] + z * r.f[1], l: -x * r.f[1] + z * r.f[0], y: p.y }; }
  // el compañero, cuando lleva x metros de los D que hay hasta la marca, a v de ahora (vt: la suya a tope)
  pon(x, D, v, vt, dt = .016) {
    const o = this.o, C = CAMBIO[o.cambio], s = this.sm - D + x, q = punto(o.calle, s, C.trae), a = this.el, n = pasos(x, vt), par = Math.floor(n) % 2 ? 'D' : 'I', g = a.g;
    a.pon({ fase: n, pie: par, v, va: null, erg: Math.min(1, .42 + x / 26), quieto: v < .01 ? ['pie', 'pie', 0] : null, blando: x < 4 && dt < .1 ? 1 - Math.exp(-dt / .06) : 1 });
    g.position.copy(V(q)); g.rotation.order = 'YXZ'; g.rotation.y = q[2]; g.rotation.x = q[3] ? -Math.min(.13, v * v / 41 / 9.8 * .62) : 0; this.lib.sigue(q[0], q[1]); const k = Math.floor(n), pisa = v > .5 && this.ult != null && k !== this.ult; this.ult = k; return pisa ? g.position : null;
  }
  // la tira naranja entre la marca y donde estaba el compañero cuando saliste. m: metros pasados de la marca
  error(m) { const t = this.tira; t.visible = m != null && Math.abs(m) > .03; if (!t.visible) return; const p = [], ix = [], n = 24; for (let i = 0; i <= n; i++) { for (const l of [-.09, .09]) { const q = V(punto(this.o.calle, this.sm + m * i / n, l + CAMBIO[this.o.cambio].trae), .002); p.push(q.x, q.y, q.z); } if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } } t.geometry.dispose(); t.geometry = new T.BufferGeometry(); t.geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3)); t.geometry.setIndex(ix); }
  // ---------- en la pantalla ----------
  camara(w, h) {
    if (this.otra) return this.otra(w, h); const c = this.cam, o = this.o, C = CAMBIO[o.cambio], W = new T.Vector3(); this.sala.updateMatrixWorld(true);
    if (this.vista === 'espera') { const ve = V(punto(o.calle, this.sm - 6, C.trae), 1); W.copy(this.sitio).y += OJOS[o.sx]; this.mirando(W, ve); c.rotation.y += this.mira[0]; c.rotation.x = Math.max(-1.2, Math.min(1, c.rotation.x + this.mira[1])); c.fov = w < h ? 74 : 56; }
    else { const m = this.foto || 0, q = punto(o.calle, this.sm + m / 2), n = punto(o.calle, this.sm + m / 2, 6), d = Math.max(4.4, Math.abs(m) * 1.1 + 2.6) * (w < h ? 1.5 : 1), a = V(q), u = V(n).sub(a).normalize(); W.copy(a).addScaledVector(u, d).y += 1.5; this.mirando(W, a.setY(a.y + (w < h ? .2 : .75))); c.fov = 46; }
    c.aspect = w / h; c.updateProjectionMatrix();
  }
  mirando(de, a) { const c = this.cam, d = a.clone().sub(de); c.position.copy(this.sala.worldToLocal(de.clone())); c.rotation.order = 'YXZ'; c.rotation.set(Math.atan2(d.y, Math.hypot(d.x, d.z)), Math.atan2(-d.x, -d.z) - this.sala.rotation.y, 0); }
  // ---------- en las gafas ----------
  // ver la sala de verdad: se esconde la pista y quedan el cartel y el sitio
  real(si) { if (this.esReal === si) return; this.esReal = si; if (si) { this.tapado = this.E.children.filter(q => q !== this.sala && q.visible); this.tapado.forEach(q => { q.visible = false; }); } else this.tapado?.forEach(q => { q.visible = true; }); }
  ponCartel(i, si, en, mira) { const m = this.carteles[i].m; m.visible = si; if (si && en) { m.position.copy(en); m.parent.updateMatrixWorld(true); const q = mira.clone(); m.lookAt(q); } }
  // si el móvil va justo, se baja la nitidez un escalón
  ritmo() { const ya = performance.now(), d = ya - (this.ya || 0), R = this.R; this.ya = ya; if (d > 250) { this.nG = this.sG = 0; return; } this.nG++; this.sG += d; if (this.nG === 45) { const p = R.getPixelRatio(); if (this.sG / 45 > 27 && !this.lib.focos?.ahorra() && p > 1) { R.setPixelRatio(Math.max(1, p * .8)); this.an = 0; } this.nG = this.sG = 0; } }
  pinta(w, h) { const R = this.R; this.lib.pasa(performance.now() / 1000); if (!R.xr.isPresenting) { if (this.an !== w || this.al !== h) { this.an = w; this.al = h; R.setSize(w, h, false); } this.camara(w, h); this.ritmo(); } R.render(this.E, this.cam); }
}
