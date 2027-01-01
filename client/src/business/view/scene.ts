/** The 3D layer: camera, light, soft shadows, flat lights and sparks. It only draws when it is told to. */
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CustomBlending, DoubleSide, DynamicDrawUsage, IcosahedronGeometry, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LinearFilter, Matrix3, Matrix4, MaxEquation, Mesh, NoBlending, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera,
  PlaneGeometry, Scene, ShaderMaterial, UnsignedByteType, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, type Material, type Object3D,
} from 'three';
import { COS, SIN, type Layout } from './layout.ts';
import { light, type Light } from './models.ts';

/** Shadows fall to the right and a little towards us, so many units for one unit of height. */ const SLANT = new Vector2(0.5, 0.16);
const PREMULTIPLIED = { transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor } as const;
/** What a sprite looks like. Rectangles: a = half width : half height, b = how far a wave has come (0..1), c = radius of the corners in half heights. */
export const enum Look { disc, ring, streak, fill, edge, chip, puff, star }

/** Many small flat pictures in one draw call: lights on the ground, dust, sparks, confetti. Written anew for every picture, without any garbage. */
export class Sprites {
  readonly mesh: Mesh; private readonly data: Float32Array; private readonly buffer: InstancedBufferAttribute[] = []; private n = 0;
  /** onTop: among the figures; otherwise it lies on the board below everything, which is why it is drawn first, like something solid. */
  constructor(private readonly most: number, order: number, onTop: boolean) {
    const geo = new InstancedBufferGeometry(), plane = new PlaneGeometry(2, 2); geo.setAttribute('position', plane.getAttribute('position')); geo.setIndex(plane.getIndex()); this.data = new Float32Array(most * 17); let at = 0;
    for (const [name, size] of [['iC', 3], ['iU', 3], ['iV', 3], ['iK', 4], ['iS', 4]] as const) { const a = new InstancedBufferAttribute(this.data.subarray(at, (at += most * size)), size); a.setUsage(DynamicDrawUsage); geo.setAttribute(name, a); this.buffer.push(a); }
    this.mesh = new Mesh(geo, new ShaderMaterial({ ...PREMULTIPLIED, transparent: onTop, depthTest: onTop, side: DoubleSide,
      vertexShader: 'attribute vec3 iC, iU, iV; attribute vec4 iK, iS; varying vec2 p; varying vec4 k, s; void main() { p = position.xy; k = iK; s = iS; gl_Position = projectionMatrix * viewMatrix * vec4(iC + iU * p.x + iV * p.y, 1.0); }',
      fragmentShader: `varying vec2 p; varying vec4 k, s;
        float box(vec2 q, float r) { vec2 d = abs(q) - vec2(s.y, 1.0) + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
        void main() { float a = 0.0, r = length(p), w; int kind = int(s.x + 0.5); vec3 c = k.rgb; float glow = s.w;
          if (kind == 0) { a = clamp(1.0 - r, 0.0, 1.0); a *= a * (1.0 + s.y * 2.0); }
          else if (kind == 1) { w = fwidth(r); float d = abs(r - 0.82) - s.y; a = 1.0 - smoothstep(-w, w, d); a += 0.45 * exp(-max(d, 0.0) * 14.0) * smoothstep(1.0, 0.88, r); }
          else if (kind == 2) { float u = p.x * 0.5 + 0.5; a = u * u * exp(-p.y * p.y * 5.0 / (0.15 + 0.85 * u)) * smoothstep(1.0, 0.8, u); }
          else if (kind == 3 || kind == 4) { vec2 q = vec2(p.x * s.y, p.y); float d = box(q, s.w); w = fwidth(d); a = 1.0 - smoothstep(-w, w, d); if (kind == 4) { float e = 0.055 + s.z * 0.04; a *= max(smoothstep(-e - w, -e + w, d), 0.4 * smoothstep(-e * 4.5, -e, d)); } else if (s.z < 1.0) { float far = length(vec2(s.y, 1.0)) * s.z * 1.15; a *= 1.0 - smoothstep(far - 0.35, far, length(q)); } glow = 0.0; }
          else if (kind == 5) { a = 1.0; c *= 0.92 + 0.08 * s.y; }
          else if (kind == 6) { a = smoothstep(1.0, 0.35, r); c *= 0.94 + 0.06 * p.y; }
          else { float d = abs(p.x) * abs(p.y) * 14.0 + r * r; a = clamp(1.0 - d, 0.0, 1.0); }
          a = clamp(a, 0.0, 1.0) * k.a; if (a < 0.004) discard; gl_FragColor = vec4(c * a, a * (1.0 - glow)); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.matrixAutoUpdate = false;
  }
  clear() { this.n = 0; }
  /** u and v: half width and half height as vectors in the world. color: 0xrrggbb. glow 1: only adds light. */
  add(x: number, y: number, z: number, ux: number, uy: number, uz: number, vx: number, vy: number, vz: number, color: number, alpha: number, look: Look, a = 0, b = 0, c = 0) {
    const i = this.n, d = this.data, m = this.most; if (i >= m || alpha <= 0.003) return; this.n++; let o = i * 3; d[o] = x; d[o + 1] = y; d[o + 2] = z; o += m * 3; d[o] = ux; d[o + 1] = uy; d[o + 2] = uz; o += m * 3; d[o] = vx; d[o + 1] = vy; d[o + 2] = vz;
    o = m * 9 + i * 4; d[o] = (color >> 16) / 255; d[o + 1] = ((color >> 8) & 255) / 255; d[o + 2] = (color & 255) / 255; d[o + 3] = alpha; o += m * 4; d[o] = look; d[o + 1] = a; d[o + 2] = b; d[o + 3] = c;
  }
  send() { const g = this.mesh.geometry as InstancedBufferGeometry; g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const b of this.buffer) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * b.itemSize); b.needsUpdate = true; } }
}

/** Melts everything that stands still into one mesh per material. Colours lie on the corners of the triangles already. */
export function melt(from: readonly Object3D[]): Mesh[] {
  const groups = new Map<Material, Mesh[]>(); for (const o of from) { o.updateWorldMatrix(true, true); o.traverse((q) => { const m = q as Mesh; if (!m.isMesh) return; const k = m.material as Material, l = groups.get(k); if (l) l.push(m); else groups.set(k, [m]); }); }
  return [...groups].map(([mat, list]) => {
    let n = 0, k = 0, a = 0, b = 0; for (const { geometry: g } of list) { n += g.getAttribute('position').count; k += (g.getIndex() ?? g.getAttribute('position')).count; }
    const size = list[0]!.geometry.getAttribute('color').itemSize, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * size), index = new Uint32Array(k), v = new Vector3(), turn = new Matrix3();
    for (const { geometry: g, matrixWorld: w } of list) {
      const P = g.getAttribute('position'), N = g.getAttribute('normal'), I = g.getIndex(), count = I?.count ?? P.count; turn.getNormalMatrix(w); col.set(g.getAttribute('color').array as Float32Array, a * size);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(w).toArray(pos, (a + i) * 3); v.fromBufferAttribute(N, i).applyMatrix3(turn).normalize().toArray(nor, (a + i) * 3); }
      for (let i = 0; i < count; i++) index[b + i] = a + (I ? I.getX(i) : i); a += P.count; b += count;
    }
    const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(pos, 3)); geo.setAttribute('normal', new BufferAttribute(nor, 3)); geo.setAttribute('color', new BufferAttribute(col, size)); geo.setIndex(new BufferAttribute(index, 1)); const mesh = new Mesh(geo, mat); mesh.frustumCulled = false; return mesh;
  });
}
export const drop = (l: readonly Mesh[]) => { for (const m of l) { m.removeFromParent(); m.geometry.dispose(); } };

/** Things that cast a shadow: what stands still is asked again only when it changes. The shadows are so soft that simple bodies are enough: blocks for what stands, round ones for what moves. */
const STILL = 1, MOVING = 2, BALLS = 40, BLOCKS = 44;
const FULL = 'varying vec2 t; void main() { t = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export class View {
  readonly gl: WebGLRenderer; readonly scene = new Scene(); readonly camera = new OrthographicCamera(-1, 1, 1, -1, 1, 160); readonly under = new Sprites(160, -2, false); readonly over = new Sprites(260, 9, true);
  pictures = 0; draws = 0; triangles = 0; lost = false; /** The shadow of what stands still must be made again. */ stale = true;
  private readonly still: WebGLRenderTarget; private readonly moving: WebGLRenderTarget; private readonly spare: WebGLRenderTarget; private readonly caster: ShaderMaterial; private readonly blur: ShaderMaterial; private readonly page: Mesh; private readonly stage = new Scene(); private readonly flat: Mesh; private readonly balls: InstancedMesh; private readonly blocks: InstancedMesh; private n = 0; private readonly m = new Matrix4();
  private c = 1; private cx = 0; private cy = 0; private soft = 1; private lamp: Light | null = null;
  /** changed: the graphics are gone, or back again. */
  constructor(readonly canvas: HTMLCanvasElement, changed: () => void) {
    const gl = (this.gl = new WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, stencil: false })); gl.setClearColor(0, 0); gl.info.autoReset = false; gl.autoClear = false; gl.sortObjects = true;
    canvas.addEventListener('webglcontextlost', () => { this.lost = true; changed(); }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.lit(); this.stale = true; changed(); });
    const rt = () => new WebGLRenderTarget(4, 4, { depthBuffer: false, type: UnsignedByteType, minFilter: LinearFilter, magFilter: LinearFilter, generateMipmaps: false }); this.still = rt(); this.moving = rt(); this.spare = rt();
    // Every body is pressed flat along the light. Where several lie over each other the strongest counts; what is high up gives less.
    this.caster = new ShaderMaterial({ uniforms: { slant: { value: SLANT } }, side: DoubleSide, depthTest: false, depthWrite: false, blending: CustomBlending, blendEquation: MaxEquation, blendSrc: OneFactor, blendDst: OneFactor, transparent: true,
      vertexShader: 'uniform vec2 slant; varying float h; void main() { vec4 w = vec4(position, 1.0);\n#ifdef USE_INSTANCING\nw = instanceMatrix * w;\n#endif\nw = modelMatrix * w; h = max(w.y, 0.0); w.xz += slant * h; w.y = 0.0; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'varying float h; void main() { gl_FragColor = vec4(vec3(clamp(1.0 / (1.0 + h * h * 0.45), 0.0, 1.0)), 1.0); }' });
    const tri = new BufferGeometry(); tri.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.blur = new ShaderMaterial({ uniforms: { map: { value: null }, step: { value: new Vector2() } }, vertexShader: FULL, depthTest: false, depthWrite: false, blending: NoBlending, fragmentShader: 'uniform sampler2D map; uniform vec2 step; varying vec2 t; void main() { float a = texture2D(map, t).r * 0.204; a += (texture2D(map, t + step * 1.41).r + texture2D(map, t - step * 1.41).r) * 0.304; a += (texture2D(map, t + step * 3.3).r + texture2D(map, t - step * 3.3).r) * 0.094; gl_FragColor = vec4(a); }' });
    this.page = new Mesh(tri, this.blur); this.page.frustumCulled = false; this.stage.add(this.page);
    this.flat = new Mesh(tri, new ShaderMaterial({ ...PREMULTIPLIED, transparent: false, depthTest: false, uniforms: { still: { value: this.still.texture }, moving: { value: this.moving.texture } }, vertexShader: FULL, fragmentShader: 'uniform sampler2D still, moving; varying vec2 t; void main() { float a = max(texture2D(still, t).r * 0.9, texture2D(moving, t).r) * 0.4; if (a < 0.003) discard; gl_FragColor = vec4(vec3(0.09, 0.2, 0.37) * a, a); }' })); this.flat.frustumCulled = false; this.flat.renderOrder = -1;
    this.balls = new InstancedMesh(new IcosahedronGeometry(1, 1), this.caster, BALLS); this.balls.instanceMatrix.setUsage(DynamicDrawUsage); this.balls.frustumCulled = false; this.balls.layers.set(MOVING);
    this.blocks = new InstancedMesh(new BoxGeometry(1, 1, 1), this.caster, BLOCKS); this.blocks.count = 0; this.blocks.frustumCulled = false; this.blocks.layers.set(STILL);
    this.scene.add(this.blocks, this.under.mesh, this.over.mesh, this.flat, this.balls); this.lit();
  }
  /** Lamp and bright room. The shadows on the board are made here, so the lamp has none of its own. Again after the graphics were lost: the room is a picture that was only there. */
  private lit() { this.lamp?.dispose(); this.lamp = light(this.scene, this.gl, 'low'); this.lamp.key.castShadow = false; this.gl.shadowMap.enabled = false; }
  /** side, top, bottom: so much larger than the board, in CSS pixels. shade: pixels of the picture for one of the shadow. */
  size(l: Layout, side: number, top: number, bottom: number, dpr: number, shade: number) {
    const w = l.w + 2 * side, h = l.h + top + bottom, c = (this.c = l.c), cam = this.camera; this.cx = l.w / 2; this.cy = l.h / 2; this.gl.setPixelRatio(dpr); this.gl.setSize(w, h, true);
    cam.left = -w / 2 / c; cam.right = w / 2 / c; cam.top = (l.h / 2 + top) / c; cam.bottom = -(l.h / 2 + bottom) / c; cam.position.set(0, SIN * 80, COS * 80); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const sw = Math.max(8, Math.round((w * dpr) / shade)), sh = Math.max(8, Math.round((h * dpr) / shade)); for (const t of [this.still, this.moving, this.spare]) t.setSize(sw, sh); this.soft = (c * (sw / w)) / 24; this.stale = true;
  }
  /** Pixels of the board to the ground of the world and back. */
  gx(x: number) { return (x - this.cx) / this.c; } gz(y: number) { return (y - this.cy) / (this.c * SIN); } px(x: number) { return x * this.c + this.cx; } py(z: number, h = 0) { return z * this.c * SIN - h * this.c * COS + this.cy; }
  /** Marks what casts a standing shadow. */
  casts(o: Object3D) { o.traverse((q) => { if ((q as Mesh).isMesh) q.layers.enable(STILL); }); }
  /** Blocks that throw the shadows of everything that stands still: middle and sizes, six numbers each. */
  stands(l: readonly number[]) { const n = Math.min(BLOCKS, l.length / 6); for (let i = 0; i < n; i++) { const o = i * 6; this.blocks.setMatrixAt(i, this.m.makeScale(l[o + 3]!, l[o + 4]!, l[o + 5]!).setPosition(l[o]!, l[o + 1]!, l[o + 2]!)); } this.blocks.count = n; this.blocks.instanceMatrix.needsUpdate = true; this.stale = true; }
  begin() { this.under.clear(); this.over.clear(); this.n = 0; }
  /** Shadow of something round that moves: middle and half sizes in units. */
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number) { if (this.n >= BALLS) return; this.balls.setMatrixAt(this.n++, this.m.makeScale(rx, ry, rz).setPosition(x, y, z)); }
  /** A light on the ground: middle and half sizes in pixels of the board. */
  ground(x: number, y: number, w: number, h: number, color: number, alpha: number, look: Look, a = 0, b = 0, c = 0) { this.under.add(this.gx(x), 0, this.gz(y), w / this.c, 0, 0, 0, 0, -h / (this.c * SIN), color, alpha, look, a, b, c); }
  /** A spark that looks at us: middle in the world, half size in units, turned by r. */
  spark(x: number, y: number, z: number, w: number, h: number, r: number, color: number, alpha: number, look: Look, a = 0, b = 0, c = 0) { const s = Math.sin(r), k = Math.cos(r); this.over.add(x, y, z, k * w, s * w * COS, -s * w * SIN, -s * h, k * h * COS, -k * h * SIN, color, alpha, look, a, b, c); }
  private shade(target: WebGLRenderTarget, layer: number) {
    const { gl, camera: cam } = this; cam.layers.set(layer); this.scene.overrideMaterial = layer === STILL ? this.caster : null; gl.setRenderTarget(target); gl.clear(); gl.render(this.scene, cam); this.scene.overrideMaterial = null; cam.layers.set(0);
    const u = this.blur.uniforms; for (const [from, to, x, y] of [[target, this.spare, 1, 0], [this.spare, target, 0, 1]] as const) { u.map!.value = from.texture; u.step!.value.set((x * this.soft * 1.5) / target.width, (y * this.soft * 1.5) / target.height); gl.setRenderTarget(to); gl.render(this.stage, cam); } gl.setRenderTarget(null);
  }
  draw() {
    if (this.lost) return; const { gl } = this; gl.info.reset(); this.under.send(); this.over.send(); this.balls.count = this.n; this.balls.visible = this.n > 0; this.balls.instanceMatrix.needsUpdate = true;
    if (this.stale) { this.stale = false; this.shade(this.still, STILL); } this.shade(this.moving, MOVING); gl.clear(); gl.render(this.scene, this.camera); this.pictures++; this.draws = gl.info.render.calls; this.triangles = gl.info.render.triangles;
  }
  dispose() { this.gl.dispose(); for (const t of [this.still, this.moving, this.spare]) t.dispose(); }
}
