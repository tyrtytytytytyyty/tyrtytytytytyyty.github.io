// Pure quiz logic: shuffle, hand-written choices, mastery queue. Browser: window.GKQ, node: module.exports.
(function (root) {
  function norm(s) { return String(s).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, ""); }
  function shuffle(a, rnd) {
    rnd = rnd || Math.random; a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function part1(cards) { return cards.filter(function (c) { return c.p1 !== false; }); }
  function part2(cards) { return cards.filter(function (c) { return c.p2 !== false; }); }
  // -> {choices:[4 unique strings], correct:index}; wrong answers are hand-written per card
  function buildChoices(card, rnd) {
    var all = shuffle([card.a].concat(card.wrong), rnd);
    return { choices: all, correct: all.indexOf(card.a) };
  }
  // Mastery queue. A miss goes back in after `gap` other questions and returns until answered correctly.
  function makeQueue(cards, rnd, gap) {
    gap = gap == null ? 3 : gap;
    var q = shuffle(cards, rnd), done = {}, mastered = 0, total = cards.length;
    return {
      total: total,
      current: function () { return q.length ? q[0] : null; },
      answer: function (ok) {
        var c = q.shift();
        if (ok) { if (!done[c.id]) { done[c.id] = 1; mastered++; } }
        else q.splice(Math.min(q.length, gap), 0, c);
        return c;
      },
      // take back a miss: drop the requeued copy and count the card as mastered
      forgive: function (c) {
        for (var i = 0; i < q.length; i++) if (q[i].id === c.id) { q.splice(i, 1); break; }
        if (!done[c.id]) { done[c.id] = 1; mastered++; }
      },
      mastered: function () { return mastered; },
      remaining: function () { return q.length; },
      isDone: function () { return q.length === 0; }
    };
  }
  var api = { norm: norm, shuffle: shuffle, part1: part1, part2: part2, buildChoices: buildChoices, makeQueue: makeQueue };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.GKQ = api;
})(typeof window !== "undefined" ? window : globalThis);
