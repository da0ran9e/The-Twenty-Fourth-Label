// Her footprints in the snow, along the lanes to the houses she has already called at.
import * as T from '../lib/three.module.min.js';
import { seeded } from '../util.js';

/** paths: lists of points [x, y, z]. Returns one mesh of small dents. */
export function feet(room, paths, { step = .2, wide = .07, size = [.05, .1] } = {}) {
  const pos = [], uv = [], idx = [], R = seeded(3); for (const pts of paths) {
    let side = 1, left = .15; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1e-6, ux = dx / l, uz = dz / l; for (; left < l; left += step * (.9 + R() * .2)) { side = -side; const k = left / l, cx = a[0] + dx * k - uz * wide * side, cz = a[2] + dz * k + ux * wide * side, y = a[1] + dy * k + .012, n = pos.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(cx + (-uz * u * size[0] + ux * v * size[1]), y + v * size[1] * dy / l, cz + (ux * u * size[0] + uz * v * size[1])); uv.push(u, v); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); } left -= l; }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: room.U, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: T.DoubleSide, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float uNight,uDim; void main(){ float d=dot(v,v); gl_FragColor=vec4(mix(vec3(.42,.50,.68),vec3(.07,.09,.17),uNight)*(1.-uDim),smoothstep(1.,.35,d)*mix(.62,.7,uNight)); }' })); m.frustumCulled = false; m.renderOrder = 2; room.scene.add(m); return m;
}
