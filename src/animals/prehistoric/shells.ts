import * as THREE from "three";
import { NOISE, patch, registerSpecies } from "../../engine/index.ts";

const G = "Prehistoric sea";
const q = new THREE.Quaternion();
const fw = new THREE.Vector3();
const sd = new THREE.Vector3();
const M = new THREE.Matrix4();
const n = new THREE.Vector3();
class Mesh {
  P: number[] = [];
  K: number[] = [];
  I: number[] = [];
  /** k: part, two pattern coordinates, one spare */
  grid(nu: number, nv: number, f: (u: number, v: number) => [number, number, number, number, number, number, number]) {
    const b = this.P.length / 3;
    for (let i = 0; i <= nu; i++)
      for (let j = 0; j <= nv; j++) {
        const r = f(i / nu, j / nv);
        this.P.push(r[0], r[1], r[2]);
        this.K.push(r[3], r[4], r[5], r[6]);
      }
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const a = b + i * (nv + 1) + j;
        const c = a + nv + 1;
        this.I.push(a, a + 1, c, c, a + 1, c + 1);
      }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute("aK", new THREE.Float32BufferAttribute(this.K, 4));
    g.setIndex(this.I);
    g.computeVertexNormals();
    // smooth over the line where a tube closes on itself
    const N = g.getAttribute("normal") as THREE.BufferAttribute;
    const by = new Map<string, number>();
    const s = new THREE.Vector3();
    const t = new THREE.Vector3();
    for (let i = 0; i < N.count; i++) {
      const key = `${[0, 1, 2].map((k) => Math.round(this.P[i * 3 + k] * 1e4)).join()}|${Math.floor(this.K[i * 4])}`;
      const j = by.get(key);
      if (j === undefined) {
        by.set(key, i);
        continue;
      }
      s.fromBufferAttribute(N, i).add(t.fromBufferAttribute(N, j));
      if (s.lengthSq() < 0.05) continue;
      s.normalize();
      N.setXYZ(i, s.x, s.y, s.z);
      N.setXYZ(j, s.x, s.y, s.z);
    }
    return g;
  }
}

// ---------- Ammonite ----------
/** A flat spiral shell: the tube grows by the same ratio every turn. The opening is at the front, low down, with the head in it. */
function ammonite() {
  const m = new Mesh();
  const W = 3.6;
  const R0 = 0.4;
  const g = Math.log(2.25) / 6.28318;
  const end = -1.05;
  const cx = -0.09;
  const at = (t: number, v: number, inner = 1): [number, number, number, number] => {
    const a = (1 - t) * W * 6.28318;
    const r = R0 * Math.exp(-g * a);
    const h = r * 0.3;
    const w = r * 0.235;
    const th = v * 6.28318;
    const k = 1 + 0.035 * Math.cos((a * 34) / 6.28318) * (1 - 0.6 * Math.max(0, -Math.cos(th)));
    const y = Math.cos(th) * h * k * inner;
    const z = Math.sin(th) * w * k * inner;
    const rad = r - h * 0.95 + y;
    const an = end - a;
    return [cx + Math.cos(an) * rad, Math.sin(an) * rad + 0.04, z, a];
  };
  m.grid(230, 16, (t, v) => {
    const p = at(t, v);
    return [p[0], p[1], p[2], 0, p[3], v, 0];
  });
  m.grid(4, 16, (t, v) => {
    const p = at(1 - t * 0.012, v, 1 - 0.1 * t);
    return [p[0], p[1], p[2], 1, t, v, 0];
  }); // the lip turns in
  m.grid(7, 12, (t, v) => {
    const th = t * 3.14159;
    const a = v * 6.28318;
    const r = R0 * Math.exp(-g * W * 6.28318);
    return [cx + Math.sin(th) * Math.cos(a) * r, 0.04 + Math.sin(th) * Math.sin(a) * r, Math.cos(th) * r * 0.3, 0, W * 6.28318, v, 0];
  }); // the heart of the spiral is solid
  // head: mantle, two eyes, hood and ten arms
  const c = at(1, 0.25);
  const c2 = at(1, 0.75);
  const o = new THREE.Vector3((c[0] + c2[0]) / 2, (c[1] + c2[1]) / 2, 0);
  const an = end;
  const dir = new THREE.Vector3(-Math.sin(an), Math.cos(an), 0);
  const out = new THREE.Vector3(Math.cos(an), Math.sin(an), 0);
  const hr = R0 * 0.27;
  const wr = R0 * 0.21;
  m.grid(9, 13, (t, v) => {
    const a = v * 6.28318;
    const r = Math.cos(t * 1.45) ** 0.6;
    const d = -0.06 + t * 0.17;
    return [
      o.x + dir.x * d + out.x * Math.cos(a) * hr * r,
      o.y + dir.y * d + out.y * Math.cos(a) * hr * r,
      Math.sin(a) * wr * r,
      2,
      t,
      v,
      d,
    ];
  });
  for (const s of [1, -1]) {
    const e = o.clone().addScaledVector(dir, 0.035).addScaledVector(out, -0.02);
    m.grid(8, 12, (t, v) => {
      const th = t * 3.14159;
      const a = v * 6.28318;
      const r = 0.031;
      return [
        e.x + Math.sin(th) * Math.cos(a) * r,
        e.y + Math.sin(th) * Math.sin(a) * r,
        s * (wr * 0.86 + Math.cos(th) * r * 0.8),
        3,
        t,
        v,
        0,
      ];
    });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.28318 + 0.26;
    const L = i % 3 ? 0.23 : 0.36;
    const b = o
      .clone()
      .addScaledVector(dir, 0.07)
      .addScaledVector(out, Math.cos(a) * hr * 0.55)
      .add(new THREE.Vector3(0, 0, Math.sin(a) * wr * 0.55));
    const d = dir
      .clone()
      .addScaledVector(out, Math.cos(a) * 0.42)
      .add(new THREE.Vector3(0, 0, Math.sin(a) * 0.42))
      .normalize();
    const u = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 0.3, 1)).normalize();
    const v2 = new THREE.Vector3().crossVectors(d, u);
    m.grid(9, 5, (t, v) => {
      const h = v * 6.28318;
      const r = 0.0135 * (1 - t * 0.86);
      const p = b
        .clone()
        .addScaledVector(d, t * L)
        .addScaledVector(u, Math.cos(h) * r)
        .addScaledVector(v2, Math.sin(h) * r);
      return [p.x, p.y, p.z, 4 + i * 0.01, t, v, i];
    });
  }
  return { g: m.geometry(), o, dir };
}
function ammoniteLook(o: THREE.Vector3, dir: THREE.Vector3) {
  const vertexHead = "attribute vec4 aK, aSwim; attribute vec3 aTint; varying vec4 vK; varying vec3 vOP, vT; uniform vec3 uO, uD;";
  const vertex = `vK = aK; vOP = position; vT = aTint; if(aK.x > 1.5){ if(aK.x > 3.5){ float t = aK.y, i = aK.w; float w = t*t*.075; transformed += vec3(.35*sin(aSwim.x*1.1+i*1.7-t*3.2), sin(aSwim.x*.9+i*2.3-t*3.6), .9*sin(aSwim.x*1.3+i*.9-t*3.))*w; transformed -= uD*dot(position-uO,uD)*.18*sin(aSwim.x*.5)*t; } transformed = mix(transformed, uO - uD*.10 + (transformed-uO)*.25, aSwim.w); }`;
  const uniforms = { uO: { value: o }, uD: { value: dir } };
  return {
    material: patch(
      new THREE.MeshPhysicalMaterial({
        roughness: 0.34,
        clearcoat: 0.6,
        clearcoatRoughness: 0.25,
        side: THREE.DoubleSide,
        envMapIntensity: 0.8,
      }),
      {
        key: "ammonite",
        uniforms,
        vertexHead,
        vertex,
        fragmentHead: `varying vec4 vK; varying vec3 vOP, vT; ${NOISE} float rb;`,
        color: `{ float nz = n3(vOP*30.)*.6+n3(vOP*90.)*.4; vec3 c; rb = 0.; if(vK.x < .5){ float a = vK.y, side = .5-.5*cos((vK.z)*6.28318); float rib = .5+.5*cos(a*34./6.28318*6.28318); rib = .5+.5*cos(a*34.); float far = clamp(fwidth(a)*24.,0.,1.); rib = mix(rib,.5,far); rb = rib; float flame = smoothstep(.46,.60,n3(vec3(a*2.6, abs(vK.z-.5)*5., 3.))*.6+.4*(.5+.5*sin(a*5.5+3.*abs(vK.z-.5))));
      c = mix(vec3(.60,.47,.30), vec3(.26,.075,.03), flame*.9)*(.62+.45*rib)*(.8+.4*nz); c = mix(c, vec3(.50,.44,.36), smoothstep(6.,14.,a)*.5); float pearl = pow(1.-abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.); c += (.5+.5*cos(6.28318*(vec3(0.,.33,.67)+pearl*1.3+a*.15)))*pearl*.16; if(!gl_FrontFacing) c *= 1.; }
      else if(vK.x < 1.5) c = vec3(.45,.36,.26)*(.8+.4*nz); else if(vK.x < 2.5){ float sp = smoothstep(.55,.66,nz); c = mix(vec3(.62,.30,.18), vec3(.30,.09,.05), sp); } else if(vK.x < 3.5){ float d = vK.y; c = mix(vec3(.02), vec3(.70,.58,.30), smoothstep(.13,.17,min(d,1.-d))); c = mix(c, vec3(.30,.12,.07), smoothstep(.34,.38,min(d,1.-d))); } else c = mix(vec3(.62,.30,.20), vec3(.78,.55,.42), .5+.5*sin(vK.y*60.))*(.7+.4*nz);
      diffuseColor.rgb = c*vT; }`,
        normal: "if(vK.x < .5) normal = bump(normal, -vViewPosition, rb*.018*length(vViewPosition)*.05, 1.);",
        emissive: "if(vK.x > 1.5) totalEmissiveRadiance += diffuseColor.rgb*uShallow*.18;",
      },
    ),
    depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { key: "ammonited", uniforms, vertexHead, vertex }),
  };
}
registerSpecies({
  id: "ammonite",
  name: "Ammonite",
  latin: "Perisphinctes",
  group: G,
  shape: "body",
  cm: 95,
  water: "salt",
  temp: [10, 28],
  diet: "plankton",
  temper: "calm",
  speed: 0.22,
  zone: [0.12, 0.8],
  mood: "tuck",
  most: 30,
  async model() {
    const a = ammonite();
    return { geometry: a.g, ...ammoniteLook(a.o, a.dir) };
  },
  // Swims shell first, in soft jerks, and hangs level like a float between them.
  move(f, c) {
    const w = c.world;
    const d = f.data;
    if (f.next < 0 || f.p.distanceTo(f.target) < f.len) {
      f.next = 9 + c.rnd() * 14;
      const hw = (w.max.x - w.min.x) / 2 - f.len;
      f.target.set(
        (w.min.x + w.max.x) / 2 + (c.rnd() * 2 - 1) * hw,
        w.min.y + (w.max.y - w.min.y) * (0.1 + 0.75 * c.rnd()),
        w.min.z + (w.max.z - w.min.z) * (0.2 + 0.8 * c.rnd()),
      );
      f.target.y = Math.max(f.target.y, w.floor(f.target.x, f.target.z) + f.len);
    }
    d.pulse = ((d.pulse ?? c.rnd()) + c.dt * (f.mood === "tuck" ? 1.3 : 0.42)) % 1;
    const push = Math.exp(-d.pulse * 5) * (f.mood === "tuck" ? 3.4 : 1.7) * f.cruise * 2.2;
    n.copy(f.target).sub(f.p);
    const want = Math.atan2(n.z, -n.x);
    const dy = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw));
    f.yaw += THREE.MathUtils.clamp(dy, -0.5, 0.5) * c.dt * 0.8;
    n.normalize();
    fw.set(-Math.cos(f.yaw), n.y * 0.8, Math.sin(f.yaw));
    f.v.multiplyScalar(1 - Math.min(1, c.dt * 1.5)).addScaledVector(fw, push * c.dt * 1.6);
    for (const s of w.solids) {
      sd.copy(f.p).sub(s.center);
      const D = sd.length();
      const R = s.radius + f.len * 0.6;
      if (D < R) f.v.addScaledVector(sd, ((R - D) / (D + 0.01)) * c.dt * 1.6);
    }
    f.p.addScaledVector(f.v, c.dt);
    f.p.y = Math.max(f.p.y + Math.sin(c.time * 0.7 + f.len * 40) * c.dt * 0.04, w.floor(f.p.x, f.p.z) + f.len * 0.55);
    f.p.z = Math.min(f.p.z, w.max.z);
    f.pitch = Math.sin(c.time * 0.8 + f.len * 30) * 0.07 + push * 0.05;
    f.phase += c.dt * 1.7;
    f.bend = 0;
    return true;
  },
});

// ---------- Trilobite ----------
/** A domed shield in three lobes: head with crescent eyes and cheek spines, a dozen body rings, a tail plate. */
function trilobite() {
  const m = new Mesh();
  const W = (x: number) => {
    const t = 0.5 - x;
    return t < 0.3 ? 0.3 * Math.sqrt(Math.max(0, 1 - ((0.3 - t) / 0.3) ** 2)) : 0.3 * Math.max(0, 1 - ((t - 0.3) / 0.72) ** 2.2) ** 0.62;
  };
  const top = (x: number, v: number) => {
    const a = Math.abs(v);
    const axis = Math.exp(-((a / 0.3) ** 4));
    const t = 0.5 - x;
    const sh = Math.sqrt(Math.max(0, 1 - a ** 3));
    let y = W(x) * (0.34 * sh + 0.16 * axis * (t < 0.28 ? 0.7 + t : 1));
    if (t > 0.29 && t < 0.78) y += 0.009 * Math.cos(((t - 0.29) / 0.49) * 12 * 6.28318) * (1 - a * 0.4);
    const ex = (t - 0.17) / 0.05;
    const ev = (a - 0.48) / 0.13;
    y += 0.045 * Math.exp(-(ex * ex + ev * ev));
    return y;
  };
  m.grid(84, 26, (u, w) => {
    const x = 0.5 - u * 0.98 - 0.005;
    const v = w * 2 - 1;
    return [x, top(x, v), W(x) * v, 0, u, v, 0];
  });
  m.grid(10, 6, (u, w) => {
    const x = 0.5 - u * 0.98 - 0.005;
    const v = 1 - w * 2;
    return [x, -0.004, W(x) * v, 1, u, v, 0];
  });
  for (const s of [1, -1]) {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.2, 0.02, s * 0.285),
      new THREE.Vector3(0.08, 0.015, s * 0.33),
      new THREE.Vector3(-0.08, 0.01, s * 0.335),
      new THREE.Vector3(-0.2, 0.008, s * 0.315),
    ]);
    m.grid(9, 5, (t, v) => {
      const p = c.getPoint(t);
      const a = v * 6.28318;
      const r = 0.017 * (1 - t * 0.92);
      return [p.x, p.y + Math.cos(a) * r, p.z + Math.sin(a) * r, 2, t, v, 0];
    });
    const an = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.47, 0.01, s * 0.05),
      new THREE.Vector3(0.6, 0.05, s * 0.13),
      new THREE.Vector3(0.74, 0.03, s * 0.26),
    ]);
    m.grid(9, 4, (t, v) => {
      const p = an.getPoint(t);
      const a = v * 6.28318;
      const r = 0.0055 * (1 - t * 0.7);
      return [p.x, p.y + Math.cos(a) * r, p.z + Math.sin(a) * r, 3, t, s, 0];
    });
    for (let i = 0; i < 9; i++) {
      const x = 0.22 - i * 0.068;
      const w = W(x);
      m.grid(4, 3, (t, v) => {
        const a = v * 6.28318;
        const r = 0.009 * (1 - t * 0.6);
        return [
          x + Math.cos(a) * r - t * 0.02,
          0.035 - t * 0.05 + 0.02 * Math.sin(t * 3.14),
          s * (w * 0.55 + t * w * 0.62) + Math.sin(a) * r,
          4,
          t,
          s,
          i,
        ];
      });
    }
  }
  return m.geometry();
}
const TV = `vK = aK; vOP = position; vT = aTint; if(aK.x > 2.5 && aK.x < 3.5){ transformed.z += .05*aK.y*sin(uTime*1.7+aK.z*1.3+instanceMatrix[3].x); transformed.y += .03*aK.y*sin(uTime*2.3+aK.z); } if(aK.x > 3.5) transformed.x += .035*aK.y*sin(aSwim.x*6.-aK.w*.9+aK.z*.8);
  if(aSwim.w > .001){ float R = .165/max(aSwim.w,.02); float a = (.12-transformed.x)/R; vec3 e = vec3(.12 - sin(a)*(R+transformed.y), (R+transformed.y)*cos(a) - R, transformed.z); if(aK.x > 1.5) e = mix(e, vec3(.05,0.,transformed.z*.3), aSwim.w); transformed = mix(transformed, e, smoothstep(0.,.1,aSwim.w)); transformed.y += .33*aSwim.w*smoothstep(0.,.5,aSwim.w); }`;
const TH = "attribute vec4 aK, aSwim; attribute vec3 aTint; varying vec4 vK; varying vec3 vOP, vT;";
registerSpecies({
  id: "trilobite",
  name: "Giant trilobite",
  latin: "Isotelus rex",
  group: G,
  shape: "body",
  cm: 72,
  water: "salt",
  temp: [8, 28],
  diet: "both",
  temper: "calm",
  speed: 0.1,
  zone: [0, 0],
  mood: "tuck",
  most: 20,
  async model() {
    return {
      geometry: trilobite(),
      material: patch(new THREE.MeshPhysicalMaterial({ roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.3 }), {
        key: "trilobite",
        vertexHead: TH,
        vertex: TV,
        fragmentHead: `varying vec4 vK; varying vec3 vOP, vT; ${NOISE} float rb;`,
        color: `{ float nz = n3(vOP*26.)*.6+n3(vOP*85.)*.4, t = vK.y*.98; rb = n3(vOP*110.)*.12; vec3 c = mix(vec3(.13,.055,.025), vec3(.30,.15,.065), nz); if(vK.x < .5){ float a = abs(vK.z), ring = 0.; if(t > .29 && t < .78){ ring = pow(.5-.5*cos((t-.29)/.49*12.*6.28318), 4.); rb -= ring; } float lobe = 1.-smoothstep(.0,.035,abs(a-.31)); rb -= lobe*.6*step(.27,t); c *= 1.-.55*ring-.35*lobe*step(.27,t); c *= .75+.5*smoothstep(.5,.0,a); c = mix(c, vec3(.52,.38,.22), smoothstep(.86,1.,a)*.6);
        vec2 e = vec2((t-.17)/.036,(a-.52)/.085); float ey = 1.-smoothstep(.8,1.,length(e)); vec2 hx = abs(fract(vec2(t*190., vK.z*52.))-.5); c = mix(c, vec3(.03,.022,.03)*(1.+2.*smoothstep(.45,.1,max(hx.x,hx.y))), ey); } else if(vK.x < 1.5) c *= .6; diffuseColor.rgb = c*vT; }`,
        normal: "if(vK.x < .5) normal = bump(normal, -vViewPosition, rb*.012, 1.);",
      }),
      depth: patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), {
        key: "trilobited",
        vertexHead: TH,
        vertex: TV,
      }),
    };
  },
  spawn(f, c) {
    const w = c.world;
    f.p.set(
      THREE.MathUtils.lerp(w.min.x, w.max.x, 0.12 + 0.76 * c.rnd()),
      0,
      THREE.MathUtils.lerp(w.min.z, w.max.z, 0.72 + 0.28 * c.rnd()),
    );
    f.p.y = w.floor(f.p.x, f.p.z);
    f.q = new THREE.Quaternion();
    f.data.turn = 0;
  },
  move(f, c) {
    const w = c.world;
    const d = f.data;
    const tuck = f.mood === "tuck";
    if (f.next < 0) {
      f.next = 3 + c.rnd() * 9;
      d.turn = (c.rnd() - 0.5) * 0.5;
      d.go = c.rnd() < 0.7 ? 1 : 0;
    }
    const near = w.solids.find(
      (s) => Math.hypot(s.center.x - f.p.x, s.center.z - f.p.z) < s.radius + f.len * 0.8 && s.center.y - s.radius < f.p.y + f.len,
    );
    const cx = (w.min.x + w.max.x) / 2;
    const out = f.p.x < w.min.x + 1 || f.p.x > w.max.x - 1 || f.p.z > w.max.z || f.p.z < w.min.z * 0.3;
    if (near || out) {
      const tx = near ? f.p.x - near.center.x : cx - f.p.x;
      const tz = near ? f.p.z - near.center.z : -1 - f.p.z;
      const dy = Math.atan2(-tz, tx) - f.yaw;
      f.yaw += Math.atan2(Math.sin(dy), Math.cos(dy)) * c.dt * 0.9;
    } else f.yaw += (d.turn ?? 0) * c.dt;
    const sp = tuck ? 0 : f.cruise * (d.go || near || out ? 1 : 0);
    f.p.x += Math.cos(f.yaw) * sp * c.dt;
    f.p.z -= Math.sin(f.yaw) * sp * c.dt;
    f.phase += (sp / f.len) * c.dt * 9;
    f.p.y = w.floor(f.p.x, f.p.z) + 0.01;
    const e = 0.15;
    n.set(w.floor(f.p.x - e, f.p.z) - w.floor(f.p.x + e, f.p.z), 2 * e, w.floor(f.p.x, f.p.z - e) - w.floor(f.p.x, f.p.z + e)).normalize();
    fw.set(Math.cos(f.yaw), 0, -Math.sin(f.yaw));
    fw.addScaledVector(n, -fw.dot(n)).normalize();
    sd.crossVectors(fw, n);
    (f.q ??= new THREE.Quaternion()).slerp(
      q.setFromRotationMatrix(M.makeBasis(fw, n, sd)),
      Math.min(1, c.dt * 6 + (f.phase === 0 ? 1 : 0)),
    );
    return true;
  },
});
