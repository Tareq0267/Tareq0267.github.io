/**
 * Album: a photo album lying open. The pointer runs across it and the leaf it
 * reaches stands up; the leaves already passed lie to the left, the others to
 * the right, and the nearest ones lift with it, staggered outwards. Photos are
 * mounted on both faces of every leaf. The slider is how far the neighbours lift.
 */
const {
  Cam, clamp, disposer, facing, fit, mk, pointer, poly, prism, proj, put, rad, reflect, register,
  rings, rrect, seg, solid, tdone, tset, tval, tween, unproj,
} = HL;

const N = 7, W = 45, H = 31, COVER = 2.4, HINGE = COVER + 1.2, UP = 104, REST = 4, SEEN = 39.2;
const LIFT = [0, 1, 0.45, 0.18];   // how much of the lift a leaf takes, by its distance from the one standing

/** Photos on a leaf, as [from the spine, along the spine] boxes: one large, or two. */
const ONE = [[8, -21, 37, 21]], TWO = [[7, -24, 38, -2], [7, 3, 38, 25]], PAIR = [[8, -25, 25, -3], [19, 3, 38, 25]];
const FACES = [ONE, TWO, PAIR];

/** Leaf standing at `deg` round the spine (0 lies right, 180 lies left): its outline, photos and corner mounts. */
function pose(P, i, deg) {
  const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), at = (r, y) => P(r * c, y, HINGE + r * s);
  const shape = (b, r) => poly(rrect(b[0], b[1], b[2], b[3], r).map((q) => at(q.u, q.v)));
  const boxes = FACES[(i * 2 + (deg < SEEN ? 0 : 1)) % 3], grow = (b, d) => [b[0] - d, b[1] - d, b[2] + d, b[3] + d];
  const mounts = boxes.map((b) => {
    const [a0, b0, a1, b1] = grow(b, 1.3), k = 4.2;
    return seg(at(a0, b0 + k), at(a0 + k, b0)) + seg(at(a1 - k, b0), at(a1, b0 + k)) + seg(at(a1, b1 - k), at(a1 - k, b1)) + seg(at(a0 + k, b1), at(a0, b1 - k));
  }).join("");
  return [shape([0.6, -H + 2, W - 3, H - 2], 2.6), boxes.map((b) => shape(b, 1)).join(""), boxes.map((b) => shape(grow(b, -2.4), 0.8)).join("") + mounts];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value, act = -1;

  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-W, -H, 0], [W, H, 0], [W, -H, 0], [-W, H, 0], [0, -H, HINGE + W]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  reflect(svg, g, P, front, rrect(-W, -H, W, H, 3), 0, 12);
  // the two covers, a little wider than the leaves, and the spine between them
  for (const [x0, x1] of [[-W, -2.4], [2.4, W]]) {
    const [ring, inner] = rings(x0, -H, x1, H, 3, 1.2);
    put(solid(mk("g", { class: "cover" }, g)), prism(P, front, ring, inner, 0, COVER));
  }
  const [ring, inner] = rings(-2.4, -H, 2.4, H, 1, 0.7);
  put(solid(mk("g", { class: "spine" }, g)), prism(P, front, ring, inner, 0, HINGE));

  /** Where leaf j lies when leaf `on` stands: in its pile, lifted by how near it is. */
  const angle = (j, on) => {
    const d = Math.abs(j - on), up = lift * (LIFT[d] ?? 0);
    return d === 0 ? UP : j < on ? 177 - j * 1.5 - up : 3 + (N - 1 - j) * 1.5 + up;
  };
  const leaves = Array.from({ length: N }, (_, i) => {
    const own = mk("g", {}, g);
    const [face, photo, dim] = ["sil", "nf", "nf lo"].map((cls) => mk("path", { class: cls }, own));
    return { own, face, photo, dim, a: tween(angle(i, REST)), drawn: null };
  });

  /** Paint order: right-hand leaves from the bottom of their pile up, then left-hand ones the same way. */
  let order = "";
  function stack(angles) {
    const right = [], left = [];
    angles.forEach((a, i) => (a < SEEN ? right.unshift(i) : left.push(i)));
    const next = [...right, ...left];
    if (next.join() === order) return;
    order = next.join();
    next.forEach((i) => g.append(leaves[i].own));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    const angles = leaves.map((l) => tval(l.a, now));
    stack(angles);
    leaves.forEach((l, i) => {
      if (!tdone(l.a, now)) moving = true;
      if (l.drawn === angles[i]) return;
      l.drawn = angles[i];
      const d = pose(P, i, angles[i]);
      [l.face, l.photo, l.dim].forEach((el, k) => el.setAttribute("d", d[k]));
    });
    return moving;
  });
  bag.add(B.unregister);

  function settle(on, from) {
    const now = performance.now();
    leaves.forEach((l, i) => {
      tset(l.a, angle(i, on), now, Math.abs(i - from) * 45);
      l.face.classList.toggle("hi", i === on);
      l.photo.classList.toggle("hi", i === on);
    });
    B.wake();
  }
  /** The leaf the pointer has reached, read on a level plane just above the covers, which never moves; -1 off it. */
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 12);
    if (Math.abs(x) > W + 26 || Math.abs(y) > H + 40) return -1;
    return clamp(Math.floor((W - x) / (2 * W) * N), 0, N - 1);
  }
  function choose(i) {
    if (i === act) return;
    const from = i < 0 ? act : i;
    act = i;
    read.textContent = i < 0 ? "rest" : "leaf " + (i + 1);
    settle(i < 0 ? REST : i, from);
  }
  settle(REST, REST);

  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; settle(act < 0 ? REST : act, act < 0 ? REST : act); }, destroy: bag.dispose };
}

hairline({
  name: "album",
  means: "A photo album lying open: the leaf under the pointer stands up, and the leaves beside it lift in turn.",
  rules: [1, 2, 6, 10],
  range: [8, 24, 40],
  tour: [[290, 190], [200, 170], [120, 140], null],
  mount,
});
