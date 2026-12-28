/* inu.bet Originals: all sound, made in code. No files to load or license.
   One music track only: three layers of the same loop, cut from the same clock, so they can never clash.
   Effects sit in the same key (D minor) and the music dips under the big ones. */

const BPM = 104, BEAT = 60 / BPM, BARS = 8, LOOP = BARS * 4 * BEAT, RATE = 44100;
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

export class GameAudio {
  constructor() { this.music = true; this.effects = true; this.muted = false; this.ctx = null; this.level = 0; this.on = false; }

  /** Call from a tap or key press. Browsers allow sound only after one. */
  async unlock() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    const squash = c.createDynamicsCompressor(); squash.threshold.value = -14; squash.ratio.value = 4; squash.connect(c.destination);
    this.master = gain(c, this.muted ? 0 : .9, squash);
    this.fx = gain(c, this.effects ? 1 : 0, this.master);
    this.musicSwitch = gain(c, this.music ? 1 : 0, this.master);
    this.duck = gain(c, 1, this.musicSwitch);
    this.tone = c.createBiquadFilter(); this.tone.type = "lowpass"; this.tone.frequency.value = 900; this.tone.connect(this.duck);
    this.noise = noiseBuffer(c, 2);
    this.wind = c.createBufferSource(); this.wind.buffer = this.noise; this.wind.loop = true;
    this.windTone = c.createBiquadFilter(); this.windTone.type = "bandpass"; this.windTone.frequency.value = 300; this.windTone.Q.value = .7;
    this.windGain = gain(c, 0, this.fx); this.wind.connect(this.windTone).connect(this.windGain); this.wind.start();
    if (c.state === "suspended") c.resume().catch(() => {});
    const layers = await renderLayers(); if (!this.ctx) return;
    this.layers = layers; this.on = true; this.#play(); this.intensity(this.level, true);
  }
  #play() {
    const t = this.ctx.currentTime + .05; this.stopMusic(0);
    this.voices = this.layers.map((buffer) => {
      const s = this.ctx.createBufferSource(), g = gain(this.ctx, 0, this.tone); s.buffer = buffer; s.loop = true; s.connect(g); s.start(t); return { s, g };
    });
  }
  stopMusic(slow = .5) {
    if (!this.voices) return; const t = this.ctx.currentTime;
    for (const { s, g } of this.voices) {
      if (slow) { s.playbackRate.setValueAtTime(1, t); s.playbackRate.linearRampToValueAtTime(.25, t + slow); g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + slow); }
      s.stop(t + slow + .02);
    }
    this.voices = null;
  }
  /** 0 = waiting, 1 = taking off, up to 4 = far too high. */
  intensity(level, now = false) {
    if (!now && level === this.level) return; this.level = level;
    if (!this.on) return; if (!this.voices) this.#play();
    const t = this.ctx.currentTime, k = now ? .05 : .5;
    [.68, level >= 1 ? .54 : 0, level >= 2 ? (level >= 3 ? .6 : .38) : 0].forEach((v, i) => this.voices[i].g.gain.setTargetAtTime(v, t, k));
    this.tone.frequency.setTargetAtTime([950, 2600, 5200, 9000, 15000][level] ?? 15000, t, k);
  }
  setWind(x) { if (!this.ctx) return; const t = this.ctx.currentTime; this.windGain.gain.setTargetAtTime(x * .2, t, .15); this.windTone.frequency.setTargetAtTime(260 + 900 * x, t, .2); }
  dip(to = .35, hold = .9) { if (!this.ctx) return; const g = this.duck.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, .03); g.setTargetAtTime(1, t + hold, .4); }

  set(key, value) {
    this[key] = value; if (!this.ctx) return; const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : .9, t, .02); this.fx.gain.setTargetAtTime(this.effects ? 1 : 0, t, .02); this.musicSwitch.gain.setTargetAtTime(this.music ? 1 : 0, t, .05);
  }
  /** Quiet while the tab is hidden. */
  pause(hidden) { if (this.ctx) (hidden ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }

  play(name, arg) {
    if (!this.ctx || this.muted || !this.effects || this.ctx.state !== "running") return;
    const c = this.ctx, t = c.currentTime + .005, o = this.fx; ({
      tap: () => pluck(c, o, t, 74, .12, .06),
      bet: () => { pluck(c, o, t, 62, .3, .18); coin(c, o, t + .05, 86, .16); },
      cancel: () => { pluck(c, o, t, 65, .2, .12); pluck(c, o, t + .08, 62, .2, .14); },
      count: () => wood(c, o, t, arg === 1 ? 81 : 74, .3),
      takeoff: () => { sweep(c, o, t, this.noise, 250, 2600, .7, .35); slide(c, o, t, 50, 69, .45, .16, "triangle"); },
      milestone: () => { bell(c, o, t, 81, .11, .5); bell(c, o, t + .09, 86, .11, .7); },
      others: () => coin(c, o, t, 93, .035),
      win: () => {
        this.dip(.3, arg >= 1000 ? 1.8 : 1.1); sweep(c, o, t, this.noise, 1400, 180, .32, .5); // the canopy opens
        const run = [74, 78, 81, 86, 90, 93]; run.forEach((n, i) => { bell(c, o, t + .12 + i * .065, n, .17, .6); coin(c, o, t + .14 + i * .065, n + 7, .06); });
        [62, 66, 69, 74].forEach((n) => horn(c, o, t + .5, n, .085, arg >= 1000 ? 1.3 : .7));
        const coins = Math.min(26, 6 + Math.floor(arg / 60)); for (let i = 0; i < coins; i++) coin(c, o, t + .55 + i * .055 + Math.random() * .03, 86 + [0, 4, 7, 12][i % 4], .05);
      },
      rip: () => { this.dip(.2, 1.2); for (let i = 0; i < 7; i++) sweep(c, o, t + i * .022, this.noise, 900 + i * 420, 1500 + i * 500, .05, .34); slide(c, o, t + .16, 81, 45, .75, .12, "triangle", 7); },
      thud: () => { boom(c, o, t, 85, 38, .32, .6); sweep(c, o, t, this.noise, 900, 140, .3, .45); },
    })[name]?.();
  }
}

/* ---------- small instruments ---------- */
function gain(c, v, to) { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
function env(c, to, t, peak, attack, len) { const g = gain(c, 0, to); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(.0004, t + len); g.gain.linearRampToValueAtTime(0, t + len + .01); return g; }
function osc(c, to, t, type, f, len) { const x = c.createOscillator(); x.type = type; x.frequency.setValueAtTime(f, t); x.connect(to); x.start(t); x.stop(t + len + .02); return x; }
function noiseBuffer(c, s) { const b = c.createBuffer(1, s * c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function pluck(c, o, t, n, v, len) { const f = c.createBiquadFilter(), g = env(c, o, t, v, .003, len); f.type = "lowpass"; f.frequency.setValueAtTime(hz(n) * 7, t); f.frequency.exponentialRampToValueAtTime(hz(n) * 1.5, t + len); f.connect(g); osc(c, f, t, "triangle", hz(n), len); osc(c, gain(c, .25, f), t, "sawtooth", hz(n), len); }
function wood(c, o, t, n, v) { const g = env(c, o, t, v, .001, .09); osc(c, g, t, "sine", hz(n), .1); osc(c, gain(c, .4, g), t, "sine", hz(n) * 2.7, .1); }
function bell(c, o, t, n, v, len) { osc(c, env(c, o, t, v, .002, len), t, "sine", hz(n), len); osc(c, env(c, o, t, v * .35, .002, len * .5), t, "sine", hz(n) * 3.01, len * .5); }
function coin(c, o, t, n, v) { const g = env(c, o, t, v, .001, .22); osc(c, g, t, "sine", hz(n) * 2, .22); osc(c, gain(c, .5, g), t, "sine", hz(n) * 5.42, .22); }
function horn(c, o, t, n, v, len) { const f = c.createBiquadFilter(), g = env(c, o, t, v, .03, len); f.type = "lowpass"; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(2600, t + .08); f.frequency.linearRampToValueAtTime(900, t + len); f.connect(g); osc(c, f, t, "sawtooth", hz(n), len); osc(c, f, t, "sawtooth", hz(n) * 1.006, len); }
function slide(c, o, t, a, b, len, v, type, wobble = 0) { const x = osc(c, env(c, o, t, v, .02, len), t, type, hz(a), len); x.frequency.exponentialRampToValueAtTime(hz(b), t + len); if (wobble) { const l = c.createOscillator(), g = gain(c, 18, x.frequency); l.frequency.value = wobble; l.connect(g); l.start(t); l.stop(t + len); } }
function sweep(c, o, t, buffer, a, b, len, v) { const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = buffer; f.type = "bandpass"; f.Q.value = 1.1; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + len); s.connect(f).connect(env(c, o, t, v, .008, len)); s.start(t, Math.random()); s.stop(t + len + .02); }
function boom(c, o, t, a, b, len, v) { const x = osc(c, env(c, o, t, v, .003, len), t, "sine", a, len); x.frequency.exponentialRampToValueAtTime(b, t + len * .6); }

/* ---------- the track: sneaky heist loop, 8 bars, D minor, swung ---------- */
export async function renderLayers() {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, samples = Math.round(LOOP * RATE), tail = RATE;
  const at = (beat) => { const b = Math.floor(beat), f = beat - b; return (b + (f === .5 ? .62 : f === .25 ? .31 : f === .75 ? .81 : f)) * BEAT; };
  const make = async (draw) => {
    const c = new OAC(1, samples + tail, RATE); draw(c, c.destination, noiseBuffer(c, 1)); const b = await c.startRendering();
    const d = b.getChannelData(0), out = c.createBuffer(1, samples, RATE), e = out.getChannelData(0); // the tail wraps to the start: no gap in the loop
    for (let i = 0; i < samples; i++) e[i] = d[i] + (i < tail ? d[samples + i] : 0);
    return out;
  };
  const roots = [38, 38, 34, 33, 38, 38, 31, 33]; // D D Bb A  D D G A
  const base = make((c, o, n) => {
    roots.forEach((r, bar) => {
      const b = bar * 4, line = bar % 2 ? [[0, 0], [1, 7], [1.5, 0], [2.5, 12], [3, 10], [3.5, 7]] : [[0, 0], [1.5, 0], [2, 3], [2.5, 5], [3.5, 7]];
      line.forEach(([p, s]) => { pluck(c, o, at(b + p), r + s, .5, .34); osc(c, env(c, o, at(b + p), .22, .006, .3), at(b + p), "sine", hz(r + s), .3); });
      [1, 3].forEach((p) => { sweep(c, o, at(b + p), n, 1900, 1500, .07, .5); sweep(c, o, at(b + p) + .012, n, 2400, 1700, .05, .35); }); // finger snaps
      for (let p = 0; p < 4; p += .5) sweep(c, o, at(b + p), n, 6500, 7000, .03, p % 1 ? .16 : .07);
    });
  });
  const mid = make((c, o, n) => {
    const tune = [[0, 74], [.5, 77], [1.5, 76], [2, 74], [3.5, 69], [4, 70], [4.5, 74], [5.5, 72], [6, 69], [7.5, 68], [8, 69], [8.5, 74], [9.5, 77], [10, 81], [11.5, 80], [12, 81], [13, 79], [13.5, 77], [14, 76], [15, 73], [15.5, 69]];
    [0, 16].forEach((s) => tune.forEach(([p, m]) => { wood(c, o, at(s + p), m, .24); osc(c, env(c, o, at(s + p), .15, .004, .3), at(s + p), "triangle", hz(m), .3); }));
    for (let b = 0; b < 32; b++) { if (b % 4 === 0 || b % 4 === 2) boom(c, o, at(b), 120, 44, .22, .55); if (b % 8 === 7) boom(c, o, at(b + .5), 120, 44, .2, .4); }
  });
  const high = make((c, o, n) => {
    const chords = [[62, 65, 69], [62, 65, 69], [62, 65, 70], [61, 64, 69], [62, 65, 69], [62, 65, 69], [62, 67, 70], [61, 64, 69]];
    chords.forEach((ch, bar) => {
      const b = bar * 4; [.5, 1.5, 2.75, 3.5].forEach((p) => ch.forEach((m) => horn(c, o, at(b + p), m, .055, .16)));
      for (let q = 0; q < 16; q++) { const p = q / 4; pluck(c, o, at(b + p), ch[q % 3] + 12, q % 4 ? .07 : .12, .1); sweep(c, o, at(b + p), n, 8000, 7500, .025, q % 2 ? .07 : .13); }
      [1, 3].forEach((p) => sweep(c, o, at(b + p), n, 1500, 900, .13, .5));
    });
  });
  return Promise.all([base, mid, high]);
}
