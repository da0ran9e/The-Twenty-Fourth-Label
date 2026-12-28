// Everything that floats: snow, smoke, steam, dust, and the glow round lamps and fires. One draw call; all the movement is in the shader.
import * as T from '../lib/three.module.min.js';
import { seeded } from '../util.js';

const VS = `attribute vec4 aS; attribute vec2 aK; uniform float uT,uR,uNight,uPx,uSnowK,uDust; uniform vec3 uFrom,uCen,uBox,uGrade; varying vec4 vC; varying vec2 vF;
void main(){ vec3 p=position; float kind=aK.x, z=aK.y, a=1., s=.1, add=0., k=uR<=0.?0.:smoothstep(0.,.4,uR-distance(position,uFrom)); k=max(k,uNight); vec3 c=vec3(1.); vF=vec2(0.,1.);
  if(kind<.5){ vec3 v=vec3(.10+aS.w*.12,-(.55+fract(aS.w*7.13)*.6)*z,.05), q=fract(aS.xyz+v*uT/uBox)-.5; p=uCen+q*uBox; p.x+=sin(uT*.8+aS.w*30.)*.12*z; p.z+=cos(uT*.6+aS.x*30.)*.10*z; s=(.02+aS.w*.028)*z; a=uSnowK*.9*smoothstep(.5,.42,abs(q.y))*smoothstep(.9*z,2.4*z,distance(p,cameraPosition)); c=mix(vec3(1.),vec3(.72,.8,1.),k*.6); vF.x=1.; }
  else if(kind<1.5){ float t=fract(uT*.055+aS.x); p+=vec3(t*t*1.5+sin(t*6.+aS.y*6.)*.10,t*2.3,(aS.z-.5)*t*.5)*z; s=(.14+t*.85)*z; a=(1.-t)*(1.-t)*smoothstep(0.,.1,t)*.5; c=mix(vec3(.96,.95,.96)*uGrade,vec3(.34,.38,.56),k); }
  else if(kind<2.5){ float t=fract(uT*.16+aS.x); p+=vec3(sin(t*7.+aS.y*6.)*.05,t*.62,(aS.z-.5)*.1)*z; s=(.07+t*.24)*z; a=(1.-t)*smoothstep(0.,.2,t)*.22*k; c=vec3(1.,.88,.72); }
  else if(kind<3.5){ s=z; float f=.93+.05*sin(uT*7.+aS.x*40.)+.04*sin(uT*17.+aS.y*30.); a=.34*f*mix(1.,k,aS.w); c=vec3(1.,.70,.36); add=1.; vF.y=2.2; p+=normalize(cameraPosition-p)*.12; }
  else if(kind<4.5){ s=z*(1.+.06*sin(uT*11.+aS.x*20.)); float f=.75+.16*sin(uT*9.+aS.x*20.)+.12*sin(uT*23.); a=.5*f*mix(1.,k,aS.w); c=vec3(1.,.50,.18); add=1.; vF.y=2.; p+=normalize(cameraPosition-p)*.2; }
  else { vec3 q=fract(aS.xyz+vec3(.010+aS.w*.012,.006*sin(uT*.1+aS.w*9.)/max(uT,.1),.008)*uT)-.5; p=uCen+q*uBox; p.y+=sin(uT*.22+aS.w*40.)*.12; s=.0035+aS.w*.0045; a=uDust*(.35+.35*sin(uT*.5+aS.x*50.))*(1.-k)*smoothstep(.7,2.,distance(p,cameraPosition)); c=vec3(1.,.95,.85); add=.6; vF.x=1.; }
  vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(s*uPx*projectionMatrix[1][1]/max(gl_Position.w,.05),0.,uPx*.7); if(a<.004) gl_Position=vec4(2.,2.,2.,1.); vC=vec4(c*a,a*(1.-add)); }`;
const FS = `precision mediump float; varying vec4 vC; varying vec2 vF; uniform float uDim; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float a=vF.x>.5?smoothstep(1.,.35,d):pow(1.-d,vF.y)*(vF.y>1.5?1.:1.)+0.; gl_FragColor=vC*a*(1.-uDim); }`;

export class Air {
  /** out: snow falls all round (outdoors). size: how big a metre is here (the model village is small). */
  constructor(room, { out = false, size = 1, box = [5, 2.6, 4.4], cen = [0, 1.3, -2], flakes = 420, dust = 60 } = {}) {
    const R = seeded(7), P = [], S = [], K = [], add = (p, kind, z, w) => { P.push(...p); S.push(R(), R(), R(), w ?? R()); K.push(kind, z); };
    if (out) for (let i = 0; i < flakes; i++) add(cen, 0, size); else for (let i = 0; i < dust; i++) add(cen, 5, 1);
    for (const v of Object.values(room.spot)) { const then = v.st === 'then' ? 1 : 0; if (v.kind === 'smoke') for (let i = 0; i < 7; i++) add(v.pos, 1, size); if (v.kind === 'steam') for (let i = 0; i < 6; i++) add(v.pos, 2, 1); if (v.kind === 'lamp') add(v.pos, 3, (v.r || .5) * 2.6, then); if (v.kind === 'fire') add(v.pos, 4, 1.5, then); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(S, 4)); g.setAttribute('aK', new T.Float32BufferAttribute(K, 2));
    this.U = { ...room.U, uPx: { value: 600 }, uSnowK: { value: 1 }, uDust: { value: .5 }, uCen: { value: new T.Vector3(...cen) }, uBox: { value: new T.Vector3(...box) } };
    this.mesh = new T.Points(g, new T.ShaderMaterial({ uniforms: this.U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; room.scene.add(this.mesh);
  }
}
