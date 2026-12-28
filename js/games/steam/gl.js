// The drawing layer of the steam puzzle: a few small WebGL programs that lay pictures over one another. Every picture holds the same thing lit by four lights (day, street lamp, gas, match); here they are added up.
// Everything is placed in stage units: the whole scene is 1000 wide and 747 high, y downwards.
import { clamp, seeded, TAU } from '../../util.js';
export const SW = 1000, SH = 747;
const VS = `attribute vec2 p; attribute vec2 uv; attribute vec4 c; uniform vec4 uView; varying vec2 vUv,vPos; varying vec4 vC; void main(){ vUv=uv; vPos=p; vC=c; vec2 q=(p-uView.xy)*uView.zw; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.); }`;
const LIT = `precision highp float; varying vec2 vUv,vPos; uniform sampler2D t4,t1,tM; uniform vec4 uW,uClip; uniform vec3 uGas,uFire; uniform float uRoom,uA;
vec3 lin(vec3 c){ return pow(max(c,0.),vec3(2.2)); } vec4 un(vec4 c){ return vec4(c.rgb/max(c.a,.004),c.a); } vec4 cell(float x,float y){ return un(texture2D(t4,clamp(vUv,.003,.997)*.5+vec2(x,y))); } float lum(vec3 c){ return dot(c,vec3(.3,.6,.1)); }
vec3 grade(vec3 x){ vec3 y=clamp((x*(2.35*x+.06))/(x*(2.25*x+.62)+.13),0.,1.); y=clamp(mix(vec3(dot(y,vec3(.2126,.7152,.0722))),y,1.02),0.,1.); return mix(y*12.92,1.055*pow(max(y,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,y)); }
void main(){
  vec4 D=uRoom>.5?un(texture2D(t1,vUv)):cell(0.,0.); vec3 day=lin(D.rgb), lamp=lin(cell(.5,0.).rgb), gas=lin(cell(0.,.5).rgb), fire=lin(cell(.5,.5).rgb); float a=D.a;
  if(uRoom>.5){ vec2 q=(vPos-vec2(0.,250.))/vec2(1000.,170.); if(q.y>0.&&q.y<1.){ float m=texture2D(tM,q).a; float up=texture2D(tM,q-vec2(0.,.045)).a, dn=texture2D(tM,q+vec2(0.,.045)).a; if(m+up+dn>.01){ float e=up-dn, rim=1.+.42*max(0.,e)-.30*max(0.,-e); day*=mix(vec3(1.),vec3(.50,.58,.70),m)*rim; lamp*=mix(1.,.38,m)*rim; gas*=mix(1.,.62,m)*rim; fire*=mix(1.,.5,m)*rim; } } }
  float d=length(vPos-uFire.xy)/190.; vec3 s=day*uW.x+lamp*uW.y+gas*uGas*uW.z+fire*vec3(1.,.58,.28)*uW.w*uFire.z*(exp(-d*d)+.10);
  if(uClip.z>0.){ vec2 e=(vPos-uClip.xy)/uClip.zw; float o=length(e); a*=e.y>0.?smoothstep(1.02,.94,o):smoothstep(1.02,.94,abs(e.x)); }
  a*=uA; gl_FragColor=vec4(grade(s)*a,a); }`;
const SKY = `precision highp float; varying vec2 vUv,vPos; uniform sampler2D t4,tM; uniform float uNight,uT,uMist,uSash; float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); } float vn(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float flakes(vec2 p,float s,float v){ p/=s; p.y-=uT*v; p.x+=sin(uT*.5+floor(p.y)*2.1)*.3; vec2 i=floor(p),f=fract(p)-.5; float r=h(i+s); vec2 o=vec2(h(i+s+1.7),h(i+s+3.1))-.5; return smoothstep(.13*r+.03,.0,length(f-o*.6))*step(.45,r); }
void main(){ vec2 u=vUv; vec3 A=texture2D(t4,vec2(u.x*.5,u.y)).rgb, B=texture2D(t4,vec2(.5+u.x*.5,u.y)).rgb; vec3 c=mix(A,A*vec3(.10,.13,.24),uNight)+B*smoothstep(.35,.9,uNight);
  float s=flakes(vPos,58.,.55)*.8+flakes(vPos+40.,34.,.75)*.6+flakes(vPos+9.,19.,1.05)*.4; c+=s*mix(vec3(.30,.31,.33),vec3(.24,.21,.20),uNight);
  if(vPos.y<uSash&&uMist>.002){ float w=1.-texture2D(tM,vec2(vPos.x/1000.,vPos.y/uSash)).a, lo=smoothstep(-.35,1.,vPos.y/uSash+uMist*1.35-1.), n=vn(vPos*.05)*.5+vn(vPos*.16)*.3+vn(vPos*.7)*.2, m=clamp(lo*w*(.72+.4*n),0.,1.)*min(1.,uMist*1.6);
    vec3 fog=mix(vec3(.60,.66,.75),vec3(.125,.135,.185),uNight)+uNight*vec3(.34,.20,.08)*exp(-pow(length((vPos-vec2(300.,60.))/vec2(380.,260.)),2.)*1.6); fog+=(vn(vPos*1.3)-.5)*.05; c=mix(c,fog+c*.16,m*.88)+B*smoothstep(.35,.9,uNight)*m*.30; c+=smoothstep(.02,.4,w*(1.-w))*uMist*.05; }
  gl_FragColor=vec4(c,1.); }`;
const PIC = `precision highp float; varying vec2 vUv; varying vec4 vC; uniform sampler2D t4; void main(){ gl_FragColor=texture2D(t4,vUv)*vC; }`;

export function makePainter(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true, depth: false, powerPreference: 'low-power' }), prog = {}, buf = gl.createBuffer(), V = new Float32Array(8 * 6 * 1400); let n = 0, now = null, view = [0, 0, 1, 1], held = null;
  const build = fs => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } ['p', 'uv', 'c'].forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u }; };
  prog.lit = build(LIT); prog.sky = build(SKY); prog.pic = build(PIC); gl.bindBuffer(gl.ARRAY_BUFFER, buf); [[0, 2, 0], [1, 2, 8], [2, 4, 16]].forEach(([i, s, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 32, o); }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const use = P => { if (now !== P) { now = P; gl.useProgram(P.p); if (P.u.t4) gl.uniform1i(P.u.t4, 0); if (P.u.t1) gl.uniform1i(P.u.t1, 1); if (P.u.tM) gl.uniform1i(P.u.tM, 2); } gl.uniform4f(P.u.uView, ...view); }, bind = (t, i = 0) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
  const put = (x, y, u, v, r, g, b, a) => { const i = n++ * 8; V[i] = x; V[i + 1] = y; V[i + 2] = u; V[i + 3] = v; V[i + 4] = r; V[i + 5] = g; V[i + 6] = b; V[i + 7] = a; }, send = () => { gl.bufferData(gl.ARRAY_BUFFER, V.subarray(0, n * 8), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, n); n = 0; };
  const four = (P, [u0, v0, u1, v1], c) => { for (const i of [0, 1, 2, 0, 2, 3]) put(P[i][0], P[i][1], i === 1 || i === 2 ? u1 : u0, i > 1 ? v1 : v0, ...c); }, WHITE = [1, 1, 1, 1];
  const box = (x, y, w, h, r = 0) => { const c = Math.cos(r), s = Math.sin(r), q = (a, b) => [x + a * w * c - b * h * s, y + a * w * s + b * h * c]; return [q(-.5, -.5), q(.5, -.5), q(.5, .5), q(-.5, .5)]; };
  const P = {
    gl, light: { w: [1, 0, 0, 0], gas: [.3, .5, 1], fire: [0, 0, 0] },
    texture(src) { const t = gl.createTexture(); bind(t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; },
    renew(t, src) { bind(t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); },
    begin(v, W, H) { view = v; gl.viewport(0, 0, W, H); gl.clearColor(.02, .02, .035, 1); gl.clear(gl.COLOR_BUFFER_BIT); },
    sky(tex, wipe, { night, t, mist, sash }) { P.flush(); use(prog.sky); const u = prog.sky.u; bind(tex); bind(wipe, 2); gl.uniform1f(u.uNight, night); gl.uniform1f(u.uT, t); gl.uniform1f(u.uMist, mist); gl.uniform1f(u.uSash, sash); four([[90, -62], [910, -62], [910, 338], [90, 338]], [0, 0, 1, 1], WHITE); send(); },
    /** One thing in all its lights. at: middle x, y, width, height, turn. extra: { a: how solid, clip: [x, y, rx, ry], day, mask } */
    lit(tex, x, y, w, h, r = 0, { a = 1, clip, day, mask, dim = 1 } = {}) { P.flush(); use(prog.lit); const u = prog.lit.u, L = P.light; bind(tex); if (day) bind(day, 1); if (mask) bind(mask, 2); gl.uniform1f(u.uRoom, day ? 1 : 0); gl.uniform1f(u.uA, a); gl.uniform4f(u.uW, ...L.w.map(v => v * dim)); gl.uniform3f(u.uGas, ...L.gas); gl.uniform3f(u.uFire, ...L.fire); gl.uniform4f(u.uClip, ...(clip || [0, 0, 0, 0])); four(box(x, y, w, h, r), [0, 0, 1, 1], WHITE); send(); },
    // ---- plain pictures, gathered up and sent together
    from(tex) { if (held !== tex) { P.flush(); held = tex; } },
    /** cell: [u0, v0, u1, v1]. rgb 0..1, a: how much it covers; glow: 1 adds light instead of covering. */
    pic(cell, x, y, w, h, r, [cr, cg, cb], a = 1, glow = 0) { if (n > 8000) P.flush(); four(box(x, y, w, h, r), cell, [cr * a, cg * a, cb * a, a * (1 - glow)]); },
    tri(...pts) { if (n > 8000) P.flush(); for (const q of pts) put(...q); },
    flush() { if (!n) return; use(prog.pic); bind(held); send(); },
    end() { P.flush(); }, lose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
  return P;
}
const sheet = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
/** Soft things drawn once: four puffs of steam, a glow, a gas flame, a match flame, a spark, a matchstick, plain white. */
export const CELL = { puff: i => [i * .125 + .002, .004, i * .125 + .123, .246], glow: [.502, .004, .623, .246], gas: [.629, .008, .684, .496], fire: [.692, .008, .747, .496], spark: [.752, .004, .873, .246], stick: [.002, .77, .498, .83], burnt: [.002, .87, .498, .93], white: [.90, .1, .91, .11], drop: [.752, .254, .81, .37] };
export const bits = () => sheet(1024, 512, g => {
  const r = seeded(8), blob = (x, y, R, s) => { const f = g.createRadialGradient(x, y, 0, x, y, R); for (const [k, c] of s) f.addColorStop(k, c); g.fillStyle = f; g.fillRect(x - R, y - R, 2 * R, 2 * R); };
  for (let i = 0; i < 4; i++) for (let k = 0; k < 46; k++) { const a = r() * TAU, d = Math.sqrt(r()) * 34, R = 10 + r() * 20; blob(64 + i * 128 + Math.cos(a) * d, 64 + Math.sin(a) * d, R, [[0, `rgba(255,255,255,${.12 + r() * .19})`], [.6, 'rgba(255,255,255,.065)'], [1, 'rgba(255,255,255,0)']]); }
  blob(576, 64, 62, [[0, 'rgba(255,255,255,1)'], [.18, 'rgba(255,255,255,.62)'], [.45, 'rgba(255,255,255,.2)'], [.75, 'rgba(255,255,255,.045)'], [1, 'rgba(255,255,255,0)']]);
  const tongue = (x, w, h, c, y = 250) => { g.beginPath(); g.moveTo(x, y - h); g.bezierCurveTo(x + w * .35, y - h * .6, x + w * .55, y - h * .3, x + w * .42, y - h * .08); g.quadraticCurveTo(x, y + h * .06, x - w * .42, y - h * .08); g.bezierCurveTo(x - w * .55, y - h * .3, x - w * .35, y - h * .6, x, y - h); g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 12; g.fill(); g.shadowBlur = 0; };
  tongue(672, 40, 220, 'rgba(38,80,255,.55)', 236); tongue(672, 30, 170, 'rgba(60,130,255,.6)', 236); tongue(672, 19, 84, 'rgba(150,235,255,.95)', 234); tongue(737, 46, 214, 'rgba(255,110,20,.5)', 236); tongue(737, 38, 180, 'rgba(255,170,50,.8)', 232); tongue(737, 24, 120, 'rgba(255,240,190,1)', 226); tongue(737, 24, 26, 'rgba(70,110,255,.8)', 236);
  g.save(); g.translate(832, 64); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4 * (i ? 1 : 0)); const f = g.createLinearGradient(-60, 0, 60, 0), k = i % 2 ? .5 : 1; f.addColorStop(.5 - .5 * k, 'rgba(255,255,255,0)'); f.addColorStop(.5, `rgba(255,255,255,${k})`); f.addColorStop(.5 + .5 * k, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(-60, -1.3, 120, 2.6); } g.restore(); blob(832, 64, 20, [[0, '#fff'], [1, 'rgba(255,255,255,0)']]);
  const stick = (y, a, b, head) => { const f = g.createLinearGradient(0, y, 0, y + 28); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.fillRect(10, y + 2, 470, 24); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,50,20,${r() * .16})`; g.fillRect(10 + r() * 400, y + 3 + r() * 22, 30 + r() * 90, 1); } g.fillStyle = head; g.beginPath(); g.ellipse(474, y + 14, 30, 16, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.ellipse(470, y + 8, 18, 5, 0, 0, TAU); g.fill(); }; stick(395, '#ecd2a2', '#b08a58', '#8a241b'); stick(446, '#3a2c24', '#17110e', '#0d0a09');
  g.fillStyle = '#fff'; g.fillRect(910, 40, 40, 40); blob(800, 160, 26, [[0, 'rgba(255,255,255,.9)'], [.5, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]);
});
/** What is outside, out of focus: left half by day, right half the lights that come on. */
export const outside = () => sheet(512, 128, g => {
  const r = seeded(19), f = g.createLinearGradient(0, 0, 0, 128); f.addColorStop(0, '#8ea3c4'); f.addColorStop(.5, '#c3cddd'); f.addColorStop(.7, '#dcdcdf'); g.fillStyle = f; g.fillRect(0, 0, 256, 128);
  const hill = (y, h, c, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 128); for (let x = 0; x <= 256; x += 4) g.lineTo(x, y - h * Math.sin(x / 256 * Math.PI * k + k) + Math.sin(x * .11) * 1.2); g.lineTo(256, 128); g.fill(); }; hill(74, 16, '#b4c0d3', 1.3); hill(88, 9, '#c9d3e2', 2.2);
  const lights = []; for (let i = 0; i < 9; i++) { const x = 12 + i * 28 + r() * 9, y = 82 + r() * 12, w = 15 + r() * 9, h = 9 + r() * 5; g.fillStyle = ['#7f8494', '#8b8790', '#757d90'][i % 3]; g.fillRect(x, y, w, h); g.fillStyle = '#eef2f8'; g.beginPath(); g.moveTo(x - 2, y + 1); g.lineTo(x + w / 2, y - 8 - r() * 3); g.lineTo(x + w + 2, y + 1); g.fill(); lights.push([x + 3, y + 3], [x + w - 6, y + 3]); }
  for (let i = 0; i < 14; i++) { const x = r() * 256, h = 7 + r() * 10; g.fillStyle = 'rgba(84,100,112,.75)'; g.beginPath(); g.moveTo(x - h * .3, 96); g.lineTo(x, 96 - h); g.lineTo(x + h * .3, 96); g.fill(); } hill(108, 5, '#e4eaf3', 1.7);
  const sharp = sheet(256, 128, q => q.drawImage(g.canvas, 0, 0, 256, 128, 0, 0, 256, 128)); for (let i = 1; i < 30; i++) { const a = i * 2.4, d = Math.sqrt(i / 30) * 5.5; g.globalAlpha = 1 / (i + 1); g.drawImage(sharp, Math.cos(a) * d, Math.sin(a) * d); } g.globalAlpha = 1; // out of focus, as a camera would have it
  g.fillStyle = '#000'; g.fillRect(256, 0, 256, 128); g.globalCompositeOperation = 'lighter'; for (const [x, y] of lights) { if (r() < .25) continue; const R = 5 + r() * 2.5, q = g.createRadialGradient(x + 256, y, 0, x + 256, y, R); q.addColorStop(0, 'rgba(255,190,96,1)'); q.addColorStop(.42, 'rgba(255,170,76,.75)'); q.addColorStop(.55, 'rgba(255,150,60,.18)'); q.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = q; g.fillRect(x + 256 - R, y - R, 2 * R, 2 * R); }
  const q = g.createRadialGradient(276, 30, 0, 276, 30, 60); q.addColorStop(0, 'rgba(255,196,110,.9)'); q.addColorStop(.12, 'rgba(255,176,86,.5)'); q.addColorStop(.4, 'rgba(255,150,60,.12)'); q.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = q; g.fillRect(256, 0, 90, 100);
});
