// Vallehermoso (Madrid). Del mapa: la huella del graderío, los edificios, las calles y los árboles. Publicado: pista verde de 8 calles, cubierta de acero y ETFE, y una recta cubierta de 75 × 12 m encima de la grada. A ojo: el tono exacto, las filas, los asientos y el material.
import * as T from './three.module.min.js';
import { plantas } from './entorno.js';
import { MAPA } from './mapa-vallehermoso.js';
import { supe, graderio, banda, viga, vallas, pantalla, focos, lejos, borde, barrio } from './estadio.js';
import { interior } from './interior.js';
const A = supe(90, 50.2, (c, s) => c < 0 && s < 0 ? 7 : 4.4, 150), P = i => A.P[i], casa = i => P(i)[1] < -48 && Math.abs(P(i)[0]) < 62;
export const cfg = { nombre: 'Vallehermoso', lugar: 'Madrid', ovalo: 400, col: { pista: '#a9c437', pista2: '#b4ce45', fondo: '#9fba33', cuadro: '#fbfff0' }, chute: 116, grada: [20, 7.8, 59], luz: { sol: [92, 88, 58], color: '#fff1d6', hemi: ['#e4f0ff', '#b3b28c', 1.8] }, niebla: ['#cfdbe4', 260, 2300], cielo: { c0: [.83, .88, .92], c1: [.45, .67, .9], c2: [.13, .37, .74], nubes: .55 } };
export function antes(X) { const { suelo, rect, forma, escUV, tTie } = X;
  lejos(X, { sierra: [[[-172, 60], [-150, 170], [-128, 330], [-114, 400], [-102, 430], [-94, 330], [-86, 370], [-74, 300], [-61, 270], [-44, 190], [-26, 90], [-12, 30]]], cSierra: '#8fa6ba', torres: [[-3730, -2163, 36, 36, 250, '#8a949e'], [-3790, -2290, 34, 34, 236, '#9aa7b1'], [-3850, -2420, 40, 30, 249, '#7d8c99'], [-3910, -2550, 38, 38, 224, '#8f9296'], [-1713, -2, 38, 50, 157, '#e8e8e4'], [1092, -164, 9, 9, 92, '#b9c0c6', 'cil'], [1092, -164, 26, 26, 8, '#c5ccd2', 'cil'], [1232, 1548, 50, 24, 142, '#e4ddd0']] });
  suelo(escUV(forma([[-2300, -2300], [2300, -2300], [2300, 2300], [-2300, 2300]], A.P.filter((_, i) => i % 3 === 0)), 3), '#b7b2a6', { map: tTie, r: [.22, .24, .05] }); barrio(X, MAPA); borde(X, A, '#c9c7bd'); }
export function campo(X) { interior(X, { colcho: '#3d6d2f', altura: [0] }); }
export function despues(X) { const { E, lib, malla, une } = X, V = '#8fb03a', CL = '#e9ebe6';
  // anillo bajo de ocho filas alrededor y, en la recta de meta, la grada principal
  lib.publico = graderio(X, A, [
    { off: 0, h0: 1.35, filas: 8, hu: .82, ch: .42, si: i => !casa(i) && !(P(i)[0] < -84 && Math.abs(P(i)[1]) < 7), muro: .5, baja: 1, cMuro: '#dfe1da', pas: 3, asiento: (f, i) => (i * 7 + f * 3) % 11 < 3 ? V : CL },
    { off: 0, h0: 1.35, filas: 19, hu: .8, ch: .43, si: casa, muro: .5, baja: 1, cMuro: '#dfe1da', pas: 3, boca: (f, i) => f > 7 && f < 12 && i % 9 === 4, asiento: (f, i) => (i * 5 + f * 2) % 9 < 3 ? V : CL }], { lleno: .82, fina: { filas: 3, si: casa } });
  const zF = -50.2, B = une.bind(null), c = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, z + h / 2, -y);
  // el paseo de arriba y el muro de detrás del anillo
  E.add(banda(A, [[6.56, 4.3], [9.8, 4.3], [9.8, 5.4], [9.9, 5.4], [9.9, 0]], new T.MeshLambertMaterial({ color: '#d6d5cc', map: X.horm }), { si: i => !casa(i), ru: 1 }));
  // la recta cubierta de 75 × 12 m encima de la grada: caja de vidrio entre dos losas
  const y0 = -65.8, h0 = 10.2; malla([c(118, h0, .5, 0, y0 - 12.2, 0), c(120, .5, 13.4, 0, y0 - 6.2, h0 - .5), c(82, .45, 13.4, 0, y0 - 6.2, h0 + 4.2)], '#e6e7e2');
  { const t = X.lienzo(512, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#a9c4d4'); q.addColorStop(.5, '#5e7787'); q.addColorStop(1, '#3f4f5a'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#9fba33'; g.fillRect(0, h - 14, w, 14); g.fillStyle = 'rgba(255,248,220,.8)'; for (let i = 0; i < 4; i++) g.fillRect(24 + i * 128, 18, 80, 5); g.fillStyle = '#eef0ee'; for (let i = 0; i <= 4; i++) g.fillRect(i * 128 - 3, 0, 6, h); }); t.repeat.set(8, 1); const m = new T.Mesh(new T.PlaneGeometry(75, 4.2), new T.MeshBasicMaterial({ map: t, side: T.DoubleSide })); m.rotation.y = Math.PI; m.position.set(0, h0 + 2.1, -y0 + .1); E.add(m); }
  // cubierta de acero y ETFE: pórticos que vuelan hacia la pista y almohadas translúcidas
  { const N = 13, W = 118, a = [], f = [], y1 = -53.4, y2 = -79; for (let i = 0; i < N; i++) { const x = -W / 2 + W * i / (N - 1); a.push(viga([x, y2, 0], [x, y2, 17.6], .42), viga([x, y2, 17.6], [x, y1, 19.8], .22, .62), viga([x, y2 + 7, 15.4], [x, y2 + 16, 18.9], .16), viga([x, y2, 12.6], [x, y2 + 7, 15.4], .16)); if (i < N - 1) for (const k of [0, .25, .5, .75, 1]) { const y = y2 + (y1 - y2) * k, h = 17.6 + 2.2 * k + .3; f.push(viga([x, y, h], [x + W / (N - 1), y, h], .16)); } }
    malla(a, '#eef0ee'); malla(f, '#dfe3e2'); const p = [], ix = [], no = []; for (let i = 0; i < N - 1; i++) for (let k = 0; k < 4; k++) { const o = p.length / 3; for (let u = 0; u <= 4; u++) for (let v = 0; v <= 4; v++) { const K = (k + v / 4) / 4, x = -W / 2 + W * (i + u / 4) / (N - 1), y = y2 + (y1 - y2) * K, b = Math.sin(Math.PI * u / 4) * Math.sin(Math.PI * v / 4) * .55; p.push(x, 18.05 + 2.2 * K + b, -y); no.push(0, 1, 0); if (u < 4 && v < 4) { const q = o + u * 5 + v; ix.push(q, q + 5, q + 1, q + 1, q + 5, q + 6); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(no, 3)); g.setIndex(ix); g.computeVertexNormals(); E.add(new T.Mesh(g, new T.MeshLambertMaterial({ color: '#f7fafb', emissive: '#8f989c', side: T.DoubleSide, transparent: true, opacity: .93 }))); focos(X, Array.from({ length: 36 }, (_, i) => [-56 + i * 3.2, y1 - .5, 19.2]), { t: .4 }); }
  vallas(X, A, [['MADRID', '#1d2b1a', '#d9ef6a'], ['VALLEHERMOSO', '#d9ef6a', '#1d2b1a'], ['ATLETISMO', '#ffffff', '#33502a'], ['TU CARRERA', '#33502a', '#ffffff']], { h: .95 });
  pantalla(X, [-101, 26, 11.5], 12, 6.2, [10, 0]); malla([viga([-101.6, 22, 0], [-101.6, 22, 9], .4), viga([-101.6, 30, 0], [-101.6, 30, 9], .4)], '#8b9097');
  // cuatro torres de luz
  { const a = [], F = []; for (const [x, y] of [[-72, 66], [72, 66], [-96, -58], [98, -52]]) { a.push(new T.CylinderGeometry(.2, .45, 34, 10).translate(x, 17, -y), c(6, .2, .8, x, y, 33)); for (let i = 0; i < 18; i++) F.push([x - 2.6 + (i % 6) * 1.04, y, 33.8 + Math.floor(i / 6) * .95]); } malla(a, '#b7bdc3'); focos(X, F, { t: .7, color: '#eef3f6' }); }
  X.edificios(MAPA.edificios, null || (() => false), ['#c98f70', '#b9694c', '#d8c3a5', '#c7805f', '#e6dccb', '#b0856a']);
  E.add(plantas(MAPA.arboles.filter(([x, y]) => A.P.every(p => Math.hypot(p[0] - x, p[1] - y) > 16) && !(Math.abs(x) < 88 && Math.abs(y) < 60) && !(y < -50 && y > -84 && Math.abs(x) < 66)))); }
