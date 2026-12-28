// Sonidos hechos en el momento (sin archivos) y voz. dispara() dice a qué hora suena de verdad.
const Sonido = (() => {
  let ctx, bufs = {}, voz = null, mudo = null, vozLista = false, ultimo = null, fondo = null, tFondo; const vivas = new Set();
  // iPhone en silencio: la web solo suena si la página cuenta como «reproducción». En iOS antiguos hace falta además un audio vacío en bucle; en los nuevos no, y puede cortar el resto.
  function canal() {
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
    if (navigator.audioSession || !/iPhone|iPad|iPod/.test(navigator.userAgent)) return;
    try {
      if (!mudo) {
        const n = 4000, u = new Uint8Array(44 + n).fill(128), d = new DataView(u.buffer), t = (o, s) => [...s].forEach((c, i) => u[o + i] = c.charCodeAt(0));
        t(0, 'RIFF'); d.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); t(36, 'data'); d.setUint32(40, n, true);
        mudo = new Audio('data:audio/wav;base64,' + btoa(String.fromCharCode(...u))); mudo.loop = true; mudo.setAttribute('playsinline', '');
        document.addEventListener('visibilitychange', () => { if (document.hidden) mudo.pause(); });
      }
      if (mudo.paused) mudo.play().catch(() => {});
    } catch (e) {}
  }
  // El altavoz del móvil se duerme en silencio y al despertar se come sonidos cortos. Un soplo que no se oye lo mantiene despierto.
  function despierto() {
    if (!fondo || fondo.context !== ctx) { fondo = ctx.createBufferSource(); fondo.buffer = bufs.fondo; fondo.loop = true; fondo.connect(ctx.destination); fondo.start(); }
    clearTimeout(tFondo); tFondo = setTimeout(() => { if (fondo) { try { fondo.stop(); } catch (e) {} fondo = null; } }, 60000);
  }
  function abre() { // siempre desde un toque
    canal();
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const hace = (seg, f) => { const b = ctx.createBuffer(1, ctx.sampleRate * seg, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.max(-1, Math.min(1, f(i / ctx.sampleRate))); return b; };
      const r = () => Math.random() * 2 - 1;
      bufs.pistola = hace(.35, t => 1.6 * r() * Math.exp(-t * 28) + .9 * Math.sin(2 * Math.PI * 170 * t) * Math.exp(-t * 22));
      bufs.pitido = hace(.25, t => .9 * Math.sign(Math.sin(2 * Math.PI * 1000 * t)) * (t > .22 ? (.25 - t) / .03 : 1));
      // Para los juegos: más largo y con más cuerpo que «pistola», para que se oiga aunque el altavoz se coma el principio
      bufs.tiro = hace(.6, t => 1.8 * r() * Math.exp(-t * 20) + .7 * r() * Math.exp(-t * 7) + .7 * Math.sin(2 * Math.PI * 900 * t) * Math.exp(-t * 18));
      bufs.palmada = hace(.3, t => 1.7 * r() * Math.exp(-t * 20) + .6 * Math.sin(2 * Math.PI * 1300 * t) * Math.exp(-t * 24));
      bufs.fondo = hace(2, () => .0012 * r());
      bufs.silbato = hace(.4, t => .8 * Math.sin(2 * Math.PI * (2300 * t + 6 * Math.sin(2 * Math.PI * 28 * t) / 28)) * Math.min(1, t * 60) * (t > .35 ? (.4 - t) / .05 : 1));
      bufs.bocina = hace(.4, t => .7 * Math.sign(Math.sin(2 * Math.PI * 330 * t)) * (t > .36 ? (.4 - t) / .04 : 1));
      bufs.listos = hace(.16, t => .5 * Math.sin(2 * Math.PI * 620 * t) * Math.min(1, t * 100, (.16 - t) * 25));
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    despierto(); return ctx;
  }
  // La voz del iPhone puede dejar el sonido parado («interrupted») o con el reloj congelado: se comprueba que avanza
  async function asegura(ms = 1500) {
    abre(); const f = performance.now() + ms; let t = ctx.currentTime;
    while (performance.now() < f) { await new Promise(r => setTimeout(r, 40)); if (ctx.state === 'running' && ctx.currentTime > t) return true; if (ctx.state !== 'running') ctx.resume().catch(() => {}); t = ctx.currentTime; }
    return false;
  }
  function reabre() { try { ctx && ctx.close().catch(() => {}); } catch (e) {} ctx = null; abre(); } // desde un toque
  const corre = () => !!ctx && ctx.state === 'running';
  // ¿Ha sonado el último sonido, y a la hora que se dijo? Preguntar al menos 0,2 s después
  const haSonado = () => !!ultimo && ultimo.ctx === ctx && corre() && ctx.currentTime >= ultimo.c && Math.abs(horaDe(ultimo.c) - ultimo.h) < 80;
  function preparaVoz() { if (!vozLista && window.speechSynthesis) { vozLista = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } }
  function horaDe(cuando) { // hora del reloj de la página en que se oye "cuando"
    const ahora = performance.now();
    let h = ahora + (cuando - ctx.currentTime + (ctx.outputLatency || ctx.baseLatency || 0)) * 1000;
    try { const g = ctx.getOutputTimestamp(); if (g.performanceTime > 0 && g.contextTime > 0) { const x = g.performanceTime + (cuando - g.contextTime) * 1000; if (x >= h - 60 && x < h + 400) h = x; } } catch (e) {}
    return h;
  }
  function suena(n = 'pistola', en = .06, vol = 1) {
    abre(); const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = vol; s.buffer = bufs[n]; s.connect(g).connect(ctx.destination);
    const c = ctx.currentTime + en; vivas.add(s); s.onended = () => vivas.delete(s); s.start(c); const h = horaDe(c); ultimo = { ctx, c, h }; return h;
  }
  const datos = () => ctx ? `${ctx.state} · ${ctx.sampleRate} Hz · ${Math.round((ctx.outputLatency || ctx.baseLatency || 0) * 1000)} ms · ${navigator.audioSession ? navigator.audioSession.type + ' ' + (navigator.audioSession.state || '') : 'sin sesión'}` : 'sin abrir';
  const doble = () => { suena('pistola', .02); suena('pistola', .42); }; // salida nula
  function habla(txt, tope = 2200) {
    return new Promise(ok => {
      if (!window.speechSynthesis) return ok();
      let hecho = false; const fin = () => { if (!hecho) { hecho = true; ok(); } };
      try {
        speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'es-ES'; u.rate = .95;
        voz ||= speechSynthesis.getVoices().find(v => /^es(-|_)ES/i.test(v.lang)); if (voz) u.voice = voz;
        u.onend = u.onerror = fin; speechSynthesis.speak(u); setTimeout(fin, tope);
      } catch (e) { fin(); }
    });
  }
  const calla = () => { try { speechSynthesis.cancel(); } catch (e) {} };
  return { abre, asegura, reabre, corre, haSonado, preparaVoz, datos, suena, doble, habla, calla };
})();
