// Pure game logic for the GK quiz game. Browser: window.GKG, node: module.exports.
(function (root) {
  var LIMIT = 20; // seconds per question
  function norm(s) { return String(s).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, ""); }
  function shuffle(a, rnd) {
    rnd = rnd || Math.random; a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function playable(cards) { return cards.filter(function (c) { return c.game !== false; }); }
  function uniqAnswers(cards, exclude) {
    var seen = {}, out = [];
    cards.forEach(function (c) { var k = norm(c.a); if (k === exclude || seen[k]) return; seen[k] = 1; out.push(c.a); });
    return out;
  }
  function closest(list, target, rnd, n) {
    return list.map(function (a) { return { a: a, k: Math.abs(a.length - target.length) + rnd() * 12 }; })
      .sort(function (x, y) { return x.k - y.k; }).slice(0, n).map(function (x) { return x.a; });
  }
  // -> {choices:[4 unique strings], correct:index}
  function buildChoices(card, pool, rnd) {
    rnd = rnd || Math.random;
    var ex = norm(card.a);
    var same = uniqAnswers(pool.filter(function (c) { return c.section === card.section && c.id !== card.id; }), ex);
    var d = closest(same, card.a, rnd, 3);
    if (d.length < 3) {
      var have = {}; d.forEach(function (x) { have[norm(x)] = 1; });
      var other = uniqAnswers(pool.filter(function (c) { return c.section !== card.section; }), ex).filter(function (x) { return !have[norm(x)]; });
      d = d.concat(closest(other, card.a, rnd, 3 - d.length));
    }
    var all = shuffle(d.concat([card.a]), rnd);
    return { choices: all, correct: all.indexOf(card.a) };
  }
  function pickQuestions(cards, opt, rnd) {
    var p = playable(cards);
    if (opt.section && opt.section !== "all") p = p.filter(function (c) { return c.section === opt.section; });
    p = shuffle(p, rnd);
    return opt.count ? p.slice(0, opt.count) : p;
  }
  // speed points 500..1000, streak multiplier +10% per prior correct in a row, cap x2
  function multiplier(streak) { return Math.min(2, 1 + 0.1 * Math.max(0, streak)); }
  function points(timeLeft, limit, streak) {
    limit = limit || LIMIT;
    var frac = Math.max(0, Math.min(1, timeLeft / limit));
    return Math.round((500 + 500 * frac) * multiplier(streak));
  }
  var CHESTS = [
    { id: "gold", label: "+250 gold", add: 250 },
    { id: "bonus", label: "+100 gold", add: 100 },
    { id: "jackpot", label: "JACKPOT +500", add: 500 },
    { id: "double", label: "x2 this round", mult: 2 },
    { id: "lose", label: "Oops: -200", add: -200 },
    { id: "nothing", label: "Empty chest", add: 0 }
  ];
  function dealChests(rnd) { return shuffle(CHESTS, rnd).slice(0, 3); }
  // -> {score, delta}
  function applyChest(score, qPoints, chest) {
    var delta = chest.mult ? qPoints * (chest.mult - 1) : chest.add;
    var next = Math.max(0, score + delta);
    return { score: next, delta: next - score };
  }
  function newRun(name, questions) {
    return { name: name, qs: questions, i: 0, score: 0, streak: 0, best: 0, correct: 0, missed: [] };
  }
  // record an answer; returns points earned (before chest)
  function record(run, ok, timeLeft) {
    var card = run.qs[run.i], pts = 0;
    if (ok) { pts = points(timeLeft, LIMIT, run.streak); run.score += pts; run.streak++; run.correct++; run.best = Math.max(run.best, run.streak); }
    else { run.streak = 0; run.missed.push(card); }
    return pts;
  }
  function accuracy(run) { return run.qs.length ? Math.round(100 * run.correct / run.qs.length) : 0; }
  function insertLocal(list, entry, keep) {
    var next = list.concat([entry]).sort(function (a, b) { return b.score - a.score; }).slice(0, keep || 10);
    return next;
  }
  var api = { LIMIT: LIMIT, norm: norm, shuffle: shuffle, playable: playable, buildChoices: buildChoices, pickQuestions: pickQuestions, multiplier: multiplier, points: points, CHESTS: CHESTS, dealChests: dealChests, applyChest: applyChest, newRun: newRun, record: record, accuracy: accuracy, insertLocal: insertLocal };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.GKG = api;
})(typeof window !== "undefined" ? window : globalThis);
