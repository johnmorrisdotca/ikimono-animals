import * as THREE from 'three';
import { type Fish, MAKERS, type Shoal, registerSpecies } from '../engine/index.ts';
import { Frog, LB, eye } from './freshwater.ts';
import { ground, mixc, rgb } from './shared/sculpt.ts';

// ---------- Titicaca water frog ----------
/** The largest frog that never leaves the water. It breathes through its skin, which hangs in loose folds, and does "push-ups" to wash fresh water over them. */
class WaterFrog extends Frog {
  protected override skin() {
    const S = super.skin(), lo = rgb('#8f8a68'), hi = rgb('#5b5a36'), n = this.nb - 4 * LB;
    // folds along both flanks and across the rump, wavy at the edge
    for (const side of [1, -1]) for (const [t0, t1, wide, y, f] of [[.16, .99, .120, -.026, 11], [.24, 1.0, .080, .030, 14], [.18, .86, .085, -.060, 9]] as const) S.grid(90, 7, 0, (u, v) => { const t = t0 + (t1 - t0) * u, body = .175 * Math.sin(Math.PI * Math.min(1, Math.max(.02, (t - .06) / .98))) ** .62, e = Math.sin(Math.PI * u) ** .5, w = wide * e * v; return { b: t * (n - 1), o: [0, y - .050 * v * v * e + v * .020 * Math.sin(u * f + side + y * 40), side * (body * .93 + w * (1 + .10 * Math.sin(u * f * 1.7)))], c: mixc(hi, lo, v * .6), u, v }; });
    return S;
  }
  protected override look() { const L = super.look(); return { ...L, rough: .5, coat: .22, bump: .0075, back: .12,
    color: `{ vec3 q = vR; float f = n3(q*90.); if(part < 3.5 || part > 6.5){ float up = smoothstep(.02,.12, vColor.g - vColor.b); vec3 ol = mix(vec3(.170,.118,.058), vec3(.285,.190,.105), smoothstep(.25,.75,n3(q*5.+vS.z*9.))*.8+.2*vS.z); ol = mix(ol, vec3(.050,.038,.026), smoothstep(.50,.62,n3(q*11.+vS.z*23.)*.6+n3(q*27.)*.4)*.85); ol = mix(ol, vec3(.44,.40,.27), smoothstep(.70,.80,n3(q*19.+vS.z*5.))*.55); vec3 be = mix(vec3(.42,.37,.25), vec3(.23,.19,.11), smoothstep(.4,.7,n3(q*14.))); vec3 c = mix(be, ol, up)*(.72+.5*f); float fold = abs(n3(vec3(q.x*26.,q.y*13.,q.z*13.)+n3(q*8.)*1.6)-.5)*2.; c *= .62+.5*smoothstep(.0,.35,fold); diffuseColor.rgb = c; h = smoothstep(.0,.55,fold)*.85 + f*.18; if(part > 6.5) diffuseColor = vec4(mix(c,vec3(.32,.28,.15),.5), .78); }
      else if(part > 4.5){ diffuseColor.rgb = vec3(.10,.09,.05); } else ${eye('mix(vec3(.62,.50,.22),vec3(.30,.20,.08),smoothstep(.35,.8,r))', 'smoothstep(1.1,.92,length(vU/vec2(.42,.36)))')} if(part > 3.5 && part < 4.5) diffuseColor.rgb *= vec3(1.35,.80,.60); }` }; }
  protected override special(f: Fish, s: Record<string, number>, dt: number) {
    const gy = ground(this.world).y(f.p.x, f.p.z); if (s.mode === undefined) { const r = super.special(f, s, dt); s.wait = 5 + this.r() * 30; s.up = this.r() * 12; return r; }
    if (s.mode === 0 && s.wait < 0) { this.hop(f, s, this.r() < .5 ? 3 : 5); return true; }
    if (s.mode === 1) { s.hop -= dt; if (s.hop < 0 || f.p.y > gy + f.len * 1.7) { s.mode = 3; s.wait = 0; s.ty = ground(this.world).y(s.tx, s.tz); } }
    if (s.mode === 2) s.mode = 3;
    const r = super.special(f, s, dt); if (s.mode === 0) { s.up -= dt; if (s.up < -5) s.up = 7 + this.r() * 16; if (s.up < 0) f.p.y += f.len * .055 * Math.max(0, Math.sin(-s.up * 5.03)) * dt * 9; } return r;
  }
  private hop(f: Fish, s: Record<string, number>, far: number) { this.spotOn(f, s, far); s.mode = 1; s.c = 0; s.hop = .9 + this.r() * .6; s.ty = ground(this.world).y(f.p.x, f.p.z) + f.len * 1.8; }
  /** Touched, it kicks off and settles a little further on; it never needs to come up for air. */
  override poke(i: number, e: THREE.Vector3) { const f = super.poke(i, e), s = this.peek(f), w = this.world; s.mode = 1; s.hop = 1.3; s.c = 0; s.ty = ground(w).y(f.p.x, f.p.z) + f.len * 2; s.tx = THREE.MathUtils.clamp(f.p.x + (f.p.x > e.x ? 1 : -1) * f.len * 3, w.min.x + f.len, w.max.x - f.len); return f; }
}
MAKERS.titicacafrog = WaterFrog as unknown as typeof Shoal;
registerSpecies({ id: 'titicacafrog', name: 'Titicaca water frog', latin: 'Telmatobius culeus', shape: 'body', group: 'Pond life', cm: 17, water: 'fresh', temp: [8, 17], diet: 'meat', temper: 'calm', speed: .3, zone: [0, .4], most: 10 });
registerSpecies({ id: 'orestias', name: 'Titicaca killifish (carachi)', latin: 'Orestias lutea', shape: 'side', group: 'Pond and river', cm: 13, water: 'fresh', temp: [8, 17], diet: 'both', temper: 'calm', speed: .5, zone: [.08, .7], school: .45, wave: .55, mood: 'dart', most: 40 });
