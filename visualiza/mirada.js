// Lo que mira quien corre y cómo se cansa: sin pantalla, se prueba con node.
const suave = u => (u = Math.max(0, Math.min(1, u)), u * u * (3 - 2 * u)), G = Math.PI / 180;
const tramo = (K, d) => { if (d <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (d <= K[i][0]) { const [a, x] = K[i - 1], [b, y] = K[i]; return x + (y - x) * (d - a) / (b - a); } return K[K.length - 1][1]; };
// grados hacia abajo según los metros: al suelo al empujar, y la cabeza se levanta con el tronco hasta los 30 o 40 m
const TACOS = [[0, 100], [.12, 70], [.5, 47], [2, 40], [5, 32], [10, 23], [20, 11.5], [30, 4.5], [40, 2.5]], PIE = [[0, 12], [5, 7], [12, 3]];
// inclinación de la mirada, en radianes (abajo es negativo). o: {d, tacos, quieto: 0 de pie … 1 en los tacos, o null si ya corre, ojo: altura, vallas: [{d}], alto: de la valla, pasa: se está pasando una}
export function inclina(o) {
  if (o.quieto != null) return -G * (4 + (o.tacos ? 96 : 8) * o.quieto);
  let g = tramo(o.tacos ? TACOS : PIE, o.d); const v = o.vallas?.find(v => v.d > o.d - .2); if (v) g = Math.max(g, Math.min(15, Math.atan((o.ojo - o.alto) / Math.max(3, v.d - o.d)) / G));   // los ojos van al listón
  return -G * (g + (o.pasa ? 3 : 0));
}
// cuánto cansancio se ve, de 0 a 1: lo que se ha perdido desde la velocidad más alta de esa misma carrera
const MAX = new WeakMap();
export function cansa(C, t) {
  let m = MAX.get(C); if (!m) { m = { v: 0, t: 0 }; for (let i = 0; i <= 160; i++) { const s = C.T * i / 160, v = C.en(s)[1]; if (v > m.v) m = { v, t: s }; } MAX.set(C, m); }
  t = Math.min(t, C.T * .995); return t <= m.t ? 0 : suave((1 - C.en(t)[1] / m.v - .03) / .2) * suave((t - m.t) / 2);
}
// el golpe de pecho en la meta, de 0 a 1
export const llega = (C, t) => suave((t - C.T + .26) / .24) * (1 - suave((t - C.T - .06) / .5));
// cada rival reacciona a su manera: segundos de más o de menos en el arranque, que se borran en tres segundos para llegar a sus pasos en su tiempo
export const arranca = (c, t, re) => t <= 0 ? t : Math.max(0, t - (((c * 53) % 11) / 11 * .1 - .03) * (1 - suave((t - re) / 3)));
