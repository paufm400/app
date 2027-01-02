// Relevo en gafas · la salida del 4×100: dónde está la zona, dónde la marca, cómo llega el compañero y cuánto has fallado. Sin pantalla: se prueba con node.
import { lugar, sitio } from './carrera.js';
export const P = '400 m';   // el 4×100 da la vuelta entera por su calle: sale con la misma compensación que el 400
// La zona de cada cambio mide 30 m: empieza 20 m antes de los 100, 200 o 300 y acaba 10 m después
export const ZONA = { antes: 20, despues: 10 };
export const entrada = c => 100 * c - ZONA.antes, salida = c => 100 * c + ZONA.despues;
// Por dónde va cada uno dentro de la calle, en metros desde su centro (+ hacia fuera). En el 1.º y el 3.º el testigo llega en la derecha, por dentro, y se coge con la izquierda. En el 2.º, al revés
export const CAMBIO = { 1: { n: 'Primero', d: 'en curva', mano: 'D', trae: -.28, espera: .28 }, 2: { n: 'Segundo', d: 'en recta', mano: 'I', trae: .28, espera: -.28 }, 3: { n: 'Tercero', d: 'en curva', mano: 'D', trae: -.28, espera: .28 } };
const CENTRO = .61 - 1.22 * .426;   // de la línea por la que se mide la calle a su centro
export const punto = (calle, s, lado = 0) => lugar(P, calle, s, CENTRO + lado);   // [x, y, rumbo, curva]
export const ESPERA = .55;   // quien espera pone los pies justo dentro de la zona

// El compañero sale de parado a D metros de la marca y llega a ella a su velocidad
const TAU = .9;
export const recorrido = (v, t) => t <= 0 ? 0 : v * (t - TAU * (1 - Math.exp(-t / TAU)));
export const rapidez = (v, t) => t <= 0 ? 0 : v * (1 - Math.exp(-t / TAU));
export function tarda(v, d) { let a = 0, b = d / v + 3; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; recorrido(v, m) < d ? a = m : b = m; } return (a + b) / 2; }
export const pasos = (x, v) => x * .14 + 3 * x / v + 1.5 * (1 - Math.exp(-x / 6));   // apoyos dados en x metros: a 10 m/s, 4,4 por segundo; al arrancar, más cortos
// lo mismo, saliendo de tacos: los primeros pasos son cortos
export const pasosTacos = (x, v) => x * .14 + 3 * x / v + 1 - Math.exp(-x / .2) + 2 * (1 - Math.exp(-x / 3));
// fallo de una salida. + tarde, − pronto
export const fallo = (v, D, t) => { const tc = tarda(v, D); return { ms: Math.round((t - tc) * 1000), cm: Math.round((recorrido(v, t) - D) * 100) }; };
export const NULA = -1.2, NADIE = 1.3;   // segundos: antes es nula; después, no has salido
export function resumen(R) {
  const B = R.filter(r => r.ms != null); if (!B.length) return { n: 0, nulas: R.length };
  const m = B.reduce((a, r) => a + r.ms, 0) / B.length, a = k => B.reduce((s, r) => s + Math.abs(r[k]), 0) / B.length;
  return { n: B.length, nulas: R.length - B.length, ms: Math.round(a('ms')), cm: Math.round(a('cm')), sesgo: Math.round(m), varia: B.length > 1 ? Math.round(Math.sqrt(B.reduce((s, r) => s + (r.ms - m) ** 2, 0) / (B.length - 1))) : null, bien: B.filter(r => Math.abs(r.ms) <= 50).length };
}
export { sitio };
