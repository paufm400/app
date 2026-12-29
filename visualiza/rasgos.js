// Lo que se puede elegir de quien corre, y las medidas del dibujo. Es lo mismo que en «Salida y crono» (app-salida/app/corredor.js): si cambia allí, se copia aquí.
export const EQUIPOS = {
  ESP: { n: 'España', cam: '#d3051f', det: '#ffc914', pan: '#d3051f', let: '#ffc914', dis: 'lados' },
  GER: { n: 'Alemania', cam: '#f5f5f2', det: '#d8121f', pan: '#1b1b1d', let: '#1b1b1d', dis: 'pecho', dt2: '#ffc914' },
  BEL: { n: 'Bélgica', cam: '#c8102e', det: '#1b1b1d', pan: '#1b1b1d', let: '#ffd447', dis: 'lados' },
  BRA: { n: 'Brasil', cam: '#ffd91f', det: '#0a8f43', pan: '#1c4aa8', let: '#0a7a3a', dis: 'lados' },
  CAN: { n: 'Canadá', cam: '#dc1e2b', det: '#ffffff', pan: '#1b1b1d', let: '#ffffff', dis: 'lados' },
  USA: { n: 'Estados Unidos', cam: '#1d2b5c', det: '#e02a3a', pan: '#1d2b5c', let: '#ffffff', dis: 'pecho', dt2: '#ffffff' },
  FRA: { n: 'Francia', cam: '#2146a8', det: '#ffffff', pan: '#2146a8', let: '#ffffff', dis: 'pecho', dt2: '#e02a3a' },
  GBR: { n: 'Gran Bretaña', cam: '#f5f5f2', det: '#d8182f', pan: '#1b2a5e', let: '#1b2a5e', dis: 'pecho', dt2: '#1b2a5e' },
  ITA: { n: 'Italia', cam: '#1f74d1', det: '#ffffff', pan: '#1f74d1', let: '#ffffff', dis: 'lados' },
  JAM: { n: 'Jamaica', cam: '#ffd21f', det: '#0b8a45', pan: '#1b1b1d', let: '#1b1b1d', dis: 'lados' },
  JPN: { n: 'Japón', cam: '#f5f5f2', det: '#d8121f', pan: '#d8121f', let: '#d8121f', dis: 'lados' },
  NED: { n: 'Países Bajos', cam: '#ff7a1a', det: '#ffffff', pan: '#1b2a5e', let: '#ffffff', dis: 'lados' },
  POL: { n: 'Polonia', cam: '#f5f5f2', det: '#d8182f', pan: '#d8182f', let: '#d8182f', dis: 'pecho', dt2: '#d8182f' },
  POR: { n: 'Portugal', cam: '#c8102e', det: '#0b7a3e', pan: '#0b7a3e', let: '#ffd447', dis: 'lados' }
};
// camisetas de un solo color, sin letras
for (const [k, n, cam, det, pan] of [['C1', 'Amarilla', '#ffd23f', '#1d2338', '#1d2338'], ['C2', 'Roja', '#e8503a', '#ffffff', '#1d2338'], ['C3', 'Blanca', '#ffffff', '#3d4fc4', '#1d2338'], ['C4', 'Verde', '#23a57f', '#ffffff', '#1d2338'], ['C5', 'Azul', '#3d4fc4', '#ffffff', '#1d2338'], ['C6', 'Negra', '#1d2338', '#ffffff', '#1d2338'], ['C7', 'Rosa', '#f07fb0', '#ffffff', '#1d2338']]) EQUIPOS[k] = { n, cam, det, pan, let: det, dis: 'lados', liso: 1 };
export const RASGOS = {
  cuerpo: { h: 'Hombre', m: 'Mujer' },
  piel: { p1: ['Muy clara', '#f3cfb3'], p2: ['Clara', '#e2b08a'], p3: ['Morena clara', '#c98f63'], p4: ['Morena', '#a5683f'], p5: ['Oscura', '#7a4a2c'], p6: ['Muy oscura', '#50301f'] },
  pelo: { corto: 'Corto', rapado: 'Rapado', calvo: 'Sin pelo', rizado: 'Rizado', afro: 'Afro', media: 'Media melena', largo: 'Largo suelto', coleta: 'Coleta', mono: 'Moño', trenzas: 'Dos trenzas', rastas: 'Rastas' },
  color: { negro: ['Negro', '#1d1310'], castano: ['Castaño', '#4d2c1a'], claro: ['Castaño claro', '#86572f'], rubio: ['Rubio', '#d9ab4e'], platino: ['Rubio muy claro', '#eedba6'], rojo: ['Pelirrojo', '#a8431c'], gris: ['Canoso', '#a5a3a0'], rosa: ['Rosa', '#e0559b'], azul: ['Azul', '#2f6fd0'] },
  ojos: { marron: ['Marrones', '#4a2a16'], miel: ['Miel', '#9a6a24'], verde: ['Verdes', '#4b7d48'], azul: ['Azules', '#3f7fb8'], gris: ['Grises', '#7d8a92'] },
  cara: { media: 'Ovalada', fina: 'Fina', ancha: 'Ancha' },
  nariz: { media: 'Mediana', fina: 'Fina', ancha: 'Ancha' },
  barba: { no: 'Sin barba', dias: 'De tres días', perilla: 'Perilla', completa: 'Barba completa' },
  extra: { no: 'Nada', cinta: 'Cinta en el pelo', gafas: 'Gafas de sol' }
};
export const DE_SALIDA = { cuerpo: 'h', piel: 'p4', pelo: 'corto', color: 'negro', ojos: 'marron', cara: 'media', nariz: 'media', barba: 'no', extra: 'no' };
export const figura = f => Object.fromEntries(Object.keys(RASGOS).map(k => [k, f && Object.hasOwn(RASGOS[k], f[k]) ? f[k] : DE_SALIDA[k]]));
export const mezcla = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export const oscuro = (c, k = .74) => '#' + [1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export const luz = (c, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');
export const TRONCO = [[-.075, .1, .085, 0], [-.05, .142, .112, -.008], [0, .153, .118, -.012], [.07, .143, .1, 0], [.14, .13, .092, .004], [.22, .14, .1, .006], [.31, .162, .114, .01], [.39, .177, .114, .008], [.45, .178, .096, 0], [.49, .158, .078, -.006], [.525, .105, .062, -.01], [.555, .06, .054, -.006]];
export const CABEZA = [[-.128, .022, .022, .05], [-.115, .042, .042, .04], [-.085, .062, .066, .026], [-.045, .073, .083, .014], [0, .08, .094, .004], [.045, .083, .099, -.004], [.08, .075, .089, -.006], [.106, .055, .064, -.006], [.12, .026, .034, -.006], [.125, .006, .008, -.006]];
export const TRONCA = [[-.075, .108, .09, -.004], [-.05, .152, .118, -.014], [0, .16, .122, -.016], [.07, .14, .098, 0], [.14, .117, .085, .004], [.22, .126, .094, .008], [.275, .142, .114, .02], [.32, .15, .118, .022], [.38, .156, .1, .012], [.45, .156, .084, 0], [.49, .136, .07, -.006], [.525, .088, .056, -.01], [.555, .05, .047, -.006]]; // mujer
export const corte = (T, h) => { let i = 0; while (i < T.length - 2 && h > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], u = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + u * (b[k] - v)); };
export const MUSLO = [[0, .098, 0], [.25, .094, .008], [.55, .078, .01], [.8, .06, .004], [1, .056, 0]], MALLA = [[0, .102, 0], [.25, .098, .008], [.48, .086, .01]], PIERNA = [[0, .055, 0], [.22, .059, -.016], [.42, .053, -.014], [.7, .037, -.003], [1, .031, 0]];
export const BRAZO = [[0, .051, 0], [.2, .052, 0], [.5, .046, .004], [.8, .038, 0], [1, .036, 0]], ANTE = [[0, .037, 0], [.25, .04, 0], [.65, .031, 0], [1, .025, 0]];
// los rivales: cada calle, su selección y sus rasgos
const EQ_CALLE = ['POL', 'JAM', 'NED', 'GBR', 'BEL', 'FRA', 'USA', 'ITA'], PELO_M = ['coleta', 'trenzas', 'mono', 'coleta', 'afro', 'coleta', 'rastas', 'mono'], PELO_H = ['corto', 'rastas', 'rizado', 'rapado', 'corto', 'afro', 'calvo', 'corto'];
export const eqRival = (c, mio) => EQ_CALLE[c - 1] === mio ? 'GER' : EQ_CALLE[c - 1];
export const rasgosRival = (c, sx) => { const i = c - 1; return { piel: ['p2', 'p6', 'p1', 'p5', 'p3', 'p5', 'p6', 'p2'][i], pelo: (sx === 'M' ? PELO_M : PELO_H)[i], color: ['rubio', 'negro', 'claro', 'negro', 'castano', 'negro', 'negro', 'castano'][i], ojos: ['azul', 'marron', 'verde', 'marron', 'miel', 'marron', 'marron', 'marron'][i], cara: ['fina', 'media', 'media', 'ancha', 'media', 'fina', 'media', 'media'][i], nariz: ['fina', 'ancha', 'media', 'ancha', 'media', 'media', 'ancha', 'media'][i], barba: ['no', 'perilla', 'dias', 'no', 'completa', 'no', 'dias', 'no'][i], extra: ['no', 'no', 'cinta', 'no', 'no', 'gafas', 'no', 'no'][i] }; };
export const ROPA = { malla: 'Top y mallas', braga: 'Top y braguita', culote: 'Body de culote', body: 'Body de braga' };   // solo en la figura realista de mujer
// colores sueltos, para el cuerpo realista
export const colores = (fg, eq) => { const E = EQUIPOS[eq] || EQUIPOS.ESP, Y = figura(fg); return { piel: RASGOS.piel[Y.piel][1], pelo: RASGOS.color[Y.color][1], color: E.cam, corto: E.pan, det: E.det, coleta: ['media', 'largo', 'coleta', 'mono', 'trenzas', 'rastas'].includes(Y.pelo) }; };
