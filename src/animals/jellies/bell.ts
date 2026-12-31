// The bell, the arms and the glow of a jellyfish: its shape and its shaders.
import * as THREE from "three";
import { NOISE, waterGlsl } from "../../engine/index.ts";

/**
 * Jellyfish. The bell is a formula that the graphics card bends with every pulse. Arms and tentacles hang
 * on an invisible rope that each animal drags behind it, so they trail, bunch up and swing like the real thing.
 * One unit is the width of the bell, and up is +y.
 */
export const NODES = 18;
/** Coloured lamps of a jellyfish gallery. Their strength is zero in every other scene. */
export const lamps = { uLampA: { value: new THREE.Color("#3a6cff") }, uLampB: { value: new THREE.Color("#ff4fa0") }, uLamp: { value: 0 } };
export type Kind = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export interface Build {
  /** 0 moon, 1 sea nettle, 2 lion's mane, 3 crown jelly, 4 golden jelly, 5 man o' war, 6 comb jelly */
  kind: Kind;
  /** height of the bell */
  high: number;
  /** how round its shoulders are */
  round: number;
  /** how far a pulse closes it */
  squeeze: number;
  /** length of the rope, in bell widths */
  reach: number;
  /** optical thickness: low is glassy, high is solid */
  body: number;
  tentacles: { n: number; len: number; width: number; seg: number; rows?: number; group?: number };
  arms: { n: number; len: number; width: number; seg: number };
  skin: string;
  mark: string;
  limb: string;
  arm: string;
  /** seconds for one pulse */
  beat: number;
  rings?: [number, number];
}
const SHAPE = /* glsl */ `
uniform float uKind, uHigh, uRound, uSqueeze;
float beat(float ph){ float a = .5 + .5*sin(ph + .75*cos(ph)); return a*a; }
/** Point of the bell: angle, 0 at the crown to 1 at the rim, phase of the pulse. */
vec3 bell(float a, float s, float ph, float inside){
  if(uKind > 5.5){ // comb jelly: a glass egg with eight ribs
    float t = 3.14159*s, r = .33*pow(sin(t), .82)*(1. + .055*cos(a*8.)*sin(t)) * (1. - inside*.55); return vec3(cos(a)*r*1.12, .5*cos(t)*(1.-inside*.35), sin(a)*r*.86); }
  if(uKind > 4.5){ // man o' war: a gas-filled float with a crest, lying along x
    float t = 3.14159*s, c = cos(t), q = pow(max(sin(t),0.), .62); float x = -.5*c; float up = sin(a); float r = .155*q*(1.+.18*c);
    float y = up*r*(up > 0. ? 1.15 : .72), z = cos(a)*r; float crest = smoothstep(.80,1.,up)*q; y += crest*(.115 + .016*sin(x*52.))*smoothstep(.0,.35,q); z *= 1.-crest*.72; z += crest*.018*sin(x*21.+ph*.3);
    y += .05*x*x*4.*(1.-crest); return vec3(x, y, z)*(1.-inside*.12); }
  float c = beat(ph - s*1.1)*uSqueeze;
  float t = s*1.5708, r = .5*pow(sin(t), uRound), y = uHigh*(pow(max(cos(t),0.), .9) - .35);
  float lobes = uKind < .5 ? .008*cos(a*16.) : uKind < 1.5 ? .014*abs(cos(a*16.)) : uKind < 2.5 ? .075*pow(abs(cos(a*4.)),.7)-.03 : uKind < 3.5 ? .045*abs(cos(a*11.)) : .02*abs(cos(a*3.5));
  float rim = smoothstep(.72, 1., s); r += lobes*rim;
  r *= 1. - c*.62*s*s; y -= c*.30*s*s*(1.+uHigh) - c*.07*(1.-s*s); y -= rim*(uKind < .5 ? .012 : .045 + lobes*.6);
  float th = (uKind < .5 ? .055 : uKind > 3.5 ? .12 : .075)*(1.-s*s*.96); y -= inside*th; r *= 1. - inside*.03;
  if(uKind > 2.5 && uKind < 3.5){ float g = smoothstep(.05,.0,abs(s-.62)); y -= g*.04; r -= g*.02; }
  return vec3(cos(a)*r, y, sin(a)*r);
}`;
export const VERT = /* glsl */ `
attribute vec4 aJ; attribute vec4 aK; attribute vec4 aSwim; attribute vec3 aTint; ${SHAPE}
uniform sampler2D tRope; uniform float uReach, uPx, uTime, uCurrent, uSurfaceY;
varying vec4 vJ; varying vec4 vK; varying vec3 vWP, vN, vTint, vOP; varying float vFade, vFlash, vPh;
vec3 node(float i){ return texelFetch(tRope, ivec2(int(clamp(i,0.,${NODES - 1}.)), int(aSwim.y+.5)), 0).xyz; }
vec3 rope(float d){ float x = clamp(d/uReach, 0., .999)*${NODES - 1}., i = floor(x), f = x-i; vec3 a = node(i-1.), b = node(i), c = node(i+1.), e = node(i+2.); if(i < .5) a = 2.*b-c; return b + .5*f*(c-a + f*(2.*a-5.*b+4.*c-e + f*(3.*(b-c)+e-a))); }
vec3 hang(vec3 root, vec3 top, float v, float L, float id, float pull, float size){
  vec3 q = rope(v*L) + (root-top)*mix(1., pull, smoothstep(0.,.9,v)); float w = v*L*size; float t = uTime*.8;
  q += w*.075*vec3(sin(v*L*2.6 - t*1.3 + id*40.), .25*sin(v*3.-t+id*9.), cos(v*L*2.3 - t*1.1 + id*63.)) ; return q; }
void main(){
  float part = aJ.x, ph = aSwim.x, size = length(instanceMatrix[1].xyz); vJ = aJ; vK = aK; vTint = aTint; vFlash = aSwim.z; vPh = ph; vFade = 1.; vec3 w, n; mat3 R = mat3(instanceMatrix)/size; vOP = vec3(0.);
  if(part < 1.5){ float a = aJ.y, s = aJ.z, in1 = part; vec3 p = bell(a,s,ph,in1); float e = .012; float s1 = min(s+e, 1.), s0 = max(s-e, .0);
    vec3 du = bell(a+e,max(s,.02),ph,in1)-bell(a-e,max(s,.02),ph,in1), dv = bell(a,s1,ph,in1)-bell(a,s0,ph,in1); n = cross(dv, du); n = s < .01 && uKind < 4.5 ? vec3(0.,1.,0.) : normalize(n+1e-7); if(dot(n, p-vec3(0.,uKind<4.5?-.35:0.,0.)) < 0.) n = -n;
    vOP = p; w = (instanceMatrix*vec4(p,1.)).xyz; n = R*n; }
  else { vec3 top = rope(0.); vec3 rl = uKind > 5.5 ? vec3(aK.x,-.12,aK.y) : uKind > 4.5 ? vec3(aK.x,-.085,aK.y) : part < 2.5 ? bell(aJ.y, aK.y, ph, .3) : vec3(cos(aJ.y),0.,sin(aJ.y))*aK.y - vec3(0.,uHigh*.35+.02,0.);
    vec3 root = (instanceMatrix*vec4(rl,1.)).xyz; float v = aJ.z, L = aK.z, id = aJ.w;
    float coil = uKind > 4.5 && uKind < 5.5 ? .5+.5*sin(uTime*.23+id*37.) : 0.; L *= 1.-coil*.45;
    vec3 c = hang(root, top, v, L, id, part < 2.5 ? (uKind > 4.5 ? .8 : .42) : .55, size), c2 = hang(root, top, v+.02, L, id, part < 2.5 ? (uKind > 4.5 ? .8 : .42) : .55, size);
    vec3 tg = normalize(c2-c+1e-6), vd = normalize(c-cameraPosition), sd = normalize(cross(tg, vd)); vOP = vec3(v*L, 0., 0.);
    if(part < 2.5){ if(coil > 0.){ float k = coil*smoothstep(.02,.2,v); c += size*.012*k*(sd*sin(v*150.) + cross(tg,sd)*cos(v*150.)); }
      float wd = aK.w*size*(1.-v*.72)*(uKind > 4.5 && uKind < 5.5 ? 1.+.7*pow(.5+.5*sin(v*L*95.+id*40.), 3.) : 1.), px = wd*uPx/max(.1, dot(c-cameraPosition, -vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]))); float mn = max(px, .75); vFade = px/mn; w = c + sd*float(gl_VertexID%2 == 0 ? -1. : 1.)*wd*(mn/px); vJ.y = float(gl_VertexID%2 == 0 ? -1. : 1.); n = -vd; vFade *= smoothstep(1.,.75,v); }
    else { float x = aK.x, tw = aJ.y + v*2.2 + .4*sin(uTime*.3+id*20.); vec3 o1 = normalize(cross(tg, vec3(cos(tw),.01,sin(tw)))), o2 = cross(tg,o1); float wd = aK.w*size*(.35+1.3*v)*(1.-smoothstep(.45,1.,v)*.85);
      float fr = sin(v*L*24. + x*2. + id*9. - uTime*.7), fr2 = sin(v*L*53. + id*31. + uTime*.4); float ax = abs(x); w = c + o1*x*wd*(1.+.25*fr2*ax) + o2*wd*(fr*.55*ax + fr2*.22*ax*ax); n = normalize(o2 + o1*fr*.9*sign(x) + tg*fr2*.5); vFade = smoothstep(1.,.85,v); } }
  vWP = w; vN = n; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.);
  if(uKind > 4.5 && uKind < 5.5 && cameraPosition.y < uSurfaceY){ // the sail shows through the surface, squashed by refraction as a diver sees it
    if(w.y > uSurfaceY) w.y = uSurfaceY + (w.y-uSurfaceY)*.75; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); vec4 q = projectionMatrix*viewMatrix*vec4(w + normalize(cameraPosition-w)*min(3., length(cameraPosition-w)*.4), 1.); gl_Position.z = q.z/q.w*gl_Position.w; }
}`;
export const FRAG = () => /* glsl */ `
varying vec4 vJ; varying vec4 vK; varying vec3 vWP, vN, vTint, vOP; varying float vFade, vFlash, vPh;
uniform float uKind, uBody, uLamp, uHigh; uniform vec3 uSkin, uMark, uLimb, uArm, uLampA, uLampB; ${waterGlsl()} ${NOISE}
vec3 hue(float h){ return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1., 0., 1.); }
void main(){
  vec3 V = normalize(cameraPosition-vWP), N = normalize(vN); float nv = abs(dot(N,V)); if(dot(N,V) < 0.) N = -N;
  float part = vJ.x, a = vJ.y, s = vJ.z; vec3 alb = uSkin, glow = vec3(0.); float tau = uBody, gloss = 0.;
  if(part < 1.5){ gloss = part < .5 ? 1. : .15; float grain = n3(vec3(cos(a)*s*26., sin(a)*s*26., uKind*9.));
    if(uKind < .5){ // moon jelly: four horseshoes and fine branching canals
      vec2 p = vec2(cos(a),sin(a))*s*.5; vec2 q = abs(p); if(q.y > q.x) q = q.yx; vec2 d = q-vec2(.150,.0); float ring = abs(length(d*vec2(1.,.86))-.066), open = smoothstep(-.050,-.026,d.x); float g = smoothstep(.024,.007,ring)*open;
      float fork = sin(a*16. + sin(s*9.)*.35)*.5+.5; float can = smoothstep(.955,1.,abs(cos(a*8.)))*smoothstep(.25,.4,s) + smoothstep(.93,1.,abs(cos(a*24.+sin(s*14.)*.3)))*smoothstep(.55,.75,s)*.7;
      if(part > .5){ alb = mix(alb, uMark, g); tau += g*1.5 + can*.22; } else { alb = mix(alb, uMark, g*.35); tau *= .8+.25*grain; } tau += smoothstep(.93,1.,s)*.55; alb += can*.05*fork; }
    else if(uKind < 1.5){ float st = smoothstep(.55,1.,abs(cos(a*8.))); float k = smoothstep(.15,.95,s); alb = mix(uSkin, uMark, st*k*.75 + smoothstep(.82,1.,s)*.35); tau *= .55 + .6*k + st*k*.6 + .25*grain; if(part > .5) tau *= .8; }
    else if(uKind < 2.5){ float fold = .5+.5*cos(a*16.), ring = .5+.5*sin(s*60.); float mid = smoothstep(.75,.2,s); alb = mix(uSkin, uMark, mid*.85 + .25*fold*s); tau *= .55 + mid*1.5 + fold*.35*s; if(part > .5){ tau *= 1.2; alb *= .85+.3*ring*smoothstep(.35,.6,s); } }
    else if(uKind < 3.5){ float groove = smoothstep(.07,.0,abs(s-.62)); alb = mix(uSkin, uMark, smoothstep(.75,.3,s)); tau *= .6+smoothstep(.75,.3,s)*1.7+groove*.8; float run = pow(.5+.5*sin(a*2. - uTime*5.), 6.); glow = vec3(.10,.42,1.)*smoothstep(.09,.0,abs(s-.80))*(.05+.35*pow(.5+.5*cos(a*22.),4.)+vFlash*7.*run); }
    else if(uKind < 4.5){ float sp = cell(vec3(cos(a)*s*5.5, sin(a)*s*5.5, 3.)); float dots = smoothstep(.30,.20,sp)*step(part,.5); alb = mix(uSkin*(.8+.35*grain), uMark, dots*.75 + smoothstep(.93,1.,s)*.35); tau *= .8+.4*s; }
    else if(uKind < 5.5){ float y = vOP.y; float crest = smoothstep(.13,.27,y), low = smoothstep(.02,-.09,y); alb = mix(uSkin, uMark, max(crest*.95, low*.45)); float rib = pow(.5+.5*sin(vOP.x*52.), 3.); tau *= .75+crest*.8+low*.9+rib*crest*.8; alb = mix(alb, vec3(.16,.30,.80), low*.75); gloss = 1.8; }
    else { float r8 = abs(fract(a*8./6.28318+.5)-.5)*2.; float row = smoothstep(.17,.07,r8)*smoothstep(.04,.12,s)*smoothstep(.93,.84,s)*step(part,.5); float pl = .35+.65*pow(.5+.5*sin(s*210. - uTime*7.),2.); vec3 rb = hue(s*2.6 - uTime*.55 + floor(a*8./6.28318+.5)*.13);
      tau *= .7+.3*grain; if(part > .5){ alb = uMark; tau *= 1.5; } alb = mix(alb, vec3(.9), row*.5); tau += row*.6; glow = rb*rb*row*pl*(.55+vFlash*4.)*(uSunCol*.4+uLampA*uLamp*.8+uLampB*uLamp*.5+.10); }
  } else if(part < 2.5){ alb = uLimb; float x = vJ.y; nv = sqrt(max(0.,1.-x*x)); tau = uKind < .5 ? .5 : uKind > 5.5 ? .45 : uKind > 4.5 ? 2.0 : 1.35; tau *= .35+.65*nv; if(uKind > 4.5 && uKind < 5.5){ float bead = pow(.5+.5*sin(vOP.x*95.+vJ.w*40.),3.); alb = mix(uLimb, uMark, bead*.6*vJ.w); } nv = 1.; }
  else { alb = mix(uArm, uSkin, .25); float x = abs(vK.x); float lace = n3(vec3(vJ.z*46., vK.x*5., vJ.w*17.)); tau = (uKind < .5 ? .55 : .95)*(.55 + .8*lace); if(uKind > 3.5) { tau = 2.; alb = mix(uArm, uMark, smoothstep(.55,.8,lace)*.7); } tau *= 1.-smoothstep(.75,1.,x)*.4; }
  float alpha = 1.-exp(-tau/max(nv,.16)); alpha *= vFade;
  // Light goes in on one side and comes out all over, strongest towards the light behind it.
  float cz = causticAt(vWP, 2.); vec3 amb = waterColor(vec3(N.x*.6, N.y*.6+.25, N.z*.6))*.95 + waterColor(-V)*.35;
  float wrap = .5+.5*dot(N,uSunDir), thru = pow(max(dot(-V,uSunDir),0.), 3.); vec3 L = amb + uSunCol*mix(1.,cz,.5)*(.30+.75*wrap*wrap+1.3*thru);
  vec3 la = normalize(vec3(-.75,.35,.25)), lb = normalize(vec3(.8,-.15,.30)); L += uLamp*(uLampA*(.35+1.15*pow(.5+.5*dot(N,la),2.)) + uLampB*(.25+1.0*pow(.5+.5*dot(N,lb),2.)));
  vec3 c = alb*vTint*L; c += alb*L*pow(1.-nv,3.)*.55; vec3 H = normalize(uSunDir+V); vec3 sp = uSunCol*pow(max(dot(N,H),0.),90.)*.8*gloss + uLamp*(uLampA*pow(max(dot(N,normalize(la+V)),0.),70.)+uLampB*pow(max(dot(N,normalize(lb+V)),0.),70.))*.7*gloss;
  c = applyWater(c, vWP, cameraPosition); float haze = exp(-uDensity*max(0.,length(vWP-cameraPosition)-(cameraPosition.z > uGlassZ ? cameraPosition.z-uGlassZ : 0.)));
  gl_FragColor = vec4(c*alpha + (glow+sp)*haze*vFade, alpha);
}`;
/** Bell, inner bell, arms and tentacles in the order they should be painted. */
export function shape(b: Build) {
  const J: number[] = [];
  const K: number[] = [];
  const I: number[] = [];
  const [ra, rs] = b.rings ?? [64, 16];
  const skin = (part: number) => {
    const o = J.length / 4;
    for (let i = 0; i <= rs; i++)
      for (let j = 0; j <= ra; j++) {
        J.push(part, (j / ra) * Math.PI * 2, i / rs, 0);
        K.push(0, 0, 0, 0);
      }
    for (let i = 0; i < rs; i++)
      for (let j = 0; j < ra; j++) {
        const a = o + i * (ra + 1) + j;
        const c = a + ra + 1;
        I.push(a, a + 1, c, c, a + 1, c + 1);
      }
  };
  const h = (i: number, k: number) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const T = b.tentacles;
  const A = b.arms;
  for (let i = 0; i < T.n; i++) {
    // strips, two points across, always turned to the viewer
    if ((J.length / 4) % 2) {
      J.push(2, 0, 0, 0);
      K.push(0, 0, 0, 0);
    }
    const o = J.length / 4;
    const id = h(i, 1);
    const g = T.group;
    let ang = ((i + 0.5) / T.n) * Math.PI * 2;
    let row = 0.985;
    let x = 0;
    let y = 0;
    if (g) {
      const c = i % g;
      ang = ((c + 0.5) / g) * Math.PI * 2 + (((h(i, 2) - 0.5) * Math.PI * 2) / g) * 0.72;
      row = 0.6 + h(i, 3) * 0.28;
    }
    let len = T.len * (0.55 + 0.6 * h(i, 4));
    let wide = T.width * (0.7 + 0.6 * h(i, 5));
    if (b.kind === 5) {
      const long = i % 6 === 0;
      x = -0.36 + 0.66 * h(i, 6);
      y = (h(i, 7) - 0.5) * 0.12;
      len = long ? T.len * (0.6 + 0.5 * h(i, 4)) : T.len * (0.08 + 0.16 * h(i, 4));
      wide = long ? T.width : T.width * 2.1;
    }
    if (b.kind === 6) {
      x = i ? 0.16 : -0.16;
      len = T.len;
    }
    for (let k = 0; k <= T.seg; k++) {
      const v = (k / T.seg) ** 1.15;
      for (let q = 0; q < 2; q++) {
        J.push(2, ang, v, id);
        K.push(x, b.kind > 4 ? y : row, len, wide);
      }
      if (k < T.seg) {
        const a = o + k * 2;
        I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
    }
  }
  const wide = 4;
  for (let i = 0; i < A.n; i++) {
    const o = J.length / 4;
    const ang = ((i + 0.5) / A.n) * Math.PI * 2;
    const id = h(i, 9);
    for (let k = 0; k <= A.seg; k++)
      for (let q = 0; q <= wide; q++) {
        J.push(3, ang, k / A.seg, id);
        K.push((q / wide) * 2 - 1, b.kind === 4 ? 0.15 : 0.055, A.len * (0.8 + 0.35 * h(i, 8)), A.width);
      }
    for (let k = 0; k < A.seg; k++)
      for (let q = 0; q < wide; q++) {
        const a = o + k * (wide + 1) + q;
        const c = a + wide + 1;
        I.push(a, a + 1, c, c, a + 1, c + 1);
      }
  }
  skin(1);
  skin(0);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((J.length / 4) * 3), 3));
  g.setAttribute("aJ", new THREE.Float32BufferAttribute(J, 4));
  g.setAttribute("aK", new THREE.Float32BufferAttribute(K, 4));
  g.setIndex(I);
  return g;
}
