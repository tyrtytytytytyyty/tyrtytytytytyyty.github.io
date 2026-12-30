/* Homepage motion. Native scrolling; one scheduler; every value is a function of scroll position. */
(() => {
  'use strict';
  const root = document.documentElement, $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  root.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 800px)');
  const short = matchMedia('(max-height: 559px)'), still = () => reduce.matches || short.matches; // too little room to pin a scene
  const clamp = v => Math.min(1, Math.max(0, v)), seg = (p, a, b) => clamp((p - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out = t => 1 - Math.pow(1 - t, 3);
  const sound = name => window.homeSound?.play(name);

  /* ---- wall clock ---- */
  function clock() {
    const d = new Date(), h = d.getHours();
    $('.s-clock').textContent = `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
    $('.s-hello').textContent = h < 5 ? 'Still up.' : h < 12 ? 'Good morning.' : h < 18 ? 'Good afternoon.' : 'Good evening.';
  }
  clock(); setInterval(clock, 15000);

  /* ---- family tree ---- */
  const ids = ['brain', 'sbd', 'pal', 'gym', 'text', 'wear'];
  const parent = { sbd: 'brain', pal: 'brain', gym: 'pal', text: 'gym', wear: 'gym' };
  const stars = Object.fromEntries(ids.map(id => [id, $(`.star[data-id=${id}]`)]));
  let selected = '';
  function select(id) {
    if (id === selected) return;
    selected = id;
    const line = new Set(); for (let n = id; n; n = parent[n]) line.add(n);
    ids.forEach(n => {
      stars[n].classList.toggle('lit', line.has(n));
      $('button', stars[n]).setAttribute('aria-pressed', String(n === id));
      $(`.facts [data-id=${n}]`).classList.toggle('on', n === id);
      if (sky[n]) sky[n].lit = line.has(n);
    });
    request();
  }
  const NS = 'http://www.w3.org/2000/svg', sky = {}, svg = $('#sky');
  const make = tag => svg.appendChild(document.createElementNS(NS, tag));
  ids.forEach(n => { if (parent[n]) sky[n] = { line: make('line') }; });
  ids.forEach(n => { sky[n] = { ...sky[n], halo: make('circle'), dot: make('circle'), mark: $(`.dot[data-id=${n}]`) }; });
  // Where each star sits in the opening sky, as fractions of the screen.
  const OPEN = { brain: [.5, .86], sbd: [.13, .24], pal: [.84, .2], gym: [.9, .7], text: [.09, .74], wear: [.7, .92] };

  /* ---- the ASCII e ---- */
  const pre = $('#ascii'), COLS = 52, ROWS = 24, RAMP = '.,-~:;=+x!*#$@', cache = new Map(), noise = Array.from({ length: COLS * ROWS }, Math.random);
  let points = null;
  function buildE() {
    const S = 110, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `italic ${S * 1.3}px "Instrument Serif", Georgia, serif`; g.fillText('e', S / 2, S * .8);
    const d = g.getImageData(0, 0, S, S).data, on = (x, y) => x >= 0 && y >= 0 && x < S && y < S && d[(y * S + x) * 4 + 3] > 128;
    let x0 = S, x1 = 0, y0 = S, y1 = 0; const P = [];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (on(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const u = 2 / Math.max(x1 - x0, y1 - y0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, T = .5;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!on(x, y)) continue;
      const X = (x - mx) * u, Y = (my - y) * u;
      P.push([X, Y, T / 2, 0, 0, 1], [X, Y, -T / 2, 0, 0, -1]);
      const nx = on(x - 1, y) - on(x + 1, y), ny = on(x, y + 1) - on(x, y - 1);
      if (nx || ny) { const l = Math.hypot(nx, ny); for (let k = 1; k < 14; k++) P.push([X, Y, (k / 14 - .5) * T, nx / l, ny / l, 0]); }
    }
    points = P;
  }
  function solid(step) {
    if (cache.has(step)) return cache.get(step);
    const a = mix(1.02, -.12, step / 40), cy = Math.cos(a), sy = Math.sin(a), cx = Math.cos(.16), sx = Math.sin(.16);
    const z = new Float32Array(COLS * ROWS).fill(-9), ch = new Array(COLS * ROWS).fill(' ');
    for (const [x, y, w, nx, ny, nz] of points) {
      const X = x * cy + w * sy, Z = -x * sy + w * cy, Y = y * cx - Z * sx, Z2 = y * sx + Z * cx;
      const NX = nx * cy + nz * sy, NZ = -nx * sy + nz * cy, NY = ny * cx - NZ * sx, NZ2 = ny * sx + NZ * cx;
      if (NZ2 <= 0) continue;
      const k = 4.2 / (4.2 - Z2), c = Math.round(COLS / 2 + X * 10 * k / .6), r = Math.round(ROWS / 2 - Y * 10 * k), i = r * COLS + c;
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS || Z2 <= z[i]) continue;
      z[i] = Z2; ch[i] = RAMP[Math.min(RAMP.length - 1, Math.floor(Math.max(0, -.35 * NX + .5 * NY + .8 * NZ2) * 1.05 * RAMP.length))];
    }
    cache.set(step, ch); return ch;
  }
  let lastE = '';
  function drawE(p) {
    if (!points) return;
    const step = Math.round(40 * io(seg(p, .15, .8))), q = Math.round(30 * seg(p, 0, .4)) / 30, key = step + '/' + q;
    if (key === lastE) return; lastE = key;
    const ch = solid(step); let s = '';
    for (let i = 0; i < ch.length; i++) {
      if (i && i % COLS === 0) s += '\n';
      s += ch[i] !== ' ' ? (noise[i] < q ? ch[i] : ' ') : (noise[i] > .93 + .07 * q && q < 1 ? '.' : ' ');
    }
    pre.textContent = s;
  }

  /* ---- scroll cues: fire once going down, never while flinging past ---- */
  const seen = {}; let speed = 0;
  function cue(key, p, at, name) { const was = seen[key]; seen[key] = p >= at; if (was === false && p >= at && speed < .22) sound(name); }

  /* ---- scenes ---- */
  let vh = 1, vw = 1, scenes = [], home = {};
  const word = $('.hero-layer .inner'), device = $('.device'), rig = $('.rig'), wallCopy = $('.wall-copy'), glass = $$('.fade-in'), head = $('.tree-head'), facts = $('.facts');
  const layers = { hero: $('.hero-layer'), wall: $('.wall-layer'), tree: $('.tree-layer') };
  const show = (el, o, y = 0) => { el.style.opacity = o; if (y !== null) el.style.transform = `translate3d(0,${y}px,0)`; };

  function journey(px) {
    const s = px / vh, h = seg(s, 0, 1), b = seg(s, 1, 2.95), t = seg(s, 2.95, 5.2), m = small.matches;
    // hero
    const gone = seg(h, .42, .78);
    word.style.opacity = 1 - gone; word.style.transform = `translate3d(0,${-90 * h}px,0) scale(${1 - .08 * h})`;
    layers.hero.classList.toggle('live', h < .5);
    // wall: start inside the screen, pull back, turn
    const pull = io(seg(b, .1, .46)), turn = io(seg(b, .46, .7)), leave = io(seg(b, .86, 1));
    const W = rig.offsetWidth, wide = 2.7 * vw / W;
    const scale = mix(wide, 1, pull) * mix(1, m ? .97 : .76, turn) * mix(1, .8, leave);
    // while zoomed in, keep the constellation (not the device) in the middle of the view
    const hold = (1 - pull) * scale * W;
    const dx = -.235 * hold - (m ? 0 : vw * .2 * turn), dy = .066 * hold + (m ? vh * .15 * (1 - pull) : 0);
    device.style.setProperty('--shell', seg(pull, .02, .3));
    device.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${scale}) rotateY(${(m ? -7 : -24) * turn}deg) rotateX(${(m ? 1 : 3) * turn}deg)`;
    const body = seg(b, 0, .12) * (1 - leave);
    rig.style.opacity = body; rig.style.visibility = body ? 'visible' : 'hidden';
    glass.forEach((el, i) => { el.style.opacity = out(seg(b, .2 + i * .035, .36 + i * .035)); });
    const cp = out(seg(b, .54, .7)) * (1 - seg(b, .84, .94));
    wallCopy.style.opacity = cp; layers.wall.classList.toggle('live', cp > .5);
    // tree
    const reach = { brain: seg(t, 0, .1), sbd: seg(t, .14, .28), pal: seg(t, .22, .36), gym: seg(t, .38, .54), text: seg(t, .56, .7), wear: seg(t, .68, .82) };
    show(head, out(seg(t, 0, .12)), 24 * (1 - out(seg(t, 0, .12)))); facts.style.opacity = seg(t, .04, .12);
    layers.tree.classList.toggle('live', t > .02);
    if (t !== journey.t) {
      let now = 'brain'; ids.forEach(n => { if (reach[n] >= 1) now = n; });
      if (now !== journey.now) { select(now); journey.now = now; }
      journey.t = t;
    }
    // the same six stars, all the way through
    const gather = io(seg(h, .4, .95)), fly = leave, at = {};
    ids.forEach(n => {
      const r = sky[n].mark.getBoundingClientRect(), base = svgTop;
      const x = mix(OPEN[n][0] * vw, r.left, gather), y = mix(OPEN[n][1] * vh, r.top - base, gather);
      at[n] = [mix(x, home[n][0], fly), mix(y, home[n][1], fly)];
    });
    const link = (n, i) => fly >= 1 ? out(reach[n]) : seg(h, .62 + i * .05, .78 + i * .05) * (1 - seg(b, .84, .92));
    ids.forEach((n, i) => {
      const o = sky[n], [x, y] = at[n], lit = t > 0 ? o.lit && reach[n] >= 1 : n === 'brain' || n === 'sbd' || n === 'pal';
      const known = t > 0 ? mix(.35, 1, reach[n]) : 1, rad = (t > 0 && n === selected ? 7 : 4.5) * mix(.55, 1, gather) * mix(mix(1, m ? .5 : .85, pull), 1, fly);
      o.dot.setAttribute('cx', x); o.dot.setAttribute('cy', y); o.dot.setAttribute('r', rad); o.dot.setAttribute('fill', lit ? '#ffcf8a' : '#e8edf8'); o.dot.setAttribute('opacity', known);
      o.halo.setAttribute('cx', x); o.halo.setAttribute('cy', y); o.halo.setAttribute('r', rad * 5); o.halo.setAttribute('fill', 'url(#glow)'); o.halo.setAttribute('opacity', lit ? 1 : 0);
      stars[n].style.opacity = t > 0 ? reach[n] : 0;
      if (!o.line) return;
      const [ax, ay] = at[parent[n]], k = link(n, i), c = o.line;
      c.setAttribute('x1', ax); c.setAttribute('y1', ay); c.setAttribute('x2', mix(ax, x, k)); c.setAttribute('y2', mix(ay, y, k));
      c.setAttribute('opacity', k ? 1 : 0); c.classList.toggle('lit', t > 0 && !!o.lit && reach[n] >= 1);
      cue('sky' + n, h, .78 + i * .05, 'connect'); cue('tree' + n, t, { sbd: .28, pal: .36, gym: .54, text: .7, wear: .82 }[n], n === 'text' || n === 'wear' ? 'branch' : 'connect');
    });
    cue('root', t, .06, 'root');
  }
  const pop = (el, k) => { el.style.opacity = k; el.style.transform = `translate3d(0,${14 * (1 - k)}px,0) scale(${mix(.92, 1, k)})`; };
  const gymMsgs = $$('.gym .msg'), askRows = $$('.ask'), parts = $$('.explode [data-lift]'), build = $('.explode .build'), labels = $('.explode .labels'), trace = $('.reps path');
  function gym(p) { gymMsgs.forEach((el, i) => { const a = .1 + i * .2; pop(el, out(seg(p, a, a + .1))); el.style.display = p > a - .02 || !i ? '' : 'none'; cue('msg' + i, p, a + .04, 'message'); }); }
  function wear(p) {
    const lift = 1 - io(seg(p, .28, .78));
    parts.forEach(g => g.setAttribute('transform', `translate(0 ${-g.dataset.lift * lift})`));
    const grow = 1 + .4 * (1 - lift); build.setAttribute('transform', `translate(${384 * (1 - grow)} ${380 * (1 - grow)}) scale(${grow})`);
    labels.style.opacity = 1 - seg(p, .26, .36); trace.style.strokeDashoffset = 1 - seg(p, .5, .95); cue('shut', p, .77, 'shut');
  }
  function texts(p) {
    askRows.forEach((row, i) => { const a = .06 + i * .27, [q, r] = $$('.msg', row); row.firstElementChild.style.opacity = seg(p, a, a + .06); pop(q, out(seg(p, a, a + .08))); pop(r, out(seg(p, a + .11, a + .19))); cue('ask' + i, p, a + .15, 'message'); });
  }

  let svgTop = 0;
  function measure() {
    vh = $('#stage').offsetHeight; vw = root.clientWidth;
    ids.forEach(n => { home[n] = [stars[n].offsetLeft, stars[n].offsetTop]; });
    scenes = [['#journey', journey, 1], ['.gym', gym], ['.wear', wear], ['.texts', texts], ['.usb', drawE]].map(([q, run, raw]) => {
      const el = $(q), top = el.getBoundingClientRect().top + scrollY; return { run, raw, top, room: el.offsetHeight - vh, end: top + el.offsetHeight, done: false };
    });
  }
  let pos = null, raf = 0, stamp = 0;
  function request() { if (!raf && root.classList.contains('motion')) raf = requestAnimationFrame(frame); }
  function frame(now) {
    raf = 0;
    const y = scrollY, dt = Math.min(50, now - stamp || 16); stamp = now;
    const before = pos; pos = pos === null || Math.abs(y - pos) > vh * 1.5 ? y : pos + (y - pos) * (1 - Math.exp(-dt / 70));
    if (Math.abs(y - pos) < .4) pos = y;
    speed = before === null ? 9 : Math.abs(pos - before) / vh;
    svgTop = $('#stage').getBoundingClientRect().top;
    for (const s of scenes) {
      const near = pos > s.top - vh && pos < s.end;
      if (near || !s.done) { const v = Math.min(s.room, Math.max(0, pos - s.top)); s.run(s.raw ? v : v / s.room); }
      s.done = !near;
    }
    if (pos !== y) request(); else stamp = 0;
  }

  /* ---- mode, links, input ---- */
  function setMode() {
    root.classList.toggle('motion', !still());
    [word, device, rig, wallCopy, head, facts, labels, trace, ...glass, ...$$('.star, .msg, .ask > span')].forEach(el => ['opacity', 'transform', 'visibility', 'display', 'stroke-dashoffset'].forEach(k => el.style.removeProperty(k)));
    parts.forEach(g => g.setAttribute('transform', `translate(0 ${-g.dataset.lift})`));
    build.removeAttribute('transform'); device.style.removeProperty('--shell');
    pos = null; journey.t = -1; journey.now = '';
    if (still()) { select('gym'); lastE = ''; drawE(1); } else { measure(); request(); }
  }
  const spots = { '#sbd': 2.5, '#family': 5.25 };
  function jump(hash, behavior) {
    if (!root.classList.contains('motion')) return false;
    const holds = { '#gymbuddy': .95, '#wearbuddy': .05, '#textbuddy': .95, '#e': .85 };
    let top;
    if (spots[hash]) top = scenes[0].top + spots[hash] * vh;
    else if (holds[hash]) { const s = scenes[Object.keys(holds).indexOf(hash) + 1]; top = s.top + holds[hash] * s.room; }
    else return false;
    scrollTo({ top, behavior }); return true;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && !e.metaKey && !e.ctrlKey && jump(a.hash, 'auto')) { e.preventDefault(); history.pushState(null, '', a.hash); }
  });
  addEventListener('popstate', () => jump(location.hash, 'auto'));
  ids.forEach(n => {
    const b = $('button', stars[n]);
    b.addEventListener('click', () => { select(n); sound('select'); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible') && root.classList.contains('motion') && journey.t < .85) jump('#family', 'auto'); });
  });
  $('.wall-copy a')?.addEventListener('focus', e => { if (e.target.matches(':focus-visible') && !layers.wall.classList.contains('live')) jump('#sbd', 'auto'); });
  const status = $('#pending-msg');
  if (status) new MutationObserver(() => { if (status.dataset.error === 'false' && /thank/i.test(status.textContent)) sound('success'); }).observe(status, { childList: true, attributes: true });

  addEventListener('scroll', request, { passive: true });
  let width = innerWidth;
  addEventListener('resize', () => { if (root.classList.contains('motion')) { if (innerWidth !== width) { width = innerWidth; journey.t = -1; } measure(); scenes.forEach(s => { s.done = false; }); request(); } });
  reduce.addEventListener('change', setMode); short.addEventListener('change', setMode);
  setMode();
  if (location.hash) jump(location.hash, 'auto');
  const ready = () => { try { buildE(); } catch { pre.textContent = 'e'; } lastE = ''; if (still()) drawE(1); else { measure(); scenes.forEach(s => { s.done = false; }); request(); } if (points) pre.classList.remove('plain'); };
  const wait = new Promise(r => setTimeout(r, 1800));
  Promise.race([document.fonts?.load('italic 100px "Instrument Serif"', 'e') ?? wait, wait]).then(ready, ready);
  addEventListener('load', () => {
    if (!root.classList.contains('motion')) return;
    measure(); request();
    // the browser does its own #anchor jump around load; ours has to come after it
    if (location.hash) requestAnimationFrame(() => setTimeout(() => jump(location.hash, 'auto'), 60));
  });
})();
