// El relevo entero, 4×100 o 4×400: los equipos en la pista, la entrega del testigo, las cámaras, el crono y el resultado. Las cuentas están en relevo-equipo.js y relevo-largo.js, y lo que cambia de uno a otro, en relevo-modelo.js.
import * as T from './three.module.min.js';
import { pasos, pasosTacos } from './relevo-calculo.js';
import { TARDE } from './relevo-equipo.js';
import { MODELOS } from './relevo-modelo.js';
import { alto } from './carrera.js';
import { atrasTacos, entre } from './atleta.js';
import { Figura, cargaFigura, hayFigura } from './figura.js';
import { Dibujo } from './dibujo.js';
import { colores, eqRival, rasgosRival } from './rasgos.js';
import * as S2 from './sonido.js';
import { inclina, llega } from './mirada.js';
const hora = (t, d, coma) => t < 60 ? coma(t, d) : Math.floor(t / 60) + ':' + coma(t % 60, d).padStart(d + 3, '0');   // 3:07,69
const suave = u => (u = Math.max(0, Math.min(1, u)), u * u * (3 - 2 * u)), V3 = (x, y, z) => new T.Vector3(x, y, z), W = V3(), F = V3();
const ORD = ['', '1.ª', '2.ª', '3.ª', '4.ª'];
export const VISTAS = [['detras', 'Desde atrás'], ['ojos', 'Por sus ojos'], ['lado', 'De lado'], ['dron', 'Desde arriba'], ['grada', 'Desde la grada']];

export class Entero {
  // c: {E, G, $, S, dice, firma, coma, cabeza, pie, det, fuera}
  constructor(c) { Object.assign(this, c); this.fase = 'muestra'; this.t = 0; this.g = new T.Group(); this.marcas = new T.Group(); this.g.add(this.marcas); this.eq = []; this.cuerpos = new Map(); this.testigos = []; }
  get gafas() { return this.E.R.xr.isPresenting; }
  // con las gafas no se puede estar en los tres sitios: se hace uno
  get sitio() { const s = this.G.sitio; return s === 'todas' && this.gafas ? 1 : s; }
  mio(c) { return this.sitio === 'todas' || this.sitio === c; }
  get m() { return this.mod || MODELOS.entero; }   // se cambia al montar
  get est() { return this.mod === MODELOS.largo ? this.G.E4 : []; }
  marca() { const G = this.G, m = this.m; return G.auto ? m.propone(G[m.kT][G.sx], G.sx, this.est) : [...G[m.kM]]; }

  // ---------- se monta ----------
  async monta() {
    const { E, G } = this, yo = this.pide = {}; if (G.fig === 'real' && !hayFigura(G.sx)) await cargaFigura(G.sx); if (this.pide !== yo) return false; const m = this.mod = MODELOS[G.que] || MODELOS.entero;
    this.calle = G.calle; this.M = this.marca(); this.T = [...G[m.kT][G.sx]]; this.riv = m.rivales(this.T, G.calle, this.gafas ? Math.min(3, G.riv) : G.riv, G.nivel, G.sx, this.M); this.ideal = m.corre({ T: this.T, marca: this.M, sx: G.sx, est: this.est }).T; this.eq = [{ c: G.calle, yo: true, a: [] }, ...this.riv.map(r => ({ c: r.c, r, a: [] }))]; this.cero();
    if (this.g.parent !== E.E) E.E.add(this.g); this.g.visible = true; E.lib.monta(m.prueba, G.sx, G.calle, !this.riv.length, c => -1); E.lib.publico.visible = G.publico !== false; E.lib.tacos.visible = true;
    // el suelo: las tres marcas y las esquinas de cada zona, en tu calle
    this.pintado = ''; this.cintas();
    // los cuerpos: cuatro en tu equipo y dos en los demás, que se turnan lejos de la vista. Los que visten igual se aprovechan
    const hay = this.cuerpos, usa = new Map(), cuerpo = (id, o, fina) => { const k = id + G.fig + JSON.stringify(o); let a = hay.get(k); if (a) hay.delete(k); else { a = G.fig === 'real' ? new Figura({ ...o, ...colores(o.fg, o.eq) }, fina) : new Dibujo(o, fina); this.g.add(a.g); } a.ult = null; a.yS = 0; a.clave = ''; usa.set(k, a); return a; };
    const Z = ['#ffe04a', '#39d98a', '#ff5a36', '#f4f4f4'], mio = { c: G.calle, yo: true, a: [0, 1, 2, 3].map(i => cuerpo('y' + i, { sx: G.sx, eq: G.eq, fg: i ? { ...rasgosRival((G.calle + i * 3) % 8 + 1, G.sx), cuerpo: G['fg' + G.sx].cuerpo } : { ...G['fg' + G.sx] }, zapas: Z[i] }, true)) };
    this.eq = [mio, ...this.riv.map(r => ({ c: r.c, r, a: [0, 1].map(i => cuerpo('r' + r.c + i, { sx: G.sx, eq: eqRival(r.c, G.eq), fg: rasgosRival((r.c + i * 4 - 1) % 8 + 1, G.sx), zapas: Z[(r.c + i) % 4] })) }))];
    usa.forEach(a => { a.g.visible = true; a.verCab(true); }); this.tapado = null; hay.forEach(a => { this.g.remove(a.g); a.tira(); a.g.traverse(q => { if (!q.geometry?.userData.comun) q.geometry?.dispose(); if (!q.material?.userData.comun) q.material?.dispose(); }); }); this.cuerpos = usa;
    this.testigos.forEach(t => { t.removeFromParent(); t.geometry.dispose(); t.material.dispose(); }); this.testigos = this.eq.map((e, i) => { const t = new T.Mesh(new T.CylinderGeometry(.019, .019, .29, 12), new T.MeshStandardMaterial({ color: i ? ['#f2f2f2', '#3bb3e8', '#f0b429', '#58c26b'][i % 4] : '#e8402a', roughness: .35 })); t.rotation.z = Math.PI / 2; t.position.set(.07, -.33, 0); t.castShadow = true; e.tes = t; e.en = -1; return t; });
    this.suelo(); this.fase = 'muestra'; this.t = 0; return true;
  }
  cintas() { const E = this.E, G = this.G, m = this.m, K = this.marcas, k = JSON.stringify([G.que, this.calle, this.M, G.cinta, this.libre && [2, 3].map(c => this.libre.sitio[c][0])]); if (k === this.pintado) return; this.pintado = k; K.traverse(q => q.geometry?.dispose()); K.clear();
    for (let c = 1; c <= 3; c++) { const s0 = m.entrada(c), sm = s0 - this.M[c - 1], pinta = (s, l, ...x) => E.pinta1(K, m.suelo(this, c, s, l), ...x); for (const [s, d] of [[s0, 1], [s0 + m.largo, -1]]) for (const l of [-1, 1]) { pinta(s, l * .46, .05, .24, '#f2cf45'); pinta(s + d * .16, l * .56, .32, .05, '#f2cf45'); } G.cinta === 'real' ? pinta(sm, 0, .05, .4, '#ffe14a') : pinta(sm, 0, .16, 1.1, '#ffe14a'); } }
  // los cambios que no haces tú salen bien, con el pequeño error de cualquiera
  cero() { this.sal = [1, 2, 3].map(c => this.mio(c) ? null : { ms: Math.round((Math.random() + Math.random() - 1) * this.m.azar) }); this.nota = [null, null, null]; this.cuenta(); }
  cuenta() { this.sim = this.m.corre({ T: this.T, marca: this.M, sal: this.sal, sx: this.G.sx, est: this.est }); this.libre = this.m.junta(this); if (this.libre) { this.llama = {}; for (const i of [2, 3]) this.llama[i] = Math.min(...this.eq.map(e => (e.yo ? this.sim : e.r.E).paso(400 * i - 200) ?? 1e4)); this.cintas(); } }
  // dónde quedan el suelo de la sala y el círculo cuando se llevan las gafas
  suelo(cab) { const E = this.E, c = typeof this.sitio === 'number' && this.sitio ? this.sitio : 0; if (c) { const w = E.w = this.m.sitio(this, c); E.sitio = V3(w[0], alto(w[0], w[1]), -w[1]); } else { const [x, y, z] = E.lib.asiento; E.w = [x, -z, Math.atan2(z, -x)]; E.sitio = V3(x, y - (cab?.y ?? 1.2), z); } E.recoloca(cab ? [cab.x, cab.z, cab.giro] : undefined); }
  quita() { this.g.visible = false; this.E.lib.tacos.visible = false; }

  // ---------- la carrera ----------
  empieza(ahora) { this.cero(); this.riv = this.riv.map(r => r); this.fase = 'orden'; this.t0 = null; this.or = { en: ahora, p: 0 }; this.pu = { puestos: this.gafas ? 2.5 : 1, listos: this.gafas ? 6.5 : 4.2, ya: (this.gafas ? 6.5 : 4.2) + 1.6 + Math.random() * .8 }; this.t = -9; this.off = 0; this.ulS = null; this.eq.forEach(e => e.a.forEach(a => { a.ult = null; })); this.det.modo = this.G.modo; this.det.reset(); this.visto = false; this.ido = null; this.flash = null; this.dicho = 0; S2.cfgSonido({ mudo: !this.G.son, fondo: 'todo', voz: 1 }); S2.despierta(); this.$('crono').hidden = this.gafas; this.$('crono').textContent = '0,0'; }
  ordena(ahora) { const s = ahora - this.or.en, p = this.pu; if (this.or.p < 1 && s > p.puestos) { this.or.p = 1; this.di('A sus puestos'); } if (this.or.p < 2 && s > p.listos) { this.or.p = 2; this.di('Listos'); } S2.ambiente(0, s > p.listos ? .03 : .2); if (s > p.ya) { this.fase = 'corre'; this.t0 = this.or.en + p.ya; S2.disparo(); this.di('', true); } this.t = s - p.ya; if (!this.gafas) this.$('estado').textContent = 'Salida'; }
  di(x, calla) { this.orden = x; if (!this.gafas) this.dice(x); if (!calla) S2.di(x, 1); }
  get cambio() { const k = this.sim.lleva(this.t); return k < 3 ? k + 1 : 0; }   // el que viene ahora
  get toca() { const c = this.cambio; if (this.fase !== 'corre' || !c || !this.mio(c) || this.sal[c - 1] != null) return 0; const s = this.sim.testigo(this.t)[0]; return s > this.m.entrada(c) - this.M[c - 1] - this.m.mira ? c : 0; }   // ¿tienes que salir tú?
  responde(ahora) { const c = this.toca; if (!c) return; const t = ahora - this.t0; if (t > this.t + .5 || this.sim.testigo(t)[0] < this.m.entrada(c) - this.M[c - 1] - 36) return; this.sale(c, t); }
  sale(c, t, nadie) { this.sal[c - 1] = Math.max(0, t); this.cuenta(); const q = this.sim.C[c - 1]; this.nota[c - 1] = { ms: nadie ? null : q.ms, nada: nadie }; this.S.aviso(!nadie && Math.abs(q.ms) <= this.m.bien); }
  acaba() {
    this.fase = 'fin'; this.$('crono').hidden = true; this.S.calla(!this.G.son); S2.calla(); const R = this.res = this.resultado(); if (!this.gafas) { this.pinta1(R); this.fuera(true); } else this.pinta1(R);
    try { const L = JSON.parse(localStorage.relevoEntero || '[]'); L.push({ r: this.m.n, f: Date.now(), con: this.gafas ? this.G.modo : 'pantalla', T: this.T, M: this.M, t: R.nulo ? null : R.t, ms: this.nota.map(n => n && n.ms) }); localStorage.relevoEntero = JSON.stringify(L.slice(-200)); } catch {}
  }
  resultado() { const s = this.sim, L = [{ c: this.calle, yo: true, t: s.T, n: s.nulo }, ...this.riv.map(r => ({ c: r.c, t: r.E.T, n: r.E.nulo }))].sort((a, b) => a.n - b.n || a.t - b.t); return { t: s.T, nulo: s.C.find(c => c.nula)?.n || 0, L, p: 1 + L.findIndex(x => x.yo), pierde: s.T - this.ideal }; }
  pinta1(R) {
    const { $, coma, sim } = this, f = t => hora(Math.round(t * 100) / 100, 2, coma); $('resul').hidden = false; $('resul').querySelector('h2').textContent = 'Tu ' + this.m.n; $('rGrande').textContent = R.nulo ? `Nulo en el ${R.nulo}.º cambio` : f(R.t) + (R.L.length > 1 ? `, ${R.p}.º` : '');
    $('rTexto').textContent = R.nulo ? 'El testigo se entregó fuera de la zona. Se salió demasiado pronto, o la marca está demasiado lejos.' : R.pierde > .015 ? `Con los tres cambios clavados: ${f(this.ideal)}. En los cambios se han ido ${f(R.pierde)} s.` : 'Cambios clavados: no se ha perdido tiempo en las entregas.';
    $('rLista').innerHTML = ''; $('rCambios').hidden = false; $('rCambios').innerHTML = `<table><thead><tr><th>Cambio</th><th>Salida</th><th>Entrega</th><th>Zona de ${this.m.largo} m</th></tr></thead><tbody>${sim.C.map((c, i) => { const n = this.nota[i], ms = n ? n.ms : c.ms; return `<tr><th>${c.n}.º</th><td class="${n && ms != null && Math.abs(ms) <= this.m.bien ? 'bien' : ''}">${n?.nada ? 'No has salido' : `${ms > 0 ? '+' : ms < 0 ? '−' : ''}${Math.abs(ms)} ms`}${n ? '' : '<small>automático</small>'}</td><td class="${c.nula ? 'mal' : ''}">${c.nula ? 'Fuera' : coma(Math.max(0, c.zona), 0) + ' m'}</td><td>${c.seg ? f(c.seg) + ' s' : ''}</td></tr>`; }).join('')}</tbody></table>${this.libre ? this.postas() : ''}${R.L.length > 1 ? `<ol class="puestos">${R.L.map((x, i) => `<li class="${x.yo ? 'yo' : ''}"><span>${x.n ? '' : i + 1 + '.º'}</span><span>Calle ${x.c}${x.yo ? ', tu equipo' : ''}</span><b>${x.n ? 'Nulo' : f(x.t)}</b></li>`).join('')}</ol>` : ''}<p class="nota">Salida: + tarde, − pronto. Entrega: a cuántos metros de la zona se pasa el testigo. Los tiempos son de una simulación: sirven para comparar unos cambios con otros.</p>`;
  }

  // los parciales de cada posta, de línea a línea, y en qué puesto la acaba
  postas() { const s = this.sim, f = t => t == null ? '' : this.coma(t, 2), P = [0, 400, 800, 1200, 1600].map(x => x ? x === 1600 ? s.T : s.paso(x) : 0), M = [200, 600, 1000, 1400].map(x => s.paso(x)); return `<table><thead><tr><th>Posta</th><th>Primer 200</th><th>Segundo 200</th><th>400</th>${this.riv.length ? '<th>Puesto</th>' : ''}</tr></thead><tbody>${[0, 1, 2, 3].map(i => `<tr><th>${i + 1}.ª</th><td>${f(M[i] - P[i])}</td><td>${f(P[i + 1] - M[i])}</td><td>${f(P[i + 1] - P[i])}</td>${this.riv.length ? `<td>${this.puesto(P[i + 1])}.º</td>` : ''}</tr>`).join('')}</tbody></table>`; }
  // en el 4×400, de un cambio al siguiente sin esperar la vuelta entera
  get destino() { if (!this.libre || this.fase !== 'corre') return null; const c = this.cambio, x = c ? this.m.entrada(c) - this.M[c - 1] - this.m.mira - 30 : 1490, T = this.sim.paso(x); return T != null && T - this.t > 6 ? T : null; }
  salta() { const T = this.destino; if (T == null) return; this.t0 -= T - this.t; this.ulX = null; this.off = 0; this.eq.forEach(e => e.a.forEach(a => { a.ult = null; a.clave = ''; })); }

  // ---------- cada imagen ----------
  paso(ahora, cuadro) {
    const E = this.E, g = this.gafas, dt = Math.max(0, Math.min(.1, ahora - (this.an ?? ahora))); this.an = ahora; if (!this.eq.length) return; this.dt = dt;
    if (this.fase === 'muestra') { if (!g) { this.sal = [0, 1, 2].map(() => ({ ms: 0 })); if (this.mues !== this.M) { this.mues = this.M; this.cuenta(); this.t0 = ahora + .5; } this.t = ahora - this.t0; if (this.t > this.sim.T + 2) this.t0 = ahora + .5; } else this.t = -9; }
    else if (this.fase === 'orden') this.ordena(ahora);
    else this.t = ahora - this.t0;
    const s = this.sim, t = this.t;
    if (this.fase === 'corre') {
      const c = this.cambio; if (g) this.gafa(ahora, cuadro); if (c && this.mio(c) && this.sal[c - 1] == null && s.C[c - 1].tm != null && t > s.C[c - 1].tm + TARDE) this.sale(c, s.C[c - 1].tm + TARDE, true);
      const k = this.sim.lleva(t); if (k && this.dicho < k) { this.dicho = k; S2.megafonia('c' + k); const q = this.sim.C[k - 1], n = this.nota[k - 1]; this.flash = { h: t + 2.4, L: n?.nada ? ['No has salido', '', '#ffb3a3'] : [n ? this.firma({ ms: n.ms, cm: 0 })[0] : `Cambio ${k}`, q.nula ? 'Fuera de la zona: nulo' : `Testigo a los ${this.coma(Math.max(0, q.zona), 0)} m de la zona`, q.nula ? '#ffb3a3' : n && Math.abs(n.ms) > this.m.bien ? '#ffe14a' : '#9df0c8'] }; }
      const [, v] = this.sim.testigo(t), T1 = this.sim.T ?? 999; S2.ambiente(g ? 0 : v * .7, .35 + .6 * suave((t - 20) / 20)); if (!g) { this.dice(...(this.flash && t < this.flash.h ? this.flash.L : [''])); this.$('crono').textContent = hora(Math.floor(Math.min(t, T1) * 100) / 100, t >= T1 ? 2 : 1, this.coma); this.$('estado').textContent = `${ORD[k + 1]} posta${this.riv.length && t > 2 ? ` · ${this.puesto(t)}.º` : ''}`; }
      if (!this.ya && this.cerca(t) && !g) { S2.di('¡Ya!', 1); this.ya = k + 1; } if (this.ya === k) this.ya = 0; if (this.sim.T && t > this.sim.T + 2.6) this.acaba();
    }
    E.lib.reloj(hora(Math.floor(Math.max(0, Math.min(t, s.T ?? 999)) * 10) / 10, 1, this.coma)); if (!E.esReal) for (const e of this.eq) this.equipo(e, e.yo ? this.sim : e.r.E, t);
    if (g && !E.esReal) this.eq[0].a.forEach((a, i) => { a.g.visible = !this.sitio || i !== this.sitio || (this.visto && this.xr === 'corre' && this.fase === 'corre'); });   // tu cuerpo eres tú: solo se ve cuando ya has vuelto a mirar
    E.lib.gente?.pon(this.fase === 'corre' || this.fase === 'muestra' ? t : -1, this.fase === 'orden' && this.or.p >= 2); const q = this.m.eje(this, this.sim.testigo(Math.max(0, t))[0]); E.lib.sigue(...(g && this.sitio ? this.m.sitio(this, this.sitio) : q)); E.lib.tacos.visible = t < this.m.tacos; this.$('bSal').hidden = g || !this.toca; const d = g ? null : this.destino; this.$('bSalta').hidden = d == null; if (d != null) this.$('bSalta').textContent = this.cambio ? `Ir al ${this.cambio}.${this.cambio === 2 ? 'º' : 'er'} cambio` : 'Ir a la recta final'; if (g) this.cartel(ahora);
  }
  cerca(t) { const k = this.sim.lleva(t), i = k + 1; if (k > 2 || this.sal[k] == null || this.sim.sale(i) == null || t < this.sim.sale(i) + .8) return false; return this.sim.en(i, t)[0] - this.sim.en(k, t)[0] < 2.6; }
  puesto(t) { const d = this.sim.testigo(t)[0]; return 1 + this.riv.filter(r => this.sim.T && t >= this.sim.T ? r.E.T < this.sim.T : r.E.testigo(t)[0] > d + .05).length; }
  equipo(e, s, t) {
    const k = s.lleva(Math.max(0, t)), C = s.C, ver = e.yo ? [0, 1, 2, 3] : [C[0].tp != null && t > C[0].tp + (this.libre ? this.libre.libre[1] - C[0].tp + this.m.vuelve : 3) ? 2 : 0, C[1].tp != null && t > C[1].tp + (this.libre ? this.libre.libre[2] - C[1].tp + this.m.vuelve : 3) ? 3 : 1];
    ver.forEach((i, j) => this.atleta(e, s, e.a[j], i, k, t)); const j = e.yo ? k : ver.indexOf(k), a = e.a[j < 0 ? 0 : j]; const M = 'c' + this.m.lleva(k, t, s); if (e.tes.parent !== a.N[M]) a.N[M].add(e.tes);
  }
  atleta(e, s, a, i, k, t) {
    const on = s.sale(i), va = on != null && t >= on, [x, v, m] = s.en(i, Math.max(0, t)), vt = s.V[i]; const Mo = this.m, ap = Mo.fuera(this, e, i, t); let quieto = null, atras = 0, blando = 1, erg = 1;
    if (!va) { if (!i) { const o = this.fase === 'orden' ? this.or.p : 2, u = o < 2 ? 0 : (t + this.pu?.ya - this.pu?.listos) / .55; quieto = entre('tacos', 'listos', this.fase === 'muestra' ? 1 : u); atras = quieto.h[0]; } else { quieto = ['pie', 'pie', 0]; } }
    else if (v < .35 && m > 1) quieto = ['recto', 'recto', 0], blando = 1 - Math.exp(-this.dt / .2); else { erg = i ? Math.min(1, .42 + m / 24) : suave((m + 2) / 30); if (!i) atras = atrasTacos(m); if (i && t - on < .7) blando = 1 - Math.exp(-this.dt / .05); }
    const anda = ap > .01 && ap < .99; if (anda) { quieto = null; blando = 1 - Math.exp(-this.dt / .12); }   // entra o se aparta andando
    const mira = this.libre && va && i === k + 1, gira = !anda && i === k + 1 && (!va || mira) ? suave((s.en(k, Math.max(0, t))[0] - x + 75) / 20) * (mira ? .75 : 1) : 0, cl = quieto && !va ? [i, k, gira.toFixed(2), this.libre ? this.libre.sitio[Math.max(1, i)]?.[this.eq.indexOf(e)] : 0, this.fase === 'orden' ? t.toFixed(2) : '', e.yo].join() : ''; if (cl && a.clave === cl && i) return; a.clave = cl;   // quien espera no se mueve: no hace falta rehacerlo
    const N = x => i ? pasos(x, vt) : pasosTacos(x, vt); if (a.de !== i) { a.de = i; a.ult = null; } const n = anda ? t * 1.9 + i * .3 : N(m), par = Math.floor(n) % 2 ? 'D' : 'I', g = a.g, q = Mo.donde(this, e, i, x + atras, Math.max(0, t), m);
    a.pon({ fase: n, pie: quieto ? 'D' : par, v: anda ? Math.max(v, 1.4) : v, va: null, erg, quieto, blando, L: anda ? .7 : .5 / Math.max(.1, N(m + .5) - N(m)), taco: !i && va && n < 1 ? atras + m : null, can: va && m > 40 && !anda ? suave((1 - v / vt - .03) / .2) * suave((m - 40) / 30) : 0, mete: i === 3 && va && s.T ? llega({ T: s.T }, t) : 0 }); g.position.set(q[0], alto(q[0], q[1]), -q[1]); g.rotation.order = 'YXZ'; g.rotation.y = q[2] + (anda && v < 1.5 ? (i < 3 && s.C[i].tp != null && t > s.C[i].tp ? 1 : -1) * 1.45 : 0); g.rotation.x = q[3] && va ? -Math.min(.13, v * v / 41 / 9.8 * .62) : 0;
    const sd = Mo.gira(i); if (gira) { a.tr.rotation.y = .55 * sd * gira; a.cab.rotation.y = 1.15 * sd * gira; } else a.cab.rotation.y = 0;
    // la entrega: quien recibe estira el brazo atrás y quien llega, delante
    const c = i ? s.C[i - 1] : null, d = s.C[i], tr = (a.ult?.tron || 0) * Math.PI / 180, brazo = (l, w, z, cod) => { const B = a.B[l]; B.h.rotation.z += (z + tr - B.h.rotation.z) * w; B.c.rotation.z += (cod - B.c.rotation.z) * w; }; let mueve = !!gira;
    if (c && va && (c.tp == null || t < c.tp + .4)) { const ga = x - s.en(i - 1, Math.max(0, t))[0], w = (m > 3 ? suave((Mo.pasa[0] - ga) / Mo.pasa[1]) : 0) * (c.tp != null && t > c.tp ? 1 - suave((t - c.tp) / .35) : 1); if (w > .01) { brazo(Mo.coge(i), w, Mo.pasa[2], .08); mueve = true; } }
    if (d && i === k || d && i === k - 1 && d.tp != null && t < d.tp + .35) { const ga = s.sale(i + 1) != null && t > s.sale(i + 1) ? s.en(i + 1, t)[0] - x : 9, w = suave((Mo.pasa[3] - ga) / Mo.pasa[4]) * (i < k ? 1 - suave((t - d.tp) / .3) : 1); if (w > .01) { brazo(Mo.da(i), w, Mo.pasa[5], .12); mueve = true; } }
    if (mueve) a.medios();
    if (e.yo || Math.abs(e.c - this.calle) < 3) { const z = Math.floor(n); if (va && v > 1 && a.paso != null && z !== a.paso && a.pasoDe === i && this.fase === 'corre' && e.yo) this.S.paso(W.copy(g.position), v); a.paso = z; a.pasoDe = i; }
  }

  // ---------- las cámaras de la pantalla ----------
  camara(w, h) {
    const E = this.E, c = E.cam, s = this.sim, t = Math.max(0, this.t), es = this.toca, al = w < h, ver = (x, l = 0, y = 0) => { const q = this.m.eje(this, x, l, t); return V3(q[0], alto(q[0], q[1]) + y, -q[1]); }; let fov = 50, inc = null; const yo = this.eq[0]; yo?.a.forEach(a => a.verCab(true)); E.sala.updateMatrixWorld(true);
    if (es) { const pt = (q, y) => V3(q[0], alto(q[0], q[1]) + y, -q[1]), de = pt(this.m.sitio(this, es), this.G.sx === 'M' ? 1.56 : 1.66); yo.a[es].g.visible = false; this.tapado = yo.a[es]; E.mirando(de, pt(this.m.trae(this, es, this.M[es - 1] + 6), 1)); c.rotation.y += E.mira[0]; c.rotation.x = Math.max(-1.2, Math.min(1, c.rotation.x + E.mira[1])); fov = al ? 74 : 56; this.corte = true; }
    else {
      if (this.tapado) { this.tapado.g.visible = true; this.tapado = null; }
      // se sigue al testigo; al cambiar de manos no da un salto
      const k = s.lleva(t), x0 = s.testigo(t)[0]; if (this.ulK !== k && this.ulX != null && Math.abs(x0 - this.ulX) < 4) this.off = (this.off || 0) + this.ulX - x0; this.ulK = k; this.ulX = x0; this.off = (this.off || 0) * Math.exp(-this.dt * 4); const x = x0 + this.off, l0 = this.m.lado(k, s.en(k, t)[2]), on = k < 3 ? s.sale(k + 1) : null, ca = (on != null && t > on && this.fase !== 'muestra' && this.nota[k]) || (k && this.nota[k - 1] && t < s.C[k - 1].tp + .8); const v = ca ? 'cambio' : this.G.vis; let de, a;
      if (v === 'cambio') { const o = k < 3 && on != null && t > on ? s.en(k + 1, t)[0] : x, m = (x + Math.max(x, Math.min(o, x + 9))) / 2 + .6; de = ver(m + 1.6, al ? -6.2 : -4.8, 1.5); a = ver(m, 0, .95); fov = al ? 60 : 46; }
      else if (v === 'ojos') { const at = yo.a[k], g = at.g; at.verCab(false); g.updateMatrixWorld(true); const o = at.cab.localToWorld(V3(...at.ojo)); this.ey = this.ey == null || Math.abs(this.ey - o.y) > .5 ? o.y : this.ey + (o.y - this.ey) * Math.min(1, this.dt * 7); de = o.setY(this.ey * .6 + o.y * .4); a = ver(x0 + 8, l0, 1); const q = Math.max(-1.75, inclina({ d: k ? 40 : x0, tacos: !k, quieto: !k && t < .17 ? 1 : null, ojo: 1.5 })); inc = this.inc == null ? q : this.inc + (q - this.inc) * Math.min(1, this.dt * 7); fov = al ? 88 : 72 + 8 * suave((-inc - 1.1) / .5); }
      else if (v === 'lado') { de = ver(x + 2.4, -7, 1.5); a = ver(x + .3, 0, 1); fov = al ? 56 : 42; }
      else if (v === 'dron') { de = ver(x - 13, 0, 11); a = ver(x + 7, 0, 0); fov = al ? 62 : 48; }
      else if (v === 'grada') { de = V3(...E.lib.grada); a = ver(x, 0, 1); fov = Math.max(6, Math.min(46, 2 * Math.atan(4.6 / de.distanceTo(a)) * 57.3 * (al ? 1.7 : 1.1))); }
      else { de = ver(x - 5.2, .7, 2.2); a = ver(x + 3, 0, 1); fov = al ? 64 : 52; }
      E.mirando(de, a); if (v !== 'grada' && v !== 'cambio') { c.rotation.y += E.mira[0]; c.rotation.x = Math.max(inc == null ? -1.3 : -1.76, Math.min(1, (inc ?? c.rotation.x) + E.mira[1])); }
    }
    this.inc = inc; c.fov = fov; c.aspect = w / h; c.updateProjectionMatrix();
  }

  // ---------- con las gafas ----------
  // fases de la sala: coloca → vuelve → (carrera) → fin
  gatillo(empuja) { const c = this.cabeza(); if (empuja) { if (this.destino != null) this.salta(); else if (this.G.modo === 'gatillo') this.responde(this.an); return; } if (this.xr === 'coloca' || this.fase === 'fin') { if (this.xr === 'coloca') this.suelo(c); this.E.real(false); this.xr = 'vuelve'; this.aqui = null; this.fase = 'muestra'; } }
  espera(ahora) { const E = this.E; if (this.xr !== 'vuelve') return; const s = E.enSala(this.cabeza()), en = !this.sitio || Math.hypot(s.f, s.l) < .45; this.aqui = en ? this.aqui ?? ahora : null; if (this.aqui != null && ahora - this.aqui > 1.2) { this.xr = 'corre'; this.empieza(ahora); } }
  gafa(ahora, cuadro) {
    const E = this.E, c = this.sitio; if (!c) return; const s = E.enSala(this.cabeza()), k = this.toca; if (k && this.G.modo !== 'gatillo') { const r = this.det.mete(ahora, s, this.pie(cuadro)); if (r != null) this.responde(r + this.G.ajuste / 1000); }
    const u = this.sal[c - 1]; if (typeof u === 'number' && !this.visto) { const d = this.t - u; if (this.G.sala && this.ra && d > .25) E.real(true); if (d > 1.2 && Math.hypot(s.f, s.l) < .6) { E.real(false); this.visto = true; } }
  }
  cartel(ahora) {
    const E = this.E, A1 = '#ffe14a', c = this.cabeza(), s = E.enSala(c), si = this.sitio; this.espera(ahora); let L = null; const u = si ? this.sal[si - 1] : 0, sa = !!si && this.fase === 'corre' && typeof u === 'number';
    if (this.xr === 'coloca') L = [['El ' + this.m.n + ' entero', 84], [si ? 'Ponte donde tengas sitio libre delante' : 'Mira hacia delante', 54], ['y aprieta el gatillo', 72, A1]];
    else if (this.xr === 'vuelve') L = [[si ? `Recibes en el ${si}.er cambio`.replace('2.er', '2.º') : 'Desde la grada', 84], [si ? 'Ponte en el círculo amarillo' : 'Empieza ya', 60, A1]];
    else if (this.fase === 'orden') L = [[this.orden || (si ? 'Gírate y busca a tu compañero' : 'Atento a la salida'), this.orden ? 140 : 64, A1]];
    else if (this.fase === 'fin') { const R = this.res, n = si ? this.nota[si - 1] : null; L = [[R.nulo ? 'Nulo' : hora(Math.round(R.t * 100) / 100, 2, this.coma) + (R.L.length > 1 ? `, ${R.p}.º` : ''), 130], ...(n ? [[n.nada ? 'No has salido' : `Tu salida: ${this.firma({ ms: n.ms, cm: 0 })[0]}`, 58]] : []), [R.nulo ? 'Testigo fuera de la zona' : `En los cambios: ${this.coma(Math.max(0, R.pierde), 2)} s`, 50, '#c9cff5'], ['Gatillo: otra vez', 54, A1]]; }
    else if (sa && !this.visto) { const d = this.t - u; L = d < 1.3 ? [['Frena', 170, A1]] : [[this.firma({ ms: this.nota[si - 1].ms, cm: 0 })[0], 110, A1], ['Vuelve al círculo y mira la carrera', 54]]; }
    else if (this.destino != null && (this.t > 4 && this.t < 12 || this.sim.lleva(this.t) && this.t - this.sim.C[this.sim.lleva(this.t) - 1].tp < 8)) L = [[this.cambio ? 'Gatillo: ir al cambio' : 'Gatillo: ir a la recta', 64, A1]];
    E.aro.visible = !!si && this.xr !== 'coloca' && !(this.toca && !sa); if (L) E.escribe(L); const r = E.ref, y = Math.max(1, Math.min(1.7, c.y - .05)), d = Math.max(2.4, s.f + 2); const p = this.xr === 'coloca' ? W.set(c.x - Math.sin(c.giro) * 2.2, y, c.z - Math.cos(c.giro) * 2.2) : W.set(r.x + r.f[0] * d, y + (si ? 0 : .35), r.z + r.f[1] * d); E.ponCartel(0, !!L, p, E.sala.localToWorld(F.set(c.x, y, c.z))); E.ponCartel(1, false);
  }
}
