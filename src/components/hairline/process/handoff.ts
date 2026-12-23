import { Cam, circ, clamp, disposer, facing, fit, mk, open, pointer, poly, prism, proj, put, register, ringAt, rings, solid, spring, stepS, tdone, tset, tval, tween, unproj } from "../core";
import type { ProcessFigure } from "./types";

/**
 * Handoff: a design slab and a code slab, and a cable between them. The
 * pointer draws the plug home; once it seats, the lines of the build rise out
 * of the second slab one after another, outwards from the socket. `value`
 * is the stagger between lines.
 */

type Box = [x0: number, y0: number, x1: number, y1: number];
const A: Box = [0, 0, 62, 70], B0: Box = [134, 0, 196, 70], H = 9, MID = 35, OPEN = 106, SHUT = 126;
// The build: y, indent and length of each line.
const LINES = [[8, 0, 30], [17, 6, 36], [26, 12, 24], [35, 12, 32], [44, 6, 26], [53, 6, 38], [62, 0, 20]];

const mount: ProcessFigure["mount"] = ({ stage, svg, read }, value) => {
  const bag = disposer(), C = Cam(45, 0.5, 1.5);
  let stag = value, on = false;
  fit(C, [[A[0], 0, -6], [B0[2], 70, -4], [B0[2], 0, H + 10], [0, 70, 0], [0, 0, H + 22]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => {
    const s = solid(parent), [ring, inner] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, ring, inner, z0, z1));
    return s;
  };
  // the design: an artboard with a picture, a round control and two bars in relief
  block(...A, 8, 2, 0, H);
  block(8, 8, 54, 32, 4, 1.4, H, H + 10);
  const disc = circ(7, 40).map((q) => ({ ...q, u: q.u + 16, v: q.v + 48 })), rim = circ(5.4, 40).map((q) => ({ ...q, u: q.u + 16, v: q.v + 48 }));
  put(solid(g), prism(P, front, disc, rim, H, H + 6));
  block(29, 41, 54, 46, 2, 0.8, H, H + 4);
  block(29, 51, 46, 56, 2, 0.8, H, H + 4);

  const cord = [mk("path", { class: "nf sil" }, g), mk("path", { class: "nf sil" }, g)];
  block(62, MID - 5, 67, MID + 5, 2, 0.8, 1, 8);
  const pins = [solid(g), solid(g)], neck = solid(g), body = solid(g);

  // the build: a slab with a socket in its side, each line a dashed slot until it is connected
  block(126, MID - 8, 136, MID + 8, 2.5, 1, 0, 9);
  block(...B0, 8, 2, 0, H);
  const lines = LINES.map(([y, ind, len]) => {
    const x = B0[0] + 9 + ind, [ring, inner] = rings(x, y - 2.4, x + len, y + 2.4, 2, 0.8);
    mk("path", { d: poly(ringAt(P, ring, H)), class: "nf lo" }, g);
    return { y, ring, inner, z: tween(0), el: solid(g), drawn: NaN };
  });

  const x = spring(OPEN);
  function drawPlug() {
    const e = x.x, slack = clamp((SHUT - e) / (SHUT - OPEN), 0, 1.3);
    const box = (s, x0, y0, x1, y1, r, b, z0, z1) => { const [ring, inner] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ring, inner, z0, z1)); };
    [-3.6, 3.6].forEach((o, k) => box(pins[k], e - 1, MID + o * 1.2 - 1.2, e + 9, MID + o * 1.2 + 1.2, 0.8, 0.5, 5, 7.4));
    box(body, e - 18, MID - 8, e, MID + 8, 3.5, 1.4, 0.6, 11);
    box(neck, e - 24, MID - 4, e - 17, MID + 4, 2, 0.8, 2.5, 8.5);
    [-1.1, 1.1].forEach((o, k) => {
      const pts = [];
      for (let i = 0; i <= 24; i++) { const t = i / 24, X = 66 + (e - 23 - 66) * t; pts.push(P(X, MID + o + Math.sin(t * Math.PI * 2) * 6 * slack, 5)); }
      cord[k].setAttribute("d", open(pts));
    });
  }
  const L = register(stage, (dt, now) => {
    let m = stepS(x, dt);
    drawPlug();
    for (const l of lines) {
      const z = tval(l.z, now);
      if (!tdone(l.z, now)) m = true;
      if (z === l.drawn) continue;
      l.drawn = z;
      put(l.el, z < 0.2 ? { sil: "", crease: "" } : prism(P, front, l.ring, l.inner, H, H + z));
    }
    return m;
  });
  bag.add(L.unregister);
  body.sil.classList.add("hi");

  function connect(want) {
    if (want === on) return;
    on = want;
    const now = performance.now();
    for (const l of lines) tset(l.z, on ? 7 : 0, now, (on ? 260 : 0) + (Math.abs(l.y - MID) / 9) * stag);
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const t = clamp((unproj(C, p[0], p[1], 0)[0] - 50) / 80, 0, 1);
      x.t = OPEN - 3 + (SHUT - OPEN + 3) * t;
      connect(t > 0.92);
      read.textContent = on ? "connected" : `gap ${(SHUT - x.t).toFixed(0)}`;
      L.wake();
    },
    leave: () => { x.t = OPEN; connect(false); read.textContent = "rest"; L.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
};

export const handoff: ProcessFigure = {
  label: "A design slab plugs into a code slab, and the build rises out of it line by line.",
  value: 60,
  tour: [[150, 140], [290, 215], null],
  mount,
};
