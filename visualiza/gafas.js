// La carrera con gafas de realidad virtual: por los ojos del atleta o desde un asiento fijo de la grada. La cabeza es siempre la de quien las lleva; la app solo mueve el suelo.
import * as T from './three.module.min.js';
import { junta } from './junta.js';
const suave = (a, b, k) => a + (b - a) * Math.min(1, k);
export class Gafas {
  constructor(s) {
    this.s = s; this.cam = new T.PerspectiveCamera(70, 1, .07, 5000); this.sala = new T.Group(); this.sala.add(this.cam); this.c0 = { x: 0, y: 1.6, z: 0, g: 0 };
    const c = this.c = document.createElement('canvas'); c.width = 1024; c.height = 512; this.t = new T.CanvasTexture(c); this.t.colorSpace = T.SRGBColorSpace; const liso = (w, h, map, o) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); m.renderOrder = o; m.visible = false; m.frustumCulled = false; return m; };
    this.letrero = liso(1.5, .75, this.t, 90); this.sala.add(this.letrero);
    // los bordes oscuros: a 2 m, claro hasta 35° y negro desde 55°
    const b = document.createElement('canvas'); b.width = b.height = 256; const g = b.getContext('2d'), d = g.createRadialGradient(128, 128, 45, 128, 128, 92); d.addColorStop(0, 'rgba(6,8,20,0)'); d.addColorStop(1, 'rgba(6,8,20,1)'); g.fillStyle = d; g.fillRect(0, 0, 256, 256); this.borde = liso(10, 10, new T.CanvasTexture(b), 80); this.borde.position.z = -2.5; this.cam.add(this.borde);
  }
  async entra(ses, cada) {
    const s = this.s, R = s.R, x = R.xr; x.enabled = true; x.setReferenceSpaceType('local-floor'); x.setFoveation(.7); R.setScissorTest(false); this.y = null; this.giro = null; this.frio = true;
    ses.addEventListener('end', () => { R.setAnimationLoop(null); x.enabled = false; R.setScissorTest(true); this.sala.removeFromParent(); s.yo.verCab(true); s.w = 0; s.tu = 0; });
    try { await x.setSession(ses); } catch (e) { x.enabled = false; R.setScissorTest(true); throw e; }
    R.setAnimationLoop((t, f) => cada(f?.predictedDisplayTime ?? t));
  }
  // donde está ahora la cabeza y hacia donde mira pasan a ser el sitio y el frente
  recoloca() { const c = this.cam, e = new T.Euler().setFromQuaternion(c.quaternion, 'YXZ'); this.c0 = { x: c.position.x, y: c.position.y, z: c.position.z, g: e.y }; }
  escribe(L) { this.letrero.visible = !!L; if (!L) return; const k = JSON.stringify(L); if (k === this.dicho) return; this.dicho = k; const g = this.c.getContext('2d'); g.clearRect(0, 0, 1024, 512); g.textAlign = 'center'; g.textBaseline = 'middle'; const al = L.reduce((a, l) => a + l[1] * 1.2, 0); let y = 256 - al / 2; g.fillStyle = 'rgba(17,21,44,.86)'; g.beginPath(); g.roundRect(0, Math.max(0, y - 26), 1024, Math.min(512, al + 52), 40); g.fill(); for (const [x, z, col] of L) { let q = z; do g.font = `700 ${q}px "Barlow Condensed",Barlow,sans-serif`; while (g.measureText(x).width > 950 && (q -= 2) > 20); g.fillStyle = col || '#fff'; g.fillText(x, 512, y + z * .6); y += z * 1.2; } this.t.needsUpdate = true; }
  // que el suelo de la sala quede de forma que la cabeza de referencia esté en p mirando al rumbo a
  pon(p, a) { const r = a - Math.PI / 2 - this.c0.g, c = Math.cos(r), s = Math.sin(r), o = this.c0, S = this.sala; S.rotation.y = r; S.position.set(p.x - (o.x * c + o.z * s), p.y - o.y, p.z - (-o.x * s + o.z * c)); }
  pinta(dt, vista, borde, texto) {
    if (dt > 0 && dt < .2) { this.nG = (this.nG || 0) + 1; this.sG = (this.sG || 0) + dt; if (this.nG === 90) { if (this.sG / 90 > .0165) this.s.lib.focos?.ahorra(); this.nG = this.sG = 0; } }   // menos de 60 imágenes por segundo: menos sombras
    const s = this.s, R = s.R, S = s.S, E = s.E, yo = s.yo, ojos = vista === 'ojos'; if (this.sala.parent !== E) E.add(this.sala);
    if (this.hecho !== E) { this.hecho = E; E.updateMatrixWorld(true); junta(E, [s.lib.publico, ...s.lib.tartanes, s.lib.tacos.parent, this.sala, yo.g, ...s.riv.map(r => r.a.g), s.lie?.a.g]); }   // dos imágenes por cuadro: lo quieto, en pocas mallas
    if (this.frio && this.cam.position.y > .2) { this.frio = false; this.recoloca(); }
    if (ojos) { const g = yo.g, a = S.s[2], A = [Math.cos(a), -Math.sin(a)]; g.updateMatrixWorld(true); const o = yo.cab.localToWorld(new T.Vector3(...yo.ojo)), f = (o.x - g.position.x) * A[0] + (o.z - g.position.z) * A[1] - .03, lento = S.v > 5 ? 2.5 : 5, nuevo = this.y == null || s.salta;
      // ni el bote de cada paso ni la inclinación de la curva: se sube despacio de los tacos y se gira sin tirones
      this.y = nuevo ? o.y : suave(this.y, o.y, dt * lento); this.f = nuevo ? f : suave(this.f, f, dt * lento); this.giro = nuevo || this.giro == null ? a : this.giro + Math.atan2(Math.sin(a - this.giro), Math.cos(a - this.giro)) * Math.min(1, dt * 10); this.pon({ x: g.position.x + A[0] * this.f, y: this.y, z: g.position.z + A[1] * this.f }, this.giro);
    } else { const [x, y, z] = s.lib.asiento; this.y = null; this.pon({ x, y, z }, Math.atan2(z, -x)); }
    const b = this.borde, k = ojos && borde ? Math.min(1, S.v / 5) : 0; b.visible = k > .02; b.material.opacity = k * .97;
    const l = this.letrero, o = this.c0; this.escribe(texto); l.position.set(o.x - Math.sin(o.g) * 2.6, o.y + .42, o.z - Math.cos(o.g) * 2.6); l.rotation.y = o.g;
    s.lib.reloj(Math.max(0, Math.min(S.t, s.C.T)).toFixed(1).replace('.', ',')); yo.verCab(!ojos); if (ojos) s.brazos(1); R.render(E, this.cam); if (ojos) s.brazos(-1); yo.verCab(true);
  }
}
