import { Cam, clamp, disposer, extremes, facing, fit, mk, open, pointer, poly, prism, proj, put, register, ringAt, rings, run, rrect, seg, solid, spring, stepS, unproj, type Ring, type Solid, type Spring } from "../core";
import type { ProcessFigure } from "./types";

/**
 * Sockets: a board with a recess cut to the outline of each component, and the
 * components held over it on dashed guides. The one under the pointer drops
 * into its seat, and its neighbours come down part of the way. `value` is
 * how high the parts hover.
 */

const W = 122, D = 96, TK = 9, SINK = 5, NEAR = 62;
type Part = {
  i: number; ring: Ring; inner: Ring; h: number; rest: number; cx: number; cy: number; x0: number; y0: number; sp: Spring; drawn: number;
  guide?: SVGPathElement; el?: Solid; face?: SVGPathElement; ends?: Ring;
};

// x0, y0, x1, y1, corner, thickness, rest height as a share of the hover
const PARTS = [
  [10, 10, 60, 52, 6, 9, 0.95], [72, 10, 112, 26, 8, 9, 0.5], [72, 36, 112, 52, 4, 9, 0.32],
  [10, 64, 36, 86, 11, 9, 0.55], [48, 64, 112, 86, 5, 9, 0],
];
// What each part carries on its top, as rounded rectangles in the part's own units.
const FACE = [
  [[6, 6, 44, 24, 3], [6, 29, 36, 32, 1.4], [6, 35, 24, 38, 1.4]], [[12, 6.5, 28, 9.5, 1.4]], [[6, 6.5, 22, 9.5, 1.4], [30, 5, 35, 11, 2.5]],
  [[6, 4, 20, 18, 7]], [[6, 5, 18, 17, 6], [24, 6, 56, 9, 1.4], [24, 13, 46, 16, 1.4]],
];

const mount: ProcessFigure["mount"] = ({ stage, svg, read }, value) => {
  const bag = disposer(), C = Cam(45, 0.5, 1.58);
  let hover = value, act = -1;
  fit(C, [[-7, -7, 40], [W + 7, D + 7, -TK], [W + 7, -7, 0], [-7, D + 7, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [br, bi] = rings(-7, -7, W + 7, D + 7, 10, 2.2);
  put(solid(g), prism(P, front, br, bi, -TK, 0));

  const parts = PARTS.map(([x0, y0, x1, y1, r, h, rest], i): Part => {
    const [ring, inner] = rings(x0, y0, x1, y1, r, 1.4);
    const cut = rrect(x0 - 1.2, y0 - 1.2, x1 + 1.2, y1 + 1.2, r + 1, 6), deep = rrect(x0 + 1.4, y0 + 1.4, x1 - 1.4, y1 - 1.4, r, 6);
    mk("path", { d: poly(ringAt(P, cut, 0)), class: "nf" }, g);
    mk("path", { d: open(ringAt(P, run(deep, (q) => !front(q)), 0)), class: "nf lo" }, g);
    return { i, ring, inner, h, rest, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, x0, y0, sp: spring(0), drawn: NaN };
  });
  // far to near: a part's guide is painted before its plate, and a nearer part covers both
  parts.slice().sort((a, b) => a.cx + a.cy - b.cx - b.cy).forEach((p) => {
    p.guide = mk("path", { class: "nf dash" }, g);
    p.el = solid(g);
    p.face = mk("path", { class: "nf lo" }, g);
    p.ends = extremes(P, p.ring);
  });

  function drawPart(p) {
    const z = p.sp.x;
    if (z === p.drawn) return;
    p.drawn = z;
    const base = Math.max(0, z), top = Math.max(0.5, z + p.h);
    put(p.el, prism(P, front, p.ring, p.inner, base, top));
    p.guide.setAttribute("d", z > 1 ? p.ends.map((q) => seg(P(q.u, q.v, 0), P(q.u, q.v, z))).join("") : "");
    p.face.setAttribute("d", FACE[p.i].map(([a, b, c, d, r]) => poly(ringAt(P, rrect(p.x0 + a, p.y0 + b, p.x0 + c, p.y0 + d, r, 6), top))).join(""));
  }
  const L = register(stage, (dt) => {
    let m = false;
    for (const p of parts) { if (stepS(p.sp, dt)) m = true; drawPart(p); }
    return m;
  });
  bag.add(L.unregister);

  function aim() {
    const f = act < 0 ? 4 : act, a = parts[f];
    for (const p of parts) {
      // a part nearer the eye than the seat stays low, so the seat is never hidden
      const d = Math.hypot(p.cx - a.cx, p.cy - a.cy), before = p.cx + p.cy > a.cx + a.cy;
      p.sp.t = p === a ? -SINK : act < 0 ? hover * p.rest : hover * (before ? 0.16 : clamp(0.3 + (d / NEAR) * 0.5, 0, 1));
      p.el.sil.classList.toggle("hi", p === a);
    }
    read.textContent = act < 0 ? "rest" : `part ${act + 1} seated`;
    L.wake();
  }
  aim();
  /** The part whose seat, or whose resting plate above it, is nearest the point. Neither moves. */
  function pick(p) {
    const far = (q) => Math.min(...[0, value * q.rest + q.h].map((z) => { const w = unproj(C, p[0], p[1], z); return Math.hypot(w[0] - q.cx, w[1] - q.cy); }));
    return parts.reduce((m, q) => (far(q) < far(m) ? q : m)).i;
  }
  bag.add(pointer(stage, {
    move: (p) => { const i = pick(p); if (i !== act) { act = i; aim(); } },
    leave: () => { act = -1; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { hover = v; aim(); }, destroy: bag.dispose };
};

export const sockets: ProcessFigure = {
  label: "Components hover over a board cut to their outlines; the one you pick drops into its seat.",
  value: 32,
  tour: [[200, 120], [300, 175], [115, 185], null],
  mount,
};
