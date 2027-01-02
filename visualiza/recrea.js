// Recrear una carrera medida: todos los atletas, con su calle, sus tiempos de paso y sus pasos. Se lee del archivo de Análisis de Carreras,
// del informe en PDF que sacan esa app y Entrenador, o de las carreras que ya guarda Entrenador en este aparato. Aquí no se envía nada a ningún sitio.
import { PRUEBAS, puntos, calles } from './carrera.js';
import { patron } from './patron.js';

const num = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return x > 0 && isFinite(x) ? x : null; }, tx = (v, n) => typeof v === 'string' || typeof v === 'number' ? String(v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) : '';
const llano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const tiempo = s => { const q = String(s).trim().match(/^(?:(\d+)[:'’])?(\d{1,3})[,."”](\d{1,3})$/); return q ? +(q[1] || 0) * 60 + parseFloat(q[2] + '.' + q[3]) : null; };

// ---------- una carrera tal como la guarda Análisis de Carreras → la forma de aquí. null: no se puede correr en esta app ----------
// { p, sx, compe, ronda, lugar, dia, viento, cub, P: puntos, A: [{ n, calle, T, t, ps }] por orden de llegada, sin: quienes no tienen marca }
export function deAC(c) {
  const Q = c && PRUEBAS[c.prueba]; if (!Q || Q.relevo || !Array.isArray(c.filas)) return null; let P = Array.isArray(c.P) ? c.P.map(Number) : []; if (!P.length || P.some((x, i) => !(x > 0) || (i && x <= P[i - 1]) || x > Q.D)) P = [Q.D]; if (P.at(-1) !== Q.D) P.push(Q.D);
  const A = [], sin = []; for (const f of c.filas.slice(0, 24)) { if (!f) continue; const k = P.length - 1, t = P.map((_, i) => num((f.t || [])[i])); t[k] = num(f.of) || t[k]; const n = tx(f.n, 60) || 'Atleta'; if (!(t[k] > Q.D / 12.6) || t[k] > Q.D / 2) { sin.push(n); continue; }
    let a = 0, ult = 0; t.forEach((x, i) => { if (x == null) return; if (x <= a || (P[i] - ult) / (x - a) > 13 || (i < k && x >= t[k])) { if (i < k) t[i] = null; return; } a = x; ult = P[i]; });   // un tiempo imposible no se usa
    const ca = parseInt(f.calle, 10); A.push({ n, calle: ca >= 1 && ca <= 9 ? ca : 0, T: t[k], t, ps: P.map((_, i) => num((f.p || [])[i])) }); }
  if (!A.length) return null; A.sort((a, b) => a.T - b.T);
  return { p: c.prueba, sx: Q.sexo || (c.sx === 'H' || c.sx === 'M' ? c.sx : ''), compe: tx(c.compe, 80), ronda: tx(c.ronda, 60), lugar: tx(c.lugar, 80), dia: /^\d{4}-\d\d-\d\d$/.test(c.dia) ? c.dia : '', viento: tx(c.viento, 12), cub: c.cub === 2 || c.prueba === '60 m' ? 1 : 0, P, A, sin };
}
export function deArchivo(texto) { let j; try { j = JSON.parse(String(texto).replace(/^\ufeff/, '')); } catch { return null; } if (!j || j.app !== 'analisis-de-carreras' || !Array.isArray(j.carreras)) return null; return deLista(j.carreras); }
export const deLista = L => (Array.isArray(L) ? L : []).slice(0, 20000).filter(c => c && c.tipo !== 'serie' && !c.ej).map(deAC).filter(Boolean).sort((a, b) => b.dia.localeCompare(a.dia));
// el enlace que abre Análisis de Carreras: la carrera va detrás de la almohadilla, y esa parte de la dirección no sale del aparato
export function deEnlace(h) { const q = /^#c=([\w-]{20,60000})$/.exec(h || ''); if (!q) return null; try { const b = atob(q[1].replace(/-/g, '+').replace(/_/g, '/')); return deArchivo(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0)))) || []; } catch { return []; } }

// ---------- el informe en PDF ----------
// hojas: una lista por hoja con [x, y, ancho, texto] de cada trozo. Las tablas se reconocen por su título y por la cabecera
const filasDe = h => { const F = []; for (const q of h.filter(q => q[3].trim()).sort((a, b) => b[1] - a[1] || a[0] - b[0])) { const u = F[F.length - 1]; if (u && Math.abs(u.y - q[1]) < 2.2) u.L.push(q); else F.push({ y: q[1], L: [q] }); } F.forEach(f => f.L.sort((a, b) => a[0] - b[0])); return F; };
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], RAYA = /^[—–-]$/, FUERA = /^(media|referencia|ref\b|mejor|record|minima)/;
const cen = q => q[0] + q[2] / 2, cerca = (C, q) => { let k = -1, d = 1e9; C.forEach((c, i) => { const e = Math.abs(cen(c) - cen(q)); if (e < d) { d = e; k = i; } }); return k; };
export function deInforme(hojas) {
  const H = hojas.map(filasDe), todo = H.flat(); let p = '', ronda = '', compe = '', lugar = '', dia = '', sx = '', viento = '', cub = 0;
  const cab = (H[0] || []).map(f => f.L.map(q => q[3].trim()).join(' ')), i0 = cab.findIndex(s => /^\d{2,3} m( vallas)?( · |$)/.test(s)); if (i0 < 0) return null;
  { const T = cab[i0].split(' · '); p = T[0].trim(); ronda = T.slice(1).join(' · '); if (!PRUEBAS[p]) return { otra: p };
    const Z = (cab[i0 + 1] || '').split(' · '), d = /^(\d{1,2}) de ([a-z]+) de (\d{4})$/, k = Z.findIndex(s => d.test(s)); if (k >= 0) { const [, a, m, b] = d.exec(Z[k]); if (MES.includes(m)) dia = `${b}-${String(MES.indexOf(m) + 1).padStart(2, '0')}-${a.padStart(2, '0')}`; Z.length = k; } compe = Z[0] || ''; lugar = Z.slice(1).join(', '); }
  for (let i = 0; i < (H[0] || []).length - 1; i++) { const f = H[0][i], g = H[0][i + 1]; f.L.forEach(q => { const v = g.L.find(z => Math.abs(z[0] - q[0]) < 6) || g.L[f.L.indexOf(q)]; if (!v) return; if (q[3].trim() === 'Categoría') sx = /mujer|femen/i.test(v[3]) ? 'M' : /hombre|mascul/i.test(v[3]) ? 'H' : ''; if (q[3].trim() === 'Viento') viento = v[3].replace(/ ?m\/s/, '').trim(); if (/cubierta/i.test(v[3])) cub = 1; }); }
  // clasificación: puesto, atleta, calle y marca
  const A = []; let C = null; const nomDe = (f, x) => f.L.filter(q => q[0] + q[2] < x + 1 && !/^\d+\.?º?ª?$/.test(q[3].trim())).map(q => q[3].trim()).join(' ');
  for (const f of todo) { const T = f.L.map(q => q[3].trim()); if (T[0] === 'Atleta' && T.includes('Marca') && !T.includes('Nota') && !T.includes('MMP media')) { if (!A.length || C) C = f.L; continue; } if (!C) continue; if (T.some(s => /^Media$/.test(s))) { C = null; continue; }
    const cM = C.findIndex(q => q[3].trim() === 'Marca'), cC = C.findIndex(q => q[3].trim() === 'Calle'), L = f.L.filter(q => cen(q) > C[1][0] - 12), o = {}; L.forEach(q => { o[cerca(C, q)] = q[3].trim(); }); const n = nomDe(f, C[1][0] - 2), T0 = tiempo(o[cM] || '');
    if (n && T0) { if (!A.some(a => a.n === n)) A.push({ n, calle: cC >= 0 ? parseInt(o[cC], 10) || 0 : 0, of: T0, t: [], p: [] }); } else if (A.length && f.L.some(q => q[3].length > 40)) C = null; }
  // tiempo de paso por cada punto. Los nombres van igual que en la clasificación; si no, por orden
  const Q = PRUEBAS[p], X = [...puntos(p), Q.D], metro = s => { const v = /^[HV](\d+)$/.exec(s), m = /^(\d+) ?m$/.exec(s); return s === 'Meta' ? Q.D : v && Q.v ? X[v[1] - 1] : m ? +m[1] : null; }, busca = (n, k) => A.find(a => a.n === n) || A.find(a => llano(a.n).startsWith(llano(n))) || (k == null ? null : A[k]); const P = new Map(); let hay = 0;
  for (const h of H) { let K = null, col = null, k = 0; for (const f of h) { const t = f.L.map(q => q[3].trim()).join(' '); if (/^Tiempo de paso por cada punto/.test(t)) { K = 1; col = null; k = 0; continue; } if (!K) continue; const M = f.L.map(q => metro(q[3].trim()));
      if (!col) { if (M.length && M.every(m => m)) { col = f.L.map((q, i) => ({ q, m: M[i] })); M.forEach(m => P.set(m, 1)); } continue; }
      const L = f.L.filter(q => cen(q) > col[0].q[0] - 14), n = nomDe(f, col[0].q[0] - 2), val = L.filter(q => tiempo(q[3].trim()) || RAYA.test(q[3].trim())); if (!val.length) { if (f.L.some(q => q[3].length > 30)) K = null; continue; } if (!n || FUERA.test(llano(n))) { K = null; continue; }
      const a = busca(n, k++); if (a) val.forEach(q => { const v = tiempo(q[3].trim()); if (v) { a.t[col[cerca(col.map(c => c.q), q)].m] = v; hay++; } }); } }
  if (!A.length) return null;
  // pasos de cada tramo: una tabla por atleta. Solo en las carreras lisas: en vallas el informe no los trae todos
  if (!Q.v) for (const h of H) { let a = null, col = null; for (const f of h) { const t = f.L.map(q => q[3].trim()).join(' '), m = /^(.+): pasos, longitud y frecuencia/.exec(t); if (m) { a = quien(A, m[1]); col = null; continue; } if (!a) continue; const W = f.L.map(q => /^\d+–(\d+)$/.exec(q[3].trim())); if (!col) { if (W.every(Boolean)) col = f.L.map((q, i) => [q, +W[i][1]]); continue; }
      if (f.L[0][3].trim() === 'Pasos') { f.L.slice(1).forEach(q => { const v = num(q[3]); if (v) a.p[col[cerca(col.map(c => c[0]), q)][1]] = v; }); a = null; } } }
  const PP = [...P.keys()].filter(m => m < Q.D).sort((a, b) => a - b).concat([Q.D]);
  const r = deAC({ prueba: p, sx, compe, ronda, lugar, dia, viento, cub: cub ? 2 : 0, P: PP, filas: A.map(a => ({ n: a.n, calle: a.calle, of: a.of, t: PP.map(m => a.t[m]), p: PP.map(m => a.p[m]) })) }); if (r) r.conPasos = A.filter(a => a.p.length).length; if (r) r.conTiempos = hay; return r;
}
// «A. Prueba» o «C. De la Torre» → la persona de la clasificación. Si valen dos, ninguna
function quien(A, s) { const e = A.filter(a => a.n === s); if (e.length === 1) return e[0]; const q = /^(\S)(?:\S*\. )+(.+)$/.exec(s), c = q ? A.filter(a => llano(a.n)[0] === llano(q[1]) && (' ' + llano(a.n) + ' ').includes(' ' + llano(q[2]) + ' ')) : []; return c.length === 1 ? c[0] : null; }
let pdf = null;
export async function dePDF(datos) {
  if (!pdf) { const b = new URL('pdfjs/', import.meta.url).href; pdf = await import(b + 'pdf.min.mjs'); pdf.GlobalWorkerOptions.workerSrc = b + 'pdf.worker.min.mjs'; }
  const tarea = pdf.getDocument({ data: datos, isEvalSupported: false }), d = await tarea.promise, hoja = async i => (await (await d.getPage(i)).getTextContent()).items.filter(q => q.str).map(q => [q.transform[4], q.transform[5], q.width, q.str]); try { return deInforme(await Promise.all(Array.from({ length: Math.min(80, d.numPages) }, (_, i) => hoja(i + 1)))); } finally { tarea.destroy(); }
}

// ---------- las carreras de Entrenador: solo donde ya se ha entrado en esa app. No se pide ni se guarda ninguna clave ----------
const ENT = () => { try { const c = JSON.parse(localStorage.getItem('uc-almacen') || 'null'); return c && c.clave && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(c.url || '') ? c : null; } catch { return null; } }, aqui = () => { try { const c = JSON.parse(localStorage.getItem('ent-carreras-1') || 'null'); return c && Array.isArray(c.L) ? c.L : null; } catch { return null; } };
export const hayBase = () => !!(ENT() || aqui());
export async function deBase(pinta) {   // primero las que hay en el aparato y luego las del almacén, que pueden ser más
  const a = aqui(), c = ENT(); if (a) pinta(deLista(a), !c); if (!c) return; const ct = new AbortController(), to = setTimeout(() => ct.abort(), 60000);
  try { const j = await (await fetch(c.url, { method: 'POST', body: JSON.stringify({ a: 'db.get', k: c.clave, id: 'grupo/carreras' }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ct.signal })).json(); if (!j || !j.ok) throw 0; const L = j.r && j.r.exists && j.r.data && j.r.data.L; pinta(deLista(L || []), true); } catch { if (a) pinta(deLista(a), true); else throw new Error('red'); } finally { clearTimeout(to); }
}
export const filtra = (L, s) => { const W = llano(s).split(' ').filter(Boolean); return W.length ? L.filter(r => { const t = ' ' + llano([r.p, r.compe, r.ronda, r.lugar, r.dia, r.dia.slice(0, 4), ...r.A.map(a => a.n)].join(' ')); return W.every(w => t.includes(' ' + w)); }) : L; };

// ---------- de la carrera medida a la que se ve ----------
// en qué pista y con qué vallas, si el nombre o el sitio lo dicen
export function donde(r) { const s = ' ' + llano([r.compe, r.lugar].join(' ')) + ' ', es = (...L) => L.some(x => s.includes(' ' + x));
  const sede = r.cub ? 'valencia' : es('la nucia', 'nucia') ? 'lanucia' : es('vallehermoso') ? 'vallehermoso' : es('pekin', 'beijing') ? 'pekin' : es('los angeles') ? 'losangeles' : es('hayward', 'eugene', 'prefontaine') ? 'hayward' : es('mar bella') ? 'marbella' : '';
  return { sede, compe: es('europe') ? 'europeo' : es('mundial', 'campeonato del mundo', 'world') ? 'mundial' : es('espana', 'nacional', 'spanish') ? 'nacional' : '' }; }
// reparte las calles: las medidas no se tocan, salvo si se corrió de la 2 a la 9: aquí hay ocho, y todo el mundo va una más adentro. A quien no la tiene, o no cabe, se le da la mejor libre, por orden de marca
export function reparte(r) { const L = calles(r.p), dentro = r.A.some(a => a.calle === 9) && !r.A.some(a => a.calle === 1) && L.length === 8 ? 1 : 0, B = L.length === 8 ? [4, 5, 3, 6, 2, 7, 1, 8] : L.length === 4 ? [5, 6, 4, 3] : [...L].sort((a, b) => Math.abs(a - 4.4) - Math.abs(b - 4.4)), usa = new Set(), C = r.A.map(a => { const c = a.calle - dentro; if (!L.includes(c) || usa.has(c)) return 0; usa.add(c); return c; }); let puestas = 0; C.forEach((c, i) => { if (c) return; const l = B.find(x => !usa.has(x)); if (l) { usa.add(l); C[i] = l; puestas++; } }); return { C, puestas, dentro, fuera: C.filter(c => !c).length }; }
// los pasos de vallas han de ser posibles; si no, los propuestos
const bienV = (p, L) => { const [a, b, c, d] = p === '400 m vallas' ? [18, 28, 11, 22] : [6, 10, 3, 5]; return L.every((x, i) => i ? x >= c && x <= d : x >= a && x <= b); };
export function lleva(r, a, sx) { const q = patron({ p: r.p, T: a.T, P: r.P, t: a.t, ps: a.ps }, sx, a.T); if (PRUEBAS[r.p].v && q.pasos && !bienV(r.p, q.pasos)) q.pasos = null; return q; }
export function recrea(r, yo, sx) {   // yo: quién eres en esa carrera
  const { C } = reparte(r), mia = lleva(r, r.A[yo], sx), rl = r.A.map((a, i) => { if (i === yo || !C[i]) return null; const q = lleva(r, a, sx); return { c: C[i], m: a.T, e: 'media', n: a.n.slice(0, 24), si: 1, ac: q.ac, pasos: q.pasos }; }).filter(Boolean);
  const libres = calles(r.p).filter(c => !C.includes(c)).map(c => ({ c, m: r.A[yo].T, e: 'media', n: '', si: 0 }));
  return { calle: C[yo] || calles(r.p)[0], marca: r.A[yo].T, ac: mia.ac, pasosMios: mia.pasos, rl: [...rl, ...libres].sort((a, b) => a.c - b.c) };
}
