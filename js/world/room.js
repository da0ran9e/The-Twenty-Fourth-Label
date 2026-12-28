// One baked room: geometry, its two paintings of light (1998 and 1958), the reveal between them, and the camera on its rail.
import * as T from '../lib/three.module.min.js';
import { clamp, damp, lerp, ease } from '../util.js';
import { bytes } from '../bytes.js';

const NOISE = `float h1(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
/** Everything in a room shares these. */
export const shared = () => ({
  tNow: { value: null }, tThen: { value: null }, uT: { value: 0 }, uFrom: { value: new T.Vector3() }, uR: { value: 0 },          // reveal: how far 1958 has spread from uFrom, metres
  uNight: { value: 0 }, uGrade: { value: new T.Vector3(1, 1, 1) }, uTorch: { value: new T.Vector4(0, 0, -1, 0) }, uDim: { value: 0 }, // whole scene in its second light (the village after dark), colour of the hour, torch (direction, strength), darkness round a close look
  uShadow: { value: null }, uProj: { value: new T.Matrix4() }, uLampAt: { value: new T.Vector3(0, 2, 2) }, uShadowK: { value: 0 }, uNear: { value: .62 }, uShadeNow: { value: 0 }, // figures thrown on the walls by a lamp at uLampAt; uNear: nothing nearer to the lamp than this part of the way to the wall is shaded; uShadeNow: how much 1998 is shaded too
  uSkyA: { value: new T.Color('#b9cbe2') }, uSkyM: { value: new T.Color('#dfe8f2') }, uSkyB: { value: new T.Color('#eef2f6') }, uFlick: { value: 1 }
});
const VS = `attribute vec2 buv; varying vec2 vUv; varying vec3 vW; void main(){ vUv=buv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
// k: how much of 1958 is at this point; e: distance to the edge of the spreading light
const REVEAL = `float e=-1., k=0.; if(uR>0.){ float d=distance(vW,uFrom), n=vn(vW*5.)*.6+vn(vW*13.)*.4; e=uR-d-n*.55; k=smoothstep(0.,.28,e); } k=max(k,uNight); float edge=uR<=0.?0.:exp(-pow((e-.12)*7.,2.));`;
// Out of doors, behind the wall, every slope takes the shadow: seen from beside the lamp, the figures stay whole there.
const SHADE = `uniform float uNear,uShadeNow; float shade(){ if(uShadowK<=0.) return 0.; vec4 q=uProj*vec4(vW,1.); vec2 s=q.xy/q.w*.5+.5; vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); float face=max(abs(dot(N,normalize(uLampAt-vW))),.3*smoothstep(1.02,1.12,q.w)); return q.w>uNear&&s.x>0.&&s.x<1.&&s.y>0.&&s.y<1. ? texture2D(uShadow,s).a*uShadowK*smoothstep(.02,.25,face)*smoothstep(uNear,uNear+.08,q.w) : 0.; }`;
const FS = `precision highp float; varying vec2 vUv; varying vec3 vW; uniform sampler2D tNow,tThen,uShadow; uniform float uT,uR,uDim,uShadowK,uFlick,uNight; uniform vec3 uFrom,uGrade,uLampAt; uniform vec4 uTorch; uniform mat4 uProj; ${NOISE} ${SHADE}
void main(){
  ${REVEAL}
#if MODE==1
  if(k>.5) discard;
#elif MODE==2
  if(k<.5) discard;
#endif
  vec3 c=vec3(0.);
#if MODE!=2
  if(k<1.) { vec3 a=texture2D(tNow,vUv).rgb; if(uShadeNow>0.) a*=mix(vec3(1.),vec3(.16,.15,.2),shade()*uShadeNow); c=a*uGrade; if(uTorch.w>0.){ float q=1.-dot(normalize(vW-cameraPosition),uTorch.xyz), f=distance(vW,cameraPosition); c+=a*vec3(1.25,1.06,.8)*uTorch.w*(exp(-pow(q/.038,2.))+.18*exp(-q*16.))*mix(1.,.62,smoothstep(2.,8.,f)); } }
#endif
#if MODE!=1
  if(k>0.) { vec3 w=texture2D(tThen,vUv).rgb*uFlick; w*=mix(vec3(1.),vec3(.15,.11,.13),shade()); float dusk=uNight*(1.-uNight)*3.; c=mix(c,w,k)+max(w-c,vec3(0.))*dusk; }
#endif
  c+=vec3(1.,.62,.26)*edge*.55*smoothstep(0.,.6,uR); c*=1.-uDim; gl_FragColor=vec4(c,1.);
}`;
const FLAKES = `float flakes(vec2 p,float s,float v){ p*=s; p.y+=uT*v; p.x+=sin(uT*.6+floor(p.y)*2.1)*.35; vec2 i=floor(p),f=fract(p)-.5; float r=h1(vec3(i,s)); vec2 o=vec2(h1(vec3(i,s+1.)),h1(vec3(i,s+2.)))-.5; return smoothstep(.17*r+.02,.0,length(f-o*.6))*step(.42,r); }`;
const PANE = `precision highp float; varying vec2 vUv; varying vec3 vW; uniform sampler2D uShadow; uniform float uT,uR,uDim,uNight,uShadowK; uniform vec3 uFrom,uSkyA,uSkyM,uSkyB,uThenA,uThenB,uLampAt; uniform vec2 uSize; uniform float uFrost,uSnow; uniform mat4 uProj; ${NOISE} ${FLAKES} ${SHADE}
void main(){ ${REVEAL} vec2 p=vUv*uSize;
  float hill=.30+.10*sin(p.x*1.7+1.)+.05*sin(p.x*4.3); vec3 now=mix(uSkyB,uSkyM,smoothstep(.1,.6,vUv.y)); now=mix(now,uSkyA,smoothstep(.5,1.,vUv.y)*.6); now=mix(now*.93+.02,now,smoothstep(hill-.05,hill+.05,vUv.y)); vec3 then=mix(uThenB,uThenA,smoothstep(.0,1.,vUv.y));
  vec3 c=mix(now,then,k); float s=flakes(p,5.,.9)+flakes(p+7.,8.5,1.1)*.7+flakes(p+3.,14.,1.5)*.45; c+=s*uSnow*mix(vec3(.25),vec3(.5,.52,.6),k);
  float fr=vn(vec3(p*9.,1.))*.55+vn(vec3(p*23.,2.))*.45, rim=min(min(vUv.x,1.-vUv.x)*uSize.x,min(vUv.y,1.-vUv.y)*uSize.y); c=mix(c,mix(min(uSkyB*1.2+.05,vec3(1.)),vec3(.42,.5,.66),k),smoothstep(.34,.0,rim-fr*.22+.05)*uFrost*.75); c*=mix(vec3(1.),vec3(.2,.16,.2),shade()*max(k,uShadeNow));
  c+=edge*step(.001,uR)*vec3(1.,.62,.26)*.5; gl_FragColor=vec4(c*(1.-uDim),1.); }`;
// The open sky behind the outdoor places: colours of the hour, soft cloud, stars after dark.
const SKY = `precision highp float; varying vec2 vUv; varying vec3 vW; uniform float uT,uR,uDim,uNight,uHor,uStars; uniform vec3 uFrom,uSkyA,uSkyM,uSkyB,uThenA,uThenB; uniform vec2 uSize; ${NOISE}
void main(){ ${REVEAL} float h=clamp((vUv.y-uHor)/(1.-uHor),0.,1.); vec2 p=vUv*uSize; float cl=vn(vec3(p.x*.09+uT*.006,p.y*.24,3.))*.6+vn(vec3(p.x*.23+uT*.011,p.y*.6,5.))*.4;
  vec3 now=mix(uSkyB,uSkyM,smoothstep(0.,.32,h)); now=mix(now,uSkyA,smoothstep(.2,.95,h)); now=mix(now,mix(uSkyB,vec3(1.),.25),smoothstep(.45,.85,cl)*.38*(1.-h*.5));
  vec3 then=mix(uThenB,uThenA,smoothstep(0.,.75,h)); then+=vec3(.10,.09,.12)*smoothstep(.5,.9,cl)*(1.-h)*.6; vec2 g=p*1.7,i=floor(g); float r=h1(vec3(i,7.)); vec2 o=vec2(h1(vec3(i,8.)),h1(vec3(i,9.)))*.7+.15; float st=step(.86,r)*smoothstep(.085*(r-.8)*5.,0.,length(fract(g)-o))*(.65+.35*sin(uT*(1.+r*2.)+r*40.)); then+=vec3(.9,.93,1.)*st*smoothstep(.12,.5,h)*(1.-smoothstep(.45,.75,cl)*.8);
  vec3 c=mix(now,then,k); c+=edge*vec3(1.,.62,.26)*.4; gl_FragColor=vec4(c*(1.-uDim),1.); }`;
const tex = (ld, url) => new Promise((ok, no) => ld.load(url, t => { t.colorSpace = T.NoColorSpace; t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; ok(t); }, undefined, no));

export class Room {
  /** Fetches and builds a room. small: use the half-size pictures. */
  static async load(id, { small = false, base = 'rooms/' } = {}) {
    const d = `${base}${id}/`, s = small ? '_s' : '', ld = new T.TextureLoader(); const [meta, bin, now, then] = await Promise.all([fetch(d + 'room.json').then(r => r.json()), bytes(d + 'geo.json'), tex(ld, `${d}now${s}.webp`), tex(ld, `${d}then${s}.webp`)]);
    return new Room(meta, bin, now, then);
  }
  constructor(meta, bin, now, then) {
    this.meta = meta; this.id = meta.id; this.U = shared(); this.U.tNow.value = now; this.U.tThen.value = then; this.scene = new T.Scene(); this.parts = {}; this.part = {}; this.panes = []; this.view = meta.view; this.spot = meta.spot;
    const P = new Uint16Array(bin, 0, meta.nv * 3), UV = new Uint16Array(bin, meta.uv, meta.nv * 2), n = meta.mesh.reduce((a, m) => Math.max(a, m.i + m.ni), 0), I = meta.u32 ? new Uint32Array(bin, meta.idx, n) : new Uint16Array(bin, meta.idx, n), pos = new Float32Array(meta.nv * 3), k = meta.sc / 65535; for (let i = 0; i < P.length; i++) pos[i] = P[i] * k + meta.lo[i % 3];
    const mat = m => new T.ShaderMaterial({ uniforms: this.U, vertexShader: VS, fragmentShader: FS, defines: { MODE: m }, side: T.DoubleSide, extensions: { derivatives: true } }), mats = { both: mat(0), now: mat(1), then: mat(2) };
    for (const m of meta.mesh) {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos.subarray(m.v * 3, (m.v + m.nv) * 3), 3)); g.setAttribute('buv', new T.BufferAttribute(UV.subarray(m.v * 2, (m.v + m.nv) * 2), 2, true)); g.setIndex(new T.BufferAttribute(I.slice(m.i, m.i + m.ni), 1));
      let M = mats[m.st]; if (m.kind) { const D = m.data || {}, sky = m.kind === 'sky'; M = new T.ShaderMaterial({ uniforms: { ...this.U, uThenA: { value: new T.Color(sky ? '#0a1230' : '#141d3a') }, uThenB: { value: new T.Color(sky ? '#2e3f74' : '#2c3a63') }, uSize: { value: new T.Vector2(D.w || 1, D.h || 1) }, uFrost: { value: 1 }, uSnow: { value: 1 }, uHor: { value: D.horizon || 0 } }, vertexShader: VS, fragmentShader: sky ? SKY : PANE, side: T.DoubleSide, extensions: { derivatives: true } }); }
      const o = new T.Mesh(g, M); o.frustumCulled = false; if (m.at) { o.position.set(...m.at); o.quaternion.set(...m.q); o.userData.home = { p: o.position.clone(), q: o.quaternion.clone() }; } if (m.part) (this.part[m.part] ||= []).push(o); if (m.kind) this.panes.push(o); this.scene.add(o);
    }
  }
  /** Moves a named part away from where it rests: d is an offset in metres, turn an angle round axis. */
  move(name, { d = [0, 0, 0], axis = 'y', turn = 0, hide = false } = {}) { for (const o of this.part[name] || []) { const h = o.userData.home ||= { p: o.position.clone(), q: o.quaternion.clone() }; o.position.set(h.p.x + d[0], h.p.y + d[1], h.p.z + d[2]); o.quaternion.setFromAxisAngle(new T.Vector3(+(axis === 'x'), +(axis === 'y'), +(axis === 'z')), turn).multiply(h.q); o.visible = !hide; } }
  /** Makes a part of something that is baked into the room, so that it can leave its place while it is held: every triangle that lies wholly within r of c. */
  lift(name, c, r) {
    if (this.part[name]) return; const list = this.part[name] = [], within = (P, i) => Math.abs(P[i * 3] - c[0]) < r[0] && Math.abs(P[i * 3 + 1] - c[1]) < r[1] && Math.abs(P[i * 3 + 2] - c[2]) < r[2];
    for (const o of [...this.scene.children]) {
      const g = o.geometry, P = g?.attributes.position?.array, I = g?.index?.array; if (!P || !I || !g.attributes.buv || o.userData.home || this.panes.includes(o)) continue; const stay = [], go = []; for (let i = 0; i < I.length; i += 3) (within(P, I[i]) && within(P, I[i + 1]) && within(P, I[i + 2]) ? go : stay).push(I[i], I[i + 1], I[i + 2]); if (!go.length) continue;
      const q = new T.BufferGeometry(); q.setAttribute('position', g.attributes.position); q.setAttribute('buv', g.attributes.buv); q.setIndex(new T.BufferAttribute(new I.constructor(go), 1)); g.setIndex(new T.BufferAttribute(new I.constructor(stay), 1)); const m = new T.Mesh(q, o.material); m.frustumCulled = false; this.scene.add(m); list.push(m);
    }
  }
  /** Throws the shadow canvas on a wall. axis z: a wall facing the viewer at depth at; axis x: a side wall at x = at. x0, y0, w, h: the rectangle it fills there; lamp: where the light stands. */
  throwOn({ axis = 'z', at, x0, y0, w, h, lamp, flip = false }) {
    const L = lamp, n = axis === 'z' ? 2 : 0, u = axis === 'z' ? 0 : 2, a = 1 / (at - L[n]), b = -L[n] * a, row = (o0, size, i, f = 1) => { const r = [0, 0, 0, 0], q = 2 / size; r[n] += (q * (L[i] - o0) - 1) * a * f; r[3] += ((q * (L[i] - o0) - 1) * b - q * L[i]) * f; r[i] += q * f; return r; };
    const X = row(x0, w, u, flip ? -1 : 1), Y = row(y0, h, 1), W = [0, 0, 0, b]; W[n] = a; this.U.uProj.value.set(...X, ...Y, 0, 0, 0, 0, ...W); this.U.uLampAt.value.set(...L);
  }
  dispose() { this.scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.U.tNow.value.dispose(); this.U.tThen.value.dispose(); }
}
/** Camera on a rail: drag slides it between the room's left and right ends, a close view flies it to one thing. */
export class Rig {
  constructor(cam) { this.cam = cam; this.x = this.tx = 0; this.y = this.ty = 0; this.k = 0; this.tk = 0; this.close = null; this.z = this.tz = 0; this.pos = new T.Vector3(); this.aim = new T.Vector3(); this.a = new T.Vector3(); this.b = new T.Vector3(); this.sway = 1; this.lift = 0; }
  set(room) { this.v = room.view; this.x = this.tx = this.y = this.ty = this.z = this.tz = 0; this.k = this.tk = 0; this.close = null; }
  /** Look closely at a named view, or back out with null. */
  go(name) { if (name) { this.close = this.v[name]; this.tk = 1; } else this.tk = 0; }
  /** How far the rail goes: past its ends a narrow screen can still turn its head, or things by the side walls would never come into view. */
  get reach() { return 1 + .6 * clamp((.8 - (this.cam.aspect || 1)) / .3); }
  drag(dx, dy) { if (this.tk) return; this.tx = clamp(this.tx - dx, -this.reach, this.reach); this.ty = clamp(this.ty + dy, -1, 1); }
  update(dt, t, aspect) {
    const { v, cam } = this, L = v.left || v.main, R = v.right || v.main, M = v.main; this.x = damp(this.x, this.tx, 7, dt); this.y = damp(this.y, this.ty, 7, dt); this.z = damp(this.z, this.tz, 7, dt); this.k += (this.tk - this.k) * (1 - Math.exp(-4.2 * dt)); if (Math.abs(this.tk - this.k) < .001) this.k = this.tk;
    const E = this.x < 0 ? L : R, u = Math.abs(this.x), mix = (o, key, u) => o.set(lerp(M[key][0], E[key][0], u), lerp(M[key][1], E[key][1], Math.min(u, 1)), lerp(M[key][2], E[key][2], u)); mix(this.pos, 'pos', Math.min(u, 1)); mix(this.aim, 'aim', u); const far = Math.max(1, this.pos.distanceTo(this.aim) / 5); this.aim.y += this.y * .75 * far + this.lift; this.pos.y -= this.y * .12; this.pos.lerp(this.aim, this.z * .45);
    const tall = 2 * Math.atan(Math.tan(M.fov * Math.PI / 360) / Math.max(aspect, .72)) * 180 / Math.PI; let f = aspect < 1 ? Math.min(tall, 68) : M.fov; this.pos.x += Math.sin(t * .31) * .02 * this.sway * far; this.pos.y += Math.sin(t * .43) * .012 * this.sway * far;
    if (this.k && this.close) { const c = this.close, q = ease(clamp(this.k)), fc = aspect < 1 ? Math.min(78, 2 * Math.atan(Math.tan(c.fov * Math.PI / 360) / aspect) * 180 / Math.PI) : c.fov; this.pos.lerp(this.a.set(...c.pos), q); this.aim.lerp(this.b.set(...c.aim), q); f = lerp(f, fc, q); }
    cam.position.copy(this.pos); cam.fov = f; cam.aspect = aspect; cam.updateProjectionMatrix(); cam.lookAt(this.aim); cam.updateMatrixWorld();
  }
}
