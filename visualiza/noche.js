// La pista de noche: cuatro torres de focos de verdad, cada una desde su sitio. De ahí salen las varias sombras de cada atleta, los brillos del tartán y de la piel y el halo de las lámparas.
import * as T from './three.module.min.js';
import { lienzo } from './entorno.js';
import { RI, REC } from './carrera.js';
// luz blanca fría de campeonato; el cielo apenas cuenta. suelo: cuánta luz cae de media en la pista (lux de mentira, igual en todas las sedes)
export const NOCHE = { color: '#f4f6ff', hemi: ['#454b5c', '#74706a', .72], suelo: 2.75, reflejo: [.30, .33, .40], niebla: ['#0b101c', 260, 2300], cielo: { c0: [.075, .085, .125], c1: [.028, .036, .07], c2: [.008, .012, .03], sol: 0, nubes: .05, estrellas: .28 }, expo: .86 };
let tope = 4;   // torres que dan sombra como mucho. Si el aparato no llega, baja y ya no sube
const ANG = 3.1, DEC = 1.05, FIN = 250, CERCA = 18, ANCHO = 11;   // apertura (en todas direcciones: un banco real lleva focos hacia cada zona), caída con la distancia, metros a los que ya no llega, y media anchura de la zona con sombra
// puntos de la pista y de la hierba donde se mide la luz, para que todas las sedes queden con la misma
const PUNTOS = [...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 2 * Math.PI, r = RI + 5; return [Math.sign(Math.cos(a)) * REC / 2 + Math.cos(a) * r, Math.sin(a) * r]; }), [0, -RI - 5], [0, RI + 5], [0, 0]];
export function luces(E, L, color = NOCHE.color) {   // L: [[x, y, alto]…] → {luces, sigue(x, y), nivel(fino)}
  const cae = ([x, y, h], [a, b]) => { const d = Math.hypot(x - a, y - b, h); return h / d * d ** -DEC; }, media = PUNTOS.reduce((s, p) => s + L.reduce((q, l) => q + cae(l, p), 0), 0) / PUNTOS.length, F = NOCHE.suelo / media;
  const S = L.map(([x, y, h], i) => { const s = new T.SpotLight(color, F, FIN, ANG, .01, DEC); s.position.set(x, h, -y); s.castShadow = i < 2; s.shadow.mapSize.set(1024, 1024); s.shadow.camera.near = CERCA; s.shadow.bias = -.00006; s.shadow.normalBias = .03; E.add(s, s.target); return s; });
  const sigue = (x, y) => { for (const s of S) { s.target.position.set(x, .8, -y); const d = s.position.distanceTo(s.target.position); s.shadow.focus = Math.atan(ANCHO / d) / ANG; } }; sigue(0, -RI - 5);
  // dan sombra las dos torres más cercanas en la calidad ligera y las cuatro en las demás
  let niv = 'ligera'; const sombras = () => { const k = Math.min(tope, niv === 'ligera' ? 2 : 4), dan = S.map((_, i) => i).sort((a, b) => a % 2 - b % 2 || a - b).slice(0, k); S.forEach((s, i) => { s.castShadow = dan.includes(i); }); return k; };
  return { luces: S, sigue, ahorra() { const k = sombras(); if (k < 2) return false; tope = k / 2; sombras(); return true; }, nivel(n, max) { const z = Math.min({ ligera: 1024, alta: 1536, maxima: 2048 }[n], max); S.forEach((s, i) => { s.intensity = F * (n === 'ligera' ? 1.25 : 1.6); if (s.shadow.mapSize.x !== z) { s.shadow.mapSize.set(z, z); s.shadow.map?.dispose(); s.shadow.map = null; } }); niv = n; sombras(); } };
}
// lo que no recibe luz de los focos porque lleva la suya (fondos lejanos, el mar, nubes): se apaga. Con userData.luz no se toca
export function anochece(E) {
  const ya = new Set(); E.traverse(o => { for (const m of [o.material].flat()) { if (!m || ya.has(m)) continue; ya.add(m); if (m.userData.luz || m.userData.comun) continue;
    if (m.isShaderMaterial) { if (o.renderOrder !== -20) m.fragmentShader = m.fragmentShader.replace(/\}\s*$/, 'gl_FragColor.rgb*=vec3(.045,.06,.1);}'); }
    else if (m.isMeshBasicMaterial) m.color.multiply(new T.Color(.06, .075, .12)); else if (m.emissive && !m.emissiveMap) m.emissive.multiply(new T.Color(.05, .06, .1)); } });
}
// el halo de un banco de focos visto de frente: centro quemado, corona y una bruma ancha
let tH = null; const tHalo = () => tH ??= Object.assign(lienzo(256, 256, g => { const d = g.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [p, a] of [[0, 1], [.045, .95], [.09, .42], [.17, .17], [.32, .06], [.6, .018], [1, 0]]) d.addColorStop(p, `rgba(236,242,255,${a})`); g.fillStyle = d; g.fillRect(0, 0, 256, 256); g.translate(128, 128); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); const e = g.createLinearGradient(0, 0, 96, 0); e.addColorStop(0, 'rgba(236,242,255,.2)'); e.addColorStop(1, 'rgba(236,242,255,0)'); g.fillStyle = e; g.beginPath(); g.moveTo(0, -3); g.lineTo(96, 0); g.lineTo(0, 3); g.fill(); } }), { userData: { comun: true } });
export function halos(X, L, r = 30) { const m = new T.SpriteMaterial({ map: tHalo(), blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false }); m.userData.luz = 1; for (const [x, y, h, k = 1] of L) { const s = new T.Sprite(m); s.position.set(x, h, -y); s.scale.setScalar(r * k); X.E.add(s); } }
// las luces de los pueblos y las calles alrededor: puntos cálidos, cada uno con su brillo
export function lejanas(X, n = 420) {
  let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, p = [], c = [], C = new T.Color(); for (let i = 0; i < n; i++) { const g = Math.floor(r() * 26) / 26 * 6.283, a = g + (r() - .5) * .22, d = 420 + r() ** 1.6 * 1500; p.push(d * Math.cos(a), 3 + r() * r() * d * .035, d * Math.sin(a)); C.set(['#ffb765', '#ffc988', '#ffe3bd', '#dfe9ff'][Math.floor(r() * 4)]).multiplyScalar(.25 + r() * .75); c.push(C.r, C.g, C.b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); const m = new T.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, fog: false, transparent: true, opacity: .85, depthWrite: false }); m.userData.luz = 1; X.E.add(new T.Points(g, m));
}
