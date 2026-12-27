// Pasos con vídeo · el modelo que ve los cuerpos (RTMPose, de OpenMMLab, licencia Apache 2.0) y quien lo mueve (ONNX Runtime Web, de Microsoft, licencia MIT).
// Se baja una vez de esta misma web (carpeta pasos/) y trabaja dentro del aparato. modelo.json dice cuáles son: uno ligero para seguir a los atletas y el más preciso para contar. Si cambian, la app baja los nuevos sola la siguiente vez que se cuenta.
const PMO = (() => {
  let ses = {}; const u = f => new URL('pasos/' + f, document.baseURI).href;
  async function baja(c, dice) {
    const P = []; let ya = 0; for (const f of c.partes) { const r = await fetch(u(f)); if (!r.ok) throw new Error('red'); if (r.body && r.body.getReader) { const l = r.body.getReader(); for (;;) { const { done, value } = await l.read(); if (done) break; P.push(value); ya += value.length; dice(ya / c.bytes); } } else { const b = new Uint8Array(await r.arrayBuffer()); P.push(b); ya += b.length; dice(ya / c.bytes); } }
    if (ya !== c.bytes) throw new Error('red'); const o = new Uint8Array(ya); let i = 0; P.forEach(x => { o.set(x, i); i += x.length; }); return o;
  }
  // un trabajador: por su dirección o, si el navegador no deja, desde un trozo de memoria
  async function obrero() { try { const w = new Worker(u('obrero.js')); await new Promise((s, n) => { w.onerror = n; setTimeout(s, 60); }); w.onerror = null; return w; } catch (e) { const t = await (await fetch(u('obrero.js'))).text(); return new Worker(URL.createObjectURL(new Blob([t], { type: 'text/javascript' }))); } }
  function habla(w) { let n = 0; const E = new Map(); w.onmessage = e => { const p = E.get(e.data.id); if (!p) return; E.delete(e.data.id); if (e.data.err) p[1](new Error(e.data.err)); else p[0](e.data); }; w.onerror = e => { E.forEach(p => p[1](new Error(e.message || 'obrero'))); E.clear(); }; return (m, tr) => new Promise((s, no) => { m.id = ++n; E.set(m.id, [s, no]); w.postMessage(m, tr || []); }); }
  async function carga(dice, cual) {   // cual: 'seguir' o 'contar'
    cual = cual || 'seguir'; if (ses[cual]) return ses[cual]; dice = dice || (() => {}); return ses[cual] = (async () => {
      const r = await fetch(u('modelo.json'), { cache: 'no-cache' }); if (!r.ok) throw new Error('red'); const c = (await r.json())[cual], mo = await baja(c, x => dice('baja', x, c.bytes)); dice('abre'); let gpu = false;
      try { const a = !window.PAS_SIN_GPU && navigator.gpu && await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); gpu = !!a && !a.isFallbackAdapter && !(a.info && a.info.isFallbackAdapter); } catch (e) { gpu = false; }
      const abre = async (ep, n) => { const L = []; try { for (let i = 0; i < n; i++) { const w = await obrero(); L.push({ w, di: habla(w), ocu: 0 }); } await Promise.all(L.map(o => o.di({ k: 'abre', base: u(''), ort: ep === 'webgpu' ? 'ort.webgpu.min.js' : 'ort.wasm.min.js', ep, modelo: mo.buffer.slice(0) }))); return L; } catch (e) { L.forEach(o => o.w.terminate()); throw e; } };
      const forma = (n) => [n, 3, c.al, c.an], prueba = () => { const X = new Float32Array(3 * c.al * c.an); for (let i = 0; i < X.length; i++) X[i] = Math.sin(i * .013) * 1.5; return X; };
      let L = null, B = 1; if (gpu) try { L = await Promise.race([abre('webgpu', 1), new Promise((s, n) => setTimeout(() => n(new Error('tarda')), 90000))]); B = 8; const X = new Float32Array(8 * 3 * c.al * c.an), x = prueba(); for (let i = 0; i < 8; i++) X.set(x, i * x.length); const q = await L[0].di({ k: 'mira', X, f: forma(8) }), m = q.a.length / 8 / 26, p = []; for (let j = 0; j < 26; j++) { let k = 0; for (let i = 1; i < m; i++) if (q.a[j * m + i] > q.a[j * m + k]) k = i; p.push(k); } if (p.filter((v, i) => Math.abs(v - c.prueba[i]) < 4).length < 20) throw new Error('la gráfica no calcula bien'); } catch (e) { if (L) L.forEach(o => o.w.terminate()); L = null; gpu = false; B = 1; }   // si la tarjeta gráfica falla o da otra cosa, con el procesador
      // con el procesador: tantos a la vez como quepan (cada uno carga el modelo entero en la memoria)
      if (!L) { const pesa = c.bytes > 2e7, mv = esIOS || /Android/.test(navigator.userAgent); L = await abre('wasm', Math.max(1, Math.min(mv ? (pesa ? 3 : 4) : 6, (navigator.hardwareConcurrency || 2) - 1))); }
      // reparte las miradas entre los trabajadores libres
      const cola = [], tira = () => { for (const o of L) if (!o.ocu && cola.length) { const t = cola.shift(); o.ocu = 1; o.di({ k: 'mira', X: t.X, f: t.f }, [t.X.buffer]).then(t.s, t.n).finally(() => { o.ocu = 0; tira(); }); } }, pide = (X, f) => new Promise((s, n) => { cola.push({ X, f, s, n }); tira(); });
      return { an: c.an, al: c.al, v: c.v, nombre: c.nombre, gpu, hilos: L.length, vuelo: gpu ? 3 : Math.max(2, Math.ceil(L.length / 3) + 1), async mira(X, f) {
        const n = f[0], l = X.length / n, R = []; for (let i = 0; i < n; i += B) { const Y = new Float32Array(B * l); Y.set(X.subarray(i * l, Math.min(n, i + B) * l)); R.push(pide(Y, forma(B))); } const Q = await Promise.all(R), ka = Q[0].a.length / B, kb = Q[0].b.length / B, a = new Float32Array(n * ka), b = new Float32Array(n * kb); Q.forEach((q, z) => { const m = Math.min(B, n - z * B); a.set(q.a.subarray(0, m * ka), z * B * ka); b.set(q.b.subarray(0, m * kb), z * B * kb); }); return [a, b];
      }, cierra() { L.forEach(o => o.w.terminate()); cola.splice(0).forEach(t => t.n(new Error('cerrado'))); } };
    })().catch(e => { delete ses[cual]; throw e; });
  }
  function suelta(menos) { for (const k in ses) if (k !== menos) { const s = ses[k]; delete ses[k]; s.then(x => x.cierra(), () => {}); } }
  return { carga, suelta, obrero, habla };
})();
