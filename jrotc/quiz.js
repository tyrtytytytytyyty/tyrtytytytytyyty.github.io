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
    var NEED = 2, miss = {}, streak = {}, q = shuffle(cards, rnd), done = {}, mastered = 0, total = cards.length;
    return {
      total: total,
      current: function () { return q.length ? q[0] : null; },
      // First-try correct = mastered. A miss wipes the card's progress: it comes back (new shuffle) and
      // must then be answered correctly NEED times in a row on separate later attempts. Blind guessing never pays.
      answer: function (ok) {
        var c = q.shift();
        if (ok) {
          if (!miss[c.id]) { if (!done[c.id]) { done[c.id] = 1; mastered++; } }
          else { streak[c.id] = (streak[c.id] || 0) + 1; if (streak[c.id] >= NEED) { if (!done[c.id]) { done[c.id] = 1; mastered++; } } else q.splice(Math.min(q.length, gap), 0, c); }
        } else { miss[c.id] = 1; streak[c.id] = 0; q.splice(Math.min(q.length, gap), 0, c); }
        return c;
      },
      // how many more clean answers this card still needs after a miss (0 = none / mastered)
      need: function (c) { return done[c.id] || !miss[c.id] ? 0 : NEED - (streak[c.id] || 0); },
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
