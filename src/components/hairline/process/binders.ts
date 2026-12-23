import { Cam, clamp, disposer, facing, fit, mk, open, pointer, poly, prism, proj, put, register, rings, ringAt, rrect, solid, tdone, tset, tval, tween, unproj, type Vec3 } from "../core";
import type { ProcessFigure } from "./types";

/**
 * Binders: a shelf of nine binders. The one under the pointer slides out, and
 * the one it refers to follows part of the way, a cord tied between their
 * finger holes. `value` is how far a binder slides.
 */

const N = 9, T = 13, G = 14.5, DEEP = 40, REST = 6, STEP = 35;
const TALL = [62, 62, 56, 62, 62, 52, 62, 56, 62], REF = [3, 4, 6, 0, 7, 2, 1, 4, 5];

const mount: ProcessFigure["mount"] = ({ stage, svg, read }, value) => {
  const bag = disposer(), C = Cam(45, 0.5, 1.62);
  let far = value, act = -2;
  const X1 = N * G;
  fit(C, [[-6, -4, 62], [X1 + 6, DEEP + 28, -7], [-6, DEEP + 28, -7], [X1 + 6, -4, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [sr, si] = rings(-7, -5, X1 + 6, DEEP + 28, 6, 1.8);
  put(solid(g), prism(P, front, sr, si, -7, 0));

  const items = TALL.map((h, i) => {
    const grp = mk("g", {}, g), el = solid(grp);
    const plate = mk("path", { class: "nf lo" }, grp), hole = mk("path", { class: "nf" }, grp), cover = mk("path", { class: "nf lo" }, grp);
    return { i, h, x: i * G, y: tween(0), el, plate, hole, cover, drawn: NaN };
  });
  const cord = mk("path", { class: "nf hi" }, g), ends = [mk("circle", { r: 1.9, class: "dot" }, g), mk("circle", { r: 1.9, class: "dot" }, g)];

  function drawItem(b, now) {
    const y = tval(b.y, now);
    if (y === b.drawn) return;
    b.drawn = y;
    const x0 = b.x, x1 = b.x + T, face = y + DEEP, [ring, inner] = rings(x0, y, x1, face, 1.8, 1);
    put(b.el, prism(P, front, ring, inner, 0, b.h));
    const on = (r) => poly(r.map((q) => P(q.u, face, q.v)));
    const c = x0 + T / 2;
    b.plate.setAttribute("d", on(rrect(x0 + 3, b.h - 27, x1 - 3, b.h - 8, 1.4, 4)));
    b.hole.setAttribute("d", on(rrect(c - 3, 10, c + 3, 16, 3, 7)));
    // the cover's hinge, down its near edge
    b.cover.setAttribute("d", open([P(x1, face - 5, 1.5), P(x1, face - 5, b.h - 1.5)]));
  }
  const eye = (b): Vec3 => [b.x + T / 2, b.drawn + DEEP, 13];
  function drawCord(now) {
    const f = act < 0 ? 4 : act, a = eye(items[f]), b = eye(items[REF[f]]), pts = [];
    for (let k = 0; k <= 20; k++) {
      const t = k / 20, s = 4 * t * (1 - t);
      pts.push(P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + s * 9, a[2] - s * 11));
    }
    cord.setAttribute("d", open(pts));
    [a, b].forEach((e, k) => { const q = P(...e); ends[k].setAttribute("cx", q[0].toFixed(2)); ends[k].setAttribute("cy", q[1].toFixed(2)); });
  }
  const L = register(stage, (_dt, now) => {
    for (const b of items) drawItem(b, now);
    drawCord(now);
    return items.some((b) => !tdone(b.y, now));
  });
  bag.add(L.unregister);

  function pull(i, now) {
    act = i;
    const a = i < 0 ? 4 : i;
    for (const b of items) {
      const to = b.i === a ? (i < 0 ? far * 0.55 : far) : b.i === REF[a] ? far * 0.4 : i < 0 ? (b.i % 4 === 1 ? 2 : 0) : 0;
      tset(b.y, to, now, Math.abs(b.i - a) * STEP);
      b.el.sil.classList.toggle("hi", b.i === a);
    }
    read.textContent = i < 0 ? "rest" : `file ${i + 1} · ref ${REF[i] + 1}`;
    L.wake();
  }
  pull(-1, -1e9);
  // the spines' resting plane: it never moves, whatever has slid out
  const pick = (p) => {
    const q = unproj(C, p[0], p[1], 0), x = q[0] - q[1] + DEEP;
    return clamp(Math.floor(x / G), 0, N - 1);
  };
  bag.add(pointer(stage, { move: (p) => { const i = pick(p); if (i !== act) pull(i, performance.now()); }, leave: () => pull(-1, performance.now()) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { far = v; pull(act, performance.now()); }, destroy: bag.dispose };
};

export const binders: ProcessFigure = {
  label: "A shelf of binders: pull one out and the decision it refers to follows on a cord.",
  value: 19,
  tour: [[130, 150], [260, 200], [205, 180], null],
  mount,
};
