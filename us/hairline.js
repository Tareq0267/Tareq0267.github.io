/* Made by us/tools/hairline.mjs. Edit us/hairline/*.js and run it again. */
/* hairline kernel sha256:346b48bdef2cdfafd5343eba01494255cf75f9c078e6fcd1aafc62bab62980a1 */
/*
 * HL: everything a figure may call. Read this index; the code under it is the
 * package's src/core, unchanged, and a figure should not need to read it.
 *
 * Every figure is drawn in a 400 × 320 viewBox. World space is x/y on the
 * ground and z up. Plates are filled with the ground colour and painted back
 * to front, so a nearer one covers a farther one: append in that order. At
 * the default camera, Cam(45, 0.5, S), +x runs down to the right and +y down
 * to the left, so the corner with the largest x and y is nearest the viewer:
 * append by ascending x + y, from the far corner (smallest x and y) to it.
 *
 * Camera
 *   Cam(azDeg, k, S)                       a camera: azimuth in degrees, k = sin(elevation) (0.5 is the 2:1 view), S = scale
 *   fit(C, points, cx, cy)                 centres the box of [x, y, z] points on (cx, cy); call it once, before proj
 *                                          it only centres, it never scales: choose S by trying values, with the most extreme pose in points.
 *                                          The six figures use S 1.42 to 2.12; the boxes they fit come out 230 to 310 wide and 180 to 245 tall
 *   proj(C)                                returns P(x, y, z), which gives [sx, sy]
 *   unproj(C, sx, sy, z)                   the world [x, y] under a screen point, on the plane at height z
 *   facing(C)                              returns front(sample): whether a ring sample faces the camera
 * Rounded solids
 *   rrect(u0, v0, u1, v1, r, n)            a rounded rectangle, as a ring of samples {u, v, nu, nv}
 *   circ(R, n)                             a circle, as a ring
 *   rings(x0, y0, x1, y1, r, b)            [ring, inner]: a rounded footprint and its crease ring, inset by b
 *                                          r, the corner radius, is cut to half the shorter side. b, the crease's inset in world units
 *                                          (0.6 to 2.2 in the figures), must stay under half the shorter side or the crease turns inside out
 *   prism(P, front, ring, inner, z0, z1)   {sil, crease}: a solid standing from z0 to z1, as two path strings
 *   ringAt(P, ring, z)                     the ring's points, projected at height z
 *   run(ring, keep)                        the one cyclic run of samples that pass keep
 *   hull(points)                           the convex hull of screen points
 *   extremes(P, ring)                      [left, right, nearest] samples: where dashed drops fall from
 *   fillet(points, radii, n)               rounds every vertex of a closed polygon; returns the new points
 *                                          radii is an array, one radius per vertex, each cut to half its shorter edge; a single number gives NaN.
 *                                          n is the steps round each corner, default 4: each vertex becomes n + 1 points
 *   ghost(P, front, ring, z0, depth)       a reflection's path {d, y0, y1}; reflect() draws it for you
 * Paths and numbers
 *   poly(points)                           a closed path string
 *   open(points)                           an open polyline string
 *   seg(a, b)                              one segment between two screen points [sx, sy], as its own subpath; project world points with P first
 *   clamp(v, a, b)
 *   lerp(a, b, t)
 *   rad(deg)
 *   r2(n)                                  two decimals
 * The continuous clock: one spring per moving number
 *   spring(x, opts)                        at rest on x; write .t to retarget; opts {k, c, m, eps}, default k 100, c 18, m 1
 *   stepS(sp, dt)                          advances by dt seconds; returns whether it is still moving
 * The discrete clock: a 700ms tween on (.32, .72, 0, 1)
 *   tween(v, dur)                          at rest on v; dur defaults to 700 (ms)
 *   tset(tw, to, now, delay)               retargets from where it is, after delay ms: the stagger
 *                                          the same target again does nothing, so calling it on every pointer move is safe
 *   tval(tw, now)                          its value at now
 *   tdone(tw, now)                         whether it has landed
 *   bezier(x1, y1, x2, y2)                 a CSS cubic-bezier, as a function of progress
 *   EASE_LIFT                              the lift curve itself
 *   reducedMotion()                        true when the reader asked for less motion; springs and tweens already land at once
 *   setReducedMotion(on)                   the loop's business, not a figure's
 * Drawing
 *   mk(tag, attrs, parent)                 one svg element: the only way a figure makes a node
 *   solid(parent)                          {g, sil, cr}: a group holding a silhouette path and a crease path
 *   put(solid, paths)                      writes prism()'s {sil, crease} into solid()'s {sil, cr}: sil into sil, crease into cr
 *   flatDot(parent, C, r, cls)             a dot lying on the ground plane; cls is "dot", "dot m" or "dot off"
 *   place(el, point)                       moves a dot or a circle to [sx, sy]
 *   reflect(svg, parent, P, front, ring, z0, depth)   a fading mirror under a solid
 *   fade(svg, y0, y1, a0)                  a vertical fade, as a mask; returns the value for a mask attribute
 * Life
 *   register(stage, tick)                  joins the one frame loop; tick(dt in seconds, now in ms) returns true to ask for another frame; gives {wake, unregister}
 *   pointer(stage, handlers)               {move(point), down(point), leave()}, points in viewBox units; returns its disposer
 *   disposer()                             {add, on, dispose}: collects tear-down, so destroy is bag.dispose
 * The bench's business, not a figure's
 *   css(lightDark)
 *   inject(root)
 *   tour(stage, stops, onStop)             an unseen pointer that walks the stops, [x, y] in viewBox units or null to leave, and gives way to a real one; onStop(i) on each arrival; returns {stop}
 *   LAP                                    the default stops: a diamond around the centre, then a leave
 *
 * Classes, on path, polygon, ellipse and line. They are the whole palette; a
 * figure sets no colour, width or fill of its own.
 *     (none)   filled with the ground colour, medium stroke
 *     sil      the silhouette's stroke        hi    the bright stroke: the only highlight
 *     lo       the dim stroke                 nf    no fill        fo   fill only, no stroke
 *     dash     a dashed guide
 *     dot      a bright dot                   dot m   a medium dot     dot off   a dim dot
 */
var HL = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // packages/hairline/src/core/kernel.ts
  var kernel_exports = {};
  __export(kernel_exports, {
    Cam: () => Cam,
    EASE_LIFT: () => EASE_LIFT,
    LAP: () => LAP,
    bezier: () => bezier,
    circ: () => circ,
    clamp: () => clamp,
    css: () => css,
    disposer: () => disposer,
    extremes: () => extremes,
    facing: () => facing,
    fade: () => fade,
    fillet: () => fillet,
    fit: () => fit,
    flatDot: () => flatDot,
    ghost: () => ghost,
    hull: () => hull,
    inject: () => inject,
    lerp: () => lerp,
    mk: () => mk,
    open: () => open,
    place: () => place,
    pointer: () => pointer,
    poly: () => poly,
    prism: () => prism,
    proj: () => proj,
    put: () => put,
    r2: () => r2,
    rad: () => rad,
    reducedMotion: () => reducedMotion,
    reflect: () => reflect,
    register: () => register,
    ringAt: () => ringAt,
    rings: () => rings,
    rrect: () => rrect,
    run: () => run,
    seg: () => seg,
    setReducedMotion: () => setReducedMotion,
    solid: () => solid,
    spring: () => spring,
    stepS: () => stepS,
    tdone: () => tdone,
    tour: () => tour,
    tset: () => tset,
    tval: () => tval,
    tween: () => tween,
    unproj: () => unproj
  });

  // packages/hairline/src/core/iso.ts
  var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  var lerp = (a, b, t) => a + (b - a) * t;
  var rad = (d) => d * Math.PI / 180;
  var r2 = (n) => Math.round(n * 100) / 100;
  var poly = (pts) => "M" + pts.map((p) => r2(p[0]) + " " + r2(p[1])).join("L") + "Z";
  var seg = (a, b) => `M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}`;
  var open = (pts) => pts.length < 2 ? "" : "M" + pts.map((p) => r2(p[0]) + " " + r2(p[1])).join("L");
  var Cam = (azDeg, k, S) => ({ az: rad(azDeg), k, S, ox: 0, oy: 0 });
  function proj(C) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    return (x, y, z) => {
      const X = x * c - y * s, Y = x * s + y * c;
      return [C.ox + C.S * X, C.oy + C.S * (Y * C.k - z * zf)];
    };
  }
  function unproj(C, sx, sy, z) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const X = (sx - C.ox) / C.S, Y = ((sy - C.oy) / C.S + z * zf) / C.k;
    return [X * c + Y * s, -X * s + Y * c];
  }
  function fit(C, pts, cx, cy) {
    C.ox = 0;
    C.oy = 0;
    const P = proj(C);
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9;
    for (const p of pts) {
      const q = P(p[0], p[1], p[2]);
      a = Math.min(a, q[0]);
      b = Math.max(b, q[0]);
      c = Math.min(c, q[1]);
      d = Math.max(d, q[1]);
    }
    C.ox = cx - (a + b) / 2;
    C.oy = cy - (c + d) / 2;
  }
  function rrect(u0, v0, u1, v1, r, n = 4) {
    r = Math.max(0, Math.min(r, (u1 - u0) / 2, (v1 - v0) / 2));
    const out = [];
    for (const [cu, cv, a0] of [[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180], [u1 - r, v0 + r, 270]])
      for (let k = 0; k <= n; k++) {
        const a = rad(a0 + 90 * k / n), ca = Math.cos(a), sa = Math.sin(a);
        out.push({ u: cu + r * ca, v: cv + r * sa, nu: ca, nv: sa });
      }
    return out;
  }
  function circ(R, n = 96) {
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      out.push({ u: R * ca, v: R * sa, nu: ca, nv: sa });
    }
    return out;
  }
  function hull(input) {
    const pts = input.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = [];
    for (const p of pts) {
      while (lo.length > 1 && x(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
      lo.push(p);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      while (up.length > 1 && x(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
      up.push(p);
    }
    lo.pop();
    up.pop();
    return lo.concat(up);
  }
  var ringAt = (P, ring, z) => ring.map((q) => P(q.u, q.v, z));
  var facing = (C) => {
    const s = Math.sin(C.az), c = Math.cos(C.az);
    return (q) => q.nu * s + q.nv * c >= -1e-6;
  };
  function run(ring, keep) {
    const n = ring.length;
    let s = -1;
    for (let i = 0; i < n; i++) if (keep(ring[i]) && !keep(ring[(i + n - 1) % n])) {
      s = i;
      break;
    }
    if (s < 0) return keep(ring[0]) ? ring.slice() : [];
    const out = [];
    for (let k = 0; k < n && keep(ring[(s + k) % n]); k++) out.push(ring[(s + k) % n]);
    return out;
  }
  function prism(P, front, ring, inner, z0, z1) {
    return {
      sil: poly(hull(ringAt(P, ring, z1).concat(ringAt(P, ring, z0)))),
      crease: inner ? open(ringAt(P, run(inner, front), z1)) : ""
    };
  }
  var rings = (x0, y0, x1, y1, r, b) => [
    rrect(x0, y0, x1, y1, r),
    rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(0.3, r - b))
  ];
  function extremes(P, ring) {
    const pr = ring.map((q) => P(q.u, q.v, 0));
    let a = 0, b = 0, c = 0;
    pr.forEach((p, k) => {
      if (p[0] < pr[a][0]) a = k;
      if (p[0] > pr[b][0]) b = k;
      if (p[1] > pr[c][1]) c = k;
    });
    return [ring[a], ring[b], ring[c]];
  }
  function fillet(pts, rs, n = 4) {
    const m = pts.length, out = [];
    for (let i = 0; i < m; i++) {
      const a = pts[(i + m - 1) % m], p = pts[i], b = pts[(i + 1) % m];
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const t = Math.min(rs[i], la / 2, lb / 2);
      const p1 = [p[0] + (a[0] - p[0]) / la * t, p[1] + (a[1] - p[1]) / la * t];
      const p2 = [p[0] + (b[0] - p[0]) / lb * t, p[1] + (b[1] - p[1]) / lb * t];
      for (let k = 0; k <= n; k++) {
        const s = k / n, w = 1 - s;
        out.push([w * w * p1[0] + 2 * w * s * p[0] + s * s * p2[0], w * w * p1[1] + 2 * w * s * p[1] + s * s * p2[1]]);
      }
    }
    return out;
  }
  function ghost(P, front, ring, z0, depth) {
    const f = run(ring, front), lowP = ringAt(P, f, z0 - depth);
    return {
      d: open(lowP) + [f[0], f[f.length - 1]].map((q) => seg(P(q.u, q.v, z0), P(q.u, q.v, z0 - depth))).join(""),
      y0: Math.min(...ringAt(P, f, z0).map((p) => p[1])),
      y1: Math.max(...lowP.map((p) => p[1])) + 2
    };
  }

  // packages/hairline/src/core/motion.ts
  var reduced = false;
  var setReducedMotion = (on) => {
    reduced = on;
  };
  var reducedMotion = () => reduced;
  function spring(x, o = {}) {
    return { x, v: 0, t: x, k: o.k ?? 100, c: o.c ?? 18, m: o.m ?? 1, eps: o.eps ?? 0.01 };
  }
  function stepS(sp, dt) {
    if (reduced) {
      sp.x = sp.t;
      sp.v = 0;
      return false;
    }
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = (-sp.k * (sp.x - sp.t) - sp.c * sp.v) / sp.m;
      sp.v += a * h;
      sp.x += sp.v * h;
    }
    if (Math.abs(sp.x - sp.t) < sp.eps && Math.abs(sp.v) < sp.eps * 10) {
      sp.x = sp.t;
      sp.v = 0;
      return false;
    }
    return true;
  }
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (u) => ((ax * u + bx) * u + cx) * u;
    const Y = (u) => ((ay * u + by) * u + cy) * u;
    const dX = (u) => (3 * ax * u + 2 * bx) * u + cx;
    return (t) => {
      if (t <= 0) return 0;
      if (t >= 1) return 1;
      let u = t;
      for (let i = 0; i < 8; i++) {
        const e = X(u) - t;
        if (Math.abs(e) < 1e-5) break;
        const d = dX(u);
        if (Math.abs(d) < 1e-6) break;
        u -= e / d;
      }
      if (!(u >= 0 && u <= 1) || Math.abs(X(u) - t) > 1e-4) {
        let lo = 0, hi = 1;
        u = t;
        for (let i = 0; i < 24; i++) {
          if (X(u) < t) lo = u;
          else hi = u;
          u = (lo + hi) / 2;
        }
      }
      return Y(u);
    };
  }
  var EASE_LIFT = bezier(0.32, 0.72, 0, 1);
  var tween = (v, dur = 700) => ({ from: v, to: v, t0: -1e9, dur });
  var tval = (tw, now) => {
    const p = clamp((now - tw.t0) / tw.dur, 0, 1);
    return tw.from + (tw.to - tw.from) * (reduced ? 1 : EASE_LIFT(p));
  };
  var tset = (tw, to, now, delay) => {
    if (tw.to === to) return;
    tw.from = tval(tw, now);
    tw.to = to;
    tw.t0 = now + delay;
  };
  var tdone = (tw, now) => reduced || now >= tw.t0 + tw.dur;

  // packages/hairline/src/core/stage.ts
  var NS = "http://www.w3.org/2000/svg";
  function mk(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) e.setAttribute(k, String(attrs[k]));
    if (parent) parent.appendChild(e);
    return e;
  }
  function solid(parent) {
    const g = mk("g", {}, parent);
    return { g, sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) };
  }
  var put = (el, s) => {
    el.sil.setAttribute("d", s.sil);
    el.cr.setAttribute("d", s.crease);
  };
  var flatDot = (parent, C, r, cls) => mk("ellipse", { rx: r2(r * C.S), ry: r2(r * C.S * C.k), class: cls }, parent);
  var place = (el, q) => {
    el.setAttribute("cx", String(r2(q[0])));
    el.setAttribute("cy", String(r2(q[1])));
  };
  var fid = 0;
  function fade(svg, y0, y1, a0 = 0.7) {
    const id = "hl-fd" + ++fid, defs = mk("defs", {}, svg);
    const lg = mk("linearGradient", { id: id + "g", gradientUnits: "userSpaceOnUse", x1: 0, y1: r2(y0), x2: 0, y2: r2(y1) }, defs);
    mk("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": a0 }, lg);
    mk("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }, lg);
    const m = mk("mask", { id, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 400, height: 320 }, defs);
    mk("rect", { x: 0, y: 0, width: 400, height: 320, fill: `url(#${id}g)` }, m);
    return `url(#${id})`;
  }
  function reflect(svg, parent, P, front, ring, z0, depth) {
    const r = ghost(P, front, ring, z0, depth);
    const gh = mk("g", { class: "ghost", mask: fade(svg, r.y0, r.y1) }, parent);
    mk("path", { d: r.d }, gh);
  }
  var boards = [];
  var byStage = /* @__PURE__ */ new Map();
  var raf = 0;
  var last = 0;
  var io = null;
  var rm = null;
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1e3));
    last = now;
    let any = false;
    for (const b of boards.slice()) if (b.vis && b.awake) {
      try {
        b.awake = !!b.tick(dt, now);
      } catch (err) {
        b.awake = false;
        setTimeout(() => {
          throw err;
        });
      }
      any = any || b.awake;
    }
    raf = any ? requestAnimationFrame(frame) : 0;
  }
  function wake(b) {
    b.awake = true;
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  var onMotion = () => {
    setReducedMotion(!!rm?.matches);
    boards.forEach(wake);
  };
  function start() {
    if (io) return;
    io = new IntersectionObserver((es) => {
      for (const e of es) {
        const set = byStage.get(e.target);
        if (!set) continue;
        for (const b of set) {
          b.vis = e.isIntersecting;
          if (b.vis) wake(b);
        }
      }
    }, { rootMargin: "80px" });
    rm = matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(rm.matches);
    rm.addEventListener("change", onMotion);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    io?.disconnect();
    io = null;
    rm?.removeEventListener("change", onMotion);
    rm = null;
  }
  function register(stage, tick) {
    start();
    const b = { stage, tick, vis: false, awake: true };
    boards.push(b);
    const peers = byStage.get(stage);
    if (peers) {
      for (const p of peers) b.vis = p.vis;
      peers.add(b);
      if (b.vis) wake(b);
    } else {
      byStage.set(stage, /* @__PURE__ */ new Set([b]));
      io.observe(stage);
    }
    tick(0, performance.now());
    let gone = false;
    return {
      wake: () => {
        if (!gone) wake(b);
      },
      unregister: () => {
        if (gone) return;
        gone = true;
        boards = boards.filter((x) => x !== b);
        const set = byStage.get(stage);
        if (set) {
          set.delete(b);
          if (!set.size) {
            byStage.delete(stage);
            io?.unobserve(stage);
          }
        }
        if (!boards.length) stop();
      }
    };
  }
  var handlers = /* @__PURE__ */ new WeakMap();
  var touring = /* @__PURE__ */ new WeakMap();
  function pointer(stage, on) {
    handlers.set(stage, on);
    let tm = 0;
    const pt = (e) => {
      const r = stage.getBoundingClientRect();
      return [(e.clientX - r.left) / r.width * 400, (e.clientY - r.top) / r.height * 320];
    };
    const move = (e) => {
      clearTimeout(tm);
      touring.get(stage)?.hold();
      on.move(pt(e), e);
    };
    const down = (e) => {
      clearTimeout(tm);
      touring.get(stage)?.hold();
      if (e.pointerType !== "mouse") stage.releasePointerCapture?.(e.pointerId);
      if (on.down) on.down(pt(e), e);
      else on.move(pt(e), e);
    };
    const leave = (e) => {
      clearTimeout(tm);
      tm = window.setTimeout(() => {
        on.leave(e);
        touring.get(stage)?.release();
      }, e.pointerType === "mouse" ? 0 : 1400);
    };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("pointerleave", leave);
    return () => {
      clearTimeout(tm);
      if (handlers.get(stage) === on) handlers.delete(stage);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("pointerleave", leave);
    };
  }
  var LAP = [[128, 150], [200, 118], [272, 150], [200, 206], null];
  var TRAVEL = 900;
  var DWELL = 1200;
  var REST = 1800;
  var RESUME = 1200;
  var STAGGER = 450;
  var GHOST = { pointerType: "ghost" };
  var started = 0;
  function entry([x, y]) {
    const dx = x - 200, dy = y - 160;
    if (!dx && !dy) return [200, 320];
    const k = Math.min(dx ? (dx > 0 ? 200 : -200) / dx : Infinity, dy ? (dy > 0 ? 160 : -160) / dy : Infinity);
    return [200 + dx * k, 160 + dy * k];
  }
  function tour(stage, stops, onStop) {
    let i = 0;
    let wait = RESUME + STAGGER * (started++ % 4);
    let t = -1;
    let at = null;
    let origin = [200, 320];
    let hand = false, keys = stage.contains(stage.ownerDocument.activeElement);
    let gone = false;
    const leave = () => {
      at = null;
      t = -1;
      handlers.get(stage)?.leave(GHOST);
    };
    const tick = (dt) => {
      if (hand || keys || !stops.length) return false;
      if (reducedMotion()) {
        if (at) leave();
        return false;
      }
      if (wait > 0) {
        wait -= dt * 1e3;
        return true;
      }
      const stop2 = stops[i];
      if (stop2 === null) {
        if (at) leave();
        onStop?.(i);
        i = (i + 1) % stops.length;
        wait = REST;
        return true;
      }
      const h = handlers.get(stage);
      if (!h) return true;
      if (t < 0) {
        origin = at ?? entry(stop2);
        t = 0;
      }
      t = Math.min(TRAVEL, t + dt * 1e3);
      const k = EASE_LIFT(t / TRAVEL);
      at = [origin[0] + (stop2[0] - origin[0]) * k, origin[1] + (stop2[1] - origin[1]) * k];
      h.move(at, GHOST);
      if (t < TRAVEL) return true;
      onStop?.(i);
      i = (i + 1) % stops.length;
      t = -1;
      wait = DWELL;
      return true;
    };
    const take = () => {
      at = null;
      t = -1;
    };
    const give = () => {
      if (hand || keys) return;
      i = 0;
      t = -1;
      wait = RESUME;
      board.wake();
    };
    const me = {
      hold: () => {
        hand = true;
        take();
      },
      release: () => {
        if (!hand) return;
        hand = false;
        give();
      }
    };
    const focusIn = () => {
      keys = true;
      take();
    };
    const focusOut = (e) => {
      if (keys && !stage.contains(e.relatedTarget)) {
        keys = false;
        give();
      }
    };
    stage.addEventListener("focusin", focusIn);
    stage.addEventListener("focusout", focusOut);
    touring.set(stage, me);
    const board = register(stage, tick);
    return {
      stop: () => {
        if (gone) return;
        gone = true;
        board.unregister();
        stage.removeEventListener("focusin", focusIn);
        stage.removeEventListener("focusout", focusOut);
        if (touring.get(stage) === me) touring.delete(stage);
        if (at) leave();
      }
    };
  }
  function disposer() {
    let fns = [];
    return {
      add: (fn) => {
        fns.push(fn);
      },
      on: (target, type, fn, opts) => {
        const h = fn;
        target.addEventListener(type, h, opts);
        fns.push(() => target.removeEventListener(type, h, opts));
      },
      dispose: () => {
        const run2 = fns;
        fns = [];
        for (let i = run2.length - 1; i >= 0; i--) run2[i]();
      }
    };
  }

  // packages/hairline/src/core/styles.ts
  var LIGHT = { plate: "#ffffff", hi: "#232327", edge: "#a4a4ac", mid: "#c3c3c9", lo: "#e0e0e4" };
  var DARK = { plate: "#08090a", hi: "#d0d6e0", edge: "#5b5d64", mid: "#3e3e44", lo: "#29292d" };
  var KEYS = ["plate", "hi", "edge", "mid", "lo"];
  var vars = (p) => KEYS.map((k) => `--hl-${k}:var(--hairline-${k},${p[k]});`).join("");
  var EASE = "cubic-bezier(0.5,0,0.1,1)";
  var SVG = ":where([data-hairline]>svg)";
  function css(lightDark) {
    const both = Object.fromEntries(KEYS.map((k) => [k, `light-dark(${LIGHT[k]},${DARK[k]})`]));
    return [
      // the box, and the palette: light unless something below says otherwise
      `:where([data-hairline]){display:block;position:relative;aspect-ratio:5/4;touch-action:pan-y;user-select:none;-webkit-user-select:none;--hl-sw:var(--hairline-stroke,0.9);${vars(LIGHT)}}`,
      // the page's color-scheme
      lightDark ? `:where([data-hairline]){${vars(both)}}` : "",
      // an ancestor that says dark
      `:where(.dark,[data-theme="dark"]) :where([data-hairline]){${vars(DARK)}}`,
      // the figure's own theme option
      `:where([data-hairline][data-hairline-theme="light"]){${vars(LIGHT)}}`,
      `:where([data-hairline][data-hairline-theme="dark"]){${vars(DARK)}}`,
      `:where([data-hairline]:focus-visible){outline:1.5px solid var(--hl-hi);outline-offset:2px}`,
      `${SVG}{position:absolute;inset:0;width:100%;height:100%;display:block}`,
      // Riffle's live region: read, not seen
      `:where([data-hairline]>[data-hairline-live]){position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`,
      // the drawing: plates are filled with the plate colour and painted back to front
      `${SVG} :where(path,polygon,ellipse,line){fill:var(--hl-plate);stroke:var(--hl-mid);stroke-width:var(--hl-sw);vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round;transition:stroke 260ms ${EASE}}`,
      `${SVG} :where(.nf){fill:none}`,
      `${SVG} :where(.fo){stroke:none}`,
      `${SVG} :where(.sil){stroke:var(--hl-edge)}`,
      `${SVG} :where(.hi){stroke:var(--hl-hi)}`,
      `${SVG} :where(.lo){stroke:var(--hl-lo)}`,
      `${SVG} :where(.dash){stroke-dasharray:1 3}`,
      `${SVG} :where(.dot){stroke:none;fill:var(--hl-hi);transition:fill 260ms ${EASE}}`,
      `${SVG} :where(.dot.m){fill:var(--hl-edge)}`,
      `${SVG} :where(.dot.off){fill:var(--hl-lo)}`,
      `${SVG} :where(.ghost path){fill:none;stroke:var(--hl-mid)}`
    ].join("");
  }
  var done = /* @__PURE__ */ new WeakSet();
  function inject(root) {
    if (done.has(root)) return;
    done.add(root);
    const doc = root.nodeType === 9 ? root : root.ownerDocument;
    const win = doc.defaultView;
    const text = css(!!win?.CSS?.supports?.("color", "light-dark(#000,#fff)"));
    if (win && "adoptedStyleSheets" in root) {
      try {
        const sheet = new win.CSSStyleSheet();
        sheet.replaceSync(text);
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        return;
      } catch {
      }
    }
    const style = doc.createElement("style");
    style.setAttribute("data-hairline-style", "");
    style.textContent = text;
    (root.nodeType === 9 ? doc.head ?? doc.documentElement : root).appendChild(style);
  }
  return __toCommonJS(kernel_exports);
})();
/* /hairline kernel */
window.HAIRLINE = {};
(() => {
const hairline = (f) => { window.HAIRLINE[f.name] = f; };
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
})();
(() => {
const hairline = (f) => { window.HAIRLINE[f.name] = f; };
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
})();
