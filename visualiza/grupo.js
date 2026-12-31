// Ranking de grupo. El mismo archivo en «Salida y crono» y en «Visualiza tu carrera»: se edita en app-ranking/ y se copia con copia.sh.
window.Grupo = (() => {
  const DIRECCION = 'https://script.google.com/macros/s/AKfycbyK7QD0d9TjI3ft6fXY7qop6MtZOdeoNaHGc_OMF6JmltqdWMLIh2B-HePgVD7Q7dLvuA/exec'; // dirección /exec de Ranking.gs; vacía, el ranking no se ve
  const LL = 'ranking-grupo', esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const T = { grupo: 'Ese código no existe.', nombre: 'Pon un nombre o apodo de 2 a 20 letras.', pin: 'El PIN son 4 números.', otro: 'Ese nombre ya está en el grupo y el PIN no coincide. Si eres tú, prueba otra vez; si no, pon otro nombre.', espera: 'Demasiados intentos. Espera un cuarto de hora.', cerrado: 'El grupo está cerrado: pide a quien lo lleva que lo abra.', lleno: 'El grupo está lleno.', red: 'No hay conexión con el ranking. Tus marcas se guardan y se envían después.', ocupado: 'Hay mucha gente a la vez. Prueba otra vez.' };
  let S; try { S = JSON.parse(localStorage.getItem(LL)) || {}; } catch (e) { S = {}; } // por perfil del aparato: { g, id, k, n, cola }
  const guarda = () => { try { localStorage.setItem(LL, JSON.stringify(S)); } catch (e) {} };
  let o = null, tabla = null, de = null, prueba = null, mes = true, msg = '', manda = Promise.resolve(), tocada = false;
  const perfil = () => 'p' + (o.perfil ? o.perfil() : ''), yo = () => S[perfil()];
  async function pide(x) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 20000); let j;
    try { j = await (await fetch(DIRECCION, { method: 'POST', body: JSON.stringify({ app: o.app, ...x }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })).json(); } catch (e) { throw { code: 'red' }; } finally { clearTimeout(t); }
    if (!j.ok) throw { code: j.code }; return j.r;
  }
  const con = (y, x) => pide({ g: y.g, id: y.id, k: y.k, ...x });
  const mayor = p => /^s\|luces\|/.test(p);
  function orden(p, delMes) { // [{id, n, v, puesto}], con el mismo puesto si empatan
    const L = (tabla ? tabla.gente : []).map(m => ({ id: m.id, n: m.n, v: (m.x[p] || [])[delMes ? 1 : 0] })).filter(m => m.v != null).sort((a, b) => mayor(p) ? b.v - a.v : a.v - b.v);
    L.forEach((m, i) => { m.puesto = i && L[i - 1].v === m.v ? L[i - 1].puesto : i + 1; }); return L;
  }
  const fallo = (e, pf) => { if (e.code === 'pase' && S[pf]) { delete S[pf]; guarda(); tabla = null; msg = 'Tu PIN ha cambiado o ya no estás en el grupo. Entra otra vez.'; } else msg = T[e.code] || 'No se ha podido. Prueba otra vez.'; };
  function envia() { // lo pendiente y, de paso, la tabla al día. De uno en uno
    return manda = manda.then(async () => {
      const pf = perfil(), y = S[pf]; if (!y) return; const L = (y.cola || []).slice(0, 40);
      try { const r = await con(y, L.length ? { a: 'pon', m: L } : { a: 'ver' }); if (S[pf] === y) { y.cola = (y.cola || []).slice(L.length); guarda(); if (perfil() === pf) { tabla = r; de = pf; msg = ''; } } } catch (e) { if (S[pf] === y) fallo(e, pf); }
      pinta();
    });
  }
  // Una marca nueva. Si hay grupo, la manda y escribe en «el» cómo queda
  async function marca(p, v, el) {
    const y = o && DIRECCION && yo(); if (!y) return; y.cola = [...(y.cola || []), { p, v: Math.round(v * 100) / 100 }].slice(-200); guarda();
    if (el) el.textContent = 'Enviando al ranking…'; await envia(); if (!el) return;
    if ((y.cola || []).length || yo() !== y) { el.textContent = msg; return; }
    const L = orden(p, true), m = L.find(q => q.id === y.id); el.textContent = m ? `${tabla.grupo}, este mes: vas en el puesto ${m.puesto} de ${L.length}. Tu mejor marca: ${o.f(p, m.v)}.` : '';
  }
  function pinta() {
    if (!o || !DIRECCION) return; const el = o.el, y = yo(); if (de !== perfil()) tabla = null; const foco = document.activeElement && el.contains(document.activeElement) ? document.activeElement.id : null, borr = {}; for (const i of ['rgC', 'rgN', 'rgP']) { const q = document.getElementById(i); if (q) borr[i] = q.value; }
    const aviso = `<p id="rgMsg" role="status">${esc(msg)}</p>`;
    if (!y) {
      el.innerHTML = `<h2>Ranking de grupo</h2><p>Compite con tu grupo. ${o.que}</p><form id="rgF"><label>Código del grupo<input id="rgC" autocapitalize="none" autocomplete="off" spellcheck="false" maxlength="30"></label><div class="rg2"><label>Nombre o apodo<input id="rgN" autocomplete="off" maxlength="20"></label><label>PIN de 4 números<input id="rgP" inputmode="numeric" autocomplete="off" maxlength="4"></label></div><p class="rgs">Invéntate el PIN la primera vez. Con el mismo nombre y PIN entras también en la otra app y en otro móvil.</p><button class="lleno osc">Entrar en el grupo</button></form>${aviso}<p class="rgs">El grupo ve solo tu nombre o apodo y tus mejores marcas. Puedes salir cuando quieras y se borran.</p>`;
      document.getElementById('rgC').value = borr.rgC ?? (o.codigo || ''); document.getElementById('rgN').value = borr.rgN || (o.nombre ? o.nombre() : ''); document.getElementById('rgP').value = borr.rgP || '';
    } else {
      const P = o.pruebas(); if (!tocada || !P.some(p => p.k === prueba)) prueba = o.ahora(); if (!P.some(p => p.k === prueba)) prueba = P[0].k;
      const L = orden(prueba, mes), con = k => orden(k, mes).length, gs = [...new Set(P.map(p => p.de || ''))], ops = gs.map(q => { const h = P.filter(p => (p.de || '') === q).map(p => `<option value="${esc(p.k)}">${esc(p.n)}${con(p.k) ? ` (${con(p.k)})` : ''}</option>`).join(''); return q ? `<optgroup label="${esc(q)}">${h}</optgroup>` : h; }).join('');
      el.innerHTML = `<h2>Ranking · ${esc(tabla ? tabla.grupo : y.g)}</h2><label>Prueba<select id="rgS">${ops}</select></label><div class="rgb"><button class="rgk" id="rgM" aria-pressed="${mes}">Este mes</button><button class="rgk" id="rgT" aria-pressed="${!mes}">Siempre</button></div>${tabla ? L.length ? `<ol class="rgl">${L.map(m => `<li${m.id === y.id ? ' class="yo"' : ''}><b>${m.puesto}</b><span>${esc(m.n)}${m.id === y.id ? ' (tú)' : ''}</span><strong>${esc(o.f(prueba, m.v))}</strong></li>`).join('')}</ol>` : `<p>Todavía no hay marcas ${mes ? 'de este mes ' : ''}en esta prueba. Haz la primera.</p>` : '<p>Cargando…</p>'}${aviso}<p class="rgs">${o.cuenta}</p><div class="rgb"><button class="rgk" id="rgI">Invitar</button><button class="rgk" id="rgA">Actualizar</button></div><details id="rgD"><summary>Tu sitio en el grupo</summary><p>Estás como ${esc(y.n)}.${(y.cola || []).length ? ` Marcas por enviar: ${y.cola.length}.` : ''}</p><button class="rgk" id="rgX">Salir y borrar mis marcas</button>${tabla && tabla.cap ? `<h3>Llevas el grupo</h3><button class="rgk" id="rgZ">${tabla.cerrado ? 'Abrir el grupo' : 'Cerrar el grupo'}</button><p class="rgs">${tabla.cerrado ? 'Cerrado: no entra nadie nuevo.' : 'Abierto: entra quien tenga el código. Ciérralo cuando estéis todos.'}</p>${tabla.gente.filter(m => m.id !== y.id).map(m => `<div class="rgg"><span>${esc(m.n)}</span><button class="rgk" data-pin="${m.id}">PIN nuevo</button><button class="rgk" data-quita="${m.id}">Quitar</button></div>`).join('')}` : ''}</details>`;
      document.getElementById('rgS').value = prueba; if (abierto) document.getElementById('rgD').open = true;
    }
    if (foco) document.getElementById(foco)?.focus({ preventScroll: true });
  }
  let abierto = false;
  const haz = async x => { const pf = perfil(), y = yo(); try { const r = await con(y, x); if (perfil() === pf) { tabla = r; de = pf; msg = ''; } } catch (e) { fallo(e, pf); } pinta(); };
  const seguro = (b, fn) => { if (b.dataset.s) return fn(); b.dataset.s = 1; const t = b.textContent; b.textContent = '¿Seguro?'; setTimeout(() => { delete b.dataset.s; b.textContent = t; }, 3000); };
  async function invita(y) {
    const u = new URL('../' + encodeURIComponent(y.g) + '/', location.href).href.split(/[?#]/)[0], t = `Entra en el ranking de ${tabla ? tabla.grupo : y.g}. El código es ${y.g}.`;
    try { if (navigator.share) return await navigator.share({ title: 'Ranking', text: t, url: u }); await navigator.clipboard.writeText(t + ' ' + u); msg = 'Enlace copiado.'; } catch (e) { if (e.name === 'AbortError') return; msg = 'El enlace es ' + u; } pinta();
  }
  function monta(op) {
    o = op; o.el.hidden = !DIRECCION; if (!DIRECCION) return; o.el.classList.add('rg');
    const c = new URLSearchParams(location.search).get('grupo'); if (c) { o.codigo = c.slice(0, 30); if (!yo()) setTimeout(() => { o.ve && o.ve(); o.el.scrollIntoView(); }, 60); }
    o.el.addEventListener('submit', async e => {
      e.preventDefault(); const q = i => document.getElementById(i).value.trim(), b = e.target.querySelector('button'), pf = perfil(), g = q('rgC').toLowerCase().replace(/\s+/g, ''); if (b.disabled) return; b.disabled = true; document.getElementById('rgMsg').textContent = 'Entrando…';
      try { const r = await pide({ a: 'entra', g, n: q('rgN'), pin: q('rgP') }); S[pf] = { g, id: r.id, k: r.k, n: r.n, cola: [] }; guarda(); tabla = r; de = pf; msg = ''; } catch (x) { msg = T[x.code] || 'No se ha podido. Prueba otra vez.'; if (x.code === 'red') msg = 'No hay conexión con el ranking. Prueba otra vez.'; } pinta();
    });
    o.el.addEventListener('change', e => { if (e.target.id === 'rgS') { prueba = e.target.value; tocada = true; pinta(); } });
    o.el.addEventListener('toggle', e => { if (e.target.id === 'rgD') abierto = e.target.open; }, true);
    o.el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const y = yo(), i = b.id;
      if (i === 'rgM' || i === 'rgT') { mes = i === 'rgM'; pinta(); } if (i === 'rgA') { b.textContent = 'Actualizando…'; envia(); } if (i === 'rgI') invita(y);
      if (i === 'rgZ') haz({ a: tabla.cerrado ? 'abre' : 'cierra' }); if (b.dataset.pin) seguro(b, () => haz({ a: 'pin', de: b.dataset.pin })); if (b.dataset.quita) seguro(b, () => haz({ a: 'quita', de: b.dataset.quita }));
      if (i === 'rgX') seguro(b, async () => { const pf = perfil(); try { await con(y, { a: 'sal' }); delete S[pf]; guarda(); tabla = null; abierto = false; msg = 'Has salido y tus marcas se han borrado.'; } catch (x) { fallo(x, pf); if (x.code === 'red') msg = 'Sin conexión no se pueden borrar tus marcas. Prueba otra vez.'; } pinta(); });
    });
    pinta(); if (yo()) envia(); addEventListener('online', () => yo() && envia());
  }
  const css = document.createElement('style'); css.textContent = `.rg h3{margin:18px 0 8px}.rg label{display:block;margin-bottom:12px}.rg .rg2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:end}.rg .rgb{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.rg .rgb button{flex:1 1 120px}.rgk{min-height:46px;padding:8px 14px;border-radius:8px;border:1px solid var(--raya,var(--line));background:var(--bg);color:inherit;font:inherit;font-weight:600}.rg button[aria-pressed=true]{background:var(--ink);color:var(--bg)}.rg .rgs{font-size:15px;color:var(--sua,var(--mut))}.rg #rgMsg{font-weight:600;margin:10px 0}.rg #rgMsg:empty{display:none}.rgl{list-style:none;margin:12px 0;padding:0}.rgl li{display:grid;grid-template-columns:2em minmax(0,1fr) auto;gap:10px;padding:11px 10px;margin:0;max-width:none;border-top:1px solid var(--raya,var(--line));font-variant-numeric:tabular-nums}.rgl span{overflow-wrap:anywhere}.rgl strong{text-align:right}.rgl .yo{background:var(--caja,var(--soft));border-radius:8px}.rgg{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--raya,var(--line))}.rgg span{flex:1 1 100%;overflow-wrap:anywhere}`; document.head.append(css);
  return { monta, marca, pinta: () => { if (o && DIRECCION) { msg = ''; pinta(); if (yo() && !tabla) envia(); } }, get dentro() { return !!(o && DIRECCION && yo()); } };
})();
