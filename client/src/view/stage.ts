/** Builds a course out of kit pieces: every solid gets its skin, then the scenery goes around it. */
import * as THREE from 'three';
import type { LevelDef, Solid } from '../../../shared/levels.ts';
import { Rng } from '../../../shared/rng.ts';
import { ink, liquid, sky } from './gl.ts';
import { at, buffer, merge, shape, type Model, type Piece } from './models.ts';
import { THEMES, type Theme } from './themes.ts';

export type Kit = Map<string, Model>;
const box = (w: number, h: number, d: number, c: string) => shape(new THREE.BoxGeometry(w, h, d).translate(w / 2, h / 2, 0), c, 'rust');

export class Stage {
  readonly root = new THREE.Group(); readonly theme: Theme; private trash: { dispose(): void }[] = [];
  constructor(kit: Kit, readonly level: LevelDef, themeId: string, private near: THREE.ShaderMaterial) {
    const T = (this.theme = THEMES[themeId] ?? THEMES.rustworks!), rng = new Rng(level.w * 977 + level.h), front: Piece[] = [], back: Piece[] = [];
    const put = (id: string, m: THREE.Matrix4, to = front) => { const g = kit.get(id)?.base; if (g) to.push({ geo: g, m }); return !!g; };
    const bare = !kit.size;
    for (const s of level.solids) { if (bare) front.push({ geo: box(s.w, s.h, 3.2, '#8a7a5c'), m: at(s.x, s.y, -0.4) }); else this.skin(s, put, rng); }
    for (const [id, x, y, z, ry = 0, s = 1] of T.props) { put(id, at(x, y, -z, ry, s)); if (id === 'goalgate') put('flag', at(x - 2.55, y, -1.7)); }
    // Scrap heaps and wrecks along the bottom, then the ruined city, row behind row
    const g = T.ground, junk = ['junk_a', 'junk_b', 'junk_c', 'junk_a', 'carwreck', 'pipe_mouth', 'junk_c', 'tyres'];
    for (let i = 0; i < T.heaps * 3; i++) put(rng.pick(junk), at(-10 + ((level.w + 20) * (i + rng.next())) / (T.heaps * 3), g - 0.4, -7 - rng.next() * 9, rng.next() * 0.8 - 0.4, 1 + rng.next() * 0.8));
    for (let i = 0; i < T.heaps; i++) put(rng.pick(['junk_a', 'junk_b', 'junk_c']), at(-6 + ((level.w + 12) * (i + rng.next())) / T.heaps, g - 2.6, 2.6, rng.next() * 0.6, 0.9));
    const far = ['sky_a', 'sky_b', 'sky_c', 'sky_d', 'sky_e', 'sky_f'];
    const span = Math.max(level.w, level.h * 2.1) + 44;
    for (const [z, n, up] of [[17, 7, 0], [27, 8, 2], [40, 9, 5]] as const) for (let i = 0; i < Math.round((n * T.far * span) / 80); i++) { const s = 0.9 + rng.next() * 0.7; put(rng.pick(far), at(level.w / 2 + span * ((i + rng.next() * 0.7) / Math.round(n * T.far * span / 80) - 0.5), g - 1 + up * rng.next(), -z - rng.next() * 5, rng.next() < 0.5 ? 0 : Math.PI, [s, s * (0.9 + rng.next() * 0.5) * Math.max(1, level.h / 26), s]), back); }
    this.add(front, near, true); this.add(back, near, false);
    const pal = new THREE.Mesh(new THREE.PlaneGeometry(300, 120), sky({ value: T.p })); pal.position.set(level.w / 2, level.h / 2 + 12, -78); this.root.add(pal); this.trash.push(pal.geometry, pal.material);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(280, 140).rotateX(-Math.PI / 2), liquid(T.p.liquid, T.p.liquid2, level.liquid === 'slag' ? 1 : 0)); pool.position.set(level.w / 2, g + (level.liquid === 'track' ? -0.35 : 0.1), -36); this.root.add(pool); this.trash.push(pool.geometry, pool.material);
    this.root.updateMatrixWorld(true);
  }
  private add(list: Piece[], mat: THREE.Material, shadow: boolean) {
    if (!list.length) return;
    // Cut into columns, so the parts of a long course that are off screen cost nothing.
    const cols = new Map<number, Piece[]>(); for (const p of list) { const k = Math.floor(p.m.elements[12]! / 14); (cols.get(k) ?? cols.set(k, []).get(k)!).push(p); }
    for (const c of cols.values()) { const m = new THREE.Mesh(buffer(merge(c)), mat); m.matrixAutoUpdate = false; if (shadow) m.layers.enable(1); this.root.add(m); this.trash.push(m.geometry); }
  }
  private skin(s: Solid, put: (id: string, m: THREE.Matrix4) => boolean, rng: Rng) {
    const g = this.theme.ground, row = (l: string, m: string[], r: string, y: number) => { for (let i = 0; i < s.w; i++) put(i === 0 ? l : i === s.w - 1 ? r : rng.pick(m), at(s.x + i, y)); };
    // In a course that goes up, legs from every floor to the ground would be a forest: up there the floors hang.
    const legs = (y: number) => { if (this.level.h > this.level.w && y > 10) return; for (let b = y; b > g - 3; b -= 4) { if (s.w >= 4) { const n = Math.max(1, Math.floor(s.w / 5)); for (let i = 0; i < n; i++) put('legs_4', at(s.x + (s.w * (i + 0.5)) / n - 2, b, -2.2)); } else put('leg_1', at(s.x + s.w / 2 - 0.5, b, -2)); } };
    switch (s.skin) {
      case 'deck': row('deck_l', ['deck_a', 'deck_b'], 'deck_r', s.y); legs(s.y); break;
      case 'beam': row('beam_l', ['beam_m'], 'beam_r', s.y); break;
      case 'concrete': row('concrete_l', ['concrete_m'], 'concrete_r', s.y); legs(s.y); break;
      case 'tower': {
        const k = s.w >= 3 ? 4 : 1, sx = s.w / k; put(`towercap_${k}`, at(s.x, s.y + s.h - 1, 0, 0, [sx, 1, 1]));
        const n = Math.max(1, Math.round((s.h - 1) / 2)), sy = (s.h - 1) / (n * 2); for (let i = 0; i < n; i++) put(`tower_${k}`, at(s.x, s.y + i * 2 * sy, 0, 0, [sx, sy, 1]));
        for (let b = s.y; b > g - 2 && s.y < 6; b -= 2) put(`tower_${k}`, at(s.x, b - 2, 0, 0, [sx, 1, 1])); break;
      }
      case 'furnace': {
        const sx = s.w / 4; put('furnace_top', at(s.x, s.y + s.h - 1, 0, 0, [sx, 1, 1])); let y = s.y + s.h - 1, mouth = false;
        while (y > g) { if (!mouth && y - 2 >= g) { put('furnace_mouth', at(s.x, y - 2, 0, 0, [sx, 1, 1])); y -= 2; mouth = true; } else { put('furnace_mid', at(s.x, y - 1, 0, 0, [sx, 1, 1])); y -= 1; } } break;
      }
      case 'boxcar': { const n = Math.max(2, Math.round(s.w / 2)), w = s.w / n; for (let i = 0; i < n; i++) put(i === 0 ? 'boxcar_l' : i === n - 1 ? 'boxcar_r' : 'boxcar_m', at(s.x + i * w, s.y, 0, 0, [w / 2, s.h / 4, 1])); put('bogie', at(s.x + 0.5, s.y)); put('bogie', at(s.x + s.w - 2.9, s.y)); break; }
      case 'container': put('container', at(s.x, s.y, 0, 0, [s.w / 6, s.h / 3, 1])); for (let b = s.y; b > g - 1; b -= 4) { put('leg_1', at(s.x + 0.5, b, -1.4)); put('leg_1', at(s.x + s.w - 1.5, b, -1.4)); } break;
      case 'hull': for (let x = 0; x < s.w; x++) { put('hull_top', at(s.x + x, s.y + s.h - 1)); put('hull_rail', at(s.x + x, s.y + s.h, 0)); for (let y = Math.min(s.y, g - 2); y < s.y + s.h - 1; y++) put(y === s.y + s.h - 3 && x % 3 === 1 ? 'hull_porthole' : y >= 4 ? 'hull_a' : 'hull_b', at(s.x + x, y)); } break;
      case 'pipe': for (let i = 0; i < s.w; i += 4) put('pipe_4', at(s.x + i + 2, s.y)); break;
    }
  }
  dispose() { this.trash.forEach((t) => t.dispose()); this.root.removeFromParent(); }
}
export const nearMaterial = () => ink();
