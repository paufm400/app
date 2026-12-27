// Sonidos hechos en el momento (sin archivos) y voz. dispara() dice a qué hora suena de verdad.
const Sonido = (() => {
  let ctx, bufs = {}, voz = null;
  function abre() { // siempre desde un toque
    if (!ctx) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} // suena aunque esté en silencio (iOS 17)
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      const hace = (seg, f) => { const b = ctx.createBuffer(1, ctx.sampleRate * seg, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.max(-1, Math.min(1, f(i / ctx.sampleRate))); return b; };
      const r = () => Math.random() * 2 - 1;
      bufs.pistola = hace(.35, t => 1.6 * r() * Math.exp(-t * 28) + .9 * Math.sin(2 * Math.PI * 170 * t) * Math.exp(-t * 22));
      bufs.pitido = hace(.25, t => .9 * Math.sign(Math.sin(2 * Math.PI * 1000 * t)) * (t > .22 ? (.25 - t) / .03 : 1));
      bufs.palmada = hace(.12, t => 1.3 * r() * Math.exp(-t * 70));
      bufs.silbato = hace(.4, t => .8 * Math.sin(2 * Math.PI * (2300 * t + 6 * Math.sin(2 * Math.PI * 28 * t) / 28)) * Math.min(1, t * 60) * (t > .35 ? (.4 - t) / .05 : 1));
      bufs.bocina = hace(.4, t => .7 * Math.sign(Math.sin(2 * Math.PI * 330 * t)) * (t > .36 ? (.4 - t) / .04 : 1));
      if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); }
    }
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  }
  function horaDe(cuando) { // hora del reloj de la página en que se oye "cuando"
    const ahora = performance.now();
    let h = ahora + (cuando - ctx.currentTime + (ctx.outputLatency || ctx.baseLatency || 0)) * 1000;
    try { const g = ctx.getOutputTimestamp(); if (g.performanceTime > 0 && g.contextTime > 0) { const x = g.performanceTime + (cuando - g.contextTime) * 1000; if (x >= h - 60 && x < h + 400) h = x; } } catch (e) {}
    return h;
  }
  function suena(n = 'pistola', en = .06, vol = 1) {
    abre(); const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = vol; s.buffer = bufs[n]; s.connect(g).connect(ctx.destination);
    const c = ctx.currentTime + en; s.start(c); return horaDe(c);
  }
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
  return { abre, suena, doble, habla, calla };
})();
