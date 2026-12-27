// Conexión entre el móvil de los tacos ("salida") y los de meta. Mensajes cortos en JSON.
// En la página privada de Claude va por su sala; en la web, directo entre móviles (WebRTC con PeerJS).
const Enlace = (() => {
  const yo = Math.random().toString(36).slice(2, 10);
  const enClaude = !!(window.claude && window.claude.use);
  let papel, codigo, alMensaje, alEstado, par, sala, conex = new Map(), aSalida = null, reint, vivo = 0;
  const estado = (e, txt) => alEstado && alEstado(e, txt);
  const recibe = (m, por) => { if (m && typeof m === 'object' && m.de && m.de !== yo && (!m.para || m.para === yo)) alMensaje(m, por); };

  function envia(m) {
    m = { ...m, de: yo };
    if (sala) { sala.emit('m', m).catch(() => {}); return; }
    if (papel === 'salida') conex.forEach((c, id) => { if (c.open && (!m.para || m.para === id)) c.send(m); });
    else if (aSalida && aSalida.open) aSalida.send(m);
  }

  async function abre(p, cod, fm, fe) {
    cierra(); papel = p; codigo = cod; alMensaje = fm; alEstado = fe; const v = ++vivo;
    estado('buscando', 'Conectando…');
    if (enClaude) {
      const room = await window.claude.use('room');
      if (v !== vivo) return;
      if (!room) return estado('error', 'Aquí no se pueden conectar dos móviles.');
      try { sala = await room.join('tacos-' + cod); } catch (e) { return estado('error', 'No se ha podido conectar. Prueba otra vez.'); }
      if (v !== vivo) { sala.leave(); sala = null; return; }
      const s = sala;
      s.on('m', x => { if (!x.sameTab) recibe(x.data); }, () => estado('error', 'Se ha cortado la conexión.'));
      s.onConnection(c => estado(c ? 'abierta' : 'cortada', c ? '' : 'Sin conexión. Volviendo a conectar…'));
      return;
    }
    if (typeof Peer === 'undefined') return estado('error', 'Falta la parte de conexión. Recarga la página.');
    const q = new URLSearchParams(location.search).get('broker'), o = q ? { host: q.split(':')[0], port: +q.split(':')[1], path: '/', secure: false } : {};
    const idS = 'salidaycrono-' + cod;
    const nuevo = () => {
      if (v !== vivo) return;
      par = papel === 'salida' ? new Peer(idS, o) : new Peer(o);
      const P = par;
      P.on('open', () => { if (papel === 'salida') estado('abierta', ''); else llama(); });
      P.on('connection', c => { if (papel !== 'salida') return c.close(); let id; c.on('data', m => { if (m && m.de) { id = m.de; conex.set(id, c); } recibe(m); }); c.on('close', () => { if (conex.get(id) === c) conex.delete(id); }); });
      // Sin el intermediario, los que ya están conectados siguen
      P.on('disconnected', () => { if (v === vivo && !P.destroyed) setTimeout(() => { try { P.reconnect(); } catch (e) {} }, 2000); });
      P.on('error', e => {
        if (v !== vivo) return;
        if (e.type === 'peer-unavailable') { estado('buscando', 'No encuentro el móvil de los tacos. ¿Está abierto y con el mismo código?'); return otra(); }
        if (e.type === 'unavailable-id') { estado('error', 'Ese código ya está en uso.'); return alMensaje({ t: 'codigo-usado', de: '-' }); }
        estado('cortada', 'Sin internet. Volviendo a probar…');
        if (P.destroyed) { clearTimeout(reint); reint = setTimeout(nuevo, 3000); } else otra();
      });
    };
    const otra = () => { if (papel === 'salida' || v !== vivo) return; clearTimeout(reint); reint = setTimeout(llama, 2500); };
    const llama = () => {
      if (v !== vivo || !par || par.destroyed || (aSalida && aSalida.open)) return;
      if (par.disconnected) { try { par.reconnect(); } catch (e) {} return otra(); }
      const c = par.connect(idS, { reliable: true }); if (!c) return otra();
      aSalida = c;
      c.on('open', () => estado('abierta', '')); c.on('data', m => recibe(m));
      c.on('close', () => { if (aSalida === c) { aSalida = null; estado('cortada', 'Se ha perdido la conexión. Volviendo a conectar…'); otra(); } });
      setTimeout(() => { if (aSalida === c && !c.open) { c.close(); aSalida = null; otra(); } }, 8000);
    };
    nuevo();
  }
  function reconecta() { if (papel === 'meta' && aSalida) { const c = aSalida; aSalida = null; c.close(); clearTimeout(reint); abre(papel, codigo, alMensaje, alEstado); } }
  function cierra() { vivo++; clearTimeout(reint); if (sala) { sala.leave().catch(() => {}); sala = null; } if (par) par.destroy(); par = aSalida = null; conex.clear(); }
  return { yo, enClaude, abre, envia, cierra, reconecta };
})();
