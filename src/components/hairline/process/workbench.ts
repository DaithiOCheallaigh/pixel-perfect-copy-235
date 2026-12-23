import { Cam, circ, clamp, disposer, facing, fillet, fit, mk, open, pointer, poly, prism, proj, put, register, ringAt, rings, rrect, seg, solid, spring, stepS, unproj } from "../core";
import type { ProcessFigure } from "./types";

/**
 * Workbench: a bench with a pegboard of tools and a carriage on a rail. The
 * pointer slides the carriage along; the piece on it starts as a flat sheet,
 * stands up as a rough block-out, and arrives as a finished window. `value`
 * is how tall the finished piece stands.
 */

const W = 158, D = 50, TOP = 42, TK = 6, Z = TOP + TK, BACK = 48, MIN = 20, MAX = W - 22, HOME = 0.52;
const NAMES = ["idea", "prototype", "dev-ready"];
// The piece: x0, y0, x1, y1, corner, share of full height, and when along the bench it starts to stand.
const PIECE = [[-14, -13, 14, -8, 1.6, 0.55, 0.12], [-14, -5, 1, 13, 2.4, 1, 0.22], [4, -5, 14, 3, 2, 0.7, 0.4], [4, 6, 14, 13, 2.4, 0.45, 0.55]];

const mount: ProcessFigure["mount"] = ({ stage, svg, read }, value) => {
  const bag = disposer(), C = Cam(45, 0.5, 1.46);
  let tall = value;
  fit(C, [[-2, -4, Z + BACK], [W, D, 0], [-2, D, 0], [W, -4, 0]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => {
    const s = solid(g), [ring, inner] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, ring, inner, z0, z1));
    return s;
  };
  // the frame, far legs first, then the shelf between them, the near legs, and the top
  block(4, 4, 12, 12, 2, 0.8, 0, TOP);
  block(W - 12, 4, W - 4, 12, 2, 0.8, 0, TOP);
  block(6, 6, W - 6, D - 6, 3, 1.4, 12, 15);
  block(4, D - 12, 12, D - 4, 2, 0.8, 0, TOP);
  block(W - 12, D - 12, W - 4, D - 4, 2, 0.8, 0, TOP);
  block(20, 10, 70, D - 3, 3, 1.2, TOP - 15, TOP);
  const onFront = (r, y) => poly(r.map((q) => P(q.u, y, q.v)));
  mk("path", { d: onFront(rrect(24, TOP - 12, 66, TOP - 2, 2, 4), D - 3), class: "nf lo" }, g);
  mk("path", { d: onFront(rrect(39, TOP - 8.5, 51, TOP - 5.5, 1.5, 5), D - 3), class: "nf" }, g);
  block(0, -4, W, D, 5, 2, TOP, Z);

  // the pegboard and what hangs on it
  block(2, -4, W - 2, 0, 1.6, 0.8, Z, Z + BACK);
  const wall = (u, v) => P(u, 0, Z + v);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) {
    const q = wall(13 + i * 12, 9 + j * 10);
    mk("circle", { cx: q[0].toFixed(2), cy: q[1].toFixed(2), r: 0.75, class: "dot off" }, g);
  }
  const hang = (pts, cls = "") => mk("path", { d: poly(pts.map((q) => wall(q[0], q[1]))), class: cls }, g);
  const plain = (r) => r.map((q) => [q.u, q.v]);
  hang(fillet([[16, 14], [46, 14], [16, 42]], [1.6, 1.6, 1.6]));
  hang(fillet([[21, 19], [33, 19], [21, 31]], [1, 1, 1]));
  hang(plain(rrect(56, 9, 63, 43, 1.4, 4)));
  mk("path", { d: [14, 19, 24, 29, 34, 39].map((v, k) => seg(wall(56, v), wall(k % 2 ? 58.4 : 60, v))).join(""), class: "nf lo" }, g);
  hang(plain(rrect(75, 24, 81, 43, 2.4, 5)));
  hang(plain(rrect(76.7, 10, 79.3, 24, 0.6, 3)));
  const loop = (r) => circ(r, 48).map((q) => [108 + q.u, 29 + q.v]);
  hang(loop(13)); hang(loop(9)); hang(loop(2.4));

  // the rail, its three stops, and the carriage
  const mid = D / 2 + 2;
  mk("path", { d: [-3, 3].map((o) => seg(P(6, mid + o, Z), P(W - 6, mid + o, Z))).join(""), class: "nf lo" }, g);
  mk("path", { d: [0, 0.5, 1].map((t) => { const x = MIN + (MAX - MIN) * t; return seg(P(x, D - 7, Z), P(x, D - 3, Z)); }).join(""), class: "nf" }, g);
  const sled = solid(g), bits = PIECE.map(() => ({ flat: mk("path", { class: "nf dash" }, g), el: solid(g) }));
  const pos = spring(HOME);
  function draw() {
    const t = clamp(pos.x, 0, 1), x = MIN + (MAX - MIN) * t;
    const [ring, inner] = rings(x - 17, mid - 16, x + 17, mid + 16, 3.5, 1.3);
    put(sled, prism(P, front, ring, inner, Z + 0.5, Z + 3.5));
    PIECE.forEach(([x0, y0, x1, y1, r, share, from], k) => {
      const [a, b] = rings(x + x0, mid + y0, x + x1, mid + y1, r, 0.9), h = tall * share * clamp((t - from) / 0.45, 0, 1);
      bits[k].flat.setAttribute("d", poly(ringAt(P, a, Z + 3.5)));
      put(bits[k].el, h < 0.3 ? { sil: "", crease: "" } : prism(P, front, a, b, Z + 3.5, Z + 3.5 + h));
    });
  }
  const L = register(stage, (dt) => { const m = stepS(pos, dt); draw(); return m; });
  bag.add(L.unregister);
  sled.sil.classList.add("hi");
  read.textContent = "rest";
  bag.add(pointer(stage, {
    move: (p) => {
      // along the rail only: the bench top never moves
      const q = unproj(C, p[0], p[1], Z), x = q[0] - q[1] + mid;
      pos.t = clamp((x - MIN) / (MAX - MIN), 0, 1);
      read.textContent = NAMES[Math.min(2, Math.floor(pos.t * 3))];
      L.wake();
    },
    leave: () => { pos.t = HOME; read.textContent = "rest"; L.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { tall = v; draw(); }, destroy: bag.dispose };
};

export const workbench: ProcessFigure = {
  label: "A bench with a carriage: along it, a flat idea stands up and arrives as a finished piece.",
  value: 15,
  tour: [[110, 130], [210, 180], [300, 225], null],
  mount,
};
