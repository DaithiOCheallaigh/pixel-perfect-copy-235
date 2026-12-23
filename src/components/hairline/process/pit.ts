import { Cam, circ, disposer, facing, fit, hull, mk, pointer, poly, prism, proj, put, register, ringAt, rrect, solid, spring, stepS, unproj, type Ring, type Solid, type Spring } from "../core";
import type { ProcessFigure } from "./types";

/**
 * Pit: seven people round a table, with one piece of work in the middle. The
 * one nearest the pointer stands up to speak, the people beside them rise a
 * little, and the work slides over and turns to face them. `value` is how
 * high the speaker stands.
 */

type Seat = {
  i: number; x: number; y: number; sp: Spring; drawn: number;
  stool?: Solid; body?: SVGPathElement; belt?: SVGPathElement; head?: SVGEllipseElement; foot?: Ring; neck?: Ring;
};

const N = 7, R = 58, TR = 36, TH = 17, FALL = [1, 0.3, 0.06, 0], HOST = 1;
const angle = (i) => ((i * 360) / N + 19) * (Math.PI / 180);

const mount: ProcessFigure["mount"] = ({ stage, svg, read }, value) => {
  const bag = disposer(), C = Cam(45, 0.5, 1.72);
  let lift = value, act = -1;
  fit(C, [[-70, 0, 0], [70, 0, 0], [0, -70, 0], [0, 70, 0], [-41, -41, 44]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  // the pit: two rings let into the floor
  for (const { r, cls } of [{ r: 74, cls: "nf" }, { r: 70.5, cls: "nf lo" }, { r: 44, cls: "nf lo dash" }]) mk("path", { d: poly(ringAt(P, circ(r, 96), 0)), class: cls }, g);

  const back = mk("g", {}, g), table = mk("g", {}, g), near = mk("g", {}, g);
  const drum = (r, b, z0, z1) => {
    const s = solid(table);
    put(s, { sil: prism(P, front, circ(r, 72), null, z0, z1).sil, crease: poly(ringAt(P, circ(r - b, 72), z1)) });
  };
  drum(15, 1.5, 0, 3);
  drum(6, 1, 3, TH - 4);
  drum(TR, 2, TH - 4, TH);
  const work = solid(table), marks = mk("path", { class: "nf lo" }, table);

  const seats = Array.from({ length: N }, (_, i): Seat => {
    const a = angle(i), x = R * Math.cos(a), y = R * Math.sin(a);
    return { i, x, y, sp: spring(0), drawn: NaN };
  });
  seats.slice().sort((a, b) => a.x + a.y - b.x - b.y).forEach((s) => {
    const grp = mk("g", {}, s.x + s.y < 0 ? back : near);
    s.stool = solid(grp);
    s.body = mk("path", { class: "sil" }, grp);
    s.belt = mk("path", { class: "nf lo" }, grp);
    s.head = mk("ellipse", { rx: 5 * C.S, ry: 5 * C.S, class: "sil" }, grp);
    const at = (r) => circ(r, 36).map((q) => ({ ...q, u: q.u + s.x, v: q.v + s.y }));
    put(s.stool, prism(P, front, at(8.5), at(7.3), 0, 2.5));
    s.foot = at(7); s.neck = at(2.7);
  });
  function drawSeat(s) {
    const z = s.sp.x;
    if (z === s.drawn) return;
    s.drawn = z;
    s.body.setAttribute("d", poly(hull(ringAt(P, s.foot, 2.5).concat(ringAt(P, s.neck, 21 + z)))));
    s.belt.setAttribute("d", poly(ringAt(P, s.neck, 21 + z)));
    const c = P(s.x, s.y, 26 + z);
    s.head.setAttribute("cx", c[0].toFixed(2));
    s.head.setAttribute("cy", c[1].toFixed(2));
  }

  const turn = spring(angle(HOST)), slide = spring(7);
  function drawWork() {
    const c = Math.cos(turn.x), s = Math.sin(turn.x);
    const spin = (ring) => ring.map((q) => ({ u: (q.u + slide.x) * c - q.v * s, v: (q.u + slide.x) * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
    put(work, prism(P, front, spin(rrect(-13, -17, 13, 17, 3, 6)), spin(rrect(-11.8, -15.8, 11.8, 15.8, 2, 6)), TH, TH + 2.5));
    marks.setAttribute("d", [[-8, -12, 3, 1], [-8, 5, -5, 12], [-1, 5, 2, 12]].map(([x0, y0, x1, y1]) => poly(ringAt(P, spin(rrect(x0, y0, x1, y1, 1.4, 4)), TH + 2.5))).join(""));
  }
  const L = register(stage, (dt) => {
    let m = stepS(turn, dt);
    if (stepS(slide, dt)) m = true;
    for (const s of seats) { if (stepS(s.sp, dt)) m = true; drawSeat(s); }
    drawWork();
    return m;
  });
  bag.add(L.unregister);

  function speak(i) {
    act = i;
    const a = i < 0 ? HOST : i, amp = i < 0 ? 0.55 : 1;
    for (const s of seats) {
      const d = Math.abs(s.i - a), hop = Math.min(d, N - d);
      s.sp.t = lift * amp * FALL[hop];
      s.body.classList.toggle("hi", hop === 0);
      s.head.classList.toggle("hi", hop === 0);
    }
    // the short way round
    const full = Math.PI * 2, diff = (((angle(a) - turn.t) % full) + full * 1.5) % full - Math.PI;
    turn.t += diff;
    slide.t = i < 0 ? 7 : 12;
    read.textContent = i < 0 ? "rest" : `voice ${i + 1}`;
    L.wake();
  }
  speak(-1);
  const pick = (p) => {
    const q = unproj(C, p[0], p[1], 10), a = Math.atan2(q[1], q[0]);
    const off = (s) => Math.abs(Math.atan2(Math.sin(angle(s.i) - a), Math.cos(angle(s.i) - a)));
    return seats.reduce((m, s) => (off(s) < off(m) ? s : m)).i;
  };
  bag.add(pointer(stage, { move: (p) => { const i = pick(p); if (i !== act) speak(i); }, leave: () => speak(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; speak(act); }, destroy: bag.dispose };
};

export const pit: ProcessFigure = {
  label: "Seven people round a table: whoever speaks stands, and the work turns to face them.",
  value: 12,
  tour: [[90, 175], [200, 235], [310, 165], null],
  mount,
};
