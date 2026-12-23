// Diario de lesión: el dolor de 0 a 10 en 5 momentos del día, la media, la tendencia (3 días frente a 3), la gráfica con la raya del 5
// y la tabla. Lo usan la app del atleta (va dentro del «ATL …») y la del entrenador (archivo aparte, igual que este).
// Se guarda en la colección «lesion» del almacén (dato de salud: solo con sí a la 2 del anexo 3):
// {id, dia: primer día, z: la molestia, lado, fin: día en que se cierra o null, d: {día: {m: [5 números o null], nota, hecho: [...]}}}
(function (G) {
  'use strict';
  const MOM = [['Al levantarte', 'en «¿Cómo te levantas hoy?»'], ['Antes del entreno', 'al empezar la sesión'], ['Después de calentar', 'al acabar el calentamiento'],
    ['Al final del entreno', 'al terminar la sesión'], ['Al acostarte', 'por la noche']];
  const MOMC = ['Al levan.', 'Antes', 'Tras calen.', 'Al final', 'Al acost.'];
  const HECHO = [['pers', 'Personales'], ['fisio', 'Fisio'], ['hielo', 'Hielo'], ['compex', 'Compex'], ['desc', 'Descanso']];
  const LADO = { izq: 'izquierda', der: 'derecha', dos: 'las dos' };
  const MESC = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const num = v => { const n = +String(v == null ? '' : v).replace(',', '.'); return isFinite(n) ? n : 0; };
  const add = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const fC = s => { const d = new Date(s + 'T12:00:00Z'); return d.getUTCDate() + ' ' + MESC[d.getUTCMonth()]; };
  const f1 = v => v == null || !isFinite(v) ? '—' : (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const key = m => String((m && m.z) || '') + '|' + String((m && m.lado) || '');
  const nombre = it => String((it && it.z) || 'Lesión') + (it && LADO[it.lado] ? ' (' + LADO[it.lado] + ')' : '');
  const vacio = () => [null, null, null, null, null];

  function media(x) { const v = ((x && x.m) || []).filter(y => y != null && y !== '').map(num); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }
  // los días con algún momento apuntado, en orden, hasta «hasta» incluido
  function serie(it, hasta) {
    const d = (it && it.d) || {};
    return Object.keys(d).filter(k => (!hasta || k <= hasta) && media(d[k]) != null).sort().map(k => ({ dia: k, v: media(d[k]), x: d[k] }));
  }
  // la media de los 3 últimos días con datos frente a la de los 3 anteriores: cambia si se mueve medio punto o más
  function tendencia(S) {
    const u = S.slice(-3), p = S.slice(-6, -3);
    if (!u.length || !p.length) return { tend: null };
    const m = L => L.reduce((a, b) => a + b.v, 0) / L.length, ult = m(u), prev = m(p), dif = ult - prev;
    return { ult, prev, dif, tend: dif >= 0.5 ? 'sube' : dif <= -0.5 ? 'baja' : 'igual' };
  }
  // sube: más de 5 y subiendo (rojo) · alto: más de 5 (adaptar) · baja: bajando (ánimo) · subeBajo: sube, aún en 5 o menos · bien
  // lim: por encima, hay que adaptar el entreno (5 por defecto; el entrenador lo puede cambiar en sus Ajustes)
  function estado(it, hasta, lim) {
    lim = lim == null ? 5 : num(lim);
    const S = serie(it, hasta), T = tendencia(S), ul = S[S.length - 1] || null, alto = !!(ul && ul.v > lim);
    const caso = !ul ? 'nuevo' : alto && T.tend === 'sube' ? 'sube' : alto ? 'alto' : T.tend === 'baja' ? 'baja' : T.tend === 'sube' ? 'subeBajo' : 'bien';
    return Object.assign({ S, ul, alto, caso, lim, primero: S[0] || null }, T);
  }
  const abiertos = L => (L || []).filter(it => !it.fin).sort((a, b) => String(b.dia).localeCompare(String(a.dia)));
  const abierto = (L, k) => abiertos(L).find(it => key(it) === k) || null;
  function nuevoId() { let s = 'les'; const c = 'abcdefghijkmnpqrstuvwxyz23456789'; for (let i = 0; i < 9; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }
  const nuevo = (z, lado, dia) => ({ id: nuevoId(), dia, z: String(z || '').slice(0, 60), lado: lado || '', fin: null, d: {} });
  function diaDe(it, dia) { const d = it.d || (it.d = {}), x = d[dia] || (d[dia] = { m: vacio() }); if (!Array.isArray(x.m) || x.m.length !== 5) x.m = vacio(); return x; }
  function pon(it, dia, i, v) { diaDe(it, dia).m[i] = v == null ? null : Math.max(0, Math.min(10, num(v))); return it; }
  // días seguidos, acabando en «d», con la molestia «k» en «min» o más; R = {día: {bien}} (los registros de un atleta)
  function racha(R, k, d, min) {
    let n = 0;
    for (let i = 0; i < 120; i++) { const b = ((R || {})[add(d, -i)] || {}).bien, m = b && (b.mol || []).find(x => key(x) === k); if (m && num(m.v) >= min) n++; else break; }
    return n;
  }

  // ---- lo que se pinta (igual en las dos apps)
  const TEND = { sube: '↑ sube', baja: '↓ baja', igual: '= igual' };
  function kpis(E) {
    const t = E.tend, cl = t === 'sube' ? 'lz-mal' : t === 'baja' ? 'lz-bien' : '';
    return '<div class="lz-kpis"><div class="' + (E.alto ? 'lz-mal' : 'lz-osc') + '"><span>Último día' + (E.ul ? ' · ' + fC(E.ul.dia) : '') + '</span><b>' + f1(E.ul && E.ul.v) + '</b><span>de 10</span></div>'
      + '<div class="' + cl + '"><span>Tendencia</span><b>' + (t ? TEND[t] : '—') + '</b><span>' + (t ? (E.dif > 0 ? '+' : E.dif < 0 ? '−' : '') + f1(Math.abs(E.dif)) + ' en 3 días' : 'con 4 días o más') + '</span></div>'
      + '<div><span>Primer día</span><b>' + f1(E.primero && E.primero.v) + '</b><span>' + (E.primero ? fC(E.primero.dia) : '—') + '</span></div></div>';
  }
  const fL = v => String(num(v)).replace('.', ',');
  function caso(E, quien) {
    const at = quien === 'at', u = E.ul ? f1(E.ul.v) : '', L = fL(E.lim == null ? 5 : E.lim);
    const C = {
      sube: ['lz-mal', 'Más de ' + L + ' y subiendo · hay que cambiar más el entreno', (at ? 'El último día, ' : 'Último día, ') + u + ', y sube desde hace 3 días.' + (at ? ' Tu entrenador lo ve en su revisión de la mañana.' : '')],
      alto: ['lz-mal', 'Más de ' + L + ' · hay que adaptar el entreno', 'El último día, ' + u + '.' + (E.tend === 'baja' ? ' Va bajando.' : '')],
      baja: ['lz-bien', 'Bajando · ' + (at ? 'vas bien' : 'va bien'), 'De ' + f1(E.primero && E.primero.v) + ' a ' + u + ', y ya en ' + L + ' o menos.' + (at ? '' : ' Buen momento para enviarle ánimo.')],
      subeBajo: ['lz-am', 'Sube, aún en ' + L + ' o menos', 'El último día, ' + u + '. Si pasa de ' + L + ', hay que adaptar el entreno.'],
      bien: ['lz-neu', 'En ' + L + ' o menos', 'El último día, ' + u + '.'],
      nuevo: ['lz-neu', 'Diario recién abierto', at ? 'Apunta tu dolor en los 5 momentos del día: la media es tu dato del día.' : 'Aún no ha apuntado ningún día.']
    }[E.caso];
    return '<div class="lz-caso ' + C[0] + '"><b>' + esc(C[1]) + '</b><span>' + esc(C[2]) + '</span></div>';
  }
  // línea día a día (como la maqueta): línea oscura, puntos y números en rojo por encima del límite, raya roja del límite,
  // y la tendencia discontinua (media de los 3 días de antes → media de los 3 últimos): roja si sube, verde si baja
  function grafica(Sall, o) {
    o = o || {}; const lim = o.lim == null ? 5 : num(o.lim), S = Sall.slice(-(o.n || 14));
    if (!S.length) return '<p class="lz-mut">Aún no hay días apuntados.</p>';
    const W = 340, H = o.alto || 165, pt = 22, pb = 24, pl = 28, pr = 12, N = S.length, vs = S.map(p => p.v), T = tendencia(Sall);
    const lo = Math.max(0, Math.floor(Math.min(...vs, lim) - 1)), hi = Math.min(10, Math.ceil(Math.max(...vs, lim) + 1));
    const X = i => pl + (N === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (N - 1)), Y = v => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo));
    let s = '<svg class="lz-gr" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.titulo || 'Dolor día a día') + '">';
    [lo, (lo + hi) / 2, hi].forEach(v => { s += '<line x1="' + pl + '" x2="' + W + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="#9aa1ae" stroke-opacity=".35"/><text x="' + (pl - 5) + '" y="' + (Y(v) + 3.5).toFixed(1) + '" font-size="10" text-anchor="end" opacity=".65">' + fL(v) + '</text>'; });
    s += '<line x1="' + pl + '" x2="' + W + '" y1="' + Y(lim).toFixed(1) + '" y2="' + Y(lim).toFixed(1) + '" stroke="#dc2626" stroke-dasharray="5 4" stroke-width="1.8"/><text x="' + (W - 2) + '" y="' + (Y(lim) + 12).toFixed(1) + '" font-size="10" font-weight="800" class="lz-rj" text-anchor="end">' + fL(lim) + ' · adaptar</text>';
    s += '<path d="' + S.map((p, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join(' ') + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
    if (T.tend && N >= 2) {
      const a = Math.max(0, N - Math.min(6, Sall.length)), cT = T.tend === 'sube' ? '#dc2626' : T.tend === 'baja' ? '#16a34a' : '#8a92a3';
      s += '<path d="M' + X(a).toFixed(1) + ' ' + Y(T.prev).toFixed(1) + ' L' + X(N - 1).toFixed(1) + ' ' + Y(T.ult).toFixed(1) + '" fill="none" stroke="' + cT + '" stroke-width="2" stroke-dasharray="5 4" stroke-linecap="round"/>';
    }
    const corto = N > 8;
    S.forEach((p, i) => {
      const al = p.v > lim;
      s += '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(p.v).toFixed(1) + '" r="4.6" ' + (al ? 'fill="#dc2626"' : 'fill="currentColor"') + ' style="stroke:var(--card,#fff)" stroke-width="2"/>';
      s += '<text x="' + X(i).toFixed(1) + '" y="' + (Y(p.v) - 9).toFixed(1) + '" font-size="' + (N > 10 ? 9.5 : 11) + '" font-weight="800" text-anchor="middle"' + (al ? ' class="lz-rj"' : '') + '>' + f1(p.v) + '</text>';
      s += '<text x="' + X(i).toFixed(1) + '" y="' + (H - 7) + '" font-size="' + (corto ? 9.5 : 10) + '" text-anchor="middle" opacity=".75">' + (corto ? new Date(p.dia + 'T12:00:00Z').getUTCDate() : fC(p.dia)) + '</text>';
    });
    s += '</svg>';
    if (T.tend) s += '<p class="lz-mut lz-ley"><svg width="22" height="6" aria-hidden="true"><line x1="0" x2="22" y1="3" y2="3" stroke="' + (T.tend === 'sube' ? '#dc2626' : T.tend === 'baja' ? '#16a34a' : '#8a92a3') + '" stroke-dasharray="5 4" stroke-width="2"/></svg>Tendencia: ' + TEND[T.tend] + ' (los 3 últimos días frente a los 3 anteriores)</p>';
    return s;
  }
  // barras de los últimos días (la ficha del entrenador, como la maqueta): rojo por encima del límite, naranja de 3 al límite, gris por debajo
  const DSEM = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  function barras(it, hasta, o) {
    o = o || {}; const lim = o.lim == null ? 5 : num(o.lim), n = o.n || 7, d = (it && it.d) || {};
    const P = [...Array(n)].map((_, i) => { const dia = add(hasta, i - n + 1); return { dia, v: media(d[dia]) }; });
    const vs = P.map(p => p.v).filter(v => v != null);
    if (!vs.length) return '<p class="lz-mut">Aún no hay días apuntados en estos ' + n + ' días.</p>';
    const W = 340, H = o.alto || 150, pt = 20, pb = 24, pl = 28, hi = Math.min(10, Math.ceil(Math.max(...vs, lim) + 1)), bw = (W - pl) / n;
    const Y = v => pt + (H - pt - pb) * (1 - v / hi);
    let tx = '', s = '<svg class="lz-gr" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.titulo || 'Dolor de los últimos días') + '">';
    [0, hi].forEach(v => { s += '<line x1="' + pl + '" x2="' + W + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="#9aa1ae" stroke-opacity="' + (v ? '.35' : '.7') + '"/><text x="' + (pl - 5) + '" y="' + (Y(v) + 3.5).toFixed(1) + '" font-size="10" text-anchor="end" opacity=".65">' + v + '</text>'; });
    P.forEach((p, i) => {
      const cx = pl + i * bw + bw / 2, w = Math.min(28, bw * 0.62), dl = new Date(p.dia + 'T12:00:00Z').getUTCDay(), hoy = o.hoy && p.dia === o.hoy;
      if (p.v != null) {
        const y = Math.min(Y(p.v), Y(0) - 2), c = p.v > lim ? '#dc2626' : p.v >= 3 ? '#f59e0b' : '#d5d9e0';
        s += '<rect x="' + (cx - w / 2).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (Y(0) - y).toFixed(1) + '" rx="4" fill="' + c + '"/>';
        tx += '<text x="' + cx.toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" font-size="11.5" font-weight="800" text-anchor="middle">' + f1(p.v) + '</text>';
      } else s += '<text x="' + cx.toFixed(1) + '" y="' + (Y(0) - 5).toFixed(1) + '" font-size="10" text-anchor="middle" opacity=".45">—</text>';
      s += '<text x="' + cx.toFixed(1) + '" y="' + (H - 7) + '" font-size="10.5" text-anchor="middle"' + (hoy ? ' font-weight="800"' : ' opacity=".75"') + '>' + (hoy ? 'hoy' : DSEM[dl]) + '</text>';
    });
    s += '<line x1="' + pl + '" x2="' + W + '" y1="' + Y(lim).toFixed(1) + '" y2="' + Y(lim).toFixed(1) + '" stroke="#dc2626" stroke-dasharray="5 4" stroke-width="1.8"/><text x="' + (pl - 5) + '" y="' + (Y(lim) + 3.5).toFixed(1) + '" font-size="10" font-weight="800" class="lz-rj" text-anchor="end">' + fL(lim) + '</text>';
    return s + tx + '</svg>';
  }
  const celda = v => v == null || v === '' ? '<td class="lz-vac">·</td>' : '<td' + (num(v) > 5 ? ' class="lz-alto"' : '') + '>' + num(v) + '</td>';
  function tabla(S, o) {
    o = o || {}; const L = S.slice(-(o.n || 7)).reverse();
    if (!L.length) return '';
    const H = {}; HECHO.forEach(([k, n]) => H[k] = n);
    return '<div class="lz-tw"><table class="lz-t"><thead><tr><th>Día</th>' + MOMC.map(t => '<th>' + t + '</th>').join('') + '<th>Media</th></tr></thead><tbody>'
      + L.map(p => {
        const x = p.x || {}, nota = String(x.nota || '').trim(), he = (x.hecho || []).map(k => H[k] || k).join(', ');
        return '<tr><td>' + fC(p.dia) + '</td>' + (x.m || vacio()).map(celda).join('') + '<td class="lz-med' + (p.v > 5 ? ' lz-alto' : '') + '">' + f1(p.v) + '</td></tr>'
          + (nota || he ? '<tr class="lz-nota"><td colspan="7">' + (nota ? '«' + esc(nota) + '»' : '') + (nota && he ? ' · ' : '') + (he ? 'Ha hecho: ' + esc(he) : '') + '</td></tr>' : '');
      }).join('') + '</tbody></table></div>';
  }
  const CSS = '.lz-kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.lz-kpis>div{display:flex;flex-direction:column;gap:1px;border-radius:12px;padding:9px 10px;background:rgba(127,135,150,.12)}'
    + '.lz-kpis span{font-size:11.5px;font-weight:700;opacity:.8}.lz-kpis b{font-size:20px;line-height:1.2}.lz-kpis .lz-mal{background:#fdecec;color:#9b1c1c}.lz-kpis .lz-bien{background:#e8f5ec;color:#14532d}.lz-kpis .lz-osc{background:#1d2330;color:#fff}'
    + '.lz-caso{display:flex;flex-direction:column;gap:3px;border-radius:12px;padding:10px 12px;font-size:13.5px;line-height:1.4}.lz-caso b{font-size:12px;text-transform:uppercase;letter-spacing:.04em}'
    + '.lz-caso.lz-mal{background:#fdecec;color:#7f1d1d}.lz-caso.lz-bien{background:#e8f5ec;color:#14532d}.lz-caso.lz-am{background:#fff4d6;color:#5c3d00}.lz-caso.lz-neu{background:rgba(127,135,150,.12)}'
    + 'svg.lz-gr{width:100%;height:auto;display:block;overflow:visible}svg.lz-gr text{fill:currentColor;font-family:inherit}svg.lz-gr text.lz-rj{fill:#dc2626}.lz-ley{display:flex;align-items:center;gap:6px;margin-top:2px;font-size:12px}.lz-mut{opacity:.7;font-size:13px;margin:0}'
    + '.lz-tw{overflow-x:auto;margin:0 -2px}.lz-t{width:100%;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums}.lz-t th{font-size:10.5px;font-weight:800;opacity:.7;text-align:center;padding:4px 2px;line-height:1.2}'
    + '.lz-t th:first-child,.lz-t td:first-child{text-align:left;white-space:nowrap}.lz-t td{text-align:center;padding:6px 2px;border-top:1px solid rgba(127,135,150,.25)}.lz-t td.lz-med{font-weight:800}.lz-t td.lz-alto{color:#dc2626;font-weight:800}'
    + '.lz-t td.lz-vac{opacity:.4}.lz-t tr.lz-nota td{border-top:0;padding-top:0;text-align:left;font-size:12px;opacity:.8;white-space:normal;overflow-wrap:anywhere}'
    + '@media (prefers-color-scheme:dark){.lz-kpis .lz-mal,.lz-caso.lz-mal{background:#3b1518;color:#fca5a5}.lz-kpis .lz-bien,.lz-caso.lz-bien{background:#12301f;color:#86efac}.lz-caso.lz-am{background:#3a2a0c;color:#fde68a}.lz-kpis .lz-osc{background:#e8ebf2;color:#1d2330}}';
  G.LZ = { MOM, MOMC, HECHO, LADO, key, nombre, media, serie, tendencia, estado, abiertos, abierto, nuevo, diaDe, pon, racha, kpis, caso, grafica, barras, tabla, fC, f1, fL, CSS };
})(typeof window !== 'undefined' ? window : this);
