// Cuándo sale quien lleva las gafas. Metros y segundos; f: hacia donde se corre, l: a un lado, y: altura. Sin pantalla: se prueba con node.
// 'cabeza': el momento en que la cabeza empieza a irse hacia delante. 'tobillo': el pie de atrás sale de una esfera de 10 cm de radio, como en los estudios con selecciones.
const RADIO = .1;
export class Detector {
  constructor(modo) { this.modo = modo; this.reset(); }
  reset() { this.H = []; this.F = []; this.base = null; this.duda = null; }
  // devuelve null, o el segundo en que empezó la salida cuando ya es seguro que lo es
  mete(t, cab, pie) {
    const H = this.H; if (H.length && t <= H[H.length - 1].t) return null; H.push({ t, f: cab.f }); while (H.length && t - H[0].t > 2.5) H.shift();
    return this.modo === 'tobillo' ? this.conPie(t, cab, pie) : this.conCabeza(t, cab);
  }
  vel(i) { const H = this.H; let j = i; while (j > 0 && H[i].t - H[j].t < .05) j--; return i === j ? 0 : (H[i].f - H[j].f) / (H[i].t - H[j].t); }
  conCabeza(t, cab) {
    const H = this.H, n = H.length - 1; if (this.vel(n) < 1.25) return null;
    let min = cab.f; for (let i = n; i >= 0 && t - H[i].t < .8; i--) min = Math.min(min, H[i].f); if (cab.f - min < .3) return null;
    let i = n; while (i > 0 && this.vel(i) > .35) i--; return H[i].t;   // se vuelve atrás hasta donde casi no se movía: el balanceo de antes no cuenta
  }
  conPie(t, cab, pie) {
    const F = this.F; if (!pie) { return this.confirma(t, cab); } const a = F[F.length - 1]; F.push({ t, p: [pie.f, pie.l, pie.y] }); while (t - F[0].t > .25) F.shift();
    const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), quieto = t - F[0].t > .18 && F.every(x => d(x.p, F[0].p) < .02);
    if (!this.duda) { if (quieto) this.base = F[F.length - 1].p; else if (this.base && a) { const d1 = d(F[F.length - 1].p, this.base), d0 = d(a.p, this.base); if (d1 > RADIO && d0 <= RADIO) this.duda = { t: a.t + (t - a.t) * (RADIO - d0) / (d1 - d0), f: this.H[this.H.length - 2]?.f ?? cab.f }; } }
    return this.confirma(t, cab);
  }
  // recolocar el pie no es salir: la cabeza tiene que irse también hacia delante
  confirma(t, cab) { const D = this.duda; if (!D) return null; if (cab.f - D.f > .25) return D.t; if (t - D.t > .7) { this.duda = null; this.base = null; } return null; }
}
