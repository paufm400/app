// Salud y entrenamiento invisible: lo que se hace fuera de la pista (fisio, psicología…), el ciclo (opcional), «¿Te encuentras mal?»,
// el recuento del mes y de la temporada, lo que está pasando ahora (una readaptación), los personales y las pruebas e informes.
// Lo usan la app del atleta (va dentro del «ATL …») y la del entrenador (archivo aparte, igual que este).
// Se guarda en la colección «salud» del almacén (dato de salud: solo con sí a la 2 del anexo 3). Tipos de registro:
//  día:       {id:'dia'+AAAAMMDD, dia, tipo:'dia', inv:{fis:1…}, regla:true|false, sint:[…], enf:false|{t, otra, temp, entr}}
//  ahora:     {id, dia: desde, tipo:'aho', que, sem: semanas, quien, ind: lo que puede y no puede hacer, fin: día o null}
//  personal:  {id, dia, tipo:'per', n, dosis, dias:[0-6, 0 = lunes], hasta, origen, fin}
//  documento: {id, dia, tipo:'doc', cat, n, nota, val:[{n,v,u}], esf:{vo2,fc,vu1,vu1v,vu2,vu2v}, arch:[{fid,n,tipo}], ver:'ent'|'yo'}
// Todo se guarda en el Google del entrenador (como el resto de la app): «ver: 'yo'» hace que no le salga en su app.
(function (G) {
  'use strict';
  // [clave, en el botón, en el recuento, color, cuenta veces (v) o días (d)]
  const INV = [['fis', 'Fisio', 'Fisio', '#0d9488', 'v'], ['psi', 'Psicología', 'Psicología', '#7c3aed', 'v'], ['nut', 'Nutrición', 'Nutrición', '#16a34a', 'v'],
    ['sup', 'Suplementación', 'Suplementación', '#475569', 'd'], ['rec', 'Botas, pistola, compex', 'Recuperación', '#2f5fd0', 'v'], ['otr', 'Otro', 'Otro', '#64748b', 'v']];
  const SINT = [['dol', 'Dolor'], ['can', 'Cansancio'], ['hin', 'Hinchazón'], ['ani', 'Ánimo bajo'], ['nad', 'Nada']];
  const ENF = [['res', 'Resfriado'], ['fie', 'Fiebre'], ['gas', 'Gastroenteritis'], ['otr', 'Otra cosa']];
  const ENTR = [['si', 'Sí'], ['suave', 'Suave'], ['no', 'No']];
  const CAT = [['ana', 'Analítica', 'ANA', '#be123c'], ['esf', 'Prueba de esfuerzo', 'ESF', '#c2410c'], ['rm', 'Resonancia', 'RM', '#1d2330'], ['eco', 'Ecografía', 'ECO', '#0f766e'],
    ['fis', 'Valoración del fisio', 'FIS', '#22a35a'], ['med', 'Informe médico', 'MED', '#2f5fd0'], ['otro', 'Otro', 'DOC', '#64748b']];
  const FILT = [['todo', 'Todo', null], ['ana', 'Analíticas', ['ana']], ['esf', 'Esfuerzo', ['esf']], ['img', 'Imagen', ['rm', 'eco']], ['fis', 'Fisio', ['fis']], ['med', 'Médico', ['med', 'otro']]];
  const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const MESC = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const COLS = { reg: '#f472b6', enf: '#fb923c', les: '#dc2626' };

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const p2 = n => String(n).padStart(2, '0');
  const dt = s => new Date(s + 'T12:00:00Z');
  const iso = d => d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate());
  const addD = (s, n) => { const d = dt(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const dif = (a, b) => Math.round((dt(b) - dt(a)) / 864e5);
  const fC = s => { const d = dt(s); return d.getUTCDate() + ' ' + MESC[d.getUTCMonth()]; };
  const fL = s => { const d = dt(s); return d.getUTCDate() + ' ' + MESC[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
  const coma = v => String(v).replace('.', ',');
  const num = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : null; };
  const wd = s => (dt(s).getUTCDay() + 6) % 7;
  const diaId = d => 'dia' + String(d).replace(/-/g, '');
  const tipo = (L, t) => (L || []).filter(x => x && x.tipo === t);
  const diaDe = (L, d) => (L || []).find(x => x && x.id === diaId(d)) || null;
  const nuevoDia = d => ({ id: diaId(d), dia: d, tipo: 'dia' });
  const rid = p => p + (Math.random().toString(36).slice(2) + '000000000').slice(0, 9);
  const temporada = h => { const y = +h.slice(0, 4), m = +h.slice(5, 7); return (m >= 9 ? y : y - 1) + '-09-01'; };
  const mesDe = h => h.slice(0, 8) + '01';
  const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];
  const nomInv = k => (INV.find(x => x[0] === k) || [])[2] || k;

  // ---------- el día: entrenamiento invisible, regla y enfermedad ----------
  const invDe = x => x && x.inv ? INV.filter(([k]) => x.inv[k]).map(([k]) => k) : [];
  function invTxt(x) { const k = invDe(x); return k.length ? lista(k.map(c => nomInv(c).toLowerCase())) : ''; }

  // ---------- ciclo (opcional): día del ciclo, fase y la próxima regla con los 3 últimos ciclos ----------
  function ciclo(L, h) {
    const R = tipo(L, 'dia').filter(x => x.regla === true).map(x => x.dia).sort();
    if (!R.length) return null;
    const set = new Set(R), ini = R.filter(d => d <= h && ![1, 2, 3].some(k => set.has(addD(d, -k))));
    if (!ini.length) return null;
    const u = ini[ini.length - 1], lens = [];
    for (let i = 1; i < ini.length; i++) { const n = dif(ini[i - 1], ini[i]); if (n >= 18 && n <= 45) lens.push(n); }
    const ult = lens.slice(-3), len = ult.length ? Math.round(ult.reduce((a, b) => a + b, 0) / ult.length) : 28;
    const dia = dif(u, h) + 1, ov = len - 14, hoyR = set.has(h);
    let fk = dia <= 5 || hoyR ? 0 : dia < ov - 1 ? 1 : dia <= ov + 1 ? 2 : 3;
    const FASE = ['Fase menstrual', 'Fase folicular', 'Ovulación', 'Fase lútea'];
    let fase = FASE[fk] + (fk === 3 && dia > len - 3 ? ' (final)' : '');
    // las 4 partes de la barra (días de cada fase en un ciclo de «len» días)
    const seg = [5, Math.max(1, ov - 7), 3, Math.max(1, len - ov - 1)];
    let dur = 0; while (set.has(addD(u, dur))) dur++;
    return { ini: u, dia, len, lens: ult, fase, fk, seg, prox: addD(u, len), hoyR, dur };
  }
  function cicloHTML(c, h, o) {
    o = o || {};
    const tot = c.seg.reduce((a, b) => a + b, 0), pos = Math.min(c.dia, tot);
    const nomb = ['Menstrual', 'Folicular', 'Ovul.', 'Lútea'], colF = ['#f472b6', '#fbcfe8', '#f9a8d4', '#fce7f3'];
    let s = '<div class="sl-cic"><div class="sl-fila"><b class="sl-big">Día ' + c.dia + '</b><span class="sl-mut">' + esc(c.fase) + '</span></div>'
      + '<div class="sl-fases" role="img" aria-label="Día ' + c.dia + ' del ciclo, ' + esc(c.fase) + '">' + c.seg.map((n, i) => '<span style="flex:' + n + ';background:' + colF[i] + '">' + nomb[i] + '</span>').join('')
      + '<i style="left:calc(' + ((pos - 0.5) / tot * 100).toFixed(1) + '% - 2px)"></i></div>';
    const pr = c.prox < h ? 'Se esperaba hacia el ' + fC(c.prox) : 'Próxima regla, hacia el ' + fC(c.prox);
    const con = c.lens.length ? ' (con ' + (o.ent ? 'sus ' : 'tus ') + (c.lens.length === 1 ? 'último ciclo: ' : c.lens.length + ' últimos ciclos: ') + lista(c.lens.map(String)) + ' días)' : ' (con 28 días: cuando ' + (o.ent ? 'apunte' : 'apuntes') + ' más reglas, se ajusta a ' + (o.ent ? 'las suyas' : 'las tuyas') + ')';
    return s + '<p class="sl-mut">' + pr + con + '.</p></div>';
  }

  // ---------- enfermedad ----------
  // enfermo: «¿Te encuentras mal?» con «Sí» (aunque aún no haya dicho qué tiene); false es «No»
  const enfermo = e => !!(e && typeof e === 'object');
  const enfNom = e => !enfermo(e) ? '' : !e.t ? 'Se encuentra mal' : e.t === 'otr' && e.otra ? String(e.otra) : (ENF.find(x => x[0] === e.t) || ['', 'Otra cosa'])[1];
  function enfTxt(e, o) {
    if (!enfermo(e)) return '';
    o = o || {};
    let t = enfNom(e) + (e.t === 'fie' && num(e.temp) ? ' (' + coma(num(e.temp)) + ')' : '');
    if (e.entr === 'no') t += o.at ? ' · hoy no puedes entrenar' : ' · hoy no puede entrenar';
    else if (e.entr === 'suave') t += o.at ? ' · puedes entrenar suave' : ' · puede entrenar suave';
    else if (e.entr === 'si') t += o.at ? ' · puedes entrenar' : ' · puede entrenar';
    return t;
  }
  // días seguidos con enfermedad (un hueco de 1 día no corta)
  function episodios(L) {
    const D = tipo(L, 'dia').filter(x => enfermo(x.enf)).sort((a, b) => a.dia < b.dia ? -1 : 1), E = [];
    D.forEach(x => { const e = E[E.length - 1]; if (e && dif(e.fin, x.dia) <= 2) { e.fin = x.dia; e.dias.push(x); } else E.push({ ini: x.dia, fin: x.dia, dias: [x] }); });
    return E;
  }
  function enfUlt(L, h, o) {
    o = o || {};
    const E = episodios(L).filter(e => o.antesDe ? e.fin < o.antesDe : e.ini <= h), e = E[E.length - 1];
    if (!e) return '';
    const tipos = [...new Set(e.dias.map(x => enfNom(x.enf).toLowerCase()))], n = dif(e.ini, e.fin) + 1, sin = e.dias.filter(x => x.enf.entr === 'no').map(x => x.dia);
    const mismoMes = e.ini.slice(0, 7) === e.fin.slice(0, 7);
    const per = e.ini === e.fin ? 'el ' + fC(e.ini) : 'del ' + (mismoMes ? dt(e.ini).getUTCDate() : fC(e.ini)) + ' al ' + fC(e.fin);
    const sinT = !sin.length ? '' : sin.length === n ? '; sin entrenar' : sin.length === 1 ? '; el ' + dt(sin[0]).getUTCDate() + ', sin entrenar' : '; ' + sin.length + ' sin entrenar';
    return lista(tipos) + ', ' + per + ' (' + n + (n === 1 ? ' día' : ' días') + sinT + ')';
  }

  // ---------- recuento del mes o de la temporada ----------
  function recuento(L, les, desde, hasta) {
    const D = tipo(L, 'dia').filter(x => x.dia >= desde && x.dia <= hasta), c = {};
    INV.forEach(([k]) => { c[k] = D.filter(x => x.inv && x.inv[k]).length; });
    c.reg = D.filter(x => x.regla === true).length;
    c.enf = D.filter(x => enfermo(x.enf)).length;
    const dl = new Set();
    (les || []).forEach(it => { if (!it || !it.dia) return; const a = it.dia < desde ? desde : it.dia, b = it.fin && it.fin < hasta ? it.fin : hasta; for (let d = a; d <= b; d = addD(d, 1)) dl.add(d); });
    c.les = dl.size;
    return c;
  }
  function recuentoHTML(c, o) {
    o = o || {};
    const V = INV.filter(x => x[4] === 'v' && (x[0] !== 'otr' || c.otr)).map(x => [x[0], x[2], x[3]]);
    const D = [['sup', 'Suplementación', '#475569']].concat(o.regla || c.reg ? [['reg', 'Regla', COLS.reg]] : [], [['enf', 'Enfermedad', COLS.enf], ['les', 'Lesión', COLS.les]]);
    const bloque = (B, u1, uN) => { const mx = Math.max(1, ...B.map(([k]) => c[k] || 0));
      return B.map(([k, n, col]) => { const v = c[k] || 0; return '<div class="sl-rc"><span>' + n + '</span><span class="sl-rb"><i style="width:' + (v ? Math.max(4, v / mx * 100) : 0) + '%;background:' + col + '"></i></span><b>' + v + ' ' + (v === 1 ? u1 : uN) + '</b></div>'; }).join(''); };
    return '<div class="sl-rcs">' + bloque(V, 'vez', 'veces') + '<div class="sl-sep"></div>' + bloque(D, 'día', 'días') + '</div>';
  }
  function recuentoCorto(c) {
    const p = INV.filter(x => x[4] === 'v' && c[x[0]]).map(x => c[x[0]] + ' ' + x[2].toLowerCase());
    return p.length ? lista(p) : '';
  }

  // ---------- ahora mismo (readaptación en curso) ----------
  const ahoras = L => tipo(L, 'aho').filter(a => !a.fin).sort((a, b) => a.dia < b.dia ? 1 : -1);
  function ahoraSub(a, h) {
    const s = Math.floor(Math.max(0, dif(a.dia, h)) / 7) + 1, n = num(a.sem);
    return 'Desde el ' + fC(a.dia) + ' · semana ' + (n ? Math.min(s, n) + ' de ' + n : s) + (a.quien ? ' · lo lleva: ' + esc(a.quien) : '');
  }
  function ahoraHTML(a, h, o) {
    o = o || {};
    const mio = !o.pid && (o.quien === a.por || o.quien === 'ent');
    return '<div class="sl-aho"><b>' + esc(a.que || 'Readaptación') + '</b><span class="sl-mut">' + ahoraSub(a, h) + (a.por === 'ent' && !o.ent ? ' · lo puso tu entrenador' : a.por === 'at' && o.ent ? ' · lo puso desde su app' : '') + '</span>'
      + (a.ind ? '<span>' + esc(a.ind) + '</span>' : '')
      + (mio && o.act ? '<div class="sl-fila"><button class="sl-lnk" data-act="' + o.act + '" data-arg="aho|' + a.id + '">Cambiar</button><button class="sl-lnk" data-act="' + o.fin + '" data-arg="' + a.id + '">Ya ha terminado</button></div>' : '') + '</div>';
  }

  // ---------- personales ----------
  const perActivo = (p, h) => !p.fin && (!p.hasta || p.hasta >= h);
  const personales = (L, h) => tipo(L, 'per').filter(p => perActivo(p, h)).sort((a, b) => a.dia < b.dia ? -1 : 1);
  const perHoy = (L, h) => personales(L, h).filter(p => (p.dias || []).indexOf(wd(h)) >= 0);
  const diasTxt = d => !d || !d.length ? 'sin días' : d.length === 7 ? 'todos los días' : d.slice().sort().map(i => DIAS[i]).join(' · ');
  function perHTML(p, h, o) {
    o = o || {};
    const mio = o.pid ? p.pid === o.pid : (o.quien === p.por || o.quien === 'ent');
    const quien = p.por === 'ent' && p.pn ? (o.pid && p.pid === o.pid ? 'Lo pusiste tú' : esc(p.pn) + (p.pt ? ' (' + esc(String(p.pt).toLowerCase()) + ')' : '')) : p.por === 'ent' ? (o.ent && !o.pid ? 'Lo pusiste tú' : 'Tu entrenador') : (o.ent ? 'Lo añadió desde su app' : 'Lo añadiste tú');
    return '<div class="sl-per"><div class="sl-sp"><b>' + esc(p.n) + '</b>' + (p.dosis ? '<span>' + esc(p.dosis) + '</span>' : '')
      + '<span class="sl-mut">' + diasTxt(p.dias) + ' · ' + quien + (p.origen ? ' · ' + esc(p.origen) : '') + (p.hasta ? ' · hasta el ' + fC(p.hasta) : '') + '</span>'
      + (mio && o.act ? '<div class="sl-fila"><button class="sl-lnk" data-act="' + o.act + '" data-arg="per|' + p.id + '">Cambiar</button><button class="sl-lnk" data-act="' + o.fin + '" data-arg="' + p.id + '">Quitar</button></div>' : '') + '</div></div>';
  }

  // ---------- pruebas e informes ----------
  const catDe = k => CAT.find(x => x[0] === k) || CAT[CAT.length - 1];
  const docs = (L, o) => tipo(L, 'doc').filter(d => !(o && o.ent) || d.ver !== 'yo').sort((a, b) => a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : (b.t || 0) - (a.t || 0));
  const enFiltro = (d, f) => { const F = FILT.find(x => x[0] === f); return !F || !F[2] || F[2].indexOf(d.cat) >= 0; };
  const ESF = [['vo2', 'VO2 máx', 'ml/kg/min'], ['fc', 'FC máx', 'ppm'], ['vu1', 'VU1', 'ppm', 'vu1v'], ['vu2', 'VU2', 'ppm', 'vu2v']];
  function esfHTML(e) {
    const T = ESF.filter(([k]) => num(e[k]) != null).map(([k, n, u, kv]) => '<span><small>' + n + '</small><b>' + coma(num(e[k])) + '</b><small>' + u + (kv && num(e[kv]) != null ? ' · ' + coma(num(e[kv])) + ' km/h' : '') + '</small></span>');
    return T.length ? '<div class="sl-val">' + T.join('') + '</div>' : '';
  }
  function docHTML(d, o) {
    o = o || {};
    const c = catDe(d.cat), mio = o.quien === d.por || (o.quien === 'ent' && d.por === 'ent');
    const quien = o.ent ? (d.por === 'ent' ? 'Lo subiste tú' : 'Lo subió desde su app') : (d.por === 'ent' ? 'Lo subió tu entrenador' : 'Lo subiste tú');
    const vp = (d.verP || []).map(id => o.nomP ? o.nomP(id) : '').filter(Boolean);
    const ver = o.ent ? '' : (d.ver === 'yo' ? (vp.length ? ' · lo ve ' + esc(lista(vp)) : ' · solo lo ves tú') : ' · lo ve tu entrenador' + (vp.length ? ' y ' + esc(lista(vp)) : ''));
    let s = '<div class="sl-doc"><span class="sl-ico" style="background:' + c[3] + '" aria-hidden="true">' + c[2] + '</span><div class="sl-sp"><b>' + esc(d.n || c[1]) + '</b><span class="sl-mut">' + (d.n ? c[1] + ' · ' : '') + fL(d.dia) + ' · ' + quien + ver + '</span>';
    if (d.nota) s += '<span>' + esc(d.nota) + '</span>';
    const V = (d.val || []).filter(v => v && v.n && num(v.v) != null);
    if (V.length) s += '<div class="sl-val">' + V.map(v => '<span><small>' + esc(v.n) + '</small><b>' + coma(num(v.v)) + '</b><small>' + esc(v.u || '') + '</small></span>').join('') + '</div>';
    if (d.esf) s += esfHTML(d.esf);
    if (d.arch && d.arch.length) s += '<div class="sl-fila">' + d.arch.map(a => '<button class="sl-lnk" data-act="' + o.arch + '" data-arg="' + esc(a.fid) + '">' + (a.tipo === 'application/pdf' ? 'Abrir el PDF' : 'Ver la foto') + ' · ' + esc(a.n) + '</button>').join('') + '</div>';
    if (mio && o.borrar) s += '<div class="sl-fila"><button class="sl-lnk" data-act="' + o.borrar + '" data-arg="' + d.id + '">Borrar</button></div>';
    return s + '</div></div>';
  }
  // cada valor de las analíticas, en el tiempo (los que salen 2 veces o más)
  function analiticas(L, o) {
    const m = {};
    docs(L, o).filter(d => d.cat === 'ana').forEach(d => (d.val || []).forEach(v => {
      const n = String((v && v.n) || '').trim(), x = num(v && v.v); if (!n || x == null) return;
      const k = n.toLowerCase(); (m[k] || (m[k] = { n, u: v.u || '', pts: [] })).pts.push({ dia: d.dia, v: x });
    }));
    return Object.values(m).filter(s => s.pts.length >= 2).map(s => { s.pts.sort((a, b) => a.dia < b.dia ? -1 : 1); return s; });
  }
  const fN = v => { const a = Math.abs(v); return coma(a >= 100 ? Math.round(v) : a >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100); };
  // línea con el número en cada punto y el eje que se adapta a los datos
  function grafica(s) {
    const P = s.pts.slice(-8), W = 320, H = 132, X0 = 36, X1 = W - 8, YT = 20, YB = H - 24;
    let lo = Math.min(...P.map(p => p.v)), hi = Math.max(...P.map(p => p.v));
    const pad = (hi - lo) * 0.2 || Math.abs(hi) * 0.1 || 1; lo -= pad; hi += pad;
    const y = v => YB - (v - lo) / (hi - lo) * (YB - YT), sl = (X1 - X0) / P.length, x = i => X0 + sl * (i + 0.5);
    const tk = [lo, (lo + hi) / 2, hi];
    let g = '<svg class="sl-gr" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(s.n) + ': ' + P.map(p => coma(p.v)).join(', ') + '">';
    tk.forEach(t => { g += '<path d="M' + X0 + ' ' + y(t).toFixed(1) + 'H' + X1 + '" stroke="currentColor" stroke-opacity=".12"/><text x="' + (X0 - 4) + '" y="' + (y(t) + 3.5).toFixed(1) + '" text-anchor="end" class="sl-tk">' + fN(t) + '</text>'; });
    g += '<path d="' + P.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ') + '" fill="none" stroke="#be123c" stroke-width="2.5"/>';
    P.forEach((p, i) => {
      const d = dt(p.dia);
      g += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p.v).toFixed(1) + '" r="' + (i === P.length - 1 ? 5 : 3.5) + '" fill="#be123c" stroke="var(--card,#fff)" stroke-width="1.5"/>'
        + '<text x="' + x(i).toFixed(1) + '" y="' + (y(p.v) - 9).toFixed(1) + '" text-anchor="middle" class="sl-nv">' + coma(p.v) + '</text>'
        + '<text x="' + x(i).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" class="sl-tk">' + MESC[d.getUTCMonth()] + ' ' + String(d.getUTCFullYear()).slice(2) + '</text>';
    });
    return g + '</svg>';
  }
  const analiticasHTML = (L, o) => analiticas(L, o).map(s => '<div class="sl-an"><b>' + esc(s.n) + (s.u ? ' (' + esc(s.u) + ')' : '') + '</b>' + grafica(s) + '</div>').join('');

  // ---------- formularios (los mismos en las dos apps; se leen con lee…) ----------
  const val = id => { const e = typeof document !== 'undefined' && document.getElementById(id); return e ? String(e.value || '').trim() : ''; };
  const inp = (id, lab, v, extra) => '<label class="sl-lab" for="' + id + '">' + lab + '</label><input id="' + id + '" class="sl-in" value="' + esc(v == null ? '' : v) + '"' + (extra || '') + '>';
  function formAho(a, h, o) {
    a = a || {};
    return '<div class="sl-form">' + inp('sl-aq', 'Qué es', a.que, ' placeholder="Por ejemplo: readaptación del isquio derecho" maxlength="120"')
      + '<div class="sl-2"><div>' + inp('sl-ad', 'Desde', a.dia || h, ' type="date"') + '</div><div>' + inp('sl-as', 'Semanas previstas', a.sem, ' type="number" min="1" max="52" inputmode="numeric"') + '</div></div>'
      + inp('sl-aw', 'Quién lo lleva', a.quien, ' placeholder="Por ejemplo: ' + ((o && o.ent) ? 'su' : 'tu') + ' readaptador o ' + ((o && o.ent) ? 'su' : 'tu') + ' fisio" maxlength="80"')
      + '<label class="sl-lab" for="sl-ai">Qué ' + ((o && o.ent) ? 'puede' : 'puedes') + ' hacer y qué no</label><textarea id="sl-ai" class="sl-in" rows="3" maxlength="600" placeholder="Por ejemplo: correr hasta Z6; sin peso muerto rumano ni velocidad máxima">' + esc(a.ind || '') + '</textarea></div>';
  }
  function leeAho() {
    const r = { que: val('sl-aq'), dia: val('sl-ad'), sem: num(val('sl-as')), quien: val('sl-aw'), ind: val('sl-ai') };
    if (!r.que) return { err: 'Escribe qué es' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.dia)) return { err: 'Pon la fecha de inicio' };
    if (r.sem != null && (r.sem < 1 || r.sem > 52)) return { err: 'Semanas: de 1 a 52' };
    if (r.sem == null) delete r.sem; else r.sem = Math.round(r.sem);
    return r;
  }
  function formPer(p, h) {
    p = p || {};
    const D = p.dias || [];
    return '<div class="sl-form">' + inp('sl-pn', 'Ejercicio', p.n, ' placeholder="Por ejemplo: isometría de rodilla a 1 pierna · izquierda" maxlength="120"')
      + inp('sl-pd', 'Series, repeticiones o tiempo', p.dosis, ' placeholder="Por ejemplo: 3 × 5 s al 80 %" maxlength="80"')
      + '<span class="sl-lab">Qué días</span><div class="sl-dias" role="group" aria-label="Qué días">' + DIAS.map((d, i) => '<label class="sl-dia"><input type="checkbox" id="sl-pw' + i + '"' + (D.indexOf(i) >= 0 ? ' checked' : '') + '><span>' + d + '</span></label>').join('') + '</div>'
      + '<div class="sl-2"><div>' + inp('sl-ph', 'Hasta (si se acaba)', p.hasta, ' type="date"') + '</div><div>' + inp('sl-po', 'De dónde sale', p.origen, ' placeholder="Por ejemplo: de tu readaptador" maxlength="80"') + '</div></div></div>';
  }
  function leePer() {
    const dias = DIAS.map((d, i) => i).filter(i => { const e = typeof document !== 'undefined' && document.getElementById('sl-pw' + i); return !!(e && e.checked); });
    const r = { n: val('sl-pn'), dosis: val('sl-pd'), dias, hasta: val('sl-ph'), origen: val('sl-po') };
    if (!r.n) return { err: 'Escribe el ejercicio' };
    if (!dias.length) return { err: 'Marca al menos un día' };
    if (r.hasta && !/^\d{4}-\d{2}-\d{2}$/.test(r.hasta)) return { err: 'La fecha de fin no es válida' };
    if (!r.hasta) delete r.hasta;
    return r;
  }
  function formDoc(d, h, o) {
    d = d || {}; o = o || {};
    const cat = d.cat || 'ana', V = (d.val || []).concat([{}, {}, {}, {}]).slice(0, Math.max(4, (d.val || []).length + 1)), e = d.esf || {};
    let s = '<div class="sl-form" data-cat="' + cat + '"><label class="sl-lab" for="sl-dc">Qué es</label><select id="sl-dc" class="sl-in" data-slcat>' + CAT.map(([k, n]) => '<option value="' + k + '"' + (k === cat ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>'
      + inp('sl-dn', 'Título (si quieres)', d.n, ' placeholder="Por ejemplo: analítica de sangre" maxlength="100"')
      + inp('sl-dd', 'Fecha', d.dia || h, ' type="date"');
    if (o.archivo) s += '<label class="sl-lab" for="sl-df">Foto o PDF (si lo tienes)</label><input id="sl-df" class="sl-in" type="file" accept="image/*,application/pdf"><span class="sl-mut">El informe, la hoja del fisio o las imágenes de la prueba. Hasta 8 MB.</span>';
    if (d.arch && d.arch.length) s += '<span class="sl-mut">Ya tiene: ' + d.arch.map(a => esc(a.n)).join(', ') + '</span>';
    s += '<div class="sl-sec-ana"><span class="sl-lab">Valores (si quieres verlos en una gráfica)</span>' + V.map((v, i) => '<div class="sl-3"><input id="sl-v' + i + 'n" class="sl-in" list="sl-vals" placeholder="Ferritina" value="' + esc(v.n || '') + '" aria-label="Valor ' + (i + 1) + '"><input id="sl-v' + i + 'v" class="sl-in" inputmode="decimal" placeholder="52" value="' + esc(v.v == null ? '' : coma(v.v)) + '" aria-label="Número ' + (i + 1) + '"><input id="sl-v' + i + 'u" class="sl-in" placeholder="ng/mL" value="' + esc(v.u || '') + '" aria-label="Unidad ' + (i + 1) + '"></div>').join('')
      + '<datalist id="sl-vals"><option value="Ferritina"><option value="Hemoglobina"><option value="Hematocrito"><option value="Hierro"><option value="Transferrina"><option value="Vitamina D"><option value="Vitamina B12"><option value="Testosterona"><option value="Cortisol"><option value="CK"></datalist>'
      + '<input type="hidden" id="sl-vn" value="' + V.length + '"></div>';
    s += '<div class="sl-sec-esf"><span class="sl-lab">Resultados (si quieres)</span><div class="sl-2">' + [['vo2', 'VO2 máx (ml/kg/min)'], ['fc', 'FC máx (ppm)'], ['vu1', 'VU1 (ppm)'], ['vu1v', 'VU1 (km/h)'], ['vu2', 'VU2 (ppm)'], ['vu2v', 'VU2 (km/h)']].map(([k, n]) => '<div>' + inp('sl-e' + k, n, e[k] == null ? '' : coma(e[k]), ' inputmode="decimal"') + '</div>').join('') + '</div></div>';
    s += '<label class="sl-lab" for="sl-dt">Lo que dice, en corto (si quieres)</label><textarea id="sl-dt" class="sl-in" rows="2" maxlength="600" placeholder="Por ejemplo: sobrecarga, sin rotura">' + esc(d.nota || '') + '</textarea>';
    if (!o.ent) s += '<span class="sl-lab">Quién lo puede ver</span><label class="sl-chk"><input type="checkbox" id="sl-dv"' + (d.ver === 'yo' ? '' : ' checked') + '> Tu entrenador</label>'
      + (o.staff || []).map(p => '<label class="sl-chk"><input type="checkbox" data-slp="' + esc(p.id) + '"' + ((d.verP || []).indexOf(p.id) >= 0 ? ' checked' : '') + '> ' + esc(p.nom) + (p.tipo ? ' (' + esc(String(p.tipo).toLowerCase()) + ')' : '') + '</label>').join('')
      + '<span class="sl-mut">Se guarda en el Google de tu entrenador, como todo lo de la app. Si quitas su marca, no le sale en su app.' + ((o.staff || []).length ? ' Tu staff solo ve los documentos que marques aquí.' : ' Para dárselo también a tu fisio, tu readaptador o tu médico, dales tu salud en Info › Quién ve mis datos.') + '</span>';
    return s + '</div>';
  }
  function leeDoc() {
    const cat = val('sl-dc') || 'otro', r = { cat, n: val('sl-dn'), dia: val('sl-dd'), nota: val('sl-dt') };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.dia)) return { err: 'Pon la fecha' };
    if (cat === 'ana') {
      const n = +val('sl-vn') || 4, V = [];
      for (let i = 0; i < n; i++) { const a = val('sl-v' + i + 'n'), b = num(val('sl-v' + i + 'v')); if (a && b != null) V.push({ n: a.slice(0, 40), v: b, u: val('sl-v' + i + 'u').slice(0, 15) }); else if (a || val('sl-v' + i + 'v')) return { err: 'Cada valor necesita nombre y número' }; }
      if (V.length) r.val = V;
    }
    if (cat === 'esf') { const e = {}; ['vo2', 'fc', 'vu1', 'vu1v', 'vu2', 'vu2v'].forEach(k => { const x = num(val('sl-e' + k)); if (x != null) e[k] = x; }); if (Object.keys(e).length) r.esf = e; }
    const v = typeof document !== 'undefined' && document.getElementById('sl-dv');
    if (v) { r.ver = v.checked ? 'ent' : 'yo'; r.verP = Array.from(document.querySelectorAll('[data-slp]')).filter(x => x.checked).map(x => x.getAttribute('data-slp')).slice(0, 10); }
    if (!r.n) delete r.n; if (!r.nota) delete r.nota;
    return r;
  }
  if (typeof document !== 'undefined') document.addEventListener('change', e => { const s = e.target && e.target.closest && e.target.closest('[data-slcat]'); if (s) { const f = s.closest('.sl-form'); if (f) f.setAttribute('data-cat', s.value); } });

  const CSS = '.sl-mut{opacity:.72;font-size:13px}.sl-sp{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.sl-fila{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.sl-big{font-size:22px;font-weight:800}'
    + '.sl-lnk{background:none;border:0;padding:6px 0;color:#2f5fd0;font:inherit;font-size:14px;font-weight:700;cursor:pointer;text-align:left}'
    + '.sl-chips{display:flex;flex-wrap:wrap;gap:8px}.sl-chip{min-height:40px;padding:0 14px;border-radius:999px;font:inherit;font-size:13px;font-weight:700;cursor:pointer;background:var(--card,#fff);color:inherit;border:1px solid #d5d9e0}'
    + '.sl-chip[aria-pressed=true]{color:#fff;border-color:transparent}'
    + '.sl-fases{position:relative;display:flex;height:16px;border-radius:6px;overflow:visible;margin:10px 0 4px}.sl-fases span{font-size:10px;font-weight:700;color:#831843;display:flex;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap}'
    + '.sl-fases span:first-child{border-radius:6px 0 0 6px}.sl-fases span:last-child{border-radius:0 6px 6px 0}.sl-fases i{position:absolute;top:-4px;width:4px;height:24px;border-radius:2px;background:currentColor}'
    + '.sl-cic{display:flex;flex-direction:column;gap:4px}'
    + '.sl-rcs{display:flex;flex-direction:column;gap:7px}.sl-rc{display:grid;grid-template-columns:112px 1fr 74px;gap:8px;align-items:center;font-size:13px}.sl-rb{display:block;height:14px}.sl-rb i{display:block;height:14px;border-radius:4px}.sl-rc b{text-align:right;font-size:13px}.sl-sep{height:1px;background:rgba(127,135,150,.25);margin:3px 0}'
    + '.sl-aho{display:flex;flex-direction:column;gap:4px;background:#e6f5f3;color:#134e4a;border-radius:12px;padding:10px 12px}.sl-aho .sl-mut{opacity:.85}'
    + '.sl-per,.sl-doc{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid rgba(127,135,150,.2)}.sl-per:first-of-type,.sl-doc:first-of-type{border-top:0}'
    + '.sl-ico{flex:none;width:40px;height:40px;border-radius:12px;color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800}'
    + '.sl-val{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}.sl-val span{display:flex;flex-direction:column;background:rgba(127,135,150,.1);border-radius:10px;padding:6px 10px;min-width:72px}.sl-val b{font-size:18px}.sl-val small{font-size:11px;opacity:.75}'
    + '.sl-gr{width:100%;height:auto;display:block}.sl-gr text{fill:currentColor}.sl-tk{font-size:10px;opacity:.65}.sl-nv{font-size:11px;font-weight:800}.sl-an{display:flex;flex-direction:column;gap:2px;margin-top:6px}'
    + '.sl-form{display:flex;flex-direction:column;gap:6px}.sl-lab{font-size:13px;font-weight:700;margin-top:6px}.sl-in{width:100%;box-sizing:border-box;min-height:44px;border:1px solid #d5d9e0;border-radius:10px;padding:8px 10px;font:inherit;font-size:15px;background:var(--card,#fff);color:inherit}'
    + 'textarea.sl-in{min-height:64px}.sl-2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.sl-3{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:6px;margin-top:4px}'
    + '.sl-form:not([data-cat=ana]) .sl-sec-ana,.sl-form:not([data-cat=esf]) .sl-sec-esf{display:none}'
    + '.sl-dias{display:flex;gap:6px;flex-wrap:wrap}.sl-dia input{position:absolute;opacity:0;width:1px;height:1px}.sl-dia span{display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:10px;border:1px solid #d5d9e0;font-weight:800;cursor:pointer}'
    + '.sl-dia input:checked+span{background:#2f5fd0;border-color:#2f5fd0;color:#fff}.sl-dia input:focus-visible+span{outline:2px solid #2f5fd0;outline-offset:2px}'
    + '.sl-chk{display:flex;gap:10px;align-items:center;min-height:44px;font-size:15px}.sl-chk input{width:22px;height:22px}'
    + '@media (prefers-color-scheme:dark){.sl-aho{background:#12302c;color:#99f6e4}.sl-in,.sl-chip,.sl-dia span{border-color:#3a4150}}';

  G.SL = { INV, SINT, ENF, ENTR, CAT, FILT, DIAS, MESL, COLS, diaId, diaDe, nuevoDia, tipo, rid, addD, dif, wd, fC, fL, coma, num, temporada, mesDe, lista,
    invDe, invTxt, nomInv, ciclo, cicloHTML, enfermo, enfNom, enfTxt, episodios, enfUlt, recuento, recuentoHTML, recuentoCorto,
    ahoras, ahoraSub, ahoraHTML, personales, perHoy, perHTML, diasTxt, docs, enFiltro, catDe, docHTML, esfHTML, analiticas, grafica, analiticasHTML,
    formAho, leeAho, formPer, leePer, formDoc, leeDoc, CSS };
})(typeof window !== 'undefined' ? window : this);
