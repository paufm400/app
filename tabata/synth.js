// Motor de música: 20 canciones originales que se componen a la medida del intervalo.
// Funciona igual en la página, en un Worker y en node (para las pruebas).
(function (G) {
const SR = 44100;
const ESC = { men: [0,2,3,5,7,8,10], may: [0,2,4,5,7,9,11], dor: [0,2,3,5,7,9,10], fri: [0,1,3,5,7,8,10], mix: [0,2,4,5,7,9,10] };

// Sonidos: w onda, u voces, det desafinado (cents), a/d/s/r envolvente, fc filtro (x frecuencia), fe envolvente del filtro, fd su caída, q resonancia, dr saturación, vib vibrato, fm [relación, índice, caída], ks cuerda pulsada
const SON = {
  sub:   { w:'sin', a:.004,d:.5,s:.8,r:.04, dr:2.2, g:.9 },
  bsaw:  { w:'saw', u:2,det:8,a:.003,d:.25,s:.6,r:.03, fc:3,fe:9,fd:.12,q:.35, dr:1.6, g:.7 },
  bsq:   { w:'sq', a:.003,d:.3,s:.6,r:.03, fc:4,fe:5,fd:.1,q:.2, g:.6 },
  reese: { w:'saw', u:3,det:22,a:.006,d:.5,s:.9,r:.04, fc:5,fe:2,fd:.3,q:.2, dr:2, g:.6 },
  acid:  { w:'saw', a:.003,d:.2,s:.4,r:.02, fc:2.5,fe:16,fd:.13,q:.82, dr:2.2, g:.55 },
  slap:  { w:'pul', a:.002,d:.16,s:.35,r:.03, fc:3,fe:14,fd:.06,q:.5, dr:1.5, g:.75 },
  dbs:   { w:'tri', a:.004,d:.35,s:.35,r:.05, fc:6,fe:4,fd:.08,q:.1, dr:1.6, g:1 },
  wob:   { w:'saw', u:3,det:18,a:.004,d:.5,s:.95,r:.03, fc:2,fe:0,fd:.2,q:.6, dr:3, wob:1, g:.6 },
  orgb:  { w:'sin', a:.002,d:.18,s:.3,r:.03, fm:[2,2.2,.12], dr:1.5, g:.95 },
  stab:  { w:'saw', u:3,det:14,a:.003,d:.2,s:.3,r:.08, fc:3,fe:9,fd:.12,q:.2, g:.3 },
  piano: { w:'sin', a:.002,d:.45,s:.12,r:.12, fm:[1,1.6,.22], bri:.5, g:.42 },
  pad:   { w:'saw', u:4,det:16,a:.08,d:.6,s:.8,r:.25, fc:3.2,fe:1,fd:.5,q:.1, g:.2 },
  org:   { w:'org', a:.004,d:.3,s:.75,r:.04, g:.26 },
  epi:   { w:'sin', a:.003,d:.6,s:.25,r:.15, fm:[1,1.1,.3], g:.42 },
  metal: { w:'saw', u:2,det:10,a:.01,d:.25,s:.75,r:.05, fc:7,fe:5,fd:.1,q:.1, g:.28 },
  guit:  { ks:.35, a:.001,d:9,s:1,r:.05, g:.75 },
  muted: { ks:.7, a:.001,d:.09,s:.05,r:.03, g:.9 },
  dist:  { w:'saw', u:2,det:9,a:.004,d:.5,s:.85,r:.05, fc:9,fe:0,fd:.1,q:.1, dr:6, g:.26 },
  sup:   { w:'saw', u:6,det:20,a:.006,d:.4,s:.75,r:.12, fc:9,fe:6,fd:.2,q:.1, g:.3 },
  chip:  { w:'pul', a:.001,d:.25,s:.6,r:.02, g:.24 },
  pluck: { w:'saw', u:2,det:9,a:.002,d:.16,s:.12,r:.08, fc:2.5,fe:14,fd:.09,q:.3, g:.45 },
  bell:  { w:'sin', a:.001,d:.45,s:.05,r:.2, fm:[3.5,1.6,.18], g:.4 },
  flau:  { w:'tri', a:.03,d:.2,s:.85,r:.06, vib:1, fc:5,fe:1,fd:.1,q:.1, g:.5 },
  trom:  { w:'saw', u:2,det:6,a:.02,d:.15,s:.8,r:.05, vib:.6, fc:3,fe:5,fd:.1,q:.1, g:.4 },
  acor:  { w:'pul', u:2,det:14,a:.012,d:.2,s:.85,r:.04, vib:.4, fc:7,fe:2,fd:.1,q:.1, g:.3 },
  hoov:  { w:'saw', u:4,det:34,a:.01,d:.3,s:.85,r:.07, fc:7,fe:3,fd:.2,q:.2, dr:2, g:.3 },
};

// Percusión: x golpe, X acento, - flojo. Bajo: 1 raíz, 3, 5, 7, 8 octava, s quinta de abajo, _ sigue.
// Acordes: x acorde, 1-6 nota suelta del acorde, _ sigue. Melodía: grado:duración en semicorcheas, r silencio.
const C = [
 { id:'arranque', n:'Arranque', g:'Electro house', bpm:128, key:41, esc:'men', prog:'1 6 3 7',
   k:'x...x...x...x...', c:'....x.......x...', h:'--x---x---x---x-', o:'..x...x...x...x.',
   b:['bsaw','..1...1...1.8.1.'], a:['stab','x..x..x...x..x..'], l:['sup','8:3 8:3 7:2 5:3 5:3 7:2 | 8:3 10:3 9:2 8:4 7:4','5:2 r:1 5:2 r:1 5:2 7:4 8:4 | 10:3 9:3 8:2 7:8'], bomb:.6 },
 { id:'ultravioleta', n:'Ultravioleta', g:'Eurodance', bpm:140, key:45, esc:'men', prog:'1 6 3 7',
   k:'x...x...x...x...', c:'....x.......x...', h:'x.-.x.-.x.-.x.-.', o:'..x...x...x...x.',
   b:['bsaw','..11..11..11..18'], a:['pluck','1.3.2.4.3.5.4.2.'], l:['sup','5:3 8:3 7:2 8:2 9:2 10:4 | 9:3 8:3 7:2 5:8','12:3 10:3 8:2 10:4 9:4 | 8:3 7:3 8:2 9:8'], bomb:.55 },
 { id:'martillo', n:'Martillo', g:'Techno', bpm:134, key:38, esc:'fri', prog:'1 1 1 2',
   k:'X...X...X...X...', c:'....x.......x..-', h:'-.x.-.x.-.x.-.xx', o:'..x...x...x...x.', w:'x..x..x..x..x.x.',
   b:['acid','1.11.8113.11.215'.replace('2','3')], a:['stab','...x.....x......'], l:['hoov','1:6 2:2 1:8 | 1:6 3:2 2:8','r:2 8:1 r:1 8:1 r:3 9:2 8:6 | r:2 8:1 r:1 8:1 r:3 6:8'], bomb:.65 },
 { id:'barrio', n:'Barrio alto', g:'Reguetón', bpm:96, key:43, esc:'men', prog:'1 6 3 7',
   k:'X...x...X...x...', s:'...x..x....x..x.', h:'x.-.x.-.x.-.x.-.', r:'..-...-...-...-.', 
   b:['sub','1__1__1.1__1__8.'], a:['pluck','1.3.4.3.1.3.5.3.'], l:['flau','5:3 5:3 4:2 3:3 4:3 5:2 | 7:3 5:3 4:2 3:8','8:2 8:1 7:3 5:2 7:3 5:3 4:2 | 3:3 4:3 5:2 1:8'], bomb:.3 },
 { id:'malecon', n:'Malecón', g:'Salsa', bpm:104, key:45, esc:'men', prog:'1 4 5M 1',
   k:'x.....x.x.....x.', w:'x..x..x...x.x...', b2:'x...x.x.x...x.x.', q:'-.x.-.xx-.x.-.xx', r:'x.-xx.-xx.-xx.-x',
   b:['dbs','1.....5_..8___5.'], a:['piano','3.24.32.43.24.3.'], l:['trom','5:2 r:2 5:1 6:1 5:2 r:2 8:4 r:2 | 7:2 r:1 6:2 r:1 5:2 4:4 r:4','12:1 r:1 12:1 r:1 10:2 8:2 r:2 9:2 8:4 | 7:3 8:3 9:2 8:4 r:4'], bomb:0 },
 { id:'candela', n:'Candela', g:'Cumbia', bpm:100, key:40, esc:'men', prog:'1 7 6 5M',
   k:'x.......x.......', s:'....-.x.....-.x.', r:'x.xxx.xxx.xxx.xx', q:'..x...xx..x...xx', b2:'....x.......x...',
   b:['dbs','1___..5_1___..8_'], a:['org','....x.x.....x.x.'], l:['acor','5:2 5:2 4:2 5:2 8:4 7:4 | 7:2 7:2 5:2 7:2 5:8','8:2 9:2 10:4 9:2 8:2 7:4 | 8:2 7:2 5:2 4:2 5:8'], bomb:0 },
 { id:'pabellon', n:'Pabellón', g:'Drum and bass', bpm:172, key:41, esc:'men', prog:'1 6 7 1',
   k:'X.........x.....', s:'....X..-.-..X..-', h:'x.x.x.x.x.x.x.x.', r:'..-...-...-...-.',
   b:['reese','1_____1_..5_7___'], a:['pad','x_______________'], l:['pluck','8:3 7:3 5:2 7:3 5:3 3:2 | 4:3 5:3 7:2 5:8','12:4 10:4 8:4 7:4 | 8:6 7:2 5:8'], bomb:.35 },
 { id:'pantera', n:'Paso de pantera', g:'Funk', bpm:112, key:40, esc:'dor', prog:'1 1 4 1', sw:.12,
   k:'X..x......x..x..', s:'....X..-.-..X..-', h:'x-x-x-x-x-x-x-x-', o:'..............x.',
   b:['slap','1..1..8.7.5..3.5'], a:['muted','..x-.xx.x-.x..xx'.replace(/-/g,'.')], l:['trom','r:4 8:1 r:1 8:1 r:1 7:2 8:2 r:4 | r:4 5:1 r:1 7:1 r:1 8:4 r:4','10:2 8:2 r:2 8:1 r:1 7:1 8:1 r:6 | 5:2 7:2 8:2 10:2 8:4 r:4'], bomb:0 },
 { id:'bola', n:'Bola de espejos', g:'Disco', bpm:122, key:45, esc:'men', prog:'1 4 7 3',
   k:'X...X...X...X...', s:'....x.......x...', c:'....x.......x...', h:'x.-.x.-.x.-.x.-.', o:'..x...x...x...x.',
   b:['bsq','1.8.1.8.1.8.1.8.'], a:['guit','..x.x..x..x.x.x.'], l:['sup','8:2 9:2 10:4 9:2 8:2 7:4 | 5:2 7:2 8:4 7:8','12:6 10:2 12:4 10:4 | 9:6 8:2 9:8'], bomb:.3 },
 { id:'recreativos', n:'Recreativos', g:'8 bits', bpm:150, key:48, esc:'may', prog:'1 5 6 4',
   k:'x...x...x...x...', s:'....x.......x...', h:'x.x.x.x.x.x.x.x.',
   b:['bsq','1.1.8.1.1.1.8.5.'], a:['chip','1234123412341234'], l:['chip','8:2 10:2 12:2 10:2 13:4 12:4 | 9:2 12:2 11:2 9:2 7:4 9:4','15:2 14:2 15:2 12:2 10:4 12:4 | 13:3 12:3 10:2 9:4 8:4'], bomb:0 },
 { id:'cuero', n:'Cuero y asfalto', g:'Rock', bpm:138, key:40, esc:'men', prog:'1 1 6 7',
   k:'X.....x.X.x.....', s:'....X.......X...', h:'X.x.X.x.X.x.X.x.', pot:1,
   b:['bsaw','1.1.1.1.1.1.1.1.'], a:['dist','x_x_x.x_x_x.x_x_'], l:['dist','8:2 10:2 11:4 10:2 8:2 7:4 | 8:3 7:3 5:2 7:8','12:2 r:1 12:2 r:1 11:2 10:4 8:4 | 10:2 11:2 12:4 14:8'], bomb:0 },
 { id:'sprint', n:'Último sprint', g:'Hardstyle', bpm:150, key:42, esc:'men', prog:'1 6 7 5', dur:1,
   k:'X...X...X...X...', c:'....x.......x...', h:'..x...x...x...x.', 
   b:['reese','..11..11..11..11'], a:['pad','x_______x_______'], l:['hoov','8:4 10:4 9:2 8:2 7:4 | 5:4 8:4 7:8','12:4 11:2 10:2 12:4 10:4 | 9:4 10:2 9:2 7:8'], bomb:.6 },
 { id:'amanecer', n:'Amanecer en la pista', g:'Trance', bpm:138, key:45, esc:'men', prog:'1 6 3 7',
   k:'x...x...x...x...', c:'....x.......x...', h:'-.x.-.x.-.x.-.x.', o:'..x...x...x...x.',
   b:['bsaw','.111.111.111.111'], a:['pluck','1.3.5.3.4.2.5.3.'], l:['sup','12:6 10:6 8:4 | 9:6 10:6 7:4','8:4 9:4 10:6 12:2 | 14:6 12:6 10:4'], bomb:.65 },
 { id:'hormigon', n:'Hormigón', g:'Trap', bpm:140, key:37, esc:'men', prog:'1 1 6 5M',
   k:'X......x..x.....', c:'........X.......', h:'x.x.x.xxx.x.xxx.', 
   b:['sub','1______1__1_____'], a:['bell','1...3...2...4...'], l:['bell','8:4 7:2 8:2 5:8 | 6:4 5:2 3:2 5:8','12:2 10:2 8:4 7:4 8:4 | 10:2 8:2 7:4 5:8'], bomb:0 },
 { id:'bajofondo', n:'Bajo fondo', g:'Dubstep', bpm:140, key:40, esc:'men', prog:'1 1 6 7', dur:1,
   k:'X.........x.....', s:'........X.......', h:'x..x..x.x..x..x.', 
   b:['wob','1_____1_3___5_7_'], a:['stab','x...............'], l:['hoov','r:8 8:2 7:2 8:4 | r:8 10:2 8:2 7:4','8:1 r:1 8:1 r:5 5:2 7:2 8:4 | 8:1 r:1 8:1 r:5 10:4 7:4'], bomb:.2 },
 { id:'autopista', n:'Autopista', g:'Synthwave', bpm:118, key:45, esc:'men', prog:'6 7 1 1',
   k:'X...X...X...X...', s:'....X.......X...', h:'x.x.x.x.x.x.x.x.', gate:1,
   b:['bsaw','1.111.111.111.18'], a:['pad','x_______________'], l:['acor','8:6 7:2 5:8 | 8:4 9:4 10:8','12:6 10:2 9:4 8:4 | 7:6 8:2 9:8'], bomb:.4 },
 { id:'tablao', n:'Tablao', g:'Flamenco pop', bpm:126, key:45, esc:'men', prog:'1 7 6 5M',
   k:'X..x..x.X..x..x.', c:'..x.x.x...x.x.x.', q:'x.--x.-xx.--x.-x', r:'--x---x---x---x-',
   b:['dbs','1..1..5.1..1..5.'], a:['guit','x.xx.xx.x.xxx.xx'], l:['guit','8:1 9:1 8:1 7:1 8:4 7:2 6:2 5:4 | 8:2 7:2 6:2 5:2 5:8','12:2 11:1 10:1 11:2 10:1 9:1 10:4 r:4 | 9:1 8:1 9:1 8:1 7:2 6:2 5:8'], bomb:0 },
 { id:'comparsa', n:'Comparsa', g:'Batucada', bpm:128, key:43, esc:'mix', prog:'1 7 4 1',
   k:'x..xX..xx..xX..x', s:'x-xx-xx-x-xx-xx-', q:'x.x..xx.x.x.xx..', b2:'x.x..x.xx.x..x.x', r:'xxxxxxxxxxxxxxxx', t:'....x.......x.x.',
   b:['dbs','1..11..51..11..5'], a:['guit','x..x..x.x..x.x..'], l:['trom','5:2 r:1 5:2 r:1 5:2 6:2 7:2 5:4 | 8:3 7:3 6:2 5:8','8:2 9:2 10:2 9:2 8:4 r:4 | 10:3 9:3 8:2 7:4 5:4'], bomb:0 },
 { id:'sabana', n:'Sabana', g:'Afro house', bpm:122, key:43, esc:'dor', prog:'1 1 7 4',
   k:'X...X...X...X...', c:'....-..x....-..x', r:'x-xxx-xxx-xxx-xx', q:'x..x..x...x.x..x', w:'..x..x....x..x..', o:'..x...x...x...x.',
   b:['orgb','1..1..5...7.8..5'], a:['epi','..x..x....x..x..'], l:['flau','5:2 7:2 8:4 7:2 5:2 4:4 | 5:2 4:2 3:2 1:2 3:8','8:3 8:3 10:2 8:4 7:4 | 5:3 5:3 7:2 5:8'], bomb:.35 },
 { id:'azotea', n:'Azotea', g:'House con piano', bpm:124, key:48, esc:'may', prog:'6 4 1 5',
   k:'X...X...X...X...', c:'....x.......x...', h:'x.-xx.-xx.-xx.-x', o:'..x...x...x...x.', sw:.08,
   b:['orgb','..1..1..1..1..8.'], a:['piano','x..x..x..x..x.x.'], l:['pluck','10:2 9:2 8:2 r:2 10:2 12:2 10:4 | 9:2 8:2 6:2 r:2 8:8','12:3 12:3 13:2 12:4 10:4 | 9:3 10:3 9:2 8:8'], bomb:.4 },
];

// ---------- síntesis ----------
let semilla = 7; const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 1073741823.5 - 1;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const blep = (t, dt) => t < dt ? (t /= dt, t + t - t * t - 1) : t > 1 - dt ? (t = (t - 1) / dt, t * t + t + t + 1) : 0;

function nota(tipo, midi, dur) {
  const p = SON[tipo], f = hz(midi), n = Math.ceil((dur + p.r) * SR), out = new Float32Array(n), u = p.u || 1, nd = dur * SR;
  if (p.ks) { // cuerda pulsada
    const L = Math.max(2, Math.ceil(SR / f)), buf = new Float32Array(L), raz = f * (L + .45) / SR; let ant = 0; // raz corrige la afinación
    for (let i = 0; i < L; i++) { ant = ant * .45 + rnd() * .55; buf[i] = ant; }
    const cae = Math.pow(.001, 1 / (f * (2.2 - p.ks))); let j = 0, v0 = 0, v1 = 0, hechas = 0;
    const paso = () => { const j2 = j + 1 === L ? 0 : j + 1, v = buf[j]; buf[j] = (v * .55 + buf[j2] * .45) * cae; j = j2; return v; };
    for (let i = 0; i < n; i++) { const x = i * raz; while (hechas <= x + 1) { v0 = v1; v1 = paso(); hechas++; } out[i] = (v0 + (v1 - v0) * (x + 2 - hechas)) * 1.6; }
  } else {
    const fase = [], inc = []; for (let i = 0; i < u; i++) { fase.push(u > 1 ? (i * .377) % 1 : 0); inc.push(f / SR * Math.pow(2, (u > 1 ? (i / (u - 1) * 2 - 1) * (p.det || 0) : 0) / 1200)); }
    const gu = 1 / Math.sqrt(u); let lo = 0, ba = 0, fmf = 0, g1 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR; let v = 0; const vib = p.vib ? 1 + Math.sin(t * 34) * .004 * p.vib * Math.min(1, t * 5) : 1;
      for (let k = 0; k < u; k++) {
        const dt = inc[k] * vib; let x = fase[k];
        if (p.w === 'saw') v += 2 * x - 1 - blep(x, dt);
        else if (p.w === 'sq' || p.w === 'pul') { const an = p.w === 'sq' ? .5 : .28; let y = x + 1 - an; if (y >= 1) y -= 1; v += (x < an ? 1 : -1) + blep(x, dt) - blep(y, dt); }
        else if (p.w === 'tri') v += 4 * Math.abs(x - .5) - 1;
        else if (p.w === 'org') { const w = x * 6.2832; v += Math.sin(w) + .6 * Math.sin(2 * w) + .4 * Math.sin(3 * w) + .25 * Math.sin(4 * w); }
        else { let m = 0; if (p.fm) { fmf += dt * p.fm[0]; m = Math.sin(fmf * 6.2832) * p.fm[1] * Math.exp(-t / p.fm[2]); } v += Math.sin(x * 6.2832 + m); if (p.bri) v += p.bri * Math.exp(-t * 7) * Math.sin(x * 12.5664 + m); }
        x += dt; fase[k] = x >= 1 ? x - 1 : x;
      }
      v *= gu;
      if (p.fc) { // filtro de estado variable
        let c = f * (p.fc + p.fe * Math.exp(-t / p.fd)); if (p.wob) c = f * (3 + 16 * Math.pow(.5 - .5 * Math.cos(t * 6.2832 * 4.667), 2));
        const g = 2 * Math.sin(Math.PI * Math.min(c, 7000) / SR), q = 1.4 - p.q * 1.25;
        lo += g * ba; const hi = v - lo - q * ba; ba += g * hi; v = lo;
      }
      if (p.dr) v = Math.tanh(v * p.dr) / Math.sqrt(p.dr);
      out[i] = v;
    }
  }
  for (let i = 0; i < n; i++) {
    const t = i / SR; let e = t < p.a ? t / p.a : p.s + (1 - p.s) * Math.exp(-(t - p.a) / p.d * 2.2);
    if (i > nd) e *= Math.max(0, 1 - (i - nd) / (p.r * SR)); out[i] *= e * p.g;
  }
  return out;
}

function golpe(t, c) {
  const mk = (s, f) => { const o = new Float32Array(Math.ceil(s * SR)); let st = { l: 0, l2: 0, ph: 0 }; for (let i = 0; i < o.length; i++) o[i] = f(i / SR, st) * Math.min(1, (o.length - i) / 200); return o; };
  const hp = (x, s, k) => { s.l += k * (x - s.l); return x - s.l; };
  const tono = (f0, f1, cae) => (x, s) => { s.ph += (f1 + (f0 - f1) * Math.exp(-x / cae)) / SR; return Math.sin(s.ph * 6.2832); };
  switch (t) {
    case 'k': { const o = c.dur ? tono(260, 48, .035) : tono(190, 47, .03); return mk(c.dur ? .34 : .3, (x, s) => Math.tanh(o(x, s) * (c.dur ? 4.5 : 1.8) * Math.exp(-x * (c.dur ? 6 : 9))) + rnd() * .25 * Math.exp(-x * 400)); }
    case 's': return mk(.24, (x, s) => { s.ph += 190 / SR; return (hp(rnd(), s, .12) * Math.exp(-x * (c.pot ? 13 : 19)) * .8 + Math.sin(s.ph * 6.2832 + 2 * Math.exp(-x * 60)) * Math.exp(-x * 26) * .75) * .85; });
    case 'c': return mk(.26, (x, s) => { const e = x < .03 ? Math.exp(-(x % .01) * 260) : Math.exp(-(x - .03) * 21); const v = hp(rnd(), s, .16); s.l2 += .5 * (v - s.l2); return s.l2 * e * 1.15; });
    case 'h': return mk(.06, (x, s) => hp(hp(rnd(), s, .65), { l: 0 }, .1) * Math.exp(-x * 75) * .5);
    case 'o': return mk(.2, (x, s) => hp(rnd(), s, .6) * Math.exp(-x * 16) * .4);
    case 'r': return mk(.07, (x, s) => hp(rnd(), s, .5) * Math.min(1, x * 110) * Math.exp(-x * 48) * .4);
    case 'w': return mk(.07, (x, s) => { s.ph += 2350 / SR; return (Math.sin(s.ph * 6.2832) + .4 * Math.sin(s.ph * 9.7)) * Math.exp(-x * 65) * .42; });
    case 'b2': return mk(.16, (x, s) => { s.ph += 1; const q = f => (s.ph * f / SR) % 1 < .5 ? 1 : -1; return (q(562) + q(845)) * Math.exp(-x * 24) * .13; });
    case 'q': { const o = tono(360, 300, .02); return mk(.18, (x, s) => (o(x, s) * Math.exp(-x * 21) + rnd() * .3 * Math.exp(-x * 220)) * .6); }
    case 't': { const o = tono(190, 105, .06); return mk(.32, (x, s) => (o(x, s) * Math.exp(-x * 9) + rnd() * .15 * Math.exp(-x * 120)) * .9); }
    case 'cr': return mk(1.5, (x, s) => hp(rnd(), s, .55) * Math.exp(-x * 3.2) * .42);
  }
}

// Ajusta el tempo para que en 'seg' quepa un número entero de tiempos
function encaje(bpm, seg) {
  const ideal = seg * bpm / 60, m = seg >= 20 ? 4 : seg >= 10 ? 2 : 1, tiempos = Math.max(1, Math.round(ideal / m) * m);
  return { tiempos, bpm: tiempos * 60 / seg };
}

// tipo 't' trabajo, 'd' descanso; v variante (0 o 1). Devuelve [izq, der]
function componer(idc, tipo, seg, v) {
  const c = C.find(x => x.id === idc) || C[0]; semilla = 7;
  const { tiempos, bpm } = encaje(c.bpm, seg), N = Math.round(seg * SR), paso = 60 / bpm / 4, pasos = tiempos * 4;
  const trab = tipo === 't', L = new Float32Array(N), R = new Float32Array(N), bat = new Float32Array(N), eco = new Float32Array(N), caja = new Map();
  const saca = (k, f) => { let x = caja.get(k); if (!x) caja.set(k, x = f()); return x; };
  const mete = (dst, s, t, g) => { let i = Math.round(t * SR), j = 0; if (i < 0) { j = -i; i = 0; } const m = Math.min(s.length - j, N - i); for (let k = 0; k < m; k++) dst[i + k] += s[j + k] * g; };
  const pan = (s, t, g, p, e) => { mete(L, s, t, g * (1 - p)); mete(R, s, t, g * (1 + p)); if (e) mete(eco, s, t, g * e); };
  const T = i => i * paso + (i % 2 ? (c.sw || 0) * paso : 0);
  const esc = ESC[c.esc], grado = d => { const z = d - 1, o = Math.floor(z / 7); return c.key + 12 * o + esc[z - o * 7]; };
  const prog = c.prog.split(' ').map(x => { const d = parseInt(x), a = [grado(d), grado(d + 2), grado(d + 4)]; if (x.endsWith('M')) a[1] = a[0] + 4; while (a[0] > c.key + 7) for (let i = 0; i < 3; i++) a[i] -= 12; return a; });
  const compases = Math.ceil(pasos / 16), ac = b => prog[b % prog.length];
  const larga = (pat, i) => { let n = 1; while (i + n < 16 && pat[i + n] === '_') n++; return n; };
  const bombos = [];

  // Batería
  const niv = { k: .8, s: .8, c: .7, h: .8, o: .75, r: .8, w: .6, b2: .7, q: .75, t: .7 }, pn = { h: .2, o: -.15, r: -.35, w: .4, b2: .3, q: -.3 };
  if (trab) mete(bat, saca('cr', () => golpe('cr', c)), 0, .8);
  for (let i = 0; i < pasos; i++) {
    const b = i >> 4, s = i & 15, fin = pasos - i, relleno = trab && (b % 4 === 3 && s >= 12 || fin <= 8);
    if (trab && b && b % 8 === 0 && !s) mete(bat, saca('cr', () => golpe('cr', c)), T(i), .6);
    for (const q in niv) {
      if (!c[q] || typeof c[q] !== 'string') continue; const x = c[q][s]; if (x === '.' || !x) continue;
      if (!trab && !'hrwq'.includes(q)) continue; if (relleno && 'sc'.includes(q)) continue;
      const g = niv[q] * (x === 'X' ? 1.1 : x === '-' ? .45 : .9) * (trab ? 1 : .45), smp = saca(q, () => golpe(q, c));
      if (q === 'k') bombos.push(T(i));
      if (pn[q]) pan(smp, T(i), g, pn[q]); else mete(bat, smp, T(i), g);
    }
    if (relleno) { const s1 = saca('s', () => golpe('s', c)), t1 = saca('t', () => golpe('t', c)); if (fin <= 8) mete(bat, s1, T(i), .35 + .5 * (1 - fin / 8)); else mete(bat, s % 2 ? s1 : t1, T(i), .6); }
  }
  // Bajo
  const son = (k, m, d) => saca(k + m + '|' + d.toFixed(3), () => nota(k, m, d));
  for (let b = 0; b < compases; b++) {
    const a = ac(b), [k, pat] = c.b; let raiz = a[0] - 12; while (raiz < 29) raiz += 12; while (raiz > 43) raiz -= 12;
    if (!trab) { if (b % 2 === 0 || prog.length > 1) if (b * 16 < pasos) mete(bat, son(k === 'wob' || k === 'acid' ? 'sub' : k, raiz, paso * 14), T(b * 16), .45); continue; }
    for (let s = 0; s < 16 && b * 16 + s < pasos; s++) {
      const x = pat[s], o = { 1: 0, 3: a[1] - a[0], 5: 7, 7: 10, 8: 12, s: -5 }[x]; if (o === undefined) continue;
      const n = larga(pat, s), y = son(k, raiz + o, paso * (n > 1 ? n * .95 : .85)); pan(y, T(b * 16 + s), .42, 0);
    }
  }
  // Acordes y arpegios
  for (let b = 0; b < compases; b++) {
    const a = ac(b).map(x => { while (x < 55) x += 12; while (x > 68) x -= 12; return x; }).sort((x, y) => x - y), ton = [...a, ...a.map(x => x + 12)], [k, pat] = c.a;
    if (!trab) { if (b * 16 < pasos) { const d = Math.min(16, pasos - b * 16) * paso; a.forEach((m, i) => pan(son('pad', m, d * .96), T(b * 16), .55, (i - 1) * .4, .4)); if ((k === 'pluck' || k === 'bell' || k === 'piano' || k === 'guit' || k === 'epi' || k === 'chip')) for (let s = 0; s < 16 && b * 16 + s < pasos; s += 4) pan(son(k, ton[(s / 4 * 2 + b) % 6], paso * 3), T(b * 16 + s), .4, .2, .6); } continue; }
    for (let s = 0; s < 16 && b * 16 + s < pasos; s++) {
      const x = pat[s]; if (x === '.' || x === '_') continue; const n = larga(pat, s), d = paso * (n > 1 ? n * .95 : .8), t = T(b * 16 + s);
      if (x === 'x') { const tt = k === 'dist' ? [a[0] - 12, a[0] - 5, a[0]] : k === 'metal' ? [a[0], a[0] + 7] : a; tt.forEach((m, i) => pan(son(k, m, d), t + (k === 'guit' ? i * .009 : 0), .6, (i - 1) * .45, .15)); }
      else pan(son(k, ton[+x - 1], d), t, .75, s % 4 ? .3 : -.3, .25);
    }
  }
  // Melodía: cada 8 compases cambia de frase
  if (trab) {
    const fr = c.l.slice(1).map(x => x.split('|').map(y => y.trim().split(/\s+/).map(z => z.split(':'))));
    for (let b = 0; b < compases; b++) {
      const f = fr[((b >> 2) + v) % 2], comp = f[b % f.length]; let s = 0;
      for (const [d, n] of comp) {
        const i = b * 16 + s; s += +n; if (d === 'r' || i >= pasos) continue; let m = grado(+d); while (m < 60) m += 12; if (c.l[0] === 'dist' || c.l[0] === 'trom') while (m > 79) m -= 12;
        pan(son(c.l[0], m, paso * n * .92), T(i), .62, 0, .38);
      }
    }
  }
  // Subida al final del descanso
  if (!trab) {
    const d = Math.min(3, seg * .6), n0 = Math.floor((seg - d) * SR); let l = 0, ph = 0;
    for (let i = n0; i < N; i++) { const x = (i - n0) / (N - n0); l += (.02 + .5 * x * x) * (rnd() - l); ph += (180 + 900 * x * x) / SR; const y = (l * .9 + (2 * (ph % 1) - 1) * .08) * x * x * .6; L[i] += y; R[i] += y; }
    const s1 = golpe('s', c); for (let i = Math.max(0, pasos - 16); i < pasos; i++) { const x = 1 - (pasos - i) / 16; if (x > .5 || i % 2 === 0) mete(bat, s1, T(i), .1 + .4 * x); }
  }
  // Bombeo con el bombo
  if (trab && c.bomb) { const h = paso * 3.2 * SR; for (const t of bombos) { const i0 = Math.round(t * SR); for (let j = 0; j < h && i0 + j < N; j++) { const g = 1 - c.bomb * Math.pow(1 - j / h, 1.6); L[i0 + j] *= g; R[i0 + j] *= g; } } }
  // Eco de corchea con puntillo y sala
  const D = Math.round(paso * 3 * SR); for (let i = D; i < N; i++) eco[i] += eco[i - D] * .38;
  const sala = (ls, dst) => { for (const l of ls) { const buf = new Float32Array(l); let j = 0, lp = 0; for (let i = 0; i < N; i++) { const y = buf[j]; lp += .45 * (y - lp); buf[j] = eco[i] * .5 + bat[i] * .02 + lp * .78; dst[i] += y * .13; if (++j === l) j = 0; } } };
  sala([1557, 1811, 2143, 2411], L); sala([1613, 1867, 2089, 2473], R);
  for (let i = D; i < N; i++) { const e = eco[i - D] * .3; L[i] += e * (i / D & 1 ? 1 : .4); R[i] += e * (i / D & 1 ? .4 : 1); }
  // Mezcla: se iguala el volumen de todas y se redondean los picos
  // (menos graves y más brillo, para que se oiga bien en el altavoz del móvil)
  let sum = 0; for (const X of [L, R]) { let lo = 0, al = 0; for (let i = 0; i < N; i++) { const x = X[i] + bat[i]; lo += .021 * (x - lo); al += .3 * (x - al); X[i] = x - lo * .42 + (x - al) * 1.1; } }
  for (let i = 0; i < N; i++) { sum += L[i] * L[i] + R[i] * R[i]; }
  const g = (trab ? .3 : .15) / Math.sqrt(sum / N / 2 + 1e-9), f = Math.round(.006 * SR);
  for (let i = 0; i < N; i++) { const e = Math.min(1, i / 40, (N - i) / f); L[i] = Math.tanh(L[i] * g * 1.1) * .92 * e; R[i] = Math.tanh(R[i] * g * 1.1) * .92 * e; }
  return [L, R];
}
G.Musica = { C, componer, encaje, SR };
if (typeof WorkerGlobalScope !== 'undefined' && G instanceof WorkerGlobalScope)
  G.onmessage = e => { const { n, a } = e.data; try { const r = componer(...a); G.postMessage({ n, r }, r.map(x => x.buffer)); } catch (x) { G.postMessage({ n, error: String(x) }); } };
})(typeof globalThis !== 'undefined' ? globalThis : self);
