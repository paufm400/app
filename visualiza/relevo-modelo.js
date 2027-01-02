// Lo que cambia entre los dos relevos: cuentas, zona, manos, por dónde se va y textos. relevo-entero.js sirve para los dos.
import * as A from './relevo-equipo.js';
import * as B from './relevo-largo.js';
import { P, CAMBIO, ESPERA, entrada, punto } from './relevo-calculo.js';
const suave = u => (u = Math.max(0, Math.min(1, u)), u * u * (3 - 2 * u));
const corto = {
  n: '4×100', prueba: P, largo: 30, meta: 400, mira: 42, espera: ESPERA, bien: 50, vuelve: 3, tacos: 9, kT: 'T', kM: 'M', entrada, dist: '100 m', rango: [9, 20], marcas: [4, 16], azar: 50,
  T0: { H: [10.8, 10.9, 10.9, 10.7], M: [12, 12.1, 12.1, 11.9] },
  lado: i => i % 2 ? .28 : -.28, da: i => i % 2 ? 'I' : 'D', coge: i => i % 2 ? 'I' : 'D', lleva: i => i % 2 ? 'I' : 'D', gira: i => i % 2 ? 1 : -1, pasa: [3.3, .9, -1.38, 2.3, .7, 1.3],   // pasa: cuándo y cuánto se estiran los brazos de quien recibe y de quien da
  corre: o => A.corre(o), propone: T => A.propone(T), rivales: (T, c, n, z) => A.rivales(T, c, n, z), junta: () => null,
  donde: (X, e, i, s) => punto(e.c, s, corto.lado(i)), eje: (X, s, l = 0) => punto(X.calle, s, l), sitio: (X, c, d = ESPERA) => punto(X.calle, entrada(c) + d, CAMBIO[c].espera), trae: (X, c, d) => punto(X.calle, entrada(c) - d, CAMBIO[c].trae), suelo: (X, c, s, l) => punto(X.calle, s, l), fuera: () => 0,
};
// 4×400: se recibe con la izquierda mirando atrás y hacia dentro, y luego se pasa el testigo a la derecha
const largo = {
  n: '4×400', prueba: B.P4, largo: B.LARGO, meta: B.META, mira: 48, espera: B.SITIO, bien: 100, vuelve: 9, tacos: 30, kT: 'T4', kM: 'M4', entrada: B.entrada, dist: '400 m', rango: [40, 120], marcas: [1, 12], azar: 100,
  T0: { H: [47.5, 47.2, 47.6, 46.8], M: [54, 53.8, 54.4, 53.2] },
  lado: (i, m = 0) => i ? .26 - .52 * suave((m - 60) / 200) : -.26, da: () => 'D', coge: () => 'I', lleva: (i, t, s) => i && t < s.C[i - 1].tp + 1.5 ? 'I' : 'D', gira: () => 1, pasa: [3.6, 1.2, -1.2, 2.1, .7, 1.15],
  corre: o => B.corre(o), propone: (T, sx, est) => B.propone(T, sx, est), rivales: (T, c, n, z, sx, M) => B.rivales(T, c, n, z, sx, M),
  junta: X => B.calleLibre(X.eq.map(e => ({ c: e.c, s: e.yo ? X.sim : e.r.E }))),
  // metros hacia fuera de la calle 1 de quien corre la posta i. Quien espera está en su sitio; quien acaba se aparta hacia dentro cuando han pasado todos
  lat(X, e, i, t) { const L = X.libre, s = e.yo ? X.sim : e.r.E, k = X.eq.indexOf(e), tp = i ? s.C[i - 1].tp : 0; if (i && (tp == null || t < tp)) return 1.22 * L.sitio[i][k]; const fin = s.C[i]?.tp; return L.lat(k, fin != null ? Math.min(t, fin) : t); },
  // los que han acabado se van al césped; los que tocan después esperan allí y entran cuando pasa el primero por el 200 anterior
  fuera(X, e, i, t) { const s = e.yo ? X.sim : e.r.E, k = X.eq.indexOf(e), L = X.libre, c = i + 1, lin = (a, d) => suave((t - a) / d); if (i < 3 && s.C[i].tp != null && t > s.C[i].tp) return lin(L.libre[c] + .8, 7); if (i > 1) return 1 - lin(X.llama[i], 6 + .3 * L.sitio[i][k]); return 0; },
  donde(X, e, i, s, t, m) { const l = largo.lado(i, m), f = largo.fuera(X, e, i, t); if (i < 2 && s <= B.FINCALLE) { const q = B.enCalle(e.c, s, l - f * (1.22 * (e.c - 1) + 2.6)); return q; } { const C = (e.yo ? X.sim : e.r.E).C, u = C[i]?.tp; if ((!i || t >= C[i - 1].tp) && (u == null || t < u)) s -= X.libre.cede(X.eq.indexOf(e), t); } const la = largo.lat(X, e, i, t), q = B.enLibre(s, la + l - f * (la + 2.6 + (i > 1 && t < (X.llama[i] || 0) + 8 ? e.c * .25 : 0))); if (s > B.FINCALLE && !f) { const v = Math.max(3, (e.yo ? X.sim : e.r.E).testigo(t)[1]), d = (largo.lat(X, e, i, t + .2) - la) / .2 / v; q[2] -= Math.atan(d); } return q; },
  eje(X, s, l = 0, t = X.t) { return s <= B.FINCALLE ? B.enCalle(X.calle, s, l) : B.enLibre(s, l + X.libre.lat(0, Math.max(0, t))); },
  sitio: (X, c, d = B.SITIO) => largo.suelo(X, c, B.entrada(c) + d, .26), trae: (X, c, d) => largo.suelo(X, c, B.entrada(c) - d, -.26),
  suelo: (X, c, s, l) => c === 1 ? B.enCalle(X.calle, s, l) : B.enLibre(s, l + 1.22 * X.libre.sitio[c][0]),
};
export const MODELOS = { entero: corto, largo };
