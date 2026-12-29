/**
 * Ledge: two thin floating planks of slim albums, seen almost straight on. The
 * album under the pointer lifts and comes forward, and its neighbours follow a
 * little, staggered outwards from it. At rest one album is already half out.
 * The camera is turned away from the usual corner view so the spines face the
 * reader. The slider is how far an album comes out.
 *
 * On the page `books` gives one { n: photos } per album, and `pick(i)` moves the
 * album that rests half out. Each spine carries its album's number, drawn in
 * strokes: a step past rule 10 on purpose, because Adam asked for it. The empty
 * group `title` on each spine follows it about, so the page can letter it.
 */
const {
  Cam, disposer, facing, fillet, fit, hull, lerp, mk, open, pointer, poly, prism, proj, put, rad,
  register, rings, rrect, seg, solid, tdone, tset, tval, tween,
} = HL;

const BOOKS = [8, 14, 12, 1, 17, 3, 5, 12, 7, 14, 42, 17, 22].map((n) => ({ n }));
const DEEP = 25, BOARD = 1.8, TIER = 50, Y1 = DEEP - 4.5, LONG = 18, LEAN = 8, FAR = 16, RISE = 3.5, ROUND = 2.6;
const TALL = [38, 35.5, 39.5, 36.5, 37.5, 40, 35];
const FOLLOW = [1, 0.3, 0.1];   // how much of the move the album takes, and its neighbours one and two away
/** The digits as strokes, in a box 1 wide and 1.6 tall. */
const DIGITS = [
  [[0.25, 0], [0.75, 0], [1, 0.3], [1, 1.3], [0.75, 1.6], [0.25, 1.6], [0, 1.3], [0, 0.3], [0.25, 0]],
  [[0.2, 1.25], [0.6, 1.6], [0.6, 0]],
  [[0, 1.3], [0.25, 1.6], [0.75, 1.6], [1, 1.3], [1, 1.05], [0, 0], [1, 0]],
  [[0, 1.4], [0.25, 1.6], [0.75, 1.6], [1, 1.35], [1, 1.1], [0.7, 0.85], [1, 0.6], [1, 0.25], [0.75, 0], [0.25, 0], [0, 0.2]],
  [[0.75, 0], [0.75, 1.6], [0, 0.45], [1, 0.45]],
  [[0.95, 1.6], [0.1, 1.6], [0.05, 0.9], [0.7, 0.95], [1, 0.7], [1, 0.25], [0.75, 0], [0.25, 0], [0, 0.2]],
  [[0.85, 1.6], [0.35, 1.3], [0, 0.7], [0, 0.3], [0.25, 0], [0.75, 0], [1, 0.3], [1, 0.65], [0.75, 0.9], [0.25, 0.9], [0, 0.65]],
  [[0, 1.6], [1, 1.6], [0.35, 0]],
  [[0.25, 0.85], [0, 1.1], [0, 1.35], [0.25, 1.6], [0.75, 1.6], [1, 1.35], [1, 1.1], [0.75, 0.85], [0.25, 0.85], [0, 0.6], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.25], [1, 0.6], [0.75, 0.85]],
];
DIGITS.push(DIGITS[6].map(([u, v]) => [1 - u, 1.6 - v]));
const PARTS = ["fo cast", "sil", "fo side", "nf lo", "nf", "nf lo", "lo spine", "fo shade", "fo shine", "nf foil", "nf foil"];

/** Where every album stands. The first ones go on the upper plank; the very last leans on its neighbour. */
function layout(books) {
  const half = Math.ceil(books.length / 2), out = [];
  const thick = books.map((b) => 9.2 + Math.min(b.n, 42) * 0.09);
  const row = (a, b) => thick.slice(a, b).reduce((s, t) => s + t + 0.4, 0);
  const slim = Math.min(1, 84 / Math.max(row(0, half), row(half)));
  let L = 0;
  for (const [a, b, tier] of [[0, half, 1], [half, books.length, 0]]) {
    let x = 4;
    for (let i = a; i < b; i++) {
      const t = thick[i] * slim, h = TALL[i % TALL.length], lean = tier === 0 && i === b - 1 && i > a ? LEAN : 0;
      if (lean) x += h * Math.sin(rad(lean));
      out.push({ i, tier, x, t, h, lean, z: tier * TIER + BOARD });
      x += t + 0.4;
    }
    L = Math.max(L, x + (tier ? 22 : 18));   // room for the flowers above, the little picture below
  }
  return { albums: out, L };
}

/** One album brought forward by `pull` and leaning `lean` degrees: a path for each of PARTS, then its title's transform. */
function pose(P, b, pull, lean) {
  const s = Math.sin(rad(lean)), c = Math.cos(rad(lean)), y1 = Y1 + pull, z = b.z + (pull / FAR) * RISE, { t, h } = b;
  const at = (y) => (u, v) => P(b.x + u * c - v * s, y, z + u * s + v * c);
  // the spine is rounded: it swells towards the reader in the middle
  const front = (u, v) => at(y1 + ROUND * Math.sin(Math.PI * Math.min(1, Math.max(0, u / t))))(u, v), back = at(y1 - LONG);
  const arc = (v, u0 = 0, u1 = t) => Array.from({ length: 11 }, (_, k) => front(lerp(u0, u1, k / 10), v));
  const strip = (u0, u1, d = 0.5) => poly([...arc(d, u0, u1), ...arc(h - d, u0, u1).reverse()]);
  const pane = (d) => poly(rrect(y1 - LONG + 3.5 + d, 9 + d, y1 - 3 - d, h - 8 - d, 1).map((q) => at(q.u)(t, q.v)));
  const leaf = (u) => seg(at(y1 - 0.6)(u, h), back(u, h));
  const digits = [...String(b.i + 1)].map(Number), gap = 0.7;
  const wide = Math.min(2.3, (t - 3.4 - gap * (digits.length - 1)) / digits.length), full = wide * digits.length + gap * (digits.length - 1);
  const flat = P(b.x, y1, z), ground = b.tier * TIER + BOARD;
  const o = front(t / 2, h - 5), down = front(t / 2, h - 6), left = at(y1 + ROUND)(t / 2 - 1, h - 5);
  return {
    flat,
    paths: [
      poly([[0, y1 - LONG], [t + 3, y1 - LONG], [t + 3, y1 + 0.5], [t * 0.6, y1 + ROUND + 1.6], [0, y1 + 1]].map(([u, y]) => P(b.x + u, y, ground))),
      poly(hull([...arc(0), ...arc(h), back(0, 0), back(t, 0), back(t, h), back(0, h)])),
      poly([at(y1)(t, 0), back(t, 0), back(t, h), at(y1)(t, h)]),
      [0.24, 0.42, 0.6, 0.78].map((k) => leaf(t * k)).join(""),
      pane(0), pane(1.3),
      strip(0, t, 0), strip(t * 0.74, t, 0.2), strip(t * 0.14, t * 0.3, 0.2),
      // thin gold rules pressed across the cloth
      [h - 2.4, h - 3.4, 9.4, 8.4, 1.8].map((v) => open(arc(v))).join(""),
      digits.map((n, k) => open(DIGITS[n].map(([u, v]) => front((t - full) / 2 + k * (wide + gap) + u * wide, 5.1 + (v - 0.8) * wide)))).join(""),
    ],
    title: `matrix(${[down[0] - o[0], down[1] - o[1], left[0] - o[0], left[1] - o[1], o[0], o[1]].map((n) => n.toFixed(3)).join(" ")})`,
  };
}

/** What else stands on the planks, back to front, each [d, class]: a jar of flowers above, a little picture below. */
function things(P, L) {
  const out = [[], []], y = Y1 - 7;
  const up = ([u, v]) => P(L - 10 + u, y, TIER + BOARD + v);
  const round = (u, v, r, n = 18) => poly(Array.from({ length: n }, (_, k) => up([u + r * Math.cos(k * Math.PI * 2 / n), v + r * Math.sin(k * Math.PI * 2 / n)])));
  const heads = [[-6, 24, 2.1, 0.2], [6.2, 22.5, 2, 0.5], [-2.6, 30.5, 2.4, 0.9], [3.6, 28.6, 2.3, 0.1], [0.4, 23.4, 2.2, 0.6]];
  out[1].push([poly([P(L - 14, y - 3, TIER + BOARD), P(L - 4, y - 3, TIER + BOARD), P(L - 3, y + 3, TIER + BOARD), P(L - 13, y + 3, TIER + BOARD)]), "fo cast"]);
  for (const [u, v] of heads) out[1].push([open([[u * 0.1, 5], [u * 0.25, 13], [u * 0.65, 18], [u, v]].map(up)), "nf stem"]);
  for (const [u, v, d] of [[-3.4, 16.5, -1], [3.6, 16, 1]]) out[1].push([poly([[u - d * 2.6, v - 2], [u - d * 0.6, v + 1.5], [u + d * 3.2, v + 2.4], [u + d * 1.6, v - 1]].map(up)), "leaf"]);
  for (const [u, v, r, turn] of heads) {
    for (let k = 0; k < 5; k++) {
      const a = turn + k * Math.PI * 0.4;
      out[1].push([round(u + r * 0.62 * Math.cos(a), v + r * 0.62 * Math.sin(a), r * 0.52), "petal"]);
    }
    out[1].push([round(u, v, r * 0.3, 12), "eye"]);
  }
  const jar = (k) => fillet([[-3, 0], [3, 0], [4.3, 3.4], [4.2, 7.5], [2.3, 10.4], [2.7, 12], [-2.7, 12], [-2.3, 10.4], [-4.2, 7.5], [-4.3, 3.4]].map(([u, v]) => [u * k, v]), [1.2, 1.2, 2, 2, 1, 0.4, 0.4, 1, 2, 2]);
  out[1].push([poly(jar(1).map(up)), "sil jar"], [poly([[-3.7, 6.6], [3.7, 6.6], [3.7, 3.6], [2.6, 0.7], [-2.6, 0.7], [-3.7, 3.6]].map(up)), "fo water"], [open([[-2.9, 2.6], [-3.2, 6.4]].map(up)), "nf glint"]);

  // a polaroid with a heart in it, propped against the wall
  const lean = ([u, v]) => P(L - 12.5 + u, y - 4 - v * 0.32, BOARD + v * 0.95), card = (a, b, c2, d, r) => poly(rrect(a, b, c2, d, r).map((q) => lean([q.u, q.v])));
  const love = Array.from({ length: 40 }, (_, k) => {
    const a = k * Math.PI / 20;
    return lean([4.6 + 0.145 * 16 * Math.sin(a) ** 3, 7.7 + 0.145 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]);
  });
  out[0].push([poly([P(L - 13, y - 7, BOARD), P(L - 2, y - 7, BOARD), P(L - 2, y - 2, BOARD), P(L - 13, y - 2, BOARD)]), "fo cast"], [card(0, 0, 9.2, 12.4, 0.5), "sil card"], [card(0.9, 3, 8.3, 11.4, 0.3), "lo photo"], [poly(love), "love"]);
  return out;
}

function mount({ stage, svg, read, books = BOOKS }, value) {
  const bag = disposer(), { albums, L } = layout(books);
  let far = value, act = -1, home = Math.min(books.length - 1, 5);

  const C = Cam(15, 0.27, Math.min(2.85, 350 / (L + 10)));
  fit(C, [[0, 0, 0], [L, DEEP, -2], [0, DEEP, 0], [L, 0, TIER + 40], [0, Y1 + FAR, 0], [0, 0, TIER + 42]], 200, 160);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), extra = things(P, L);
  const rows = [0, 1].map((tier) => {
    const [ring, inner] = rings(0, 0, L, DEEP, 1.4, 0.6), board = solid(mk("g", { class: "plank" }, g)), z = tier * TIER;
    put(board, prism(P, front, ring, inner, z, z + BOARD));
    const own = mk("g", {}, g);
    for (const [d, cls] of extra[tier]) mk("path", { d, class: cls }, own);
    return own;
  });
  const items = albums.map((b) => {
    const own = mk("g", { "data-album": b.i }, rows[b.tier]);
    const els = PARTS.map((cls) => mk("path", { class: cls }, own));
    const title = mk("g", { class: "title", "data-room": (b.h - 15.5).toFixed(1), "data-wide": b.t.toFixed(1) }, own);
    return { b, els, title, pull: tween(0), lean: tween(b.lean), drawn: "" };
  });

  /** The album whose resting spine is under the point, read on the plane the spines stand in; -1 off the planks. */
  function hit([sx, sy]) {
    const c = Math.cos(C.az), s = Math.sin(C.az), x = ((sx - C.ox) / C.S + Y1 * s) / c;
    const z = ((x * s + Y1 * c) * C.k - (sy - C.oy) / C.S) / Math.sqrt(1 - C.k * C.k);
    if (x < -6 || x > L + 6 || z < -8 || z > TIER * 2 + 4) return -1;
    const tier = z > TIER - 3 ? 1 : 0, near = (b) => Math.abs(b.x + b.t / 2 - x);
    const best = albums.filter((b) => b.tier === tier).reduce((a, b) => (near(b) < near(a) ? b : a), { x: 1e9, t: 0, i: -1 });
    return near(best) < best.t / 2 + 6 ? best.i : -1;
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) {
      const pull = tval(it.pull, now), lean = tval(it.lean, now), key = pull.toFixed(2) + lean.toFixed(2);
      if (key !== it.drawn) {
        const p = pose(P, it.b, pull, lean);
        p.paths.forEach((d, k) => it.els[k].setAttribute("d", d));
        it.title.setAttribute("transform", p.title);
      }
      it.drawn = key;
      if (!tdone(it.pull, now) || !tdone(it.lean, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  /** Sends every album to its place for the current choice, spreading out from album `from`. */
  function settle(from) {
    const now = performance.now(), on = act < 0 ? home : act, reach = act < 0 ? far * 0.7 : far;
    items.forEach((it, i) => {
      const d = Math.abs(i - on), same = it.b.tier === items[on].b.tier, delay = Math.min(Math.abs(i - from), 6) * 40;
      tset(it.pull, same && d < 3 ? reach * FOLLOW[d] : 0, now, delay);
      tset(it.lean, i === on ? 0 : it.b.lean, now, delay);
      for (const k of [1, 4]) it.els[k].classList.toggle("hi", i === on);
    });
    B.wake();
  }
  function choose(i) {
    if (i === act) return;
    const from = i < 0 ? act : i;
    act = i;
    read.textContent = i < 0 ? "rest" : "album " + String(i + 1).padStart(2, "0");
    settle(from);
  }
  settle(home);
  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { far = v; settle(act < 0 ? home : act); }, pick: (i) => { home = i; settle(i); }, destroy: bag.dispose };
}

hairline({
  name: "ledge",
  means: "Slim photo albums on two floating planks: the one under the pointer comes forward, and its neighbours follow.",
  rules: [1, 2, 5, 6],
  range: [7, 12, 16],
  tour: [[110, 90], [200, 110], [160, 230], null],
  mount,
});
