// Pasos con vídeo · quien mira los cuerpos: trabaja aparte para que la pantalla no se pare. Nada sale del aparato.
let ses = null;
onmessage = async e => {
  const d = e.data; try {
    if (d.k === 'abre') {
      importScripts(d.base + d.ort); ort.env.logLevel = 'error'; ort.env.wasm.wasmPaths = d.base; ort.env.wasm.numThreads = 1; ses = await ort.InferenceSession.create(new Uint8Array(d.modelo), { executionProviders: [d.ep], graphOptimizationLevel: 'all' });
      postMessage({ id: d.id, ok: 1 }); return;
    }
    if (d.k === 'cuenta') { if (!self.hayPM) { importScripts(d.motor); self.hayPM = 1; } PM.ajusta(d.C); postMessage({ id: d.id, A: PM.todo(d.M, d.tras).A.map(a => a.t) }); return; }   // el examen de los ajustes (pas_mejora.js)
    const t = new ort.Tensor('float32', d.X, d.f), r = await ses.run({ [ses.inputNames[0]]: t }), [a, b] = ses.outputNames.map(n => new Float32Array(r[n].data)); postMessage({ id: d.id, a, b }, [a.buffer, b.buffer]);
  } catch (x) { postMessage({ id: d.id, err: String(x && x.message || x).slice(0, 300) }); }
};
