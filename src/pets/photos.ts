import { bump, type Face } from "./face.ts";

/** A street cat, grey, cream and white. */
export const CAT: Face = {
  path: "fish/cat.webp",
  size: [1270, 1133],
  scale: 0.00066,
  mid: [470, 640],
  eyes: [
    { at: [282, 592], r: [74, 63], slant: 0.3 },
    { at: [650, 598], r: [74, 63], slant: -0.3 },
  ],
  relief(x, y) {
    const dx = x - 470;
    const dy = y - 640;
    const r = Math.min(1, (dx / 455) ** 2 + (dy / (dy < 0 ? 520 : 440)) ** 2);
    return (
      Math.sqrt(1 - r * 0.985) * 230 +
      105 * bump(x - 462, y - 850, 165, 120) +
      40 * bump(x - 462, y - 735, 75, 170) -
      26 * (bump(x - 282, y - 592, 95, 80) + bump(x - 650, y - 598, 95, 80)) +
      24 * (bump(x - 190, y - 170, 130, 170) + bump(x - 770, y - 170, 130, 170))
    );
  },
  // the iris is the photograph's own; the slit of the pupil is drawn new, so that it can widen
  ball: "ball = mix(px(o + f*min(1., 58./max(r,1.))), vec3(.030,.022,.018), smoothstep(56.,66.,r)*.92); ball = mix(ball, vec3(.006,.005,.004), smoothstep(1.10,.92, length(vec2(f.x/mix(9., 34., uWide), (f.y+4.)/mix(27., 40., uWide)))));",
  shine: [24, -29, 9],
  gaze: [21, 6, 21],
  ears: 330,
  flap: 0.045,
  brow: 74,
  lean: [0.075, 0.012],
  twitch: 6.7,
};
/** A golden retriever, and very interested. */
export const DOG: Face = {
  path: "fish/goldenretriever.webp",
  size: [1218, 1520],
  scale: 0.00075,
  mid: [590, 620],
  eyes: [
    { at: [417, 538], r: [37, 36], slant: 0.25 },
    { at: [787, 584], r: [35, 36], slant: -0.25 },
  ],
  relief(x, y) {
    const dx = x - 590;
    const dy = y - 560;
    const r = Math.min(1, (dx / 420) ** 2 + (dy / (dy < 0 ? 440 : 560)) ** 2);
    const cx = 585 - (y - 560) * 0.08;
    return (
      Math.sqrt(1 - r * 0.985) * 210 +
      215 * bump(x - 535, y - 1010, 175, 190) +
      95 * bump(x - cx, y - 780, 150, 220) -
      14 * (bump(x - 417, y - 538, 60, 55) + bump(x - 787, y - 584, 60, 55)) -
      40 * bump(x - 1130, y - 700, 160, 400)
    );
  },
  ball: `float fine = .5+.5*sin(atan(f.y,f.x)*46.+sin(r*.9)*2.); vec3 iris = mix(vec3(.085,.026,.008), vec3(.20,.070,.018), smoothstep(8.,27.,r)*(.55+.45*fine)); vec3 white = mix(vec3(.46,.37,.32), vec3(.25,.13,.09), smoothstep(26.,38.,length(d))); ball = mix(iris, vec3(.030,.014,.008), smoothstep(25.,31.5,r)); ball = mix(ball, white, smoothstep(32.,34.,r)); ball = mix(ball, vec3(.006,.004,.004), smoothstep(1.12,.90, r/mix(12., 20., uWide)));`,
  shine: [9, -13, 6.5],
  gaze: [8, 2, 7],
  ears: 420,
  flap: 0.022,
  brow: 46,
  lean: [0.05, 0.02],
  twitch: 4.3,
  lively: 1.7,
};
