// The mountain you climb, in pixel art. Shapes are drawn small, then every pixel snaps to a fixed palette.
// World.p is the climb, in stages: 0 = grass, 1 = garden, 2 = treetops, 3 = mountains, 4 = clouds, 5+ = space.
const World = (() => {
  let c; const cv = document.getElementById("sky"); c = cv.getContext("2d", { willReadFrequently: true });
  const PX = 3;   // size of one art pixel on screen: raise it for a chunkier look
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0, H = 0, U = 0, t = 0, last = 0, pop = 0, shown = 0;
  const w = { p: 0, target: 0, flyerY: 260 };
  const TAU = Math.PI * 2;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { a = hex(a); b = hex(b); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`; };

  const PAL = "8d8a7c5f5f5c9a8f806a60588794a854627ca3b0c464728e7d7a9946466aa9a7b45d5c70d8d6e0e9eef63a3f4b9ad4f0bfe3eedff0dcf0f2cc86c9ee14233bffffff020309050c2a0b2c660b8fa614493a173a7c1b5b451b65961c6fc01f5fb01f7a2c1f7bd62a4e782b21182d6b302d8fd52f9a3533312f3c7f343fd0cf40566f4bb0ee4d30204e61804f9a3c4f9d574fae3a513f665b9bda5c71905fbdf06a4b386f9a356fa54874b8437889a37a2f167a4a257a52bd7f9cc07fae5a86c4568a5a388adcff8d6a4e8d84678e17308f6f9294a6bd9bdb589db8d6a2cc68a5dcf7a685dea8471aa89d7aa8d67ab4651cb5502ab9c7d8b9e0f7c9eefacbd6e6cf7a62d98a25d9a441dfe5eee0246fe02b48e2332de37fb4e59a7ce6f6b8e8453ce98245e9ddc8f08a1df0b03ff2629bf2a3cbf3b52af4566bf6bd97f6eedff7a21bfdf0b4ff7a1fffc628ffd75affd9a8ffe07affe3c4".match(/.{6}/g).map(h => hex("#" + h));
  const SKY = [
    [0, "#67c1ee", "#e6f6b8"], [1, "#5fbdf0", "#fdf0b4"], [2, "#4bb0ee", "#c9eefa"], [3, "#1f7bd6", "#a5dcf7"],
    [3.8, "#1b6596", "#f6bd97"], [4.3, "#2469b8", "#b9e0f7"], [5, "#0b2c66", "#5b9bda"], [5.6, "#050c2a", "#173a7c"], [6.2, "#03040f", "#0a1433"], [9, "#020309", "#080d24"]
  ];
  // screen y of world height u, for a layer with parallax f
  const Y = (u, f = 1) => Math.round((w.flyerY + (w.p - u) * U * f) / PX) * PX;
  const snap = v => Math.round(v / PX) * PX;
  const circle = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const oval = (x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); };
  const path = (pts, close = true) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); if (close) c.closePath(); };
  let moving = false;
  function tile(gap, speed, margin, fn) {
    const off = moving ? t * speed * .5 : 0;
    for (let i = Math.floor((off - margin) / gap); i * gap - off < W + margin; i++) fn(snap(i * gap - off + (rnd(i) - .5) * gap * .5), i);
  }

  function sky() {
    let i = 0; while (i < SKY.length - 2 && w.p > SKY[i + 1][0]) i++;
    const a = SKY[i], b = SKY[i + 1], k = clamp((w.p - a[0]) / (b[0] - a[0]), 0, 1);
    const g = c.createLinearGradient(0, 0, 0, H * .85);
    g.addColorStop(0, mix(a[1], b[1], k)); g.addColorStop(1, mix(a[2], b[2], k));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function glow(x, y, r, col, al) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function space() {
    const a = smooth(4.7, 5.6, w.p); if (!a) return;
    c.globalAlpha = a;
    const dy = (w.p - 5.5) * 60;
    glow(W * .55, H * .3 + dy, Math.max(W, H) * .5, "60,130,220", .42);
    glow(W * .15, H * .45 + dy, H * .34, "170,92,54", .3);
    glow(W * .9, H * .12 + dy, H * .3, "120,90,190", .25);
    for (let i = 0; i < 230; i++) {
      const x = (rnd(i) * (W + 40) - t * (2 + rnd(i + 9) * 4)) % (W + 40), X = x < 0 ? x + W + 40 : x;
      const y = (rnd(i + 500) * H + dy * (1 + rnd(i))) % H, r = .4 + rnd(i + 77) ** 5 * 2.6;
      c.globalAlpha = a * (.55 + .45 * Math.sin(t * 1.4 + i));
      c.fillStyle = ["#fff", "#cfe4ff", "#ffd9a8", "#fff"][i % 4]; const sx = snap(X), sy = snap(y); c.fillRect(sx, sy, PX, PX);
      if (r > 1.7) { c.fillRect(sx - PX, sy, PX * 3, PX); c.fillRect(sx, sy - PX, PX, PX * 3); }
    }
    c.globalAlpha = 1;
  }
  function sun() {
    const a = 1 - smooth(3.3, 4, w.p); if (a <= 0) return;
    glow(W * .82, H * .1, H * .34, "255,244,190", .7 * a);
  }
  function moon() {
    const y = Y(6.9, .8); if (y < -90) return;
    glow(W * .8, y, 130, "210,225,255", .3);
    c.fillStyle = "#e6e9f2"; circle(W * .8, y, 44);
    c.fillStyle = "#c6cbdb"; circle(W * .8 - 14, y - 10, 10); circle(W * .8 + 13, y + 12, 13); circle(W * .8 + 14, y - 18, 6);
  }
  function earth() {
    const a = smooth(4.9, 5.5, w.p); if (!a) return;
    const R = Math.max(W, 700) * 1.5, top = w.flyerY + U * .42 - smooth(5, 6, w.p) * U * .2 + Math.max(0, w.p - 6) * U * .1, cy = top + R;
    c.globalAlpha = a;
    const g = c.createRadialGradient(W / 2, cy, R * .96, W / 2, cy, R * 1.06);
    g.addColorStop(0, "rgba(110,200,255,.95)"); g.addColorStop(.42, "rgba(90,180,255,.55)"); g.addColorStop(1, "rgba(60,130,255,0)");
    c.fillStyle = g; circle(W / 2, cy, R * 1.06);
    c.fillStyle = "#1c6fc0"; circle(W / 2, cy, R);
    c.save(); c.beginPath(); c.arc(W / 2, cy, R, 0, TAU); c.clip();
    tile(260, 7, 260, (x, i) => {
      c.fillStyle = i % 2 ? "#4f9d57" : "#7fae5a"; oval(x, top + 100 + rnd(i) * 90, 80 + rnd(i + 2) * 60, 24 + rnd(i + 3) * 22, .2);
      c.fillStyle = "rgba(255,255,255,.75)"; oval(x + 70, top + 60 + rnd(i + 5) * 90, 80, 7, -.1); oval(x + 110, top + 74 + rnd(i + 5) * 90, 60, 5, -.1);
    });
    c.restore(); c.globalAlpha = 1;
  }

  function mountains() {
    const a = smooth(2.45, 3.05, w.p), rise0 = (1 - a) * H; if (!a || w.p > 5.4) return;
    c.globalAlpha = a;
    const warm = smooth(3.3, 3.8, w.p) * (1 - smooth(4.1, 4.6, w.p));
    const range = (f, gap, speed, peak, rise, dark, light, snow) => {
      const base = H * 3;
      tile(gap, speed, gap * 1.4, (x, i) => {
        const top = Y(peak - rnd(i + 3) * rise, f) + rise0 * .5, hw = gap * (.95 + rnd(i + 1) * .3), h = gap * 1.5;
        if (top > H) return;
        const L = k => x - hw * k, R = k => x + hw * k, y = k => top + h * k;
        c.fillStyle = dark; path([x, top, R(.18), y(.16), R(.3), y(.22), R(.55), y(.55), R(1), y(1), R(1), base, L(1), base, L(1), y(1), L(.6), y(.5), L(.34), y(.31), L(.22), y(.15)]); c.fill();
        c.fillStyle = light; path([x, top, x + hw * .05, y(.22), x - hw * .08, y(.42), x + hw * .04, y(.7), L(.1), y(1), L(.1), base, L(1), base, L(1), y(1), L(.6), y(.5), L(.34), y(.31), L(.22), y(.15)]); c.fill();
        c.fillStyle = snow; path([x, top, R(.18), y(.16), R(.12), y(.15), R(.08), y(.23), R(.02), y(.15), L(.04), y(.27), L(.1), y(.17), L(.16), y(.23), L(.22), y(.15)]); c.fill();
        path([L(.46), y(.46), L(.42), y(.42), L(.4), y(.62), L(.45), y(.74)]); c.fill();
      });
    };
    range(.5, 190, 5, 4.1, .4, mix("#7f9cc0", "#8f6f92", warm), mix("#9db8d6", "#e59a7c", warm), mix("#eef6ff", "#ffd9bb", warm));
    range(.68, 290, 9, 3.75, .5, mix("#4e6180", "#513f66", warm), mix("#7889a3", "#cf7a62", warm), mix("#ffffff", "#ffe3c4", warm));
    // glacier lake with a conifer shore, as at Moraine Lake
    c.globalAlpha = 1; const ly = Y(2.82, .85) + rise0;
    if (ly < H + 60) {
      c.fillStyle = "#1d5a48"; path([0, ly + 4, W, ly - 26, W, ly + 20, 0, ly + 20]); c.fill();
      tile(26, 16, 30, (x, i) => conifer(x, ly + 6, 34 + rnd(i) * 34, "#1d5a48"));
      const g = c.createLinearGradient(0, ly, 0, ly + U * .4); g.addColorStop(0, "#3fd0cf"); g.addColorStop(1, "#0b8fa6");
      c.fillStyle = g; c.fillRect(0, ly, W, H - ly + 10);
      c.fillStyle = "rgba(255,255,255,.35)"; tile(120, 18, 120, (x, i) => c.fillRect(x, ly + 14 + rnd(i) * U * .25, 40 + rnd(i + 1) * 50, 2));
      const sy = ly + U * .26;
      c.fillStyle = "#14493a"; c.fillRect(0, sy + 8, W, H);
      tile(44, 30, 60, (x, i) => conifer(x, sy + 24, 80 + rnd(i) * 80, i % 2 ? "#14493a" : "#1b5b45"));
    }
    c.globalAlpha = 1;
  }
  function conifer(x, y, h, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(x, y - h);
    for (let k = 1; k <= 4; k++) { const q = y - h + h * k / 4, b = h * .07 * k; c.lineTo(x + b, q); if (k < 4) c.lineTo(x + b * .5, q - 1); }
    for (let k = 4; k >= 1; k--) { const q = y - h + h * k / 4, b = h * .07 * k; c.lineTo(x - b * (k < 4 ? .5 : 1), q - (k < 4 ? 1 : 0)); c.lineTo(x - b, q); }
    c.closePath(); c.fill();
  }
  function cloud(x, y, s, al) {
    c.globalAlpha = al;
    c.fillStyle = "#cfe3f5"; oval(x, y + 9 * s, 78 * s, 17 * s);
    c.fillStyle = "#fff"; oval(x, y, 76 * s, 18 * s); circle(x - 30 * s, y - 13 * s, 23 * s); circle(x + 4 * s, y - 25 * s, 31 * s); circle(x + 36 * s, y - 11 * s, 21 * s);
    c.globalAlpha = 1;
  }
  function clouds(front) {
    if (w.p < 1.2 || w.p > 6.2) return;
    [[2.75, .5, .5], [3.3, .6, .6], [3.95, .8, .8], [4.3, 1, 1.2], [4.7, .85, .9]].forEach(([u, f, s], n) => {
      if ((n % 3 === 0) !== front) return;
      tile(330, 14 + f * 42, 160, (x, i) => { const y = Y(u + rnd(i + n * 40) * .34, f); if (y > -90 && y < H + 90) cloud(x, y, s * (.7 + rnd(i + n) * .6), 1); });
    });
    if (front) return;
    const a = smooth(3.95, 4.35, w.p), y = Y(4.2, .95) + (1 - a) * H; if (!a || y > H + 60) return;   // the sea of cloud the plane flies over
    c.fillStyle = "#dcebf9"; tile(90, 34, 120, (x, i) => circle(x, y + 30, 54 + rnd(i) * 34)); c.fillRect(0, y + 40, W, H);
    c.fillStyle = "#fff"; tile(110, 52, 120, (x, i) => circle(x, y + 74, 58 + rnd(i + 4) * 30)); c.fillRect(0, y + 84, W, H);
    c.globalAlpha = 1;
  }

  function trees(near) {
    const f = near ? 1 : .86, g = Y(-.2, f); if (Y(3.3, f) > H) return;
    tile(near ? 340 : 165, near ? 46 : 26, 260, (x, i) => {
      const s = i + (near ? 0 : 900), tall = U * f * (2.35 + rnd(s) * .55), top = g - tall, tw = near ? 21 : 10;
      const bark = near ? "#6a4b38" : "#8d8467", lit = near ? "#8d6a4e" : "#a89d7a";
      if (top < H) {
        c.fillStyle = bark; path([x - tw, g + 10, x - tw * .45, top + U * .3, x + tw * .45, top + U * .3, x + tw, g + 10]); c.fill();
        c.fillStyle = lit; path([x - tw, g + 10, x - tw * .45, top + U * .3, x - tw * .1, top + U * .3, x - tw * .3, g + 10]); c.fill();
        if (near) { c.fillStyle = "#6f9a35"; path([x - tw * 1.8, g + 10, x - tw * .8, g - U * .35, x - tw * .35, g - U * .2, x - tw * .1, g + 10]); c.fill(); }
        c.strokeStyle = bark; c.lineWidth = tw * .4; c.lineCap = "round";
        for (let k = 0; k < 5; k++) { const d = k % 2 ? 1 : -1, by = top + U * (.95 - k * .13), L = (near ? 120 : 60) * (.7 + rnd(s + k) * .5); c.beginPath(); c.moveTo(x, by); c.quadraticCurveTo(x + d * L * .5, by - 12, x + d * L, by - 48); c.stroke(); }
      }
      // autumn now and then, like the old beech wood
      const pal = near ? (Math.abs(i) % 3 === 1 ? ["#b4651c", "#d98a25", "#f0b03f"] : ["#2d6b30", "#458f36", "#74b843"]) : ["#6fa548", "#86b955", "#a2cc68"];
      const sc = near ? 1 : .6;
      if (top < H + 60) { c.fillStyle = pal[0]; oval(x, top + U * .4, 104 * sc, U * .3); oval(x - 52 * sc, top + U * .5, 78 * sc, U * .17); oval(x + 56 * sc, top + U * .46, 80 * sc, U * .18); }
      for (let k = 0; k < 38; k++) {
        const ring = k / 38, a = rnd(s * 3 + k) * TAU, sway = calm ? 0 : Math.sin(t * .9 + k + i) * 2.5;
        const cx = x + Math.cos(a) * 112 * sc * (.35 + rnd(k + s) * .75) + sway, cy = top + U * .38 + Math.sin(a) * U * .33 - ring * U * .05;
        if (cy > -80 && cy < H + 80) { c.fillStyle = pal[k < 12 ? 0 : k < 26 ? 1 : 2]; const r = (48 - ring * 28) * sc; circle(cx, cy, r); circle(cx + r * .8, cy + r * .3, r * .6); }
      }
    });
  }

  function hills() {
    const y = Y(-.02, .55); if (y > H + 40) return;
    c.fillStyle = "#a8d67a"; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, y - 44 + Math.sin(x / 150) * 22); c.lineTo(W, H); c.fill();
    c.fillStyle = "#86c456"; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) c.lineTo(x, y + Math.sin(x / 110 + 2) * 16); c.lineTo(W, H); c.fill();
  }
  function flower(x, g, h, i) {
    const sw = calm ? 0 : Math.sin(t * 1.3 + i) * 7, top = g - h, hx = x + sw;
    c.strokeStyle = "#3c7f34"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(x, g); c.quadraticCurveTo(x, g - h * .5, hx, top); c.stroke();
    c.fillStyle = "#4f9a3c"; oval(x + 13, g - h * .42, 17, 5, -.5); oval(x - 13, g - h * .3, 17, 5, .5); oval(x + 11, g - h * .62, 13, 4, -.5);
    const kind = ((i % 5) + 5) % 5;
    if (kind < 2) {                                   // coneflower
      for (let k = 0; k < 9; k++) { const a = .05 * Math.PI + k / 8 * Math.PI * .9; c.fillStyle = k % 2 ? "#f2a3cb" : "#e37fb4"; oval(hx + Math.cos(a) * 25, top + 5 + Math.sin(a) * 13, 18, 6, a * .72 + (Math.cos(a) < 0 ? Math.PI * .28 : 0)); }
      c.fillStyle = "#a8471a"; oval(hx, top - 1, 16, 13); c.fillStyle = "#e57c23"; for (let k = 0; k < 9; k++) circle(hx - 11 + (k % 5) * 5.5, top - 7 + Math.floor(k / 5) * 6, 2);
    } else if (kind < 4) {                            // agastache and salvia spikes
      const col = kind === 2 ? ["#e0246f", "#f2629b"] : ["#7a52bd", "#a685de"];
      for (let k = 0; k < 24; k++) { c.fillStyle = col[k % 2]; const q = k / 24; oval(hx + ((k % 3) - 1) * (5 + q * 6), top - 12 + k * 4.6, 7, 4.6, (k % 3 - 1) * .6); }
    } else {                                          // bee balm
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; c.fillStyle = k % 2 ? "#e02b48" : "#f4566b"; oval(hx + Math.cos(a) * 15, top + Math.sin(a) * 10, 12, 4, a); }
      c.fillStyle = "#8e1730"; circle(hx, top, 6);
    }
  }
  function garden() {
    const g = Y(-.2); if (Y(1.5) > H + 40) return;
    const b = Y(.93, .97);
    c.fillStyle = "#5d9f45"; tile(80, 40, 110, (x, i) => circle(x, b + 40 + rnd(i) * 50, 62 + rnd(i + 3) * 30)); 
    c.fillStyle = "#79b552"; tile(58, 40, 80, (x, i) => circle(x, b + 70 + rnd(i + 2) * 70, 34 + rnd(i + 6) * 20));
    const gg = c.createLinearGradient(0, b + 60, 0, b + U * .8); gg.addColorStop(0, "#5d9f45"); gg.addColorStop(1, "rgba(93,159,69,0)"); c.fillStyle = gg; c.fillRect(0, b + 90, W, U * .75);
    tile(50, 62, 60, (x, i) => flower(x, g + 10, U * (.72 + rnd(i + 8) * .72), i));
  }
  function grass(front) {
    const g = Y(-.2, front ? 1.12 : 1) + (front ? 34 : 0), h = U * (front ? .2 : .3); if (g - h * 1.5 > H) return;
    const cols = front ? ["#1f7a2c", "#2f9a35", "#57bb3d"] : ["#4fae3a", "#74c747", "#9bdb58"];
    c.fillStyle = cols[0]; c.fillRect(0, g - h * .2, W, H + 400);
    tile(front ? 11 : 9, front ? 96 : 62, 30, (x, i) => {
      const bh = h * (.5 + rnd(i + 20) * .85), b = (rnd(i + 5) - .5) * 34 + (calm ? 0 : Math.sin(t * 1.6 + i * .35) * 7), wd = front ? 6.5 : 4.5;
      c.fillStyle = cols[((i % 3) + 3) % 3]; c.beginPath(); c.moveTo(x - wd, g); c.quadraticCurveTo(x - wd * .4, g - bh * .6, x + b, g - bh); c.quadraticCurveTo(x + wd, g - bh * .5, x + wd, g); c.fill();
    });
  }
  function extras() {
    let y = Y(4.12, .95), x = W * .16 + Math.sin(t * .2) * 12;
    if (y > -80 && y < H + 80) {                       // hot air balloon
      const s = ["#e8453c", "#ffcb2e", "#2d8fd5", "#ffcb2e", "#e8453c"]; c.save(); c.beginPath(); c.arc(x, y, 28, Math.PI * .85, Math.PI * .15); c.lineTo(x + 8, y + 37); c.lineTo(x - 8, y + 37); c.closePath(); c.clip();
      s.forEach((k, n) => { c.fillStyle = k; c.fillRect(x - 30 + n * 12, y - 32, 12.5, 72); }); c.restore();
      c.fillStyle = "#7a4a25"; c.fillRect(x - 6, y + 43, 12, 9); c.strokeStyle = "#7a4a25"; c.lineWidth = 2; path([x - 6, y + 43, x - 8, y + 36, x + 8, y + 36, x + 6, y + 43], false); c.stroke();
    }
    y = Y(5.15, .9); x = W * .86;
    if (y > -80 && y < H + 120) { c.strokeStyle = "#f3f6fb"; c.lineWidth = 3; path([x, y + 24, x, y + 70], false); c.stroke(); c.fillStyle = "#f3f6fb"; oval(x, y, 21, 25); c.fillStyle = "#cbd6e6"; oval(x + 7, y + 4, 10, 17); c.fillStyle = "#e8453c"; c.fillRect(x - 5, y + 68, 10, 9); }
    const m = smooth(5.1, 5.3, w.p) * (1 - smooth(5.8, 6, w.p));
    if (m) for (let k = 0; k < 3; k++) {               // meteors burn up in the mesosphere
      const q = (t * .35 + k * .37) % 1, mx = W * (1.1 - q * 1.2) + k * 40, my = H * (.02 + k * .09) + q * H * .32, g = c.createLinearGradient(mx, my, mx + 80, my - 34);
      g.addColorStop(0, `rgba(255,214,130,${m})`); g.addColorStop(1, "rgba(255,120,40,0)"); c.strokeStyle = g; c.lineWidth = 4; path([mx, my, mx + 80, my - 34], false); c.stroke();
    }
    y = Y(6.28, .9); x = W * .24 + Math.sin(t * .15) * 16;
    if (y > -60 && y < H + 60) {                       // space station
      c.fillStyle = "#d9a441"; [-52, -34, 24, 42].forEach(d => c.fillRect(x + d, y - 22, 12, 44)); c.fillStyle = "#dfe5ee"; c.fillRect(x - 54, y - 2, 110, 4); c.fillRect(x - 15, y - 7, 32, 14); c.fillRect(x - 4, y - 18, 9, 36);
    }
  }

  // ---- the six neighbours you meet on the way up, each drawn facing right around (0,0)
  const eye = (x, y, r = 4) => { c.fillStyle = "#14233b"; circle(x, y, r * .85); };
  const FLY = [
    function bee() {
      const f = Math.sin(t * 55) * .35;
      c.fillStyle = "rgba(225,243,255,.88)"; c.strokeStyle = "rgba(80,130,170,.6)"; c.lineWidth = 1.5;
      for (const a of [-.45, .25]) { c.save(); c.translate(-2, -17); c.rotate(a + f); c.beginPath(); c.ellipse(0, -20, 12, 23, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
      c.fillStyle = "#2b2118"; path([-35, -4, -47, 1, -35, 7]); c.fill();
      c.save(); c.beginPath(); c.ellipse(-5, 0, 34, 23, 0, 0, TAU); c.clip(); c.fillStyle = "#ffc628"; c.fillRect(-40, -24, 72, 48); c.fillStyle = "#2b2118"; c.fillRect(-29, -24, 10, 48); c.fillRect(-10, -24, 10, 48); c.fillStyle = "rgba(190,100,0,.25)"; oval(-5, 21, 38, 12); c.restore();
      c.fillStyle = "#ffd75a"; circle(25, -4, 18); c.strokeStyle = "#2b2118"; c.lineWidth = 2.5; c.lineCap = "round";
      c.beginPath(); c.moveTo(25, -20); c.quadraticCurveTo(28, -34, 37, -33); c.moveTo(31, -19); c.quadraticCurveTo(37, -29, 46, -26); c.stroke(); c.fillStyle = "#2b2118"; circle(38, -33, 3); circle(47, -26, 3);
      eye(31, -7, 5);
    },
    function chicken() {
      const f = Math.sin(t * 22);
      c.fillStyle = "#e9ddc8"; path([-26, -4, -54, -30, -44, -8, -58, -10, -42, 8, -24, 12]); c.fill();
      c.strokeStyle = "#f08a1d"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(-8, 24); c.lineTo(-18, 39 + f * 2); c.lineTo(-27, 38); c.moveTo(6, 24); c.lineTo(0, 40 - f * 2); c.lineTo(-9, 40); c.stroke();
      c.fillStyle = "#fff"; oval(-5, 4, 35, 26); path([8, -10, 16, -34, 38, -32, 34, 6, 16, 22]); c.fill(); circle(27, -29, 15);
      c.fillStyle = "#e2332d"; circle(18, -44, 6); circle(26, -48, 7); circle(34, -43, 6); oval(36, -14, 5, 8);
      c.fillStyle = "#f7a21b"; path([40, -33, 56, -27, 40, -21]); c.fill(); eye(31, -31, 4);
      c.save(); c.translate(-6, 0); c.rotate(f * .6 - .25); c.fillStyle = "#e9ddc8"; oval(-13, -6, 25, 13, .5); c.fillStyle = "#f6eedf"; oval(-11, -9, 20, 8, .5); c.restore();
    },
    function songbird() {
      const f = Math.sin(t * 15);
      c.fillStyle = "#1f5fb0"; path([-24, 0, -62, -10, -58, 2, -62, 12, -22, 12]); c.fill();
      c.fillStyle = "#2f80d8"; oval(0, 2, 34, 22, -.1); circle(25, -12, 18);
      c.fillStyle = "#e98245"; oval(12, 9, 22, 14, -.35); c.fillStyle = "#fff"; oval(-8, 18, 16, 6, .1);
      c.fillStyle = "#33312f"; path([41, -15, 56, -9, 41, -5]); c.fill(); eye(30, -15, 4.5);
      c.save(); c.translate(-2, -4); c.scale(1, f); c.fillStyle = "#1f5fb0"; path([13, 0, -8, -50, -34, -42, -26, 2]); c.fill(); c.fillStyle = "#57a1ec"; path([11, 0, -6, -32, -20, -28, -18, 0]); c.fill(); c.restore();
    },
    function hawk() {
      const f = Math.sin(t * 2.6) * .16;
      c.save(); c.rotate(-.06); c.fillStyle = "#b5502a"; path([-28, -4, -64, -16, -68, 0, -62, 15, -26, 8]); c.fill(); c.strokeStyle = "#7a2f16"; c.lineWidth = 3; path([-59, -14, -62, 0, -57, 13], false); c.stroke();
      const wing = (s, col, tip) => { c.save(); c.translate(0, -2); c.rotate(s * f); c.scale(1, s); c.fillStyle = tip; path([16, 0, 8, -44, -8, -82, -18, -76, -22, -84, -30, -72, -36, -76, -38, -58, -32, -28, -24, 0]); c.fill(); c.fillStyle = col; path([16, 0, 8, -42, -5, -66, -22, -56, -24, -26, -20, 0]); c.fill(); c.restore(); };
      wing(-.62, "#8a5a38", "#4d3020"); c.fillStyle = "#7b4e30"; oval(0, 0, 36, 15); c.fillStyle = "#f1dfc2"; oval(8, 6, 24, 8); wing(1, "#9a6a43", "#5a3a26");
      c.fillStyle = "#7b4e30"; circle(35, -5, 13); c.fillStyle = "#f3b52a"; circle(45, -5, 4); c.fillStyle = "#2c2723"; c.beginPath(); c.moveTo(46, -9); c.quadraticCurveTo(60, -6, 55, 6); c.quadraticCurveTo(52, 0, 45, 0); c.fill();
      eye(38, -8, 3.6); c.strokeStyle = "#3b2415"; c.lineWidth = 3; path([32, -14, 43, -10], false); c.stroke(); c.restore();
    },
    function plane() {
      c.save(); c.rotate(-.1); 
      c.fillStyle = "#b9c7d8"; path([4, -6, -18, -36, -30, -36, -18, -5]); c.fill();
      c.fillStyle = "#e2336f"; path([-44, -6, -66, -42, -50, -42, -24, -10]); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.moveTo(-66, -8); c.lineTo(34, -15); c.quadraticCurveTo(66, -12, 70, 2); c.quadraticCurveTo(62, 14, 32, 15); c.lineTo(-30, 13); c.closePath(); c.fill();
      c.fillStyle = "#e2336f"; path([-52, 1, 69, 0, 66, 6, -40, 8]); c.fill(); c.fillStyle = "#2a4e78"; for (let k = 0; k < 8; k++) circle(-32 + k * 10, -5, 2.6); path([50, -10, 62, -7, 65, -2, 51, -3]); c.fill();
      c.fillStyle = "#94a6bd"; path([14, 6, -30, 42, -44, 42, -20, 6]); c.fill(); c.fillStyle = "#5c7190"; c.beginPath(); c.roundRect(-16, 19, 25, 11, 5); c.fill(); c.restore();
    },
    function rocket() {
      c.save(); c.rotate(.5); const f = 1 + Math.sin(t * 40) * .16;
      c.fillStyle = "#ff7a1f"; c.beginPath(); c.moveTo(-14, 38); c.quadraticCurveTo(-18, 66, 0, 98 * f); c.quadraticCurveTo(18, 66, 14, 38); c.fill();
      c.fillStyle = "#ffe07a"; c.beginPath(); c.moveTo(-8, 38); c.quadraticCurveTo(-9, 56, 0, 72 * f); c.quadraticCurveTo(9, 56, 8, 38); c.fill();
      c.fillStyle = "#e2332d"; path([-15, 8, -36, 36, -33, 48, -12, 34]); c.fill(); path([15, 8, 36, 36, 33, 48, 12, 34]); c.fill();
      c.fillStyle = "#f4f7fb"; c.beginPath(); c.moveTo(0, -62); c.bezierCurveTo(27, -36, 25, 10, 14, 39); c.lineTo(-14, 39); c.bezierCurveTo(-25, 10, -27, -36, 0, -62); c.fill();
      c.save(); c.clip(); c.fillStyle = "#ccd6e4"; c.fillRect(8, -60, 30, 110); c.fillStyle = "#e2332d"; c.fillRect(-30, -70, 60, 34); c.fillRect(-30, 25, 60, 7); c.restore();
      c.fillStyle = "#40566f"; circle(0, -14, 12); c.fillStyle = "#8adcff"; circle(0, -14, 8.5); c.fillStyle = "#fff"; circle(-3, -17, 2.6); c.fillStyle = "#54657c"; c.fillRect(-10, 38, 20, 6); c.restore();
    }
  ];

  // ---- the mountain: one tall crag, a ledge every 0.2 stages (20 points), summit flag at the top
  const STEP = .2, TOP = 7.6; w.top = TOP;
  const ROCK = [[0, "#8d8a7c", "#5f5f5c"], [2, "#9a8f80", "#6a6058"], [3.2, "#8794a8", "#54627c"], [4.3, "#a3b0c4", "#64728e"], [5.3, "#7d7a99", "#46466a"], [6.6, "#a9a7b4", "#5d5c70"], [9, "#a9a7b4", "#5d5c70"]];
  const rock = (u, n) => { let i = 0; while (i < ROCK.length - 2 && u > ROCK[i + 1][0]) i++; const a = ROCK[i], b = ROCK[i + 1]; return mix(a[n], b[n], clamp((u - a[0]) / (b[0] - a[0]), 0, 1)); };
  const foot = () => 35 * w.scale, span = () => Math.min(W, 560), mid = () => W / 2 + span() * .07;
  const half = u => span() * (.48 - .038 * Math.max(0, u)) * (u > TOP - .25 ? clamp((TOP + .02 - u) / .27, 0, 1) * .6 + .4 : 1);
  const ledgeX = k => k * STEP > TOP - .01 ? mid() : mid() + (k % 2 ? 1 : -1) * Math.min(span() * .27, half(k * STEP) * (.5 + rnd(k + 40) * .2));
  const ledgeY = k => Y(k * STEP) + snap(foot());
  function crag() {
    const row = PX * 2, peak = ledgeY(Math.round(TOP / STEP));
    for (let y = Math.max(-row, snap(peak)); y < H; y += row) {
      const u = w.p - (y - foot() - w.flyerY) / U; if (u < -.3) break;
      const n = Math.floor(u * 46), big = Math.floor(u * 9), hw = half(u);
      const l = snap(mid() - hw - rnd(big) * 22 - rnd(n) * 9), e = snap(mid() + hw + rnd(big + 70) * 22 + rnd(n + 300) * 9), m = snap(mid() + hw * .22 + Math.sin(u * 7) * hw * .22 + rnd(n + 90) * 9);
      c.fillStyle = rock(u, 1); c.fillRect(l, y, m - l, row); c.fillStyle = rock(u, 2); c.fillRect(m, y, e - m, row);
      c.fillStyle = "rgba(255,255,255,.3)"; c.fillRect(l, y, PX * 2, row);
    }
    // facets, cracks and snow, each fixed to its own height
    for (let i = Math.max(0, Math.floor((w.p - 1.1) * 22)); i < (w.p + 1.1) * 22; i++) {
      const u = i / 22; if (u > TOP - .2) break;
      const hw = half(u), x = snap(mid() + (rnd(i + 11) * 1.7 - .85) * hw), y = Y(u) + snap(foot()), z = 12 + rnd(i + 31) * 26; if (y < -60 || y > H + 60) continue;
      const snow = u > 2.9 && u < 5.2 && rnd(i + 8) < .45;
      c.fillStyle = snow ? "#e9eef6" : rnd(i + 5) < .5 ? "rgba(255,255,255,.2)" : "rgba(20,35,59,.24)";
      path(snow ? [x - z, y, x + z * .8, y - 5, x + z * .4, y + 8, x - z * .1, y + z * .5, x - z * .5, y + 8] : [x, y - z, x + z * .6, y + z * .3, x - z * .5, y + z * .6]); c.fill();
      if (u < 2.2 && rnd(i + 60) < .28) { c.fillStyle = "#57bb3d"; for (let k = -2; k < 3; k++) c.fillRect(x + k * 6, y - 6 + Math.abs(k) * 3, PX, 12); }
    }
  }
  function ledges() {
    const last = Math.round(TOP / STEP);
    for (let k = Math.max(0, Math.floor((w.p - 1.2) / STEP)); k <= Math.min(last, (w.p + 1.2) / STEP); k++) {
      const x = snap(ledgeX(k)), y = ledgeY(k), u = k * STEP, b = 50 + rnd(k) * 12; if (y < -40 || y > H + 60) continue;
      const turf = u < 3 ? ["#74c747", "#2f9a35"] : u < 5 ? ["#ffffff", "#cfe3f5"] : ["#d8d6e0", "#a9a7b4"];
      c.fillStyle = "rgba(20,35,59,.35)"; path([x - b * .8, y + 14, x + b * .9, y + 14, x + b * .3, y + 50, x - b * .3, y + 42]); c.fill();
      c.fillStyle = rock(u, 2); path([x - b, y + 3, x + b, y + 3, x + b * .72, y + 21, x + b * .2, y + 29, x - b * .5, y + 23]); c.fill();
      c.fillStyle = rock(u, 1); path([x - b, y + 3, x + b * .3, y + 3, x + b * .1, y + 16, x - b * .55, y + 18]); c.fill();
      c.fillStyle = turf[1]; c.fillRect(snap(x - b), y + 3, snap(b * 2), 6); c.fillStyle = turf[0]; c.fillRect(snap(x - b), y, snap(b * 2), 6);
      for (let j = 0; j < 7; j++) { c.fillStyle = turf[j % 2]; c.fillRect(snap(x - b + rnd(k * 9 + j) * b * 1.9), y + 6, 6, 3 + Math.round(rnd(j + k) * 2) * 3); }
      if (k === last) { c.fillStyle = "#e9eef6"; c.fillRect(x + 36, y - 78, 3, 78); const f = calm ? 0 : Math.round(Math.sin(t * 5)) * 3; c.fillStyle = "#cf1f6b"; path([x + 39, y - 78, x + 78, y - 66 + f, x + 39, y - 51]); c.fill(); }
    }
  }

  // the goat, facing right with its hooves at y = 35. q is 0 standing, up to 1 mid-hop
  function goat(q, helmet) {
    const leg = (x, reach, col) => { c.strokeStyle = col; c.lineWidth = 8; c.lineCap = "butt"; path([x, 8, x + reach * q * .4, 22 - q * 4, x + reach * q, 33 - q * 8], false); c.stroke(); c.fillStyle = "#3a3f4b"; c.fillRect(x + reach * q - 5, 29 - q * 8, 10, 6); };
    leg(-17, -20, "#c3ccd9"); leg(19, 20, "#c3ccd9");
    c.fillStyle = "#e9eef6"; path([-33, -10, -43, -19, -40, -5, -32, 0]); c.fill();
    oval(-5, -3, 31, 18); path([8, -16, 22, -34, 39, -22, 28, 6, 12, 12]); c.fill();
    leg(-25, -26, "#e9eef6"); leg(12, 26, "#e9eef6");
    c.fillStyle = "#c3ccd9"; path([-32, 6, 20, 6, 15, 19, 9, 12, 3, 21, -4, 13, -10, 21, -17, 13, -24, 19]); c.fill();
    c.fillStyle = "#fff"; oval(-8, -11, 23, 8); path([10, -14, 21, -31, 27, -26, 20, -4]); c.fill();
    c.strokeStyle = "#3a3f4b"; c.lineWidth = 5; c.beginPath(); c.moveTo(27, -33); c.quadraticCurveTo(27, -49, 13, -55); c.stroke();
    c.fillStyle = "#fff"; oval(36, -25, 15, 10, .4); c.fillStyle = "#c3ccd9"; oval(20, -31, 8, 4, .5);
    c.fillStyle = "#8d8a9c"; oval(47, -19, 5, 5); c.fillStyle = "#fff"; path([33, -17, 44, -14, 38, 3]); c.fill();
    c.fillStyle = "#14233b"; if (Math.sin(t * .9) < .992) c.fillRect(33, -30, 5, 6);
    if (helmet) { c.strokeStyle = "#8adcff"; c.lineWidth = 4; c.beginPath(); c.arc(31, -29, 31, 0, TAU); c.stroke(); c.fillStyle = "#fff"; c.fillRect(44, -50, 5, 9); c.fillStyle = "#e2332d"; c.fillRect(14, -4, 27, 6); }
  }

  let from = 0, to = 0, q = 0, rest = 0, side = 1, guests = [];
  function climber() {
    const st = clamp(Math.floor(w.p + .001), 0, 5);
    if (st !== shown) { const up = st > shown; shown = st; if (up) { pop = 1; guests.push([st, t]); } }
    guests = guests.filter(visitor);
    const hop = Math.sin(q * Math.PI), x = ledgeX(from) + (ledgeX(to) - ledgeX(from)) * q, y = w.flyerY - hop * (calm ? 20 : 62) * w.scale;
    if (pop > 0) { c.strokeStyle = `rgba(255,255,255,${pop})`; c.lineWidth = 7 * pop; c.beginPath(); c.arc(x, y, 50 + (1 - pop) * 95, 0, TAU); c.stroke(); }
    if (rest > 0 && from) { c.fillStyle = "#e9eef6"; for (let k = 0; k < 4; k++) c.fillRect(snap(x + (k - 1.5) * (22 + (1 - rest / .1) * 14)), snap(w.flyerY + foot() - 6 - (k % 3) * 4), 6, 6); }
    sprite(() => goat(hop, st === 5), x, y, w.scale, (q ? -.28 * Math.cos(q * Math.PI) : 0) * side, side);
  }
  // whoever else lives at this height passes by once; false when they have left the screen
  function visitor([st, born]) {
    const s = st === 0 ? .42 : .55, x = (t - born) * [95, 95, 125, 115, 170, 150][st] - 70, y = w.flyerY - 74 * w.scale + Math.sin(t * 1.7) * 12 - (st === 5 ? x * .12 : 0);
    if (st === 4) { c.fillStyle = "#fff"; for (let k = 0; k < 9; k++) c.fillRect(snap(x - 38 - k * 14), snap(y + 6 + k), 9, PX); }
    sprite(FLY[st], x, y, s, 0, 1); return x < W + 190;
  }
  w.scale = 1;
  // draw the flyer small, harden its edges and give it a one-pixel outline
  const N = 112, sc = document.createElement("canvas"); sc.width = sc.height = N; const sg = sc.getContext("2d", { willReadFrequently: true });
  function sprite(draw, x, y, s, turn, dir) {
    const main = c; c = sg; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, N, N); c.translate(N / 2, N / 2); c.rotate(turn); c.scale(s / PX * dir, s / PX); draw(); c = main;
    const im = sg.getImageData(0, 0, N, N), d = im.data, on = new Uint8Array(N * N);
    for (let i = 0; i < on.length; i++) { on[i] = d[i * 4 + 3] > 115 ? 1 : 0; d[i * 4 + 3] = on[i] * 255; }
    for (let i = N; i < on.length - N; i++) if (!on[i] && (on[i - 1] || on[i + 1] || on[i - N] || on[i + N])) { d[i * 4] = 20; d[i * 4 + 1] = 35; d[i * 4 + 2] = 59; d[i * 4 + 3] = 255; }
    sg.putImageData(im, 0, 0); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(sc, Math.round(x / PX) - N / 2, Math.round(y / PX) - N / 2); c.restore();
  }
  // nearest palette colour for every rgb, looked up in a 32x32x32 table
  const LUT = new Uint32Array(32768);
  for (let i = 0; i < 32768; i++) {
    const R = (i >> 10) * 8.2, G = (i >> 5 & 31) * 8.2, B = (i & 31) * 8.2; let best = 1e9, b;
    for (const q of PAL) { const e = (q[0] - R) ** 2 * .9 + (q[1] - G) ** 2 * 1.4 + (q[2] - B) ** 2 * .7; if (e < best) { best = e; b = q; } }
    LUT[i] = (255 << 24 | b[2] << 16 | b[1] << 8 | b[0]) >>> 0;
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v - 7.5) * .95);
  function pixelate() {
    const w0 = cv.width, h0 = cv.height, im = c.getImageData(0, 0, w0, h0), d = im.data, out = new Uint32Array(d.buffer);
    const q = v => v < 0 ? 0 : v > 255 ? 31 : v >> 3;
    for (let y = 0, i = 0; y < h0; y++) for (let x = 0; x < w0; x++, i++) { const e = BAYER[(y & 3) << 2 | x & 3], k = i * 4; out[i] = LUT[q(d[k] + e) << 10 | q(d[k + 1] + e) << 5 | q(d[k + 2] + e)]; }
    c.putImageData(im, 0, 0);
  }

  function size() {
    const same = W === innerWidth && matchMedia("(pointer:coarse)").matches; W = innerWidth; H = same ? Math.max(H, innerHeight) : innerHeight;   // a phone's bars come and go; keep the scenery still
    U = clamp(H, 560, 900) * .95;
    cv.width = Math.ceil(W / PX); cv.height = Math.ceil(H / PX); cv.style.width = cv.width * PX + "px"; cv.style.height = cv.height * PX + "px"; c.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0);
  }
  w.draw = () => {
    const drift = (fn, ...a) => { moving = true; fn(...a); moving = false; };
    sky(); sun(); space(); moon(); drift(earth); mountains(); drift(clouds, false); hills(); trees(false); trees(true); garden(); extras(); crag(); grass(false); drift(clouds, true); ledges(); climber(); grass(true); pixelate();
  };
  // climb one ledge at a time; a long way down goes quickly
  function step(dt) {
    const goal = Math.round(Math.min(w.target, TOP) / STEP);
    if (rest > 0) { rest = Math.max(0, rest - dt); return; }
    if (from === to) { if (from === goal) return; const left = Math.abs(goal - from); to = from + Math.sign(goal - from); side = ledgeX(to) < ledgeX(from) ? -1 : 1; w.pace = to < from ? .06 : left > 8 ? .18 : left > 5 ? .32 : .46; q = 0; }
    q = Math.min(1, q + dt / w.pace); w.p = (from + (to - from) * q * q * (3 - 2 * q)) * STEP;
    if (q === 1) { if (to > from) rest = w.pace < .2 ? .02 : .1; from = to; q = 0; w.p = from * STEP; }
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += dt * (calm ? .3 : 1);
    step(dt); pop = Math.max(0, pop - dt * 1.6); w.draw(); if (w.onFrame) w.onFrame(w.p); requestAnimationFrame(frame);
  }
  w.jump = p => { from = to = Math.round(Math.min(p, TOP) / STEP); q = rest = 0; w.p = w.target = from * STEP; shown = clamp(Math.floor(w.p + .001), 0, 5); pop = 0; guests = [[shown, t]]; };
  w.start = () => { size(); addEventListener("resize", size); w.draw(); requestAnimationFrame(frame); };
  return w;
})();
