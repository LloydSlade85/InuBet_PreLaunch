/* inu.bet Originals: CRASH, everything you see in the sky. It shows what the server says and decides nothing. */

import { Puppets, clamp, loadImage, mix, smooth } from "../core/sprites.js";
import { exactAt } from "./math.js";

const ART = ["fly", "out", "pull", "land", "fall", "drop1", "drop2", "puff", "cloud1", "cloud2", "moon", "skyline"];
const LIME = "#d4ff3a", PINK = "#ff6b8b", INK = "#0b0c09", CREAM = "#fff1e0", GOLD = "#ffc53d", RED = "#c4161f";
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
// sky top and bottom by height, as [ln of the multiplier, top, bottom]
const SKY = [[0, [17, 30, 26], [24, 42, 37]], [1.1, [15, 31, 36], [26, 52, 54]], [2.2, [14, 22, 48], [30, 46, 78]], [3.2, [13, 13, 38], [42, 32, 80]], [4.6, [8, 7, 22], [32, 20, 58]], [7, [4, 4, 12], [18, 10, 34]]];
const EYES = [{ x: 327, y: 208, rx: 26, ry: 26, px: 341, py: 209.5 }, { x: 398, y: 190.5, rx: 23.5, ry: 20.5, px: 389.5, py: 198 }];

export class CrashScene {
  constructor(canvas, sounds) {
    this.cv = canvas; this.ctx = canvas.getContext("2d"); this.sounds = sounds; this.ready = false;
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.t = 0; this.phase = "betting"; this.alt = 0; this.hit = 0; this.shake = 0; this.flash = 0; this.ring = null;
    this.stars = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(.6, 2), z: rnd(.15, .6), p: rnd(0, TAU), big: Math.random() < .09 }));
    this.things = []; this.bits = []; this.names = []; this.sweat = []; this.scroll = 0; this.look = [0, 0]; this.lookTo = [0, 0]; this.nextLook = 0; this.blink = 2;
    new ResizeObserver(() => this.#size()).observe(canvas); this.#size();
  }
  async load(base) {
    const imgs = await Promise.all(ART.map((n) => loadImage(`${base}${n}.webp`)));
    this.img = Object.fromEntries(ART.map((n, i) => [n, imgs[i]])); this.pup = new Puppets(); this.sp = {};
    for (const n of ["fly", "out", "pull", "land", "fall"]) this.sp[n] = this.pup.add(this.img[n]);
    this.#clouds(); this.ready = true;
  }
  #size() {
    const r = this.cv.getBoundingClientRect(); if (!r.width) return;
    this.W = r.width; this.H = r.height; this.dpr = Math.min(2, devicePixelRatio || 1);
    this.cv.width = Math.round(r.width * this.dpr); this.cv.height = Math.round(r.height * this.dpr);
    this.S = Math.min(this.W * .42, this.H * .47, 340); this.small = this.W < 560;
  }
  #clouds() { this.things = [[.1, .2, "cloud1", .9], [.62, .1, "cloud2", .75], [.4, .46, "cloud2", .5]].map(([x, y, k, s]) => ({ k, x, y, s, z: s * .7, r: 0, vr: 0 })); }

  /* ---- what the page tells the scene ---- */
  betting(until, wait) {
    if (this.phase === "over") this.old = { t: this.t, jump: this.jump, fall: this.fall, thief: this.thief, end: this.end }; // last round's dogs leave while the next flight arrives
    this.phase = "betting"; this.until = until; this.wait = wait; this.end = this.jump = this.fall = this.thief = null; this.arrive = this.t; this.names = [];
  }
  fly(startedAt) { this.old = null; this.phase = "flying"; this.startedAt = startedAt; this.launch = this.t; this.end = null; const p = this.#tip(); if (this.ready) for (let i = 0; i < 7; i++) this.#puff(p.x + rnd(-.3, .2) * this.S, p.y + rnd(-.05, .08) * this.S, rnd(.25, .5)); }
  jumpOff(paid, at) {
    const p = this.#tip(); this.jump = { t: this.t, x: p.x, y: p.y - this.S * .35, paid, at };
    const n = this.calm ? 0 : clamp(12 + at / 25, 14, 90);
    for (let i = 0; i < n; i++) this.#coin(p.x, p.y - this.S * .4, i * .012, at >= 1000);
  }
  others(list) { if (!this.ready || document.hidden) return; const p = this.#tip(); for (const o of list.slice(0, 2)) if (this.names.length < 4 && this.t - (this.lastName ?? -9) > .45) { this.lastName = this.t; this.names.push({ x: p.x + rnd(-.15, .1) * this.S, y: p.y, vx: rnd(-26, -8), t: this.t, s: `${o.name} ${(o.out / 100).toFixed(2)}x` }); } }
  milestone() { this.ring = this.t; }
  over(end) {
    const p = this.#tip(); this.phase = "over"; this.end = { t: this.t, x: p.x, y: p.y, a: p.a, ms: this.ms ?? 0, m: end / 100 };
    this.shake = this.calm ? 0 : 1; this.flash = 1; this.thief = this.t; if (!this.jump) this.fall = { t: this.t, x: p.x, y: p.y - this.S * .3, landed: false };
  }

  /* ---- positions ---- */
  #tip() {
    const W = this.W, H = this.H, home = { x: W * .27, y: H * .87 };
    if (this.phase === "betting") {
      const k = smooth(.1, 1, this.t - (this.arrive ?? -9)), left = (this.until - performance.now()) / 1000, duck = this.calm ? 0 : smooth(.7, .1, left) * .05;
      return { x: mix(-this.S * .8, home.x, k), y: home.y + (this.calm ? 0 : Math.sin(this.t * 2.2) * this.S * .018) + duck * this.S, a: -.02 + Math.sin(this.t * 1.4) * .02 - (1 - k) * .1 - duck * 1.5 };
    }
    if (this.phase === "over" && this.end) return this.end;
    const s = (this.ms ?? 0) / 1000, k = 1 - Math.exp(-s / 2.6), wob = this.calm ? 0 : 1;
    return { x: mix(home.x, W * .7, k) + wob * Math.sin(s * 1.3) * W * .008, y: mix(home.y, H * .79, k) + wob * Math.sin(s * 1.9) * H * .012, a: -mix(.03, .2, smooth(0, 3, s)) - .12 * smooth(1.6, 4, Math.log(Math.max(1, this.m))) + wob * Math.sin(s * 2.3) * .025 };
  }

  frame(dt) {
    const { ctx, W, H } = this; if (!W) return; dt = Math.min(dt, .05); this.t += dt;
    if (this.phase === "flying") { this.ms = Math.max(0, performance.now() - this.startedAt); this.m = exactAt(this.ms); } else if (this.phase === "betting") { this.m = 1; this.ms = 0; }
    const want = this.phase === "flying" ? Math.log(this.m) : 0;
    this.alt += (want - this.alt) * (this.phase === "flying" ? 1 - Math.exp(-dt * 8) : 1 - Math.exp(-dt * 4.2));
    const sp = this.speed = this.phase === "flying" ? .5 + Math.min(2.6, this.alt * .55) : this.phase === "over" ? 0 : .06;
    this.fear = clamp(this.phase === "flying" ? .12 + this.alt / 3.2 : .08);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.#sky(dt, sp);
    if (!this.ready) return;
    this.shake *= Math.exp(-dt * 7); this.flash *= Math.exp(-dt * 9);
    ctx.save(); const buzz = this.phase === "flying" && !this.calm ? clamp((this.alt - 2.3) / 4) * 2.2 : 0, q = this.shake * 9 + buzz; ctx.translate(rnd(-q, q), rnd(-q, q));
    this.#curve(); this.#people(dt); this.#actors(dt); this.#bits(dt);
    ctx.restore();
    if (this.flash > .02) { ctx.fillStyle = `rgb(255 107 139/${this.flash * .28})`; ctx.fillRect(0, 0, W, H); }
  }

  #sky(dt, sp) {
    const { ctx, W, H, alt } = this; let i = 0; while (i < SKY.length - 2 && alt > SKY[i + 1][0]) i++;
    const [a0, t0, b0] = SKY[i], [a1, t1, b1] = SKY[i + 1], k = clamp((alt - a0) / (a1 - a0)), css = (p, q) => `rgb(${p.map((v, j) => Math.round(mix(v, q[j], k))).join(" ")})`;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, css(t0, t1)); g.addColorStop(1, css(b0, b1)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    this.scroll += dt * sp; const falling = this.phase === "over" ? this.alt * dt * 1.6 : 0;
    // stars
    const show = clamp(.35 + alt * .3), streak = this.calm ? 0 : clamp((alt - 2.6) / 3) * 34;
    ctx.fillStyle = ctx.strokeStyle = "#fff3d6";
    for (const s of this.stars) {
      s.x -= dt * sp * s.z * .06; s.y += dt * sp * s.z * .045 - falling * s.z; if (s.x < -.03) { s.x = 1.03; s.y = Math.random(); } if (s.y > 1.03) { s.y = -.03; s.x = Math.random(); } if (s.y < -.04) s.y = 1.02;
      ctx.globalAlpha = show * (.55 + .45 * Math.sin(this.t * 2 + s.p)); const x = s.x * W, y = s.y * H;
      if (streak > 3) { ctx.lineWidth = s.r; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + streak * s.z, y - streak * s.z * .7); ctx.stroke(); }
      else if (s.big) sparkle(ctx, x, y, s.r * 3.4); else { ctx.beginPath(); ctx.arc(x, y, s.r * .7, 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1; if (!this.ready) return;
    // moon: comes closer, then falls behind
    const near = smooth(.6, 3.2, alt), ms = Math.min(W, H) * mix(this.small ? .22 : .27, .62, near), my = mix(H * .22, H * .3, near) + smooth(3, 4.8, alt) * H * 1.2;
    if (my < H * 1.4) ctx.drawImage(this.img.moon, W * mix(this.small ? .97 : .88, .92, near) - ms / 2, my - ms / 2, ms, ms);
    // clouds, then space junk
    if (sp > .3 && this.things.length < 7 && Math.random() < dt * sp * .75) {
      const k = alt < 1.9 ? (Math.random() < .5 ? "cloud1" : "cloud2") : alt < 2.7 ? (Math.random() < .5 ? "cloud2" : "bone") : ["ball", "bone", "sat", "ring", "bone"][Math.floor(Math.random() * 5)];
      const cloud = k[0] === "c", s = cloud ? rnd(.45, 1.3) : rnd(.5, 1), top = Math.random() < .55;
      this.things.push({ k, s, z: s * .8, x: top ? rnd(.25, 1.1) : 1.25, y: top ? -.25 : rnd(-.1, .55), r: cloud ? 0 : rnd(-.6, .6), vr: cloud ? 0 : rnd(-.5, .5) });
    }
    for (const o of this.things) {
      o.x -= dt * sp * o.z * .16 + dt * .004; o.y += dt * sp * o.z * .15 - falling * o.z * .8; o.r += o.vr * dt;
      ctx.save(); ctx.translate(o.x * W, o.y * H); ctx.rotate(o.r); const u = Math.min(W, H * 1.2) / 700 * o.s;
      if (o.k[0] === "c") { ctx.globalAlpha = 1 - smooth(1.8, 3, alt) * .7; const im = this.img[o.k]; ctx.drawImage(im, -im.width * u / 2, -im.height * u / 2, im.width * u, im.height * u); }
      else THING[o.k](ctx, u);
      ctx.restore();
    }
    this.things = this.things.filter((o) => o.x > -.35 && o.y < 1.35 && o.y > -.9);
    if (this.phase === "betting" && this.things.length < 2) this.#clouds();
    // rooftops
    const sky = this.img.skyline, h = Math.max(H * .2, 74), w = sky.width * h / sky.height, y = H - h * .98 + this.alt * H * .5;
    if (y < H) { ctx.save(); const off = (this.scroll * W * .05) % w; for (let x = -off; x < W; x += w) ctx.drawImage(sky, x, y, w + 1, h); ctx.restore(); }
  }

  #curve() {
    if (this.phase === "betting" || (this.end && this.end.m < 1.02)) return;
    const { ctx, W, H } = this, p = this.#tip(), kt = Math.max(1.3, Math.min(4.2, .08 * (this.ms ?? 0) / 1000 * 1.6 + 1.1)), x0 = W * .05, y0 = H * .93, den = Math.exp(kt) - 1, c = this.phase === "over" ? PINK : LIME;
    const line = () => { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const s = i / 40, x = mix(x0, p.x, s), y = mix(y0, p.y, (Math.exp(kt * s) - 1) / den); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } };
    ctx.lineCap = ctx.lineJoin = "round"; line(); ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 5.5; ctx.stroke();
    if (this.ring !== null) { const k = (this.t - this.ring) / .7; if (k > 1) this.ring = null; else { ctx.globalAlpha = 1 - k; ctx.lineWidth = 7 * (1 - k); ctx.strokeStyle = LIME; ctx.beginPath(); ctx.arc(p.x, p.y - this.S * .35, this.S * (.35 + k * .7), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } }
  }

  /* other players leaving: tiny parachutes with a name */
  #people(dt) {
    const { ctx } = this; ctx.font = "700 11px Inter, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    for (const n of this.names) {
      const a = this.t - n.t, k = clamp(1 - (a - 1.9) / .6); n.x += n.vx * dt * (1 + this.speed); n.y += (34 + this.speed * 18) * dt; ctx.save(); ctx.globalAlpha = k * clamp(a * 6); ctx.translate(n.x, n.y); ctx.rotate(Math.sin(a * 4) * .12); miniChute(ctx, 10); ctx.rotate(-Math.sin(a * 4) * .12);
      const w = ctx.measureText(n.s).width; ctx.fillStyle = "rgb(12 13 10/.72)"; round(ctx, 14, -10, w + 14, 20, 10); ctx.fill(); ctx.fillStyle = "#fbf6e6"; ctx.fillText(n.s, 21, .5); ctx.restore();
    }
    this.names = this.names.filter((n) => this.t - n.t < 2.5);
  }

  #actors(dt) {
    const o = this.old;
    if (o) { // draw the leaving dogs with the same code, sliding out
      const k = (this.t - o.t) / .75; if (k >= 1) this.old = null; else {
        const keep = { jump: this.jump, fall: this.fall, thief: this.thief, end: this.end, phase: this.phase }, e = k * k * (2.2 * k - 1.2);
        if (o.thief !== null) { this.ctx.save(); this.ctx.translate(e * this.S * 1.7, -Math.abs(Math.sin(k * 14)) * this.S * .04); Object.assign(this, { thief: o.thief, end: o.end, jump: null, fall: null }); this.#thief(); this.ctx.restore(); }
        this.ctx.save(); this.ctx.translate(0, e * this.S * 1.5); Object.assign(this, { jump: o.jump, fall: o.fall, thief: null, phase: "over" }); if (o.jump || o.fall) this.#paper(dt); this.ctx.restore(); Object.assign(this, keep);
      }
    }
    this.#thief(); this.#paper(dt);
  }
  #thief() {
    const { ctx, S, W, H, t } = this;
    // Uncle Rug and the yank
    if (this.thief !== null && this.thief !== undefined) {
      const a = t - this.thief, k = back(clamp(a / .42)), x = mix(W + S * 1.1, W - S * .5 + Math.min(0, (W - 520) * -.06), k), y = H * .985, tug = a < .8 ? Math.sin(a * 26) * Math.exp(-a * 4) : 0, laugh = a > .8 ? Math.abs(Math.sin(a * 9)) * .5 + .5 : 0;
      ctx.save(); ctx.translate(x + tug * S * .04, y); ctx.rotate(tug * .05 + .02); const sc = S * 1.08; ctx.scale(1, 1 + laugh * .012);
      this.pup.draw(ctx, this.sp.pull, sc, .66, .93, this.calm ? null : (u, v, o) => {
        const cl = smooth(.58, .1, u) * smooth(.5, .7, v), w = cl * (.03 + .05 * Math.exp(-a * 1.6)); o[1] += Math.sin(a * 11 + u * 13) * w; o[0] += Math.cos(a * 9 + u * 9) * w * .4 + cl * -.03 * Math.exp(-a * 3);
        const hd = smooth(.46, .3, v) * smooth(.52, .62, u); o[1] += hd * laugh * -.014; o[0] += hd * Math.sin(a * 4.5) * .008; o[1] += smooth(.5, .64, v) * smooth(.98, .9, v) * smooth(.5, .6, u) * laugh * .004;
      }, this.dpr); ctx.restore();
      if (a < .5) { ctx.save(); const r = clamp(a / .34); ctx.globalAlpha = 1 - smooth(.7, 1, r); ctx.translate(mix(this.end.x, x - S * .45, r * r), mix(this.end.y - S * .12, y - S * .4, r)); ctx.rotate(-r * 2.4); ctx.scale(1 - r * .5, 1 - r * .5); this.#rug(1.6); ctx.restore(); }
    }
  }
  #paper(dt) {
    const { ctx, S, W, H, t } = this, tip = this.#tip();
    if (this.jump) {
      if (this.phase === "flying") { ctx.save(); ctx.translate(tip.x, tip.y - S * .1); ctx.rotate(tip.a - .06); this.#rug(1); ctx.restore(); }
      const j = this.jump, a = t - j.t, pop = clamp(a / .45), sc = S * 1.12, k = smooth(0, 1.5, a), tx = W * .33, ty = H * .97 - sc * .5, x = mix(j.x, tx, k) + Math.sin(a * 1.5) * W * .012, y = mix(j.y - Math.sin(pop * Math.PI) * H * .1, ty, k) + Math.sin(a * 2.1) * 4;
      ctx.save(); ctx.translate(x, y - sc * .3); ctx.rotate(Math.sin(a * 1.7) * .085 * (this.calm ? .2 : 1)); const z = .35 + .65 * back(pop); ctx.scale(z * (1 + .1 * Math.sin(a * 13) * Math.exp(-a * 4)), z);
      this.pup.draw(ctx, this.sp.out, sc, .5, .2, this.calm ? null : (u, v, o) => {
        const top = smooth(.26, .05, v); o[0] += (u - .5) * top * (Math.sin(a * 3.2) * .03 + Math.exp(-a * 3.5) * -.35); o[1] += top * Math.sin(a * 3.2 + 1) * -.008 + smooth(.2, .02, v) * Math.exp(-a * 3.5) * .05;
        const leg = smooth(.74, .98, v); o[0] += leg * Math.sin(a * 3 + (u > .5 ? .9 : 0)) * .024; const hd = smooth(.56, .44, v) * smooth(.24, .3, v) * smooth(.3, .4, u) * smooth(.7, .6, u); o[1] += hd * Math.abs(Math.sin(a * 7.5)) * -.012; o[1] += smooth(.5, .56, v) * smooth(.78, .7, v) * Math.sin(a * 7.5) * .003;
      }, this.dpr); ctx.restore();
      if (a > .5 && a < 5 && !this.calm && Math.random() < dt * 5) this.bits.push({ k: "coin", x: x - S * .05, y: y + sc * .12, vx: rnd(-40, 40), vy: rnd(-120, -40), t, r: rnd(0, 6), s: rnd(4, 7), life: 1.6 });
      return;
    }
    if (this.fall) return this.#falling(dt);
    ctx.save(); ctx.translate(tip.x, tip.y); ctx.rotate(tip.a);
    const st = this.phase === "flying" && !this.calm ? Math.exp(-(t - this.launch) * 5) : 0; ctx.scale(1 - st * .12, 1 + st * .14); this.#paws(dt); ctx.restore();
  }

  #paws(dt) {
    const { ctx, S, t, fear } = this, sp = Math.min(1.6, this.speed), n = this.calm ? 0 : 1, jit = n * fear * fear, j1 = Math.sin(t * 61) * jit, j2 = Math.sin(t * 73 + 1) * jit;
    const bend = (u, v, o) => {
      const tail = smooth(.36, 0, u) * smooth(.58, .7, v); o[1] += n * tail * Math.sin(t * (6 + sp * 5) + u * 12) * (.018 + .022 * sp); o[0] -= tail * .01 * sp;
      const nose = smooth(.7, 1, u) * smooth(.42, .52, v); o[1] += n * nose * Math.sin(t * (7 + sp * 5) - u * 9) * (.01 + .014 * sp);
      const belly = smooth(.8, .95, v) * smooth(.15, .4, u) * smooth(.8, .6, u); o[1] += n * belly * Math.sin(t * (8 + sp * 3) - u * 16) * .008 * sp;
      const head = smooth(.5, .3, v) * smooth(.12, .26, u) * smooth(.78, .62, u); o[0] += head * (n * Math.sin(t * 1.9) * .007 - .022 * smooth(.6, 1.6, sp) + j1 * .006); o[1] += head * (n * Math.sin(t * 3.1) * .005 + j2 * .005 + fear * .012);
      const ear = smooth(.2, .06, v); o[0] -= ear * sp * .014 * (1 + n * Math.sin(t * 17) * .3);
      for (const e of EYES) { const dx = u - e.x / 784, dy = v - e.y / 784, d = Math.hypot(dx, dy) / .06; if (d < 1) { const b = fear * .2 * (1 - d * d); o[0] += dx * b; o[1] += dy * b; } }
    };
    this.pup.draw(ctx, this.sp.fly, S, .42, .915, bend, this.dpr);
    // eyes follow the drop below, blink, and shrink with fear
    if (t > this.nextLook) { const f = Math.random(); this.lookTo = this.phase === "betting" ? (f < .5 ? [0, 0] : [rnd(-1, 1), rnd(-.6, .3)]) : f < .45 ? [rnd(-.3, .5), 1] : f < .75 ? [1, -.5] : [-.2, 0]; this.nextLook = t + rnd(.35, 1.5 - fear * .8); }
    this.look = this.look.map((v, i) => v + (this.lookTo[i] - v) * (1 - Math.exp(-dt * 22)));
    this.blink -= dt; if (this.blink < -.13) this.blink = rnd(1.2, 4.2) * (1 + fear * .5);
    const g = S / 784, o = [0, 0], shut = this.blink < 0;
    ctx.save(); ctx.translate(-.42 * S, -.915 * S);
    for (const e of EYES) {
      o[0] = o[1] = 0; if (this.pup.gl && this.sp.fly.tex) bend(e.x / 784, e.y / 784, o); const b = 1 + fear * .16; ctx.save(); ctx.translate(e.x * g + o[0] * S, e.y * g + o[1] * S); ctx.scale(g * b, g * b);
      if (shut) { ctx.fillStyle = "#f08a32"; ctx.beginPath(); ctx.ellipse(0, 0, e.rx + 1, e.ry + 1, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-e.rx, 2); ctx.quadraticCurveTo(0, 13, e.rx, 2); ctx.stroke(); }
      else { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc((e.px - e.x) * (1 - Math.abs(this.look[0]) * .8) + this.look[0] * (e.rx - 11), (e.py - e.y) * (1 - Math.abs(this.look[1]) * .8) + this.look[1] * (e.ry - 11), mix(6.4, 4.2, fear), 0, TAU); ctx.fill(); }
      ctx.restore();
    }
    // sweat
    if (!this.calm && Math.random() < dt * (.8 + fear * 9)) this.sweat.push({ t, r: Math.random() < .5, d: rnd(-.05, .05) });
    this.sweat = this.sweat.filter((s) => t - s.t < .55);
    for (const s of this.sweat) { const a = (t - s.t) / .55, im = s.r ? this.img.drop1 : this.img.drop2, w = im.width * g * (.7 + a * .5); ctx.globalAlpha = 1 - a * a; ctx.drawImage(im, ((s.r ? .565 : .235) + (s.r ? 1 : -1) * a * .07) * S - w / 2, (.19 + s.d - a * .06 + a * a * .06) * S, w, w * im.height / im.width); }
    ctx.globalAlpha = 1; ctx.restore();
  }

  #falling(dt) {
    const { ctx, S, W, H, t } = this, f = this.fall, a = t - f.t, T = .82, x1 = Math.max(S * .52, W * .24), y1 = H * .975, k = clamp((a - .08) / (T - .08));
    if (k < 1) {
      const x = mix(f.x, x1, k), y = mix(f.y, y1 - S * .4, k * k) - Math.sin(k * Math.PI) * H * .16; ctx.save(); ctx.translate(x, y); ctx.rotate(-k * TAU * (this.calm ? 0 : 1)); const z = 1 + Math.sin(k * Math.PI) * .06; ctx.scale(z, z);
      this.pup.draw(ctx, this.sp.fall, S, .5, .5, this.calm ? null : (u, v, o) => { const l = smooth(.6, .85, v); o[0] += l * Math.sin(a * 24 + (u > .45 ? 2 : 0)) * .03; o[1] += smooth(.36, .1, v) * Math.sin(a * 21) * .012; const arm = smooth(.3, .15, u) + smooth(.68, .8, u); o[1] += arm * smooth(.5, .62, v) * Math.sin(a * 28 + u * 5) * .04; }, this.dpr); ctx.restore(); return;
    }
    if (!f.landed) { f.landed = true; f.at = t; this.shake = Math.max(this.shake, this.calm ? 0 : .55); this.sounds?.("thud"); for (let i = 0; i < 9; i++) this.#puff(x1 + rnd(-.5, .5) * S, y1 - rnd(0, .14) * S, rnd(.35, .75)); for (let i = 0; i < 9; i++) this.bits.push({ k: "feather", x: x1 + (i % 2 ? 1 : -1) * rnd(.3, .5) * S, y: y1 - S * .3, vx: rnd(-150, 150), vy: rnd(-260, -120), t, r: rnd(0, 6), s: rnd(5, 9), life: 2.6 }); }
    const b = t - f.at, sq = this.calm ? 0 : Math.exp(-b * 5) * Math.cos(b * 17) * .26; ctx.save(); ctx.translate(x1, y1); ctx.scale(1 + sq * .7, 1 - sq);
    this.pup.draw(ctx, this.sp.land, S * 1.06, .5, .905, this.calm ? null : (u, v, o) => { const hd = smooth(.48, .3, v) * smooth(.24, .34, u) * smooth(.78, .68, u); o[0] += hd * Math.sin(b * 2.4) * .012; o[1] += hd * Math.sin(b * 2.9) * .005; }, this.dpr);
    const g = S * 1.06 / 784; if (b > .5 && (b % 1.7) < .13) { ctx.translate(-S * 1.06 * .5, -S * 1.06 * .905); ctx.scale(g, g); ctx.fillStyle = "#f08a32"; ctx.beginPath(); ctx.arc(341 + Math.sin(b * 2.4) * 9, 221, 23, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(319, 222); ctx.quadraticCurveTo(341, 233, 363, 222); ctx.stroke(); }
    ctx.restore();
  }

  /* the rug on its own, drawn to match the art */
  #rug(k) {
    const { ctx, S, t } = this, L = S * .8, pts = [], n = 14; for (let i = 0; i <= n; i++) { const u = i / n; pts.push([(u - .5) * L, (this.calm ? 0 : Math.sin(t * 13 * k - u * 7) * S * .035) - Math.sin(u * Math.PI) * -S * .05 - u * u * S * .13]); }
    const th = S * .12, path = () => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); [...pts].reverse().forEach(([x, y]) => ctx.lineTo(x - S * .05, y + th)); ctx.closePath(); };
    ctx.lineJoin = ctx.lineCap = "round";
    const tassels = (w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; for (const [i, d] of [[0, -1], [n, 1]]) for (let j = 0; j < 4; j++) { const q = j / 3, x = pts[i][0] - S * .05 * q, y = pts[i][1] + th * q; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + d * S * .055, y + Math.sin(t * 15 + j) * S * .012 + S * .012); ctx.stroke(); } };
    path(); ctx.strokeStyle = CREAM; ctx.lineWidth = S * .055; ctx.stroke(); tassels(S * .06, CREAM); tassels(S * .034, INK); tassels(S * .017, "#e0a23b");
    path(); ctx.strokeStyle = INK; ctx.lineWidth = S * .03; ctx.stroke(); ctx.fillStyle = RED; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = "#93101a"; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x - S * .03, y + th * .7) : ctx.moveTo(x - S * .03, y + th * .7)); ctx.lineTo(L, S); ctx.lineTo(-L, S); ctx.fill(); ctx.restore();
    ctx.strokeStyle = "#7d0c15"; ctx.lineWidth = S * .008; ctx.beginPath(); pts.slice(1, -1).forEach(([x, y], i) => i ? ctx.lineTo(x - S * .01, y + th * .2) : ctx.moveTo(x - S * .01, y + th * .2)); ctx.stroke();
  }

  #puff(x, y, s) { this.bits.push({ k: "puff", x, y, vx: rnd(-90, 90), vy: rnd(-60, -5), t: this.t, r: 0, s, life: .75 }); }
  #coin(x, y, delay, rain) { this.bits.push(rain && Math.random() < .6 ? { k: "coin", x: rnd(0, this.W), y: -20, vx: rnd(-20, 20), vy: rnd(40, 160), t: this.t + rnd(0, 1.6), r: rnd(0, 6), s: rnd(6, 11), life: 3 } : { k: "coin", x, y, vx: rnd(-230, 230), vy: rnd(-430, -160), t: this.t + delay, r: rnd(0, 6), s: rnd(5, 10), life: 2 }); }
  #bits(dt) {
    const { ctx, S, t } = this;
    for (const b of this.bits) {
      const a = (t - b.t) / b.life; if (a < 0) continue; b.x += b.vx * dt; b.y += b.vy * dt; ctx.save(); ctx.translate(b.x, b.y);
      if (b.k === "coin") { b.vy += 620 * dt; ctx.globalAlpha = 1 - smooth(.8, 1, a); ctx.rotate(b.r * .2); const w = Math.abs(Math.cos(t * 9 + b.r)) * b.s + 1.4; ctx.beginPath(); ctx.ellipse(0, 0, w, b.s, 0, 0, TAU); ctx.fillStyle = GOLD; ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.fill(); ctx.stroke(); if (w > b.s * .5) { ctx.beginPath(); ctx.ellipse(-w * .15, 0, w * .4, b.s * .5, 0, 0, TAU); ctx.fillStyle = "#ffe39a"; ctx.fill(); } }
      else if (b.k === "puff") { b.vx *= 1 - dt * 3; ctx.globalAlpha = 1 - a * a; const w = S * .3 * b.s * (.5 + a * .8); ctx.drawImage(this.img.puff, -w / 2, -w / 2, w, w * this.img.puff.height / this.img.puff.width); }
      else { b.vy += (60 - b.vy) * dt * 3; b.vx *= 1 - dt * 1.5; ctx.globalAlpha = 1 - smooth(.6, 1, a); ctx.rotate(b.r + Math.sin(t * 5 + b.r) * .7); ctx.beginPath(); ctx.ellipse(0, 0, b.s, b.s * .36, 0, 0, TAU); ctx.fillStyle = CREAM; ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.fill(); ctx.stroke(); }
      ctx.restore();
    }
    this.bits = this.bits.filter((b) => t - b.t < b.life);
  }
}

const back = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
function round(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function sparkle(c, x, y, r) { c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); }
function miniChute(c, r) { c.lineWidth = 1.8; c.strokeStyle = INK; c.beginPath(); for (const x of [-r, -r / 3, r / 3, r]) { c.moveTo(x, 0); c.lineTo(0, r * 1.3); } c.stroke(); c.beginPath(); c.arc(0, 0, r, Math.PI, 0); c.quadraticCurveTo(r * .66, -3, r / 3, 0); c.quadraticCurveTo(0, -3, -r / 3, 0); c.quadraticCurveTo(-r * .66, -3, -r, 0); c.closePath(); c.fillStyle = LIME; c.fill(); c.stroke(); c.beginPath(); c.arc(0, r * 1.45, 3.4, 0, TAU); c.fillStyle = "#f08a32"; c.fill(); c.stroke(); }
const ink = (c, w) => { c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = "round"; c.stroke(); };
const THING = {
  bone(c, u) { const s = 46 * u; c.beginPath(); c.moveTo(-s, -s * .22); c.lineTo(s, -s * .22); c.arc(s * 1.16, -s * .3, s * .3, Math.PI * .9, Math.PI * 2.4); c.arc(s * 1.16, s * .3, s * .3, Math.PI * 1.6, Math.PI * 3.1); c.lineTo(-s, s * .22); c.arc(-s * 1.16, s * .3, s * .3, -Math.PI * .1, Math.PI * 1.4); c.arc(-s * 1.16, -s * .3, s * .3, Math.PI * .6, Math.PI * 2.1); c.closePath(); c.fillStyle = "#e9dcc0"; ink(c, 9 * u); c.fill(); },
  ball(c, u) { const r = 74 * u; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = "#b9d944"; ink(c, 11 * u); c.fill(); c.save(); c.clip(); c.fillStyle = "#93b02f"; c.beginPath(); c.arc(r * .5, r * .5, r * 1.1, 0, TAU); c.arc(-r * .2, -r * .2, r * 1.16, 0, TAU, true); c.fill("evenodd"); c.strokeStyle = "#f6f3e2"; c.lineWidth = 8 * u; c.beginPath(); c.arc(-r * 1.15, 0, r, -1, 1); c.stroke(); c.beginPath(); c.arc(r * 1.15, 0, r, Math.PI - 1, Math.PI + 1); c.stroke(); c.restore(); },
  ring(c, u) { const r = 52 * u; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = "#f0a04b"; ink(c, 11 * u); c.fill(); c.fillStyle = "#c9762b"; for (const [x, y, q] of [[-.3, -.2, .2], [.35, .3, .26], [.1, -.55, .13]]) { c.beginPath(); c.arc(x * r, y * r, q * r, 0, TAU); c.fill(); } c.beginPath(); c.ellipse(0, 0, r * 1.75, r * .42, -.25, -.35, Math.PI + .35); ink(c, 17 * u); c.strokeStyle = "#ff6b8b"; c.lineWidth = 9 * u; c.stroke(); },
  sat(c, u) { const s = 30 * u; for (const d of [-1, 1]) { c.beginPath(); c.rect(d > 0 ? s * .9 : -s * 2.9, -s * .55, s * 2, s * 1.1); c.fillStyle = "#4f7fc4"; ink(c, 8 * u); c.fill(); c.beginPath(); for (const q of [.67, 1.33]) { const x = (d > 0 ? s * .9 : -s * 2.9) + s * q; c.moveTo(x, -s * .55); c.lineTo(x, s * .55); } ink(c, 3 * u); } c.beginPath(); c.rect(-s * .7, -s * .8, s * 1.4, s * 1.6); c.fillStyle = "#b9b4a6"; ink(c, 8 * u); c.fill(); c.beginPath(); c.arc(0, -s * 1.1, s * .5, 0, Math.PI); c.fillStyle = "#fbf6e6"; ink(c, 6 * u); c.fill(); },
};
