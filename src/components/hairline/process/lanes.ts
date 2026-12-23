import { Cam, clamp, disposer, facing, fit, mk, open, pointer, prism, proj, put, reducedMotion, register, ringAt, rings, rrect, run, seg, solid, spring, stepS, unproj } from "../core";
import type { ProcessFigure } from "./types";

/**
 * Lanes: one press feeding three belts, each carrying files to its own squad.
 * The belts never stop. The lane under the pointer runs faster and its bay
 * takes the bright stroke. `value` is how much faster.
 */

const LANES = 3, PITCH = 36, WIDE = 27, X0 = 8, X1 = 116, BAY = 24, BZ = 8, GAP = 36, FILES = 4;
const PACE = [11, 15, 9], START = [6, 24, 15];

const mount: ProcessFigure["mount"] = ({ stage, svg, read }, value) => {
  const bag = disposer(), C = Cam(45, 0.5, 1.55);
  let boost = value, act = -1;
  const Y1 = (LANES - 1) * PITCH + WIDE;
  fit(C, [[-16, -5, 40], [-16, Y1 + 5, 0], [X1 + BAY, Y1, 0], [X1 + BAY, 0, 22]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => {
    const s = solid(parent), [ring, inner] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, ring, inner, z0, z1));
    return s;
  };
  // the press: one block with a mouth over every lane
  block(-16, -5, X0, Y1 + 5, 6, 2, 0, 34);
  block(-11, 8, 2, Y1 - 8, 4, 1.4, 34, 39);
  const lanes = PACE.map((pace, i) => {
    const y = i * PITCH, mid = y + WIDE / 2, grp = mk("g", {}, g);
    const mouth = rrect(y + 1, BZ - 2, y + WIDE - 1, 22, 3, 4).map((q) => P(X0, q.u, q.v));
    mk("path", { d: open(mouth.concat([mouth[0]])), class: "nf" }, grp);
    const belt = rrect(X0 - 2, y, X1 + 8, y + WIDE, 3, 4);
    block(X0 - 2, y, X1 + 8, y + WIDE, 3, 1.4, 0, BZ, grp);
    mk("path", { d: open(ringAt(P, run(belt, front), BZ / 2)), class: "nf lo" }, grp);
    const files = Array.from({ length: FILES }, () => ({ el: solid(grp), ink: mk("path", { class: "nf lo" }, grp) }));
    // the squad's bay, nearer than its belt, so files pass in behind its wall
    const bay = block(X1, y - 1.5, X1 + BAY, y + WIDE + 1.5, 4, 1.6, 0, 21, grp);
    const slot = rrect(X1 + 6, mid - 8, X1 + BAY - 6, mid + 8, 2.5, 5);
    mk("path", { d: open(ringAt(P, slot.concat([slot[0]]), 21)), class: "nf lo" }, grp);
    return { i, y, mid, pace, at: START[i], rate: spring(1), files, bay };
  });

  function drawFile(f, x, y) {
    const a = Math.max(x, X0), b = x + 22;
    if (b - a < 2.5) { put(f.el, { sil: "", crease: "" }); f.ink.setAttribute("d", ""); return; }
    const [ring, inner] = rings(a, y + 4, b, y + WIDE - 4, 2, 0.9);
    put(f.el, prism(P, front, ring, inner, BZ, BZ + 3));
    const l = (u, v0, v1) => (u > X0 + 1 ? seg(P(u, v0, BZ + 3), P(u, v1, BZ + 3)) : "");
    f.ink.setAttribute("d", l(x + 6, y + 8, y + 19) + l(x + 11, y + 8, y + 15) + l(x + 16, y + 8, y + 19));
  }
  const L = register(stage, (dt) => {
    const still = reducedMotion();
    for (const n of lanes) {
      stepS(n.rate, dt);
      if (!still) n.at = (n.at + n.pace * n.rate.x * dt) % GAP;
      // the furthest file first: a file nearer the bay is nearer the eye
      n.files.forEach((f, k) => { const x = X0 - 26 + n.at + k * GAP; drawFile(f, x > X1 ? X0 - 40 : x, n.y); });
    }
    return !still;
  });
  bag.add(L.unregister);

  function pick(i) {
    act = i;
    for (const n of lanes) {
      n.rate.t = n.i === i ? boost : 1;
      n.bay.sil.classList.toggle("hi", n.i === (i < 0 ? 1 : i));
    }
    read.textContent = i < 0 ? "rest" : `squad ${i + 1}`;
    L.wake();
  }
  pick(-1);
  bag.add(pointer(stage, {
    move: (p) => { const i = clamp(Math.round((unproj(C, p[0], p[1], BZ)[1] - WIDE / 2) / PITCH), 0, LANES - 1); if (i !== act) pick(i); },
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { boost = v; pick(act); }, destroy: bag.dispose };
};

export const lanes: ProcessFigure = {
  label: "One press feeds files to three squads at once; the lane under the pointer runs faster.",
  value: 3,
  tour: [[270, 150], [205, 185], [150, 215], null],
  mount,
};
