// Tres calidades de imagen. Ligera: la de siempre. Alta: luz de foto, tartán con relieve y sombras finas. Máxima: además, el paso por una lente (borde que se mueve, halo y grano), solo en pantalla.
import * as T from './three.module.min.js';
export const CALIDADES = [['auto', 'Automática'], ['ligera', 'Ligera'], ['alta', 'Alta'], ['maxima', 'Máxima']];
const movil = () => matchMedia('(pointer: coarse)').matches;
export const cual = k => k === 'auto' || !CALIDADES.some(c => c[0] === k) ? (movil() ? 'ligera' : 'alta') : k;
// la luz de la pista, reflejada en la piel, la ropa y el suelo: un cielo y un suelo sencillos con los colores de la sede
function entorno(R, lib) {
  const E = new T.Scene(), c = lib.luz, m = new T.Mesh(new T.SphereGeometry(10, 24, 16), new T.ShaderMaterial({ side: T.BackSide, uniforms: { no: { value: lib.noche ? 1 : 0 }, a: { value: new T.Color(c.hemi[0]) }, b: { value: new T.Color(c.pista) }, s: { value: lib.sol.position.clone().sub(lib.sol.target.position).normalize() } }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;uniform vec3 a,b,s;uniform float no;void main(){vec3 d=normalize(p);vec3 c=mix(b*.55,a*mix(1.15,.6,clamp(d.y*1.4,0.,1.)),smoothstep(-.06,.06,d.y));if(no>.5)c=mix(b*.5,mix(vec3(.5,.42,.46),a*.25,smoothstep(.02,.3,d.y)),smoothstep(-.06,.02,d.y));else c+=vec3(1.,.94,.84)*pow(max(dot(d,s),0.),24.)*3.;gl_FragColor=vec4(c,1.);}' }));
  E.add(m); const P = new T.PMREMGenerator(R), r = P.fromScene(E, .03); P.dispose(); m.geometry.dispose(); m.material.dispose(); return r;
}
export function aplica(s, k) {
  const R = s.R, L = s.lib, E = s.E, n = s.calidad = cual(k), fino = n !== 'ligera'; if (L.nivel === n) return; L.nivel = n;
  const o = L.sol.shadow, lado = { ligera: 1024, alta: 2048, maxima: 4096 }[n], max = Math.min(lado, R.capabilities.maxTextureSize); if (o.mapSize.x !== max) { o.mapSize.set(max, max); o.map?.dispose(); o.map = null; }
  R.shadowMap.type = fino ? T.PCFSoftShadowMap : T.PCFShadowMap; R.toneMapping = fino ? T.ACESFilmicToneMapping : T.NoToneMapping; R.toneMappingExposure = L.luz.expo ?? .8;
  L.focos?.nivel(n, R.capabilities.maxTextureSize); L.led?.brilla(L.noche, fino); L.sol.intensity = L.luz.fuerza * (fino ? 1.65 : 1); L.hemi.intensity = L.luz.hemi[2] * (fino ? .8 : 1);
  L.env?.dispose(); L.env = fino ? entorno(R, L) : null; E.environment = L.env?.texture || null; E.environmentIntensity = .32;
  L.tartan(fino, n === 'maxima' ? R.capabilities.getMaxAnisotropy() : 8); E.traverse(q => { for (const m of [q.material].flat()) if (m) m.needsUpdate = true; }); s.w = 0;
}
// lo último de la calidad máxima: se coge la imagen ya hecha y se le da el paso por la lente
export class Lente {
  constructor() {
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.E = new T.Scene(); this.u = { i: { value: null }, v: { value: 0 }, t: { value: 0 }, c: { value: new T.Vector2(.5, .5) }, z: { value: 1 } };
    const m = this.m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 q;uniform sampler2D i;uniform float v,t,z;uniform vec2 c;
float al(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 d=q-c;float r=length(d*vec2(z,1.)),b=v*.052*smoothstep(.26,.95,r);vec3 s=vec3(0.);float j=al(gl_FragCoord.xy+t);for(int k=0;k<10;k++)s+=texture2D(i,q-d*b*((float(k)+j)/10.)).rgb;s/=10.;
vec3 h=vec3(0.);for(int k=0;k<8;k++){float a=float(k)*.785+j;vec3 x=texture2D(i,q+vec2(cos(a)/z,sin(a))*(.008+.012*al(vec2(float(k),j)))).rgb;h+=x*smoothstep(.82,1.,dot(x,vec3(.3,.59,.11)));}s+=h*.02;
s*=1.-.2*smoothstep(.45,1.1,r);s+=(al(gl_FragCoord.xy*.7+t*3.)-.5)*.022;gl_FragColor=vec4(s,1.);}` })); m.frustumCulled = false; this.E.add(m);
  }
  pasa(R, x, y, a, b, vel) { const p = R.getPixelRatio(), w = Math.floor(a * p), h = Math.floor(b * p); if (!this.t || this.t.image.width !== w || this.t.image.height !== h) { this.t?.dispose(); this.t = new T.FramebufferTexture(w, h); this.t.minFilter = this.t.magFilter = T.LinearFilter; }
    R.copyFramebufferToTexture(this.t, new T.Vector2(Math.floor(x * p), Math.floor(y * p))); this.u.i.value = this.t; this.u.v.value = vel; this.u.t.value = performance.now() % 1000 / 1000; this.u.z.value = a / b; const c = R.autoClear; R.autoClear = false; R.render(this.E, this.cam); R.autoClear = c; }
}
