const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.random() * (b - a);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
let W = innerWidth, H = innerHeight;

function go(name) {
  document.body.dataset.scene = name;
  document.querySelectorAll(".scene").forEach((s) => (s.hidden = s.dataset.name !== name));
}

/* ---------- วันที่ ---------- */
const [sy, sm, sd] = CONFIG.startDate.split("-").map(Number);
const thaiDate = (after) => new Date(sy, sm - 1, sd + after).toLocaleDateString("th-TH", { day: "numeric", month: "long" });
const daysTalking = () => { const n = new Date(); return Math.round((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(sy, sm - 1, sd)) / 864e5); };
const labelOf = (p) => p.label || thaiDate(p.after || 0);

/* ---------- เสียง ---------- */
let ac, master, noise, song, muted = false, started = false, playing = false;
function startAudio() {
  if (!started) startSfx();
  if (playing || document.body.dataset.scene === "wait") return; // หน้าพลุที่ล็อกอยู่ยังไม่เล่นเพลง
  playing = true;
  if (CONFIG.music) { song = new Audio(CONFIG.music); song.loop = true; song.volume = CONFIG.musicVolume ?? .5; song.muted = muted; song.play().catch(() => {}); }
  else if (ac) musicBox();
}
function startSfx() {
  started = true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) {
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
}
function musicBox() {
  const chords = [[0, 7, 12, 16], [-5, 2, 7, 11], [-3, 4, 9, 12], [-7, 0, 5, 9]], tune = [16, null, 19, 17, 14, null, 11, 14, 12, null, 16, 12, 9, 12, 14, null];
  let step = 0, at = ac.currentTime + .2;
  const note = (n, t, v) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = "triangle"; o.frequency.value = 523.25 * 2 ** (n / 12);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6);
    o.connect(g).connect(master); o.start(t); o.stop(t + 1.7);
  };
  setInterval(() => {
    if (at < ac.currentTime) at = ac.currentTime + .1; // กลับมาจากแท็บอื่น
    while (at < ac.currentTime + .8) {
      note(chords[Math.floor(step / 8) % 4][[0, 1, 2, 3, 2, 1, 2, 3][step % 8]] - 12, at, .05);
      const n = tune[Math.floor(step / 2) % 16];
      if (step % 2 === 0 && n != null) note(n, at, .07);
      step++; at += .27;
    }
  }, 200);
}
function sfx(freq, dur, vol, type = "lowpass") {
  if (!ac) return;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
  s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + dur);
}
addEventListener("pointerup", startAudio); addEventListener("keydown", startAudio);
$("sound").onclick = () => {
  muted = !muted;
  $("sound").setAttribute("aria-pressed", !muted);
  if (master) master.gain.value = muted ? 0 : 1;
  if (song) song.muted = muted;
};

/* ---------- เมืองกลางคืน ---------- */
function drawCity() {
  const c = $("city"), r = Math.min(devicePixelRatio || 1, 2), x = c.getContext("2d");
  c.width = W * r; c.height = H * r; x.scale(r, r);
  let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 130; i++) { x.fillStyle = `rgba(255,255,255,${.25 + R() * .7})`; x.beginPath(); x.arc(R() * W, R() * H * .7, .4 + R() * 1.1, 0, 7); x.fill(); }
  const u = Math.max(.55, Math.min(1.1, H / 850));
  const row = (color, lo, hi, lit) => {
    for (let px = -10; px < W;) {
      const w = (16 + R() * 34) * u, h = (lo + R() ** 2 * (hi - lo)) * u, top = H - h;
      x.fillStyle = color; x.fillRect(px, top, w + 1, h);
      if (R() > .7) x.fillRect(px + w / 2 - 1, top - 16 * u, 2, 16 * u);
      if (R() > .7) x.fillRect(px + w * .2, top - 7 * u, w * .6, 8 * u);
      for (let wy = top + 6; wy < H; wy += 7 * u) for (let wx = px + 4; wx < px + w - 4; wx += 6 * u)
        if (R() < lit) { x.fillStyle = R() > .3 ? "#ffd98a" : "#c9b8ff"; x.globalAlpha = .35 + R() * .55; x.fillRect(wx, wy, 2 * u, 3 * u); x.globalAlpha = 1; }
      px += w;
    }
  };
  row("#4a2f86", 70, 190, .06);
  // ตึกเด่นสองตึก
  x.fillStyle = "#33206b";
  const a = W * .13, b = W * .83;
  x.fillRect(a, H - 215 * u, 34 * u, 215 * u); x.fillRect(a + 6 * u, H - 238 * u, 22 * u, 26 * u); x.fillRect(a + 15 * u, H - 285 * u, 4 * u, 50 * u);
  x.fillRect(b, H - 262 * u, 40 * u, 262 * u);
  x.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 9; i++) x.fillRect(b + (i < 5 ? 40 - i * 5 - 6 : 12 + (i - 5) * 6) * u, H - (244 - i * 17) * u, (i < 5 ? 12 : 9) * u, 9 * u);
  x.globalCompositeOperation = "source-over";
  row("#1a1145", 35, 120, .13);
}

/* ---------- พลุและประกายไฟ ---------- */
const fx = $("fx"), ctx = fx.getContext("2d");
const HUES = [["#fff1b0", "#ffc94d"], ["#ffc2ec", "#ff5fb8"], ["#c8e6ff", "#59a8ff"], ["#e4c8ff", "#a865ff"], ["#c9fff0", "#3fe0b8"], ["#ffd0c4", "#ff6b57"]];
let bits = [], rockets = [], last = 0;

function resize() {
  W = innerWidth; H = innerHeight;
  const r = DPR = Math.min(devicePixelRatio || 1, 2); HZ = Math.round(H * .64);
  fx.width = W * r; fx.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0);
  drawCity(); paint();
  if (glyph) glyph.dots = dotsFor(CONFIG.sky); // หมุนจอระหว่างพลุตัวอักษร
}
function burst(x, y) {
  const [c1, c2] = HUES[Math.floor(Math.random() * HUES.length)], size = Math.min(W, H) / 800 + .5;
  const kind = Math.random(), n = calm ? 40 : 190;
  bits.push({ flash: true, x, y, vx: 0, vy: 0, life: 1, fade: .035, g: 0, drag: 1, w: 150 * size, c: c2 });
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2; let vx, vy;
    if (kind < .22) { // หัวใจ
      const k = .42 * size * (i % 3 ? 1 : .6);
      vx = 16 * Math.sin(t) ** 3 * k; vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k;
    } else { const v = (i % 3 ? rnd(6, 11) : rnd(1, 6)) * size; vx = Math.cos(t * 7) * v; vy = Math.sin(t * 7) * v; }
    bits.push({ x, y, vx, vy, life: 1, fade: rnd(.007, .013), g: kind > .7 ? .09 : .045, drag: .965, len: kind > .6 ? 6.5 : 3.4, w: rnd(1.5, 3.2), c: i % 2 ? c1 : c2 });
  }
  sfx(260, 1.1, .22);
}
const launch = (x = rnd(.12, .88) * W, y = rnd(.12, .42) * H) => rockets.push({ x, y: onPier() ? HZ : H * .86, ty: y, v: H * .017 });

function frame(now) {
  const dt = Math.min(3, (now - last) / 16.7 || 1); last = now;
  ctx.clearRect(0, 0, W, H);
  ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
  rockets = rockets.filter((k) => {
    k.y -= k.v * dt; k.v = Math.max(H * .005, k.v * .985 ** dt);
    ctx.strokeStyle = "#ffe9b0"; ctx.lineWidth = 2; ctx.globalAlpha = .8;
    ctx.beginPath(); ctx.moveTo(k.x, k.y); ctx.lineTo(k.x, k.y + 26); ctx.stroke();
    if (k.y <= k.ty) { k.done ? k.done() : burst(k.x, k.y); return false; }
    return true;
  });
  bits = bits.filter((p) => (p.life -= p.fade * dt) > 0);
  for (const p of bits) {
    const d = p.drag ** dt;
    p.vx *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    ctx.globalAlpha = Math.min(1, p.life * 1.7);
    if (p.flash) {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.w);
      g.addColorStop(0, "#fff"); g.addColorStop(.25, p.c + "99"); g.addColorStop(1, p.c + "00");
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = p.life * .7; ctx.fillStyle = g; ctx.fillRect(p.x - p.w, p.y - p.w, p.w * 2, p.w * 2);
    } else if (p.paper) {
      ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.life * 9);
      ctx.beginPath(); ctx.moveTo(-p.w, -p.w * .6); ctx.lineTo(p.w, -p.w * .3); ctx.lineTo(p.w * .3, p.w); ctx.fill(); ctx.restore();
    } else {
      ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = p.c; ctx.lineWidth = p.w;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * p.len, p.y - p.vy * p.len); ctx.stroke();
    }
  }
  if (onPier()) drawPier(dt);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  requestAnimationFrame(frame);
}

/* ---------- 1. จุดพลุที่ท่าน้ำ ---------- */
let HZ, DPR, glyph = null, fuse = 1, burning = false; // HZ = เส้นขอบน้ำ, fuse = สายชนวนที่เหลือ
const onPier = () => ["spark", "wait"].includes(document.body.dataset.scene);
const tube = () => ({ x: W / 2, y: HZ + (H - HZ) * .34, h: Math.max(34, H * .075) });
// ท่าน้ำ: t = 0 ปลายไกล, 1 ขอบจอ
const pier = (t) => { const e = t * t; return { y: HZ + (H - HZ) * (.12 + .88 * e), half: Math.min(W * .62, H * .7) * (.1 + .75 * e) }; };
function paint() {
  const bg = $("pier"), x = bg.getContext("2d"); bg.width = W * DPR; bg.height = H * DPR; x.scale(DPR, DPR);
  let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let g = x.createLinearGradient(0, 0, 0, HZ);
  g.addColorStop(0, "#04051a"); g.addColorStop(.55, "#0c0f45"); g.addColorStop(1, "#43259a"); x.fillStyle = g; x.fillRect(0, 0, W, HZ);
  for (let i = 0; i < 150; i++) { x.fillStyle = `rgba(255,255,255,${.2 + R() * .7})`; x.beginPath(); x.arc(R() * W, R() * HZ * .85, .4 + R() * 1.1, 0, 7); x.fill(); }
  g = x.createLinearGradient(0, HZ, 0, H); g.addColorStop(0, "#2a1c74"); g.addColorStop(.3, "#0e1147"); g.addColorStop(1, "#05061c"); x.fillStyle = g; x.fillRect(0, HZ, W, H - HZ);
  const u = Math.max(.6, Math.min(1.2, H / 800));
  for (let px = -8; px < W;) {
    const mid = Math.abs(px / W - .5) * 2, w = (26 + R() * 52) * u, h = (18 + R() * 42 + mid * 45) * u;
    x.fillStyle = "#090a26"; x.fillRect(px, HZ - h, w + 1, h); if (R() > .7) x.fillRect(px + w * .3, HZ - h - 9 * u, w * .35, 10 * u);
    x.globalAlpha = .45; x.fillRect(px, HZ, w + 1, h * .55); x.globalAlpha = 1;
    for (let wy = HZ - h + 7; wy < HZ - 5; wy += 9 * u) for (let wx = px + 5; wx < px + w - 5; wx += 8 * u) if (R() < .2) {
      x.fillStyle = "#ffdf9c"; x.globalAlpha = .85; x.fillRect(wx, wy, 2.4 * u, 3.2 * u);
      x.globalAlpha = .16; x.fillRect(wx, HZ + (HZ - wy) * .8, 2.4 * u, 14 * u); x.globalAlpha = 1;
    }
    px += w;
  }
  x.strokeStyle = "#8f8be0"; for (let i = 0; i < 70; i++) { const y = HZ + 4 + R() ** 1.6 * (H - HZ), l = (y - HZ) * .25 + 8, a = R() * W; x.globalAlpha = .06 + R() * .1; x.beginPath(); x.moveTo(a, y); x.lineTo(a + l, y); x.stroke(); } x.globalAlpha = 1;
  const a = pier(0), b = pier(1.08);
  g = x.createLinearGradient(0, a.y, 0, H); g.addColorStop(0, "#2b2148"); g.addColorStop(1, "#130e26"); x.fillStyle = g;
  x.beginPath(); x.moveTo(W / 2 - a.half, a.y); x.lineTo(W / 2 + a.half, a.y); x.lineTo(W / 2 + b.half, b.y); x.lineTo(W / 2 - b.half, b.y); x.fill();
  x.strokeStyle = "#0b0819"; for (let t = 0; t < 1.05; t += .045) { const p = pier(t); x.lineWidth = .8 + t * 2.4; x.beginPath(); x.moveTo(W / 2 - p.half, p.y); x.lineTo(W / 2 + p.half, p.y); x.stroke(); }
  for (const t of [.12, .4, .66, .9]) for (const s of [-1, 1]) { // โคมริมท่า
    const p = pier(t), px = W / 2 + s * p.half, r = (1.6 + t * 4) * Math.min(1, Math.min(W, H) / 750 + .1), ly = p.y - 7 - t * 12;
    x.strokeStyle = "#0b0819"; x.lineWidth = 1.5 + t * 2; x.beginPath(); x.moveTo(px, p.y + 2); x.lineTo(px, ly); x.stroke();
    g = x.createRadialGradient(px, ly, 0, px, ly, r * 7); g.addColorStop(0, "#fff3d0"); g.addColorStop(.16, "#ffbe78aa"); g.addColorStop(.45, "#ffa04a2e"); g.addColorStop(1, "#ffa04a00"); x.fillStyle = g; x.fillRect(px - r * 7, ly - r * 7, r * 14, r * 14);
  }
}
function dotsFor(text) { // แปลงข้อความเป็นจุดพลุ
  const c = document.createElement("canvas"), x = c.getContext("2d"), F = 200, parts = text.split(/(♥|❤️|❤)/).filter(Boolean), heart = (p) => p === "♥" || p[0] === "❤";
  const font = `700 ${F}px Kanit, "Leelawadee UI", sans-serif`; x.font = font;
  const ws = parts.map((p) => heart(p) ? F * 1.05 : x.measureText(p).width), full = ws.reduce((a, b) => a + b, 0) + 40;
  c.width = full; c.height = F * 1.9; x.font = font; x.textBaseline = "alphabetic";
  let at = 20; const base = F * 1.35;
  parts.forEach((p, i) => {
    if (heart(p)) { x.save(); x.translate(at + ws[i] / 2, base - F * .33); x.beginPath(); for (let k = 0; k < 60; k++) { const t = k / 60 * 6.283; x.lineTo(16 * Math.sin(t) ** 3 * F * .026, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * F * .026); } x.fill(); x.restore(); }
    else x.fillText(p, at, base);
    at += ws[i];
  });
  const data = x.getImageData(0, 0, c.width, c.height).data, scale = Math.min(W * .86 / full, H * .3 / F, 1.5), gap = Math.max(9, 4.6 / scale), out = [];
  for (let y = gap / 2, row = 0; y < c.height; y += gap * .87, row++) for (let q = gap / 2 + (row % 2) * gap / 2; q < c.width; q += gap)
    if (data[(Math.floor(y) * c.width + Math.floor(q)) * 4 + 3] > 120) out.push({ x: W / 2 + (q - full / 2) * scale, y: H * .3 + (y - base + F * .33) * scale, k: Math.random(), r: Math.min(3.4, gap * scale * .36) });
  return out;
}
function drawGlyph(dt) {
  glyph.t += dt / 60;
  const t = glyph.t, e = 1 - (1 - Math.min(1, t / .9)) ** 3, fall = Math.max(0, t - 3.4), cx = W / 2, cy = H * .3;
  if (fall > 1.6) { glyph = null; return; }
  for (const d of glyph.dots) {
    const drop = fall * fall * (30 + d.k * 90), x = cx + (d.x - cx) * e, y = cy + (d.y - cy) * e + drop;
    ctx.globalAlpha = Math.max(0, (.72 + .28 * Math.sin(t * 9 + d.k * 40)) * (1 - fall / 1.6)); ctx.fillStyle = d.k > .55 ? "#fff" : d.k > .25 ? "#ffe6b8" : "#ffc6e4";
    ctx.beginPath(); ctx.arc(x, y, d.r, 0, 7); ctx.fill();
    ctx.globalAlpha *= .16; ctx.beginPath(); ctx.arc(x, y, d.r * 2.6, 0, 7); ctx.fill();
  }
}
const fusePt = (t) => { const b = tube(), l = Math.min(W * .22, H * .2), u = 1 - t, y0 = b.y - 4, y1 = b.y + (H - HZ) * .26; return [u * u * (b.x + 6) + 2 * u * t * (b.x + l * .35) + t * t * (b.x + l), u * u * y0 + 2 * u * t * (y1 + 16) + t * t * y1]; };
function drawTube(dt) {
  const b = tube(), w = b.h * .42;
  if (burning) fuse = Math.max(0, fuse - dt / 180);
  if (fuse > 0) {
    ctx.strokeStyle = "#d8c3a0"; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 20; i++) ctx.lineTo(...fusePt(i / 20 * fuse)); ctx.stroke();
    const [x, y] = fusePt(fuse), r = burning ? 34 : 20 + 4 * Math.sin(last / 250), g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "#fff"); g.addColorStop(.25, "#ffd591cc"); g.addColorStop(1, "#ff9d3c00"); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    if (burning) for (let i = 0; i < 4; i++) { const a = rnd(0, 6.3), v = rnd(1, 4.5); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: .6, fade: .04, g: .12, drag: .95, len: 2, w: 1.3, c: "#ffe2a0" }); }
  }
  const g = ctx.createLinearGradient(b.x - w / 2, 0, b.x + w / 2, 0); g.addColorStop(0, "#5c3b1a"); g.addColorStop(.35, "#ffdf9a"); g.addColorStop(1, "#7a4e20");
  ctx.fillStyle = "#4a55c9"; ctx.fillRect(b.x - w / 2, b.y - b.h, w, b.h); ctx.fillStyle = g; for (const k of [0, .42, .88]) ctx.fillRect(b.x - w / 2 - 1, b.y - b.h + b.h * k, w + 2, b.h * .12);
}
function drawPier(dt) {
  if (glyph) drawGlyph(dt);
  if (rockets.length || bits.length || glyph) { // เงาพลุสะท้อนน้ำ
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = .26; ctx.translate(0, HZ); ctx.scale(1, -(H - HZ) / HZ);
    ctx.drawImage(fx, 0, 0, W * DPR, HZ * DPR, 0, -HZ, W, HZ); ctx.restore();
  }
  ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; if (document.body.dataset.scene === "spark") drawTube(dt);
}
$("invite").onclick = async () => {
  if (burning || fuse < 1) return;
  startAudio(); burning = true; $("invite").classList.add("out"); sfx(5000, 3, .05, "highpass");
  await Promise.all([wait(3100), Promise.race([document.fonts.load("700 200px Kanit", CONFIG.sky), wait(3500)]).catch(() => {})]);
  fuse = 0; burning = false;
  rockets.push({ x: W / 2, y: tube().y - tube().h, ty: H * .3, v: H * .017, done: async () => {
    burst(W / 2, H * .3); glyph = { t: 0, dots: dotsFor(CONFIG.sky) };
    await wait(4300);
    for (let i = 0; i < 10; i++) { launch(); await wait(i < 2 ? 500 : 340); }
    await wait(1300);
    dropPile();
  } });
};

/* ---------- ภาพวาดแทนรูป ---------- */
const HEART = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 8C-14-2-9-12-4-11q3 1 4 4 1-3 4-4c5-1 10 9-4 19Z" fill="${c}"/>`;
const ART = {
  chat: `<rect width="100" height="110" fill="#f6b8a6"/><rect x="12" y="20" width="54" height="26" rx="12" fill="#fff"/><path d="M20 40v14l12-10z" fill="#fff"/><g fill="#d98a7c"><circle cx="28" cy="33" r="3"/><circle cx="39" cy="33" r="3"/><circle cx="50" cy="33" r="3"/></g><rect x="36" y="60" width="52" height="26" rx="12" fill="#a8224f"/><path d="M80 80v14L66 84z" fill="#a8224f"/>${HEART(62, 74, .9, "#fff")}`,
  phone: `<rect width="100" height="110" fill="#29306f"/><circle cx="80" cy="20" r="9" fill="#ffe9b0"/><path d="M0 84h100v26H0z" fill="#8f6bb8"/><g transform="rotate(-9 50 60)"><rect x="32" y="26" width="36" height="66" rx="6" fill="#10122f"/><rect x="35" y="30" width="30" height="58" rx="3" fill="#bfe0ff"/><rect x="38" y="42" width="24" height="13" rx="4" fill="#fff"/><path d="M42 47h16M42 51h9" stroke="#8d9fc4" stroke-width="2"/></g>${HEART(73, 42, .8, "#ff7fa3")}${HEART(82, 56, .5, "#ff7fa3")}`,
  cups: `<rect width="100" height="110" fill="#f3d48a"/><path d="M0 76h100v34H0z" fill="#b8754a"/><g fill="#fff"><path d="M16 50h28v22q0 10-10 10h-8q-10 0-10-10zM56 50h28v22q0 10-10 10h-8q-10 0-10-10z"/></g><path d="M16 56H9q-3 12 8 14M84 56h7q3 12-8 14" fill="none" stroke="#fff" stroke-width="4"/><path d="M26 42q-5-6 0-11t0-11M70 42q-5-6 0-11t0-11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>${HEART(30, 65, .7, "#a8224f")}${HEART(70, 65, .7, "#a8224f")}`,
  moon: `<rect width="100" height="110" fill="#4a3a96"/><circle cx="50" cy="42" r="25" fill="#fff3cd"/><circle cx="42" cy="36" r="4" fill="#e6d7a6"/><circle cx="58" cy="50" r="6" fill="#e6d7a6"/><path d="M0 92q28-20 55-6t45-4v28H0z" fill="#1a1145"/><g fill="#1a1145"><circle cx="43" cy="69" r="6"/><circle cx="57" cy="71" r="5.5"/><path d="M34 92q0-17 9-17t8 9q1-7 7-7 8 0 8 15z"/></g>`,
  firework: `<rect width="100" height="110" fill="#1c1650"/><g stroke-width="2.5" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30} 38 40)" d="M38 30V${i % 2 ? 14 : 20}" stroke="#ffd66e"/><path transform="rotate(${i * 30} 74 26)" d="M74 20V${i % 2 ? 10 : 13}" stroke="#ff7fb5"/>`).join("")}</g><path d="M0 84h14V72h12v14h12V66h14v18h12V74h14v12h10V70h12v40H0z" fill="#59398f"/>`,
  empty: `<rect width="100" height="110" fill="#efe4d0"/><rect x="12" y="13" width="76" height="84" rx="4" fill="none" stroke="#b89a78" stroke-width="2" stroke-dasharray="5 5"/>${HEART(50, 55, 1.5, "#d9a0ae")}`,
};
function polaroid(p) {
  const box = el("div", "polaroid"), pic = el("div", "pic");
  const art = `<svg viewBox="0 0 100 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[p.art] || ART.empty}</svg>`;
  if (p.photo && !p.missing) {
    const img = el("img"); img.alt = p.title; img.draggable = false;
    img.onerror = () => { p.missing = true; pic.innerHTML = art; };
    img.src = p.photo; pic.append(img);
  } else pic.innerHTML = art;
  box.append(pic, el("small", "", labelOf(p)));
  return box;
}

/* ---------- 2. กองรูป ---------- */
let cards = [], prevPt = null;
function dropPile() {
  go("book"); showCover();
  const pile = $("pile"), size = Math.max(150, Math.min(260, Math.max(W, H) / 5.2)), photos = CONFIG.pile && CONFIG.pile.length ? CONFIG.pile.map((photo) => ({ photo, title: "", label: " ", art: "firework" })) : CONFIG.pages.filter((p) => p.art !== "empty");
  const cols = Math.ceil(W / (size * .72)), rows = Math.ceil(H / (size * .84));
  pile.hidden = false; $("sweep").hidden = false;
  cards = Array.from({ length: cols * rows }, (_, i) => ({ c: i % cols, r: Math.floor(i / cols) })).sort(() => Math.random() - .5).map(({ c, r }, i) => {
    const e = polaroid(photos[i % photos.length]);
    const x = (c + .5) * W / cols - size / 2 + rnd(-.12, .12) * size, y = (r + .5) * H / rows - size * .6 + rnd(-.1, .1) * size, a = rnd(-16, 16);
    Object.assign(e.style, { width: size + "px", height: size * 1.2 + "px", left: x + "px", top: y + "px", rotate: a + "deg", zIndex: i + 1 });
    e.animate([{ transform: `translateY(${-H - size}px)` }, { transform: "none" }], { duration: calm ? 1 : 650, delay: calm ? 0 : i * 35, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" });
    pile.append(e);
    return { e, x, y, size };
  });
}
function fling(card, dx, dy) {
  cards.splice(cards.indexOf(card), 1);
  const l = Math.hypot(dx, dy) || 1, d = Math.hypot(W, H) + 200;
  sfx(1800, .15, .04, "bandpass");
  card.e.animate([{ transform: "none" }, { transform: `translate(${dx / l * d}px, ${dy / l * d}px) rotate(${rnd(-90, 90)}deg)` }], { duration: calm ? 1 : 900, easing: "cubic-bezier(.3,.4,.7,1)", fill: "forwards" }).onfinish = () => card.e.remove();
  if (cards.length === 2) setTimeout(sweepAll, 300);
  if (!cards.length) { $("sweep").hidden = true; setTimeout(() => { $("pile").hidden = true; $("next").focus({ preventScroll: true }); }, calm ? 50 : 900); }
}
function sweepAll() { [...cards].forEach((c, i) => setTimeout(() => cards.includes(c) && fling(c, c.x + c.size / 2 - W / 2 || 1, c.y + c.size / 2 - H / 2), i * 20)); }
$("sweep").onclick = sweepAll;
$("pile").onpointerdown = (e) => { prevPt = [e.clientX, e.clientY]; };
addEventListener("pointerup", () => (prevPt = null)); addEventListener("pointercancel", () => (prevPt = null));
$("pile").onpointermove = (e) => {
  if (!prevPt) return;
  const [px, py] = prevPt, dx = e.clientX - px, dy = e.clientY - py, n = Math.ceil(Math.hypot(dx, dy) / 40);
  if (Math.hypot(dx, dy) < 6) return;
  $("sweep").hidden = true;
  for (let i = 1; i <= n; i++) {
    const x = px + dx * i / n, y = py + dy * i / n;
    const top = [...cards].reverse().find((c) => x > c.x && x < c.x + c.size && y > c.y && y < c.y + c.size * 1.2);
    if (top) fling(top, dx, dy);
  }
  prevPt = [e.clientX, e.clientY];
};

/* ---------- 3. สมุด ---------- */
let at = -1, turning = false;
const photoSide = (i) => [polaroid(CONFIG.pages[i])];
const textSide = (i) => { const p = CONFIG.pages[i]; return [el("h3", "", p.title), el("p", "", p.text), el("span", "no", `${i + 1} / ${CONFIG.pages.length}`)]; };
function showCover() { at = -1; $("cover").hidden = false; $("spread").hidden = true; labels(); }
function labels() {
  $("prev").hidden = at < 0;
  $("next").textContent = at < 0 ? "เปิดสมุด" : at === CONFIG.pages.length - 1 ? "ปิดสมุด" : "ถัดไป";
}
async function turn(dir) {
  if (turning) return;
  const to = at + dir;
  if (to >= CONFIG.pages.length) { showGifts(); return; }
  if (to < 0) { showCover(); return; }
  sfx(900, .35, .08, "bandpass");
  if (at < 0) {
    turning = true;
    await $("cover").animate([{ transform: "none" }, { transform: "rotateY(-80deg)", opacity: .4 }], { duration: calm ? 1 : 420, easing: "ease-in" }).finished;
    $("cover").hidden = true; $("spread").hidden = false;
    $("left").replaceChildren(...photoSide(0)); $("right").replaceChildren(...textSide(0));
    $("spread").animate([{ transform: "scale(.85)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 350, easing: "ease-out" });
    at = 0; turning = false; labels(); return;
  }
  turning = true;
  const lo = Math.min(at, to), hi = Math.max(at, to), leaf = el("div", "leaf"), front = el("div", "front"), back = el("div", "back");
  front.append(...textSide(lo)); back.append(...photoSide(hi)); leaf.append(front, back);
  $("spread").append(leaf);
  if (dir > 0) $("right").replaceChildren(...textSide(hi)); else $("left").replaceChildren(...photoSide(lo));
  const end = matchMedia("(orientation: portrait)").matches ? "rotateX(180deg)" : "rotateY(-180deg)", zero = end.replace(/-?180/, "0");
  await leaf.animate([{ transform: dir > 0 ? zero : end }, { transform: dir > 0 ? end : zero }], { duration: calm ? 1 : 750, easing: "ease-in-out", fill: "forwards" }).finished;
  if (dir > 0) $("left").replaceChildren(...photoSide(hi)); else $("right").replaceChildren(...textSide(lo));
  leaf.remove(); at = to; turning = false; labels();
}
$("cover").onclick = $("next").onclick = $("right").onclick = () => turn(1);
$("prev").onclick = $("left").onclick = () => turn(-1);
addEventListener("keydown", (e) => { if (document.body.dataset.scene !== "book" || !$("pile").hidden) return; if (e.key === "ArrowRight") turn(1); if (e.key === "ArrowLeft" && at >= 0) turn(-1); });

/* ---------- 4. ของขวัญ ---------- */
const WRAPS = [
  { base: "#cf2f45", ribbon: "#fff6ee", tile(x) { x.strokeStyle = "#fff"; x.lineWidth = 2.6; for (const [a, b] of [[16, 16], [48, 48]]) { x.beginPath(); x.ellipse(a - 6, b - 2, 6, 4, .4, 0, 7); x.ellipse(a + 6, b - 2, 6, 4, -.4, 0, 7); x.moveTo(a, b); x.lineTo(a - 6, b + 10); x.moveTo(a, b); x.lineTo(a + 6, b + 10); x.stroke(); } } },
  { base: "#fff3e0", ribbon: "#2c4c9c", tile(x) { for (const [a, b] of [[18, 20], [50, 52]]) { x.strokeStyle = "#4d8a45"; x.lineWidth = 2.2; x.beginPath(); x.moveTo(a - 6, b); x.quadraticCurveTo(a - 2, b - 10, a + 3, b - 13); x.quadraticCurveTo(a + 4, b - 6, a + 7, b + 1); x.stroke(); x.fillStyle = "#d42a3c"; x.beginPath(); x.arc(a - 6, b + 3, 5.5, 0, 7); x.arc(a + 7, b + 5, 5.5, 0, 7); x.fill(); } } },
  { base: "#f7e3ae", ribbon: "#c22f3f", tile(x) { x.fillStyle = "#e5b95c"; for (let i = 0; i < 4; i++) x.fillRect(i * 16, 0, 7, 64); } },
];
function wrapFill(x, w) { const t = el("canvas"); t.width = t.height = 64; const c = t.getContext("2d"); c.fillStyle = w.base; c.fillRect(0, 0, 64, 64); w.tile(c); return x.createPattern(t, "repeat"); }
function boxArt(w) {
  const c = el("canvas"); c.width = 420; c.height = 330;
  const x = c.getContext("2d");
  const face = (m, fw, fh, shade, bandV) => {
    x.save(); x.transform(...m); x.fillStyle = wrapFill(x, w); x.fillRect(0, 0, fw, fh);
    x.fillStyle = w.ribbon; x.fillRect(fw / 2 - 11, 0, 22, fh); if (bandV) x.fillRect(0, fh / 2 - 11, fw, 22);
    x.fillStyle = shade; x.fillRect(0, 0, fw, fh); x.restore();
  };
  face([.866, .33, -.866, .33, 210, 70], 230, 230, "#fff0", true);
  face([.866, .33, 0, 1, 10.8, 145.9], 230, 85, "#2200331f");
  face([.866, -.33, 0, 1, 210, 221.8], 230, 85, "#22003347");
  x.translate(210, 140); x.fillStyle = w.ribbon; x.strokeStyle = "#0003"; x.lineWidth = 2;
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(s * 20, -60, s * 90, -55, s * 78, -15); x.bezierCurveTo(s * 66, 16, s * 24, 14, 0, 0); x.fill(); x.stroke(); }
  x.beginPath(); x.arc(0, -3, 14, 0, 7); x.fill(); x.stroke();
  return c;
}
const ICONS = {
  food: `<path d="M14 48h72q-2 28-24 32H38q-22-4-24-32z" fill="#a8224f"/><path d="M20 48q6-14 14-6 8-14 17-3 9-9 15 2 8-4 13 7z" fill="#f3c25f"/><path d="M60 40 82 12M68 42 92 18" stroke="#6b3d2a" stroke-width="4" stroke-linecap="round"/><path d="M34 28q-5-6 0-10M48 26q-5-6 0-10" fill="none" stroke="#c9ab8a" stroke-width="3" stroke-linecap="round"/>`,
  movie: `<rect x="14" y="42" width="72" height="42" rx="5" fill="#2c4c9c"/><path d="m44 52 18 11-18 11z" fill="#ffd66e"/><g transform="rotate(-12 14 40)"><rect x="14" y="26" width="72" height="13" rx="3" fill="#222a55"/><path d="m24 26 8 13h9l-8-13zM46 26l8 13h9l-8-13zM68 26l8 13h9l-8-13z" fill="#fff"/></g>`,
  call: `<path d="M26 16c6-4 10-2 13 4l5 11c2 5-1 8-6 12 5 10 12 17 22 22 4-5 7-8 12-6l11 5c6 3 8 7 4 13-6 9-16 11-27 6C39 74 26 59 19 42c-4-11-2-20 7-26z" fill="#3b8a6b"/>${HEART(70, 26, 1.1, "#e8476f")}`,
};
function coupon(c) {
  const e = el("div", "coupon");
  e.innerHTML = `<svg viewBox="0 0 100 92" aria-hidden="true">${ICONS[c.icon] || ICONS.food}</svg>`;
  e.append(el("h3", "", c.title), el("p", "", c.text), el("small", "", `ใช้ได้ตลอดปี ${CONFIG.newYear + 543}`));
  return e;
}
let left = [], pick = -1, step = "", cells, pulled = null, tearing = null;
const paper = $("paper"), px = paper.getContext("2d");
function showGifts() { left = CONFIG.coupons.map((_, i) => i); go("gifts"); chooseGift(); }
function chooseGift() {
  $("parcel").hidden = true; $("act").hidden = true; $("boxes").hidden = false; step = "";
  if (!left.length) { countdown(); return; }
  $("gift-hint").textContent = left.length === CONFIG.coupons.length ? "เลือกของขวัญสักกล่อง" : `เหลืออีก ${left.length} กล่อง`;
  $("boxes").replaceChildren(...left.map((i) => {
    const b = el("button"); b.setAttribute("aria-label", `ของขวัญกล่องที่ ${i + 1}`);
    b.append(boxArt(WRAPS[i % WRAPS.length])); b.onclick = () => openGift(i); return b;
  }));
}
function openGift(i) {
  pick = i; step = "ribbon";
  const w = WRAPS[i % WRAPS.length], box = $("parcel");
  $("boxes").hidden = true; box.hidden = false; $("act").hidden = false; $("act").textContent = "ดึงริบบิ้น";
  $("gift-hint").textContent = "ดึงริบบิ้นออกก่อน";
  $("coupon-slot").replaceChildren(coupon(CONFIG.coupons[i])); $("coupon-slot").style.visibility = "hidden";
  $("ribbon").hidden = false; $("ribbon").style.setProperty("--r", w.ribbon);
  paper.hidden = false; paper.width = box.offsetWidth * 2; paper.height = box.offsetHeight * 2;
  px.globalCompositeOperation = "source-over"; px.setTransform(2, 0, 0, 2, 0, 0); px.fillStyle = wrapFill(px, w); px.fillRect(0, 0, paper.width, paper.height);
  px.globalCompositeOperation = "destination-out";
  cells = new Set();
}
async function pullRibbon(dx = 40, dy = 160) {
  if (step !== "ribbon") return;
  step = "wait"; sfx(1400, .3, .08, "bandpass");
  await $("ribbon").animate([{}, { transform: `translate(${dx * 3}px, ${Math.abs(dy) * 2 + 200}px) rotate(${dx > 0 ? 40 : -40}deg)`, opacity: 0 }], { duration: calm ? 1 : 600, easing: "ease-in" }).finished;
  $("ribbon").hidden = true; $("ribbon").style.transform = ""; $("coupon-slot").style.visibility = "";
  step = "tear"; $("gift-hint").textContent = "ลากนิ้วฉีกกระดาษห่อ"; $("act").textContent = "ฉีกให้หน่อย";
}
function tearAt(x, y) { // พิกัดภายในกล่อง
  if (step !== "tear") return;
  const w = paper.width / 2, h = paper.height / 2, r = w * .15;
  px.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, d = r * rnd(.7, 1.25); px.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } px.fill();
  for (let i = 0; i < 80; i++) { const cx = (i % 8 + .5) * w / 8, cy = (Math.floor(i / 8) + .5) * h / 10; if (Math.hypot(cx - x, cy - y) < r) cells.add(i); }
  if (Math.random() < .5) {
    const b = paper.getBoundingClientRect(), k = WRAPS[pick % WRAPS.length];
    bits.push({ paper: true, x: b.left + x, y: b.top + y, vx: rnd(-4, 4), vy: rnd(-5, 0), life: 1, fade: .013, g: .25, drag: .98, w: rnd(6, 14), c: k.base });
    sfx(3000, .09, .05, "highpass");
  }
  if (cells.size > 46) unwrapped();
}
async function unwrapped() {
  step = "wait"; $("act").hidden = true; $("gift-hint").textContent = "คูปองสำหรับเธอ";
  await paper.animate([{}, { transform: "translateY(60vh) rotate(14deg)", opacity: 0 }], { duration: calm ? 1 : 650, easing: "ease-in" }).finished;
  paper.hidden = true; step = "coupon"; $("act").hidden = false; $("act").textContent = "เก็บคูปอง";
}
$("act").onclick = async () => {
  if (step === "ribbon") pullRibbon();
  else if (step === "tear") { const w = paper.width / 2, h = paper.height / 2; for (let i = 0; i < 40 && step === "tear"; i++) { tearAt(w * (.5 + .42 * Math.sin(i * 1.1)), h * i / 39); tearAt(w * (.5 - .42 * Math.sin(i * 1.1)), h * i / 39); await wait(22); } if (step === "tear") unwrapped(); }
  else if (step === "coupon") {
    step = "wait"; left = left.filter((i) => i !== pick);
    await $("parcel").animate([{}, { transform: "translateY(-40vh) scale(.2)", opacity: 0 }], { duration: calm ? 1 : 450, easing: "ease-in" }).finished;
    chooseGift();
  }
};
const parcel = $("parcel");
parcel.onpointerdown = (e) => { parcel.setPointerCapture(e.pointerId); if (step === "ribbon") pulled = [e.clientX, e.clientY]; if (step === "tear") tearing = [e.clientX, e.clientY]; };
parcel.onpointermove = (e) => {
  if (pulled && step === "ribbon") {
    const dx = e.clientX - pulled[0], dy = e.clientY - pulled[1];
    $("ribbon").style.transform = `translate(${dx * .5}px, ${dy * .5}px)`;
    if (Math.hypot(dx, dy) > 70) { pulled = null; pullRibbon(dx, dy); }
  } else if (tearing) {
    const b = paper.getBoundingClientRect(), [x0, y0] = tearing, n = Math.ceil(Math.hypot(e.clientX - x0, e.clientY - y0) / 14);
    for (let i = 1; i <= n; i++) tearAt(x0 + (e.clientX - x0) * i / n - b.left, y0 + (e.clientY - y0) * i / n - b.top);
    tearing = [e.clientX, e.clientY];
  }
};
parcel.onpointerup = parcel.onpointercancel = () => { if (pulled) $("ribbon").style.transform = ""; pulled = tearing = null; };

/* ---------- 5. นับถอยหลัง + ฉากจบ ---------- */
let show = 0;
async function countdown() {
  go("count");
  for (const n of [3, 2, 1]) {
    $("num").textContent = n; sfx(700, .12, .2);
    $("num").animate([{ transform: "scale(1.5)", opacity: 0 }, { transform: "none", opacity: 1, offset: .3 }, { transform: "none", opacity: 1, offset: .8 }, { opacity: 0 }], 1000);
    $("ring").animate([{ strokeDashoffset: 0 }, { strokeDashoffset: 100 }], 1000);
    await wait(1000);
  }
  $("ending").textContent = CONFIG.ending.replace("{days}", daysTalking());
  const one = () => CONFIG.pages.filter((p) => p.art !== "empty").map(polaroid);
  $("strip").replaceChildren(...one(), ...one(), ...one(), ...one()); // สองชุดเท่ากัน เลื่อนวนได้ไม่สะดุด
  go("finale");
  for (let i = 0; i < 4; i++) setTimeout(launch, i * 200);
  show = setInterval(() => { if (!document.hidden) launch(); }, calm ? 2500 : 750);
}
$("mine").onclick = () => { $("wallet-list").replaceChildren(...CONFIG.coupons.map(coupon)); $("wallet").showModal(); $("wallet").scrollTop = 0; };
$("wallet").onclick = (e) => { if (e.target === $("wallet")) $("wallet").close(); };
$("again").onclick = () => { clearInterval(show); begin(); };

function begin() {
  go("spark"); rockets = []; glyph = null; fuse = 1; burning = false; $("invite").classList.remove("out");
}
$("i-small").textContent = CONFIG.invite; $("i-title").textContent = CONFIG.title;
$("cover-year").textContent = CONFIG.newYear - 1;
$("hny-year").textContent = CONFIG.newYear;
$("sign").textContent = `ถึง${CONFIG.to} จาก${CONFIG.from}`;

/* ---------- หน้าพลุก่อนถึงเวลาเปิด ---------- */
const locked = () => Date.now() < Date.parse(CONFIG.unlockAt) && !new URLSearchParams(location.search).has("preview");
$("wait-text").textContent = CONFIG.waitText;
$("wait").onclick = (e) => { startAudio(); e.detail ? launch(e.clientX, Math.min(e.clientY, H * .5)) : launch(); };
if (locked()) {
  go("wait");
  const auto = setInterval(() => { if (!document.hidden) launch(); }, calm ? 2500 : 1300);
  const gate = setInterval(() => { if (!locked()) { clearInterval(auto); clearInterval(gate); begin(); } }, 500);
} else begin();
resize();
addEventListener("resize", resize);
requestAnimationFrame(frame);
