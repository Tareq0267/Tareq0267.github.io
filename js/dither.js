/* =========================================================
   Dither: line-screen WebGL renderer for animated scenes.

   Each <canvas data-dither="sceneName"> is split into a grid of cells.
   A scene draws a tiny greyscale picture (one pixel per cell) on a 2D
   canvas every frame; the shader turns each cell into a vertical ink bar
   whose width follows how dark that pixel is. Transparent pixels draw
   nothing, so the section background shows through.

   Ink colour = the canvas element's CSS `color`.
   Optional attributes: data-cell="6" (cell size in CSS px), data-lens
   (magnify under the cursor), data-avoid="selector" (never draw behind
   those elements; text is avoided line by line), data-fps="30" (redraw a slow
   scene less often; it still runs at full rate under the lens or a click wave),
   data-touch-dpr="1" (fewer pixels on touch screens).
========================================================= */
(function () {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;

  const VERT = `
    attribute vec2 a_pos;
    void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }
  `;
  const FRAG = `
    precision mediump float;
    uniform sampler2D u_src;
    uniform vec2 u_res;
    uniform vec2 u_grid;
    uniform vec3 u_ink;
    uniform vec3 u_lens;   // pointer x, y (device px, top-left origin), radius
    uniform vec4 u_wave;   // click origin x, y, ring radius, strength
    void main(){
      vec2 frag = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
      vec2 cellPx = u_res / u_grid;

      // where to sample the picture: magnified under the lens, rippled by a click
      vec2 look = frag;
      vec2 d = frag - u_lens.xy;
      float dist = length(d);
      if (u_lens.z > 0.0) {
        if (abs(dist - u_lens.z) < 1.2 * cellPx.x / 6.0 + 0.6) { gl_FragColor = vec4(u_ink, 1.0); return; }
        if (dist < u_lens.z) {
          float k = dist / u_lens.z;
          look = u_lens.xy + d * (0.45 + 0.55 * k * k);
        }
      }
      if (u_wave.w > 0.0) {
        vec2 dw = frag - u_wave.xy;
        float dd = length(dw);
        float band = 1.0 - smoothstep(0.0, 44.0 * cellPx.x / 6.0, abs(dd - u_wave.z));
        look += normalize(dw + 0.0001) * sin((dd - u_wave.z) * 0.18) * 34.0 * cellPx.x / 6.0 * band * u_wave.w;
      }

      vec2 cell = floor(look / cellPx);
      vec4 s = texture2D(u_src, (cell + 0.5) / u_grid);
      if (s.a < 0.02) discard;
      float lum = dot(s.rgb, vec3(0.299, 0.587, 0.114));
      float dark = clamp((1.0 - lum) * 1.08 - 0.04, 0.0, 1.0) * s.a;
      float x = abs(fract(frag.x / cellPx.x) - 0.5);
      // half a device pixel of slack: cells aren't a whole number of pixels wide, and
      // without it solid areas show stripes of thin gaps where the two drift out of step
      if (dark < 0.02 || x > dark * 0.5 + 0.5 / cellPx.x) discard;
      gl_FragColor = vec4(u_ink, 1.0);
    }
  `;

  /* ---------- small helpers ---------- */
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function parseColor(str) {
    const m = str.match(/\d+(\.\d+)?/g) || [0, 0, 0];
    return [m[0] / 255, m[1] / 255, m[2] / 255];
  }

  /* ---------- drawing kit (grey = density, transparent = nothing) ---------- */
  const starCache = new Map();
  function stars(ctx, w, h, t, count, seed, area) {
    const key = seed + ':' + count;
    if (!starCache.has(key)) {
      const r = rng(seed);
      starCache.set(key, Array.from({ length: count }, () => ({
        x: r(), y: r(), sp: .6 + r() * 1.8, ph: r() * TAU, big: r() > .85
      })));
    }
    const a = area || [0, 0, 1, 1];
    for (const s of starCache.get(key)) {
      const tw = .35 + .65 * Math.max(0, Math.sin(t * s.sp + s.ph));
      ctx.fillStyle = `rgba(0,0,0,${tw})`;
      const x = Math.floor((a[0] + s.x * a[2]) * w), y = Math.floor((a[1] + s.y * a[3]) * h);
      ctx.fillRect(x, y, 1, s.big ? 2 : 1);
    }
  }

  // True while the canvas being drawn has light ink on a dark ground. Dense bars
  // then read as bright, not dark, so shaded shapes flip their greys to keep their look.
  let lightInk = false;
  // api.flipMix runs 0 to 1 while the theme wipe is on screen, easing shaded shapes
  // into the other ink's greys so nothing snaps when the colours switch.
  const grey = b => {
    const base = lightInk ? 1 - b : b, m = api.flipMix;
    const v = Math.round((base * (1 - m) + (1 - base) * m) * 255);
    return `rgb(${v},${v},${v})`;
  };
  // what to paint with to darken a shape: more ink on a light ground, less ink on a dark one
  const shade = () => (lightInk !== api.flipMix > .5 ? '255,255,255' : '0,0,0');

  // o.b: how bright the ball looks at its highlight, middle and edge (0..1)
  function sphere(ctx, x, y, r, o = {}) {
    const lx = o.lx ?? -.4, ly = o.ly ?? -.45;
    const b = o.b ?? [.77, .43, .08];
    const g = ctx.createRadialGradient(x + lx * r, y + ly * r, r * .05, x, y, r * 1.02);
    g.addColorStop(0, grey(b[0]));
    g.addColorStop(.55, grey(b[1]));
    g.addColorStop(1, grey(b[2]));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }

  // Rotating surface features (bands for gas giants, spots for rocky bodies)
  function surface(ctx, x, y, r, t, o = {}) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
    if (o.bands) {
      const n = o.bands;
      for (let i = 0; i < n; i++) {
        if (i % 2) continue;
        const y0 = y - r + i * (2 * r / n);
        ctx.fillStyle = `rgba(${shade()},${o.bandAlpha ?? .28})`;
        ctx.beginPath();
        ctx.moveTo(x - r, y0);
        for (let k = 0; k <= 30; k++) {
          const px = x - r + k * (2 * r / 30);
          ctx.lineTo(px, y0 + Math.sin(k * .5 + t * .6 + i * 1.3) * r * .03);
        }
        ctx.lineTo(x + r, y0 + 2 * r / n);
        ctx.lineTo(x - r, y0 + 2 * r / n);
        ctx.fill();
      }
    }
    if (o.spots) {
      for (const s of o.spots) {
        const lon = s.lon + t * (o.spin ?? .15);
        const c = Math.cos(lon);
        if (c <= 0) continue;
        const px = x + r * Math.sin(lon) * Math.cos(s.lat);
        const py = y + r * Math.sin(s.lat);
        ctx.fillStyle = `rgba(${shade()},${(o.spotAlpha ?? .4) * c})`;
        ctx.beginPath();
        ctx.ellipse(px, py, s.size * r * c, s.size * r, 0, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function makeSpots(seed, n) {
    const r = rng(seed);
    return Array.from({ length: n }, () => ({ lon: r() * TAU, lat: (r() - .5) * 2.4, size: .06 + r() * .16 }));
  }

  function ring(ctx, x, y, r, tilt, front, o = {}) {
    ctx.save();
    ctx.strokeStyle = o.color ?? 'rgba(40,40,40,.85)';
    ctx.lineWidth = Math.max(1, r * (o.width ?? .1));
    ctx.beginPath();
    ctx.ellipse(x, y, r * (o.rx ?? 2), r * (o.ry ?? .42), tilt, front ? 0 : Math.PI, front ? Math.PI : TAU);
    ctx.stroke();
    ctx.lineWidth = Math.max(1, r * .03);
    ctx.strokeStyle = 'rgba(80,80,80,.6)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * (o.rx ?? 2) * 1.14, r * (o.ry ?? .42) * 1.14, tilt, front ? 0 : Math.PI, front ? Math.PI : TAU);
    ctx.stroke();
    ctx.restore();
  }

  const cloudCache = new Map();
  function clouds(ctx, w, h, t, seed, o = {}) {
    const key = seed + ':' + (o.count || 6);
    if (!cloudCache.has(key)) {
      const r = rng(seed);
      cloudCache.set(key, Array.from({ length: o.count || 6 }, () => ({
        x: r(), y: r(), s: .6 + r() * .8, sp: (.004 + r() * .01) * (r() > .5 ? 1 : -1), puffs: 3 + Math.floor(r() * 4), seed: r() * 100
      })));
    }
    const [ax, ay, aw, ah] = o.area || [0, 0, 1, 1];
    const size = (o.size || .12) * Math.min(w * 1.4, h * 2.2);
    for (const c of cloudCache.get(key)) {
      const cx = (((c.x + t * c.sp) % 1.3 + 1.3) % 1.3 - .15) * aw * w + ax * w;
      const cy = (ay + c.y * ah) * h + Math.sin(t * .3 + c.seed) * h * .01;
      for (let i = 0; i < c.puffs; i++) {
        const px = cx + (i - c.puffs / 2) * size * c.s * .55;
        const py = cy - Math.sin((i + .5) / c.puffs * Math.PI) * size * c.s * .35;
        const pr = size * c.s * (.45 + .25 * Math.sin(i * 2.1 + c.seed));
        const g = ctx.createRadialGradient(px, py - pr * .3, 0, px, py, pr);
        const tone = o.tone ?? 150, a = o.alpha ?? .95;
        g.addColorStop(0, `rgba(${tone + 25},${tone + 25},${tone + 25},${a})`);
        g.addColorStop(.6, `rgba(${tone},${tone},${tone},${a})`);
        g.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
      }
    }
  }

  const birdCache = new Map();
  function birds(ctx, w, h, t, seed, n, area) {
    const key = seed + ':' + n;
    if (!birdCache.has(key)) {
      const r = rng(seed);
      birdCache.set(key, Array.from({ length: n }, () => ({ x: r(), y: r(), sp: .02 + r() * .03, ph: r() * TAU, s: .7 + r() * .6 })));
    }
    const [ax, ay, aw, ah] = area || [0, 0, 1, 1];
    ctx.strokeStyle = 'rgba(0,0,0,.9)';
    ctx.lineWidth = 1;
    for (const b of birdCache.get(key)) {
      const x = ((b.x + t * b.sp) % 1.2 - .1) * aw * w + ax * w;
      const y = (ay + b.y * ah) * h + Math.sin(t * .8 + b.ph) * 2;
      const flap = Math.sin(t * 6 + b.ph) * 1.6 * b.s;
      const s = 2.6 * b.s;
      ctx.beginPath();
      ctx.moveTo(x - s, y - flap); ctx.lineTo(x, y); ctx.lineTo(x + s, y - flap);
      ctx.stroke();
    }
  }

  /* ---------- scenes ---------- */
  const moonSpots = makeSpots(7, 14);
  const marsSpots = makeSpots(21, 9);

  /* ---------- click effects shared by the sky scenes ---------- */
  // st.clicks: recent clicks in this canvas's grid coords, with their age in seconds
  function comets(ctx, w, h, st) {
    for (const c of st.clicks) {
      if (c.age > 1.6) continue;
      const life = 1 - c.age / 1.6;
      const dir = c.id % 2 ? [-.82, .57] : [.82, .57];
      const sp = Math.max(w, h) * .55;
      const hx = c.x + dir[0] * sp * c.age, hy = c.y + dir[1] * sp * c.age;
      const tail = Math.min(sp * c.age, Math.max(w, h) * .22);
      const g = ctx.createLinearGradient(hx, hy, hx - dir[0] * tail, hy - dir[1] * tail);
      g.addColorStop(0, `rgba(0,0,0,${life})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - dir[0] * tail, hy - dir[1] * tail); ctx.stroke();
      ctx.fillStyle = `rgba(0,0,0,${life})`;
      ctx.beginPath(); ctx.arc(hx, hy, 1.6, 0, TAU); ctx.fill();
      if (c.age < .35) {
        // a little flash where you clicked
        ctx.strokeStyle = `rgba(0,0,0,${1 - c.age / .35})`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(c.x, c.y, 1 + c.age * 18, 0, TAU); ctx.stroke();
      }
    }
  }

  function birdBurst(ctx, w, h, st) {
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    for (const c of st.clicks) {
      if (c.age > 2.2) continue;
      const life = 1 - c.age / 2.2;
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI * (.15 + .7 * i / 6) + Math.sin(c.id + i) * .15;
        const d = c.age * (14 + (i % 3) * 5) * (1 + c.age * .6);
        const x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d - c.age * 4;
        const flap = Math.sin(c.age * 14 + i) * 1.6;
        ctx.globalAlpha = life;
        ctx.beginPath();
        ctx.moveTo(x - 2.6, y - flap); ctx.lineTo(x, y); ctx.lineTo(x + 2.6, y - flap);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Bars that thicken downwards until they merge into solid ink, under a slow
  // rolling skyline with a fainter ridge behind it. `phase` varies the wave shape.
  function fadeBars(ctx, w, h, t, st, phase) {
    const lift = (st.p - .5) * .12;
    // the waves are measured across the band's width so they keep their shape on any screen
    const detail = w < 90 ? .4 : 1;
    // far ridge: short, thin bars
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const top = h * (.3 - lift + .14 * Math.sin(u * 3.4 + t * .12 + 2 + phase) + .05 * detail * Math.sin(u * 9.6 - t * .2 + phase * 2));
      const g = ctx.createLinearGradient(0, top, 0, top + h * .22);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,.2)');
      ctx.fillStyle = g;
      ctx.fillRect(x, top, 1, h * .22);
    }
    // near slope: fades in from its skyline to solid at the bottom
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const top = h * (.42 - lift + .16 * Math.sin(u * 2.6 - t * .16 + phase * 1.7) + .06 * detail * Math.sin(u * 7.2 + t * .25 + phase));
      const g = ctx.createLinearGradient(0, top, 0, h * .8);
      g.addColorStop(0, 'rgba(0,0,0,.12)');
      g.addColorStop(.55, 'rgba(0,0,0,.5)');
      g.addColorStop(1, 'rgba(0,0,0,1)');
      ctx.fillStyle = g;
      ctx.fillRect(x, top, 1, h - top);
    }
  }

  /* ---------- hand-drawn doodles (js/doodles.js) ---------- */
  const doodleImgs = {};
  function doodle(name) {
    if (!window.DOODLES || !DOODLES[name]) return null;
    let im = doodleImgs[name];
    if (!im) { im = doodleImgs[name] = new Image(); im.src = DOODLES[name]; }
    return im.complete && im.naturalWidth ? im : null;
  }
  // draw a doodle centred on (x, y), `size` cells across its longer side
  function drawDoodle(ctx, name, x, y, size, rot, sx = 1, sy = 1) {
    const im = doodle(name);
    if (!im) return;
    const k = size / Math.max(im.naturalWidth, im.naturalHeight);
    ctx.save();
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(k * sx, k * sy);
    ctx.drawImage(im, -im.naturalWidth / 2, -im.naturalHeight / 2);
    ctx.restore();
  }
  const PLANE_NOSE = .96;   // turns the drawn plane so its nose points right
  // The plane glides across the top, the fish swims the other way along the
  // bottom, and the heart drifts up the side with a little beat.
  function prologueDoodles(ctx, w, h, t, small) {
    const base = (small ? w * .24 : Math.min(w * .09, h * .26)) * .49;

    const ps = base, span = w + ps * 2;
    const px = (t * w * .045) % span - ps;
    const u = px / w * TAU, amp = h * (small ? .03 : .06);
    const py = h * (small ? .2 : .19) + Math.sin(u) * amp;
    const climb = Math.atan(Math.cos(u) * amp * TAU / w);
    drawDoodle(ctx, 'plane', px, py, ps, PLANE_NOSE + climb + Math.sin(t * 1.3) * .05);

    const fs = base * 1.1, fspan = w + fs * 2;
    const fx = w + fs - (t * w * .028 + fspan * .4) % fspan;
    const fy = h * (small ? .78 : .8) + Math.sin(t * 1.4) * h * .02;
    // drawn head-down; a quarter turn points the head left, the way it swims
    drawDoodle(ctx, 'fish', fx, fy, fs, Math.PI / 2 + Math.sin(t * 5) * .12, 1 + Math.sin(t * 5 + 1) * .04);

    const hs = base * .85, hspan = h + hs * 2;
    const hy = h + hs - (t * h * .05 + hspan * .3) % hspan;
    const hx = w * (small ? .8 : .7) + Math.sin(t * .8) * w * .015;
    const beat = 1 + Math.pow(Math.max(0, Math.sin(t * 3.2)), 8) * .14;
    // drawn with its point to the left; a quarter turn stands it upright
    drawDoodle(ctx, 'heart', hx, hy, hs * beat, -Math.PI / 2 + Math.sin(t * .7) * .15);
  }

  /* ---------- photos (project screenshots) ---------- */
  const photoImgs = {};
  // Draws a picture filling the canvas with a slow drift, so it reads through the
  // same line-bar dither as the art. data-tone="dark" marks dark screenshots: they
  // are inverted first so their dark backgrounds don't turn into solid ink.
  function photo(ctx, w, h, t, st) {
    const el = st.el;
    // "photo:name" uses the small embedded copy in js/doodles.js, which works everywhere;
    // a plain file path can't be read back from disk (file://), so show the plain image there
    let src = el.dataset.img;
    if (src.startsWith('photo:')) src = (window.PHOTOS || {})[src.slice(6)];
    else if (location.protocol === 'file:') { el.style.display = 'none'; return 'idle'; }
    if (!src) return;
    let im = photoImgs[src];
    if (!im) { im = photoImgs[src] = new Image(); im.src = src; }
    if (!im.complete || !im.naturalWidth) return;
    // data-static: fill the canvas exactly and hold still; otherwise drift slowly
    const still = 'static' in el.dataset;
    const k = Math.max(w / im.naturalWidth, h / im.naturalHeight) * (still ? 1 : 1.1);
    const dw = im.naturalWidth * k, dh = im.naturalHeight * k;
    const ox = (w - dw) / 2 + (still ? 0 : Math.sin(t * .13) * (dw - w) / 2);
    const oy = (h - dh) / 2 + (still ? 0 : Math.cos(t * .11) * (dh - h) / 2);
    ctx.imageSmoothingQuality = 'high';
    // screenshots are mostly flat UI: push the contrast so text and shapes survive the bars
    // data-filter lets a photo tune its own tones (e.g. lift a dark portrait)
    if ('filter' in ctx) ctx.filter = el.dataset.filter || 'grayscale(1) contrast(1.35)';
    ctx.drawImage(im, ox, oy, dw, dh);
    if ('filter' in ctx) ctx.filter = 'none';
    // dark screenshots are inverted; so is everything when the theme is flipped (light ink)
    if ((el.dataset.tone === 'dark') !== lightInk) {
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
    }
    // lift the tones a little so the bars stay airy
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    ctx.fillRect(0, 0, w, h);
  }

  const scenes = {
    photo,
    hero(ctx, w, h, t, st) {
      const portrait = h > w * 1.1;
      const out = clamp((st.p - .5) * 2, 0, 1);
      stars(ctx, w, h, t, portrait ? 24 : 60, 11, portrait ? [0, .44, 1, .3] : [0, .05, 1, .55]);
      const r = portrait ? w * .24 : h * .16;
      const cx = w * (portrait ? .6 : .62) + st.mx * 3;
      const cy = h * (portrait ? .58 : .43) + st.my * 2 - out * h * .35 + Math.sin(t * .5) * 1.2;
      const tilt = -.32 + Math.sin(t * .2) * .03;
      // moving the pointer quickly spins the planet up
      const H = heroState;
      H.spin += (1 + Math.min(4, st.speed / 500) - H.spin) * .05;
      H.t += st.dt * H.spin;
      clouds(ctx, w, h, t, 4, { count: portrait ? 2 : 4, area: [0, portrait ? .5 : .36, 1, .16], size: .07, alpha: .6, tone: 165 });
      // orbiting moon: behind the planet on the far half of its orbit
      const a = H.t * .35;
      const mx = cx + Math.cos(a) * r * 2.9, my = cy + Math.sin(a) * r * .7 - r * .25;
      const moonFront = Math.sin(a) > 0;
      // easter egg: click the moon and it pops (which flips the site's theme), then regrows
      const popAge = H.pop == null ? 99 : Math.max(0, st.now - H.pop);
      const grow = clamp((popAge - 2.6) / .7, 0, 1);
      const mr = r * (moonFront ? .16 : .13) * grow;
      H.moon = { x: mx, y: my, r: mr, hidden: !grow || (!moonFront && Math.hypot(mx - cx, my - cy) < r) };
      if (!moonFront && grow) sphere(ctx, mx, my, mr);
      ring(ctx, cx, cy, r, tilt, false);
      sphere(ctx, cx, cy, r);
      surface(ctx, cx, cy, r, H.t, { bands: 9, bandAlpha: .22 });
      ring(ctx, cx, cy, r, tilt, true);
      if (moonFront && grow) sphere(ctx, mx, my, mr);
      if (popAge < 1.5) {
        const k = popAge / 1.5, px = H.popAt.x, py = H.popAt.y;
        ctx.strokeStyle = `rgba(0,0,0,${1 - k})`;
        ctx.lineWidth = 2;
        for (const d of [0, .18]) {
          if (k <= d) continue;
          ctx.beginPath(); ctx.arc(px, py, (k - d) * r * 2.4, 0, TAU); ctx.stroke();
        }
        ctx.fillStyle = `rgba(0,0,0,${1 - k})`;
        for (let i = 0; i < 12; i++) {
          const ang = i / 12 * TAU + (i % 2) * .3, dist = ease(Math.min(1, k * 1.4)) * r * (1.1 + (i % 3) * .5);
          const size = i % 3 ? 1.5 : 2.5;
          ctx.fillRect(px + Math.cos(ang) * dist - size / 2, py + Math.sin(ang) * dist - size / 2, size, size);
        }
      }
      birds(ctx, w, h, t, 9, portrait ? 3 : 6, portrait ? [0, .46, 1, .06] : [0, .3, 1, .15]);
      comets(ctx, w, h, st);
    },

    prologue(ctx, w, h, t, st) {
      const drift = (st.p - .5) * .08;
      if (h > w * .9) {
        // phones: cloud banks along the top and bottom edges mark out the section,
        // with smaller clouds peeking in from the sides
        clouds(ctx, w, h, t * .6, 71, { count: 4, area: [0, .12, 1, .04], size: .11, alpha: .9 });
        clouds(ctx, w, h, t * .6, 83, { count: 4, area: [0, .84, 1, .04], size: .11, alpha: .9 });
        clouds(ctx, w, h, t * .6, 31, { count: 2, area: [-.2 - drift, .3, .3, .4], size: .1, alpha: .85 });
        clouds(ctx, w, h, t * .6, 57, { count: 2, area: [.9 + drift, .35, .3, .4], size: .1, alpha: .85 });
        birds(ctx, w, h, t, 3, 3, [0, .1, 1, .08]);
      } else {
        clouds(ctx, w, h, t * .6, 31, { count: 3, area: [-.12 - drift, .15, .3, .7], size: .16, alpha: .9 });
        clouds(ctx, w, h, t * .6, 57, { count: 3, area: [.82 + drift, .2, .3, .7], size: .16, alpha: .9 });
        birds(ctx, w, h, t, 3, 4, [0, .08, 1, .12]);
      }
      prologueDoodles(ctx, w, h, t, h > w * .9);
      birdBurst(ctx, w, h, st);
    },

    moonrise(ctx, w, h, t, st) {
      const rise = ease(clamp(st.p * 1.6 - .15, 0, 1));
      stars(ctx, w, h, t, 70, 41);
      const r = Math.min(h * .52, w * .3);
      const cx = w * .5 + st.mx * 2;
      const cy = h * (1.45 - rise * .95);
      sphere(ctx, cx, cy, r, { b: [1, .77, .4] });
      surface(ctx, cx, cy, r, t, { spots: moonSpots, spin: .08, spotAlpha: .45 });
      clouds(ctx, w, h, t, 77, { count: 4, area: [0, .66, 1, .28], size: .1, alpha: .9, tone: 90 });
      comets(ctx, w, h, st);
    },

    // Light-to-dark transition band
    fade(ctx, w, h, t, st) {
      fadeBars(ctx, w, h, t, st, +(st.el.dataset.phase || 0));
    },

    // The same transition upside down, for dark sections opening back into light
    fadeUp(ctx, w, h, t, st) {
      ctx.save();
      ctx.translate(0, h);
      ctx.scale(1, -1);
      fadeBars(ctx, w, h, t, st, +(st.el.dataset.phase || 0));
      ctx.restore();
    },

    sunset(ctx, w, h, t, st) {
      const sink = ease(clamp(st.p * 1.4 - .1, 0, 1));
      const r = Math.min(h * .55, w * .3);
      const cx = w * .5;
      const cy = h * (.35 + sink * .55);
      sphere(ctx, cx, cy, r, { b: [1, .82, .46], lx: 0, ly: -.6 });
      // retro sun cut-outs, thicker towards the horizon
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      const off = (t * 3) % 8;
      for (let y = cy - r * .1 + off; y < cy + r; y += 8) {
        const k = (y - (cy - r * .1)) / (r * 1.1);
        ctx.fillRect(cx - r, y, r * 2, Math.max(1, k * 5));
      }
      ctx.restore();
      clouds(ctx, w, h, t, 91, { count: 4, area: [0, .6, 1, .25], size: .09, alpha: .85, tone: 95 });
      birds(ctx, w, h, t, 13, 5, [0, .1, 1, .3]);
      birdBurst(ctx, w, h, st);
    },

    // ----- project panels -----
    // Top-view humanoid soccer. Hover and the ball follows your cursor (drag it
    // into a goal to score); leave and the robots play on their own.
    // Keepers guard, defenders cover, strikers shoot. Goals get a party.
    pitch(ctx, w, h, t, st) {
      const fh = h * .78, fw = Math.min(w * .82, fh * 1.6);
      const x0 = (w - fw) / 2, y0 = (h - fh) / 2 + h * .04, cx = w / 2, cy = y0 + fh / 2;
      const gh = fh * .3, gd = fw * .05, br = Math.max(1.2, fh * .03), rr = Math.max(2, fh * .06);
      const P = pitchState;
      const dt = Math.min(.05, st.dt || .016);
      const slot = st.el.parentElement;

      if (!P.robots || P.w !== w || P.h !== h) {
        P.w = w; P.h = h;
        P.ball = { x: cx, y: cy, vx: 0, vy: 0 };
        P.confetti = [];
        P.robots = [
          // team, role, home x/y as field fractions
          [0, 'keeper', -.46, 0], [0, 'defender', -.25, -.18], [0, 'striker', -.1, .15],
          [1, 'keeper', .46, 0], [1, 'defender', .25, .18], [1, 'striker', .1, -.15]
        ].map(([team, role, hx, hy]) => ({ team, role, hx, hy, x: cx + hx * fw, y: cy + hy * fh, hd: team ? Math.PI : 0, cool: 0 }));
      }
      const B = P.ball;

      // side: 'left' or 'right' goal; the other team gets the point
      function scoreGoal(side) {
        const team = side === 'left' ? 1 : 0;
        P.goal = 1.8; P.shake = 1; P.shakeSide = side; P.partyTeam = team; P.party = 2;
        const gx = side === 'left' ? x0 : x0 + fw, away = side === 'left' ? 1 : -1;
        for (let i = 0; i < 44; i++) {
          P.confetti.push({
            x: gx, y: cy + (Math.random() - .5) * gh,
            vx: away * (.2 + Math.random()) * fw * .7, vy: (Math.random() - .7) * fh * 1.4,
            life: 1.2 + Math.random() * .9, age: 0, spin: Math.random() * TAU, big: Math.random() > .6
          });
        }
        const flash = slot.querySelector('[data-flash]');
        if (flash) {
          flash.textContent = ['Goal!', 'Gooool!', 'What a goal!', 'Siuuu!'][P.goals++ % 4];
          flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on');
        }
      }

      // the ball: your cursor while hovering, physics otherwise.
      // A goal counts when the cursor is inside a net exactly as drawn; the ball then
      // waits on the centre spot until the cursor leaves that net, so one goal is one goal.
      const inMouth = Math.abs(st.py - cy) <= gh / 2;
      const cursorNet = !st.inside || !inMouth ? null
        : st.px >= x0 - gd && st.px <= x0 ? 'left'
        : st.px >= x0 + fw && st.px <= x0 + fw + gd ? 'right' : null;
      if (P.waitForExit && cursorNet !== P.waitForExit) P.waitForExit = null;
      if (st.inside && !P.waitForExit) {
        if (cursorNet) {
          scoreGoal(cursorNet);
          P.waitForExit = cursorNet;
          Object.assign(B, { x: cx, y: cy, vx: 0, vy: 0 });
        } else {
          const px = clamp(st.px, x0 + br, x0 + fw - br), py = clamp(st.py, y0 + br, y0 + fh - br);
          B.vx = (px - B.x) / dt * .3; B.vy = (py - B.y) / dt * .3;
          B.x += (px - B.x) * .3; B.y += (py - B.y) * .3;
        }
      } else if (!st.inside && P.party > 0) {
        // celebration pause: ball waits on the centre spot until kick-off
        P.waitForExit = null;
        Object.assign(B, { x: cx, y: cy, vx: 0, vy: 0 });
      } else if (!st.inside) {
        P.waitForExit = null;
        B.x += B.vx * dt; B.y += B.vy * dt;
        const f = Math.pow(.45, dt);
        B.vx *= f; B.vy *= f;
        if (B.y < y0 + br) { B.y = y0 + br; B.vy = Math.abs(B.vy); }
        if (B.y > y0 + fh - br) { B.y = y0 + fh - br; B.vy = -Math.abs(B.vy); }
        const inMouth = Math.abs(B.y - cy) < gh / 2;
        if (B.x < x0 || B.x > x0 + fw) {
          if (inMouth) {
            scoreGoal(B.x < x0 ? 'left' : 'right');
            Object.assign(B, { x: cx, y: cy, vx: (Math.random() - .5) * fw * .4, vy: (Math.random() - .5) * fh * .4 });
          } else {
            B.x = clamp(B.x, x0 + br, x0 + fw - br);
            B.vx = -B.vx * .7;
          }
        }
      }

      // robots
      if (P.party > 0) P.party -= dt;
      for (const R of P.robots) {
        if (P.party > 0) {
          // play stops: the scorers do a victory spin, everyone else waits
          if (R.team === P.partyTeam) R.hd += dt * 14;
          continue;
        }
        const dirToGoal = R.team ? -1 : 1;
        const ownGoalX = R.team ? x0 + fw : x0;
        const oppGoalX = R.team ? x0 : x0 + fw;
        let tx, ty, speed = R.role === 'keeper' ? fw * .16 : fw * .3;
        if (R.role === 'keeper') {
          tx = ownGoalX + dirToGoal * fw * .04;
          ty = clamp(B.y, cy - gh * .6, cy + gh * .6);
        } else if (R.role === 'defender') {
          tx = ownGoalX + (B.x - ownGoalX) * .5;
          ty = cy + (B.y - cy) * .8 + R.hy * fh * .3;
        } else {
          // come at the ball from behind, lined up with the opponent's goal
          const gx = oppGoalX - B.x, gy = cy - B.y, gn = Math.hypot(gx, gy) || 1;
          tx = B.x - gx / gn * rr * 1.6; ty = B.y - gy / gn * rr * 1.6;
          speed = fw * .42;
        }
        tx = clamp(tx, x0, x0 + fw); ty = clamp(ty, y0, y0 + fh);
        const dx = tx - R.x, dy = ty - R.y, d = Math.hypot(dx, dy);
        if (d > .3) {
          const step = Math.min(d, speed * dt);
          R.x += dx / d * step; R.y += dy / d * step;
        }
        // face the ball
        const want = Math.atan2(B.y - R.y, B.x - R.x);
        let diff = want - R.hd;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        R.hd += diff * Math.min(1, dt * 8);
        // kick when close
        R.cool -= dt;
        const bd = Math.hypot(B.x - R.x, B.y - R.y);
        if (bd < rr + br + .8 && R.cool <= 0) {
          R.cool = .6;
          const aimY = cy + (Math.random() - .5) * gh * .9;
          const kx = oppGoalX - B.x, ky = aimY - B.y, kn = Math.hypot(kx, ky) || 1;
          const power = fw * (R.role === 'keeper' ? .8 : 1.7);
          if (!st.inside) { B.vx = kx / kn * power; B.vy = ky / kn * power; }
        }
      }
      // keep robots from stacking on top of each other
      for (let i = 0; i < P.robots.length; i++) for (let j = i + 1; j < P.robots.length; j++) {
        const a = P.robots[i], b = P.robots[j];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, min = rr * 2.1;
        if (d < min) { const push = (min - d) / 2; a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push; }
      }

      // draw the field
      ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.lineWidth = 1;
      ctx.strokeRect(x0, y0, fw, fh);
      ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, y0 + fh); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, fh * .17, 0, TAU); ctx.stroke();
      const bh = fh * .5, bw = fw * .08;
      ctx.strokeRect(x0, cy - bh / 2, bw, bh); ctx.strokeRect(x0 + fw - bw, cy - bh / 2, bw, bh);

      // goals with nets; the net ripples after a goal
      if (P.shake > 0) P.shake -= dt;
      for (const side of ['left', 'right']) {
        const gx = side === 'left' ? x0 - gd : x0 + fw;
        const wob = P.shake > 0 && P.shakeSide === side ? Math.sin(t * 40) * P.shake * gd * .35 : 0;
        ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineWidth = 1;
        ctx.strokeRect(gx + (side === 'left' ? wob : 0), cy - gh / 2, gd - Math.abs(wob) * .5, gh);
        ctx.strokeStyle = 'rgba(0,0,0,.35)';
        for (let k = 1; k < 4; k++) {
          const ny = cy - gh / 2 + gh * k / 4 + (P.shake > 0 && P.shakeSide === side ? Math.sin(t * 30 + k) * P.shake * 1.5 : 0);
          ctx.beginPath(); ctx.moveTo(gx, ny); ctx.lineTo(gx + gd, ny); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(gx + gd / 2 + wob, cy - gh / 2); ctx.lineTo(gx + gd / 2 + wob, cy + gh / 2); ctx.stroke();
      }

      for (const R of P.robots) {
        const hop = P.party > 0 && R.team === P.partyTeam ? Math.abs(Math.sin(t * 12 + R.hx * 9)) * rr * .6 : 0;
        const rad = rr + hop * .5;
        ctx.fillStyle = R.team ? 'rgba(0,0,0,.55)' : '#000';
        ctx.beginPath(); ctx.arc(R.x, R.y - hop, rad, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(R.x, R.y - hop); ctx.lineTo(R.x + Math.cos(R.hd) * rad * 2.2, R.y - hop + Math.sin(R.hd) * rad * 2.2); ctx.stroke();
      }
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(B.x, B.y, br, 0, TAU); ctx.fill();

      // confetti
      for (let i = P.confetti.length - 1; i >= 0; i--) {
        const c = P.confetti[i];
        c.age += dt;
        if (c.age > c.life) { P.confetti.splice(i, 1); continue; }
        c.vy += fh * 1.3 * dt;
        c.vx *= Math.pow(.6, dt);
        c.x += c.vx * dt; c.y += c.vy * dt; c.spin += dt * 9;
        ctx.fillStyle = `rgba(0,0,0,${1 - c.age / c.life})`;
        const s = c.big ? 2 : 1;
        ctx.fillRect(c.x, c.y, Math.max(1, Math.abs(Math.cos(c.spin)) * s + .5), s);
      }

      // goal flash is real text over the canvas
      const flash = slot.querySelector('[data-flash]');
      if (P.goal > 0) { P.goal -= dt; if (P.goal <= 0 && flash) flash.classList.remove('on'); }
    },

    planet(ctx, w, h, t, st) {
      stars(ctx, w, h, t, 50, 5);
      const cx = w * .5, cy = h * .52, r = h * .34;
      const a = t * .5;
      // hover and the moon follows your cursor instead of orbiting
      const M = planetState;
      const ox = st.inside ? st.px : cx + Math.cos(a) * r * 2.4;
      const oy = st.inside ? st.py : cy + Math.sin(a) * r * .45;
      M.x += (ox - M.x) * .12; M.y += (oy - M.y) * .12;
      const behind = !st.inside && Math.sin(a) < 0;
      ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(cx, cy, r * 2.4, r * .45, 0, 0, TAU); ctx.stroke();
      if (behind) sphere(ctx, M.x, M.y, r * .18);
      sphere(ctx, cx, cy, r);
      surface(ctx, cx, cy, r, t, { spots: marsSpots, spin: st.inside ? .8 : .25, spotAlpha: .45 });
      if (!behind) sphere(ctx, M.x, M.y, r * .2);
    },

    glyph(ctx, w, h, t, st) {
      // hover to read it in Jawi; otherwise it drifts between the two
      const G = glyphState;
      const auto = (Math.sin(t * .9) + 1) / 2;
      G.k += ((st.inside ? 1 : auto) - G.k) * .08;
      const p = G.k * G.k * (3 - 2 * G.k);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = `rgba(0,0,0,${1 - p})`;
      ctx.font = `${Math.round(h * .62)}px "Instrument Serif", serif`;
      ctx.fillText('RUMI', w * .5 - p * w * .08, h * .56);
      ctx.fillStyle = `rgba(0,0,0,${p})`;
      ctx.font = `${Math.round(h * .6)}px "Noto Naskh Arabic", "Traditional Arabic", "Times New Roman", serif`;
      ctx.fillText('رومي', w * .5 + (1 - p) * w * .08, h * .52);
      ctx.fillStyle = 'rgba(0,0,0,.5)';
      ctx.fillRect(w * .5 - w * .3, h * .9, w * .6 * p, 1);
    },

    ecg(ctx, w, h, t, st) {
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      for (let x = 4; x < w; x += 8) for (let y = 3; y < h; y += 8) ctx.fillRect(x, y, 1, 1);
      const beat = x => {
        const u = ((x % 40) + 40) % 40;
        if (u < 14) return 0;
        if (u < 16) return -.12 * Math.sin((u - 14) / 2 * Math.PI);
        if (u < 18) return .15;
        if (u < 19.5) return -.95;
        if (u < 21) return .35;
        if (u < 26) return 0;
        if (u < 31) return -.22 * Math.sin((u - 26) / 5 * Math.PI);
        return 0;
      };
      // move the mouse fast and the heart rate climbs
      const E = ecgState;
      E.rate += ((26 * (1 + Math.min(2.5, st.speed / 700))) - E.rate) * .03;
      E.head = (E.head + E.rate * (st.dt || .016)) % w;
      const head = E.head;
      ctx.lineWidth = 2;
      for (let x = 0; x < w - 1; x++) {
        const age = ((head - x) % w + w) % w;
        const a = age < 1 ? 0 : Math.max(0, 1 - age / (w * .85));
        if (a <= 0) continue;
        ctx.strokeStyle = `rgba(0,0,0,${a})`;
        ctx.beginPath();
        ctx.moveTo(x, h * .55 + beat(x) * h * .42);
        ctx.lineTo(x + 1, h * .55 + beat(x + 1) * h * .42);
        ctx.stroke();
      }
      ctx.fillStyle = '#000';
      ctx.fillRect(Math.floor(head) - 1, Math.floor(h * .55 + beat(head) * h * .42) - 1, 3, 3);
      E.shown -= st.dt || .016;
      const readout = st.el.parentElement.querySelector('[data-readout]');
      if (readout && E.shown <= 0) { readout.textContent = `${Math.round(72 * E.rate / 26)} BPM`; E.shown = .2; }
    },

    // An open book of 30 juz resting on a rehal (the X-shaped folding stand),
    // seen from the front and a little above. Slide across the panel to flip
    // through it; left alone it leafs through slowly on its own.
    book(ctx, w, h, t, st) {
      const Bk = bookState;
      const dt = st.dt || .016;
      if (st.inside) {
        const target = clamp(st.px / w, 0, 1) * 29.999;
        Bk.pos += (target - Bk.pos) * Math.min(1, dt * 5);
      } else {
        Bk.pos += dt * .45;
        if (Bk.pos >= 29.999) Bk.pos = 0;
      }
      const n = Math.floor(Bk.pos), f = Bk.pos - n;

      // space: X across the pages (spine at 0), Y along the spine toward the viewer, Z up.
      // The two boards cross at height zc; above it they form the V the book sits in,
      // below it they spread into the legs.
      const TH = Math.PI / 7;                      // how steeply the boards lean
      const co = Math.cos(TH), si = Math.sin(TH);
      const W = 1, D = 1.35;                       // page width and depth
      const ARM = 1.06, LEG = .92;                 // board length above and below the crossing
      const zc = LEG * si, zh = zc + .11;          // crossing height, page surface height at the spine
      const y0 = -.06, y1 = D + .06;               // boards are a touch deeper than the book
      const s = h * .42;
      const ox = w / 2 + .12 * s, oy = h * .5 + .45 * s;
      const P = (X, Y, Z) => [ox + (X - .18 * Y) * s, oy + Y * .45 * s - Z * s];

      function quad(pts, fill, stroke) {
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
      }
      function line(a, b, style, width) {
        ctx.strokeStyle = style; ctx.lineWidth = width || 1;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      }
      // a point on a page hinged at the spine and opened to angle a
      // (TH = resting on the right arm, PI - TH = resting on the left arm)
      const onPage = (a, d, Y) => P(d * Math.cos(a), Y, zh + d * Math.sin(a));
      function pageText(a, seed, star) {
        const r = rng(seed * 7919 + 13);
        for (let Y = star ? .42 : .2; Y < D - .12; Y += .24) {
          const len = .5 + r() * .36;
          line(onPage(a, .12, Y), onPage(a, .12 + len, Y), 'rgba(0,0,0,.9)');
        }
        if (star) {
          // a small diamond marks the start of each juz
          const m = .09;
          quad([onPage(a, .5 - m, .2), onPage(a, .5, .2 - m * 1.6), onPage(a, .5 + m, .2), onPage(a, .5, .2 + m * 1.6)], '#000');
        }
      }

      const fx = LEG * co, ax = ARM * co, az = ARM * si;

      // soft shadow on the floor
      quad([P(-fx - .1, y0, 0), P(fx + .1, y0, 0), P(fx + .2, y1 + .12, 0), P(-fx, y1 + .12, 0)], 'rgba(0,0,0,.1)');

      // legs, then the arms of the cradle
      for (const side of [-1, 1]) {
        quad([P(0, y0, zc), P(side * fx, y0, 0), P(side * fx, y1, 0), P(0, y1, zc)], '#9a9a9a', '#000');
      }
      for (const side of [-1, 1]) {
        quad([P(0, y0, zc), P(side * ax, y0, zc + az), P(side * ax, y1, zc + az), P(0, y1, zc)], '#7a7a7a', '#000');
      }

      // the book: page blocks (with their near edges showing the thickness), then the pages
      for (const side of [-1, 1]) {
        const tipX = side * W * co, tipZ = W * si;
        quad([P(0, D, zc), P(tipX, D, zc + tipZ), P(tipX, D, zh + tipZ), P(0, D, zh)], '#b4b4b4', '#000');
        quad([P(0, 0, zh), P(tipX, 0, zh + tipZ), P(tipX, D, zh + tipZ), P(0, D, zh)], '#f4f4f4', '#000');
      }
      pageText(Math.PI - TH, n * 2, true);
      pageText(TH, f > .02 ? (n + 1) * 2 + 1 : n * 2 + 1, false);

      // the page mid-flip swings from the right arm, up and over, to the left arm
      if (f > .02 && f < .98) {
        const a = TH + (Math.PI - 2 * TH) * f;
        const tone = Math.round(240 - Math.sin(Math.PI * f) * 70);
        quad([onPage(a, 0, 0), onPage(a, W, 0), onPage(a, W, D), onPage(a, 0, D)], `rgb(${tone},${tone},${tone})`, '#000');
        pageText(a, f < .5 ? n * 2 + 1 : (n + 1) * 2, f >= .5);
      }

      // spine, and the crossed near edges of the boards: the X of the rehal
      line(P(0, 0, zh), P(0, D, zh), '#000');
      line(P(-fx, y1, 0), P(ax, y1, zc + az), '#000', 2);
      line(P(fx, y1, 0), P(-ax, y1, zc + az), '#000', 2);

      const label = `Juz ${Math.min(30, n + 1)} / 30`;
      const readout = st.el.parentElement.querySelector('[data-readout]');
      if (readout && readout.textContent !== label) readout.textContent = label;
    }
  };

  const heroState = { spin: 1, t: 0, moon: null, pop: null, popAt: null };
  const pitchState = { robots: null, ball: null, goal: 0, goals: 0, shake: 0, party: 0, confetti: [], waitForExit: null };
  const planetState = { x: 0, y: 0 };
  const glyphState = { k: 0 };
  const ecgState = { head: 0, rate: 26, shown: 0 };
  const bookState = { pos: 0 };

  /* ---------- pointer, lens, click waves, trail ---------- */
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const LENS_RADIUS = 38;      // CSS px
  const WAVE_SPEED = 900;      // CSS px per second
  const WAVE_LIFE = 1.1;       // seconds
  const TRAIL_LIFE = .3;       // seconds

  const pointer = { x: 0, y: 0, sx: 0, sy: 0, cx: -9999, cy: -9999, inside: false, speed: 0, lastT: 0 };
  const waves = [];
  const trail = [];
  const clicks = [];
  let clickId = 0;
  function movePointer(x, y) {
    const now = performance.now();
    if (pointer.inside && pointer.lastT) {
      const dt = Math.max(1, now - pointer.lastT) / 1000;
      const v = Math.hypot(x - pointer.cx, y - pointer.cy) / dt;
      pointer.speed = Math.max(pointer.speed, Math.min(v, 4000));
    }
    pointer.lastT = now;
    pointer.x = x / innerWidth * 2 - 1;
    pointer.y = y / innerHeight * 2 - 1;
    pointer.cx = x; pointer.cy = y;
    pointer.inside = true;
  }
  window.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') movePointer(e.clientX, e.clientY); }, { passive: true });
  // Touch: the finger acts as the pointer while it is down, including while it scrolls
  // the page (touch events keep coming during a scroll; pointer events are cancelled).
  // The scenes keep reacting for a moment after the finger lifts.
  let touchUp = 0;
  function onTouch(e) {
    const t = e.touches[0];
    if (!t) return;
    clearTimeout(touchUp);
    movePointer(t.clientX, t.clientY);
  }
  window.addEventListener('touchstart', e => { pointer.lastT = 0; onTouch(e); }, { passive: true });
  window.addEventListener('touchmove', onTouch, { passive: true });
  window.addEventListener('touchend', e => {
    if (e.touches.length) return;
    clearTimeout(touchUp);
    touchUp = setTimeout(() => { pointer.inside = false; }, 700);
  }, { passive: true });
  window.addEventListener('pointerdown', e => {
    if (e.target.closest && e.target.closest('a, button')) return;
    if (popMoon(e)) return;
    clicks.push({ x: e.clientX, y: e.clientY, t0: performance.now() / 1000, id: clickId++ });
    if (clicks.length > 8) clicks.shift();
  }, { passive: true });
  // Easter egg: a click on the hero's moon pops it and announces it with a
  // 'moon:pop' event carrying the moon's position on screen.
  function popMoon(e) {
    const H = heroState, hero = instances.find(i => i.scene === 'hero');
    const root = document.documentElement;
    if (!hero || !hero.visible || !H.moon || H.moon.hidden) return false;
    if (root.classList.contains('menu-open') || root.classList.contains('theme-flipping') || document.querySelector('.preloader')) return false;
    const r = hero.canvas.getBoundingClientRect();
    const gx = (e.clientX - r.left) / hero.cell, gy = (e.clientY - r.top) / hero.cell;
    // generous target: the moon plus a few cells around it
    const slack = e.pointerType === 'touch' ? 7 : 3.5;   // fingers get a bigger target
    if (Math.hypot(gx - H.moon.x, gy - H.moon.y) > H.moon.r + slack) return false;
    H.pop = performance.now() / 1000;
    H.popAt = { x: H.moon.x, y: H.moon.y };
    document.dispatchEvent(new CustomEvent('moon:pop', {
      detail: { x: r.left + H.moon.x * hero.cell, y: r.top + H.moon.y * hero.cell }
    }));
    return true;
  }
  document.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') pointer.inside = false; });
  window.addEventListener('blur', () => { pointer.inside = false; });
  window.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') return;
    waves.push({ x: e.clientX, y: e.clientY, t0: performance.now() / 1000 });
    if (waves.length > 3) waves.shift();
  }, { passive: true });

  // Ink trail: a ribbon that thins and fades behind the cursor
  scenes.trail = function (ctx, w, h, t, st) {
    if (trail.length < 2) return 'idle';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], b = trail[i];
      const life = 1 - (st.now - b.t) / TRAIL_LIFE;
      if (life <= 0) continue;
      const speed = Math.min(1, Math.hypot(b.x - a.x, b.y - a.y) / 40);
      ctx.strokeStyle = `rgba(0,0,0,${life * .75})`;
      // 3px when slow, up to 10px when flicked (CSS px), thinning as it fades
      ctx.lineWidth = Math.max(.6, (3 + speed * 7) * life / st.cell);
      ctx.beginPath();
      ctx.moveTo((a.x - st.left) / st.cell, (a.y - st.top) / st.cell);
      ctx.lineTo((b.x - st.left) / st.cell, (b.y - st.top) / st.cell);
      ctx.stroke();
    }
  };

  /* ---------- renderer ---------- */
  // All scenes share ONE hidden WebGL canvas. Each scene is drawn into it and then
  // copied onto its own plain 2D canvas. Phones only allow a handful of WebGL
  // contexts and drop the oldest when there are more, so one per scene broke there.
  const instances = [];
  const coarse = !finePointer;
  const GL = { canvas: document.createElement('canvas'), gl: null, u: {}, tex: null, lost: false };

  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  // (Re)build the program and buffers; called at start and after a lost context comes back
  function buildGL() {
    const gl = GL.gl;
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    ['u_res', 'u_grid', 'u_ink', 'u_lens', 'u_wave'].forEach(n => { GL.u[n] = gl.getUniformLocation(prog, n); });
    GL.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, GL.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.enable(gl.SCISSOR_TEST);
  }

  function setupGL() {
    GL.gl = GL.canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false });
    if (!GL.gl) return false;
    GL.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); GL.lost = true; });
    GL.canvas.addEventListener('webglcontextrestored', () => { GL.lost = false; buildGL(); });
    buildGL();
    return true;
  }

  class Dither {
    constructor(canvas) {
      this.canvas = canvas;
      this.out = canvas.getContext('2d');
      this.cell = parseFloat(canvas.dataset.cell || '6');
      this.scene = canvas.dataset.dither;
      this.lens = finePointer && 'lens' in canvas.dataset;
      this.avoid = canvas.dataset.avoid ? [...document.querySelectorAll(canvas.dataset.avoid)] : [];
      this.fps = parseFloat(canvas.dataset.fps || '0');
      this.touchDpr = parseFloat(canvas.dataset.touchDpr || '1.5');
      this.busy = false;     // a scene sets this while something in it needs every frame
      this.lensR = 0;
      this.idle = false;
      this.visible = false;

      this.src = document.createElement('canvas');
      this.ctx = this.src.getContext('2d', { willReadFrequently: false });

      this.resize();
      new ResizeObserver(() => { this.resize(); if (reduceMotion) this.render(6, 0); }).observe(canvas);
      new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; }, { rootMargin: '10% 0px' }).observe(canvas);
    }

    resize() {
      const r = this.canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      // phones get fewer pixels: the bars are coarse anyway and it saves a lot of memory
      this.dpr = Math.min(window.devicePixelRatio || 1, coarse ? this.touchDpr : 2);
      const w = Math.round(r.width * this.dpr), h = Math.round(r.height * this.dpr);
      if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
      this.cols = Math.max(1, Math.ceil(r.width / this.cell));
      this.rows = Math.max(1, Math.ceil(r.height / this.cell));
      this.src.width = this.cols;
      this.src.height = this.rows;
      this.ink = parseColor(getComputedStyle(this.canvas).color);
    }

    // Erase the picture behind the avoided elements (per text line, softly padded)
    cutOut(r) {
      const { ctx, cell } = this;
      const pad = 1.5;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000';
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 3;
      for (const el of this.avoid) {
        let boxes;
        if (el.matches('a, button')) boxes = [el.getBoundingClientRect()];
        else {
          const range = document.createRange();
          range.selectNodeContents(el);
          boxes = range.getClientRects();
        }
        for (const b of boxes) {
          if (!b.width || !b.height) continue;
          ctx.fillRect((b.left - r.left) / cell - pad, (b.top - r.top) / cell - pad,
                       b.width / cell + pad * 2, b.height / cell + pad * 2);
        }
      }
      ctx.restore();
    }

    setScene(name) { this.scene = name; this.resize(); if (reduceMotion) this.render(6, 0); }

    hovered(r) {
      return pointer.inside && pointer.cx >= r.left && pointer.cx <= r.right && pointer.cy >= r.top && pointer.cy <= r.bottom;
    }

    // a scene with data-fps skips frames, unless something is following the hand
    resting(now) {
      if (!this.fps || now - this.lastNow >= 1 / this.fps - .004 || this.lastNow == null) return false;
      if (this.busy || this.lensR || waves.some(w => now - w.t0 < WAVE_LIFE)) return false;
      return !(this.lens && this.hovered(this.canvas.getBoundingClientRect()));
    }

    render(t, now) {
      const draw = scenes[this.scene];
      this.lastT = t;
      // a canvas that had no size yet has no ink either (reduced motion renders every canvas up front)
      if (!draw || !this.cols || !this.ink || GL.lost) return;
      lightInk = this.ink[0] * .299 + this.ink[1] * .587 + this.ink[2] * .114 > .4;
      const r = this.canvas.getBoundingClientRect();
      const vh = window.innerHeight;
      const st = {
        p: clamp(1 - r.bottom / (vh + r.height), 0, 1),
        mx: pointer.sx, my: pointer.sy,
        now, left: r.left, top: r.top, cell: this.cell, el: this.canvas,
        dt: this.lastNow ? Math.min(.05, now - this.lastNow) : .016,
        inside: this.hovered(r),
        px: (pointer.cx - r.left) / this.cell, py: (pointer.cy - r.top) / this.cell,
        speed: pointer.speed,
        clicks: clicks.filter(c => now - c.t0 < 3 && c.x >= r.left && c.x <= r.right && c.y >= r.top && c.y <= r.bottom)
          .map(c => ({ x: (c.x - r.left) / this.cell, y: (c.y - r.top) / this.cell, age: Math.max(0, now - c.t0), id: c.id }))
      };
      this.lastNow = now;
      // a scene with hold() returning true has nothing new: keep what's on screen
      if (draw.hold && draw.hold()) return;
      const { ctx } = this;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.cols, this.rows);
      const result = draw(ctx, this.cols, this.rows, t, st);
      if (this.avoid.length) this.cutOut(r);
      // nothing to show: clear once and hide the canvas so it costs nothing
      // (matters for the full-screen trail, whose blending is expensive on phones)
      if (result === 'idle') {
        if (!this.idle) { this.out.clearRect(0, 0, this.canvas.width, this.canvas.height); this.canvas.style.visibility = 'hidden'; }
        this.idle = true;
        return;
      }
      if (this.idle) { this.canvas.style.visibility = ''; this.idle = false; }

      // lens eases in while the pointer is over this canvas
      const over = this.lens && !api.suppressLens && !document.documentElement.classList.contains('menu-open') && this.hovered(r);
      this.lensR += ((over ? LENS_RADIUS : 0) - this.lensR) * .18;
      if (this.lensR < .5) this.lensR = 0;
      this.hover = over;

      // newest click wave that is still alive (the plain transition bands don't react to clicks)
      let wave = [0, 0, 0, 0];
      const clickable = this.scene !== 'fade' && this.scene !== 'fadeUp';
      for (let i = clickable ? waves.length - 1 : -1; i >= 0; i--) {
        const age = now - waves[i].t0;
        if (age > WAVE_LIFE) continue;
        wave = [(waves[i].x - r.left) * this.dpr, (waves[i].y - r.top) * this.dpr, age * WAVE_SPEED * this.dpr, 1 - age / WAVE_LIFE];
        break;
      }

      // draw into the bottom-left corner of the shared canvas, growing it if needed
      const W = this.canvas.width, H = this.canvas.height, gl = GL.gl, G = GL.canvas;
      if (G.width < W || G.height < H) { G.width = Math.max(G.width, W); G.height = Math.max(G.height, H); }
      gl.viewport(0, 0, W, H);
      gl.scissor(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindTexture(gl.TEXTURE_2D, GL.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.src);
      gl.uniform2f(GL.u.u_res, W, H);
      gl.uniform2f(GL.u.u_grid, this.cols, this.rows);
      gl.uniform3f(GL.u.u_ink, this.ink[0], this.ink[1], this.ink[2]);
      gl.uniform3f(GL.u.u_lens, (pointer.cx - r.left) * this.dpr, (pointer.cy - r.top) * this.dpr, this.lensR * this.dpr);
      gl.uniform4f(GL.u.u_wave, wave[0], wave[1], wave[2], wave[3]);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // copy the result onto this scene's own canvas
      this.out.clearRect(0, 0, W, H);
      this.out.drawImage(G, 0, G.height - H, W, H, 0, 0, W, H);
    }
  }

  // suppressLens: set by the cursor while it's over a link or button
  // paused: set by a page while something opaque covers the scenes (the trail carries on)
  const api = { init, scenes, lensHover: false, suppressLens: false, paused: false, flipMix: 0, refresh, moonPoint };

  // Where the hero's moon is on screen right now (null while it is popped or hidden)
  function moonPoint() {
    const hero = instances.find(i => i.scene === 'hero'), m = heroState.moon;
    if (!hero || !m || m.hidden) return null;
    const r = hero.canvas.getBoundingClientRect();
    return { x: r.left + m.x * hero.cell, y: r.top + m.y * hero.cell };
  }

  // Re-read every canvas's ink colour and redraw at once (used when the theme flips)
  function refresh() {
    for (const i of instances) {
      i.ink = parseColor(getComputedStyle(i.canvas).color);
      i.idle = false;
      if (i.visible && i.lastT != null) i.render(i.lastT, i.lastNow || 0);
    }
  }

  function init() {
    let ok = false;
    try { ok = setupGL(); } catch (err) { ok = false; }
    document.querySelectorAll('canvas[data-dither]').forEach(c => {
      if (!ok || (c.dataset.dither === 'trail' && reduceMotion)) { c.style.display = 'none'; return; }
      instances.push(c.__dither = new Dither(c));
    });
    if (reduceMotion) { instances.forEach(i => i.render(6, 0)); return; }
    const start = performance.now();
    let lastX = null, lastY = null;
    (function loop(ms) {
      const now = ms / 1000;
      pointer.sx += (pointer.x - pointer.sx) * .05;
      pointer.sy += (pointer.y - pointer.sy) * .05;
      pointer.speed *= .9;
      if (pointer.inside && (pointer.cx !== lastX || pointer.cy !== lastY)) {
        trail.push({ x: pointer.cx, y: pointer.cy, t: now });
        lastX = pointer.cx; lastY = pointer.cy;
      }
      while (trail.length && now - trail[0].t > TRAIL_LIFE) trail.shift();
      const t = (ms - start) / 1000;
      let lensHover = false;
      for (const i of instances) {
        if (!i.visible || (api.paused && i.scene !== 'trail') || i.resting(now)) continue;
        i.render(t, now);
        if (i.hover) lensHover = true;
      }
      api.lensHover = lensHover;
      requestAnimationFrame(loop);
    })(start);
  }

  window.Dither = api;
})();
