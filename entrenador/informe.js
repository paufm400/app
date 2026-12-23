/* Informes en PDF · módulo de la app del entrenador.
   Dibuja hojas A4 (tablas y gráficas con sus números, escalas ajustadas a los datos) para entregar fuera de la app.
   Partes: 1_pdf (papel, gráficas y maquetación) · 2_tests (contenido de cada test) · 3_carrera (una carrera entera) · 4_pantalla.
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
function papel(doc) {
  const F = { r: ['Barlow', 'normal'], s: ['BarlowS', 'normal'], b: ['Barlow', 'bold'], c: ['BarlowC', 'normal'] };
  let fa = '', za = 0;
  const pon = (f, z) => { if (f !== fa) { doc.setFont(F[f][0], F[f][1]); fa = f; } if (z !== za) { doc.setFontSize(z); za = z; } };
  const P = {
    doc,
    nueva() { doc.addPage(); fa = ''; za = 0; },
    ancho(s, z, f) { pon(f || 'r', z || 9); return doc.getTextWidth(limpia(s)); },
    tx(s, x, y, o) {
      o = o || {}; s = limpia(s); if (!s) return 0; let z = o.z || 9; const f = o.f || 'r';
      let w = P.ancho(s, z, f); if (o.max && w > o.max) { const z2 = Math.max(o.zmin || z * 0.72, z * o.max / w); z = z2; w = P.ancho(s, z, f); if (w > o.max) { while (s.length > 2 && P.ancho(s + '…', z, f) > o.max) s = s.slice(0, -1); s += '…'; w = P.ancho(s, z, f); } }
      pon(f, z); doc.setTextColor(o.c || CO.tx); doc.text(s, o.a === 'c' ? x - w / 2 : o.a === 'r' ? x - w : x, y); return w;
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
const puntosL = (L, o) => { const z = (o || {}).z || 9.2, al = z * PT * 0.95; return { h: 0, mide: (p, w) => L.reduce((a, s) => a + p.parr(s, 0, 0, w - 5, { z }, true) + 1.3, 0), dib: (p, x, y, w) => { let yy = y; L.forEach(s => { p.circ(x + 1.2, yy + al - 1.1, 0.75, CO.az); yy += p.parr(s, x + 5, yy + al, w - 5, { z }) + 1.3; }); } }; };
const caja = (t, s) => ({ h: 0, mide: (p, w) => p.parr(s, 0, 0, w - 10, { z: 9.6 }, true) + 13, dib: (p, x, y, w, h) => { p.rect(x, y, w, h, '#eef3fd', 1.4); p.rect(x, y, 1.2, h, CO.az, 0.5); p.tx(t, x + 5, y + 6, { z: 9.6, f: 'b', c: CO.nav }); p.parr(s, x + 5, y + 11.4, w - 10, { z: 9.6 }); } });
const titulo = (t, s) => ({ h: 9.4, junto: 1, dib: (p, x, y, w) => { const a = p.tx(t, x, y + 6, { z: 14, f: 'c', c: CO.nav }); if (s) p.tx(s, x + a + 3, y + 6, { z: 8.4, c: CO.mu, max: w - a - 4 }); p.lin(x, y + 8, x + w, y + 8, CO.az, 0.5); } });
const aire = h => ({ h, dib() { } });

// ---------- maquetación: filas de 1 o 2 piezas, repartidas en hojas ----------
// filas: [[pieza, pieza?], …]; una fila con «junto» no se queda sola al final de la hoja
const cabP = b => (b.fig || b.tab ? 6 : 0) + (b.sub ? 3.6 : 0) + (b.ley && b.fig ? 4.2 : 0);
function maqueta(p, filas, cab, pie) {
  let nf = 0, nt = 0; const GAP = 5.2, R = filas.map(f => { const L = (Array.isArray(f) ? f : [f]).filter(Boolean); if (!L.length) return null; const w = (AN - 7 * (L.length - 1)) / L.length; L.forEach(b => { b._w = w; b._h = (b.mide ? b.mide(p, w) : b.h) + cabP(b); }); return { L, w, h: Math.max(...L.map(b => b._h)), junto: L.some(b => b.junto), salto: L.some(b => b.salto), el: L.length && L.every(b => b.el) }; }).filter(Boolean);
  const lim = PIE, R0 = R.map(r => r.h), reparte = f => {
    R.forEach((r, i) => { r.h = r.el ? Math.max(R0[i] * f, Math.min(R0[i], 40)) : R0[i]; }); const HO = [[]]; let y = cab.alto(0); R.forEach((r, i) => {   // lo que va junto (un título y lo suyo) cuenta entero
      let nec = r.h, k = i; while (R[k].junto && R[k + 1]) { k++; nec += (R[k - 1].junto ? 2.2 : GAP) + R[k].h; }
      if ((y + nec > lim && HO[HO.length - 1].length) || (r.salto && HO[HO.length - 1].length)) { HO.push([]); y = cab.alto(HO.length - 1); } HO[HO.length - 1].push(r); y += r.h + (r.junto ? 2.2 : GAP);
    }); return HO;
  };
  const F_ = [1, 0.92, 0.85, 0.78, 0.72], k0 = reparte(1).length, km = Math.min(...F_.map(f => reparte(f).length)), HO = reparte(F_.find(f => reparte(f).length === (km < k0 ? km : k0)));
  HO.forEach((hoja, k) => {   // si sobra sitio, crecen las gráficas (sin pasarse)
    const y0 = cab.alto(k), alto = hoja.reduce((a, r, i) => a + r.h + (i < hoja.length - 1 ? (r.junto ? 2.2 : GAP) : 0), 0), so = lim - y0 - alto, E = hoja.filter(r => r.el), he = E.reduce((a, r) => a + r.h, 0); if (so > 0 && he > 0 && (k < HO.length - 1 || so < 60)) { const g = Math.min(so, he * 0.4); E.forEach(r => { r.h += g * r.h / he; }); }
  });
  HO.forEach((hoja, k) => {
    if (k) p.nueva(); cab.dib(k, HO.length); let yy = cab.alto(k);
    hoja.forEach(r => { r.L.forEach((b, j) => { let x = MX + j * (r.w + 7), y1 = yy; if (b.fig || b.tab) { const et = b.fig ? 'Figura ' + (++nf) : 'Tabla ' + (++nt), a = p.tx(et, x, y1 + 3.6, { z: 9.2, f: 'b', c: CO.az }); p.tx(b.fig || b.tab, x + a + 2, y1 + 3.6, { z: 9.2, f: 's', c: CO.nav, max: r.w - a - 2 }); y1 += 6; }
      if (b.sub) { p.tx(b.sub, x, y1 + 1.8, { z: 7.6, c: CO.mu, max: r.w }); y1 += 3.6; } if (b.ley && b.fig) { let q = x; b.ley.forEach(s => { p.rect(q, y1 - 0.2, 2.6, 2.6, s.c, 0.5); q += 3.8 + p.tx(s.n, q + 3.6, y1 + 2, { z: 7.8, c: CO.tx, max: r.w * 0.6 }) + 4; }); y1 += 4.2; }
      b.dib(p, x, y1, r.w, (b.el ? r.h : b._h) - (y1 - yy)); }); yy += r.h + (r.junto ? 2.2 : GAP); });
    pie(k, HO.length);
  });
  return HO.length;
}

// ---------- la librería y las letras: se cargan solo al hacer un informe ----------
let LIB = null;
const aB64 = b => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
function carga() {
  if (LIB) return LIB; const base = (G.INF_BASE || 'informe/');
  const script = () => G.jspdf ? Promise.resolve() : new Promise((si, no) => { const s = document.createElement('script'); s.src = base + 'jspdf.umd.min.js'; s.onload = () => (G.jspdf ? si() : no(new Error('lib'))); s.onerror = () => no(new Error('red')); document.head.appendChild(s); });
  const letra = f => fetch(base + f + '.ttf').then(r => { if (!r.ok) throw new Error('red'); return r.arrayBuffer(); }).then(aB64);
  LIB = Promise.all([script(), letra('barlow-r'), letra('barlow-s'), letra('barlow-b'), letra('barlow-c')]).then(([, r, s, b, c]) => ({ r, s, b, c })); LIB.catch(() => { LIB = null; }); return LIB;
}
async function hojaNueva(meta) {
  const L = await carga(), doc = new G.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
  [['r', 'Barlow', 'normal'], ['b', 'Barlow', 'bold'], ['s', 'BarlowS', 'normal'], ['c', 'BarlowC', 'normal']].forEach(([k, f, e]) => { doc.addFileToVFS(k + '.ttf', L[k]); doc.addFont(k + '.ttf', f, e); });
  doc.setProperties({ title: limpia(meta.tit), author: limpia(meta.autor || ''), subject: 'Informe', creator: 'Entrenador' }); return papel(doc);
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
  if (A.cv.some(ok)) { F.push(titulo('Cómo cambia la velocidad', con || 'Cada parcial frente al anterior')); if (A.cv.slice(2).length > 1) F.push(duo(A, M, 'cv', Object.assign({}, c, { t: 'Cambio de velocidad frente al parcial anterior (%)', i0: 2, fmt: v => sg(v, 1), h: 52, sub: 'Negativo: pierde velocidad.' }))); }
  if (ok(A.pv)) {
    const a = A.T[A.im], b = A.T[A.ip], K = ['Velocidad', 'Longitud de paso', 'Frecuencia'], va = [A.pv, A.pl, A.pf], S = [{ n: yo, c: CO.az, v: va }]; if (M && ok(M.pv)) S.push({ n: M.nom, c: CO.gr, v: [M.pv, M.pl, M.pf] }); const k = va.filter(ok).length;
    const g = gBarras({ t: 'Del parcial más rápido al más lento (%)', cats: K.slice(0, k), S: S.map(s => Object.assign({}, s, { v: s.v.slice(0, k) })), fmt: v => sg(v, 1), h: 50, sub: 'De ' + (o.hom ? lab(A, c)[A.im] : a.de + '–' + a.a + ' m') + ' a ' + (o.hom ? lab(A, c)[A.ip] : b.de + '–' + b.a + ' m') + '.' });
    const Fi = [['Parcial más rápido', T2(a.v) + ' m/s'], ['Parcial más lento', T2(b.v) + ' m/s'], ['Pérdida de velocidad', pc(A.pv)]]; if (ok(A.pl)) Fi.push(['… por la longitud', pc(A.pl)], ['… por la frecuencia', pc(A.pf)]); if (M && ok(M.pv)) Fi.forEach((f, i) => f.push(i === 2 ? pc(M.pv) : i === 3 ? pc(M.pl) : i === 4 ? pc(M.pf) : i === 0 && M.v && M.v.some(ok) ? T2(Math.max(...M.v.slice(1).filter(ok))) + ' m/s' : i === 1 && M.v && M.v.some(ok) ? T2(Math.min(...M.v.slice(M.v.indexOf(Math.max(...M.v.slice(1).filter(ok)))).filter(ok))) + ' m/s' : '—'));
    F.push([k > 1 ? g : null, tabla({ t: k > 1 ? 'De dónde viene la pérdida' : 'Cuánta velocidad se pierde', cab: ['', 'Atleta'].concat(M && ok(M.pv) ? ['Media'] : []), F: Fi, an: M && ok(M.pv) ? [2, 1.1, 1.1] : [2, 1.1], dest: { 2: 'az' }, hf: 7 })]);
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
      if (M && ok(M.pv)) { const q = Math.abs(A.pv) - Math.abs(M.pv); L.push('Frente a «' + M.nom + '» (' + pc(M.pv) + '), ' + (Math.abs(q) < 0.5 ? 'va prácticamente igual.' : 'pierde ' + n(Math.abs(q), 1) + ' puntos ' + (q > 0 ? 'más.' : 'menos.'))); } }
    if (A.ap && ok(A.ap.dc)) L.push('Con la fatiga, el tiempo de contacto ' + camb(A.ap.dc) + (ok(A.ap.dv) ? ' y el de vuelo ' + camb(A.ap.dv) : '') + (ok(A.ap.k1) && ok(A.ap.k2) ? '; el índice de Kuznetsov pasa de ' + T2(A.ap.k1) + ' a ' + T2(A.ap.k2) : '') + '.');
  } else if (it.tipo === 'lact' && R.pico) L.push('Pico de **' + n(R.pico.v, 1) + ' mmol/L** en el minuto ' + R.pico.mi + '.' + (R.acl != null ? ' Al minuto ' + R.ult.mi + ' ha bajado un ' + n(R.acl) + ' % de lo que subió.' : '')); else if (it.tipo === 'iso' && R.asim != null) L.push('Asimetría del **' + n(R.asim, 1) + ' %** entre piernas' + (R.fuerte ? ' (más fuerte la ' + R.fuerte + ')' : '') + '.');
  else if (R.marca && R.marca !== '—') L.push(R.titulo + ': **' + R.marca + '**' + (R.sub && R.sub !== R.titulo ? ' (' + R.sub + ')' : '') + '.');
  const m = R.ms[0]; if (m) { const S = X.serie(items, m.key).filter(q => q.it.dia <= it.dia || q.it.id === it.id), i = S.findIndex(q => q.it.id === it.id), q = i > 0 ? S[i - 1] : null, mx = m.mej === 'max', O = S.filter(s => s.it.id !== it.id), b = O.reduce((a, s) => !a || (mx ? s.m.m > a.m.m : s.m.m < a.m.m) ? s : a, null); if (q) { const e = m.m - q.m.m, mejora = mx ? e > 0 : e < 0; L.push(Math.abs(e) < 1e-6 ? 'Repite la marca del ' + fCorta(q.it.dia) + '.' : (mejora ? 'Mejora' : 'Queda por detrás de') + ' la del ' + fCorta(q.it.dia) + ' (' + m.fmt(q.m.m) + ').'); if (b && (mx ? m.m > b.m.m : m.m < b.m.m)) L.push('Es **su mejor registro** en este test.'); } }
  return L.join(' ');
}
const COMO = { serie: 'Velocidad: metros ÷ segundos de cada parcial.', pasos: 'Longitud de paso: metros del parcial ÷ pasos. Frecuencia: pasos ÷ segundos.', perd: 'La pérdida va del parcial más rápido (sin contar el primero, que es de aceleración) al más lento que viene después; velocidad, longitud y frecuencia se comparan siempre entre esos dos mismos parciales.', kuz: 'Índice de Kuznetsov: tiempo de vuelo ÷ tiempo de contacto.', fv: 'Perfil fuerza–velocidad del sprint con el método de Samozino y cols. (2016), a partir de los tiempos de paso, el peso y la talla.', rm: '1RM estimado con la recta carga–velocidad y la velocidad típica del 1RM del ejercicio: es orientativo.', af: 'Medias por franja de marca: recopilación de tiempos de paso publicados de T. Henson, athletefirst.org (uso no comercial).' };
function bMetodo(it, extra, M) {
  const L = [], d = it.d || {}, f = conPar(it) && filaDe(it), c = d.cam && G.CM && G.CM.notaCam ? G.CM.notaCam(d.cam) : ''; if (d.sis || c) L.push('Medido con: ' + (c || d.sis) + (/[.]$/.test(c) ? '' : '.')); if (f) { L.push(COMO.serie); if (f.p.some(ok) && !f.hom) L.push(COMO.pasos); const A = analiza(f, f.P); if (ok(A.pv)) L.push(COMO.perd); if (A.ap) L.push(COMO.kuz); } if (it.tipo === 'p30') L.push(COMO.fv); if (it.tipo === 'pesas') L.push(COMO.rm); if (M && M.af) L.push(COMO.af); (extra || []).forEach(q => { if (!L.includes(q)) L.push(q); }); return L;
}

// ---------- informe de un atleta ----------
// x = {it, items, comp (comparador elegido), otros: [items], val, nom, datos: [[..]], firma, sub, con, logo, vid, sx, metrica(key), evo, met}
async function informeAtleta(x) {
  const X = TS(), it = x.it, R = X.calc(it), d = it.d || {}, M = x.M || null, F = [], yo = x.corto || 'Atleta', par = conPar(it) && filaDe(it), A = par && analiza(par, par.P), otros = x.otros || [];
  if (A && A.fin) { const dt = M && M.fin && !M.af && M.N === 1 ? sg(A.fin - M.fin, 2) + ' s frente al ' + M.nom.replace(/^El /, '') : d.puesto ? d.puesto + '.º puesto' : '', L = (dt ? [k3('Tiempo', fTu(A.fin), dt)] : []).concat([k3('Velocidad media', T2(A.vm) + ' m/s', n(A.vm * 3.6, 1) + ' km/h')]); if (ok(A.im)) L.push(k3('Mejor parcial', T2(A.T[A.im].v) + ' m/s', par.hom ? lab(A, { hom: 1 })[A.im] : tr_(A, A.im) + ' m')); if (ok(A.pv)) L.push(k3('Pérdida de velocidad', n(-A.pv, 1) + ' %', 'del más rápido al más lento')); const l = otros.find(q => q.tipo === 'lact' && q.dia === it.dia && X.calc(q).pico); if (l) L.push(k3('Lactato pico', n(X.calc(l).pico.v, 1), 'mmol/L, minuto ' + X.calc(l).pico.mi, CO.na)); else if (ok(A.tr)) L.push(k3('Reacción', n(A.tr, 3) + ' s')); F.push(kpis(L)); }
  if (x.val) F.push(caja('Valoración', x.val)); if (A && A.acu.some(ok)) F.push(...bCarrera(A, M, { yo, hom: par.hom, sal: d.cam && d.cam.sal === 'mov' ? 'el primer movimiento' : 'la salida' })); else F.push(...bTest(it, x.items, { yo, sx: x.sx }));
  if (it.obs && x.obs) F.push(parrafo('**Observaciones:** ' + it.obs));
  const met = bMetodo(it, [], M); otros.forEach(q => { const Q = X.calc(q), f = conPar(q) && filaDe(q), B = f && analiza(f, f.P); F.push(titulo(Q.titulo + (B && B.fin ? ' · ' + fTu(B.fin) : ''), fLarga(q.dia))); if (B && B.acu.some(ok)) { const G0 = bCarrera(B, null, { yo, hom: f.hom }); F.push(...G0.slice(1).filter(b => !b.junto)); } else F.push(...bTest(q, x.items, { yo, sx: x.sx })); if (x.evo !== false) F.push(...bEvolucion(q, x.items, x, true).filter(b => !b.junto)); bMetodo(q, [], null).forEach(s => { if (!met.includes(s)) met.push(s); }); });
  if (x.evo !== false) F.push(...bEvolucion(it, x.items, x));
  if (x.met !== false && met.length) F.push(titulo('Cómo se ha hecho'), puntosL(met, { z: 8.4 }));
  const m = it.meteo && X.meteoCorto ? limpia(X.meteoCorto(it.meteo)) : '', lin = [d.compe, d.ronda, d.lugar, fLarga(it.dia)].filter(Boolean).join(' · ');
  const p = await hojaNueva({ tit: 'Informe ' + R.titulo + ' ' + it.dia, autor: x.firma }), datos = (x.datos || []).concat(d.viento ? [['Viento', d.viento + ' m/s']] : [], m && x.tiempo !== false ? [['Meteo', m]] : []);
  const c = cabecera(p, { rot: it.tipo === 'compe' ? 'Informe de competición' : 'Informe de test', tit: x.nom || 'Atleta', linea: lin, res: R.marca !== '—' ? [R.marca, R.titulo] : null, datos, firma: x.firma, sub: x.sub, con: x.con, logo: x.logo, vid: x.vid || d.vid, corta: (x.nom || 'Atleta') + ' · ' + R.titulo + (R.marca !== '—' ? ' ' + R.marca : '') + ' · ' + fCorta(it.dia) }), N = maqueta(p, F, c, c.pie);
  return { doc: p.doc, hojas: N, nombre: archivo([R.titulo, x.corto || '', it.dia]) };
}
const k3 = (...a) => a, archivo = L => 'Informe ' + limpia(L.filter(Boolean).join(' ')).replace(/[\\/:*?"<>|]+/g, '-') + '.pdf';

// ---------- informe de una carrera entera ----------
// C = {id, prueba, compe, ronda, lugar, dia, viento, sx, P: [m], filas: [{n, id, calle, tr, of, pb, sb, t: [acumulados], p: [pasos], ap}], obs, vid, med}
const PART = /^(de|del|la|las|los|da|do|dos|van|von|der|el|y|i)$/i;
function corta(nm) {   // «Nombre Apellido Apellido» → «N. Apellido»
  const s = String(nm || '').trim().replace(/\s+/g, ' '); if (s.length <= 12) return s; if (/,/.test(s)) { const [a, b] = s.split(',').map(q => q.trim()); return ((b || '')[0] || '') + '. ' + corta1(a.split(' ')); }
  const W_ = s.split(' '), rea = W_.filter(w => !PART.test(w)); if (rea.length < 2) return s; const k = rea.length >= 4 ? 2 : 1; let i = 0, c = 0; while (i < W_.length && c < k) { if (!PART.test(W_[i])) c++; i++; } return rea.slice(0, k).map(w => w[0].toUpperCase() + '.').join(' ') + ' ' + corta1(W_.slice(i));
}
const corta1 = L => { let i = 0; while (i < L.length - 1 && PART.test(L[i])) i++; return L.slice(0, i + 1).join(' '); };
function filaC(f, P) { const t = P.map((_, i) => num((f.t || [])[i])); if (num(f.of) > 0) t[t.length - 1] = num(f.of); return { P, t, p: f.p || [], tr: f.tr, ap: f.ap }; }
function prepara(C) {   // cada fila con su análisis, ordenadas por la llegada
  const L = C.filas.map(f => { const A = analiza(enP(filaC(f, C.P), C.P), C.P); return Object.assign({}, f, { A, c: corta(f.n), pb: num(f.pb), sb: num(f.sb) }); });
  const cor = L.reduce((m, f) => (m[f.c] = (m[f.c] || 0) + 1, m), {}); L.forEach(f => { if (cor[f.c] > 1) f.c = f.n; });
  L.sort((a, b) => (a.A.fin || 1e9) - (b.A.fin || 1e9) || C.filas.indexOf(a) - C.filas.indexOf(b)); let k = 0; L.forEach(f => { f.pos = f.A.fin ? ++k : null; }); return L;
}
function gPos(o) {   // la posición en cada punto
  return conH(o.h || 74, (p, x, y, w, h) => {
    const k = o.cats.length, N = Math.max(...o.L.flatMap(q => q.v.filter(ok))), wl = 4, wr = Math.min(38, Math.max(...o.L.map(q => p.ancho(q.n, 8, 's'))) + 4), gx = (w - wl - wr) / Math.max(1, k - 1), X = i => x + wl + gx * i, hb = h - 7, Y = v => y + 4 + (hb - 8) * (N > 1 ? (v - 1) / (N - 1) : 0.5), r = Math.min(2.5, (hb - 8) / Math.max(1, N - 1) / 2 - 0.3);
    for (let v = 1; v <= N; v++) p.lin(X(0), Y(v), X(k - 1), Y(v), CO.re, 0.2); o.cats.forEach((c, i) => p.tx(c, X(i), y + h - 1, { z: 7.8, a: 'c', c: CO.mu }));
    const z = o.L.slice().sort((a, b) => (a.d ? 1 : 0) - (b.d ? 1 : 0)); z.forEach(q => { let L = []; const ct = () => { if (L.length > 1) p.poli(L, q.c, q.d ? 1.1 : 0.65); L = []; }; q.v.forEach((v, i) => ok(v) ? L.push([X(i), Y(v)]) : ct()); ct(); });
    z.forEach(q => { let u = -1; q.v.forEach((v, i) => { if (!ok(v)) return; u = i; p.circ(X(i), Y(v), r, q.c, CO.bl); p.tx(String(v), X(i), Y(v) + 1, { z: Math.min(7.6, r * 3.1), f: 'b', a: 'c', c: q.osc ? CO.tx : CO.bl }); }); if (u >= 0) p.tx(q.n, X(u) + r + 1.6, Y(q.v[u]) + 1, { z: 8, f: q.d ? 'b' : 's', max: wr - r - 1 }); });
  }, { fig: o.t, sub: o.sub, el: 1 });
}
const FRI = ['#cfe0fb', '#e6effd'], CAL = ['#fbd3b4', '#fde9da'];   // más rápido o más que la media, azul; más lento o menos, naranja
const soloCon = C => { const u = C.P.length - 1, si = C.P.filter((_, i) => i === u || C.filas.some(f => num((f.t || [])[i]) > 0)); return si.length === C.P.length ? C : Object.assign({}, C, { P: si, filas: C.filas.map(f => { const q = enP(filaC(f, C.P), si); return Object.assign({}, f, { t: q.t, p: q.p }); }) }); };   // sin los puntos que nadie tiene
function informeBloques(C, x) {
  const X = TS(), hom = X.esVallas(C.prueba), L = prepara(C), V = L.filter(f => f.A.fin), Ap = L.filter(f => f.A.ap), P = C.P, D = P[P.length - 1], o = { hom }, A0 = (V[0] || L[0]).A, lb = lab(A0, o), Hp = P.map(m => hom ? X.hNom(m) : m + ' m'), F = [], S = x.secs || {}, si = k => S[k] !== false, des = x.des, esD = f => des != null && f.n === des, M = V.length > 1 ? promedia(V.map(f => f.A), 'Media') : null, E = x.M || null;
  const colS = f => des != null ? (esD(f) ? CO.az : '#aeb6c4') : CO.az, nE = E ? E.nom + (E.N > 1 ? ' (n = ' + E.N + ')' : '') : '';
  const gA = (t, g, fmt, m, q) => { q = q || {}; const W_ = q.L || V, v = W_.map(f => g(f.A, f)), kv = v.filter(ok).length; if (!kv) return null; const md = m !== undefined ? m : media(v); return gBarras(Object.assign({ t, cats: W_.map(f => f.c), S: [{ n: '', c: CO.az, v, cs: W_.map(colS) }], fmt, linea: ok(md) && kv > 1 ? { v: md, c: CO.na } : null, sub: ok(md) && kv > 1 ? 'Línea naranja: la media, ' + fmt(md) + '.' : '', h: 48 }, q)); };
  // tabla con una fila por atleta, la media y, si la hay, la referencia; en color, lo que se aparta de la media
  const tA = (t, k, d, q) => {
    q = q || {}; const cols = P.map((_, i) => i).filter(i => i >= (q.i0 || 0) && V.some(f => ok(f.A[k][i]))); if (!cols.length) return null; const f_ = q.fmt || (v => n(v, d)), R = V.map(f => [f.c].concat(cols.map(i => ok(f.A[k][i]) ? f_(f.A[k][i]) : '—'))), md = cols.map(i => M ? M[k][i] : null), sd = cols.map(i => desv(V.map(f => f.A[k][i])));
    const dest = {}; if (M) { R.push(['Media'].concat(md.map(v => ok(v) ? f_(v) : '—'))); dest[R.length - 1] = 'az'; } if (E && E[k] && cols.some(i => ok(E[k][i]))) { R.push([E.nom].concat(cols.map(i => ok(E[k][i]) ? f_(E[k][i]) : '—'))); dest[R.length - 1] = 'gr'; }
    const menos = q.menos ? -1 : 1; return tabla({ t, sub: q.sub, cab: [''].concat(cols.map(i => q.acu ? Hp[i] : lb[i])), F: R, dest, an: [cols.length > 8 ? 2.5 : 2.2].concat(cols.map(() => 1)), hf: q.hf || 5.9, fondo: q.color === 0 ? null : (r, c) => { if (!c || r >= V.length || V.length < 3) return null; const v = V[r].A[k][cols[c - 1]], m = md[c - 1], s = sd[c - 1]; if (!ok(v) || !s) return null; const z = (v - m) / s * menos; return z > 1 ? FRI[0] : z > 0.5 ? FRI[1] : z < -1 ? CAL[0] : z < -0.5 ? CAL[1] : null; } });
  };
  const COL = 'Azul: mejor que la media de la carrera; naranja: peor (más de media desviación; más intenso, más de una).', COL2 = 'Azul: más que la media de la carrera; naranja: menos (más de media desviación; más intenso, más de una).';
  if (x.val) F.push(caja('La carrera en breve', x.val));
  if (si('res')) {
    const c1 = L.some(f => f.calle), c2 = V.some(f => ok(f.A.tr)), c3 = V.some(f => f.pb), c4 = V.some(f => f.sb), g = V[0] && V[0].A.fin, cab = ['', 'Atleta'].concat(c1 ? ['Calle'] : [], c2 ? ['Reacción'] : [], ['Marca', 'Al 1.º'], c3 ? ['MMP', '% de la MMP'] : [], c4 ? ['MMT', '% de la MMT'] : []), pct = (b, t) => b && t ? n(b / t * 100, 1) + ' %' : '—';
    const Fi = L.map(f => [f.pos ? f.pos + '.º' : '—', f.n].concat(c1 ? [f.calle || '—'] : [], c2 ? [ok(f.A.tr) ? n(f.A.tr, 3) : '—'] : [], [f.A.fin ? fTs(f.A.fin) : 'sin tiempo', f.A.fin ? (f.A.fin - g < 0.005 ? '—' : '+' + n(f.A.fin - g, 2)) : '—'], c3 ? [f.pb ? fTs(f.pb) : '—', pct(f.pb, f.A.fin)] : [], c4 ? [f.sb ? fTs(f.sb) : '—', pct(f.sb, f.A.fin)] : [])), dest = {}, md = g_ => media(V.map(g_)); if (V.length > 1) { Fi.push(['', 'Media'].concat(c1 ? [''] : [], c2 ? [n(md(f => f.A.tr), 3)] : [], [fTs(md(f => f.A.fin)), '+' + n(md(f => f.A.fin - g), 2)], c3 ? [fTs(md(f => f.pb)), n(md(f => f.pb ? f.pb / f.A.fin * 100 : null), 1) + ' %'] : [], c4 ? [fTs(md(f => f.sb)), n(md(f => f.sb ? f.sb / f.A.fin * 100 : null), 1) + ' %'] : [])); dest[Fi.length - 1] = 'az'; }
    L.forEach((f, i) => { if (esD(f)) dest[i] = 'gr'; }); F.push(titulo('Resultado', c3 || c4 ? 'MMP: mejor marca personal. MMT: mejor marca de la temporada.' : ''), tabla({ t: 'Clasificación', cab, F: Fi, al: 'll' + 'r'.repeat(cab.length - 2), an: [0.55, 3].concat(cab.slice(2).map(s => s.length > 8 ? 1.35 : 1)), dest, hf: 6.2 }));
    if (P.length > 2 && V.length > 1) {
      const rk = g_ => { const Q = V.map(g_); return Q.map(v => ok(v) ? Q.filter(u => ok(u) && u < v - 1e-9).length + 1 : null); }, tr = c2 && V.every(f => ok(f.A.tr)), co = V.map((f, i) => des != null ? (esD(f) ? CO.az : '#aeb6c4') : V.length <= 8 ? SER[i] : esD(f) ? CO.az : SER[i % 8]), RK = (tr ? [rk(f => f.A.tr)] : []).concat(P.map((_, i) => rk(f => f.A.acu[i]))); F.push(gPos({ t: 'Posición en carrera', cats: (tr ? ['Reacción'] : []).concat(Hp), L: V.map((f, i) => ({ n: f.c, c: co[i], d: esD(f), osc: co[i] === SER[3] || co[i] === '#aeb6c4', v: RK.map(q => q[i]) })), h: Math.min(92, 16 + V.length * 7.4), sub: 'Orden de paso en cada punto' + (tr ? ' y, primero, en el tiempo de reacción' : '') + '.' }));
    }
  }
  if (si('par') && P.length > 1) {
    const mejor = (r, c) => { if (!c || r >= V.length) return 0; const Q = V.map(f => f.A.acu[c - 1]).filter(ok), v = V[r].A.acu[c - 1]; return ok(v) && Q.length > 1 && v <= Math.min(...Q) + 1e-9 ? 1 : 0; }, R = V.map(f => [f.c].concat(f.A.acu.map(fTs))), dest = {}, mp = P.map((_, i) => media(V.map(f => f.A.acu[i]))); if (M) { R.push(['Media'].concat(mp.map(fTs))); dest[R.length - 1] = 'az'; } if (E && E.tp && E.tp.every(ok)) { let a = 0; R.push([E.nom].concat(E.tp.map(t => fTs(a += t)))); dest[R.length - 1] = 'gr'; }
    F.push(titulo('Tiempos de paso y parciales', E ? 'Referencia: ' + nE + (E.nota ? '. ' + E.nota : '') : 'En segundos, desde la salida'), tabla({ t: 'Tiempos de paso (s)', sub: 'En verde, quien pasa primero.', cab: [''].concat(Hp), F: R, dest, mj: mejor, an: [P.length > 8 ? 2.5 : 2.2].concat(P.map(() => 1)) }), tA('Tiempo de cada parcial (s)', 'tp', 2, { menos: 1, sub: V.length > 2 ? COL : '' }));
    if (V.length > 1 && P.length > 2) { const ld = P.map((_, i) => { const Q = V.map(f => f.A.acu[i]).filter(ok); return Q.length ? Math.min(...Q) : null; }); F.push(gLineas({ t: 'Segundos por detrás de quien va primero', cats: Hp, S: V.map((f, i) => ({ n: f.c, c: des != null ? (esD(f) ? CO.az : '#aeb6c4') : SER[i % 8], v: f.A.acu.map((t, j) => ok(t) ? t - ld[j] : null), sinNum: 1, g: esD(f) ? 1 : 0.6 })), fin: 1, cero: 1, h: 66, sub: 'Cuanto más arriba, más lejos de la cabeza en ese punto.' })); }
    if (!hom && D === 400 && V.some(f => ok(f.A.de(0, 200)))) {
      const Q = V.map(f => { const a = f.A.de(0, 200), b = f.A.de(200, 400); return [f.c, a, b, ok(a) && ok(b) ? b - a : null, ok(a) && f.A.fin ? a / f.A.fin * 100 : null, ok(b) && f.A.fin ? b / f.A.fin * 100 : null]; }), md = [1, 2, 3, 4, 5].map(i => media(Q.map(q => q[i]))), z = q => [q[0], n(q[1], 2), n(q[2], 2), sg(q[3], 2), n(q[4], 2) + ' %', n(q[5], 2) + ' %'];
      F.push(titulo('Los dos 200 y los cuatro 100'), [tabla({ t: 'Primer y segundo 200', cab: ['', '0–200', '200–400', 'Diferencia', '% 1.º', '% 2.º'], F: Q.map(z).concat(Q.length > 1 ? [z(['Media'].concat(md))] : []), dest: Q.length > 1 ? { [Q.length]: 'az' } : {}, an: [2, 1, 1.1, 1.3, 1.2, 1.2], hf: 6.1, z: 8 }), gA('Diferencia entre los dos 200 (s)', A => { const a = A.de(0, 200), b = A.de(200, 400); return ok(a) && ok(b) ? b - a : null; }, v => n(v, 2), undefined, { h: 44 })]);
    }
    if (!hom && D >= 200 && D % 100 === 0 && D <= 800 && P.includes(100) && P[0] < 100) {
      const K = []; for (let b = 100; b <= D; b += 100) if (P.includes(b)) K.push(b); const v = K.map(b => V.map(f => f.A.de(b - 100, b))), z = (nm, g_) => [nm].concat(K.map((_, j) => T2(g_(j))), K.map((_, j) => { const f = g_(j, 1); return ok(f) ? n(f, 1) + ' %' : '—'; }));
      F.push(tabla({ t: 'Cada 100 m: tiempo (s) y parte del tiempo total (%)', cab: [''].concat(K.map(b => (b - 100) + '–' + b), K.map(b => '% ' + (b - 100) + '–' + b)), F: V.map((f, i) => z(f.c, (j, q) => q ? (ok(v[j][i]) ? v[j][i] / f.A.fin * 100 : null) : v[j][i])).concat(V.length > 1 ? [z('Media', (j, q) => media(V.map((f, i) => ok(v[j][i]) ? (q ? v[j][i] / f.A.fin * 100 : v[j][i]) : null)))] : []), dest: V.length > 1 ? { [V.length]: 'az' } : {}, an: [2].concat(K.map(() => 1), K.map(() => 1.15)), z: K.length > 4 ? 7 : 8 }));
    }
  }
  if (si('vel') && P.length > 1) {
    F.push(titulo('Velocidad', 'Metros por segundo en cada parcial'), tA('Velocidad en cada parcial (m/s)', 'v', 2, { sub: V.length > 2 ? COL : '' }));
    if (M) { const mx = V.reduce((a, b) => a.A.fin <= b.A.fin ? a : b), dd = V.find(esD) || mx, SS = [{ n: dd.c + (dd === mx ? ' (1.º)' : ''), c: CO.az, v: dd.A.v }, { n: 'Media de la carrera', c: CO.gr, v: M.v, disc: [1.8, 1.2] }]; if (E && E.v && E.v.some(ok)) SS.push({ n: E.nom, c: CO.na, v: E.v, sinNum: 1 }); F.push(gLineas({ t: 'Velocidad: ' + dd.c + ' y la media (m/s)', cats: lb, S: SS, h: 54 })); }
    if (P.length > 3) { F.push(tA('Parte del tiempo total en cada parcial (%)', 'pct', 2, { color: 1, menos: 1, sub: 'Cómo reparte cada uno su tiempo. ' + (V.length > 2 ? 'Azul: gasta menos parte que la media; naranja: más.' : '') })); F.push(tA('Cambio de velocidad frente al parcial anterior (%)', 'cv', 1, { i0: 2, fmt: v => sg(v, 1), sub: 'Negativo: pierde velocidad.' + (V.length > 2 ? ' Azul: aguanta mejor que la media; naranja: peor.' : '') })); }
  }
  if (si('pas') && V.some(f => f.A.pas.some(ok))) {
    F.push(titulo(hom ? 'Pasos entre vallas' : 'Longitud y frecuencia de paso')); if (hom) F.push(tA('Pasos en cada tramo', 'pas', 0, { color: 0, fmt: v => n(v, v % 1 ? 1 : 0) })); else {
      const lm = f => f.lonm, fm = f => f.frem; F.push([gA('Longitud de paso media (m)', lm, T2), gA('Frecuencia media (pasos/s)', fm, T2)], tA('Longitud de paso en cada parcial (m)', 'lon', 2, { sub: V.length > 2 ? COL2 : '' }), tA('Frecuencia en cada parcial (pasos/s)', 'fre', 2, { sub: V.length > 2 ? COL2 : '' }));
    }
  }
  if (si('per') && V.some(f => ok(f.A.pv))) {
    const pl = V.some(f => ok(f.A.pl)) && !hom, s1 = v => sg(v, 1); F.push(titulo('Cuánta velocidad se pierde', 'Del parcial más rápido al más lento que viene después')); F.push(gA('Pérdida de velocidad (%)', A => A.pv, s1, undefined, { h: 50 })); if (pl) F.push([gA('Pérdida de longitud de paso (%)', A => A.pl, s1), gA('Pérdida de frecuencia (%)', A => A.pf, s1)]);
    const tr = (A, i) => ok(i) ? lb[i] : '—', cab = ['', 'Más rápido', 'Más lento', 'Velocidad'].concat(pl ? ['Longitud', 'Frecuencia'] : []), R = V.map(f => [f.c, tr(f.A, f.A.im) + (ok(f.A.im) ? ' · ' + T2(f.A.T[f.A.im].v) : ''), tr(f.A, f.A.ip) + (ok(f.A.ip) ? ' · ' + T2(f.A.T[f.A.ip].v) : ''), ok(f.A.pv) ? pc(f.A.pv) : '—'].concat(pl ? [ok(f.A.pl) ? pc(f.A.pl) : '—', ok(f.A.pf) ? pc(f.A.pf) : '—'] : [])), dest = {}; if (M) { R.push(['Media', '', '', pc(M.pv)].concat(pl ? [pc(M.pl), pc(M.pf)] : [])); dest[R.length - 1] = 'az'; } if (E && ok(E.pv)) { R.push([E.nom, '', '', pc(E.pv)].concat(pl ? [ok(E.pl) ? pc(E.pl) : '—', ok(E.pf) ? pc(E.pf) : '—'] : [])); dest[R.length - 1] = 'gr'; } F.push(tabla({ t: 'De qué parcial a qué parcial (m/s) y cuánto cambia', cab, F: R, dest, an: [1.8, 1.7, 1.7, 1].concat(pl ? [1, 1.1] : []) }));
  }
  if (si('apo') && Ap.length) {
    const m3 = promedia(Ap.map(f => f.A), 'Media').ap || {}, pr = (t, a, b, fmt, h) => { const v1 = Ap.map(f => f.A.ap[a]), v2 = Ap.map(f => f.A.ap[b]); if (![...v1, ...v2].some(ok)) return null; const u = Ap.length > 1; return gBarras({ t, cats: Ap.map(f => f.c).concat(u ? ['Media'] : []), S: [{ n: 'Sin fatiga', c: CO.az, v: v1.concat(u ? [m3[a]] : []) }, { n: 'Con fatiga', c: CO.na, v: v2.concat(u ? [m3[b]] : []) }], fmt, h: h || 50 }); };
    F.push(titulo('Contacto y vuelo', 'Sin fatiga, en la contrarrecta; con fatiga, en la recta final'), pr('Tiempo de contacto (s)', 'c1', 'c2', v => n(v, 3)), pr('Tiempo de vuelo (s)', 'v1', 'v2', v => n(v, 3)), pr('Índice de Kuznetsov (vuelo ÷ contacto)', 'k1', 'k2', T2));
  }
  if (si('cada') && V.length > 1 && P.length > 3) {
    F.push(Object.assign(titulo('Cada atleta frente a la media', 'Velocidad en cada parcial (m/s)'), {})); const G = V.map(f => gLineas({ t: f.pos + '.º ' + f.c + ' · ' + fTs(f.A.fin), cats: lb.map(s => s.replace(/^.*–/, '')), S: [{ n: f.c, c: CO.az, v: f.A.v }, { n: 'Media', c: CO.gr, v: M.v, disc: [1.8, 1.2], sinNum: 1 }], h: 40, fmt: v => n(v, 2) })); for (let i = 0; i < G.length; i += 2) F.push([G[i], G[i + 1] || aire(1)]);
  }
  if (C.obs) F.push(parrafo('**Observaciones:** ' + C.obs));
  if (x.met !== false) { const m = [C.med, 'Velocidad: metros ÷ segundos de cada parcial. Las medias son de quienes tienen tiempo final.'].filter(Boolean); if (V.some(f => f.A.pas.some(ok)) && !hom) m.push(COMO.pasos); if (V.some(f => ok(f.A.pv))) m.push(COMO.perd); if (Ap.length) m.push(COMO.kuz); if (E && E.af) m.push(COMO.af); F.push(titulo('Cómo se ha hecho'), puntosL(m, { z: 8.4 })); }
  return { F, L, V, M };
}
function valoraCarrera(C) {
  C = soloCon(C);
  const L = prepara(C), V = L.filter(f => f.A.fin), o = []; if (!V.length) return ''; const g = V[0], P = C.P, mid = P.indexOf(200) >= 0 && P[P.length - 1] === 400 ? P.indexOf(200) : -1;
  if (V.length > 1) { const d = V[1].A.fin - g.A.fin, m = media(V.map(f => f.A.fin)); o.push('**' + g.n + '** gana con **' + fTs(g.A.fin) + '**, ' + (d < 0.005 ? 'con el mismo tiempo que ' : 'a ' + n(d, 2) + ' s de ') + V[1].n + '. La media de la carrera es ' + fTs(m) + '.'); } else o.push('**' + g.n + '**: ' + fTs(g.A.fin) + '.');
  if (mid >= 0) { const Q = V.filter(f => ok(f.A.acu[mid])), l = Q.length > 1 && Q.reduce((a, b) => b.A.acu[mid] < a.A.acu[mid] ? b : a); if (l) o.push(l === g ? 'También pasa primero el 200 (' + T2(l.A.acu[mid]) + ').' : 'Al 200 pasa primero ' + l.n + ' (' + T2(l.A.acu[mid]) + '), que acaba ' + l.pos + '.º.'); }
  const Q = V.filter(f => ok(f.A.pv)); if (Q.length > 1) { const a = Q.reduce((p, q) => q.A.pv > p.A.pv ? q : p), b = Q.reduce((p, q) => q.A.pv < p.A.pv ? q : p); o.push('Quien menos velocidad pierde es ' + a.n + ' (' + pc(a.A.pv) + ') y quien más, ' + b.n + ' (' + pc(b.A.pv) + '); la media, ' + pc(media(Q.map(f => f.A.pv))) + '.'); }
  const R = V.filter(f => f.A.lonm); if (R.length > 1) o.push('Longitud de paso media: ' + T2(media(R.map(f => f.A.lonm))) + ' m. Frecuencia media: ' + T2(media(R.map(f => f.A.frem))) + ' pasos/s.');
  const B = V.filter(f => f.pb); if (B.length > 1) { const k = B.filter(f => f.A.fin < f.pb + 1e-9).length; if (k) o.push(k === 1 ? 'Una persona iguala o mejora su mejor marca.' : k + ' igualan o mejoran su mejor marca.'); }
  return o.join(' ');
}
async function informeCarrera(x) {
  const C = soloCon(x.C), B = informeBloques(C, x), g = B.V[0], tit = [C.prueba, C.ronda].filter(Boolean).join(' · ') || 'Carrera', dat = [['Atletas', String(C.filas.length)], ['Parciales', TS().esVallas(C.prueba) ? 'en cada valla' : C.P.length < 2 ? 'solo la llegada' : C.P.every((m, i) => Math.abs(m - C.P[0] * (i + 1)) < 0.01) ? 'cada ' + C.P[0] + ' m' : C.P.slice(0, -1).join(', ') + ' m']].concat(C.viento ? [['Viento', C.viento + ' m/s']] : [], C.sx ? [['Categoría', C.sx === 'H' ? 'Hombres' : C.sx === 'M' ? 'Mujeres' : C.sx]] : [], C.met ? [['Meteo', C.met]] : [], B.M ? [['Media de la carrera', fTu(B.M.fin)]] : []);
  const p = await hojaNueva({ tit: 'Informe ' + tit + ' ' + (C.dia || ''), autor: x.firma }), c = cabecera(p, { rot: 'Informe de carrera', tit, linea: [C.compe, C.lugar, fLarga(C.dia)].filter(Boolean).join(' · '), res: g ? [fTs(g.A.fin), g.c] : null, datos: dat, firma: x.firma, sub: x.sub, con: x.con, logo: x.logo, vid: C.vid, corta: [tit, C.compe, fCorta(C.dia)].filter(Boolean).join(' · ') }), N = maqueta(p, B.F, c, c.pie);
  return { doc: p.doc, hojas: N, nombre: archivo([C.prueba, C.ronda, C.compe, C.dia]) };
}

// ---------- parciales desde un CSV o pegados de Excel ----------
const COLS = [[/^(atleta|nombre|name|athlete|corredor.*|apellidos.*)$/, 'n'], [/^(calle|lane|c)$/, 'calle'], [/^(tr|rt|reaccion|tiempo de reaccion|reaction.*)$/, 'tr'], [/^(marca|final|oficial|resultado|mark|result|tiempo( final| oficial)?)$/, 'of'], [/^(pb|mmp|mejor marca( personal)?|sb personal)$/, 'pb'], [/^(sb|mmt|mejor marca (de la )?temporada|marca (de la )?temporada)$/, 'sb'], [/^(puesto|pos|posicion|rank|#|n|no|num|dorsal|bib|club|equipo|pais)$/, '_']];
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
  const X = TS(), filas = ls.slice(1).map(par).map(c => { const f = { n: '', t: P0.map(() => null), p: P0.map(() => null), ap: {} }; K.forEach((k, i) => { const v = (c[i] || '').trim(); if (!v) return; if (k.k === 'n') f.n = f.n ? f.n + ' ' + v : v; else if (k.k === 'calle') f.calle = v; else if (k.k === 'tr') f.tr = num(v); else if (k.k === 'of' || k.k === 'pb' || k.k === 'sb') f[k.k] = X.tiempo(v); else if (k.k === 't' || k.k === 'h') f.t[P0.indexOf(k.m)] = X.tiempo(v); else if (k.k === 'p') { const j = P0.indexOf(k.m); if (j >= 0) f.p[j] = num(v); } else if (k.k === 'ap') f.ap[k.a] = v.replace('.', ','); }); return f; }).filter(f => f.n && !/^(media|promedio|average|mean)$/.test(llano(f.n)));
  if (!filas.length) return { mal: 'No hay ninguna fila con nombre.' };
  // parciales o acumulados: si los tiempos no van siempre a más, son parciales y se suman; los pasos, al revés
  const cre = L => { const Q = L.filter(ok); return Q.length > 1 && Q.every((v, i) => !i || v > Q[i - 1]); }, conT = filas.filter(f => f.t.filter(ok).length > 1), parc = T.some(k => k.par) || (conT.length && conT.filter(f => { const Q = f.t.filter(ok); return !cre(f.t) || Q[Q.length - 1] < Q[0] * 1.6; }).length > conT.length / 2); if (parc) filas.forEach(f => { let a = 0; f.t = f.t.map(v => a == null || v == null ? a = null : a = Math.round((a + v) * 1000) / 1000); });
  const conP = filas.filter(f => f.p.filter(ok).length > 2), pAcu = conP.length && conP.every(f => { const Q = f.p.filter(ok); return cre(f.p) && Q[Q.length - 1] > Q[0] * 3; }); if (pAcu) filas.forEach(f => { let u = 0; f.p = f.p.map(v => { if (v == null) { u = null; return null; } const r = u == null ? null : v - u; u = v; return r; }); });
  filas.forEach(f => { if (!f.p.some(ok)) f.p = []; if (!Object.keys(f.ap).length) delete f.ap; }); return { P: P0, val, filas, parc: !!parc, pAcu: !!pAcu, av };
}
function aCSV(C) {   // para guardar o rellenar en Excel (; y coma decimal)
  const X = TS(), h = X.esVallas(C.prueba), H_ = C.P.map((m, i) => h ? (i === C.P.length - 1 ? 'Meta' : 'H' + (i + 1)) : String(m)), q = s => /[;"\n]/.test(String(s)) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s == null ? '' : s), c = v => ok(v) ? String(Math.round(v * 1000) / 1000).replace('.', ',') : '', A = ['c1d', 'c1i', 'v1d', 'v1i', 'c2d', 'c2i', 'v2d', 'v2i'], An = ['Contacto sin d', 'Contacto sin i', 'Vuelo sin d', 'Vuelo sin i', 'Contacto con d', 'Contacto con i', 'Vuelo con d', 'Vuelo con i'];
  return '\ufeff' + [['Atleta', 'Calle', 'TR'].concat(H_, ['Marca', 'MMP', 'MMT'], h ? [] : H_.map(s => 'Pasos ' + s), An)].concat(C.filas.map(f => [f.n, f.calle || '', c(num(f.tr))].concat(C.P.map((_, i) => c(num(f.t[i]))), [c(num(f.of)), c(num(f.pb)), c(num(f.sb))], h ? [] : C.P.map((_, i) => c(num((f.p || [])[i]))), A.map(k => (f.ap || {})[k] || '')))).map(l => l.map(q).join(';')).join('\r\n');
}

// ---------- lo que usa la pantalla ----------
function refsCarrera(C0, otras) {   // con qué se puede comparar la media de una carrera: otra guardada de la misma prueba o la franja de Athlete First
  const C = soloCon(C0), L = [], V = prepara(C).filter(f => f.A.fin); if (V.length < 2) return L; const fin = media(V.map(f => f.A.fin));
  (otras || []).forEach(o => { if (o.id === C.id || o.prueba !== C.prueba) return; const Q = o.filas.map(f => alPar(filaC(f, o.P), C.P)).filter(Boolean); if (Q.length > 1) L.push({ k: 'c:' + o.id, n: [o.compe || 'Carrera', o.ronda, fCorta(o.dia)].filter(Boolean).join(' · '), M: () => promedia(Q, 'Media ' + (o.compe || fCorta(o.dia))) }); });
  ['H', 'M'].filter(s => !C.sx || C.sx === s).forEach(s => { const M = mediaAF({ tipo: 'compe', d: { prueba: C.prueba } }, { P: C.P, fin }, s); if (M) L.push({ k: 'af' + s, n: 'Athlete First · ' + (s === 'H' ? 'hombres' : 'mujeres') + ' de ' + TS().fT(fin), M: () => Object.assign(M, { nota: 'Su franja de marca, con el tiempo medio de esta carrera. Athlete First' }) }); });
  return L;
}
function puntosDe(prueba, tramo) {   // las distancias donde se toma el tiempo
  const X = TS(); if (X.esVallas(prueba)) return X.VALLAS_P[prueba] ? X.puntos({ prueba }) : []; if (X.TRAMOS[prueba]) return X.puntos({ prueba, tramo: +tramo || X.TRAMOS[prueba][0] }); const D = parseFloat(prueba); if (!(D > 0)) return []; const P = [], s = +tramo > 0 ? +tramo : 50; for (let m = s; m < D; m += s) P.push(m); P.push(D); return P;
}
async function hojasImg(bytes, pdfjs, ancho, cada) {   // vista previa: cada hoja, una imagen
  const doc = await pdfjs.getDocument({ data: bytes.slice(0) }).promise, L = [];
  for (let i = 1; i <= doc.numPages; i++) { const pg = await doc.getPage(i), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: ancho / v0.width }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); await pg.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; L.push(c.toDataURL('image/jpeg', 0.85)); c.width = c.height = 0; if (cada) cada(L); }
  try { doc.destroy(); } catch (_) { } return L;
}
G.INF = { informeAtleta, informeCarrera, comparadores, valora, valoraCarrera, refsCarrera, puntosDe, filaDe, analiza, promedia, leeMedia, leeCSV, aCSV, prepara, corta, hojasImg, carga, nomD, limpia };
})(window);
