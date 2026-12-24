/* Informes en PDF · módulo de la app del entrenador.
   Dibuja hojas A4 (tablas y gráficas con sus números, escalas ajustadas a los datos) para entregar fuera de la app.
   Partes: 1_pdf (papel, gráficas y maquetación) · 2_tests (contenido de cada test) · 3a, 3b y 3c_carrera (datos y base de carreras, dibujos, informe de una carrera entera) · 4_pantalla.
   Todo se hace en el móvil: ningún dato sale del dispositivo hasta que se comparte el PDF. */
(function (G) {
'use strict';
const TS = () => G.TS;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ok = x => x != null && isFinite(x);
const n = (x, d) => !ok(x) ? '—' : (Math.abs(x) < 0.5 / 10 ** (d || 0) ? 0 : Number(x)).toLocaleString('es-ES', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).replace('-', '−');
const sg = (x, d) => !ok(x) ? '—' : (Math.abs(x) < 0.5 / 10 ** (d || 0) ? '' : x > 0 ? '+' : '−') + n(Math.abs(x), d);
const num = v => { if (v == null || v === '') return null; const x = parseFloat(String(v).replace(',', '.').replace('−', '-')); return isFinite(x) ? x : null; };
const media = L => { const Q = L.filter(ok); return Q.length ? Q.reduce((a, b) => a + b, 0) / Q.length : null; };
const desv = L => { const Q = L.filter(ok), m = media(Q); return Q.length > 1 ? Math.sqrt(Q.reduce((a, b) => a + (b - m) ** 2, 0) / (Q.length - 1)) : null; };
const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fLarga = iso => { const p = String(iso || '').split('-'); return p.length === 3 ? +p[2] + ' de ' + MESL[+p[1] - 1] + ' de ' + p[0] : ''; };
const fCorta = iso => { const p = String(iso || '').split('-'); return p.length === 3 ? +p[2] + ' ' + MESL[+p[1] - 1].slice(0, 3) + ' ' + p[0] : ''; };

// ---------- colores (sobre papel blanco; azul, gris y naranja comprobados también para daltonismo) ----------
const CO = { nav: '#10264f', tx: '#1d2330', mu: '#5b6678', li: '#d8dde6', re: '#e9ecf2', fo: '#f3f5f9', az: '#1f5fd0', gr: '#8b95a7', na: '#e2711d', ve: '#0a8a3a', ro: '#cf3030', am: '#b87900', bl: '#ffffff' };
const SER = ['#257de0', '#f47230', '#00a886', '#d99400', '#d9588f', '#008a17', '#6a4ce2', '#d23b3c'];
const W = 210, H = 297, MX = 15, AN = W - 2 * MX, PT = 0.352778, PIE = 283;

// ---------- papel: las órdenes de dibujo, en milímetros ----------
const VALE = /[^\u0020-\u007e\u00a0-\u017f\u0218-\u021b\u0394\u2013\u2014\u2018-\u201e\u2022\u2026\u2032\u2033\u20ac\u2212\u2248\u2264\u2265]/g;
const limpia = s => String(s == null ? '' : s).replace(/→/g, '–').replace(/\s+/g, ' ').replace(VALE, '').replace(/ {2,}/g, ' ');
function papel(doc, letra) {
  const F = letra || { r: ['Barlow', 'normal'], s: ['BarlowS', 'normal'], b: ['Barlow', 'bold'], c: ['BarlowC', 'normal'] };
  let fa = '', za = 0;
  const pon = (f, z) => { if (f !== fa) { doc.setFont(F[f][0], F[f][1]); fa = f; } if (z !== za) { doc.setFontSize(z); za = z; } };
  const P = {
    doc,
    nueva() { doc.addPage(); fa = ''; za = 0; },
    ancho(s, z, f) { pon(f || 'r', z || 9); return doc.getTextWidth(limpia(s)); },
    tx(s, x, y, o) {
      o = o || {}; s = limpia(s); if (!s) return 0; let z = o.z || 9; const f = o.f || 'r';
      let w = P.ancho(s, z, f); if (o.max && w > o.max) { const z2 = Math.max(o.zmin || z * 0.72, z * o.max / w); z = z2; w = P.ancho(s, z, f); if (w > o.max) { while (s.length > 2 && P.ancho(s + '…', z, f) > o.max) s = s.slice(0, -1); s += '…'; w = P.ancho(s, z, f); } }
      pon(f, z); doc.setTextColor(o.c || CO.tx); doc.text(s, o.a === 'c' ? x - w / 2 : o.a === 'r' ? x - w : x, y, o.ang ? { angle: o.ang } : undefined); return w;
    },
    rect(x, y, w, h, c, r) { doc.setFillColor(c); if (r) doc.roundedRect(x, y, w, h, Math.min(r, w / 2, Math.abs(h) / 2), Math.min(r, w / 2, Math.abs(h) / 2), 'F'); else doc.rect(x, y, w, h, 'F'); },
    borde(x, y, w, h, c, g, r) { doc.setDrawColor(c); doc.setLineWidth(g || 0.2); if (r) doc.roundedRect(x, y, w, h, r, r, 'S'); else doc.rect(x, y, w, h, 'S'); },
    lin(x1, y1, x2, y2, c, g, disc) { doc.setDrawColor(c || CO.li); doc.setLineWidth(g || 0.2); doc.setLineDashPattern(disc || [], 0); doc.line(x1, y1, x2, y2); if (disc) doc.setLineDashPattern([], 0); },
    poli(L, c, g, disc) { if (L.length < 2) return; doc.setDrawColor(c); doc.setLineWidth(g || 0.6); doc.setLineCap('round'); doc.setLineJoin('round'); doc.setLineDashPattern(disc || [], 0); doc.lines(L.slice(1).map((p, i) => [p[0] - L[i][0], p[1] - L[i][1]]), L[0][0], L[0][1], [1, 1], 'S', false); doc.setLineDashPattern([], 0); doc.setLineCap('butt'); doc.setLineJoin('miter'); },
    area(L, c) { doc.setFillColor(c); doc.lines(L.slice(1).map((p, i) => [p[0] - L[i][0], p[1] - L[i][1]]), L[0][0], L[0][1], [1, 1], 'F', true); },
    circ(x, y, r, c, b) { doc.setFillColor(c); if (b) { doc.setDrawColor(b); doc.setLineWidth(0.35); doc.circle(x, y, r, 'FD'); } else doc.circle(x, y, r, 'F'); },
    tri(x, y, r, c, arriba) { doc.setFillColor(c); const s = arriba ? -1 : 1; doc.triangle(x - r, y - s * r * 0.6, x + r, y - s * r * 0.6, x, y + s * r * 0.9, 'F'); },
    // párrafo con **negritas**; devuelve la altura (si solo mide, no dibuja)
    parr(s, x, y, w, o, mide) {
      o = o || {}; const z = o.z || 9.2, al = (o.al || 1.36) * z * PT, cb = o.cb || CO.tx; let yy = y, xx = x, nl = 1;
      const pinta = L => { let q = x; L.forEach(t => { if (!mide) P.tx(t.s, q, yy, { z, f: t.b ? 's' : o.f || 'r', c: t.b ? cb : o.c || CO.tx }); q += t.w; }); };
      String(s == null ? '' : s).split(/\n/).forEach((par, k) => {
        if (k) { yy += al * (par.trim() ? 1.25 : 0.4); xx = x; if (par.trim()) nl++; }
        let L = []; par.split('**').forEach((tr, j) => { const b = j % 2 === 1; limpiaE(tr).forEach(pa => {
          const wp = P.ancho(pa, z, b ? 's' : o.f || 'r'); if (xx + wp > x + w + 0.2 && pa.trim() && L.length) { pinta(L); L = []; yy += al; nl++; xx = x; pa = pa.replace(/^ /, ''); }
          const w2 = P.ancho(pa, z, b ? 's' : o.f || 'r'); L.push({ s: pa, b, w: w2 }); xx += w2; }); });
        pinta(L);
      });
      return yy - y + z * PT * 1.15;
    },
    img(d, x, y, w, h) { try { doc.addImage(d, /^data:image\/png/.test(d) ? 'PNG' : 'JPEG', x, y, w, h, undefined, 'FAST'); } catch (_) { } },
    enlace(x, y, w, h, url) { try { doc.link(x, y, w, h, { url }); } catch (_) { } }
  };
  return P;
}
const limpiaE = s => String(s).replace(/[\t\r]/g, ' ').match(/ ?[^ ]+| +/g) || [];

// ---------- escalas ----------
function pasoB(r, k) { const b = r / k, e = 10 ** Math.floor(Math.log10(b)), f = b / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; }
function escala(vs, o) {   // [bajo, alto, paso] con marcas redondas; no empieza en 0 salvo que se pida: así se ven las diferencias
  o = o || {}; let lo = Math.min(...vs), hi = Math.max(...vs); const r0 = hi - lo || Math.abs(hi) * 0.1 || 1;
  if (o.cero) { lo = Math.min(0, lo); hi = Math.max(0, hi); if (lo < 0) lo -= (hi - lo) * 0.1; if (hi > 0) hi += (hi - lo) * 0.1; } else { lo -= r0 * (o.barras ? 0.55 : 0.22); hi += r0 * 0.18; if (o.suelo != null) lo = Math.max(o.suelo, lo); }
  const p = pasoB(hi - lo, o.k || (o.cero ? 5 : 4)); lo = Math.floor(lo / p + 1e-6) * p; hi = Math.ceil(hi / p - 1e-6) * p; if (o.suelo != null && lo < o.suelo) lo = o.suelo; return [lo, hi === lo ? lo + p : hi, p];
}
const decP = p => { for (let d = 0; d < 4; d++) if (Math.abs(p * 10 ** d - Math.round(p * 10 ** d)) < 1e-6) return d; return 3; };
function marco(p, x, y, w, h, E, o) {   // rejilla y números del eje; devuelve la caja del dibujo
  o = o || {}; const d = decP(E[2]), f = o.eje || (v => n(v, d)), T = []; for (let v = E[0]; v <= E[1] + E[2] * 1e-6; v += E[2]) T.push(v);
  const wl = Math.max(...T.map(v => p.ancho(f(v), 7))) + 2.2, x0 = x + wl, w0 = w - wl, Y = v => y + h - h * (v - E[0]) / (E[1] - E[0]);
  T.forEach(v => { const c = Math.abs(v) < 1e-9 && E[0] < 0; p.lin(x0, Y(v), x0 + w0, Y(v), c ? CO.gr : CO.re, c ? 0.35 : 0.2); p.tx(f(v), x0 - 1.8, Y(v) + 0.9, { z: 7, c: CO.mu, a: 'r' }); });
  return { x: x0, w: w0, Y };
}

// ---------- piezas: {h, dib(p, x, y, w, h), fig | tab, sub, ley, el} ----------
const conH = (h, dib, o) => Object.assign({ h, dib }, o || {});
const partida = c => { const m = /^((?:\S\. )+)(.+)$/.exec(c); if (m) return [m[1].trim(), m[2]]; const i = c.indexOf(' ', Math.max(0, Math.floor(c.length / 2) - 3)); const j = i > 0 ? i : c.lastIndexOf(' '); return j > 0 ? [c.slice(0, j), c.slice(j + 1)] : [c]; };   // un nombre en dos renglones
// barras por grupos: S = [{n, c, v: []}], una por serie; los números, encima (o debajo si son negativas)
function gBarras(o) {
  const S = o.S.filter(s => s.v.some(ok)); if (!S.length) return null; const vs = S.flatMap(s => s.v.filter(ok)), fmt = o.fmt || (v => n(v, 2)), neg = Math.min(...vs) < 0;
  return conH(o.h || 50, (p, x, y, w, h) => {
    const cero = o.cero || neg, E = escala(vs, { cero, barras: 1, suelo: Math.min(...vs) >= 0 ? 0 : null }), gA = (w - 7) / o.cats.length - 0.8, dos = o.cats.some(c => p.ancho(c, 7.6) > gA && / /.test(c)), Ct = o.cats.map(c => dos ? partida(c) : [c]), zc = Math.max(5.4, Math.min(7.6, ...Ct.flat().map(c => 7.6 * gA / Math.max(0.1, p.ancho(c, 7.6))))), num_ = [], hb = h - (dos ? 8.2 : 5.4), B = marco(p, x, y + 3.2, w, hb - 3.2, E, o), k = o.cats.length, gw = B.w / k, sep = Math.min(gw * 0.26, 7), bw = Math.min(13, (gw - sep) / S.length - 0.6), y0 = B.Y(Math.max(E[0], cero ? 0 : E[0]));
    const mxw = Math.max(...S.flatMap(s => s.v.filter(ok).map(v => p.ancho(fmt(v), 8, 's')))), z = Math.max(5.6, Math.min(8.4, 8 * (S.length > 1 ? bw + 0.5 : gw * 0.9) / mxw));
    o.cats.forEach((c, i) => {
      const cx = B.x + gw * (i + 0.5), tot = S.length * bw + (S.length - 1) * 0.6; let bx = cx - tot / 2;
      S.forEach(s => { const v = s.v[i]; if (ok(v)) { const yv = B.Y(v), arr = v >= 0 || !cero, hh = Math.max(Math.abs(y0 - yv), 0.35); p.rect(bx, arr ? y0 - hh : y0, bw, hh, (s.cs && s.cs[i]) || s.c, 0.7); if (hh > 2) p.rect(bx, arr ? y0 - 0.8 : y0, bw, 0.8, (s.cs && s.cs[i]) || s.c); num_.push([fmt(v), bx + bw / 2, arr ? y0 - hh - 1.1 : y0 + hh + 2.8, { z, f: 's', a: 'c', c: s.c === CO.gr ? CO.mu : CO.tx }]); } bx += bw + 0.6; });
      Ct[i].forEach((q, j) => p.tx(q, cx, y + h - 1 - (Ct[i].length > 1 && !j ? 2.8 : dos && Ct[i].length < 2 ? 2.8 : 0), { z: zc, a: 'c', c: CO.mu, max: gw - 0.4, zmin: 5.2 }));
    });
    if (cero) p.lin(B.x, y0, B.x + B.w, y0, CO.gr, 0.35); if (o.linea) { const yl = B.Y(o.linea.v); if (yl > y && yl < y + hb) { p.lin(B.x, yl, B.x + B.w, yl, o.linea.c || CO.gr, 0.4, [1.4, 1]); num_.forEach(q => { if (yl > q[2] - z * PT - 0.2 && yl < q[2] + 0.9) { const a = p.ancho(q[0], z, 's') + 0.8; p.rect(q[1] - a / 2, q[2] - z * PT * 0.78, a, z * PT * 0.9, CO.bl); } }); } }
    num_.forEach(q => p.tx(...q));
  }, { fig: o.t, sub: o.sub, ley: S.length > 1 || o.leySiempre ? S : null, el: 1 });
}
// líneas: X = etiquetas o, con o.num, valores en el eje (minutos, metros)
function gLineas(o) {
  const S = o.S.filter(s => s.v.some(ok)); if (!S.length) return null; const vs = S.flatMap(s => s.v.filter(ok)), fmt = o.fmt || (v => n(v, 2)), X = o.num || o.cats.map((_, i) => i), x0 = Math.min(...X), x1 = Math.max(...X);
  return conH(o.h || 52, (p, x, y, w, h) => {
    const E = escala(vs, { cero: o.cero, suelo: Math.min(...vs) >= 0 ? 0 : null }), B = marco(p, x, y + 3.4, w, h - 9.2, E, o), wf = o.fin ? Math.min(34, Math.max(...S.map(s => p.ancho(s.n, 7.2, 's'))) + 3) : 0, pad = o.num ? 5 : Math.min(9, B.w / o.cats.length / 2), X_ = v => B.x + pad + (B.w - 2 * pad - wf) * (x1 > x0 ? (v - x0) / (x1 - x0) : 0.5);
    let ux = -99; o.cats.forEach((c, i) => { const xx = X_(X[i]), wc = p.ancho(c, 7.6); if (xx - wc / 2 < ux + 1) return; p.tx(c, xx, y + h - 1, { z: 7.6, a: 'c', c: CO.mu }); ux = xx + wc / 2; });
    S.slice().reverse().forEach(s => { let L = []; const corta = () => { if (L.length > 1) p.poli(L, s.c, s.g || (s === S[0] ? 0.75 : 0.55), s.disc); L = []; }; s.v.forEach((v, i) => { if (ok(v)) L.push([X_(X[i]), B.Y(v)]); else if (!s.une) corta(); }); corta(); s.v.forEach((v, i) => { if (ok(v)) p.circ(X_(X[i]), B.Y(v), s === S[0] ? 1.1 : 0.85, s.c, CO.bl); }); });
    const Q = S.filter(s => !s.sinNum).slice(0, 2); X.forEach((_, i) => { const V = Q.map(s => s.v[i]); Q.forEach((s, j) => { const v = V[j]; if (!ok(v)) return; const abajo = Q.length > 1 && ok(V[1 - j]) && (v < V[1 - j] || (v === V[1 - j] && j === 1)); let ab = abajo, dx = 0; if (Q.length === 1) { const a = i ? s.v[i - 1] : null, b = s.v[i + 1], up = q => ok(q) && B.Y(v) - B.Y(q) > 1.5, dn = q => ok(q) && B.Y(q) - B.Y(v) > 1.5; ab = (up(a) || up(b)) && !dn(a) && !dn(b); if (!ab) dx = up(a) ? 2 : up(b) ? -2 : 0; }
      p.tx(fmt(v), X_(X[i]) + dx, B.Y(v) + (ab ? 4 : -2), { z: 7.8, f: 's', a: 'c', c: j ? CO.mu : CO.tx }); }); });
    if (o.fin) { const L = S.map(s => { let k = -1; s.v.forEach((v, i) => { if (ok(v)) k = i; }); return { s, y: B.Y(s.v[k]) }; }).sort((a, b) => a.y - b.y); let u = -99; L.forEach(q => { q.yy = Math.max(q.y, u + 3.1); u = q.yy; }); L.forEach(q => p.tx(q.s.n, B.x + B.w - wf + 2, q.yy + 0.9, { z: 7.2, f: 's', c: CO.tx, max: wf - 2 })); L.forEach(q => p.circ(B.x + B.w - wf + 0.4, q.yy, 0.8, q.s.c)); }
  }, { fig: o.t, sub: o.sub, ley: !o.fin && S.length > 1 ? S : null, el: 1 });
}
// x e y con números (perfiles fuerza–velocidad, carga–velocidad, potencia)
function gXY(o) {
  return conH(o.h || 54, (p, x, y, w, h) => {
    const px = o.S.flatMap(s => s.p), Ex = o.ex || escala(px.map(q => q[0]), { suelo: 0, k: 5 }), Ey = o.ey || escala(px.map(q => q[1]), { suelo: 0 }), B = marco(p, x, y + 3.4, w, h - 12, Ey, o), X = v => B.x + 2 + (B.w - 6) * (v - Ex[0]) / (Ex[1] - Ex[0]);
    for (let v = Ex[0]; v <= Ex[1] + 1e-6; v += Ex[2]) p.tx(n(v, decP(Ex[2])), X(v), y + h - 4.6, { z: 7, a: 'c', c: CO.mu }); p.tx(o.nx || '', B.x + B.w - 1, y + h - 0.8, { z: 7.4, a: 'r', c: CO.mu });
    o.S.forEach(s => { if (s.linea) p.poli(s.p.map(q => [X(q[0]), B.Y(q[1])]), s.c, s.g || 0.7, s.disc); else s.p.forEach(q => p.circ(X(q[0]), B.Y(q[1]), 1.3, s.c, CO.bl)); });
    o.S.forEach(s => (s.et || []).forEach((e, i) => { if (!e) return; const q = s.p[i], xx = X(q[0]), wd = p.ancho(e, 7.8, 's'); p.tx(e, Math.min(Math.max(xx + (s.dx || 0), B.x + wd / 2 + 1), B.x + B.w - wd / 2), B.Y(q[1]) - 2.2, { z: 7.8, f: 's', a: 'c' }); }));
  }, { fig: o.t, sub: o.sub, ley: o.ley || null, el: 1 });
}
// contacto y vuelo, apilados: L = [{l, tc, tv, g}]
function gApil(o) {
  return conH(o.h || 52, (p, x, y, w, h) => {
    const mx = Math.max(...o.L.map(q => q.tc + q.tv)) * 1.12, k = o.L.length, gw = w / k, hb = h - 9, y0 = y + hb, bw = Math.min(17, gw * 0.66), Yh = v => hb * 0.96 * v / mx; p.lin(x, y0, x + w, y0, CO.gr, 0.35);
    o.L.forEach((q, i) => { const cx = x + gw * (i + 0.5), a = Yh(q.tc), b = Yh(q.tv); p.rect(cx - bw / 2, y0 - a, bw, a, q.m ? CO.mu : CO.gr); p.rect(cx - bw / 2, y0 - a - b - 0.4, bw, b, q.m ? '#174aa6' : CO.az, 0.7); p.tx(n(q.tc, 3), cx, y0 - a / 2 + 1, { z: 8, f: 's', a: 'c', c: CO.bl }); p.tx(n(q.tv, 3), cx, y0 - a - b / 2 + 0.8, { z: 8, f: 's', a: 'c', c: CO.bl }); p.tx(q.l, cx, y + h - 5, { z: 7.6, a: 'c', c: CO.tx, f: q.m ? 's' : 'r', max: gw - 1 }); });
    let ini = 0; o.L.forEach((q, i) => { if (i === o.L.length - 1 || o.L[i + 1].g !== q.g) { const xa = x + gw * ini + 2, xb = x + gw * (i + 1) - 2; p.lin(xa, y + h - 3.6, xb, y + h - 3.6, CO.gr, 0.25); p.tx(q.g, (xa + xb) / 2, y + h - 0.4, { z: 7.6, f: 's', a: 'c', c: CO.mu }); ini = i + 1; } });
  }, { fig: o.t, sub: o.sub, ley: [{ n: 'Vuelo', c: CO.az }, { n: 'Contacto', c: CO.gr }], el: 1 });
}
// barras en horizontal: L = [{l, v, tx, c, meta}]
function gHor(o) {
  const hf = o.hf || 7.2; return conH(o.L.length * hf + (o.pie ? 5 : 1.5), (p, x, y, w) => {
    const wl = Math.min(w * 0.42, Math.max(...o.L.map(q => p.ancho(q.l, 8.2))) + 3), wr = Math.max(...o.L.map(q => p.ancho(q.tx, 8.2, 's'))) + 3, wb = w - wl - wr, mx = o.max || Math.max(...o.L.map(q => Math.max(q.v || 0, q.meta || 0))) * 1.03, mn = o.min || 0, X = v => wb * Math.max(0, Math.min(1, (v - mn) / (mx - mn)));
    o.L.forEach((q, i) => { const yy = y + i * hf; p.tx(q.l, x + wl - 2, yy + hf / 2 + 1, { z: 8.2, a: 'r', c: CO.tx, max: wl - 2, f: q.f || 'r' }); p.rect(x + wl, yy + 1.3, wb, hf - 2.8, CO.fo, 0.8); if (ok(q.v)) p.rect(x + wl, yy + 1.3, Math.max(0.8, X(q.v)), hf - 2.8, q.c || CO.az, 0.8); if (q.meta) p.lin(x + wl + X(q.meta), yy + 0.6, x + wl + X(q.meta), yy + hf - 0.8, CO.nav, 0.5); p.tx(q.tx, x + w, yy + hf / 2 + 1, { z: 8.2, f: 's', a: 'r' }); });
    if (o.pie) p.tx(o.pie, x + wl, y + o.L.length * hf + 3.4, { z: 7.2, c: CO.mu, max: w - wl });
  }, { fig: o.t, sub: o.sub, ley: o.ley || null });
}
// barra de zonas con la marca: Z = [[hasta, nombre, color], …]
function gRegla(o) {
  return conH(16.5, (p, x, y, w) => {
    const X = v => x + w * Math.max(0, Math.min(1, (v - o.lo) / (o.hi - o.lo))); let a = o.lo; const z = o.Z.find(q => o.v < q[0]) || o.Z[o.Z.length - 1];
    p.tx(o.t, x, y + 3, { z: 8.8, f: 's' }); p.tx(o.fmt(o.v) + ' · ' + z[1], x + w, y + 3, { z: 8.8, f: 's', a: 'r', c: OSC(z[2]) });
    o.Z.forEach(q => { const b = Math.min(q[0], o.hi); if (b <= a) return; p.rect(X(a) + 0.15, y + 6.4, X(b) - X(a) - 0.3, 3, q[2]); if (b < o.hi) p.tx(o.fmt(b), X(b), y + 12.8, { z: 7, a: 'c', c: CO.mu }); a = b; });
    p.tri(X(o.v), y + 5.4, 1.5, CO.nav); if (o.ref) p.tx(o.ref, x, y + 16, { z: 6.8, c: CO.mu, max: w, zmin: 6 });
  });
}
const OSC = c => ({ '#eab308': '#8a6200', '#f97316': '#b34a00', '#16a34a': '#0a7a33' }[c] || c);   // para escribir con el color de una zona
// tabla: cab [textos], F [[celdas]], al 'lrc…', an [anchos relativos], dest {fila: 'az' | 'gr'}, mj(fila, col) resalta
function tabla(o) {
  const hf = o.hf || 5.9, hc = o.cab ? (o.cab2 ? 9.6 : 6.6) : 0; return conH(hc + o.F.length * hf + 0.8, (p, x, y, w) => {
    const k = o.F[0].length, an = o.an || Array(k).fill(1), sa = an.reduce((a, b) => a + b, 0), wc = an.map(a => w * a / sa), al = o.al || 'l' + 'r'.repeat(k - 1), z = o.z || (k > 11 ? 7.2 : k > 8 ? 7.8 : 8.6), X = []; let q = x; wc.forEach(a => { X.push(q); q += a; });
    const cel = (s, i, yy, f, c, zz) => { const a = al[i]; p.tx(s, a === 'l' ? X[i] + 1.6 : a === 'r' ? X[i] + wc[i] - 1.6 : X[i] + wc[i] / 2, yy, { z: zz || z, f, c, a, max: wc[i] - 1.6, zmin: 5.8 }); };
    if (hc) { p.rect(x, y, w, hc, CO.nav, 0.8); p.rect(x, y + 2, w, hc - 2, CO.nav); o.cab.forEach((s, i) => cel(s, i, y + 4.3, 's', CO.bl)); if (o.cab2) o.cab2.forEach((s, i) => cel(s, i, y + 8, 'r', '#c9d3ea', z * 0.86)); }
    o.F.forEach((f, r) => { const yy = y + hc + r * hf, d = o.dest && o.dest[r]; if (d === 'az') p.rect(x, yy, w, hf, '#e6eefc'); else if (d === 'gr') p.rect(x, yy, w, hf, CO.re); else if (r % 2) p.rect(x, yy, w, hf, CO.fo); f.forEach((s, i) => { const m = o.mj && o.mj(r, i), fo = o.fondo && o.fondo(r, i); if (fo) p.rect(X[i] + 0.25, yy + 0.25, wc[i] - 0.5, hf - 0.5, fo, 0.6); cel(s, i, yy + hf / 2 + z * PT * 0.35, d || i === 0 && !o.fino || m ? 's' : 'r', m === 1 ? CO.ve : m === 2 ? CO.ro : i === 0 || !o.tenue ? CO.tx : CO.tx); }); });
    p.lin(x, y + hc + o.F.length * hf, x + w, y + hc + o.F.length * hf, CO.li, 0.3);
  }, { tab: o.t, sub: o.sub });
}
function kpis(L, junto) {
  L = L.filter(Boolean); if (!L.length) return null; return conH(17, (p, x, y, w, h) => {
    const g = 2.4, a = (w - g * (L.length - 1)) / L.length; L.forEach(([t, v, s, c], i) => { const xx = x + i * (a + g); p.rect(xx, y, a, h, CO.fo, 1.2); p.rect(xx, y, 0.9, h, c || CO.az, 0.4); p.tx(t, xx + 3.2, y + 4.4, { z: 7.6, c: CO.mu, f: 's', max: a - 4.4 }); p.tx(v, xx + 3.2, y + 10.6, { z: 16, f: 'c', c: CO.nav, max: a - 4.4 }); if (s) p.tx(s, xx + 3.2, y + 14.7, { z: 7.2, c: CO.mu, max: a - 4.4 }); });
  }, { junto });
}
const parrafo = (s, o) => { o = o || {}; return { h: 0, mide: (p, w) => p.parr(s, 0, 0, w, o, true) + (o.ab || 0), dib: (p, x, y, w) => p.parr(s, x, y + (o.z || 9.2) * PT * 0.95, w, o) }; };
const puntosL = (L, o_) => { const z = (o_ || {}).z || 9.2, al = z * PT * 0.95; return { h: 0, mide: (p, w) => L.reduce((a, s) => a + p.parr(s, 0, 0, w - 5, { z }, true) + 1.3, 0), dib: (p, x, y, w) => { let yy = y; L.forEach(s => { p.circ(x + 1.2, yy + al - 1.1, 0.75, (o_ && o_.c) || CO.az); yy += p.parr(s, x + 5, yy + al, w - 5, { z }) + 1.3; }); } }; };
const caja = (t, s) => ({ h: 0, mide: (p, w) => p.parr(s, 0, 0, w - 10, { z: 9.6 }, true) + 13, dib: (p, x, y, w, h) => { p.rect(x, y, w, h, '#eef3fd', 1.4); p.rect(x, y, 1.2, h, CO.az, 0.5); p.tx(t, x + 5, y + 6, { z: 9.6, f: 'b', c: CO.nav }); p.parr(s, x + 5, y + 11.4, w - 10, { z: 9.6 }); } });
const titulo = (t, s) => ({ h: 9.4, junto: 1, dib: (p, x, y, w) => { const a = p.tx(t, x, y + 6, { z: 14, f: 'c', c: CO.nav }); if (s) p.tx(s, x + a + 3, y + 6, { z: 8.4, c: CO.mu, max: w - a - 4 }); p.lin(x, y + 8, x + w, y + 8, CO.az, 0.5); } });
const aire = h => ({ h, dib() { } });

// ---------- maquetación: filas de 1 o 2 piezas, repartidas en hojas ----------
// filas: [[pieza, pieza?], …]; una fila con «junto» no se queda sola al final de la hoja
const cabP = b => (b.fig || b.tab ? 6 : 0) + (b.sub ? 3.6 : 0) + (b.ley && b.fig ? 4.2 : 0);
// el aspecto normal: el título de cada pieza va encima y con su leyenda. El informe de carrera trae el suyo (pie debajo de la figura)
const EST0 = { lim: PIE, crece: 0.4, extra: (p, b) => cabP(b), pinta(p, b, x, y, w, h, num) {
  let y1 = y; if (num) { const et = (b.fig ? 'Figura ' : 'Tabla ') + num, a = p.tx(et, x, y1 + 3.6, { z: 9.2, f: 'b', c: CO.az }); p.tx(b.fig || b.tab, x + a + 2, y1 + 3.6, { z: 9.2, f: 's', c: CO.nav, max: w - a - 2 }); y1 += 6; }
  if (b.sub) { p.tx(b.sub, x, y1 + 1.8, { z: 7.6, c: CO.mu, max: w }); y1 += 3.6; } if (b.ley && b.fig) { let q = x; b.ley.forEach(s => { p.rect(q, y1 - 0.2, 2.6, 2.6, s.c, 0.5); q += 3.8 + p.tx(s.n, q + 3.6, y1 + 2, { z: 7.8, c: CO.tx, max: w * 0.6 }) + 4; }); y1 += 4.2; }
  b.dib(p, x, y1, w, h - (y1 - y));
} };
function maqueta(p, filas, cab, pie, est) {
  est = est || EST0;
  let nf = 0, nt = 0; const GAP = 5.2, ga = r => r.junto ? 2.2 : r.gap || GAP, R = filas.map(f => { const L = (Array.isArray(f) ? f : [f]).filter(Boolean); if (!L.length) return null; const w = (AN - 7 * (L.length - 1)) / L.length; L.forEach(b => { b._w = w; b._h = (b.mide ? b.mide(p, w) : b.h) + est.extra(p, b, w); }); return { L, w, h: Math.max(...L.map(b => b._h)), junto: L.some(b => b.junto), salto: L.some(b => b.salto), gap: L[0].gap, mn: Math.max(0, ...L.map(b => b.min ? b.min + b._h - b.h : 0)), el: L.length && L.every(b => b.el) }; }).filter(Boolean);
  const lim = est.lim, R0 = R.map(r => r.h), reparte = f => {
    R.forEach((r, i) => { r.h = r.el ? Math.max(R0[i] * f, Math.min(R0[i], r.mn || 40)) : R0[i]; }); const HO = [[]]; let y = cab.alto(0); R.forEach((r, i) => {   // lo que va junto (un título y lo suyo) cuenta entero
      let nec = r.h, k = i; while (R[k].junto && R[k + 1]) { k++; nec += ga(R[k - 1]) + R[k].h; }
      if ((y + nec > lim && HO[HO.length - 1].length) || (r.salto && HO[HO.length - 1].length)) { HO.push([]); y = cab.alto(HO.length - 1); } HO[HO.length - 1].push(r); y += r.h + ga(r);
    }); return HO;
  };
  const F_ = [1, 0.92, 0.85, 0.78, 0.72], k0 = reparte(1).length, km = Math.min(...F_.map(f => reparte(f).length)), HO = reparte(F_.find(f => reparte(f).length === (km < k0 ? km : k0)));
  HO.forEach((hoja, k) => {   // si sobra sitio, crecen las gráficas (sin pasarse)
    const y0 = cab.alto(k), alto = hoja.reduce((a, r, i) => a + r.h + (i < hoja.length - 1 ? ga(r) : 0), 0), so = lim - y0 - alto, E = hoja.filter(r => r.el), he = E.reduce((a, r) => a + r.h, 0); if (so > 0 && he > 0 && (k < HO.length - 1 || so < 60)) { const g = Math.min(so, he * est.crece); E.forEach(r => { r.h += g * r.h / he; }); }
  });
  HO.forEach((hoja, k) => {
    if (k) p.nueva(); cab.dib(k, HO.length); let yy = cab.alto(k);
    hoja.forEach(r => { r.L.forEach((b, j) => est.pinta(p, b, MX + j * (r.w + 7), yy, r.w, b.el ? r.h : b._h, b.fig ? ++nf : b.tab ? ++nt : 0)); yy += r.h + ga(r); });
    pie(k, HO.length);
  });
  return HO.length;
}

// ---------- la librería y las letras: se cargan solo al hacer un informe ----------
const LIB = {};
const aB64 = b => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
function carga(car) {   // car: con la letra del informe de carrera; si no, con la de los informes de un atleta
  const k = car ? 1 : 0, Q = car ? { ir: 'informe-r', ib: 'informe-b' } : { r: 'barlow-r', s: 'barlow-s', b: 'barlow-b', c: 'barlow-c' }; if (LIB[k]) return LIB[k]; const base = (G.INF_BASE || 'informe/');
  const script = () => G.jspdf ? Promise.resolve() : new Promise((si, no) => { const s = document.createElement('script'); s.src = base + 'jspdf.umd.min.js'; s.onload = () => (G.jspdf ? si() : no(new Error('lib'))); s.onerror = () => no(new Error('red')); document.head.appendChild(s); });
  const letra = f => fetch(base + f + '.ttf').then(r => { if (!r.ok) throw new Error('red'); return r.arrayBuffer(); }).then(aB64);
  LIB[k] = Promise.all([script()].concat(Object.values(Q).map(letra))).then(L => Object.fromEntries(Object.keys(Q).map((q, i) => [q, L[i + 1]]))); LIB[k].catch(() => { LIB[k] = null; }); return LIB[k];
}
async function hojaNueva(meta) {
  const L = await carga(meta.car), doc = new G.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
  (meta.car ? [['ir', 'Informe', 'normal'], ['ib', 'Informe', 'bold']] : [['r', 'Barlow', 'normal'], ['b', 'Barlow', 'bold'], ['s', 'BarlowS', 'normal'], ['c', 'BarlowC', 'normal']]).forEach(([k, f, e]) => { doc.addFileToVFS(k + '.ttf', L[k]); doc.addFont(k + '.ttf', f, e); });
  doc.setProperties({ title: limpia(meta.tit), author: limpia(meta.autor || ''), subject: 'Informe', creator: 'Entrenador' }); return papel(doc, meta.car ? { r: ['Informe', 'normal'], s: ['Informe', 'bold'], b: ['Informe', 'bold'], c: ['Informe', 'bold'] } : null);
}
// cabeceras y pie comunes. c = {rot (tipo de informe), tit, res: [valor, nombre], linea, datos: [[nombre, valor]], firma, sub, logo: {d, w, h}, vid, corta}
function cabecera(p, c) {
  const D = (c.datos || []).filter(d => d && d[1]), porF = D.length > 5 ? 4 : Math.max(1, D.length), nF = Math.ceil(D.length / porF), h1 = D.length ? 41 + nF * 10.5 + 5 : (c.logo && c.logo.d) || c.vid ? 45 : 38;
  const logo = (x, y, mw, mh, der) => { if (!c.logo || !c.logo.d) return 0; const r = Math.min(mw / c.logo.w, mh / c.logo.h), a = c.logo.w * r, b = c.logo.h * r; p.img(c.logo.d, der ? x - a : x, y + (mh - b) / 2, a, b); return a; };
  return {
    alto: k => k ? 23 : h1,
    dib(k) {
      p.rect(0, 0, W, 3.2, CO.nav); p.rect(0, 3.2, W, 0.9, CO.az);
      if (k) { p.tx(c.corta, MX, 13.4, { z: 9.4, f: 's', c: CO.nav, max: AN * 0.68 }); const a = logo(W - MX, 7, 34, 9, true); if (!a) p.tx(c.firma || '', W - MX, 13.4, { z: 8.6, c: CO.mu, a: 'r', max: AN * 0.3 }); p.lin(MX, 17.4, W - MX, 17.4, CO.li, 0.3); return; }
      const a = logo(W - MX, 8.5, 46, 14, true); p.tx(c.firma || '', a ? W - MX : W - MX, a ? 26 : 13.5, { z: 9.6, f: 's', c: CO.nav, a: 'r', max: 80 }); if (c.sub) p.tx(c.sub, W - MX, a ? 29.8 : 17.5, { z: 8, c: CO.mu, a: 'r', max: 80 });
      p.tx(String(c.rot || '').toUpperCase(), MX, 13.5, { z: 8.6, f: 's', c: CO.az }); p.tx(c.tit, MX, 24.5, { z: 28, f: 'c', c: CO.nav, max: 108, zmin: 17 }); if (c.linea) p.tx(c.linea, MX, 30.8, { z: 9.4, c: CO.mu, max: 118 });
      if (c.res) { const wv = p.ancho(c.res[0], 26, 'c'); p.tx(c.res[0], W - MX, a ? 38.6 : 30.8, { z: 26, f: 'c', c: CO.az, a: 'r' }); p.tx(c.res[1], W - MX - wv - 2.5, a ? 38.6 : 30.8, { z: 8.6, c: CO.mu, a: 'r' }); }
      if (c.vid) { const t = 'Ver vídeo', w = p.ancho(t, 8.6, 's') + 11; p.rect(MX, 33.4, w, 6, CO.az, 1.2); p.doc.setFillColor(CO.bl); p.doc.triangle(MX + 3, 34.9, MX + 3, 37.9, MX + 5.6, 36.4, 'F'); p.tx(t, MX + 7.6, 37.4, { z: 8.6, f: 's', c: CO.bl }); p.enlace(MX, 33.4, w, 6, c.vid); }
      const y0 = 41; if (D.length) { p.rect(MX, y0, AN, nF * 10.5 + 0.8, CO.fo, 1.4); const wc = AN / porF; D.forEach((d, i) => { const x = MX + (i % porF) * wc + 3.4, y = y0 + Math.floor(i / porF) * 10.5; p.tx(d[0], x, y + 4.3, { z: 7.4, c: CO.mu }); p.tx(d[1], x, y + 8.7, { z: 10, f: 's', c: CO.tx, max: wc - 4.4 }); }); }
    },
    pie(k, N) { p.lin(MX, 287, W - MX, 287, CO.li, 0.3); p.tx([c.firma, c.con].filter(Boolean).join(' · '), MX, 291, { z: 7.4, c: CO.mu, max: AN * 0.7 }); p.tx((k + 1) + ' de ' + N, W - MX, 291, { z: 7.8, f: 's', c: CO.mu, a: 'r' }); }
  };
}

// ---------- análisis de una carrera con parciales ----------
// f = {t: [acumulados], p: [pasos de cada parcial], tr, ap: {c1d, c1i, v1d, v1i, c2d, c2i, v2d, v2i}} · P = distancias en metros
const seg3 = v => { const x = num(v); return x > 0 ? (x > 1 ? x / 1000 : x) : null; };   // contacto y vuelo: 0,118 s o 118 ms
function apoyos(a) {
  if (!a) return null; const q = k => seg3(a[k]), z = { c1d: q('c1d'), c1i: q('c1i'), v1d: q('v1d'), v1i: q('v1i'), c2d: q('c2d'), c2i: q('c2i'), v2d: q('v2d'), v2i: q('v2i') };
  z.c1 = media([z.c1d, z.c1i]); z.v1 = media([z.v1d, z.v1i]); z.c2 = media([z.c2d, z.c2i]); z.v2 = media([z.v2d, z.v2i]); z.k1 = z.c1 && z.v1 ? z.v1 / z.c1 : null; z.k2 = z.c2 && z.v2 ? z.v2 / z.c2 : null;
  const c = (x, y) => x && y ? (y / x - 1) * 100 : null; Object.assign(z, { dc: c(z.c1, z.c2), dv: c(z.v1, z.v2), dcd: c(z.c1d, z.c2d), dci: c(z.c1i, z.c2i), dvd: c(z.v1d, z.v2d), dvi: c(z.v1i, z.v2i), dk: z.k1 && z.k2 ? z.k2 - z.k1 : null });
  return z.c1 || z.v1 || z.c2 || z.v2 ? z : null;
}
function analiza(f, P) {
  const acu = P.map((_, i) => ok(f.t[i]) && f.t[i] > 0 ? f.t[i] : null), T = P.map((x, i) => {
    const de = i ? P[i - 1] : 0, t0 = i ? acu[i - 1] : 0; if (acu[i] == null || t0 == null || acu[i] <= t0) return null;
    const t = acu[i] - t0, pas = num((f.p || [])[i]), o = { de, a: x, t, v: (x - de) / t }; if (pas > 0) { o.pas = pas; o.lon = (x - de) / pas; o.fre = pas / t; } return o;
  });
  const A = { P, acu, T, fin: acu[acu.length - 1], tr: num(f.tr), ap: apoyos(f.ap) }, D = P[P.length - 1], V = k => T.map(x => x && ok(x[k]) ? x[k] : null), cam = L => L.map((v, i) => i > 1 && ok(v) && ok(L[i - 1]) ? (v / L[i - 1] - 1) * 100 : null);
  A.v = V('v'); A.tp = V('t'); A.lon = V('lon'); A.fre = V('fre'); A.pas = V('pas'); A.cv = cam(A.v); A.cl = cam(A.lon); A.cf = cam(A.fre); A.pct = P.map(() => null);
  if (A.fin) { A.vm = D / A.fin; A.pct = A.tp.map(t => ok(t) ? t / A.fin * 100 : null); if (A.pas.every(ok)) { A.npas = A.pas.reduce((a, b) => a + b, 0); A.lonm = D / A.npas; A.frem = A.npas / A.fin; } }
  // del parcial más rápido al más lento que viene después (sin contar el primero, que es de aceleración): los tres cambios salen de los mismos dos parciales
  const Q = T.map((x, i) => i && x ? i : -1).filter(i => i > 0); if (Q.length >= 2) {
    A.im = Q.reduce((a, b) => T[b].v > T[a].v ? b : a); const des = Q.filter(i => i > A.im);
    if (des.length) { A.ip = des.reduce((a, b) => T[b].v < T[a].v ? b : a); const a = T[A.im], b = T[A.ip]; A.pv = (b.v / a.v - 1) * 100; if (a.lon && b.lon) { A.pl = (b.lon / a.lon - 1) * 100; A.pf = (b.fre / a.fre - 1) * 100; } }
  }
  A.de = (a, b) => { const i = P.indexOf(b), j = P.indexOf(a), x = i >= 0 ? acu[i] : null, y = a === 0 ? 0 : j >= 0 ? acu[j] : null; return ok(x) && ok(y) && x > y ? x - y : null; };
  return A;
}
// la misma carrera vista solo en los puntos P (los pasos de los tramos que se juntan se suman)
function enP(f, P) {
  const t = P.map(m => { const i = f.P.findIndex(x => Math.abs(x - m) < 0.01); return i < 0 ? null : f.t[i]; }), p = P.map((m, i) => { const a = i ? P[i - 1] : 0; let s = 0, k = 0, falta = 0; f.P.forEach((x, j) => { if (x > a + 0.01 && x <= m + 0.01) { k++; const v = num((f.p || [])[j]); if (v > 0) s += v; else falta = 1; } }); return k && !falta ? s : null; });
  return Object.assign({}, f, { P, t, p: p.some(ok) ? p : [] });
}
const conDato = f => { const u = f.P.length - 1, P = f.P.filter((_, i) => i === u || (ok(f.t[i]) && f.t[i] > 0)); return P.length === f.P.length ? f : enP(f, P); };   // sin los puntos que no se han cronometrado
// ---------- vallas: el paso por el 200 (en 400 m vallas) y los grupos de tres vallas. Las mismas cuentas que el informe de la app ----------
const GR3 = [[1, 4], [4, 7], [7, 10]], GR3N = GR3.map(([a, b]) => 'H' + a + '–H' + b), OR3 = ['1.er', '2.º', '3.er'];
// A = el análisis de alguien o una media con sus parciales. → {B: [{t, m (intervalo medio), v}], cv: cambio de velocidad (%) del 2.º y del 3.er grupo frente al anterior, tot: del 1.º al 3.º, e: {a, b, d, p, pm}}
function vallasDe(A, prueba, sx) {
  const X = TS(), Q = X.VALLAS_P[prueba]; if (!A || !Q || Q.length !== 11) return null;
  const ix = m => A.P.findIndex(q => Math.abs(q - m) < 0.01), de = (a, b) => { const i = ix(b), j = a ? ix(a) : -1; if (i < 0 || (a && j < 0)) return null; if (A.acu) return ok(A.acu[i]) && (!a || ok(A.acu[j])) ? A.acu[i] - (a ? A.acu[j] : 0) : null; let s = 0; for (let q = j + 1; q <= i; q++) { if (!A.tp || !ok(A.tp[q])) return null; s += A.tp[q]; } return s; };
  const B = GR3.map(([a, b]) => { const t = de(Q[a - 1], Q[b - 1]); return t > 0 ? { t, m: t / 3, v: (Q[b - 1] - Q[a - 1]) / t } : null; }), c = (i, j) => B[i] && B[j] ? (B[j].v / B[i].v - 1) * 100 : null, o = { B, cv: [null, c(0, 1), c(1, 2)], tot: c(0, 2), sal: de(0, Q[0]), fin: de(Q[9], Q[10]), e: null };
  if (prueba === '400 m vallas') { const h5 = de(0, 185), h = de(185, 220), f = de(0, 400); if (h5 > 0 && h > 0 && f > 0) { const a = h5 + X.ncK(sx === 'H' || sx === 'M' ? sx : null) * h, b = f - a; o.e = { a, b, d: b - a, p: (b / a - 1) * 100, pm: (b - a) / f * 100 }; } }
  return o.e || B.some(Boolean) ? o : null;
}
const masT = d => Math.abs(d) < 0.005 ? 'igual de rápido que' : n(Math.abs(d), 2) + ' s más ' + (d > 0 ? 'lento' : 'rápido') + ' que';
const TXK = ['v', 'tp', 'lon', 'fre', 'cv', 'cl', 'cf', 'pct', 'pas'], NUK = ['pv', 'pl', 'pf', 'vm', 'lonm', 'frem', 'npas', 'fin', 'tr'], APK = ['c1', 'v1', 'c2', 'v2', 'k1', 'k2', 'dc', 'dv', 'dk'];
function promedia(L, nom) {   // la media de varios análisis con los mismos parciales
  const M = { nom, N: L.length, P: L[0].P }, col = (g, d) => { const Q = L.map(g).filter(ok); return Q.length >= (d || 1) ? media(Q) : null; };
  TXK.forEach(k => { M[k] = M.P.map((_, i) => col(A => A[k][i])); }); NUK.forEach(k => { M[k] = col(A => A[k]); }); const ap = {}; let hay = 0; APK.forEach(k => { ap[k] = col(A => A.ap && A.ap[k]); if (ok(ap[k])) hay = 1; }); M.ap = hay ? ap : null; return M;
}
// una media escrita a mano (la muestra de otro estudio): líneas «velocidad: −1,7; −2,8; …»
const MPK = { velocidad: 'cv', longitud: 'cl', frecuencia: 'cf', 'perdida velocidad': 'pv', 'perdida longitud': 'pl', 'perdida frecuencia': 'pf', 'contacto sin fatiga': 'c1', 'vuelo sin fatiga': 'v1', 'contacto con fatiga': 'c2', 'vuelo con fatiga': 'v2', 'cambio contacto': 'dc', 'cambio vuelo': 'dv', 'kuznetsov sin fatiga': 'k1', 'kuznetsov con fatiga': 'k2', parciales: 'tp', 'velocidades': 'v', longitudes: 'lon', frecuencias: 'fre' };
const llano = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
function leeMedia(tx, P) {
  const M = { nom: '', P, propia: 1 }, ap = {}; let k = 0; TXK.forEach(q => { M[q] = P.map(() => null); });
  String(tx || '').split(/\n/).forEach(l => { const m = /^([^:]+):(.+)$/.exec(l); if (!m) return; const c = llano(m[1]), q = MPK[c]; if (c === 'nombre') { M.nom = m[2].trim().slice(0, 60); return; } if (!q) return; const V = m[2].split(/[;\t]| {2,}/).map(num).filter(ok); if (!V.length) return; k++;
    if (APK.includes(q)) ap[q] = V[0]; else if (TXK.includes(q)) { const L = P.map(() => null); V.slice(-P.length).forEach((v, i, B) => { L[P.length - B.length + i] = v; }); M[q] = L; } else M[q] = V[0]; });
  if (ap.c1 && ap.v1 && !ap.k1) ap.k1 = ap.v1 / ap.c1; if (ap.c2 && ap.v2 && !ap.k2) ap.k2 = ap.v2 / ap.c2; if (ap.k1 && ap.k2) ap.dk = ap.k2 - ap.k1; M.ap = Object.keys(ap).length ? ap : null; return k ? M : null;
}

// ---------- piezas de una carrera (un atleta; M = con quién se compara, puede faltar) ----------
const tr_ = (A, i) => (i ? A.P[i - 1] : 0) + '–' + A.P[i], pc = (v, d) => ok(v) ? sg(v, d == null ? 1 : d) + ' %' : '—', T2 = v => n(v, 2);
const fTs = s => !ok(s) ? '—' : TS().fT(s), fTu = s => !ok(s) ? '—' : TS().fT(s) + (s < 60 ? ' s' : '');
const lab = (A, o) => A.P.map((_, i) => o.hom ? (i ? TS().hNom(A.P[i - 1]).replace('Salida', '0') + '–' : '') + TS().hNom(A.P[i]) : tr_(A, i));
function parTabla(A, o) {   // tiempos de paso: una columna por punto
  const H = o.hom ? A.P.map(TS().hNom) : A.P.map(x => x + ' m'), F = [['Acumulado (s)'].concat(A.acu.map(fTs)), ['Parcial (s)'].concat(A.tp.map(T2)), ['Velocidad (m/s)'].concat(A.v.map(T2))], dest = {};
  if (A.pct.some(ok)) F.push(['% del tiempo total'].concat(A.pct.map(v => n(v, 1)))); if (A.pas.some(ok)) { F.push([o.hom ? 'Pasos' : 'Pasos', ...A.pas.map(v => n(v, v % 1 ? 1 : 0))]); if (!o.hom) F.push(['Longitud de paso (m)'].concat(A.lon.map(T2)), ['Frecuencia (pasos/s)'].concat(A.fre.map(T2))); }
  dest[0] = 'az'; const an = [A.P.length > 9 ? 2.5 : 2.2].concat(A.P.map(() => 1)); return tabla({ t: 'Tiempos de paso y parciales', cab: [''].concat(H), F, dest, an, hf: 6.1 });
}
function duo(A, M, k, o) {   // barras del atleta y de la media, por parcial
  const i0 = o.i0 || 0, S = [{ n: o.yo, c: CO.az, v: A[k].slice(i0) }]; if (M && M[k] && M[k].slice(i0).some(ok)) S.push({ n: M.nom, c: CO.gr, v: M[k].slice(i0) });
  return gBarras(Object.assign({ cats: lab(A, o).slice(i0), S, leySiempre: 0 }, o));
}
function bCarrera(A, M, o) {
  const F = [], yo = o.yo, c = Object.assign({ yo }, o), con = M ? 'Frente a: ' + M.nom + (M.N > 1 ? ' (n = ' + M.N + ')' : '') + '.' : '';
  if (o.hom) { A.pl = A.pf = null; } if (A.acu.filter(ok).length < 2) { if (A.ap) F.push(...bApoyos(A.ap, M && M.ap, c, M)); return F; }
  F.push(titulo('Tiempos y velocidad', o.hom ? 'De valla a valla, desde el disparo' : 'Tiempos desde ' + (o.sal || 'la salida')), parTabla(A, c)); const P = A.P, paso = P[0], n50 = paso === 50 && P.length > 3;
  const g1 = gBarras({ t: 'Tiempo de cada parcial (s)', cats: lab(A, c), S: [{ n: yo, c: CO.az, v: A.tp, cs: A.tp.map((_, i) => i === A.im ? CO.ve : null) }], h: 46, sub: ok(A.im) ? 'En verde, el parcial más rápido.' : '' });
  if (n50) { const L = P.map((x, i) => i ? [(i > 1 ? P[i - 2] : 0) + '–' + x, A.de(i > 1 ? P[i - 2] : 0, x)] : null).filter(Boolean); F.push([g1, L.some(q => ok(q[1])) ? gBarras({ t: 'Cada 100 m, de 50 en 50 (s)', cats: L.map(q => q[0]), S: [{ n: yo, c: CO.az, v: L.map(q => q[1]) }], h: 46, sub: 'Tiempo de cada 100 m seguidos.' }) : null]); } else if (P.length > 6) F.push(g1);
  const LV = [{ n: yo, c: CO.az, v: A.v }]; if (M && M.v && M.v.some(ok)) LV.push({ n: M.nom, c: CO.gr, v: M.v, disc: [1.8, 1.2] }); const g2 = gLineas({ t: 'Velocidad en cada parcial (m/s)', cats: lab(A, c), S: LV, h: 54, sub: M && M.nota || '' }); F.push(n50 || P.length > 6 ? (A.v.filter(ok).length > 1 ? g2 : null) : [g1, A.v.filter(ok).length > 1 ? g2 : null]);
  if (o.hom) F.push(...bVallas(A, M, c));
  if (A.cv.some(ok)) { F.push(titulo('Cómo cambia la velocidad', con || 'Cada parcial frente al anterior')); if (A.cv.slice(2).length > 1) F.push(duo(A, M, 'cv', Object.assign({}, c, { t: 'Cambio de velocidad frente al parcial anterior (%)', i0: 2, fmt: v => sg(v, 1), h: 52, sub: 'Negativo: pierde velocidad.' }))); }
  if (ok(A.pv)) {
    const a = A.T[A.im], b = A.T[A.ip], K = ['Velocidad', 'Longitud de paso', 'Frecuencia'], va = [A.pv, A.pl, A.pf], S = [{ n: yo, c: CO.az, v: va }]; if (M && ok(M.pv)) S.push({ n: M.nom, c: CO.gr, v: [M.pv, M.pl, M.pf] }); const k = va.filter(ok).length;
    const g = gBarras({ t: 'Del parcial más rápido al más lento (%)', cats: K.slice(0, k), S: S.map(s => Object.assign({}, s, { v: s.v.slice(0, k) })), fmt: v => sg(v, 1), h: 50, sub: 'De ' + (o.hom ? lab(A, c)[A.im] : a.de + '–' + a.a + ' m') + ' a ' + (o.hom ? lab(A, c)[A.ip] : b.de + '–' + b.a + ' m') + '.' });
    const Fi = [['Parcial más rápido', T2(a.v) + ' m/s'], ['Parcial más lento', T2(b.v) + ' m/s'], ['Pérdida de velocidad', pc(A.pv)]]; if (ok(A.pl)) Fi.push(['… por la longitud', pc(A.pl)], ['… por la frecuencia', pc(A.pf)]); if (M && ok(M.pv)) Fi.forEach((f, i) => f.push(i === 2 ? pc(M.pv) : i === 3 ? pc(M.pl) : i === 4 ? pc(M.pf) : i === 0 && M.v && M.v.some(ok) ? T2(Math.max(...M.v.slice(1).filter(ok))) + ' m/s' : i === 1 && M.v && M.v.some(ok) ? T2(Math.min(...M.v.slice(M.v.indexOf(Math.max(...M.v.slice(1).filter(ok)))).filter(ok))) + ' m/s' : '—'));
    F.push([k > 1 ? g : null, tabla({ t: k > 1 ? 'De dónde viene la pérdida' : 'Cuánta velocidad se pierde', cab: ['', 'Atleta'].concat(M && ok(M.pv) ? [M.N === 1 ? M.nom : 'Media'] : []), F: Fi, an: M && ok(M.pv) ? [2, 1.1, 1.1] : [2, 1.1], dest: { 2: 'az' }, hf: 7 })]);
  }
  if (A.lon.some(ok) && !o.hom) {
    F.push(titulo('Longitud y frecuencia de paso', A.npas ? n(A.npas, A.npas % 1 ? 1 : 0) + ' pasos · media ' + T2(A.lonm) + ' m y ' + T2(A.frem) + ' pasos/s' : ''));
    const ln = (k, t, d) => { const S = [{ n: yo, c: CO.az, v: A[k] }]; if (M && M[k] && M[k].some(ok)) S.push({ n: M.nom, c: CO.gr, v: M[k], disc: [1.8, 1.2] }); return gLineas({ t, cats: lab(A, c), S, h: 48, fmt: v => n(v, d) }); };
    F.push([ln('lon', 'Longitud de paso (m)', 2), ln('fre', 'Frecuencia de paso (pasos/s)', 2)]);
    F.push([duo(A, M, 'cl', Object.assign({}, c, { t: 'Cambio de la longitud (%)', i0: 2, fmt: v => sg(v, 1), h: 46, sub: 'Frente al parcial anterior.' })), duo(A, M, 'cf', Object.assign({}, c, { t: 'Cambio de la frecuencia (%)', i0: 2, fmt: v => sg(v, 1), h: 46, sub: 'Frente al parcial anterior.' }))]);
  }
  if (A.ap) F.push(...bApoyos(A.ap, M && M.ap, c, M));
  return F;
}
function bVallas(A, M, o) {   // los dos 200 y los grupos de tres vallas
  const H = vallasDe(A, o.pru, o.sx), F = [], R = M && vallasDe(M, o.pru, o.sx), mn = M ? (M.N === 1 ? M.nom : 'Media') : '', S2 = (v, r) => [{ n: o.yo, c: CO.az, v }].concat(r && r.some(ok) ? [{ n: M.nom, c: CO.gr, v: r }] : []), s1 = v => sg(v, 1); if (!H) return F;
  if (H.e) { const e = H.e, r = R && R.e, fi = (t, g) => [t, g(e)].concat(r ? [g(r)] : []); F.push(titulo('Los dos 200', 'El paso por el 200, con la velocidad de la H5 a la H6'));
    F.push([gBarras({ t: 'Tiempo de cada 200 (s)', cats: ['1.er 200', '2.º 200'], S: S2([e.a, e.b], r && [r.a, r.b]), h: 46, sub: 'El 200 no se cronometra: está calculado.' }), tabla({ t: 'Diferencial', cab: ['', 'Atleta'].concat(r ? [mn] : []), F: [fi('1.er 200', q => '≈ ' + T2(q.a) + ' s'), fi('2.º 200', q => '≈ ' + T2(q.b) + ' s'), fi('Diferencial (2.º − 1.º)', q => sg(q.d, 2) + ' s'), fi('… en % del 1.er 200', q => pc(q.p)), fi('… en % de la marca', q => pc(q.pm))], an: r ? [2, 1.1, 1.1] : [2, 1.1], dest: { 2: 'az' }, hf: 7 })]); }
  if (H.B.filter(Boolean).length > 1) { const B = H.B, T = [], pt = t => A.fin && ok(t) ? n(t / A.fin * 100, 1) : '—', ot = (l, t, m) => ok(t) && T.push([l, T2(t), '—', T2(m / t), pt(t), '—', '—']), Q = TS().VALLAS_P[o.pru];
    F.push(titulo('De tres en tres vallas', 'De la H1 a la H10, en tres grupos'), [gBarras({ t: 'Velocidad de cada grupo (m/s)', cats: GR3N, S: S2(B.map(b => b && b.v), R && R.B.map(b => b && b.v)), h: 46 }), gBarras({ t: 'Cambio de velocidad (%)', cats: ['2.º grupo', '3.er grupo', 'Del 1.º al 3.º'], S: S2([H.cv[1], H.cv[2], H.tot], R && [R.cv[1], R.cv[2], R.tot]), fmt: s1, h: 46, sub: 'Cada grupo frente al anterior, y el último frente al primero.' })]);
    ot('Salida–H1', H.sal, Q[0]); const i0 = T.length; B.forEach((b, i) => T.push(b ? [OR3[i] + ' grupo · ' + GR3N[i], T2(b.t), T2(b.m), T2(b.v), pt(b.t), i && B[i - 1] ? sg(Math.round(b.m * 100) / 100 - Math.round(B[i - 1].m * 100) / 100, 2) : '—', pc(H.cv[i])] : [OR3[i] + ' grupo · ' + GR3N[i]].concat(Array(6).fill('—')))); ot('H10–Meta', H.fin, Q[10] - Q[9]);
    F.push(tabla({ t: 'Los grupos de tres vallas, en números', cab: ['', 'Tiempo (s)', 'Interv. medio (s)', 'Velocidad (m/s)', '% del total', 'Dif. interv. (s)', 'Dif. veloc. (%)'], F: T, an: [1.9, 1, 1.2, 1.15, 0.95, 1.2, 1.1], dest: { [i0]: 'az', [i0 + 1]: 'az', [i0 + 2]: 'az' }, hf: 6.4, sub: 'Intervalo medio: de valla a valla. Las dos últimas columnas, frente al grupo anterior.' })); }
  return F;
}
function bApoyos(a, m, o, M) {
  const F = [titulo('Contacto y vuelo', 'Sin fatiga y con fatiga')], L = [], p = (l, tc, tv, g, mm) => { if (ok(tc) && ok(tv)) L.push({ l, tc, tv, g, m: mm }); };
  p('Derecha', a.c1d, a.v1d, 'Sin fatiga'); p('Izquierda', a.c1i, a.v1i, 'Sin fatiga'); p('Media', a.c1, a.v1, 'Sin fatiga', 1); p('Derecha', a.c2d, a.v2d, 'Con fatiga'); p('Izquierda', a.c2i, a.v2i, 'Con fatiga'); p('Media', a.c2, a.v2, 'Con fatiga', 1);
  if (L.length) F.push(gApil({ t: 'Tiempo de contacto y de vuelo (s)', L, h: 56 }));
  const K = [['Contacto', a.dc, m && m.dc], ['Vuelo', a.dv, m && m.dv]].filter(q => ok(q[1])), S = [{ n: o.yo, c: CO.az, v: K.map(q => q[1]) }]; if (m && K.some(q => ok(q[2]))) S.push({ n: M.nom, c: CO.gr, v: K.map(q => q[2]) });
  const g1 = K.length ? gBarras({ t: 'Cambio con la fatiga (%)', cats: K.map(q => q[0]), S, fmt: v => sg(v, 1), h: 46 }) : null, Q = [['Sin fatiga', a.k1, m && m.k1], ['Con fatiga', a.k2, m && m.k2]].filter(q => ok(q[1])), S2 = [{ n: o.yo, c: CO.az, v: Q.map(q => q[1]) }]; if (m && Q.some(q => ok(q[2]))) S2.push({ n: M.nom, c: CO.gr, v: Q.map(q => q[2]) });
  const g2 = Q.length ? gBarras({ t: 'Índice de Kuznetsov', cats: Q.map(q => q[0]), S: S2, h: 46, cero: 1, sub: 'Vuelo ÷ contacto.' }) : null; if (g1 || g2) F.push([g1, g2]);
  if (ok(a.dcd) || ok(a.dci) || ok(a.dvd) || ok(a.dvi)) F.push(tabla({ t: 'Cambio por pierna, de sin fatiga a con fatiga', cab: ['', 'Derecha', 'Izquierda', 'Media'], F: [['Tiempo de contacto', pc(a.dcd), pc(a.dci), pc(a.dc)], ['Tiempo de vuelo', pc(a.dvd), pc(a.dvi), pc(a.dv)]].map(f => f.map(s => s === '— %' ? '—' : s)) }));
  return F;
}

// ---------- el resto de tests ----------
const ZP = Z => Z.map(z => [z[0], z[1], z[2]]);
function gCV(R, o) {   // recta carga–velocidad
  const P = R.filas.filter(f => f.vm > 0).sort((a, b) => a.kg - b.kg), x0 = Math.min(...P.map(f => f.kg)), x1 = Math.max(...P.map(f => f.kg)), S = [{ linea: 1, c: CO.gr, g: 0.6, disc: [1.8, 1.2], p: [[x0, R.lv ? R.lv.a + R.lv.b * x0 : 0], [x1, R.lv ? R.lv.a + R.lv.b * x1 : 0]] }, { c: CO.az, p: P.map(f => [f.kg, f.vm]), et: P.map(f => n(f.vm, 2)) }];
  return gXY({ t: o.t, sub: o.sub, nx: 'Carga (kg)', S: R.lv ? S : S.slice(1), h: 56 });
}
function bTest(it, items, o) {   // el contenido propio de cada test, sin la comparación ni la evolución
  const X = TS(), Z = X.Z, R = X.calc(it), d = it.d || {}, F = [], t = it.tipo, k = (...a) => a;
  if (t === 'vam') { const Ms = X.mssDe(items), mss = Ms && Ms.v; F.push(kpis([k('VAM', n(R.vam, 2) + ' m/s', n(R.kmh, 1) + ' km/h'), k('Ritmo', X.fT(R.ritmo, true) + '/km', 'a la VAM'), k('Test', n(num(d.dist)) + ' m', 'en ' + fTs(X.tiempo(d.dur))), mss ? k('Reserva anaeróbica', n(mss - R.vam, 2) + ' m/s', 'MSS − VAM') : null]));
    const pr = [0.6, 0.7, 0.8, 0.9, 0.95, 1, 1.05, 1.1, 1.2]; F.push([mss ? gBarras({ t: 'VAM, velocidad máxima y reserva (m/s)', cats: ['VAM', 'Velocidad máx.', 'Reserva'], S: [{ n: '', c: CO.az, v: [R.vam, mss, mss - R.vam], cs: [null, CO.nav, CO.na] }], cero: 1, h: 58, sub: 'La velocidad máxima, de su último test de velocidad.' }) : null, tabla({ t: 'Ritmos según la VAM', cab: ['% VAM', 'km/h', 'Ritmo /km', '400 m'], al: 'lrrr', F: pr.map(p => [n(p * 100) + ' %', n(R.kmh * p, 1), X.fT(1000 / (R.vam * p), true), X.fT(400 / (R.vam * p), true)]), dest: { 5: 'az' } })]); }
  else if (t === 'l30' || t === 'p30' || t === 'c30') {
    const T = R.T || [], p5 = t !== 'l30'; if (t === 'l30') F.push(kpis([R.total ? k('30 m lanzados', n(R.total, 2) + ' s') : null, k('Mejor 10 m', n(R.mejor10, 2) + ' s'), k('Velocidad máxima', n(R.mss, 2) + ' m/s', n(R.mss * 3.6, 1) + ' km/h')]));
    else if (t === 'c30') F.push(kpis([k('30 m con carga', n(R.total, 2) + ' s'), k('Carga', n(num(d.carga), 1) + ' kg', R.pct != null ? n(R.pct) + ' % del peso' : ''), k('Mejor 5 m', n(R.mejor5, 2) + ' m/s')]));
    else F.push(kpis([k('30 m parado', n(R.total, 2) + ' s'), R.fv ? k('F0', n(R.fv.F0, 2) + ' N/kg', 'fuerza al arrancar') : null, R.fv ? k('V0', n(R.fv.V0, 2) + ' m/s', 'velocidad teórica') : null, R.fv ? k('Potencia máx.', n(R.fv.Pmax, 1) + ' W/kg', 'F0 × V0 ÷ 4') : k('Mejor 5 m', n(R.mejor5, 2) + ' m/s')]));
    if (T.length) { const ct = T.map(x => x.de + '–' + x.a + ' m'); if (p5) { let a = 0; F.push(tabla({ t: 'Tiempos de paso', cab: [''].concat(T.map(x => x.a + ' m')), F: [['Acumulado (s)'].concat(T.map(x => n(a += x.t, 2))), ['Parcial (s)'].concat(T.map(x => n(x.t, 2))), ['Velocidad (m/s)'].concat(T.map(x => n(x.v, 2)))], an: [2.2].concat(T.map(() => 1)), dest: { 0: 'az' } })); }
      F.push([gBarras({ t: 'Tiempo de cada tramo (s)', cats: ct, S: [{ n: '', c: CO.az, v: T.map(x => x.t) }], h: 48 }), gBarras({ t: 'Velocidad de cada tramo (m/s)', cats: ct, S: [{ n: '', c: CO.az, v: T.map(x => x.v) }], h: 48, cero: p5 })]); }
    if (R.fv) { const f = R.fv; F.push([gXY({ t: 'Perfil fuerza–velocidad', nx: 'Velocidad (m/s)', sub: 'Fuerza horizontal (N/kg) según la velocidad.', ex: escala([0, f.V0], { cero: 1, k: 5 }), ey: escala([0, f.F0], { cero: 1 }), S: [{ linea: 1, c: CO.az, p: [[0, f.F0], [f.V0, 0]] }, { c: CO.az, p: [[0, f.F0], [f.V0, 0]], et: ['F0 ' + n(f.F0, 2), 'V0 ' + n(f.V0, 2)], dx: 4 }, { c: CO.na, p: [[f.V0 / 2, f.F0 / 2]], et: ['Pmax ' + n(f.Pmax, 1) + ' W/kg'], dx: 12 }], h: 60 }), tabla({ t: 'Valores del perfil', cab: ['Dato', 'Valor'], F: [['F0', n(f.F0, 2) + ' N/kg'], ['V0', n(f.V0, 2) + ' m/s'], ['Potencia máxima', n(f.Pmax, 1) + ' W/kg'], ['RFmax', n(f.RFmax, 1) + ' %'], ['DRF', f.DRF != null ? sg(f.DRF, 1) + ' %' : '—'], ['Velocidad máx. del modelo', n(f.vmax, 2) + ' m/s'], ['Peso y talla usados', n(num(d.masa), 1) + ' kg · ' + n(num(d.alt) > 3 ? num(d.alt) / 100 : num(d.alt), 2) + ' m']], an: [1.5, 1], hf: 6.6 })]); }
  } else if (t === 'l20') F.push(kpis([k('Mejor 20 m', n(R.mejor, 2) + ' s'), k('10 m equivalente', '≈ ' + n(R.eq10, 2) + ' s', '20 m ÷ 2'), k('Velocidad máxima', '≈ ' + n(R.mss, 2) + ' m/s')]), R.ints && R.ints.length > 1 ? gBarras({ t: 'Tiempo de cada intento (s)', cats: R.ints.map((_, i) => 'Intento ' + (i + 1)), S: [{ n: '', c: CO.az, v: R.ints }], h: 46 }) : null);
  else if (t === 'x1080') { const Pf = R.pf || {}, K = [['F0', 'N/kg', 2], ['V0', 'm/s', 2], ['Pmax', 'W/kg', 1], ['RFmax', '%', 1], ['DRF', '%', 1]].filter(q => Pf[q[0]] != null).slice(0, 5); F.push(K.length ? kpis(K.map(q => k(q[0], (q[0] === 'DRF' ? sg(Pf[q[0]], q[2]) : n(Pf[q[0]], q[2])) + ' ' + q[1]))) : null);
    const tb = R.filas.length ? tabla({ t: 'Cada carga', cab: ['Carga', 'Vel. máx.', 'Pérdida', 'Tiempo'], F: R.filas.map(f => [n(f.kg, 1) + ' kg', n(f.v, 2) + ' m/s', f.dec != null ? n(f.dec, 1) + ' %' : '—', f.t != null ? n(f.t, 2) + ' s' : '—']), hf: 6.6 }) : null; if (R.lv) F.push([gCV(R, { t: 'Carga y velocidad en el 1080', sub: 'Velocidad máxima (m/s) con cada carga.' }), tb], kpis([k('Pierde cada 10 kg', n(R.p10pct, 1) + ' %', n(R.p10, 2) + ' m/s'), k('Carga con −10 % de velocidad', '≈ ' + n(R.kg10, 1) + ' kg', 'técnica y velocidad'), k('Carga con −50 % de velocidad', '≈ ' + n(R.kgOpt, 1) + ' kg', 'máxima potencia')])); else F.push(tb); }
  else if (t === 'lact') { const P = (R.bas != null ? [['Basal', -4, R.bas]] : []).concat(R.pts.map(p => [p.mi + '′', p.mi, p.v])); F.push(kpis([R.bas != null ? k('Basal', n(R.bas, 1), 'mmol/L') : null, R.pico ? k('Pico', n(R.pico.v, 1), 'mmol/L, minuto ' + R.pico.mi) : null, R.delta != null ? k('Sube', '+' + n(R.delta, 1), 'mmol/L') : null, R.ult ? k('Minuto ' + R.ult.mi, n(R.ult.v, 1), R.acl != null ? 'ha bajado un ' + n(R.acl) + ' %' : '') : null]));
    if (P.length > 1) F.push(gLineas({ t: 'Lactato después del esfuerzo (mmol/L)', cats: P.map(p => p[0]), num: P.map(p => p[1]), S: [{ n: '', c: CO.na, v: P.map(p => p[2]) }], fmt: v => n(v, 1), h: 56, cero: 1, sub: [R.nombre, d.esf, d.rec ? 'recuperación ' + String(d.rec).toLowerCase() : ''].filter(Boolean).join(' · ') })); }
  else if (t === 'umb') { const s = R.Z.some(z => z.smo2 != null); F.push(tabla({ t: 'Umbrales y zonas', cab: ['', 'Ritmo /km', 'km/h', 'FC (lpm)', 'Lactato'].concat(s ? ['SmO2'] : []), F: R.Z.map(z => [z.nm, z.rit ? X.fT(z.rit, true) : '—', z.v ? n(z.v * 3.6, 1) : '—', z.fc ? n(z.fc) : '—', z.lac != null ? n(z.lac, 1) : '—'].concat(s ? [z.smo2 != null ? n(z.smo2) + ' %' : '—'] : [])), an: [2.4, 1, 1, 1, 1].concat(s ? [1] : []), hf: 7 })); const V = R.Z.filter(z => z.v); if (V.length > 1) F.push(gBarras({ t: 'Velocidad de cada zona (km/h)', cats: V.map(z => z.nm.replace(/ \(.*/, '')), S: [{ n: '', c: CO.az, v: V.map(z => z.v * 3.6) }], fmt: v => n(v, 1), h: 50 })); }
  else if (t === 'smo2') { F.push(kpis([R.desat != null ? k('Desaturación', n(R.desat, 1), 'puntos que baja') : null, R.reox != null ? k('Reoxigenación', n(R.reox) + ' %', 'de lo que bajó') : null, R.t12 ? k('Media recuperación', n(R.t12) + ' s') : null, R.thb != null ? k('THb', n(R.thb, 2), 'g/dL') : null])); const B = [['Basal', R.bas], ['Mínimo', R.min], ['Recuperado', R.rec]].filter(q => q[1] != null); if (B.length > 1) F.push(gBarras({ t: 'Saturación de oxígeno del músculo (%)', cats: B.map(q => q[0]), S: [{ n: '', c: CO.az, v: B.map(q => q[1]) }], fmt: v => n(v, 1), h: 50, sub: R.mus + (d.esf ? ' · ' + d.esf : '') })); }
  else if (t === 'salto') {
    const H = (d.h || []).map(num), J = H.map((h, i) => h > 0 ? ['Intento ' + (i + 1), h] : null).filter(Boolean), pl = d.pl || {}, PL = [['vd', 'Velocidad de despegue', 'm/s'], ['rsim', 'RSI-mod', ''], ['pot', 'Potencia pico', 'W/kg'], ['imp', 'Impulso concéntrico', 'N·s/kg'], ['asim', 'Asimetría del impulso', '%'], ['fe', 'Frenado excéntrico', 'N/s']].filter(q => num(pl[q[0]]) != null);
    F.push(kpis([k(R.nombre, n(R.h, 1) + ' cm', 'mejor intento'), R.rsi ? k('RSI', n(R.rsi, 2), 'altura ÷ contacto') : null, R.tc ? k('Contacto', n(R.tc) + ' ms') : null, R.rsim ? k('RSI-mod', n(R.rsim, 2), R.td ? 'despega en ' + n(R.td) + ' ms' : '') : null]));
    F.push([J.length > 1 ? gBarras({ t: 'Altura de cada intento (cm)', cats: J.map(q => q[0]), S: [{ n: '', c: CO.az, v: J.map(q => q[1]) }], fmt: v => n(v, 1), h: 46 }) : null, PL.length ? tabla({ t: 'Datos de la plataforma', cab: ['Dato', 'Valor'], F: PL.map(q => [q[1], n(num(pl[q[0]]), 2) + (q[2] ? ' ' + q[2] : '')]), an: [1.6, 1], hf: 6.6 }) : null]);
    const rf = d.ref || o.sx; if (R.rsim && R.base && rf && Z.ZRSIM[rf]) F.push(gRegla({ t: 'RSI-mod', v: R.rsim, Z: ZP(Z.ZRSIM[rf]), lo: rf === 'M' ? 0.12 : 0.2, hi: rf === 'M' ? 0.52 : 0.65, fmt: v => n(v, 3).replace(/0$/, ''), ref: 'Cuartiles de ' + (rf === 'M' ? 'mujeres' : 'hombres') + ' deportistas universitarios (NCAA D-I), CMJ en plataforma: Sole y cols. 2018.' }));
    if (R.rsi) F.push(gRegla({ t: 'RSI del drop jump', v: R.rsi, Z: ZP(Z.ZRSI), lo: 0.5, hi: 3, fmt: v => n(v, 2), ref: 'Cortes propuestos por el entrenador; no hay cortes publicados que valgan para todos.' })); if (R.tc) F.push(gRegla({ t: 'Tiempo de contacto', v: R.tc, Z: ZP(Z.ZTC), lo: 140, hi: 340, fmt: v => n(v) + ' ms', ref: 'Por debajo de 250 ms, ciclo estiramiento-acortamiento rápido.' }));
  } else if (t === 'horiz') {
    const v = R.v, L = Z.HORIZ.filter(q => v[q[0]]), bi = v.bi && v.bd ? (v.bi + v.bd) / 2 : v.bi || v.bd || null, S = [['Pie parado', v.pp, 1], ['Bicuple', bi, 2], ['Triple', v.tr, 3], ['Penta', v.pe, 5], ['Décuple', v.de, 10]].filter(q => q[1] > 0);
    F.push(gHor({ t: 'Distancia de cada salto (m)', L: L.map(q => ({ l: q[1], v: v[q[0]], tx: n(v[q[0]], 2) + ' m' })), hf: 8 })); if (S.length > 1) F.push(gBarras({ t: 'Metros por salto', cats: S.map(q => q[0]), S: [{ n: '', c: CO.az, v: S.map(q => q[1] / q[2]) }], h: 50, sub: 'La distancia dividida entre el número de saltos.' })); if (v.bi && v.bd) F.push(parrafo('Bicuple: izquierda ' + n(v.bi, 2) + ' m y derecha ' + n(v.bd, 2) + ' m. Asimetría del **' + n(Math.abs(v.bi - v.bd) / Math.max(v.bi, v.bd) * 100, 1) + ' %**.'));
  } else if (t === 'iso') {
    const L = [['Izquierda', R.izq], ['Derecha', R.der]].filter(q => q[1]), rel = L.every(q => q[1].rel != null); F.push(kpis(L.map(q => k(q[0], q[1].rel != null ? n(q[1].rel, 2) + ' × peso' : n(q[1].pico) + ' N', q[1].pct != null ? n(q[1].pct) + ' % del objetivo · ' + q[1].sem[1] : n(q[1].pico) + ' N')).concat([R.asim != null ? k('Asimetría', n(R.asim, 1) + ' %', R.fuerte ? 'más fuerte la ' + R.fuerte : '', R.asim > 15 ? CO.ro : R.asim >= 10 ? CO.am : CO.ve) : null])));
    F.push([gHor({ t: rel ? 'Fuerza relativa (× peso corporal)' : 'Fuerza pico (N)', L: L.map(q => ({ l: q[0], v: rel ? q[1].rel : q[1].pico, tx: rel ? n(q[1].rel, 2) : n(q[1].pico), meta: rel && R.obj ? R.obj : null })), hf: 11, pie: rel && R.obj ? 'La raya: el objetivo, ' + n(R.obj, 2) + ' × peso.' : '' }), tabla({ t: 'Cada pierna', cab: ['', 'Pico (N)', 'F a 100 ms', 'Al 80 %'], F: L.map(q => [q[0], n(q[1].pico), n(q[1].f100), q[1].t80 != null ? n(q[1].t80) + ' ms' : '—']), hf: 7.4 })]); if (R.asim != null) F.push(gRegla({ t: 'Asimetría entre piernas', v: R.asim, Z: ZP(Z.ZASIM), lo: 0, hi: 30, fmt: v => n(v, 0) + ' %' }));
  } else if (t === 'pesas') {
    F.push(kpis([k('Carga máxima usada', n(R.max, 1) + ' kg'), R.rm > 0 ? k('1RM estimado', '≈ ' + n(R.rm, 1) + ' kg', 'a ' + n(Z.V1RM[d.ej], 2) + ' m/s') : null, R.p10 != null ? k('Pierde cada 10 kg', n(R.p10, 3) + ' m/s') : null, R.pot ? k('Potencia máxima', n(R.pot.P) + ' W', 'con ≈ ' + n(R.pot.kg, 1) + ' kg') : null]));
    const tb = R.filas.length ? tabla({ t: 'Cada carga', cab: ['Carga', 'V. media', 'Pot. media', 'V. pico'], F: R.filas.map(f => [n(f.kg, 1) + ' kg' + (f.rep ? ' × ' + n(f.rep) : ''), f.vm != null ? n(f.vm, 2) + ' m/s' : '—', f.pm != null ? n(f.pm) + ' W' : '—', f.vp != null ? n(f.vp, 2) : '—']), hf: 6.6 }) : null; F.push(R.filas.filter(f => f.vm > 0).length > 1 ? [gCV(R, { t: 'Perfil carga–velocidad', sub: 'Velocidad media (m/s) con cada carga.' }), tb] : tb);
    if (R.pot && R.lv) { const a = Math.max(0, R.pot.kg * 0.35), b = R.pot.kg * 1.6, L = []; for (let i = 0; i <= 24; i++) { const q = a + (b - a) * i / 24; L.push([q, 9.81 * q * (R.lv.a + R.lv.b * q)]); } const C = R.filas.filter(f => f.vm > 0 && f.kg >= a && f.kg <= b).map(f => [f.kg, 9.81 * f.kg * f.vm]); F.push(gXY({ t: 'Curva de potencia (W)', nx: 'Carga (kg)', sub: 'Peso × velocidad media. El punto naranja es la carga con más potencia.', S: [{ linea: 1, c: CO.az, p: L }, { c: CO.az, p: C, et: C.map(q => Math.abs(q[0] - R.pot.kg) < (b - a) * 0.13 ? '' : n(q[1])) }, { c: CO.na, p: [[R.pot.kg, R.pot.P]], et: [n(R.pot.P) + ' W · ' + n(R.pot.kg, 1) + ' kg'] }].filter(s => s.p.length), h: 54 })); }
  }
  const Q = F.filter(Boolean); if (Q.length > 1 && !Array.isArray(Q[0]) && !Q[0].tab && !Q[0].fig) Q[0].junto = 1; return Q;
}

// ---------- con quién se compara ----------
const conPar = it => { const X = TS(); return X.SERIES[it.tipo] || (it.tipo === 'compe' && X.puntos(it.d || {}).length > 1); };
function filaDe(it) {   // un test o una competición con parciales, listo para analizar
  const X = TS(), d = it.d || {}, S = X.SERIES[it.tipo]; if (!conPar(it)) return null; let P, t;
  if (S) { P = []; for (let x = S[1]; x <= S[0]; x += S[1]) P.push(x); t = P.map((_, i) => X.tiempo((d.t || [])[i])); if (d.fmt === 'par') { let a = 0; t = t.map(v => a == null || v == null ? a = null : a = a + v); } } else { const c = X.curva(d); P = c.P; t = c.acu; }
  return conDato({ P, t, p: it.tipo === 'compe' && !d.pasos ? [] : (d.p || []).map(num), tr: num(d.tr), ap: d.ap, hom: X.esVallas(d.prueba) });
}
const alPar = (f, P) => { if (!f || Math.abs(f.P[f.P.length - 1] - P[P.length - 1]) > 0.01) return null; const a = analiza(enP(f, P), P); return a.fin && a.tp.filter(ok).length >= Math.min(2, P.length) ? a : null; };   // otra carrera, en los puntos de esta
function mediaAF(it, A, sx) {   // Athlete First: el reparto medio de su franja de marca, con su mismo tiempo final
  const X = TS(), pr = (it.d || {}).prueba; if (it.tipo !== 'compe' || !X.AF[pr] || !A.fin) return null; const E = X.AF[pr][sx]; if (!E) return null; const i = X.afBanda(pr, sx, A.fin); if (i < 0) return null; const B = E.B[i];
  const acu = A.P.map(m => { const f = X.afFr(pr, sx, i, m); return f == null ? null : f * A.fin; }); if (acu.filter(ok).length < 3) return null; const M = analiza({ t: acu, p: [] }, A.P); return Object.assign(M, { nom: 'Media ' + X.afFranja(B), N: B[2], nota: 'Media de su franja de marca (' + X.afFranja(B) + ', ' + B[2] + ' carreras) con su mismo tiempo final. Athlete First.', af: 1 });
}
function comparadores(it, items, x) {   // lo que se puede elegir en «Comparar con»: [{k, n, M(): media}]
  const X = TS(), L = [], par = conPar(it), f0 = par && filaDe(it), A = par && analiza(f0, f0.P), R = X.calc(it), key = R.ms[0] && R.ms[0].key, S = key ? X.serie(items, key) : [], i = S.findIndex(q => q.it === it || q.it.id === it.id), ant = i > 0 ? S[i - 1].it : null, mx = S.length && S[0].m.mej === 'max', mj = S.filter(q => q.it.id !== it.id).reduce((a, b) => !a || (mx ? b.m.m > a.m.m : b.m.m < a.m.m) ? b : a, null);
  const de = (q, nom) => { if (!par) return null; const a = alPar(filaDe(q), A.P); return a && Object.assign(a, { nom, N: 1 }); };
  if (ant) L.push({ k: 'ant', n: 'El anterior · ' + fCorta(ant.dia), it: ant, M: () => de(ant, 'El ' + fCorta(ant.dia)) }); if (mj && (!ant || mj.it.id !== ant.id)) L.push({ k: 'mej', n: (mx ? mj.m.m > R.ms[0].m : mj.m.m < R.ms[0].m) ? 'Su mejor · ' + fCorta(mj.it.dia) : 'Su segundo mejor · ' + fCorta(mj.it.dia), it: mj.it, M: () => de(mj.it, 'El ' + fCorta(mj.it.dia)) });
  if (par) { ((x && x.grupo) || []).length >= 5 && L.push({ k: 'gru', n: 'La media del grupo', grupo: 1, M: () => { const Q = x.elegidos().map(q => alPar(filaDe(q), A.P)).filter(Boolean); return Q.length >= 5 ? promedia(Q, 'Media del grupo') : null; } });
    if (it.tipo === 'compe' && x && x.carreras && x.carreras.length) refsCarrera({ id: (it.d || {}).gr || '', prueba: nomD(it), compe: (it.d || {}).compe || '', ronda: (it.d || {}).ronda || '', dia: it.dia, sx: x.sx || '', P: A.P, filas: [{ n: '-', t: A.P.map((_, i) => i + 1) }] }, x.carreras, {}).filter(z => z.g).slice(0, 6).forEach(z => L.push({ k: 'b:' + z.k, n: 'Tu base · ' + z.n + ' (' + z.sub + ')', M: () => { const m = z.M(); return m && m.Np ? m : null; } }));
    ((x && x.carreras) || []).forEach(c => { if (c.prueba !== nomD(it)) return; const Q = c.filas.map(f => alPar(filaC(f, c.P), A.P)).filter(Boolean); if (Q.length > 1) L.push({ k: 'c:' + c.id, n: 'Media de la carrera · ' + [c.compe, c.ronda, fCorta(c.dia)].filter(Boolean).join(' · '), M: () => promedia(Q, 'Media ' + (c.compe || 'de la carrera')) }); });
    ['H', 'M'].filter(s => !x || !x.sx || x.sx === s).forEach(s => { const M = mediaAF(it, A, s); if (M) L.push({ k: 'af' + s, n: 'Athlete First · ' + (s === 'H' ? 'hombres' : 'mujeres') + ' de su marca', M: () => M }); }); L.push({ k: 'pro', n: 'Una media que escribes tú', propia: 1, M: () => leeMedia(x && x.txMedia, A.P) }); } else if (((x && x.grupo) || []).length >= 5) L.push({ k: 'gru', n: 'La media del grupo', grupo: 1, M: () => null });
  return L;
}
const nomD = it => it.tipo === 'compe' ? (it.d || {}).prueba : TS().SERIES[it.tipo] ? TS().SERIES[it.tipo][0] + ' m' : '';

// ---------- evolución y marcas ----------
function bEvolucion(it, items, x, corto) {
  const X = TS(), R = X.calc(it), F = [], filas = [], G = []; R.ms.slice(0, corto ? 2 : 4).forEach(m => {
    const S = X.serie(items, m.key).filter(q => q.it.dia <= it.dia || q.it.id === it.id), i = S.findIndex(q => q.it.id === it.id), otros = S.filter(q => q.it.id !== it.id), mx = m.mej === 'max', ant = i > 0 ? S[i - 1] : null, mj = otros.reduce((a, b) => !a || (mx ? b.m.m > a.m.m : b.m.m < a.m.m) ? b : a, null), g = x && x.metrica ? x.metrica(m.key) : null, dif = q => q ? m.fmt(q.m.m) + ' · ' + fCorta(q.it.dia) : '—';
    filas.push([m.kn, m.fmt(m.m), dif(ant), dif(mj)].concat(x && x.metrica ? [g ? m.fmt(g.m) + ' (n = ' + g.n + ')' : '—'] : [])); if (S.length > 1 && G.length < 2) { const Q = S.slice(-8), u = Q.length > 5; G.push(gLineas({ t: 'Evolución: ' + m.kn, cats: Q.map(q => u ? fCorta(q.it.dia).replace(/ (\d\d)(\d\d)$/, ' $2') : fCorta(q.it.dia)), S: [{ n: '', c: CO.az, v: Q.map(q => q.m.m) }], fmt: v => m.fmt(v).replace(/ (s|m\/s|cm|kg|W|m|N\/kg|W\/kg|mmol\/L|%|N)$/, ''), eje: v => String(m.fmt(v)).replace(/ .*$/, ''), h: 48, sub: mx ? 'Más alto es mejor.' : 'Más bajo es mejor.' })); } });
  if (!filas.length) return []; const conG = x && x.metrica && filas.some(f => f[4] !== '—'); if (!conG) filas.forEach(f => f.splice(4)); if (!G.length && filas.every(f => f[2] === '—' && f[3] === '—') && !conG) return [];
  F.push(titulo('Evolución y referencias', 'Con sus propias marcas' + (conG ? ' y la media del grupo' : '')));
  if (filas.length === 1) { const f = filas[0], P2 = s => { const q = s.split(' · '); return [q[0], q[1] || '']; }, T = [['Este', f[1], fCorta(it.dia)]].concat(f[2] !== '—' ? [[f[2] === f[3] ? 'El anterior y el mejor' : 'El anterior', ...P2(f[2])]] : [], f[3] !== '—' && f[3] !== f[2] ? [['Su mejor de los otros', ...P2(f[3])]] : [], conG && f[4] !== '—' ? [['Media del grupo', f[4].replace(/ \(.*/, ''), f[4].replace(/^.*\((.*)\)$/, '$1')]] : []), tb = tabla({ t: f[0] + ': este y los de antes', cab: ['', 'Marca', 'Fecha'], F: T, an: [1.7, 1, 1.1], dest: { 0: 'az' }, hf: 7.4 }); F.push(G.length ? [tb, G[0]] : tb); return F; } F.push(tabla({ t: 'Este test y los de antes', cab: ['', 'Este', 'El anterior', 'Su mejor de los otros'].concat(conG ? ['Media del grupo'] : []), F: filas, an: [1.8, 1, 1.5, 1.6].concat(conG ? [1.3] : []), hf: 6.8 })); if (G.length) F.push(G); return F;
}

// ---------- la valoración automática: reglas fijas, sin IA; el entrenador la puede cambiar ----------
const camb = (v, d) => (v < 0 ? 'baja un ' : 'sube un ') + n(Math.abs(v), d == null ? 1 : d) + ' %';
function valora(it, items, M) {
  const X = TS(), R = X.calc(it), L = [], par = conPar(it); if (par) {
    const f = filaDe(it), A = analiza(f, f.P), nt = i => f.hom ? 'el de ' + lab(A, { hom: 1 })[i] : 'el de ' + tr_(A, i) + ' m'; if (ok(A.pv)) { L.push('El parcial más rápido es ' + nt(A.im) + ' (' + T2(A.T[A.im].v) + ' m/s) y el más lento, ' + nt(A.ip) + ' (' + T2(A.T[A.ip].v) + ' m/s): pierde un **' + n(-A.pv, 1) + ' %** de velocidad.');
      if (ok(A.pl) && !f.hom) { const q = Math.log(1 + A.pl / 100) / Math.log(1 + A.pv / 100) * 100; L.push('En esa pérdida la longitud de paso ' + camb(A.pl) + ' y la frecuencia ' + camb(A.pf) + (q >= 60 ? ': viene **sobre todo de la longitud**.' : q <= 40 ? ': viene **sobre todo de la frecuencia**.' : ': viene de las dos a partes parecidas.')); }
      if (f.hom) { const H = vallasDe(A, nomD(it), sxVa(it, items)); if (H && H.e) L.push('El segundo 200 es **' + masT(H.e.d) + ' el primero** (' + pc(H.e.p) + '), con el paso por el 200 calculado en ' + T2(H.e.a) + ' s.'); if (H && ok(H.cv[1]) && ok(H.cv[2])) L.push('De tres en tres vallas, la velocidad ' + dosCamb(H.cv[1], H.cv[2]) + '.'); }
      if (M && ok(M.pv)) { const q = Math.abs(A.pv) - Math.abs(M.pv); L.push('Frente a «' + M.nom + '» (' + pc(M.pv) + '), ' + (Math.abs(q) < 0.5 ? 'va prácticamente igual.' : 'pierde ' + n(Math.abs(q), 1) + ' puntos ' + (q > 0 ? 'más.' : 'menos.'))); } }
    if (A.ap && ok(A.ap.dc)) L.push('Con la fatiga, el tiempo de contacto ' + camb(A.ap.dc) + (ok(A.ap.dv) ? ' y el de vuelo ' + camb(A.ap.dv) : '') + (ok(A.ap.k1) && ok(A.ap.k2) ? '; el índice de Kuznetsov pasa de ' + T2(A.ap.k1) + ' a ' + T2(A.ap.k2) : '') + '.');
  } else if (it.tipo === 'lact' && R.pico) L.push('Pico de **' + n(R.pico.v, 1) + ' mmol/L** en el minuto ' + R.pico.mi + '.' + (R.acl != null ? ' Al minuto ' + R.ult.mi + ' ha bajado un ' + n(R.acl) + ' % de lo que subió.' : '')); else if (it.tipo === 'iso' && R.asim != null) L.push('Asimetría del **' + n(R.asim, 1) + ' %** entre piernas' + (R.fuerte ? ' (más fuerte la ' + R.fuerte + ')' : '') + '.');
  else if (R.marca && R.marca !== '—') L.push(R.titulo + ': **' + R.marca + '**' + (R.sub && R.sub !== R.titulo ? ' (' + R.sub + ')' : '') + '.');
  const m = R.ms[0]; if (m) { const S = X.serie(items, m.key).filter(q => q.it.dia <= it.dia || q.it.id === it.id), i = S.findIndex(q => q.it.id === it.id), q = i > 0 ? S[i - 1] : null, mx = m.mej === 'max', O = S.filter(s => s.it.id !== it.id), b = O.reduce((a, s) => !a || (mx ? s.m.m > a.m.m : s.m.m < a.m.m) ? s : a, null); if (q) { const e = m.m - q.m.m, mejora = mx ? e > 0 : e < 0; L.push(Math.abs(e) < 1e-6 ? 'Repite la marca del ' + fCorta(q.it.dia) + '.' : (mejora ? 'Mejora' : 'Queda por detrás de') + ' la del ' + fCorta(q.it.dia) + ' (' + m.fmt(q.m.m) + ').'); if (b && (mx ? m.m > b.m.m : m.m < b.m.m)) L.push('Es **su mejor registro** en este test.'); } }
  return L.join(' ');
}
const dosCamb = (a, b) => camb(a) + ' del primer grupo al segundo y ' + (a < 0 === b < 0 ? camb(b).replace(/^\S+ /, '') : camb(b)) + ' del segundo al tercero';
const sxVa = (it, items) => { const r = (it.d || {}).ref; return r === 'H' || r === 'M' ? r : TS().refSx(items); };   // hombres o mujeres, elegido igual que en el informe de la app
const COMO = { d200: 'Paso por el 200 en 400 m vallas: está calculado, no cronometrado. Es el tiempo en la H5 más lo que se tarda hasta el 200 a la velocidad de la H5 a la H6. El tiempo de la H5 se toma en el apoyo, ya pasada la valla, y por eso es el 39 % de ese intervalo (media de 513 carreras; tesis de N. Casal, Universitat de Barcelona, 2023). Diferencial: segundo 200 menos primero.', gr3: 'Grupos de tres vallas: H1–H4, H4–H7 y H7–H10, del apoyo tras una valla al apoyo tras la otra. El intervalo medio es el tiempo del grupo entre tres.', serie: 'Velocidad: metros ÷ segundos de cada parcial.', pasos: 'Longitud de paso: metros del parcial ÷ pasos. Frecuencia: pasos ÷ segundos.', perd: 'La pérdida va del parcial más rápido (sin contar el primero, que es de aceleración) al más lento que viene después; velocidad, longitud y frecuencia se comparan siempre entre esos dos mismos parciales.', kuz: 'Índice de Kuznetsov: tiempo de vuelo ÷ tiempo de contacto.', fv: 'Perfil fuerza–velocidad del sprint con el método de Samozino y cols. (2016), a partir de los tiempos de paso, el peso y la talla.', rm: '1RM estimado con la recta carga–velocidad y la velocidad típica del 1RM del ejercicio: es orientativo.', af: 'Medias por franja de marca: recopilación de tiempos de paso publicados de T. Henson, athletefirst.org (uso no comercial).' };
function bMetodo(it, extra, M) {
  const L = [], d = it.d || {}, f = conPar(it) && filaDe(it), c = d.cam && G.CM && G.CM.notaCam ? G.CM.notaCam(d.cam) : ''; if (d.sis || c) L.push('Medido con: ' + (c || d.sis) + (/[.]$/.test(c) ? '' : '.')); if (f) { L.push(COMO.serie); if (f.p.some(ok) && !f.hom) L.push(COMO.pasos); const A = analiza(f, f.P); const H = f.hom && vallasDe(A, nomD(it), null); if (H && H.e) L.push(COMO.d200); if (H && H.B.filter(Boolean).length > 1) L.push(COMO.gr3); if (ok(A.pv)) L.push(COMO.perd); if (A.ap) L.push(COMO.kuz); } if (it.tipo === 'p30') L.push(COMO.fv); if (it.tipo === 'pesas') L.push(COMO.rm); if (M && M.af) L.push(COMO.af); (extra || []).forEach(q => { if (!L.includes(q)) L.push(q); }); return L;
}

// ---------- informe de un atleta ----------
// x = {it, items, comp (comparador elegido), otros: [items], val, nom, datos: [[..]], firma, sub, con, logo, vid, sx, metrica(key), evo, met}
async function informeAtleta(x) {
  const X = TS(), it = x.it, R = X.calc(it), d = it.d || {}, M = x.M || null, F = [], yo = x.corto || 'Atleta', par = conPar(it) && filaDe(it), A = par && analiza(par, par.P), otros = x.otros || [];
  if (A && A.fin) { const dt = M && M.fin && !M.af && M.N === 1 ? sg(A.fin - M.fin, 2) + ' s frente al ' + M.nom.replace(/^El /, '') : d.puesto ? d.puesto + '.º puesto' : '', L = (dt ? [k3('Tiempo', fTu(A.fin), dt)] : []).concat([k3('Velocidad media', T2(A.vm) + ' m/s', n(A.vm * 3.6, 1) + ' km/h')]); if (ok(A.im)) L.push(k3('Mejor parcial', T2(A.T[A.im].v) + ' m/s', par.hom ? lab(A, { hom: 1 })[A.im] : tr_(A, A.im) + ' m')); if (ok(A.pv)) L.push(k3('Pérdida de velocidad', n(-A.pv, 1) + ' %', 'del más rápido al más lento')); const l = otros.find(q => q.tipo === 'lact' && q.dia === it.dia && X.calc(q).pico); if (l) L.push(k3('Lactato pico', n(X.calc(l).pico.v, 1), 'mmol/L, minuto ' + X.calc(l).pico.mi, CO.na)); else if (ok(A.tr)) L.push(k3('Reacción', n(A.tr, 3) + ' s')); F.push(kpis(L)); }
  if (x.val) F.push(caja('Valoración', x.val)); if (A && A.acu.some(ok)) F.push(...bCarrera(A, M, { yo, hom: par.hom, pru: nomD(it), sx: sxVa(it, x.items), sal: d.cam && d.cam.sal === 'mov' ? 'el primer movimiento' : 'la salida' })); else F.push(...bTest(it, x.items, { yo, sx: x.sx }));
  if (it.obs && x.obs) F.push(parrafo('**Observaciones:** ' + it.obs));
  const met = bMetodo(it, [], M); otros.forEach(q => { const Q = X.calc(q), f = conPar(q) && filaDe(q), B = f && analiza(f, f.P); F.push(titulo(Q.titulo + (B && B.fin ? ' · ' + fTu(B.fin) : ''), fLarga(q.dia))); if (B && B.acu.some(ok)) { const G0 = bCarrera(B, null, { yo, hom: f.hom, pru: nomD(q), sx: sxVa(q, x.items) }); F.push(...G0.slice(1).filter(b => !b.junto)); } else F.push(...bTest(q, x.items, { yo, sx: x.sx })); if (x.evo !== false) F.push(...bEvolucion(q, x.items, x, true).filter(b => !b.junto)); bMetodo(q, [], null).forEach(s => { if (!met.includes(s)) met.push(s); }); });
  if (x.evo !== false) F.push(...bEvolucion(it, x.items, x));
  if (x.met !== false && met.length) F.push(titulo('Cómo se ha hecho'), puntosL(met, { z: 8.4 }));
  const m = it.meteo && X.meteoCorto ? limpia(X.meteoCorto(it.meteo)) : '', lin = [d.compe, d.ronda, d.lugar, fLarga(it.dia)].filter(Boolean).join(' · ');
  const p = await hojaNueva({ tit: 'Informe ' + R.titulo + ' ' + it.dia, autor: x.firma }), datos = (x.datos || []).concat(d.viento ? [['Viento', d.viento + ' m/s']] : [], m && x.tiempo !== false ? [['Meteo', m]] : []);
  const c = cabecera(p, { rot: it.tipo === 'compe' ? 'Informe de competición' : 'Informe de test', tit: x.nom || 'Atleta', linea: lin, res: R.marca !== '—' ? [R.marca, R.titulo] : null, datos, firma: x.firma, sub: x.sub, con: x.con, logo: x.logo, vid: x.vid || d.vid, corta: (x.nom || 'Atleta') + ' · ' + R.titulo + (R.marca !== '—' ? ' ' + R.marca : '') + ' · ' + fCorta(it.dia) }), N = maqueta(p, F, c, c.pie);
  return { doc: p.doc, hojas: N, nombre: archivo([R.titulo, x.corto || '', it.dia]) };
}
const k3 = (...a) => a, archivo = L => 'Informe ' + limpia(L.filter(Boolean).join(' ')).replace(/[\\/:*?"<>|]+/g, '-') + '.pdf';

// ---------- informe de una carrera entera ----------
// C = {id, prueba, compe, ronda, lugar, dia, an (solo se sabe el año), viento, sx, P: [m], filas: [{n, id, calle, tr, of, pb, sb, pb2 (MMP de 200), ant (marca de la ronda anterior), alt (cm), t: [acumulados], p: [pasos], ap}], obs, vid, med}
const PART = /^(de|del|la|las|los|da|do|dos|van|von|der|el|y|i)$/i;
function corta(nm) {   // «Nombre Apellido Apellido» → «N. Apellido»
  const s = String(nm || '').trim().replace(/\s+/g, ' '); if (s.length <= 12) return s; if (/,/.test(s)) { const [a, b] = s.split(',').map(q => q.trim()); return ((b || '')[0] || '') + '. ' + corta1(a.split(' ')); }
  const W_ = s.split(' '), rea = W_.filter(w => !PART.test(w)); if (rea.length < 2) return s; const k = rea.length >= 4 ? 2 : 1; let i = 0, c = 0; while (i < W_.length && c < k) { if (!PART.test(W_[i])) c++; i++; } return rea.slice(0, k).map(w => w[0].toUpperCase() + '.').join(' ') + ' ' + corta1(W_.slice(i));
}
const corta1 = L => { let i = 0; while (i < L.length - 1 && PART.test(L[i])) i++; return L.slice(0, i + 1).join(' '); };
function filaC(f, P) { const t = P.map((_, i) => num((f.t || [])[i])); if (num(f.of) > 0) t[t.length - 1] = num(f.of); return { P, t, p: f.p || [], tr: f.tr, ap: f.ap }; }
function prepara(C) {   // cada fila con su análisis, ordenadas por la llegada
  const L = C.filas.map(f => { const A = analiza(enP(filaC(f, C.P), C.P), C.P); return Object.assign({}, f, { A, c: corta(f.n), pb: num(f.pb), sb: num(f.sb), pb2: num(f.pb2), ant: num(f.ant), alt: num(f.alt) }); });
  const cor = L.reduce((m, f) => (m[f.c] = (m[f.c] || 0) + 1, m), {}); L.forEach(f => { if (cor[f.c] > 1) f.c = f.n; });
  L.sort((a, b) => (a.A.fin || 1e9) - (b.A.fin || 1e9) || C.filas.indexOf(a) - C.filas.indexOf(b)); let k = 0; L.forEach(f => { f.pos = f.A.fin ? ++k : null; });
  // en las gráficas estrechas, el apellido; si se repite, con su inicial
  const ap = c => /^Atleta /.test(c) ? c : c.replace(/^((?:\S\. )+)(?=\S{2,})/, ''), ve = L.reduce((m, f) => (m[ap(f.c)] = (m[ap(f.c)] || 0) + 1, m), {}); L.forEach(f => { const s = ap(f.c); f.k = ve[s] > 1 ? f.c : s; }); return L;
}
const soloCon = C => { const u = C.P.length - 1, si = C.P.filter((_, i) => i === u || C.filas.some(f => num((f.t || [])[i]) > 0)); return si.length === C.P.length ? C : Object.assign({}, C, { P: si, filas: C.filas.map(f => { const q = enP(filaC(f, C.P), si); return Object.assign({}, f, { t: q.t, p: q.p }); }) }); };   // sin los puntos que nadie tiene

// ---------- la base de carreras: medias por campeonato, ronda y años ----------
const RON = { final: ['finales', 'final'], semi: ['semifinales', 'semifinal'], serie: ['series', 'serie'], entr: ['entrenamientos', 'entrenamiento'], '': ['carreras', 'carrera'] };
const rondaT = s => { const t = llano(s); return /semi/.test(t) ? 'semi' : /final/.test(t) ? 'final' : /serie|heat|elimin|clasif|preli|cuarto|ronda|round/.test(t) ? 'serie' : /entren|control|test/.test(t) ? 'entr' : ''; };
// el nombre de la competición sin el año ni el número de edición: así se juntan las de varios años
const compeB = s => String(s || '').replace(/\b(19|20)\d\d\b/g, ' ').replace(/^\s*(?:[CLXVIM]+|\d+[.ºª]*)\s+(?=c)/i, '').replace(/\(\s*\)/g, ' ').replace(/\s+/g, ' ').replace(/^[\s·,;-]+|[\s·,;-]+$/g, '');
const compeK = s => llano(compeB(s)).replace(/\b(cto|cpto|campeonatos)\b\.?/g, 'campeonato').replace(/\b(de|del|el|la|los|las|absoluto|absoluta|abs|atletismo|aire libre|al)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const anioC = c => +String(c.dia || '').slice(0, 4) || null, fDiaC = c => c.an ? String(anioC(c) || '') : fCorta(c.dia), sxOk = (a, b) => !a || !b || a === b;
const QUI = { t: ['Todos', ''], p: ['Los 3 primeros', ' · los 3 primeros'], g: ['Quien gana', ' · quien gana'] };
// media de varias carreras en los puntos P. quien: t todos, p los tres primeros, g quien gana
function mediaDe(Lc, P, quien, nom) {
  const Q = [], F = [], pue = []; Lc.forEach(c => prepara(c).filter(f => f.A.fin).forEach((f, i) => { if (i < 16) (pue[i] || (pue[i] = [])).push(f.A.fin); if ((quien === 'g' && i) || (quien === 'p' && i > 2)) return; F.push(f.A.fin); const a = alPar(filaC(f, c.P), P); if (a) Q.push(a); }));
  if (!F.length) return null; const M = Q.length ? promedia(Q, nom) : Object.assign({ nom, P, ap: null }, ...TXK.map(k => ({ [k]: P.map(() => null) })), ...NUK.map(k => ({ [k]: null })));
  const An = Lc.map(anioC).filter(Boolean); return Object.assign(M, { nom, fin: media(F), sd: desv(F), mejor: Math.min(...F), N: F.length, Np: Q.length, nc: Lc.length, pue: pue.map(media), a0: An.length ? Math.min(...An) : null, a1: An.length ? Math.max(...An) : null });
}
// los puntos de paso que enseñan más parciales entre todas: que una carrera solo tenga el paso por el 350 no esconde los de 50 m de las demás
function puntosBase(Lc) { const m = {}; Lc.forEach(c => { if (c.P.length > 1) m[c.P.join()] = c.P; }); let b = null; Object.values(m).forEach(P => { let k = 0; Lc.forEach(c => c.filas.forEach(f => { if (alPar(filaC(f, c.P), P)) k++; })); k *= P.length; if (!b || k > b.k || (k === b.k && P.length > b.P.length)) b = { k, P }; }); return b && b.k ? b.P : Lc.length ? [Lc[0].P[Lc[0].P.length - 1]] : []; }
// o = {prueba, sx, ck, rt, desde, hasta, no (id que no cuenta)}
const filtraBase = (L, o) => (L || []).filter(c => c.id !== o.no && (!o.prueba || c.prueba === o.prueba) && sxOk(c.sx, o.sx) && (o.ck == null || o.ck === '' || compeK(c.compe) === o.ck) && (!o.rt || rondaT(c.ronda) === o.rt) && (!o.desde || (anioC(c) || 0) >= o.desde) && (!o.hasta || (anioC(c) || 9999) <= o.hasta) && c.filas.some(f => filaC(f, c.P).t[c.P.length - 1] > 0));
const aniosTx = (a, b) => !a ? '' : a === b ? String(a) : a + '–' + b;
function refsCarrera(C0, otras, o) {   // con qué se puede comparar: las medias de la base (campeonato, ronda, años), otra carrera suelta o Athlete First. o = {anios, quien}
  o = o || {}; const C = soloCon(C0), L = [], V = prepara(C).filter(f => f.A.fin), y = anioC(C), q = o.quien || 't', B = filtraBase(otras, { prueba: C.prueba, sx: C.sx, no: C.id, desde: o.anios && y ? y - o.anios : 0, hasta: o.anios && y ? y : 0 }), G_ = {}, nomC = {}, mr = rondaT(C.ronda);
  B.forEach(c => { const ck = compeK(c.compe), rt = rondaT(c.ronda); if (ck) { nomC[ck] = compeB(c.compe); (G_['g|' + ck + '|' + rt] || (G_['g|' + ck + '|' + rt] = [])).push(c); } if (rt && (rt !== 'entr' || mr === 'entr')) (G_['g||' + rt] || (G_['g||' + rt] = [])).push(c); });
  const cks = Object.keys(nomC), tds = (rt, mu) => rt === 'entr' ? (mu ? 'Todos los ' : 'El ') : mu ? 'Todas las ' : 'La ', uno = (k, S) => { const [, ck, rt] = k.split('|'), An = S.map(anioC).filter(Boolean), a = aniosTx(Math.min(...An), Math.max(...An)), pl = RON[rt][S.length > 1 ? 0 : 1], n_ = ck ? nomC[ck] + (rt ? ' · ' + pl : '') : tds(rt, S.length > 1) + pl + ' de ' + C.prueba; L.push({ k, g: 1, n: n_, sub: [An.length ? a : '', S.length === 1 ? '1 carrera' : S.length + ' carreras'].filter(Boolean).join(' · '), M: () => mediaDe(S, C.P, q, (ck ? nomC[ck] + (rt ? ', ' + pl : '') : tds(rt, S.length > 1) + pl) + (An.length ? ' ' + a : '') + QUI[q][1]) }); };
  const mio = compeK(C.compe), pes = k => { const [, ck, rt] = k.split('|'); return (ck && ck === mio ? 0 : ck ? 2 : 4) + (rt === mr ? 0 : 1); };
  Object.keys(G_).filter(k => k.split('|')[1] || cks.length > 1 || (mr === 'entr' && k === 'g||entr')).sort((a, b) => pes(a) - pes(b)).forEach(k => uno(k, G_[k]));
  B.slice().sort((a, b) => a.dia < b.dia ? 1 : -1).forEach(c => L.push({ k: 'c:' + c.id, n: [c.compe || 'Carrera', c.ronda, fDiaC(c)].filter(Boolean).join(' · '), M: () => mediaDe([c], C.P, q, [c.compe || 'Carrera', c.ronda].filter(Boolean).join(', ') + (/\d{4}/.test(c.compe) ? '' : ' ' + (anioC(c) || '')) + QUI[q][1]) }));
  if (V.length > 1) { const fin = media(V.map(f => f.A.fin)); ['H', 'M'].filter(s => !C.sx || C.sx === s).forEach(s => { const M = mediaAF({ tipo: 'compe', d: { prueba: C.prueba } }, { P: C.P, fin }, s); if (M) L.push({ k: 'af' + s, af: 1, n: 'Athlete First · ' + (s === 'H' ? 'hombres' : 'mujeres') + ' de ' + TS().fT(fin), M: () => Object.assign(M, { nom: 'Athlete First, su franja de marca', nota: 'Su franja de marca, con el tiempo medio de esta carrera' }) }); }); }
  return L;
}
// lo que enseña la pantalla de la base: chips con lo que hay y las medias de lo elegido
function resumenBase(L, o) {
  const S = filtraBase(L, o), P = puntosBase(S), op = (g, sin) => { const m = {}; filtraBase(L, Object.assign({}, o, sin)).forEach(c => { const k = g(c); if (k != null && k !== '') m[k] = (m[k] || 0) + 1; }); return m; }, nm = {}; (L || []).forEach(c => { const k = compeK(c.compe); if (k) nm[k] = compeB(c.compe); });
  return { S, P, M: S.length ? mediaDe(S, P, o.quien, '') : null, G: S.length ? mediaDe(S, P, 'g', '') : null, T: S.length ? mediaDe(S, P, 'p', '') : null, pruebas: op(c => c.prueba, { prueba: '', ck: '', rt: '', desde: 0 }), compes: op(c => compeK(c.compe), { ck: '' }), rondas: op(c => rondaT(c.ronda), { rt: '' }), nm, etP: P.map((m, i) => TS().esVallas(o.prueba || '') ? TS().hNom(m) : (i ? P[i - 1] : 0) + '–' + m) };
}
function valoraCarrera(C) {   // la carrera en cuatro frases, sacadas de los números
  C = soloCon(C); const L = prepara(C), V = L.filter(f => f.A.fin), o = []; if (!V.length) return ''; const g = V[0], P = C.P, D = P[P.length - 1], hom = TS().esVallas(C.prueba), mt = P.length > 2 && P.includes(D / 2) ? P.indexOf(D / 2) : -1;
  if (V.length > 1) { const d = V[1].A.fin - g.A.fin, m = media(V.map(f => f.A.fin)); o.push('**' + g.n + '** gana con **' + fTs(g.A.fin) + '**, ' + (d < 0.005 ? 'con el mismo tiempo que ' : 'a ' + n(d, 2) + ' s de ') + V[1].n + (V[2] ? '; completa el podio ' + V[2].n + ' (' + fTs(V[2].A.fin) + ')' : '') + '. La media de la carrera es ' + fTs(m) + '.'); } else o.push('**' + g.n + '**: ' + fTs(g.A.fin) + '.');
  if (mt >= 0) { const Q = V.filter(f => ok(f.A.acu[mt])), l = Q.length > 1 && Q.reduce((a, b) => b.A.acu[mt] < a.A.acu[mt] ? b : a); if (l) o.push(l === g ? 'También pasa primero por el ' + D / 2 + ' (' + fTs(l.A.acu[mt]) + ').' : 'Por el ' + D / 2 + ' pasa primero ' + l.n + ' (' + fTs(l.A.acu[mt]) + '), que acaba ' + l.pos + '.º.'); }
  const Q = V.filter(f => ok(f.A.pv)); if (Q.length > 1) { const a = Q.reduce((p, q) => q.A.pv > p.A.pv ? q : p), b = Q.reduce((p, q) => q.A.pv < p.A.pv ? q : p); o.push('Quien menos velocidad pierde es ' + a.n + ' (' + pcn(a.A.pv) + ') y quien más, ' + b.n + ' (' + pcn(b.A.pv) + '); la media, ' + pcn(media(Q.map(f => f.A.pv))) + '.'); }
  const E2 = hom ? V.map(f => vallasDe(f.A, C.prueba, C.sx)).filter(h => h && h.e) : []; if (E2.length) { const d = media(E2.map(h => h.e.d)); o.push((E2.length > 1 ? 'De media, el' : 'El') + ' segundo 200 es ' + masT(d) + ' el primero (' + pcn(media(E2.map(h => h.e.p))) + ').'); }
  const R = V.filter(f => f.A.lonm); if (R.length > 1 && !hom) o.push('Longitud de paso media: ' + T2(media(R.map(f => f.A.lonm))) + ' m. Frecuencia media: ' + T2(media(R.map(f => f.A.frem))) + ' pasos/s.');
  const B = V.filter(f => f.pb); if (B.length > 1) { const k = B.filter(f => f.A.fin < f.pb + 1e-9).length; if (k) o.push(k === 1 ? 'Una persona iguala o mejora su mejor marca.' : k + ' igualan o mejoran su mejor marca.'); }
  return o.join(' ');
}

// ---------- parciales desde un CSV o pegados de Excel ----------
const COLS = [[/^(atleta|nombre|name|athlete|corredor.*|apellidos.*)$/, 'n'], [/^(calle|lane|c)$/, 'calle'], [/^(tr|rt|reaccion|tiempo de reaccion|reaction.*)$/, 'tr'], [/^(marca|final|oficial|resultado|mark|result|tiempo( final| oficial)?)$/, 'of'], [/^(pb|mmp|mejor marca( personal)?|sb personal)$/, 'pb'], [/^(sb|mmt|mejor marca (de la )?temporada|marca (de la )?temporada)$/, 'sb'],
  [/^(mmp (de )?200|pb ?200|200 pb|mmp200)$/, 'pb2'], [/^(ronda anterior|marca anterior|semifinal|semi|marca semifinal|anterior|sf)$/, 'ant'], [/^(estatura|altura|talla|height)( cm| m)?$/, 'alt'],
  [/^(competicion|campeonato|compe|competition|evento)$/, 'compe'], [/^(ronda|round|fase)$/, 'ronda'], [/^(fecha|dia|date|ano|anio|year|temporada)$/, 'dia'], [/^(sexo|genero|categoria|sex|gender)$/, 'sx'], [/^(prueba|event|distancia)$/, 'prueba'], [/^(lugar|sede|ciudad|pista|place)$/, 'lugar'], [/^(viento|wind)$/, 'viento'],
  [/^(puesto|pos|posicion|rank|#|n|no|num|dorsal|bib|club|equipo|pais)$/, '_']], DEC = ['compe', 'ronda', 'dia', 'sx', 'prueba', 'lugar', 'viento'];   // DEC: lo que dice de qué carrera es cada fila
const fechaDe = s => { s = String(s || '').trim(); let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s); const d2 = x => String(x).padStart(2, '0'); if (m) return { dia: m[1] + '-' + d2(m[2]) + '-' + d2(m[3]) }; m = /^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4}|\d{2})$/.exec(s); if (m) return { dia: (m[3].length === 2 ? '20' : '') + m[3] + '-' + d2(m[2]) + '-' + d2(m[1]) }; m = /^(19|20)\d\d$/.exec(s); return m ? { dia: s + '-07-01', an: 1 } : {}; };   // con el año solo, se guarda a mitad de año y se dice que solo se sabe el año
const sexoDe = s => { const t = llano(s); return /^(h|m|masc.*|hombres?|men|male|varon.*)$/.test(t) ? (t === 'm' ? 'm' : 'H') : /^(f|w|fem.*|mujer.*|women|female)$/.test(t) ? 'M' : ''; };
const pruebaDe = (s, D) => { const t = llano(s).replace(/\./g, ''), v = /vall|mv|hurdl|mh/.test(t), m = /(\d{2,4})/.exec(t), d = m ? +m[1] : D; return d ? d + ' m' + (v ? ' vallas' : '') : ''; };
function leeCSV(tx) {   // → {P, filas, pas, avisos} o {mal}
  const ls = String(tx || '').replace(/^\ufeff/, '').split(/\r?\n/).filter(l => l.trim()); if (ls.length < 2) return { mal: 'Pega la primera fila con los nombres de las columnas y, debajo, una fila por atleta.' };
  const cu = (l, c) => l.split(c).length - 1, sep = ['\t', ';', '|'].find(c => cu(ls[0], c) >= 2) || (cu(ls[0], ',') >= 2 ? ',' : /\s{2,}/.test(ls[0]) ? null : '\t'), par = l => { if (sep == null) return l.trim().split(/\s{2,}/); const o = []; let c = '', q = false; for (const ch of l) { if (ch === '"' && sep !== '\t') q = !q; else if (ch === sep && !q) { o.push(c); c = ''; } else c += ch; } o.push(c); return o.map(s => s.trim()); };
  const cab = par(ls[0]).map(s => llano(s).replace(/[()]/g, '')), K = cab.map((c, i) => {
    if (!c && !i) return { k: 'n' }; const f = COLS.find(q => q[0].test(c)); if (f) return { k: f[1] }; let m = /^(?:pasos?|steps?|p|n pasos)\s*(?:a |en |hasta )?(?:(\d+)\s*[-–a]\s*)?(\d+(?:[.,]\d+)?)\s*m?$/.exec(c); if (m) return { k: 'p', m: num(m[2]) };
    m = /^(contacto|tc|vuelo|tv)\s*(sin|con|1|2)?\s*(?:fatiga)?\s*(d|i|der|izq|derecha|izquierda|r|l)?\.?$/.exec(c); if (m) return { k: 'ap', a: (/^(contacto|tc)$/.test(m[1]) ? 'c' : 'v') + (/^(con|2)$/.test(m[2] || '') ? '2' : '1') + (/^(i|l)/.test(m[3] || '') ? 'i' : 'd') };
    m = /^h(\d+)$/.exec(c); if (m) return { k: 'h', m: +m[1] }; if (/^(meta|llegada|finish)$/.test(c)) return { k: 'h', m: 11 }; m = /^t?\s*(?:(\d+(?:[.,]\d+)?)\s*[-–]\s*)?(\d+(?:[.,]\d+)?)\s*m?$/.exec(c); if (m) return { k: 't', m: num(m[2]), par: m[1] != null }; return { k: '?', c };
  });
  if (!K.some(k => k.k === 'n')) { const i = K.findIndex(k => k.k === '?'); if (i >= 0) K[i] = { k: 'n' }; } if (!K.some(k => k.k === 'n')) return { mal: 'No encuentro la columna del nombre: llámala «Atleta».' };
  const val = K.some(k => k.k === 'h'), T = K.filter(k => k.k === (val ? 'h' : 't')), P0 = [...new Set(T.map(k => k.m))].sort((a, b) => a - b), av = K.filter(k => k.k === '?' && k.c).map(k => k.c); if (!T.length && !K.some(k => k.k === 'of')) return { mal: 'No encuentro los parciales: pon la distancia en la cabecera de cada columna (50, 100, 150…).' };
  const X = TS(), filas = ls.slice(1).map(par).map(c => { const f = { n: '', t: P0.map(() => null), p: P0.map(() => null), ap: {}, de: {} }; K.forEach((k, i) => { const v = (c[i] || '').trim(); if (!v) return; if (k.k === 'n') f.n = f.n ? f.n + ' ' + v : v; else if (k.k === 'calle') f.calle = v; else if (k.k === 'tr') f.tr = num(v); else if (/^(of|pb|sb|pb2|ant)$/.test(k.k)) f[k.k] = X.tiempo(v); else if (k.k === 'alt') { const a = num(v); f.alt = a > 0 ? Math.round(a < 3 ? a * 100 : a) : null; } else if (DEC.includes(k.k)) f.de[k.k] = v; else if (k.k === 't' || k.k === 'h') f.t[P0.indexOf(k.m)] = X.tiempo(v); else if (k.k === 'p') { const j = P0.indexOf(k.m); if (j >= 0) f.p[j] = num(v); } else if (k.k === 'ap') f.ap[k.a] = v.replace('.', ','); }); return f; }).filter(f => f.n && !/^(media|promedio|average|mean)$/.test(llano(f.n)));
  if (!filas.length) return { mal: 'No hay ninguna fila con nombre.' };
  // parciales o acumulados: si los tiempos no van siempre a más, son parciales y se suman; los pasos, al revés
  const cre = L => { const Q = L.filter(ok); return Q.length > 1 && Q.every((v, i) => !i || v > Q[i - 1]); }, conT = filas.filter(f => f.t.filter(ok).length > 1), parc = T.some(k => k.par) || (conT.length && conT.filter(f => { const Q = f.t.filter(ok); return !cre(f.t) || Q[Q.length - 1] < Q[0] * 1.6; }).length > conT.length / 2); if (parc) filas.forEach(f => { let a = 0; f.t = f.t.map(v => a == null || v == null ? a = null : a = Math.round((a + v) * 1000) / 1000); });
  const conP = filas.filter(f => f.p.filter(ok).length > 2), pAcu = conP.length && conP.every(f => { const Q = f.p.filter(ok); return cre(f.p) && Q[Q.length - 1] > Q[0] * 3; }); if (pAcu) filas.forEach(f => { let u = 0; f.p = f.p.map(v => { if (v == null) { u = null; return null; } const r = u == null ? null : v - u; u = v; return r; }); });
  filas.forEach(f => { if (!f.p.some(ok)) f.p = []; if (!Object.keys(f.ap).length) delete f.ap; });
  // si dice de qué carrera es cada fila, salen todas a la vez (para llenar la base de una vez)
  const o = { P: P0, val, filas, parc: !!parc, pAcu: !!pAcu, av }; if (K.some(k => DEC.includes(k.k))) {
    const sxs = filas.map(f => llano(f.de.sx)), conF = sxs.some(s => /^(f|w|fem)/.test(s)), conH_ = sxs.some(s => /^h/.test(s)), G_ = {}; filas.forEach(f => { const d = f.de, s = sexoDe(d.sx), k = [compeK(d.compe) || llano(d.compe), llano(d.ronda), d.dia, d.sx, d.prueba].map(q => llano(q)).join('|'), c = G_[k] || (G_[k] = Object.assign({ compe: d.compe || '', ronda: d.ronda || '', lugar: d.lugar || '', viento: d.viento || '', sx: s === 'm' ? (conH_ ? 'M' : conF ? 'H' : '') : s, prueba: d.prueba ? pruebaDe(d.prueba) : '', filas: [] }, fechaDe(d.dia))); c.filas.push(f); });
    o.carreras = Object.values(G_); } filas.forEach(f => delete f.de); return o;
}
function aCSV(C) {   // para guardar o rellenar en Excel (; y coma decimal)
  const X = TS(), h = X.esVallas(C.prueba), H_ = C.P.map((m, i) => h ? (i === C.P.length - 1 ? 'Meta' : 'H' + (i + 1)) : String(m)), q = s => /[;"\n]/.test(String(s)) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s == null ? '' : s), c = v => ok(v) ? String(Math.round(v * 1000) / 1000).replace('.', ',') : '', A = ['c1d', 'c1i', 'v1d', 'v1i', 'c2d', 'c2i', 'v2d', 'v2i'], An = ['Contacto sin d', 'Contacto sin i', 'Vuelo sin d', 'Vuelo sin i', 'Contacto con d', 'Contacto con i', 'Vuelo con d', 'Vuelo con i'];
  return '\ufeff' + [['Atleta', 'Calle', 'TR'].concat(H_, ['Marca', 'MMP', 'MMT', 'MMP 200', 'Ronda anterior', 'Estatura'], h ? [] : H_.map(s => 'Pasos ' + s), An)].concat(C.filas.map(f => [f.n, f.calle || '', c(num(f.tr))].concat(C.P.map((_, i) => c(num(f.t[i]))), [c(num(f.of)), c(num(f.pb)), c(num(f.sb)), c(num(f.pb2)), c(num(f.ant)), c(num(f.alt))], h ? [] : C.P.map((_, i) => c(num((f.p || [])[i]))), A.map(k => (f.ap || {})[k] || '')))).map(l => l.map(q).join(';')).join('\r\n');
}
function aCSVs(L) {   // varias carreras de la misma prueba, una fila por atleta: sirve de copia y para llenarla en Excel
  const X = TS(), h = L.length && X.esVallas(L[0].prueba), P = h ? L.reduce((a, c) => c.P.length > a.length ? c.P : a, []) : [...new Set(L.flatMap(c => c.P))].sort((a, b) => a - b), q = s => /[;"\n]/.test(String(s)) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s == null ? '' : s), pre = ['Competición', 'Ronda', 'Fecha', 'Sexo', 'Prueba', 'Lugar', 'Viento'], o = [];
  L.forEach((c, i) => { const en = f => Object.assign({}, f, { t: P.map(m => { const j = c.P.indexOf(m); return j < 0 ? null : (f.t || [])[j]; }), p: P.map(m => { const j = c.P.indexOf(m); return j < 0 ? null : (f.p || [])[j]; }) }), R_ = aCSV({ prueba: c.prueba, P, filas: c.filas.map(en) }).replace(/^\ufeff/, '').split('\r\n'); if (!i) o.push(pre.join(';') + ';' + R_[0]); const a = [c.compe, c.ronda, c.an ? anioC(c) : c.dia, c.sx === 'H' ? 'Hombres' : c.sx === 'M' ? 'Mujeres' : '', c.prueba, c.lugar, c.viento].map(q).join(';'); R_.slice(1).forEach(l => o.push(a + ';' + l)); });
  return '\ufeff' + o.join('\r\n');
}
// ---------- dibujos del informe de carrera, con el formato de Pau: gráficas en su recuadro, un color por atleta, números en cajita y la media en rojo ----------
const NE = '#000000', GT = '#595959', GL = '#d9d9d9', ORO = '#ffc000', PLA = '#a5a5a5', BRO = '#c55a11', ACE = '#ff0000', ACT = '#c80000', RF = ['#1f4e9c', '#7030a0', '#00757d'], HL = '#0b5ed7', FM = '#fdecea', FR = '#eaf1fb', GRT = '#595959';
// los tres primeros, con el color de su medalla; los demás, cada uno el suyo
const PAL = [ORO, PLA, BRO, '#70ad47', '#ed7d31', '#43682b', '#f1975a', '#5b9bd5', '#806000', '#9e80c4', '#2e9c9c', '#ff8fa3', '#264478', '#b5d66b', '#b85c7a', '#8497b0', '#d6a000', '#4f9d9d', '#c9a0dc', '#7b3f00', '#6aa5e0', '#93b86a', '#e06060', '#5a5a8c'], PALL = ['#4472c4', '#8064a2', '#2e9c9c'].concat(PAL.slice(3));
const CLR = ['#d0cece', '#f8cbad', '#d6dce5', '#fff2cc', '#bdd7ee', '#e2f0d9', '#ffe699', '#f4c7d0', '#dcd0ec', '#cfe8e6', '#ead9c4'], TRC = k => k === 2 ? ['#dae3f3', '#f8cbad'] : k <= 4 ? ['#d0cece', '#f8cbad', '#bdd7ee', '#ffe699'] : CLR, PA1 = '#fbe5d6', PA2 = '#dae3f3', MA1 = '#ed7d31', MA2 = '#7f7f7f';
const rgbC = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), lumi = c => { const q = rgbC(c).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2]; }, sobre = c => lumi(c) < 0.21 ? '#ffffff' : NE, claro = (c, k) => '#' + rgbC(c).map(v => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0')).join('');   // la letra que se lee encima de cada color; un color aclarado
const parteR = (p, s, w, z, f) => { const o = []; let l = ''; limpia(s).split(' ').forEach(t => { const q = l ? l + ' ' + t : t; if (l && p.ancho(q, z, f) > w) { o.push(l); l = t; } else l = q; }); if (l) o.push(l); return o; };
const centra = (p, s, x, y, w, o) => { const z = o.z || 9, L = parteR(p, s, w, z, o.f); L.forEach((t, i) => p.tx(t, x + w / 2, y + i * z * PT * 1.18, { z, f: o.f, c: o.c || GT, a: 'c', max: w })); return L.length * z * PT * 1.18; };
const EST = { lim: 280, crece: 0.32,   // el título, centrado: dentro del recuadro en las gráficas y encima en las tablas
  extra(p, b, w) { const c = b.fig || b.tab; if (!c) return 0; b._t = c.replace(/\.$/, ''); b._z = b.fig ? 11.5 : 10.5; b._c = parteR(p, b._t, w - (b.fig ? 8 : 0), b._z, 'r').length * b._z * PT * 1.18; b._n = b.nota ? p.parr(b.nota, 0, 0, w - (b.fig ? 6 : 0), { z: 7.8 }, true) + 0.8 : 0; return b._c + b._n + (b.fig ? 6.4 : 2.2); },
  pinta(p, b, x, y, w, h) {
    if (!(b.fig || b.tab)) { b.dib(p, x, y, w, h); return; } const a = b._z * PT * 0.86, m = b.fig ? 3 : 0;
    if (b.fig) p.borde(x, y, w, h, GL, 0.25); centra(p, b._t, x + (b.fig ? 4 : 0), y + a + (b.fig ? 1.8 : 0), w - (b.fig ? 8 : 0), { z: b._z, c: b.fig ? GT : NE, f: b.fig ? 'r' : 's' }); const y1 = y + b._c + (b.fig ? 3.6 : 2.2);
    b.dib(p, x + (b.fig ? 2.4 : 0), y1, w - (b.fig ? 4.8 : 0), y + h - b._n - (b.fig ? 2.8 : 0) - y1); if (b._n) p.parr(b.nota, x + m, y + h - b._n + 0.8 + 7.8 * PT * 0.8 - (b.fig ? 1 : 0), w - 2 * m, { z: 7.8, c: GRT, cb: NE });
  } };
const tituloW = (t, o) => Object.assign({ h: 8.4, junto: 1, dib: (p, x, y, w) => { p.tx(t.toLocaleUpperCase('es'), x + w / 2, y + 5.4, { z: 13, f: 'b', c: '#404040', a: 'c', max: w }); p.lin(x, y + 7.8, x + w, y + 7.8, NE, 0.5); } }, o || {});
const textoW = (s, o) => { const b = parrafo(s, Object.assign({ z: 9.8, c: NE, cb: NE }, o || {})); b.junto = 1; return b; };
// los nombres de debajo de las barras: enteros en varios renglones; si no caben, el apellido; con mucha gente, de pie
function nombresW(p, L, gw, z0) {
  const g = gw - 0.8, ent = z => { const R = L.map(q => parteR(p, q.n || q.k, g, z)); return R.every(r => r.length < 4 && r.every(t => p.ancho(t, z) <= g)) ? R : null; }, pon = (z, T) => ({ z, T, al: z * PT * 1.12, h: 1 + Math.max(...T.map(t => t.length)) * z * PT * 1.12 });
  if (gw > 13) for (const z of [7.6, 7, 6.4]) { const R = ent(z); if (R) return pon(z, R); }
  const T = L.map(q => q.k), a1 = T.map(t => p.ancho(t, z0)), una = Math.min(z0, ...a1.map(a => z0 * g / Math.max(0.1, a))); if (una >= Math.min(5.4, z0)) return pon(una, T.map(t => [t]));
  const parte = t => / /.test(t) ? partida(t) : /.-./.test(t) ? [t.slice(0, t.indexOf('-') + 1), t.slice(t.indexOf('-') + 1)] : [t], zn = T.map((t, i) => a1[i] <= g ? z0 : Math.min(z0, ...parte(t).map(u => z0 * g / Math.max(0.1, p.ancho(u, z0))))); if (Math.min(...zn) >= 4.6) return Object.assign(pon(Math.max(...zn), T.map((t, i) => a1[i] * zn[i] / z0 <= g + 0.01 ? [t] : parte(t))), { zn });
  const z = Math.min(6.2, gw / PT * 0.92), h = Math.min(15, Math.max(...T.map(t => p.ancho(t, z)))); return { z, T: T.map(t => [t]), h: h + 1.6, pie: h };
}
const ponNom = (p, N, q, i, cx, y, gw) => { const c = q.hl ? HL : GT, f = q.hl ? 's' : 'r'; if (N.pie) { const a = Math.min(N.pie, p.ancho(N.T[i][0], N.z, f)); p.tx(N.T[i][0], cx + N.z * PT * 0.33, y + 1 + a, { z: N.z, f, c, max: N.pie, ang: 90 }); } else N.T[i].forEach((s, j) => p.tx(s, cx, y + 0.6 + N.z * PT * 0.8 + j * N.al, { z: N.zn ? N.zn[i] : N.z, a: 'c', c, f, max: gw - 0.3, zmin: 4 })); };
// una fila de leyenda, centrada: [{s, c, t: 'l' línea | 'c' cuadro, d (guion), b (borde)}]
const legW = (p, x, y, w, L, z) => { L = L.filter(Boolean); if (!L.length) return; z = z || 7.4; const wi = q => (q.t === 'c' ? 2.4 : 5.4) + 1 + p.ancho(q.s, z), g = 4; let tot = L.reduce((a, q) => a + wi(q), 0) + g * (L.length - 1); if (tot > w && z > 5) { legW(p, x, y, w, L, z * Math.max(0.7, w / tot)); return; } let u = x + (w - tot) / 2; L.forEach(q => { if (q.t === 'c') { p.rect(u, y - 2, 2.4, 2.4, q.c); if (q.b) p.borde(u, y - 2, 2.4, 2.4, NE, 0.18); u += 3.4; } else { p.lin(u, y - 0.85, u + 5.4, y - 0.85, q.c, 0.7, q.d); u += 6.4; } u += p.tx(q.s, u, y, { z, c: GT }) + g; }); };
const medL = o => [ok(o.m) && { s: 'Media ' + o.fmt(o.m), c: ACE }, ok(o.r) && { s: (o.rn || 'Ref.') + ' ' + o.fmt(o.r), c: RF[0], d: [1.4, 0.8] }];
const cajaN = (p, s, cx, b, z, c) => { const a = p.ancho(s, z) + 1.3, h = z * PT * 1.18; p.rect(cx - a / 2, b - h, a, h, '#ffffff'); p.borde(cx - a / 2, b - h, a, h, NE, 0.2); p.tx(s, cx, b - h * 0.235, { z, a: 'c', c: c || '#404040' }); return h; };
// el eje: números en gris y rejilla clara. Devuelve dónde cae cada valor
function ejeW(p, x, y, w, h, T, o) {
  const neg = Math.min(...T) < 0, E = escala(T, { cero: neg || o.cero, barras: 1, suelo: neg ? null : 0, k: o.k || 4 }), d = decP(E[2]), M = []; for (let v = E[0]; v <= E[1] + E[2] * 1e-6; v += E[2]) M.push(v); const nj = v => o.tm && E[1] >= 90 ? fTs(v) : n(v, d) + (o.por ? '%' : ''), wl = Math.max(...M.map(v => p.ancho(nj(v), 7))) + 2, x0 = x + wl, Y = v => y + h * (E[1] - v) / (E[1] - E[0]);
  M.forEach(v => { p.lin(x0, Y(v), x + w, Y(v), GL, 0.22); p.tx(nj(v), x0 - 1.4, Y(v) + 0.9, { z: 7, c: GT, a: 'r' }); }); return { x0, w0: w - wl, Y, base: Y(neg || o.cero ? 0 : E[0]), neg };
}
// una gráfica de barras: cada atleta de su color, el número en su cajita y la media en rojo. o = {t, L: [{k, n, v, c, pos, hl}], fmt, m, r, rn, cero}
function barW(p, x, y, w, h, o) {
  const L = o.L, vs = L.map(q => q.v).filter(ok); if (!vs.length) return; const T = vs.concat([o.m, o.r].filter(ok)), ht = o.t ? 4.6 : 0, lg = medL(o).some(Boolean) ? 4 : 0, gw0 = (w - 9) / L.length, N = nombresW(p, L, gw0, o.zn || 7), y1 = y + ht + 3, hb = h - ht - 3 - lg - N.h - (Math.min(...T) < 0 ? 2.8 : 0), B = ejeW(p, x, y1, w, hb, T, o), gw = B.w0 / L.length, bw = Math.min(gw * (gw < 14 ? 0.74 : 0.5), 13);
  if (o.t) p.tx(o.t, x + w / 2, y + 2.9, { z: 9, c: GT, a: 'c', max: w }); const zv = Math.max(4.6, Math.min(7.6, ...L.filter(q => ok(q.v)).map(q => 7.6 * (gw - 1.7) / p.ancho(o.fmt(q.v), 7.6)))), S = [], yN = y + h - lg - N.h;
  L.forEach((q, i) => { const cx = B.x0 + gw * (i + 0.5); ponNom(p, N, q, i, cx, yN, gw); if (!ok(q.v)) return; const yv = B.Y(q.v), arr = yv <= B.base, a = Math.max(0.3, Math.abs(B.base - yv)); p.rect(cx - bw / 2, arr ? B.base - a : B.base, bw, a, q.c); p.borde(cx - bw / 2, arr ? B.base - a : B.base, bw, a, NE, 0.2); S.push([o.fmt(q.v), cx, arr ? yv - 0.8 : yv + 0.8 + zv * PT * 1.18]); });
  p.lin(B.x0, B.base, B.x0 + B.w0, B.base, B.neg ? '#7f7f7f' : '#bfbfbf', 0.3); if (ok(o.r)) p.lin(B.x0 + 1, B.Y(o.r), B.x0 + B.w0 - 1, B.Y(o.r), RF[0], 0.6, [1.6, 0.9]); if (ok(o.m)) p.lin(B.x0 + 1, B.Y(o.m), B.x0 + B.w0 - 1, B.Y(o.m), ACE, 0.8); S.forEach(([s, cx, b]) => cajaN(p, s, cx, b, zv)); if (lg) legW(p, x, y + h - 0.6, w, medL(o));
}
// varias gráficas en un recuadro, en columnas. G = [{t, L, m, …}]
function panelesW(o) {
  const G = o.G.filter(g => g && g.L.some(q => ok(q.v))); if (!G.length || G.every(g => g.L.filter(q => ok(q.v)).length < 2)) return null;   // con una sola persona, una barra sola no dice nada
  const gente = Math.max(...G.map(g => g.L.length)); if (gente > 12 && G.length > 1 && !o.uno) { const T = []; for (let i = 0; i < G.length; i += 4) T.push(panelesW(Object.assign({}, o, { G: G.slice(i, i + 4), nc: 1, uno: 1, hp: 40, t: o.t.replace(/\.$/, '') + (i ? ' (continuación)' : '') + '.', nota: i ? '' : o.nota }))); T[0].mas = T.slice(1); return T[0]; }   // con mucha gente, cada gráfica a todo lo ancho
  const nc = Math.min(o.nc || 2, G.length), nf = Math.ceil(G.length / nc), hp = (o.hp || 42) + 1, zn = nc > 1 ? 6.6 : 7.4;
  return conH(0, (p, x, y, w, h) => { const gx = 5, wp = (w - gx * (nc - 1)) / nc, h1 = (h - (nf - 1) * 2.6) / nf; G.forEach((g, i) => barW(p, x + (i % nc) * (wp + gx), y + Math.floor(i / nc) * (h1 + 2.6), wp, h1, Object.assign({ fmt: o.fmt, zn }, g))); }, { fig: o.t, nota: o.nota, el: 1, mide(p, w) { const wp = (w - 4.8 - 5 * (nc - 1)) / nc, hn = Math.max(...G.map(g => nombresW(p, g.L, (wp - 9) / g.L.length, zn).h)), s = (nf - 1) * 2.6; this.min = nf * (28 + hn) + s; return this.h = nf * (hp + hn) + s; } });
}
// dos barras por atleta con sus dos medias. L = [{k, n, a, b, c, med, hl}], na y nb los nombres de cada barra
function parW(o) {
  const L = o.L; if (!L.some(q => ok(q.a) || ok(q.b))) return null; const hay = k => L.some(q => ok(q[k])), md = k => { const Q = L.filter(q => !q.nom).map(q => q[k]).filter(ok); return Q.length > 1 ? media(Q) : null; };
  return conH(0, (p, x, y, w, h) => {
    const ma = md('a'), mb = md('b'), T = L.flatMap(q => [q.a, q.b]).concat([ma, mb]).filter(ok), N = nombresW(p, L, (w - 9) / L.length, 7.4), yN = y + h - 4.4 - N.h, B = ejeW(p, x, y + 3, w, yN - y - 3, T, o), gw = B.w0 / L.length, bw = Math.min((gw - 1.6) / 2, 8), zv = Math.max(4.4, Math.min(7.2, ...L.flatMap(q => [q.a, q.b]).filter(ok).map(v => 7.2 * (Math.max(bw, gw / 2 - 0.4) - 1.2) / p.ancho(o.fmt(v), 7.2)))), S = [];
    L.forEach((q, i) => { const cx = B.x0 + gw * (i + 0.5); ponNom(p, N, q, i, cx, yN, gw); [[q.a, cx - bw - 0.3, q.med ? claro(q.c, 0.5) : PA1, -1], [q.b, cx + 0.3, q.med ? q.c : PA2, 1]].forEach(([v, xx, c, s]) => { if (!ok(v)) return; const yv = B.Y(v); p.rect(xx, yv, bw, B.base - yv, c); p.borde(xx, yv, bw, B.base - yv, NE, 0.2); S.push([o.fmt(v), cx + s * Math.max(bw / 2 + 0.3, (p.ancho(o.fmt(v), zv) + 1.5) / 2), yv - 0.8]); }); });
    p.lin(B.x0, B.base, B.x0 + B.w0, B.base, '#bfbfbf', 0.3); if (ok(ma)) p.lin(B.x0 + 1, B.Y(ma), B.x0 + B.w0 - 1, B.Y(ma), MA1, 0.7); if (ok(mb)) p.lin(B.x0 + 1, B.Y(mb), B.x0 + B.w0 - 1, B.Y(mb), MA2, 0.7); S.forEach(([s, cx, b]) => cajaN(p, s, cx, b, zv));
    legW(p, x, y + h - 0.6, w, [hay('a') && { s: o.na, c: PA1, t: 'c', b: 1 }, hay('b') && { s: o.nb, c: PA2, t: 'c', b: 1 }, ok(ma) && { s: 'Media ' + o.na + ' ' + o.fmt(ma), c: MA1 }, ok(mb) && { s: 'Media ' + o.nb + ' ' + o.fmt(mb), c: MA2 }]);
  }, { fig: o.t, nota: o.nota, el: 1, mide(p, w) { const hn = nombresW(p, L, (w - 13.8) / L.length, 7.4).h; this.min = 32 + hn; return this.h = (o.h || 58) - 4 + hn; } });
}
// tiras apiladas: L = [{k, n, c, med, s: [valores], hl, media, ref}], tr = nombres de los tramos; en el podio, el último tramo va de su color
function tirasW(o) {
  const L = o.L.filter(q => !(q.media || q.ref) || q.s.every(ok)), LV = L.filter(q => q.s.every(ok)); if (!LV.some(q => !(q.media || q.ref))) return null; const hf = o.hf || Math.max(5, Math.min(7.4, 70 / L.length)), K = TRC(o.tr.length);
  return conH(5.4 + L.length * hf, (p, x, y, w, h) => {
    const nm = q => q.n && p.ancho(q.n, 8) < 42 ? q.n : q.k, wl = Math.min(44, Math.max(...L.map(q => p.ancho(nm(q), 8, 's'))) + 2.5), wr = o.tot ? Math.max(...LV.map(q => p.ancho(o.tot(q), 8, 's'))) + 2.5 : 0, x0 = x + wl, w0 = w - wl - wr, mx = o.mx || Math.max(...LV.map(q => q.s.reduce((a, b) => a + b, 0))), g = (h - 5.4) / L.length, bh = Math.min(g * 0.66, 7);
    for (let i = 0; i <= 5; i++) p.lin(x0 + w0 * i / 5, y, x0 + w0 * i / 5, y + h - 5.4, GL, 0.2);
    L.forEach((q, i) => { const cy = y + g * (i + 0.5), ct = q.media ? ACT : q.ref || (q.hl ? HL : GT), f = q.media || q.ref || q.hl ? 's' : 'r'; p.tx(nm(q), x0 - 1.6, cy + 1, { z: 8, a: 'r', c: ct, f, max: wl - 1.8, zmin: 5 }); if (!q.s.every(ok)) { p.tx('sin datos', x0 + 1.6, cy + 1, { z: 7.4, c: '#a0a0a0' }); return; } let u = x0; q.s.forEach((v, j) => { const a = v / mx * w0, c = j === q.s.length - 1 && q.med ? q.c : K[j % K.length]; p.rect(u, cy - bh / 2, a, bh, c); p.tx(o.fmt(v), u + a / 2, cy + 1, { z: 7.8, f, a: 'c', c: q.media ? ACT : q.ref || (sobre(c) === NE ? '#262626' : '#ffffff'), max: a - 0.5, zmin: 4.6 }); u += a; }); if (q.media || q.ref) p.borde(x0, cy - bh / 2, u - x0, bh, q.media ? ACE : q.ref, 0.35); if (o.tot) p.tx(o.tot(q), x + w, cy + 1, { z: 8, f: 'b', a: 'r', c: q.media ? ACT : q.ref || NE }); });
    legW(p, x, y + h - 0.6, w, o.tr.map((t, j) => ({ s: t, c: K[j % K.length], t: 'c' })));
  }, { fig: o.t, nota: o.nota, el: 1, min: 5.4 + L.length * 4.1 });
}
// la marca de cada línea: rombo, cuadrado, triángulo o círculo
const marcaW = (p, x, y, r, c, m) => { if (m === 0) p.area([[x, y - r * 1.25], [x + r * 1.25, y], [x, y + r * 1.25], [x - r * 1.25, y], [x, y - r * 1.25]], c); else if (m === 1) p.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, c); else if (m === 2) p.tri(x, y, r * 1.15, c, 1); else p.circ(x, y, r, c); };
function trazoW(p, Q, s, r) { let L = []; const ct = () => { if (L.length > 1) p.poli(L, s.c, s.fin ? 0.9 : s.hl ? 0.95 : 0.6, s.dash); L = []; }; Q.forEach(q => q ? L.push(q) : ct()); ct(); if (!s.fin || r) Q.forEach(q => { if (q) marcaW(p, q[0], q[1], r || (s.hl ? 1.3 : 1.05), s.c, r ? 3 : s.mk); }); }
// líneas con la tabla de sus números debajo, cada columna en su punto. S = [{k, v, c, mk, dash, hl, fin, fondo}]
function lineasW(o) {
  const S = o.S.filter(s => !s.fin || s.v.some(ok)); if (!S.some(s => !s.fin && s.v.some(ok))) return null; const hf = o.hf || (S.length > 14 ? 3.9 : 4.7), ht = 4.8 + S.length * hf;
  return conH((o.h || 62) + ht, (p, x, y, w, h) => {
    const wl = Math.min(46, Math.max(24, ...S.map(s => p.ancho(s.k, 7.8, 's') + 11))), k = o.cats.length, gw = (w - wl) / k, x0 = x + wl, X = i => x0 + gw * (i + 0.5), hg = h - ht, vs = S.flatMap(s => s.v.filter(ok)), E = escala(vs, { cero: o.cero, suelo: Math.min(...vs) >= 0 ? 0 : null, k: 8 }), d = decP(E[2]), Y = v => y + 1.5 + (hg - 1.5) * (E[1] - v) / (E[1] - E[0]), yt = y + hg, xf = x + w;
    for (let v = E[0]; v <= E[1] + E[2] * 1e-6; v += E[2]) { const c0 = Math.abs(v) < 1e-9 && E[0] < 0; p.lin(x0, Y(v), xf, Y(v), c0 ? '#7f7f7f' : GL, c0 ? 0.35 : 0.22); p.tx(n(v, d), x0 - 1.4, Y(v) + 0.9, { z: 7, a: 'r', c: GT }); } for (let i = 0; i <= k; i++) p.lin(x0 + gw * i, y + 1.5, x0 + gw * i, yt, GL, 0.2);
    S.slice().sort((a, b) => (a.fin || 0) - (b.fin || 0) || (a.hl ? 1 : 0) - (b.hl ? 1 : 0)).forEach(s => trazoW(p, s.v.map((v, i) => ok(v) ? [X(i), Y(v)] : null), s));
    if (S.length < 3) S.forEach((s, j) => s.v.forEach((v, i) => { if (!ok(v)) return; const w = S.length > 1 ? S[1 - j].v[i] : null, arr = !ok(w) || v > w || (v === w && !j); p.tx(o.fmt(v), X(i), Y(v) + (arr ? -2 : 4.2), { z: 7.6, f: 's', a: 'c', c: s.c === ACE ? ACT : '#404040' }); }));   // con una o dos líneas caben los números en los puntos
    let yy = yt; o.cats.forEach((c, i) => p.tx(c, X(i), yy + 3.4, { z: 7.8, a: 'c', c: GT, max: gw - 0.4 })); yy += 4.8; const nR = S.filter(s => !s.fin), mj = o.cats.map((_, i) => { const Q = nR.map(s => s.v[i]).filter(ok); return o.mejor && Q.length > 1 && Math.max(...Q) - Math.min(...Q) > 1e-9 ? (o.mejor > 0 ? Math.max(...Q) : Math.min(...Q)) : null; }), y0 = yy;
    S.forEach(s => { if (s.fondo) p.rect(x, yy, w, hf, s.fondo); const cy = yy + hf / 2; p.poli([[x + 1, cy], [x + 7.6, cy]], s.c, s.fin ? 0.9 : 0.6, s.dash); if (!s.fin) marcaW(p, x + 4.3, cy, 0.95, s.c, s.mk); p.tx(s.k, x + 9.2, cy + 0.95, { z: 7.8, f: s.fin || s.hl ? 's' : 'r', c: s.fin ? (s.c === ACE ? ACT : s.c) : s.hl ? HL : '#404040', max: wl - 9.8, zmin: 5 }); s.v.forEach((v, i) => { if (!ok(v)) { if (!s.fin) p.tx('—', X(i), cy + 1, { z: 7.4, a: 'c', c: '#a0a0a0' }); return; } const m = !s.fin && mj[i] != null && Math.abs(v - mj[i]) < 1e-9; p.tx(o.fmt(v), X(i), cy + 1, { z: Math.min(8, gw * 0.62), f: m || s.fin ? 'b' : 'r', a: 'c', c: s.fin && s.c === ACE ? ACT : '#262626', max: gw - 0.3 }); }); p.lin(x, yy, xf, yy, GL, 0.22); yy += hf; });
    p.lin(x, yy, xf, yy, GL, 0.22); p.lin(x, y0, x, yy, GL, 0.22); for (let i = 0; i <= k; i++) p.lin(x0 + gw * i, yt, x0 + gw * i, yy, GL, 0.2);
  }, { fig: o.t, nota: o.nota, el: 1, min: ht + 30 });
}
// la posición en cada punto: el círculo de cada atleta con su puesto dentro, y su nombre a la derecha
function posicionW(o) {
  const sd = o.S.filter(s => !s.v.some(ok)).map(s => s.n || s.k); if (sd.length) o.nota = 'Sin tiempos de paso: ' + lista(sd) + '.'; const N = Math.max(...o.S.flatMap(s => s.v.filter(ok))); return conH(o.h || Math.min(118, 12 + N * 9), (p, x, y, w, h) => {
    const nm = s => s.n && p.ancho(s.n, 8, 's') < 40 ? s.n : s.k, wr = Math.min(44, Math.max(...o.S.map(s => p.ancho(nm(s), 8, 's'))) + 4), k = o.cats.length, gw = (w - wr) / k, X = i => x + gw * (i + 0.5), hb = h - 6, r = Math.min(3, (hb - 6) / Math.max(1, N - 1) / 2 - 0.2), Y = v => y + r + 0.4 + (hb - 2 * r - 1.4) * (N > 1 ? (v - 1) / (N - 1) : 0.5), xe = x + w - wr;
    for (let v = 1; v <= N; v++) p.lin(x, Y(v), xe, Y(v), v === 1 ? '#404040' : GL, v === 1 ? 0.5 : 0.3); o.cats.forEach((c, i) => p.tx(c, X(i), y + h - 1, { z: 8.4, a: 'c', c: '#404040' }));
    const Q = o.S.map(s => s.v.map((v, i) => ok(v) ? [X(i), Y(v)] : null)), or = o.S.map((_, i) => i).sort((a, b) => (o.S[a].hl ? 1 : 0) - (o.S[b].hl ? 1 : 0)); or.forEach(j => trazoW(p, Q[j], Object.assign({}, o.S[j], { fin: 0, hl: 1 }), 0.01));
    or.forEach(j => Q[j].forEach((q, i) => { if (!q) return; const s = o.S[j]; p.circ(q[0], q[1], r, s.c, s.hl ? HL : '#ffffff'); p.tx(String(s.v[i]), q[0], q[1] + r * 0.4, { z: Math.min(9.5, r * 3.3), f: 'b', a: 'c', c: sobre(s.c) }); }));
    o.S.forEach(s => { const u = s.v.reduce((a, v, i) => ok(v) ? i : a, -1); if (u < 0) return; p.tx(nm(s) + (u < k - 1 ? ' (sin tiempo final)' : ''), xe + 1.5, Y(s.v[u]) + 1, { z: 8, f: s.hl ? 's' : 'r', c: s.hl ? HL : '#404040', max: wr - 2, zmin: 5 }); });
  }, { fig: o.t, nota: o.nota, el: 1, min: 9 + N * 4.6 });
}
// tabla con el marco negro grueso. F = filas de textos; chip {fila: color} pone el color de cada atleta; pie {fila: color} la media y las referencias; mj(fila, col) en negrita
function tablaW(o) {
  const hf = o.hf || (o.F.length > 14 ? 5 : 6.2), hc = o.cab2 ? 9.8 : 6.8; return conH(hc + o.F.length * hf + 0.6, (p, x, y, w) => {
    const k = o.cab.length, an = o.an || [2.2].concat(Array(k - 1).fill(1)), sa = an.reduce((a, b) => a + b, 0), wc = an.map(a => w * a / sa), al = o.al || 'l' + 'c'.repeat(k - 1), z = (o.z || (k > 11 ? 7.2 : k > 8 ? 7.8 : 8.6)) * 1.08, X = []; let q = x; wc.forEach(a => { X.push(q); q += a; }); const H_ = hc + o.F.length * hf, iz = al[1] === 'l' ? 2 : 1;
    const cel = (s, i, yy, f, c, zz, dx) => { const a = al[i]; p.tx(s, a === 'l' ? X[i] + 1.8 + (dx || 0) : a === 'r' ? X[i] + wc[i] - 1.6 : X[i] + wc[i] / 2, yy, { z: zz || z, f, c, a, max: wc[i] - 2 - (dx || 0), zmin: 5.2 }); };
    o.F.forEach((f, r) => { const yy = y + hc + r * hf, c = o.pie && o.pie[r], ch = o.chip && o.chip[r], ct = c && (c === ACE ? ACT : c); if (c) p.rect(x, yy, w, hf, c === ACE ? FM : FR); if (r) p.lin(x, yy, x + w, yy, GL, 0.2); if (ch) p.rect(X[0] + 1.2, yy + hf / 2 - 1.3, 2.6, 2.6, ch); f.forEach((s, i) => cel(s, i, yy + hf / 2 + z * PT * 0.34, c || (o.mj && o.mj(r, i)) || (i === 0 && !ch) ? 'b' : 'r', c ? ct : o.hl && o.hl[r] && i < iz ? HL : NE, 0, i === 0 && o.chip ? 3.4 : 0)); });
    o.cab.forEach((s, i) => { if (!o.cab2 || !i) { cel(s, i, y + (o.cab2 ? 6 : 4.6), 'b', NE); return; } if (!s) return; let j = i, a = wc[i]; while (j + 1 < k && !o.cab[j + 1]) a += wc[++j]; p.tx(s, X[i] + a / 2, y + 4, { z, f: 'b', a: 'c', c: NE, max: a - 1.5 }); p.lin(X[i] + 1.5, y + 5.3, X[i] + a - 1.5, y + 5.3, '#7f7f7f', 0.2); }); if (o.cab2) o.cab2.forEach((s, i) => cel(s, i, y + 8.4, 's', GT, z * 0.86));
    p.borde(x, y, w, H_, NE, 0.7); p.lin(x, y + hc, x + w, y + hc, NE, 0.7); p.lin(X[iz], y, X[iz], y + H_, NE, 0.4);
  }, { tab: o.t, nota: o.nota });
}
// la cabecera: el logo de la competición, dos líneas en el centro y el logo de quien firma. En la primera hoja, el título y todos los atletas con su marca
function portadaW(p, c) {
  const D = (c.datos || []).filter(d => d && d[1]), Po = c.podio || [], nc = Po.length > 4 ? 4 : Math.max(3, Po.length), nf = Math.ceil(Po.length / nc), hF = 12.5, yT = 27, yP = yT + (c.linea2 ? 20 : 14.5), yD = yP + nf * (hF + 2) + (nf ? 1 : 0), h1 = yD + (D.length ? 13 : 0) + 2.5;
  const logo = (l, x, y, mw, mh, der) => { if (!l || !l.d) return 0; const r = Math.min(mw / l.w, mh / l.h), a = l.w * r, b = l.h * r; p.img(l.d, der ? x - a : x, y + (mh - b) / 2, a, b); return a; };
  const sup = (a, b) => { const l = logo(c.logo2, MX, 7, 32, 12), r = logo(c.logo, W - MX, 7, 36, 12, 1), m = Math.max(l, r) + 4, w = AN - 2 * m; if (b) { p.tx(a, W / 2, 12, { z: 12, f: 'b', a: 'c', c: NE, max: w, zmin: 7 }); p.tx(b, W / 2, 17.4, { z: 11, f: 'b', a: 'c', c: NE, max: w, zmin: 7 }); } else p.tx(a, W / 2, 14.6, { z: 12, f: 'b', a: 'c', c: NE, max: w, zmin: 7 }); p.lin(MX, 21, W - MX, 21, GL, 0.3); };
  return {
    alto: k => k ? 25 : h1,
    dib(k) {
      if (k) { sup(c.tit, c.corta2); return; } sup(c.firma || c.rot || '', c.firma ? c.sub : '');
      p.tx(c.tit, W / 2, yT + 6.4, { z: 23, f: 'b', a: 'c', c: '#404040', max: AN, zmin: 13 }); if (c.linea2) p.tx(c.linea2, W / 2, yT + 12.2, { z: 12.5, f: 's', a: 'c', c: '#404040', max: AN }); p.tx(c.linea, W / 2, yT + (c.linea2 ? 17.2 : 11.8), { z: 10.4, a: 'c', c: GT, max: AN * 0.74 });
      if (c.vid) { const t = 'Ver vídeo', w = p.ancho(t, 8.8, 's') + 9.5, yy = yT + (c.linea2 ? 13.6 : 8.2); p.rect(W - MX - w, yy, w, 5.6, '#404040', 1); p.doc.setFillColor('#ffffff'); p.doc.triangle(W - MX - w + 2.6, yy + 1.4, W - MX - w + 2.6, yy + 4.2, W - MX - w + 5, yy + 2.8, 'F'); p.tx(t, W - MX - w + 6.6, yy + 3.9, { z: 8.8, f: 's', c: '#ffffff' }); p.enlace(W - MX - w, yy, w, 5.6, c.vid); }
      const g = 2, wp = (AN - g * (nc - 1)) / nc; Po.forEach((q, i) => { const x = MX + (i % nc) * (wp + g), y = yP + Math.floor(i / nc) * (hF + g), s = sobre(q.c); p.rect(x, y, wp, hF, q.c); p.borde(x, y, wp, hF, NE, 0.2); p.tx(q.pos + ' ' + q.n, x + 2, y + 4.6, { z: 9.6, f: 's', c: s, max: wp - 4 }); p.tx(q.v, x + 2, y + 10.6, { z: 15, f: 'b', c: s }); if (q.d) p.tx(q.d, x + wp - 2, y + 10.4, { z: 9, c: s, a: 'r' }); });
      if (D.length) { const wc = AN / D.length; p.borde(MX, yD, AN, 11.6, GL, 0.25); D.forEach((d, i) => { const x = MX + (i + 0.5) * wc; if (i) p.lin(MX + i * wc, yD, MX + i * wc, yD + 11.6, GL, 0.25); p.tx(d[0], x, yD + 4.4, { z: 8, c: GT, a: 'c', max: wc - 2 }); p.tx(d[1], x, yD + 9.2, { z: 10.4, f: 's', c: NE, a: 'c', max: wc - 2, zmin: 6 }); }); }
    },
    pie(k, N) { p.lin(MX, 284, W - MX, 284, GL, 0.3); p.tx([c.firma, c.sub].filter(Boolean).join(' · '), MX, 289, { z: 8.4, c: GT, max: AN * 0.55 }); p.tx([c.con, (k + 1) + ' de ' + N].filter(Boolean).join('   ·   '), W - MX, 289, { z: 8.4, c: GT, a: 'r', max: AN * 0.4 }); }
  };
}
// ---------- el informe de carrera: qué cuenta cada apartado ----------
const SECC = [['res', 'Resultado, mejores marcas y media'], ['pos', 'Posiciones y distancia con la cabeza'], ['par', 'Tiempos de paso, mitades, cada 100 m y cada 3 vallas'], ['uno', 'Cada parcial, uno a uno'], ['vel', 'Velocidad'], ['mej', 'El mejor parcial frente al peor'], ['pas', 'Pasos: número, longitud y frecuencia'], ['per', 'Cuánta velocidad se pierde'], ['apo', 'Contacto y vuelo'], ['ind', 'Índices de resistencia (con la MMP de 200)'], ['ref', 'Frente a otras carreras'], ['atl', 'Una hoja por atleta']], CORTO = ['res', 'pos', 'par', 'vel', 'ref'];
const cienDe = (P, hom) => { const D = P[P.length - 1]; if (hom || D < 200 || D % 100 || D > 1000) return null; const K = []; for (let m = 100; m <= D; m += 100) { if (!P.includes(m)) return null; K.push(m); } return K; }, mitadDe = (P, hom) => { const D = P[P.length - 1]; return P.length > 1 && !hom && P.includes(D / 2) ? D / 2 : null; };
function hayEn(C0) {   // qué apartados tienen datos; si no, qué falta (lo lee también la pantalla)
  const C = soloCon(C0), V = prepara(C).filter(f => f.A.fin), Ap = prepara(C).filter(f => f.A.ap), hom = TS().esVallas(C.prueba), P = C.P, k = P.length, z = 'faltan parciales';
  return { res: 1, pos: V.length > 1 && k > 1 ? 1 : z, par: k > 1 ? 1 : z, uno: k > 2 ? 1 : z, vel: k > 1 ? 1 : z, mej: k > 3 ? 1 : z, pas: V.some(f => f.A.pas.some(ok)) ? 1 : 'faltan los pasos', per: V.some(f => ok(f.A.pv)) ? 1 : z, apo: Ap.length ? 1 : 'faltan los tiempos de contacto', ind: !hom && P[k - 1] === 400 && V.some(f => f.pb2) ? 1 : P[k - 1] === 400 && !hom ? 'falta la MMP de 200' : 0, ref: 1, atl: V.length && k > 1 ? 1 : z };
}
const fTc = s => { const t = fTs(s); return /\d"$/.test(t) ? t + '00' : t; };   // aquí los minutos justos también llevan sus centésimas
const pcn = v => pc(v).replace(' %', '\u00a0%'), dif2 = v => ok(v) ? sg(v, 2) : '—', p1 = v => n(v, 1), n3 = v => n(v, 3), lista = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + (/^h?i(?!e)/i.test(L[L.length - 1]) ? ' e ' : ' y ') + L[L.length - 1];
function colorea(L, x) {   // cada atleta, su color y su marca: los tres primeros, el de su medalla
  const Z = x.col === 'libre' ? PALL : PAL; L.forEach((f, i) => { f.hl = x.des != null && f.n === x.des; f.med = x.col !== 'libre' && f.pos > 0 && f.pos < 4; f.col = Z[i % Z.length]; f.mk = i % 4; }); return L;
}
const rangos = Q => Q.map(v => ok(v) ? Q.filter(u => ok(u) && u < v - 1e-9).length + 1 : null);
function valoraF(f, V, C) {   // el comentario de cada hoja, que se puede cambiar
  const P = C.P, D = P[P.length - 1], hom = TS().esVallas(C.prueba), A = f.A, o = [], g = V[0], mt = mitadDe(P, hom), lb = lab(A, { hom }), M = V.length > 2 ? A.tp.map((_, i) => media(V.map(q => q.A.tp[i]))) : null;
  o.push(!A.fin ? 'Sin tiempo final en esta carrera.' : V.length === 1 ? 'Hace ' + fTc(A.fin) + (A.fin < 60 ? ' s.' : '.') : f === g ? 'Gana con ' + fTc(A.fin) + (V[1] ? ', a ' + n(V[1].A.fin - A.fin, 2) + ' s de ' + V[1].c : '') + '.' : 'Acaba ' + f.pos + '.º con ' + fTc(A.fin) + ', a ' + n(A.fin - g.A.fin, 2) + ' s de ' + g.c + '.');
  const i = mt ? P.indexOf(mt) : P.length > 3 ? Math.floor((P.length - 1) / 2) : -1; if (i >= 0 && A.fin && ok(A.acu[i]) && V.length > 1) { const r = rangos(V.map(q => q.A.acu[i]))[V.indexOf(f)], d = r - f.pos; o.push('Pasa ' + r + '.º por ' + (hom ? 'la valla ' + (i + 1) : 'el ' + P[i]) + (d ? ' y ' + (d > 0 ? 'gana ' : 'pierde ') + Math.abs(d) + (Math.abs(d) === 1 ? ' puesto' : ' puestos') + ' hasta la meta.' : ' y mantiene el puesto.')); }
  if (M) { const Q = A.tp.map((t, j) => ok(t) && ok(M[j]) ? [t - M[j], j] : null).filter(Boolean).sort((a, b) => a[0] - b[0]); if (Q.length > 2) { const a = Q[0], b = Q[Q.length - 1]; if (a[0] < -0.005) o.push('Donde más saca a la media es en el ' + lb[a[1]] + ' (' + dif2(a[0]) + ' s)' + (b[0] > 0.005 ? ' y donde más cede, en el ' + lb[b[1]] + ' (' + dif2(b[0]) + ' s).' : '.')); else if (b[0] > 0.005) o.push('Donde más cede con la media es en el ' + lb[b[1]] + ' (' + dif2(b[0]) + ' s).'); } }
  const H = hom && vallasDe(A, C.prueba, C.sx); if (H && H.e) { const m = media(V.map(q => { const h = vallasDe(q.A, C.prueba, C.sx); return h && h.e ? h.e.p : null; })); o.push('Su segundo 200 es ' + masT(H.e.d) + ' el primero (' + pcn(H.e.p) + (V.length > 2 ? '; la media, ' + pcn(m) : '') + ').'); }
  if (ok(A.pv)) { const m = media(V.map(q => q.A.pv)); o.push('Del parcial más rápido al más lento cambia la velocidad un ' + pcn(A.pv) + (V.length > 2 ? ' (la media, ' + pcn(m) + ')' : '') + '.'); }
  if (f.pb && A.fin) o.push(A.fin < f.pb - 0.004 ? 'Es su mejor marca: la baja ' + n(f.pb - A.fin, 2) + ' s.' : A.fin < f.pb + 0.004 ? 'Iguala su mejor marca.' : 'Se queda a ' + n(A.fin - f.pb, 2) + ' s de su mejor marca.'); return o.join(' ');
}
function bloquesW(C, x) {
  const X = TS(), hom = X.esVallas(C.prueba), L = colorea(prepara(C), x), V = L.filter(f => f.A.fin), U_ = L, Ap = L.filter(f => f.A.ap), P = C.P, D = P[P.length - 1], A0 = (V[0] || L[0]).A, lb = lab(A0, { hom }), Hp = P.map(m => hom ? X.hNom(m) : m + ' m'), F = [], S = x.secs || {}, HY = hayEn(C), si = k => S[k] !== false && HY[k] === 1, u = V.length > 1, M = u ? promedia(V.map(f => f.A), 'Media') : null, RR = (x.refs || (x.M ? [x.M] : [])).filter(Boolean).slice(0, 3), R0 = RR[0] || null, rn = R0 ? 'Ref.' : '', K = cienDe(P, hom), mt = mitadDe(P, hom), g = V[0];
  const bar = (t, h, fmt, q) => { q = q || {}; const W_ = U_, v = W_.map(f => !q.V || q.V.includes(f) ? h(f.A, f) : null), vm = W_.map((f, i) => f.A.fin || q.V ? v[i] : null).filter(ok); return Object.assign({ t, L: W_.map((f, i) => ({ k: f.k, n: f.n, v: v[i], c: f.col, pos: f.pos, hl: f.hl })), fmt, m: vm.length > 1 ? media(vm) : null, rn, r: q.r ? R0 && q.r(R0) : null }, q.o || {}); }, una = (t, G_, o) => panelesW(Object.assign({ t, G: [G_], nc: 1, hp: 50, fmt: G_.fmt }, o || {})), hayV = g_ => g_.L.some(q => ok(q.v));
  const refDe = (M_, a, b) => { if (!M_ || !M_.tp) return null; const i = P.indexOf(b), j = a ? P.indexOf(a) : -1; let s = 0; for (let q = j + 1; q <= i; q++) { if (!ok(M_.tp[q])) return null; s += M_.tp[q]; } return i >= 0 ? s : null; };
  const chips = () => { const o = {}; U_.forEach((f, i) => { o[i] = f.col; }); return o; }, hls = U_.map(f => f.hl), notaR = RR.length ? 'Ref. = ' + R0.nom + '.' : '';
  const nmT = f => f.n.length < 25 ? f.n : f.c, sA = f => ({ k: f.k, n: f.n, c: f.col, med: f.med, mk: f.mk, hl: f.hl });   // en tablas, el nombre entero si cabe
  // tabla de una fila por atleta con la media y las referencias; en negrita, lo mejor de cada columna
  const tab = (t, get, fmt, q) => { q = q || {}; const ix = P.map((_, i) => i).filter(i => i >= (q.i0 || 0) && U_.some(f => ok(get(f.A)[i]))); if (!ix.length) return null; const R = U_.map(f => [nmT(f)].concat(ix.map(i => fmt(get(f.A)[i])))), pie = {}, mj = ix.map(i => { const Q = U_.map(f => get(f.A)[i]).filter(ok); return q.mejor && Q.length > 1 && Math.max(...Q) - Math.min(...Q) > 1e-9 ? (q.mejor > 0 ? Math.max(...Q) : Math.min(...Q)) : null; }); if (u) { R.push(['Media'].concat(ix.map(i => fmt(media(V.map(f => get(f.A)[i])))))); pie[R.length - 1] = ACE; } RR.forEach((E, k) => { const v = (q.ref || get)(E); if (v && ix.some(i => ok(v[i]))) { R.push([(RR.length > 1 ? 'Ref. ' + (k + 1) : 'Referencia')].concat(ix.map(i => fmt(v[i])))); pie[R.length - 1] = RF[k]; } });
    return tablaW({ t, cab: [''].concat(ix.map(i => q.acu ? Hp[i] : lb[i])), F: R, chip: chips(), pie, hl: hls, nota: q.nota, an: [ix.length > 8 ? 2.6 : 2.3].concat(ix.map(() => 1)), mj: (r, c) => c > 0 && r < U_.length && mj[c - 1] != null && Math.abs(get(U_[r].A)[ix[c - 1]] - mj[c - 1]) < 1e-9 }); };
  const serV = (get, med) => U_.map(f => Object.assign(sA(f), { v: get(f.A) })).concat(M && med !== 0 ? [{ k: 'Media', v: P.map((_, i) => media(V.map(f => get(f.A)[i]))), c: ACE, fin: 1, fondo: FM }] : []), serR = get => RR.map((E, k) => ({ k: RR.length > 1 ? 'Ref. ' + (k + 1) : 'Referencia', v: get(E) || [], c: RF[k], fin: 1, dash: [1.6, 0.9], fondo: FR })).filter(s => s.v.some(ok));
  if (x.val) F.push(tituloW('La carrera en breve'), parrafo(u || !V.length ? x.val : '**' + V[0].n + '**: ' + valoraF(V[0], V, C), { z: 9.8, c: NE, cb: NE, al: 1.42 }));
  RR.forEach((E, k) => F.push(Object.assign(parrafo('**' + (RR.length > 1 ? 'Referencia ' + (k + 1) : 'Referencia') + ':** ' + E.nom + (E.nc ? ' (' + (E.nc === 1 ? '1 carrera' : E.nc + ' carreras') + ', ' + E.N + (E.N === 1 ? ' marca' : ' marcas') + (E.Np && E.Np < E.N ? ', ' + E.Np + ' con parciales' : '') + ')' : '') + (ok(E.fin) ? ', media ' + fTc(E.fin) : '') + '.', { z: 8.6, c: NE, cb: RF[k] }), { junto: k < RR.length - 1 ? 1 : 0 })));

  if (si('res')) {
    const c1 = L.some(f => f.calle), c2 = V.some(f => ok(f.A.tr)), c3 = V.some(f => f.pb), c4 = V.some(f => f.sb), c5 = V.some(f => f.ant), md = h => media(V.map(h)), chip = {}, pie = {}; L.forEach((f, i) => { chip[i] = f.col; });
    const fila = f => [f.pos ? f.pos + '.º' : '—', f.n].concat(c1 ? [f.calle || '—'] : [], c2 ? [n3(f.A.tr)] : [], [f.A.fin ? fTc(f.A.fin) : 'sin tiempo', !f.A.fin ? '—' : f.A.fin - g.A.fin < 0.005 ? '—' : '+' + n(f.A.fin - g.A.fin, 2)], c5 ? [f.ant ? fTc(f.ant) : '—'] : [], c4 ? [f.sb ? fTc(f.sb) : '—'] : [], c3 ? [f.pb ? fTc(f.pb) : '—'] : []), Fi = L.map(fila);
    if (u) { Fi.push(['', 'Media'].concat(c1 ? [''] : [], c2 ? [n3(md(f => f.A.tr))] : [], [fTc(md(f => f.A.fin)), '+' + n(md(f => f.A.fin - g.A.fin), 2)], c5 ? [fTc(md(f => f.ant))] : [], c4 ? [fTc(md(f => f.sb))] : [], c3 ? [fTc(md(f => f.pb))] : [])); pie[Fi.length - 1] = ACE; }
    const cab = ['', 'Atleta'].concat(c1 ? ['Calle'] : [], c2 ? ['Reacción'] : [], ['Marca', 'Al 1.º'], c5 ? ['Ronda ant.'] : [], c4 ? ['MMT'] : [], c3 ? ['MMP'] : []);
    F.push(tituloW('Resultado'), tablaW({ t: 'Clasificación' + (c3 || c4 ? ', con la mejor marca personal (MMP) y la de la temporada (MMT) antes de la carrera' : '') + '.', cab, F: Fi, chip, pie, al: 'll' + 'c'.repeat(cab.length - 2), an: [0.7, 3.1].concat(cab.slice(2).map(() => 1)), hl: L.map(f => f.hl), mj: (r, c) => cab[c] === 'Marca' }));
    if (u) F.push(una('Tiempo final de cada atleta y media de la carrera (s).', bar('', A => A.fin, fTc, { r: E => E.fin, o: { tm: 1 } }), { nota: notaR }));
    if (c3 || c4 || c5) {
      const d = (f, k) => f[k] ? f.A.fin - f[k] : null, no = f => f.pb && f.A.fin < f.pb - 0.004 ? 'MMP' : f.pb && f.A.fin < f.pb + 0.004 ? '= MMP' : f.sb && f.A.fin < f.sb - 0.004 ? 'MMT' : f.sb && f.A.fin < f.sb + 0.004 ? '= MMT' : '', T = L.map(f => !f.A.fin ? [nmT(f), '—'].concat(c5 ? ['—'] : [], c4 ? ['—'] : [], c3 ? ['—'] : [], ['']) : [nmT(f), fTc(f.A.fin)].concat(c5 ? [dif2(d(f, 'ant'))] : [], c4 ? [dif2(d(f, 'sb'))] : [], c3 ? [dif2(d(f, 'pb'))] : [], [no(f)])), pi = {}; if (u) { T.push(['Media', fTc(md(f => f.A.fin))].concat(c5 ? [dif2(md(f => d(f, 'ant')))] : [], c4 ? [dif2(md(f => d(f, 'sb')))] : [], c3 ? [dif2(md(f => d(f, 'pb')))] : [], [''])); pi[T.length - 1] = ACE; }
      F.push(tablaW({ t: 'La marca frente a ' + lista((c5 ? ['la de la ronda anterior'] : []).concat(c4 ? ['la MMT'] : [], c3 ? ['la MMP'] : [])) + ': diferencia en segundos.', cab: ['', 'Marca'].concat(c5 ? ['Ronda anterior'] : [], c4 ? ['MMT'] : [], c3 ? ['MMP'] : [], ['Nota']), F: T, chip: chips(), pie: pi, hl: hls, nota: 'Con signo menos, más rápido que esa marca.' }));
      if (u && (c3 || c4)) F.push(parW({ t: 'Comparación de la marca con la mejor personal (MMP) y la de la temporada (MMT), en %.', na: 'MMP', nb: 'MMT', fmt: v => n(v, 2), por: 1, nota: '100 es igualarla; por encima, mejorarla.', L: L.map(f => Object.assign(sA(f), { a: f.pb && f.A.fin ? f.pb / f.A.fin * 100 : null, b: f.sb && f.A.fin ? f.sb / f.A.fin * 100 : null })) }));
    }
  }
  if (si('pos')) {
    const RK = P.map((_, i) => rangos(U_.map(f => f.A.acu[i]))), ld = P.map((_, i) => { const Q = U_.map(f => f.A.acu[i]).filter(ok); return Q.length ? Math.min(...Q) : null; }), pri = P.map((_, i) => U_.filter((f, j) => RK[i][j] === 1)), cam = [...new Set(pri.map(q => q[0] && q[0].c))].filter(Boolean), iu = P.length - 2, sube = V.map((f, j) => ok(RK[iu][j]) ? [RK[iu][j] - f.pos, f] : null).filter(q => q && q[0] > 0).sort((a, b) => b[0] - a[0]);
    F.push(tituloW('Posiciones'), textoW((cam.length === 1 ? cam[0] + ' va en cabeza en todos los puntos de paso.' : lista(cam) + ' pasan en cabeza por algún punto.') + (sube.length ? ' En el último tramo, ' + (sube.length === 1 ? sube[0][1].c + ' gana ' + sube[0][0] + (sube[0][0] === 1 ? ' puesto.' : ' puestos.') : lista(sube.map(q => q[1].c)) + ' ganan puestos.') : ' En el último tramo nadie gana puestos.')));
    F.push(posicionW({ t: 'Posición de cada atleta en cada punto de paso.', cats: Hp, S: U_.map((f, j) => Object.assign(sA(f), { v: RK.map(q => q[j]) })) }), lineasW({ t: 'Segundos de cada atleta por detrás de quien va primero en cada punto.', cats: Hp, S: U_.map(f => Object.assign(sA(f), { v: f.A.acu.map((t, i) => ok(t) ? t - ld[i] : null) })).concat([{ k: 'Media', c: ACE, fin: 1, fondo: FM, v: P.map((_, i) => ok(ld[i]) ? media(V.map(f => f.A.acu[i])) - ld[i] : null) }]), fmt: T2, cero: 1, h: 58, un: 's' }));
  }
  if (si('par')) {
    const rap = ix => { const m = new Map(); ix.forEach(([a, b]) => { const Q = V.filter(f => ok(f.A.de(a, b))); if (Q.length < 2) return; const f = Q.reduce((p, q) => q.A.de(a, b) < p.A.de(a, b) ? q : p); m.set(f, (m.get(f) || []).concat([a + '–' + b + ' (' + T2(f.A.de(a, b)) + ')'])); }); const o = [...m].map(([f, L]) => f.c + ', en el ' + lista(L)); return o.length ? 'Quién es más rápido en cada 100 m: ' + o.join('; ') + '.' : ''; }, tr = K && P.length > K.length ? K.map(b => [b - 100, b]) : null;
    F.push(tituloW('Tiempos de paso y parciales')); if (tr && u) F.push(textoW(rap(tr)));
    F.push(tab('Tiempo de paso por cada punto, desde la salida (s).', A => A.acu || null, fTc, { acu: 1, mejor: -1, ref: E => { let a = 0; return E.tp ? E.tp.map(t => ok(a) && ok(t) ? a += t : a = null) : null; }, nota: 'En negrita, el mejor de cada columna.' + (RR.length ? ' ' + RR.map((E, k) => (RR.length > 1 ? 'Ref. ' + (k + 1) : 'Referencia') + ' = ' + E.nom).join('; ') + '.' : '') }), tab('Tiempo de cada parcial (s).', A => A.tp, T2, { mejor: -1 }));
    if (mt) {
      const v2 = A => { const a = A.de(0, mt), b = A.de(mt, D); return ok(a) && ok(b) ? a / b * 100 : null; }, df = A => { const a = A.de(0, mt), b = A.de(mt, D); return ok(a) && ok(b) ? b - a : null; };
      const sm = [[0, mt], [mt, D]], fm = h => sm.map(([a, b]) => h(a, b));
      F.push(tirasW({ t: 'Parciales de ' + mt + ' m (s).', tr: ['0–' + mt + ' m', mt + '–' + D + ' m'], fmt: T2, L: U_.map(f => Object.assign(sA(f), { s: fm(f.A.de) })).concat(u ? [{ k: 'Media', media: 1, s: fm((a, b) => media(V.map(f => f.A.de(a, b)))) }] : [], RR.map((E, k) => ({ k: RR.length > 1 ? 'Ref. ' + (k + 1) : 'Referencia', ref: RF[k], s: fm((a, b) => refDe(E, a, b)) }))), tot: q => fTc(q.s[0] + q.s[1]), nota: notaR }));
      F.push(panelesW({ t: 'Cuánto cuesta la segunda mitad: segundos de más y velocidad respecto a la de la primera (%).', nc: 2, hp: 44, G: [bar('Diferencia entre mitades (s)', df, T2, { r: E => { const a = refDe(E, 0, mt), b = refDe(E, mt, D); return ok(a) && ok(b) ? b - a : null; } }), bar('Velocidad de la 2.ª mitad (% de la 1.ª)', v2, p1, { r: E => { const a = refDe(E, 0, mt), b = refDe(E, mt, D); return ok(a) && ok(b) ? a / b * 100 : null; } })] }));
    }
    if (K && K.length > 2) {
      F.push(panelesW({ t: 'Tiempo de cada atleta en cada 100 m (s).', nc: 2, hp: 43, fmt: T2, nota: notaR, G: K.map(b => bar((b - 100) + '–' + b + ' m', A => A.de(b - 100, b), T2, { r: E => refDe(E, b - 100, b) })) }));
      const rel = (h, md) => K.map(b => h(b - 100, b)), Fi = L.map(f => Object.assign(sA(f), { s: rel((a, b) => { const t = f.A.de(a, b); return ok(t) && f.A.fin ? t / f.A.fin * 100 : null; }) })), ok_ = Fi.filter(q => q.s.every(ok)); if (ok_.length) F.push(tirasW({ t: 'Cómo reparte cada uno su tiempo: parte del total en cada 100 m (%).', tr: K.map(b => (b - 100) + '–' + b + ' m'), L: Fi.concat(ok_.length > 1 ? [{ k: 'Media', media: 1, c: ACE, s: K.map((_, j) => media(ok_.map(q => q.s[j]))) }] : []), fmt: p1, mx: 100 }));
    } else if (mt && K) { const s = f => [f.A.de(0, mt), f.A.de(mt, D)]; const Fi = L.map(f => Object.assign(sA(f), { s: s(f).map(t => ok(t) && f.A.fin ? t / f.A.fin * 100 : null) })), ok_ = Fi.filter(q => q.s.every(ok)); if (ok_.length) F.push(tirasW({ t: 'Cómo reparte cada uno su tiempo entre las dos mitades (%).', tr: ['0–' + mt + ' m', mt + '–' + D + ' m'], L: Fi.concat(ok_.length > 1 ? [{ k: 'Media', media: 1, c: ACE, s: [0, 1].map(j => media(ok_.map(q => q.s[j]))) }] : []), fmt: p1, mx: 100 })); }
  }
  // 400 m vallas: los dos 200; en todas las vallas, los grupos de tres
  const VA = new Map(hom ? U_.map(f => [f, vallasDe(f.A, C.prueba, C.sx)]) : []), vR = RR.map(E => hom ? vallasDe(E, C.prueba, C.sx) : null), hv = g_ => f => { const h = VA.get(f); return h ? g_(h) : null; }, mdV = g_ => media(V.map(hv(g_))), nR = k => RR.length > 1 ? 'Ref. ' + (k + 1) : 'Referencia', s1_ = v => ok(v) ? sg(v, 1) : '—';
  const barV = (t, g_, fmt) => bar(t, (A, f) => hv(g_)(f), fmt, { o: { r: vR[0] ? g_(vR[0]) : null } });
  // una fila por atleta, la media y las referencias; J = [[dato, formato, mejor (−1 el más bajo, 1 el más alto)]]
  const tabV = (o, J) => { const T = U_.map(f => [nmT(f)].concat(J.map(([g_, fm]) => fm(hv(g_)(f))))), pie = {}, mj = J.map(([g_, , m]) => { const Q = V.map(hv(g_)).filter(ok); return m && Q.length > 1 && Math.max(...Q) - Math.min(...Q) > 1e-9 ? (m > 0 ? Math.max(...Q) : Math.min(...Q)) : null; }); if (u) { T.push(['Media'].concat(J.map(([g_, fm]) => fm(mdV(g_))))); pie[T.length - 1] = ACE; } vR.forEach((h, k) => { if (h) { T.push([nR(k)].concat(J.map(([g_, fm]) => fm(g_(h))))); pie[T.length - 1] = RF[k]; } });
    return tablaW(Object.assign({ F: T, chip: chips(), pie, hl: hls, mj: (r, c) => c > 0 && r < U_.length && mj[c - 1] != null && Math.abs(hv(J[c - 1][0])(U_[r]) - mj[c - 1]) < 1e-9 }, o)); };
  const tirV = (o, g_) => tirasW(Object.assign({ L: U_.map(f => Object.assign(sA(f), { s: hv(g_)(f) || [null] })).concat(u && V.some(hv(g_)) ? [{ k: 'Media', media: 1, c: ACE, s: o.tr.map((_, j) => mdV(h => (g_(h) || [])[j])) }] : [], o.ref ? vR.map((h, k) => h && { k: nR(k), ref: RF[k], s: g_(h) || [null] }).filter(Boolean) : []) }, o)), mas2 = v => ok(v) ? sg(v, 2) : '—';
  if (si('par') && V.some(hv(h => h.e))) {
    const Q = V.filter(hv(h => h.e)), d = f => VA.get(f).e, a = Q.reduce((p, q) => d(q).p < d(p).p ? q : p), b = Q.reduce((p, q) => d(q).p > d(p).p ? q : p), tx = f => f.c + ' (' + mas2(d(f).d) + ' s, ' + pcn(d(f).p) + ')';
    F.push(tituloW('Los dos 200'), textoW('El paso por el 200 está calculado con la velocidad de la H5 a la H6. ' + (Q.length > 1 ? 'De media, el segundo 200 es ' + masT(mdV(h => h.e && h.e.d)) + ' el primero (' + pcn(mdV(h => h.e && h.e.p)) + '). Quien menos diferencia tiene es ' + tx(a) + ', y quien más, ' + tx(b) + '.' : 'El segundo es ' + masT(d(a).d) + ' el primero (' + pcn(d(a).p) + ').')));
    F.push(tirV({ t: 'Parciales de 200 m (s).', tr: ['1.er 200', '2.º 200'], fmt: T2, tot: q => fTc(q.s[0] + q.s[1]), nota: notaR, ref: 1 }, h => h.e && [h.e.a, h.e.b]));
    F.push(panelesW({ t: 'Diferencial: cuánto más tarda cada uno en el segundo 200.', nc: 2, hp: 44, G: [barV('Diferencial (s)', h => h.e && h.e.d, mas2), barV('Diferencial (% del 1.er 200)', h => h.e && h.e.p, s1_)] }));
    F.push(tabV({ t: 'Los dos 200, en números.', cab: ['', '1.er 200 (s)', '2.º 200 (s)', 'Diferencial', '', ''], cab2: ['', '', '', 'Segundos', '% del 1.er 200', '% de la marca'], an: [2.2, 1, 1, 1, 1.1, 1.1], nota: 'En negrita, el mejor de cada columna.' }, [[h => h.e && h.e.a, T2, -1], [h => h.e && h.e.b, T2, -1], [h => h.e && h.e.d, mas2, -1], [h => h.e && h.e.p, s1_, -1], [h => h.e && h.e.pm, s1_, -1]]));
  }
  if (si('par') && V.some(hv(h => ok(h.tot) || ok(h.cv[1]) || ok(h.cv[2])))) {
    const B_ = (i, k) => h => h.B[i] && h.B[i][k], ra = GR3N.map((t, i) => { const Q = V.filter(f => ok(hv(B_(i, 't'))(f))); if (Q.length < 2) return null; const b = Math.min(...Q.map(hv(B_(i, 't')))); return [lista(Q.filter(f => hv(B_(i, 't'))(f) - b < 0.005).map(f => f.c)), t + ' (' + T2(b) + ')']; }).filter(Boolean), m = new Map(); ra.forEach(([f, t]) => m.set(f, (m.get(f) || []).concat(t))); const c2 = mdV(h => h.cv[1]), c3 = mdV(h => h.cv[2]);
    F.push(tituloW('De tres en tres vallas'), textoW((m.size ? 'Quién es más rápido en cada grupo: ' + [...m].map(([k, T]) => k + ', en ' + lista(T)).join('; ') + '. ' : '') + (ok(c2) && ok(c3) ? (u ? 'De media, la' : 'La') + ' velocidad ' + dosCamb(c2, c3).replace(/ %/g, '\u00a0%') + '.' : '')));
    F.push(panelesW({ t: 'Tiempo de cada atleta en cada grupo de tres vallas (s) y velocidad que pierde del primero al último (%).', nc: 2, hp: 43, nota: notaR, G: GR3N.map((t, i) => barV(t, B_(i, 't'), T2)).concat([barV('Velocidad: del 1.er grupo al 3.º (%)', h => h.tot, s1_)]) }));
    F.push(tabV({ t: 'Los tres grupos, en números. El cambio, frente al grupo anterior.', cab: ['', 'Intervalo medio (s)', '', '', 'Velocidad (m/s)', '', '', 'Cambio de velocidad (%)', '', ''], cab2: [''].concat(GR3N, GR3N, ['2.º', '3.er', '1.º al 3.º']), an: [2.3, 1, 1, 1, 1, 1, 1, 0.95, 0.95, 1.1], nota: 'Intervalo medio: lo que tarda de una valla a la siguiente. En negrita, el mejor de cada columna.' }, [0, 1, 2].map(i => [B_(i, 'm'), T2, -1]).concat([0, 1, 2].map(i => [B_(i, 'v'), T2, 1]), [[h => h.cv[1], s1_, 1], [h => h.cv[2], s1_, 1], [h => h.tot, s1_, 1]])));
    const pt = h => { const s = [h.sal].concat(h.B.map(b => b && b.t), h.fin), t = s.every(ok) ? s.reduce((a, b) => a + b, 0) : null; return t ? s.map(v => v / t * 100) : null; }; F.push(tirV({ t: 'Cómo reparte cada uno su tiempo: parte del total en cada tramo (%).', tr: ['Salida–H1'].concat(GR3N, ['H10–Meta']), fmt: p1, mx: 100, ref: 1 }, pt));
  }
  if (u && si('uno') && !(K && K.length === P.length)) {
    F.push(tituloW('Cada parcial, uno a uno'), textoW('La línea roja es la media de la carrera en ese parcial' + (R0 ? '; la azul a trazos, la referencia.' : '.')));
    if (!hom && P.every((m, i) => m === 50 * (i + 1)) && D >= 300) { const Q = []; for (let b = 150; b <= D - 50; b += 100) Q.push(b); F.push(panelesW({ t: 'Tramos de 100 m a caballo entre recta y curva (s).', nc: Q.length > 3 ? 2 : Q.length, hp: 43, fmt: T2, G: Q.map(b => bar((b - 100) + '–' + b + ' m', A => A.de(b - 100, b), T2, { r: E => refDe(E, b - 100, b) })) })); }
    const G_ = lb.map((t, i) => bar(t + (hom ? '' : ' m'), A => A.tp[i], T2, { r: E => E.tp && E.tp[i] })).filter(hayV); const de = G_.length > 8 ? 4 : 8; for (let i = 0; i < G_.length; i += de) F.push(panelesW({ t: 'Tiempo de cada atleta en cada parcial (s)' + (i ? ' (continuación)' : '') + '.', nc: 2, hp: 41, fmt: T2, G: G_.slice(i, i + de), nota: i ? '' : notaR }));
    F.push(tab('Parte del tiempo total que gasta cada uno en cada parcial (%).', A => A.pct || null, p1, { ref: E => E.pct }));
  }
  if (si('vel')) {
    let b = null; V.forEach(f => f.A.v.forEach((v, i) => { if (ok(v) && (!b || v > b[0])) b = [v, f, i]; })); const im = M ? M.v.reduce((a, v, i) => ok(v) && (a < 0 || v > M.v[a]) ? i : a, -1) : -1;
    F.push(tituloW('Velocidad'), textoW(b ? 'La velocidad más alta es de ' + b[1].c + ': ' + T2(b[0]) + ' m/s en el ' + lb[b[2]] + '.' + (im >= 0 ? ' De media, el parcial más rápido es el ' + lb[im] + ' (' + T2(M.v[im]) + ' m/s).' : '') : ''), lineasW({ t: 'Velocidad de cada atleta en cada parcial (m/s).', cats: lb, S: serV(A => A.v).concat(serR(E => E.v)), fmt: T2, mejor: 1, h: 72, un: 'm/s' }));
    if (P.length > 2) F.push(tab('Cambio de velocidad respecto al parcial anterior (%).', A => A.cv, v => ok(v) ? sg(v, 1) : '—', { i0: 2, mejor: 1, nota: 'En negativo, pierde velocidad. Desde el tercer parcial: del primero al segundo se sale de tacos.' }));
  }
  if (si('mej')) {
    // sin contar el primero, que lleva la salida
    const mp = tr => A => { if (!A.fin) return null; const Q = tr.map(([a, b]) => [A.de(a, b), a, b]).filter(q => ok(q[0])); if (Q.length < 2) return null; const m = Q.reduce((p, q) => q[0] < p[0] ? q : p), z = Q.reduce((p, q) => q[0] > p[0] ? q : p); return { m, z, d: (z[0] / m[0] - 1) * 100 }; }, igual = P.every((m, i) => Math.abs(m - P[0] * (i + 1)) < 0.01), vp = hom && X.VALLAS_P[C.prueba] && X.VALLAS_P[C.prueba].length === 11 ? X.VALLAS_P[C.prueba] : null, dn = r => vp ? X.hNom(r[1]) + '–' + X.hNom(r[2]) : r[1] + '–' + r[2], e1 = vp ? vp.slice(1, 10).map((m, i) => [vp[i], m]) : igual && !hom ? P.slice(1).map((m, i) => [P[i], m]) : null, e2 = vp ? GR3.map(([a, b]) => [vp[a - 1], vp[b - 1]]) : K && K.length > 2 && P.length > K.length ? K.slice(1).map(b => [b - 100, b]) : null, mi = mt && K ? A => { const a = A.de(0, mt), b = A.de(mt, D); return ok(a) && ok(b) ? { m: a < b ? [a, 0, mt] : [b, mt, D], z: a < b ? [b, mt, D] : [a, 0, mt], d: (Math.max(a, b) / Math.min(a, b) - 1) * 100 } : null; } : null;
    const Q = [[e1 && mp(e1), e1 ? vp ? 'De valla a valla' : 'Parciales de ' + P[0] + ' m' : ''], [e2 && mp(e2), vp ? 'Grupos de tres vallas' : 'Parciales de 100 m'], [mi, 'Las dos mitades']].filter(q => q[0] && V.some(f => q[0](f.A))); if (Q.length) {
      F.push(tituloW('El mejor parcial frente al peor'), textoW('Cuánto más tarda cada uno en su peor parcial que en el mejor. Cuanto más bajo, más regular.'), panelesW({ t: 'Diferencia entre el mejor y el peor parcial (%).', nc: 2, hp: 44, fmt: p1, G: Q.map(([h, t]) => bar(t, A => { const r = h(A); return r && r.d; }, p1)).concat(e2 && mi ? [bar('Diferencia entre las de 100 y las mitades', A => { const a = mp(e2)(A), b = mi(A); return a && b ? a.d - b.d : null; }, p1)] : []), nota: vp ? 'De la H1 a la H10: no cuentan la salida ni el final.' : e1 || e2 ? 'En los parciales no cuenta el primero, que lleva la salida.' : '' }));
      const T = L.map(f => [Q.length > 2 ? f.k : nmT(f)].concat(...Q.map(([h]) => { const r = h(f.A); return r ? [T2(r.m[0]) + ' (' + dn(r.m) + ')', T2(r.z[0]) + ' (' + dn(r.z) + ')', '+' + p1(r.d) + ' %'] : ['—', '—', '—']; }))); if (Q.length < 3 || V.length) F.push(tablaW({ t: 'Mejor y peor parcial de cada atleta (s) y dónde.', cab: [''].concat(...Q.map(([, t]) => [t.replace('Parciales de ', ''), '', ''])), cab2: [''].concat(...Q.map(() => ['Mejor', 'Peor', 'Dif.'])), F: T, chip: chips(), hl: hls, z: Q.length > 2 ? 6.7 : 8, an: [Q.length > 2 ? 2.2 : 1.9].concat(...Q.map(() => [1.5, 1.5, 0.95])) }));
    }
  }
  if (si('pas')) {
    if (hom) F.push(tituloW('Pasos entre vallas'), tab('Pasos en cada tramo.', A => A.pas, v => n(v, v % 1 ? 1 : 0))); else {
      const KK = K && K.length > 1 ? K : P, W_ = V.map(f => { const q = filaC(f, P); return K && K.length > 1 ? analiza(enP(q, KK), KK) : f.A; }), ix = V.map((_, i) => i), con = ix.filter(i => W_[i].npas), t_ = i => (i ? KK[i - 1] : 0) + '–' + KK[i], alt = V.filter(f => f.alt).length > 1, idx = new Map(V.map((f, i) => [f, i])), pp = (t, h, fmt) => bar(t, (A, f) => h(W_[idx.get(f)], f), fmt, { V });
      const Lm = con.length > 1 ? con.reduce((a, b) => W_[b].npas < W_[a].npas ? b : a) : -1; F.push(tituloW('Pasos: cuántos, cómo de largos y a qué frecuencia'), textoW(Lm >= 0 ? 'Quien menos pasos da es ' + V[Lm].c + ' (' + p1(W_[Lm].npas) + '); la media es ' + p1(media(con.map(i => W_[i].npas))) + '. Velocidad = longitud de paso × frecuencia.' : 'Velocidad = longitud de paso × frecuencia.'));
      if (con.length) F.push(tirasW({ t: 'Pasos completados en cada ' + (K && K.length > 1 ? '100 m' : 'parcial') + ' y en toda la carrera.', tr: KK.map((_, i) => t_(i) + ' m'), L: L.map(f => Object.assign(sA(f), { s: con.includes(idx.get(f)) ? W_[idx.get(f)].pas : [null] })).concat(con.length > 1 ? [{ k: 'Media', media: 1, c: ACE, s: KK.map((_, j) => media(con.map(i => W_[i].pas[j]))) }] : []), fmt: v => n(v, Math.abs(v % 1) > 0.04 ? 1 : 0), tot: q => p1(q.s.reduce((a, b) => a + b, 0)) }));
      if (con.length) F.push(panelesW({ t: 'Longitud y frecuencia medias de toda la carrera.', nc: 2, hp: 46, G: [bar('Longitud de paso (m)', A => A.lonm, T2, { r: E => E.lonm }), bar('Frecuencia (pasos/s)', A => A.frem, T2, { r: E => E.frem })] }));
      if (KK.length <= 8) F.push(panelesW({ t: 'Longitud de paso (m)' + (alt ? ' y longitud respecto a la estatura (veces su altura)' : ' y frecuencia (pasos/s)') + ' en cada ' + (K && K.length > 1 ? '100 m' : 'parcial') + '.', nc: 2, hp: 42, fmt: T2, G: [].concat(...KK.map((_, i) => [pp(t_(i) + ' m · longitud', A => A.lon[i], T2), alt ? pp(t_(i) + ' m · longitud ÷ estatura', (A, f) => f.alt && ok(A.lon[i]) ? A.lon[i] / f.alt * 100 : null, T2) : pp(t_(i) + ' m · frecuencia', A => A.fre[i], T2)])) }));
      if (alt && KK.length <= 8) F.push(panelesW({ t: 'Frecuencia de paso en cada ' + (K && K.length > 1 ? '100 m' : 'parcial') + ' (pasos/s).', nc: 2, hp: 42, fmt: T2, G: KK.map((_, i) => pp(t_(i) + ' m', A => A.fre[i], T2)) }));
      if (P.length > 2 && !(K && K.length === P.length)) { F.push(lineasW({ t: 'Longitud de paso en cada parcial (m).', cats: lb, S: serV(A => A.lon).concat(serR(E => E.lon)), fmt: T2, mejor: 1, h: 56, un: 'm' }), lineasW({ t: 'Frecuencia de paso en cada parcial (pasos/s).', cats: lb, S: serV(A => A.fre).concat(serR(E => E.fre)), fmt: T2, mejor: 1, h: 56, un: 'pasos/s' }));
        const acu = k => A => { let s = 0; return A.pas.map((v, i) => { s = s == null || !ok(v) ? null : s + v; return s ? (k ? s / A.acu[i] : P[i] / s) : null; }); }; if (V.some(f => f.A.pas.some(ok) && ok(f.A.pas[0]))) F.push(tab('Longitud de paso media desde la salida hasta cada punto (m).', acu(0), T2, { acu: 1, mejor: 1, ref: () => null }), tab('Frecuencia media desde la salida hasta cada punto (pasos/s).', acu(1), T2, { acu: 1, mejor: 1, ref: () => null })); }
    }
  }
  if (si('per')) {
    const pl = V.some(f => ok(f.A.pl)) && !hom, Q = V.filter(f => ok(f.A.pv)), s1 = v => ok(v) ? sg(v, 1) : '—', a = Q.length > 1 && Q.reduce((p, q) => q.A.pv > p.A.pv ? q : p), Lg = pl ? V.filter(f => ok(f.A.pl) && f.A.pl < f.A.pf).length : 0, nl = V.filter(f => ok(f.A.pl)).length;
    F.push(tituloW('Cuánta velocidad se pierde'), textoW('Cambio del parcial más rápido al más lento que viene después.' + (a ? ' Quien mejor aguanta es ' + a.c + ' (' + pcn(a.A.pv) + ').' : '') + (pl && nl ? ' ' + (Lg === nl ? 'Todos pierden más por acortar el paso que por bajar la frecuencia.' : Lg ? (Lg === 1 ? 'Solo una persona de ' + nl + ' pierde' : Lg + ' de ' + nl + ' pierden') + ' más por acortar el paso que por bajar la frecuencia.' : 'A todos se les va más por la frecuencia que por la longitud.') : '')));
    if (!pl) F.push(una('Pérdida de velocidad (%).', bar('', A => A.pv, s1, { r: E => E.pv }))); else F.push(panelesW({ t: 'Cuánto cambian la velocidad, la longitud y la frecuencia (%).', nc: 2, hp: 45, fmt: s1, nota: 'La última resta las dos primeras: cerca de cero, casi toda la velocidad se pierde por la longitud.', G: [bar('Velocidad', A => A.pv, s1, { r: E => E.pv }), bar('Longitud de paso', A => A.pl, s1, { r: E => E.pl }), bar('Frecuencia de paso', A => A.pf, s1, { r: E => E.pf }), bar('Velocidad menos longitud', A => ok(A.pv) && ok(A.pl) ? A.pv - A.pl : null, s1)] }));
    const tr = (A, i) => ok(i) ? lb[i] + ' (' + T2(A.T[i].v) + ')' : '—', cab = ['', 'Más rápido (m/s)', 'Más lento (m/s)', 'Velocidad'].concat(pl ? ['Longitud', 'Frecuencia'] : []), fi = (k, A) => [k, A === M || RR.includes(A) ? '' : tr(A, A.im), A === M || RR.includes(A) ? '' : tr(A, A.ip), pc(A.pv)].concat(pl ? [pc(A.pl), pc(A.pf)] : []), T = L.map(f => f.A.acu.some(ok) ? fi(nmT(f), f.A) : [nmT(f)].concat(cab.slice(1).map(() => '—'))), pi = {}; if (M) { T.push(fi('Media', M)); pi[T.length - 1] = ACE; } RR.forEach((E, k) => { if (ok(E.pv)) { T.push(fi(RR.length > 1 ? 'Ref. ' + (k + 1) : 'Referencia', E)); pi[T.length - 1] = RF[k]; } });
    F.push(tablaW({ t: 'De qué parcial a qué parcial y cuánto cambia.', cab, F: T, chip: chips(), pie: pi, hl: hls, an: [2, 1.8, 1.8, 1.1].concat(pl ? [1.1, 1.2] : []) }));
  }
  const fz = (c, v) => c && v ? (c + v) / c : null;
  if (si('apo')) {
    const m3 = promedia(Ap.map(f => f.A), 'Media').ap || {}, uA = Ap.length > 1, B = (t, h, fmt) => bar(t, A => h(A.ap), fmt, { V: Ap }), D2 = (t, a, b, fmt, o) => parW(Object.assign({ t, na: 'sin fatiga', nb: 'con fatiga', fmt, h: 54, L: L.map(f => Object.assign(sA(f), { a: f.A.ap ? f.A.ap[a] : null, b: f.A.ap ? f.A.ap[b] : null })) }, o || {}));
    F.push(tituloW('Contacto y vuelo'), textoW('Sin fatiga, en la contrarrecta; con fatiga, en la recta final. Es la media de las dos piernas.'), D2('Índice de Kuznetsov (vuelo ÷ contacto).', 'k1', 'k2', T2), D2('Tiempo de contacto (s).', 'c1', 'c2', n3), D2('Tiempo de vuelo (s).', 'v1', 'v2', n3));
    if (uA) F.push(panelesW({ t: 'Fuerza media de apoyo (en pesos del cuerpo).', nc: 2, hp: 43, fmt: T2, G: [B('Sin fatiga', a => fz(a.c1, a.v1), T2), B('Con fatiga', a => fz(a.c2, a.v2), T2)] }));
    const fi = (k, a) => [k, n3(a.c1), n3(a.c2), pc(a.dc), n3(a.v1), n3(a.v2), pc(a.dv), T2(a.k1), T2(a.k2)], T = L.map(f => f.A.ap ? fi(nmT(f), f.A.ap) : [nmT(f)].concat(Array(8).fill('—'))), pi = {}, ch = chips(); if (uA) { T.push(fi('Media', m3)); pi[T.length - 1] = ACE; } RR.forEach((E, k) => { if (E.ap) { T.push(fi(RR.length > 1 ? 'Ref. ' + (k + 1) : 'Referencia', E.ap)); pi[T.length - 1] = RF[k]; } });
    F.push(tablaW({ t: 'Contacto, vuelo (s) e índice de Kuznetsov, y cuánto cambian con la fatiga.', cab: ['', 'Contacto', '', '', 'Vuelo', '', '', 'Kuznetsov', ''], cab2: ['', 'Sin', 'Con', 'Cambio', 'Sin', 'Con', 'Cambio', 'Sin', 'Con'], F: T, chip: ch, pie: pi, hl: hls, an: [2.1, 1, 1, 1.15, 1, 1, 1.15, 1, 1] }));
  }
  if (si('ind')) {
    const s2 = A => A.de(0, 200), Q = V.filter(f => f.pb2); F.push(tituloW('Índices de resistencia'), textoW('El **índice de resistencia a la velocidad** es la marca de 400 dividida entre la MMP de 200: cuanto más bajo, más aguanta su velocidad. La **reserva de velocidad** es cuánto más lento pasa el 200 que su MMP: con poca, sale muy cerca de su tope.'));
    F.push(panelesW({ t: 'Índice de resistencia a la velocidad y reserva de velocidad (s).', nc: 2, hp: 45, G: [bar('Marca de 400 ÷ MMP de 200', (A, f) => f.pb2 && A.fin ? A.fin / f.pb2 : null, n3), bar('Paso por el 200 − MMP de 200 (s)', (A, f) => f.pb2 && ok(s2(A)) ? s2(A) - f.pb2 : null, T2)] }));
    const fi = (k, a, b, c, d) => [k, T2(a), T2(b), n3(c), ok(d) ? T2(d) : '—'], T = L.map(f => fi(nmT(f), f.pb2, s2(f.A), f.pb2 && f.A.fin ? f.A.fin / f.pb2 : null, f.pb2 && ok(s2(f.A)) ? s2(f.A) - f.pb2 : null)), pi = {}; if (Q.length > 1) { T.push(fi('Media', media(Q.map(f => f.pb2)), media(Q.map(f => s2(f.A))), media(Q.map(f => f.A.fin / f.pb2)), media(Q.map(f => ok(s2(f.A)) ? s2(f.A) - f.pb2 : null)))); pi[T.length - 1] = ACE; } const ch = chips();
    F.push(tablaW({ t: 'Los índices, en números.', cab: ['', 'MMP de 200', 'Paso por el 200', 'Índice', 'Reserva (s)'], F: T, chip: ch, pie: pi, hl: hls, nota: 'En el informe del Mundial de Londres 2017 se da 2,157 como frontera: por encima, perfil más de velocidad; por debajo, más de resistencia.' }));
  }
  if (si('ref') && RR.length) {
    const fm = media(V.map(f => f.A.fin)); F.push(tituloW('Frente a otras carreras'), textoW(RR.filter(E => ok(E.fin) && !E.af).map(E => { const d = fm - E.fin; return 'La media de esta carrera (' + fTc(fm) + ') es ' + (Math.abs(d) < 0.005 ? 'igual que' : n(Math.abs(d), 2) + ' s ' + (d < 0 ? 'más rápida que' : 'más lenta que')) + ' la de ' + E.nom + ' (' + fTc(E.fin) + ').'; }).join(' ') || 'La referencia reparte el mismo tiempo final como lo hace su franja de marca.'));
    if (P.length > 1 && RR.some(E => E.v.some(ok))) { F.push(lineasW({ t: 'Velocidad: quien gana, la media de la carrera y las referencias (m/s).', cats: lb, S: [Object.assign(sA(g), { v: g.A.v })].concat(M ? [{ k: 'Media de la carrera', v: M.v, c: ACE, fin: 1, fondo: FM }] : [], RR.map((E, k) => ({ k: E.nom.length <= 20 ? E.nom : RR.length > 1 ? 'Referencia ' + (k + 1) : 'Referencia', v: E.v, c: RF[k], fin: 1, dash: [1.6, 0.9], fondo: FR }))), fmt: T2, h: 60, un: 'm/s' }));
      const T = RR.filter(E => E.tp.some(ok)).map(E => [E.nom].concat(P.map((_, i) => M && ok(E.tp[i]) ? dif2(M.tp[i] - E.tp[i]) : '—'))); if (T.length && M) F.push(tablaW({ t: 'La media de esta carrera menos la de cada referencia, en cada parcial (s).', cab: ['Frente a'].concat(lb), F: T, z: 7.6, an: [3.6].concat(P.map(() => 1)), nota: 'Con signo menos, esta carrera fue más rápida en ese parcial.' })); }
    if (vR.some(Boolean) && V.some(hv(h => h))) { const e2 = V.some(hv(h => h.e)), J = (e2 ? [[h => h.e && h.e.a, T2], [h => h.e && h.e.b, T2], [h => h.e && h.e.d, mas2], [h => h.e && h.e.p, s1_]] : []).concat([0, 1, 2].map(i => [h => h.B[i] && h.B[i].t, T2]), [[h => h.tot, s1_]]), T = [['Esta carrera'].concat(J.map(([g_, fm]) => fm(mdV(g_))))].concat(RR.map((E, k) => vR[k] && [E.nom].concat(J.map(([g_, fm]) => fm(g_(vR[k]))))).filter(Boolean));
      F.push(tablaW({ t: (e2 ? 'Los dos 200 y los' : 'Los') + ' grupos de tres vallas: la media de esta carrera y la de cada referencia.', cab: [''].concat(e2 ? ['Los dos 200 (s)', '', 'Diferencial', ''] : [], ['Grupos de tres vallas (s)', '', '', 'Velocidad']), cab2: [''].concat(e2 ? ['1.º', '2.º', 'Segundos', '%'] : [], GR3N, ['1.º al 3.º (%)']), F: T, z: 7.6, an: [3.4].concat(e2 ? [1, 1, 1.1, 0.9] : [], [1, 1, 1, 1.4]) })); }
    const Pu = RR.filter(E => E.pue && E.pue.length), k = Math.min(9, Math.max(V.length, ...Pu.map(E => E.pue.length))); if (Pu.length && k > 1) F.push(tablaW({ t: 'Marca media de cada puesto: qué ha hecho falta para acabar en cada uno (s).', cab: [''].concat(Array.from({ length: k }, (_, i) => (i + 1) + '.º')), F: [['Esta carrera'].concat(Array.from({ length: k }, (_, i) => V[i] ? fTc(V[i].A.fin) : '—'))].concat(Pu.map(E => [E.nom].concat(Array.from({ length: k }, (_, i) => fTc(E.pue[i]))))), z: 7.6, an: [3.6].concat(Array(k).fill(1)) }));
  }
  if (u && si('atl')) {
    const h_ = x.hojas || 'todos', E = L.filter(f => f.A.fin || f.A.acu.some(ok) || f.A.ap).filter((f, i) => f.hl || (h_ === 'todos' ? true : h_ === 'no' ? false : Array.isArray(h_) ? h_.includes(f.n) : i < 3)); E.forEach(f => { const B = hojaAtl(f).filter(Boolean); B.forEach((b, i) => { if (i < B.length - 1) b.gap = 3; }); F.push(...B); });
  }
  function hojaAtl(f) {
    const A = f.A, o = [], riv = V.filter((q, i) => q !== f && i < 3).slice(0, 2).concat(V.length === 1 ? [] : []).filter((q, i, B) => f.pos <= 3 || i === 0 || q === V[2]), R2 = f.pos > 3 ? [V[0], V[2]].filter(Boolean) : riv, J = V.includes(f) ? V : V.concat(f), rk = k => P.map((_, i) => rangos(J.map(q => q.A[k][i]))[J.indexOf(f)]), md = k => P.map((_, i) => media(V.map(q => q.A[k][i]))), rest = (a, b) => a.map((v, i) => ok(v) && ok(b[i]) ? dif2(v - b[i]) : '—'), nm = q => q.pos + '.º, ' + q.c;
    const ex = [f.calle && 'Calle ' + f.calle, ok(A.tr) && 'Reacción ' + n3(A.tr) + ' s', f.pb && 'MMP ' + fTc(f.pb), f.sb && 'MMT ' + fTc(f.sb), f.ant && 'Ronda anterior ' + fTc(f.ant), f.pb2 && 'MMP de 200 ' + fTc(f.pb2), f.alt && 'Estatura ' + n(f.alt) + ' cm'].filter(Boolean).join('   ·   '), cb = f.col, cl = sobre(cb);
    o.push({ h: ex ? 17.6 : 13, salto: 1, dib: (p, x0, y, w) => { p.rect(x0, y, w, 12, cb); p.borde(x0, y, w, 12, NE, 0.2); p.tx(f.pos ? f.pos + '.º' : '—', x0 + 4, y + 8.6, { z: 20, f: 'c', c: cl }); const a = p.tx(A.fin ? fTc(A.fin) : 'sin tiempo', x0 + w - 4, y + 8.6, { z: 20, f: 'c', c: cl, a: 'r' }); p.tx(f.n, x0 + 17, y + 8.3, { z: 14, f: 's', c: cl, max: w - a - 26 }); if (ex) p.tx(ex, x0 + w / 2, y + 16.6, { a: 'c', z: 9, c: NE, max: w }); } });
    const com = (x.com && x.com[f.n] != null ? x.com[f.n] : valoraF(f, V, C)).trim(); if (com) o.push(parrafo(com, { z: 9.6, c: NE, cb: NE }));
    const hay = A.acu.some(ok), hh = A.ap && P.length > 6 ? 4.25 : 4.8;
    const fil = (k, nom, fmt) => { const T = [[nom].concat(A[k].map(fmt))]; if (u) { T.push(['Puesto'].concat(rk(k).map(v => ok(v) ? v + '.º' : '—'))); R2.forEach(q => T.push(['Frente al ' + nm(q)].concat(rest(A[k], q.A[k])))); if (V.length > 2) T.push(['Frente a la media'].concat(rest(A[k], md(k)))); } if (R0 && R0.tp && R0.tp.every(ok)) { let a = 0; T.push(['Frente a la referencia'].concat(rest(A[k], k === 'tp' ? R0.tp : R0.tp.map(t => a += t)))); } return T; }, chR = T => { const c = {}; R2.forEach((q, i) => { c[2 + i] = q.col; }); c[0] = cb; return c; };
    const T1 = fil('acu', 'Tiempo (s)', fTc), T2_ = fil('tp', 'Parcial (s)', T2); if (hom && A.pas.some(ok)) T2_.push(['Pasos'].concat(A.pas.map(v => n(v, v % 1 ? 1 : 0))));
    if (hay) o.push(tablaW({ t: f.c + ': tiempos de paso, puesto y diferencia con los demás (s).', cab: [''].concat(Hp), F: T1, chip: chR(T1), hf: hh, an: [3].concat(P.map(() => 1)), z: P.length > 8 ? 7.4 : 8.2, mj: r => r === 0 }), tablaW({ t: f.c + ': cada parcial' + (hom && A.pas.some(ok) ? ' y sus pasos.' : '.'), cab: [''].concat(lb), F: T2_, chip: chR(T2_), hf: hh, an: [3].concat(P.map(() => 1)), z: P.length > 8 ? 7.4 : 8.2, mj: r => r === 0, nota: 'Con signo menos, más rápido que la otra persona o que la media.' }));
    const hA = VA.get(f); if (hA && hay) { const e2 = !!hA.e, J = (e2 ? [[h => h.e && h.e.a, T2, dif2], [h => h.e && h.e.b, T2, dif2], [h => h.e && h.e.d, mas2, dif2], [h => h.e && h.e.p, s1_, s1_]] : []).concat([0, 1, 2].map(i => [h => h.B[i] && h.B[i].t, T2, dif2]), [[h => h.cv[1], s1_, s1_], [h => h.cv[2], s1_, s1_]]), g3 = J.length - 2, T = [[f.k].concat(J.map(([g_, fm]) => fm(g_(hA))))], fr = (t, h_) => T.push([t].concat(J.map(([g_, , fd]) => { const a = g_(hA), b = h_(g_); return ok(a) && ok(b) ? fd(a - b) : '—'; })));
      if (u) T.push(['Puesto'].concat(J.map(([g_], j) => { const Q = (V.includes(f) ? V : V.concat(f)), r = rangos(Q.map(q => { const v = hv(g_)(q); return ok(v) ? (j >= g3 ? -v : v) : null; }))[Q.indexOf(f)]; return ok(r) ? r + '.º' : '—'; }))); if (R2[0]) fr('Frente al ' + nm(R2[0]), g_ => hv(g_)(R2[0])); if (V.length > 2) fr('Frente a la media', mdV); if (vR[0]) fr('Frente a la referencia', g_ => g_(vR[0]));
      o.push(tablaW({ t: f.c + ': ' + (e2 ? 'los dos 200 y los' : 'los') + ' grupos de tres vallas.', cab: [''].concat(e2 ? ['Los dos 200 (s)', '', 'Diferencial', ''] : [], ['Grupos de tres vallas (s)', '', '', 'Velocidad (%)', '']), cab2: [''].concat(e2 ? ['1.º', '2.º', 'Segundos', '%'] : [], GR3N, ['2.º grupo', '3.er grupo']), F: T, chip: Object.assign({ 0: cb }, R2[0] ? { 2: R2[0].col } : {}), hf: hh, an: [3].concat(e2 ? [1, 1, 1.1, 0.9] : [], [1, 1, 1, 1.1, 1.1]), z: 7.6, mj: r => r === 0, nota: e2 ? 'El paso por el 200 está calculado. La velocidad, frente al grupo anterior.' : 'La velocidad, frente al grupo anterior.' })); }
    const rv = R2[0], mA_ = md('acu'), ds = q => q.A.acu.map((t, i) => ok(t) && ok(mA_[i]) ? t - mA_[i] : null); if (hA && hay && A.ap) { /* con los apoyos no cabe en la hoja, y son los números de «Frente a la media» */ } else if (V.length > 2 && hay) { const tp_ = md('tp'), bs = (t, cs, h) => ({ t, fmt: dif2, L: cs.map((k, i) => ({ k, v: h(i), c: cb })) }); o.push(panelesW({ t: 'Segundos ganados (−) o perdidos (+) frente a la media de la carrera.', nc: 2, hp: 34, G: [bs('En cada punto de paso', Hp, i => ds(f)[i]), bs('En cada parcial', lb, i => ok(A.tp[i]) && ok(tp_[i]) ? A.tp[i] - tp_[i] : null)] })); } else if (hay) o.push(lineasW({ t: 'Velocidad de ' + f.c + (rv ? ', de ' + rv.c : '') + (M ? ' y media de la carrera' : '') + ' (m/s).', cats: lb, S: [Object.assign(sA(f), { v: A.v, hl: 0 })].concat(rv ? [Object.assign(sA(rv), { v: rv.A.v, dash: [2.6, 1.1] })] : [], V.length > 2 ? [{ k: 'Media', v: M.v, c: ACE, fin: 1, fondo: FM }] : [], R0 && R0.v && R0.v.some(ok) ? [{ k: 'Referencia', v: R0.v, c: RF[0], fin: 1, dash: [1.6, 0.9], fondo: FR }] : []), fmt: T2, h: 44, un: 'm/s' }));
    if (A.pas.some(ok) && !hom) { const T = [['Pasos'].concat(A.pas.map(v => n(v, v % 1 ? 1 : 0)))]; if (!hom) { T.push(['Longitud de paso (m)'].concat(A.lon.map(T2))); if (V.length > 2) T.push(['Longitud, media de la carrera'].concat(md('lon').map(T2))); if (f.alt) T.push(['Longitud ÷ estatura'].concat(A.lon.map(v => ok(v) ? T2(v / f.alt * 100) : '—'))); T.push(['Frecuencia (pasos/s)'].concat(A.fre.map(T2))); if (V.length > 2) T.push(['Frecuencia, media de la carrera'].concat(md('fre').map(T2))); } o.push(tablaW({ t: f.c + ': pasos' + (hom ? ' entre vallas.' : ', longitud y frecuencia.'), cab: [''].concat(lb), F: T, hf: hh, an: [3].concat(P.map(() => 1)), z: P.length > 8 ? 7.4 : 8.2 })); }
    const a = A.ap; if (a) { const q = (c, v) => a[c] && a[v] ? [a[c], a[v]] : null, LL = [['Izquierda', 'i'], ['Derecha', 'd']].map(([k, s]) => ({ k, c: cb, a: q('c1' + s, 'v1' + s), b: q('c2' + s, 'v2' + s) })).filter(z => z.a || z.b); const dosP = LL.length === 2; const mA = Ap.length > 2 ? promedia(Ap.map(z => z.A), '').ap : null;
      const pierna = (a, s) => { const c1 = a['c1' + s], v1 = a['v1' + s], c2 = a['c2' + s], v2 = a['v2' + s], cam = (x, y) => x && y ? (y / x - 1) * 100 : null; return { c1, v1, c2, v2, dc: cam(c1, c2), dv: cam(v1, v2), k1: c1 && v1 ? v1 / c1 : null, k2: c2 && v2 ? v2 / c2 : null }; }, fA = (k, a) => [k, n3(a.c1), n3(a.c2), pc(a.dc), n3(a.v1), n3(a.v2), pc(a.dv), T2(a.k1), T2(a.k2), T2(fz(a.c1, a.v1)), T2(fz(a.c2, a.v2))]; o.push(tablaW({ t: f.c + ': contacto, vuelo, índice de Kuznetsov y fuerza media de apoyo.', cab: ['', 'Contacto', '', '', 'Vuelo', '', '', 'Kuznetsov', '', 'Fuerza', ''], cab2: ['', 'Sin', 'Con', 'Cambio', 'Sin', 'Con', 'Cambio', 'Sin', 'Con', 'Sin', 'Con'], F: [fA(f.k, a)].concat(dosP ? [['Izquierda', 'i'], ['Derecha', 'd']].map(([k, s]) => fA(k, pierna(a, s))) : [], mA ? [fA('Media', mA)] : []), pie: mA ? { [dosP ? 3 : 1]: ACE } : {}, chip: { 0: cb }, hf: hh, z: 7.6, an: [1.9, 1, 1, 1.15, 1, 1, 1.15, 0.9, 0.9, 0.9, 0.9] })); }
    return o;
  }
  if (C.obs) F.push(Object.assign(tituloW('Observaciones'), {}), parrafo(C.obs, { c: NE }));
  if (x.met !== false) { const m = [C.med, 'Velocidad: metros ÷ segundos de cada parcial. Las medias son de quienes tienen tiempo final.'].filter(Boolean); if (V.some(f => f.A.pas.some(ok)) && !hom) m.push(COMO.pasos); if (V.some(hv(h => h.e))) m.push(COMO.d200); if (V.some(hv(h => h.B.filter(Boolean).length > 1))) m.push(COMO.gr3); if (V.some(f => ok(f.A.pv))) m.push(COMO.perd); if (Ap.length) m.push(COMO.kuz, 'Fuerza media de apoyo: (contacto + vuelo) ÷ contacto, en veces el peso del cuerpo. Es una estimación a partir de los tiempos.'); if (RR.some(E => E.af)) m.push(COMO.af); if (RR.some(E => E.nc)) m.push('Las referencias salen de las carreras guardadas en la base del entrenador.'); F.push(tituloW('Cómo se ha hecho'), puntosL(m, { z: 9, c: '#7f7f7f' })); }
  return { F: F.flatMap(b => b && b.mas ? [b].concat(b.mas) : [b]), L, V, U_, M };
}
async function informeCarrera(x) {   // x.tit y x.sub2: el título que se quiera; si no, sale de la prueba y la ronda
  const C = soloCon(x.C), B = bloquesW(C, x), au = [C.prueba, C.ronda].filter(Boolean).join(' · ') || 'Carrera', tit = (x.tit || '').trim() || au, V = B.V, lin = [(x.tit || '').trim() ? au : '', C.compe, C.lugar, C.an ? (/\b(19|20)\d\d\b/.test(C.compe) ? '' : String(anioC(C) || '')) : fLarga(C.dia)].filter(Boolean).join(' · '), g = V[0], fe = !C.an ? fCorta(C.dia) : /\b(19|20)\d\d\b/.test(tit + ' ' + C.compe) ? '' : anioC(C);
  const dat = [['Atletas', String(C.filas.length)], ['Parciales', TS().esVallas(C.prueba) ? 'en cada valla' : C.P.length < 2 ? 'solo la llegada' : C.P.every((m, i) => Math.abs(m - C.P[0] * (i + 1)) < 0.01) ? 'cada ' + C.P[0] + ' m' : C.P.slice(0, -1).join(', ') + ' m']].concat(C.sx ? [['Categoría', C.sx === 'H' ? 'Hombres' : C.sx === 'M' ? 'Mujeres' : C.sx]] : [], C.viento ? [['Viento', C.viento + ' m/s']] : [], C.met ? [['Meteo', C.met]] : [], B.M ? [['Media de la carrera', fTc(B.M.fin) + (B.M.fin < 60 ? ' s' : '')]] : []);
  const Po = V.slice(0, V.length > 12 ? 4 : 12).map((f, i) => ({ pos: f.pos + '.º', n: f.c, v: fTc(f.A.fin), d: i ? '+' + n(f.A.fin - g.A.fin, 2) : '', c: f.col }));
  const p = await hojaNueva({ tit: 'Informe ' + tit + ' ' + (C.dia || ''), autor: x.firma, car: 1 }), c = portadaW(p, { rot: x.rot || 'Informe de carrera', tit, linea2: (x.sub2 || '').trim(), linea: lin, podio: V.length > 1 ? Po : [], datos: dat, firma: x.firma, sub: x.sub, con: x.con, logo: x.logo, logo2: x.logo2, vid: C.vid, corta2: [tit.includes(C.compe) ? '' : C.compe, fe].filter(Boolean).join(' · ') }), N = maqueta(p, B.F, c, c.pie, EST);
  return { doc: p.doc, hojas: N, nombre: archivo(((x.tit || '').trim() ? [tit] : [C.prueba, C.ronda, C.compe]).concat(!C.an ? [C.dia] : ((x.tit || '').trim() || C.compe || '').includes(anioC(C)) ? [] : [String(anioC(C))])) };
}


// ---------- lo que usa la pantalla ----------
function puntosDe(prueba, tramo) {   // las distancias donde se toma el tiempo
  const X = TS(); if (X.esVallas(prueba)) return X.VALLAS_P[prueba] ? X.puntos({ prueba }) : []; if (X.TRAMOS[prueba]) return X.puntos({ prueba, tramo: +tramo || X.TRAMOS[prueba][0] }); const D = parseFloat(prueba); if (!(D > 0)) return []; const P = [], s = +tramo > 0 ? +tramo : 50; for (let m = s; m < D; m += s) P.push(m); P.push(D); return P;
}
async function hojasImg(bytes, pdfjs, ancho, cada) {   // vista previa: cada hoja, una imagen
  const doc = await pdfjs.getDocument({ data: bytes.slice(0) }).promise, L = [];
  for (let i = 1; i <= doc.numPages; i++) { const pg = await doc.getPage(i), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: ancho / v0.width }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; L.push(c.toDataURL('image/jpeg', 0.85)); c.width = c.height = 0; if (cada) cada(L); }
  try { doc.destroy(); } catch (_) { } return L;
}
G.INF = { vallasDe, informeAtleta, informeCarrera, comparadores, valora, valoraCarrera, valoraF: (C0, nm) => { const C = soloCon(C0), T = prepara(C), V = T.filter(f => f.A.fin), f = T.find(q => q.n === nm); return f ? valoraF(f, V, C) : ''; }, refsCarrera, resumenBase, filtraBase, compeB, compeK, rondaT, anioC, fDiaC, SECC, CORTO, hayEn, QUI, RON, puntosDe, filaDe, analiza, promedia, leeMedia, leeCSV, aCSV, aCSVs, mediaDe, prepara, corta, hojasImg, carga, nomD, limpia };
})(window);
