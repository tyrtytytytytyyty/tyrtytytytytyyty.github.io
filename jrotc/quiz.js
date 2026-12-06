// Pure quiz logic. Browser: window.GKQ, node: module.exports.
(function (root) {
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
  // -> {choices:[4 unique strings], correct:index}; distractors come from the same section first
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
  // fresh run over a section (or "all"), shuffled
  function startRun(cards, section, rnd) {
    var p = playable(cards);
    if (section && section !== "all") p = p.filter(function (c) { return c.section === section; });
    return { qs: shuffle(p, rnd), i: 0, correct: 0, missed: [] };
  }
  // rerun containing only the missed cards, reshuffled
  function missedRun(run, rnd) { return { qs: shuffle(run.missed, rnd), i: 0, correct: 0, missed: [] }; }
  function record(run, ok) { var c = run.qs[run.i]; if (ok) run.correct++; else run.missed.push(c); run.i++; return run.i >= run.qs.length; }
  var api = { norm: norm, shuffle: shuffle, playable: playable, buildChoices: buildChoices, startRun: startRun, missedRun: missedRun, record: record };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.GKQ = api;
})(typeof window !== "undefined" ? window : globalThis);
