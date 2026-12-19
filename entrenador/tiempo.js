/* Tiempo · módulo de la app del entrenador y del Cuantificador: viento, presión y temperatura de Open-Meteo (open-meteo.com).
   Gratis para uso no comercial, citando la fuente (CC BY 4.0). Desde este aparato solo sale el nombre de un sitio o unas
   coordenadas y unas fechas: ningún dato de atletas. La app del atleta no pide nada: enseña lo que se guarda en el test.
   MT.sitio(lugar, pais)          → {lat, lon, ele, n} o null           (buscador de sitios de Open-Meteo; se guarda en este aparato)
   MT.prevDias(puntos)            → [{dias:{iso:{v,dir,r,vmax,p,pm,t,hr}}, ele}]  previsión de 16 días, de 10 a 20 h
   MT.momento({lat,lon,dia,hora}) → {v,dir,r,p,pm,t,hr,ele,pre}         la hora de un test (pasado o previsto)
   MT.fed(items, {hoy, pais})     → {id: {s, lat, lon, ele}}            previsión de las competiciones de los próximos 16 días */
(function (G) {
'use strict';
const URL_PREV = 'https://api.open-meteo.com/v1/forecast', URL_ARCH = 'https://archive-api.open-meteo.com/v1/archive', URL_GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const VARS = 'wind_speed_10m,wind_direction_10m,wind_gusts_10m,surface_pressure,pressure_msl,temperature_2m,relative_humidity_2m';
const DIAS_PREV = 16, H0 = 10, H1 = 20, LS_GEO = 'mt-sitios-1', LS_PREV = 'mt-prev-1';
const leer = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const escr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
const r1 = x => (x == null || !isFinite(x)) ? null : Math.round(x * 10) / 10;
const p2 = x => String(x).padStart(2, '0');
const isoLocal = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const masDias = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoLocal(d); };
const entreDias = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
async function pide(url, ms) {
  const c = typeof AbortController !== 'undefined' ? new AbortController() : null, t = c ? setTimeout(() => c.abort(), ms || 20000) : 0;
  try {
    const r = await fetch(url, c ? { signal: c.signal } : {});
    if (!r.ok) { const e = new Error('Open-Meteo: ' + r.status); e.code = r.status === 429 ? 'limite' : 'http'; throw e; }
    return await r.json();
  } catch (e) { if (!e.code) e.code = 'red'; throw e; } finally { if (t) clearTimeout(t); }
}

// ---------- sitios: del nombre que da la federación (o el lugar de un test) a coordenadas ----------
// «Sabadell (Barcelona)», «Pista Ejemplo, Vila Ejemplo», «Ejemplo Arena (ESP)»: se prueba por partes, la ciudad primero
const IOC = { ESP: 'ES', FRA: 'FR', POR: 'PT', ITA: 'IT', GER: 'DE', GBR: 'GB', USA: 'US', QAT: 'QA', SUI: 'CH', NED: 'NL', BEL: 'BE', POL: 'PL', AUT: 'AT', IRL: 'IE', NOR: 'NO', SWE: 'SE', DEN: 'DK', FIN: 'FI', CZE: 'CZ', SVK: 'SK', HUN: 'HU', CRO: 'HR', SLO: 'SI', SRB: 'RS', GRE: 'GR', TUR: 'TR', MAR: 'MA', KEN: 'KE', ETH: 'ET', JAM: 'JM', CAN: 'CA', MEX: 'MX', BRA: 'BR', ARG: 'AR', CHN: 'CN', JPN: 'JP', KOR: 'KR', AUS: 'AU', NZL: 'NZ', RSA: 'ZA', UAE: 'AE', KSA: 'SA', BRN: 'BH', LUX: 'LU', MON: 'MC', AND: 'AD', ROU: 'RO', BUL: 'BG', EST: 'EE', LAT: 'LV', LTU: 'LT', UKR: 'UA', ISR: 'IL', CYP: 'CY', MLT: 'MT', ISL: 'IS', SGP: 'SG', IND: 'IN', CHI: 'CL', COL: 'CO', PER: 'PE', CUB: 'CU', PUR: 'PR', TTO: 'TT', BAH: 'BS', NGR: 'NG', UGA: 'UG', BOT: 'BW', ALG: 'DZ', TUN: 'TN', EGY: 'EG' };
const SIN = /\b(pistas?|estadio|estadi|estadium|stadium|stadion|stade|stadio|arena|hall|indoor|palau|palacio|pabell[oó]n|pavell[oó]|polideportivo|poliesportiu|complejo|complex|centro|centre|center|ciudad deportiva|municipal|instalaciones|atletismo|atletisme|athletics|sports?|park|parc|parque|club|car|de|del|la|el|les|los|las|d)\b/gi;
function trozos(lugar) {
  let s = String(lugar || '').replace(/\s+/g, ' ').trim(), pais = '';
  const m = /\(([A-Z]{3})\)\s*$/.exec(s);
  if (m) { pais = IOC[m[1]] || ''; s = s.slice(0, m.index).trim(); }
  const L = [], add = x => { x = String(x || '').replace(/^[\s,.\-–·/]+|[\s,.\-–·/]+$/g, '').trim(); if (x.length >= 2 && !L.some(y => norm(y) === norm(x))) L.push(x); };
  const sinPar = s.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim(), par = (s.match(/\(([^)]*)\)/g) || []).map(x => x.slice(1, -1));
  const partes = [];   // «Pista X, Ciudad»: tras una coma, la ciudad suele ir al final; «Madrid - Vallehermoso»: la ciudad, delante
  sinPar.split(/\s*[,;]\s*/).reverse().forEach(c => c.split(/\s*(?:\/|·|\s-\s|\s–\s)\s*/).forEach(x => { if (x) partes.push(x); }));
  partes.forEach(add);
  partes.forEach(x => add(x.replace(SIN, ' ').replace(/\s+/g, ' ')));   // «Estadio Ejemplo» → «Ejemplo»
  par.forEach(add);
  return { L: L.slice(0, 5), pais };
}
async function sitio(lugar, pais) {
  const k = norm(lugar) + '|' + (pais || ''), C = leer(LS_GEO) || {}, c = C[k], ahora = Date.now();
  if (c && ahora - c.t < (c.no ? 7 : 90) * 864e5) return c.no ? null : c.s;
  const T = trozos(lugar), cc = T.pais || pais;   // «Doha (QAT)»: manda el país que dice
  let s = null;
  for (const q of T.L) {
    const j = await pide(URL_GEO + '?name=' + encodeURIComponent(q) + '&count=5&language=es&format=json' + (cc ? '&countryCode=' + cc : ''), 12000);
    const x = (j && j.results || [])[0];
    if (x && isFinite(x.latitude) && isFinite(x.longitude)) { s = { lat: Math.round(x.latitude * 1e4) / 1e4, lon: Math.round(x.longitude * 1e4) / 1e4, ele: x.elevation != null ? Math.round(x.elevation) : null, n: [x.name, x.admin2 || x.admin1, x.country_code].filter(Boolean).join(', ') }; break; }
  }
  const D = leer(LS_GEO) || {}; D[k] = s ? { t: ahora, s } : { t: ahora, no: 1 };
  const ks = Object.keys(D); if (ks.length > 400) ks.sort((a, b) => D[a].t - D[b].t).slice(0, ks.length - 400).forEach(z => delete D[z]);
  escr(LS_GEO, D);
  return s;
}
// para el buscador de pistas: varios resultados
async function buscar(q, pais) {
  const j = await pide(URL_GEO + '?name=' + encodeURIComponent(String(q || '').trim()) + '&count=8&language=es&format=json' + (pais ? '&countryCode=' + pais : ''), 12000);
  return (j && j.results || []).filter(x => isFinite(x.latitude) && isFinite(x.longitude)).map(x => ({ lat: Math.round(x.latitude * 1e4) / 1e4, lon: Math.round(x.longitude * 1e4) / 1e4, ele: x.elevation != null ? Math.round(x.elevation) : null, n: x.name, zona: [x.admin2, x.admin1, x.country].filter(Boolean).join(', ') }));
}

// ---------- resumen de unas horas (por defecto de 10 a 20 h): viento medio, dirección media, racha máxima, presión… ----------
function resumen(h, iso, h0, h1) {
  if (!h || !Array.isArray(h.time)) return null;
  let n = 0, sv = 0, ss = 0, sc = 0, r = null, vmax = null, sp = 0, np = 0, spm = 0, npm = 0, st = 0, nt = 0, sh = 0, nh = 0;
  h.time.forEach((t, i) => {
    if (String(t).slice(0, 10) !== iso) return;
    const hh = +String(t).slice(11, 13); if (hh < (h0 == null ? H0 : h0) || hh > (h1 == null ? H1 : h1)) return;
    const v = (h.wind_speed_10m || [])[i], d = (h.wind_direction_10m || [])[i], g = (h.wind_gusts_10m || [])[i], p = (h.surface_pressure || [])[i], pm = (h.pressure_msl || [])[i], te = (h.temperature_2m || [])[i], hr = (h.relative_humidity_2m || [])[i];
    if (v != null && isFinite(v)) { n++; sv += v; vmax = vmax == null ? v : Math.max(vmax, v); if (d != null && isFinite(d)) { ss += Math.max(v, 0.1) * Math.sin(d * Math.PI / 180); sc += Math.max(v, 0.1) * Math.cos(d * Math.PI / 180); } }
    if (g != null && isFinite(g)) r = r == null ? g : Math.max(r, g);
    if (p != null && isFinite(p)) { sp += p; np++; } if (pm != null && isFinite(pm)) { spm += pm; npm++; }
    if (te != null && isFinite(te)) { st += te; nt++; } if (hr != null && isFinite(hr)) { sh += hr; nh++; }
  });
  if (!n && !np) return null;
  const dir = (ss || sc) ? Math.round((Math.atan2(ss, sc) * 180 / Math.PI + 360) % 360) : null;
  return { v: n ? r1(sv / n) : null, dir, r: r1(r), vmax: r1(vmax), p: np ? Math.round(sp / np * 10) / 10 : null, pm: npm ? Math.round(spm / npm * 10) / 10 : null, t: nt ? r1(st / nt) : null, hr: nh ? Math.round(sh / nh) : null };
}

// ---------- previsión de 16 días para varios sitios de una vez (se guarda 3 h en este aparato) ----------
const kP = p => (+p.lat).toFixed(2) + ',' + (+p.lon).toFixed(2);
async function prevDias(puntos) {
  const C = leer(LS_PREV) || {}, ahora = Date.now(), falta = [];
  puntos.forEach(p => { const c = C[kP(p)]; if (!(c && ahora - c.t < 3 * 36e5) && !falta.some(q => kP(q) === kP(p))) falta.push(p); });
  for (let i = 0; i < falta.length; i += 40) {
    const L = falta.slice(i, i + 40);
    const j = await pide(URL_PREV + '?latitude=' + L.map(p => (+p.lat).toFixed(4)).join(',') + '&longitude=' + L.map(p => (+p.lon).toFixed(4)).join(',') + '&hourly=' + VARS + '&wind_speed_unit=ms&timezone=auto&forecast_days=' + DIAS_PREV, 30000);
    const A = Array.isArray(j) ? j : [j];
    const D = leer(LS_PREV) || {};
    L.forEach((p, k) => {
      const x = A[k] || {}, h = x.hourly, dias = {};
      if (h && Array.isArray(h.time)) Array.from(new Set(h.time.map(t => String(t).slice(0, 10)))).forEach(iso => { const s = resumen(h, iso); if (s) dias[iso] = s; });
      D[kP(p)] = { t: ahora, ele: x.elevation != null ? Math.round(x.elevation) : null, dias };
    });
    Object.keys(D).forEach(z => { if (ahora - D[z].t > 2 * 864e5) delete D[z]; });
    escr(LS_PREV, D); Object.assign(C, D);
  }
  return puntos.map(p => C[kP(p)] || null);
}

// ---------- la hora de un test: lo que hizo (o la previsión, si aún no ha pasado) ----------
async function momento(q) {
  const hoy = q.hoy || isoLocal(new Date()), dia = q.dia, dd = entreDias(hoy, dia);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia || '') || !isFinite(q.lat) || !isFinite(q.lon)) return null;
  if (dd > DIAS_PREV - 1) { const e = new Error('Aún no hay previsión: sale ' + DIAS_PREV + ' días antes'); e.code = 'lejos'; throw e; }
  if (dia < '1950-01-01') return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(q.hora || ''), hh = m ? Math.min(23, +m[1] + (+m[2] >= 30 ? 1 : 0)) : 18;
  const url = (dd >= -80 ? URL_PREV : URL_ARCH) + '?latitude=' + (+q.lat).toFixed(4) + '&longitude=' + (+q.lon).toFixed(4) + '&start_date=' + dia + '&end_date=' + dia + '&hourly=' + VARS + '&wind_speed_unit=ms&timezone=auto';
  const j = await pide(url, 20000), h = j && j.hourly;
  const s = resumen(h, dia, hh, hh);
  if (!s) return null;
  const ahora = new Date(), pre = dia > isoLocal(ahora) || (dia === isoLocal(ahora) && hh > ahora.getHours());
  return Object.assign(s, { ele: j.elevation != null ? Math.round(j.elevation) : null, h: p2(hh) + ':00', pre: pre ? 1 : 0 });
}

// ---------- competiciones de las federaciones: previsión de las de los próximos 16 días ----------
// items: [{id, a, b, l, f}]; pais(f): 'ES' para rfea y fca; vuelve {id: {s, lat, lon, ele, dia}}
async function fed(items, o) {
  o = o || {};
  const hoy = o.hoy || isoLocal(new Date()), fin = masDias(hoy, DIAS_PREV - 1), out = {}, cerca = (items || []).filter(x => x && x.l && x.b >= hoy && x.a <= fin).slice(0, o.max || 40);
  const sit = {};
  for (const x of cerca) {
    const pa = o.pais ? o.pais(x.f) : '', k = norm(x.l) + '|' + pa;
    if (!(k in sit)) { try { sit[k] = await sitio(x.l, pa); } catch (e) { if (e.code === 'limite') throw e; sit[k] = undefined; } }
  }
  const P = [];
  cerca.forEach(x => { const s = sit[norm(x.l) + '|' + (o.pais ? o.pais(x.f) : '')]; if (s) P.push({ x, s }); });
  if (!P.length) return out;
  const R = await prevDias(P.map(z => z.s));
  P.forEach((z, i) => { const r = R[i]; if (!r) return; const dia = z.x.a >= hoy ? z.x.a : hoy, s = r.dias[dia]; if (s) out[z.x.id] = { s, lat: z.s.lat, lon: z.s.lon, ele: r.ele, dia, lug: z.s.n }; });
  return out;
}
// ¿cuándo sale la previsión de una competición lejana?
const desde = a => masDias(a, -(DIAS_PREV - 1));

G.MT = { sitio, buscar, trozos, resumen, prevDias, momento, fed, desde, DIAS: DIAS_PREV, norm };
})(typeof window !== 'undefined' ? window : globalThis);
