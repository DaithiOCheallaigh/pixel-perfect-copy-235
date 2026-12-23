import { Cam, clamp, disposer, facing, fit, hull, mk, open, pointer, poly, prism, proj, put, register, ringAt, rings, run, seg, solid, spring, stepS, unproj } from "../core";
import type { ProcessFigure } from "./types";

/**
 * Sketch: a pad with a wireframe drawn flat on it, and a pencil standing on
 * the page. What the pencil touches stands up off the paper as a working part,
 * and falls back to a dashed outline as the pencil moves on. `value` is
 * how far round the pencil the parts rise.
 */

const W = 124, D = 92, PAD = 6;
// Each part of the wireframe: x0, y0, x1, y1, corner, full height.
const PARTS = [
  [9, 8, 115, 17, 3, 7], [9, 25, 62, 59, 4, 15], [71, 25, 115, 31, 2.5, 6], [71, 38, 115, 44, 2.5, 6],
  [71, 51, 101, 57, 2.5, 6], [9, 67, 39, 84, 4, 11], [47, 67, 77, 84, 4, 11], [85, 67, 115, 84, 8, 11],
];
const HOME = [44, 44], LEAN = [0.3, -0.3, 0.906];

/** A circle of radius r round the pencil's axis, s along it from the tip. */
function band(P, tip, s, r) {
  const [a, b, c] = LEAN, h = Math.hypot(a, b), u = [-b / h, a / h, 0], v = [-c * u[1], c * u[0], a * u[1] - b * u[0]], out = [];
  for (let k = 0; k < 28; k++) {
    const t = (k / 28) * Math.PI * 2, p = r * Math.cos(t), q = r * Math.sin(t);
    out.push(P(tip[0] + a * s + u[0] * p + v[0] * q, tip[1] + b * s + u[1] * p + v[1] * q, tip[2] + c * s + v[2] * q));
  }
  return out;
}

const mount: ProcessFigure["mount"] = ({ stage, svg, read }, value) => {
  const bag = disposer(), C = Cam(45, 0.5, 1.6);
  let reach = value, over = null;
  fit(C, [[-5, -5, -PAD], [W + 5, D + 5, -PAD], [W + 5, -5, 0], [-5, D + 5, 0], [58, 30, 108]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [pr, pi] = rings(-5, -5, W + 5, D + 5, 8, 2);
  put(solid(g), prism(P, front, pr, pi, -PAD, 0));
  mk("path", { d: open(ringAt(P, run(pr, front), -PAD / 2)), class: "nf lo" }, g);

  const parts = PARTS.map(([x0, y0, x1, y1, r, h], i) => {
    const [ring, inner] = rings(x0, y0, x1, y1, r, 1.2);
    mk("path", { d: poly(ringAt(P, ring, 0)), class: "nf dash" }, g);
    return { i, x0, y0, x1, y1, h, ring, inner, sp: spring(0), el: solid(g), drawn: NaN };
  });
  const px = spring(HOME[0]), py = spring(HOME[1]), pz = spring(0);
  const pen = Array.from({ length: 5 }, () => mk("path", { class: "sil" }, g)), slot = mk("path", { class: "nf lo" }, g);

  function drawPen() {
    const tip = [px.x, py.x, pz.x + 0.6], b = (s, r) => band(P, tip, s, r);
    const tube = (s0, r0, s1, r1) => poly(hull(b(s0, r0).concat(b(s1, r1))));
    [tube(76, 2.6, 83, 2.2), tube(12, 3.9, 74, 3.9), tube(70, 4.5, 76, 4.5), tube(12, 4.4, 30, 4.4), tube(0, 0.3, 12, 3.6)].forEach((d, k) => pen[k].setAttribute("d", d));
    const at = (s) => P(tip[0] + LEAN[0] * s, tip[1] + LEAN[1] * s, tip[2] + LEAN[2] * s);
    slot.setAttribute("d", seg(at(40), at(62)));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const p of parts) {
      if (stepS(p.sp, dt)) m = true;
      const h = Math.max(0, p.sp.x);
      if (h === p.drawn) continue;
      p.drawn = h;
      put(p.el, h < 0.3 ? { sil: "", crease: "" } : prism(P, front, p.ring, p.inner, 0, h));
    }
    for (const s of [px, py, pz]) if (stepS(s, dt)) m = true;
    drawPen();
    return m;
  });
  bag.add(B.unregister);

  const away = (p, [x, y]) => Math.hypot(Math.max(p.x0 - x, 0, x - p.x1), Math.max(p.y0 - y, 0, y - p.y1));
  function aim() {
    const q = over || HOME, near = parts.reduce((a, b) => (away(b, q) < away(a, q) ? b : a));
    let up = 0;
    for (const p of parts) {
      p.sp.t = p.h * clamp(1 - away(p, q) / reach, 0, 1);
      if (p.sp.t > 0.5) up++;
      p.el.sil.classList.toggle("hi", p === near);
    }
    px.t = q[0]; py.t = q[1];
    pz.t = away(near, q) === 0 ? near.sp.t : 0;
    read.textContent = over ? `${up} of ${parts.length} live` : "rest";
    B.wake();
  }
  aim();
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 0); over = [clamp(q[0], 4, W - 4), clamp(q[1], 4, D - 4)]; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(); }, destroy: bag.dispose };
};

export const sketch: ProcessFigure = {
  label: "A pencil on a wireframe: the parts it touches stand up off the paper and work.",
  value: 30,
  tour: [[160, 236], [262, 226], [218, 178], null],
  mount,
};
