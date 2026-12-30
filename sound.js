/* Homepage sound: every cue is synthesised here with Web Audio. Off until the visitor turns it on. */
(() => {
  'use strict';
  const button = document.getElementById('sound-toggle');
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!button || !Ctx) return;
  button.hidden = false;

  // One D-based family. w: wave, f: Hz (or [from, to]), a/d/r: attack/decay/release in ms, lp: low-pass Hz, g: peak gain, gap: min ms between plays
  const CUES = {
    on:      { w: 'sine', f: [294, 440], a: 12, d: 90, r: 310, lp: 1800, g: .065, gap: 500 },
    connect: { w: 'sine', f: [587], a: 4, d: 35, r: 140, lp: 1500, g: .032, gap: 240 },
    root:    { w: 'sine', f: [147, 294], a: 25, d: 130, r: 420, lp: 900, g: .055, gap: 3000 },
    branch:  { w: 'sine', f: [440, 659], a: 8, d: 70, r: 220, lp: 1900, g: .038, gap: 600 },
    message: { w: 'triangle', f: [[392, 440]], a: 5, d: 45, r: 95, lp: 1100, g: .036, gap: 350 },
    shut:    { w: 'triangle', f: [[147, 98]], a: 3, d: 40, r: 100, lp: 550, g: .06, gap: 2000 },
    select:  { w: 'sine', f: [659], a: 5, d: 35, r: 130, lp: 2100, g: .035, gap: 180 },
    success: { w: 'sine', f: [294, 440], a: 15, d: 100, r: 350, lp: 1600, g: .045, gap: 1000 }
  };
  let ctx, master, input, on = false, live = 0, sleep;
  const last = {};

  function build() {
    ctx = new Ctx();
    master = ctx.createGain(); master.gain.value = 0;
    const high = ctx.createBiquadFilter(); high.type = 'highpass'; high.frequency.value = 65;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = .008; comp.release.value = .22;
    high.connect(comp).connect(master).connect(ctx.destination);
    input = high;
    // Ambience: two quiet sines that breathe.
    const bed = ctx.createGain(); bed.gain.value = 1;
    const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 480;
    [[146.83, .009], [220, .005]].forEach(([hz, gain]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = hz; g.gain.value = gain; o.connect(g).connect(low); o.start();
    });
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = .07; depth.gain.value = .12; lfo.connect(depth).connect(bed.gain); lfo.start();
    const swell = ctx.createGain();
    swell.gain.setValueAtTime(0, ctx.currentTime);
    swell.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.8);
    low.connect(bed).connect(swell).connect(input);
  }

  function play(name) {
    const c = CUES[name];
    if (!on || !c || !ctx || ctx.state !== 'running' || live >= 3) return;
    const now = performance.now();
    if (now - (last[name] || -1e9) < c.gap) return;
    last[name] = now;
    const t = ctx.currentTime, a = c.a / 1000, d = c.d / 1000, r = c.r / 1000;
    const env = ctx.createGain(), lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = c.lp;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(c.g, t + a);
    env.gain.linearRampToValueAtTime(c.g * .2, t + a + d);
    env.gain.linearRampToValueAtTime(0, t + a + d + r);
    lp.connect(env).connect(input);
    live++;
    c.f.forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = c.w;
      if (Array.isArray(f)) { o.frequency.setValueAtTime(f[0], t); o.frequency.linearRampToValueAtTime(f[1], t + a + d); }
      else o.frequency.value = f;
      o.connect(lp); o.start(t); o.stop(t + a + d + r + .02);
      if (!i) o.onended = () => { live--; env.disconnect(); };
    });
  }

  function fade(to, ms) {
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(to, t + ms / 1000);
  }
  button.addEventListener('click', async () => {
    on = !on;
    button.setAttribute('aria-pressed', String(on));
    button.querySelector('.sound-text').textContent = on ? 'Sound on' : 'Sound off';
    clearTimeout(sleep);
    if (on) {
      if (!ctx) build();
      await ctx.resume();
      if (!on) return;
      fade(.45, 60); play('on');
    } else if (ctx) {
      fade(0, 100); sleep = setTimeout(() => ctx.suspend(), 140);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (on) ctx.resume();
  });
  window.homeSound = { play };
})();
