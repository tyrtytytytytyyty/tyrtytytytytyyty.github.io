// Local typed-answer grading. Browser: window.GKGrade, node: module.exports.
(function (root) {
  var STOP = new Set("the a an of to and or in on for is are was be as at by it its with that this your you".split(" "));
  var RANKS = new Set("hon gen ltg mg bg col ltc csm sgm maj cpt r".split(" "));
  var TITLES = new Set(["president", "secretary", "mr", "mrs", "sir", "dr"]);
  var ALIAS = { sgt: "sergeant", lt: "lieutenant", "1st": "first", "2nd": "second", pvt: "private", cpl: "corporal", col: "colonel" };
  // "Junior Reserve Officer Training Corps" and "JROTC" count as the same thing inside a longer answer (off when the question asks what JROTC stands for)
  var EXPAND = true;
  function expand(s) { s = String(s); return EXPAND ? s.replace(/\bjunior\s+reserve\s+officers?'?\s+training\s+corps\b/gi, "JROTC").replace(/\bj\.\s?r\.\s?o\.\s?t\.\s?c\.?/gi, "JROTC") : s; }
  function norm(s) { return expand(s).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, ""); }
  function lev(a, b) {
    if (a === b) return 0;
    var prev = []; for (var i = 0; i <= b.length; i++) prev[i] = i;
    for (i = 1; i <= a.length; i++) {
      var cur = [i];
      for (var j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  function tokens(s, noAlias) {
    return expand(s).toLowerCase().replace(/&/g, " and ").split(/[^a-z0-9]+/).filter(Boolean).map(function (t) { return noAlias ? t : (ALIAS[t] || t); });
  }
  // fuzzy per word: exact, or both alphabetic with length >= 5 and similarity >= 0.85
  function tokMatch(a, b) {
    if (a === b) return true;
    if (a.length < 5 || b.length < 5 || /\d/.test(a + b)) return false;
    return 1 - lev(a, b) / Math.max(a.length, b.length) >= 0.85;
  }
  function has(list, t) { return list.some(function (x) { return tokMatch(x, t); }); }
  function key(s, noAlias) {
    var seen = {}, out = [];
    tokens(s, noAlias).forEach(function (t) { if (STOP.has(t) || (t.length < 2 && !/\d/.test(t)) || seen[t]) return; seen[t] = 1; out.push(t); });
    return out;
  }
  function generalMatch(input, answer) {
    var k = key(answer), inp = key(input);
    if (!inp.length) return false;
    var miss = k.filter(function (t) { return !has(inp, t); }).length;
    var extra = inp.filter(function (t) { return !has(k, t); }).length;
    return miss <= (k.length >= 8 ? 1 : 0) && extra <= (k.length >= 5 ? 1 : 0);
  }
  function personMatch(input, answer) {
    var at = tokens(answer, true).filter(function (t) { return !TITLES.has(t); });
    var ansRanks = at.filter(function (t) { return RANKS.has(t); });
    var name = at.filter(function (t) { return !RANKS.has(t) && t.length > 1; });
    var it = tokens(input, true).filter(function (t) { return !TITLES.has(t); });
    var inRanks = it.filter(function (t) { return RANKS.has(t) && t !== "r"; });
    if (inRanks.some(function (r) { return ansRanks.indexOf(r) < 0; })) return false; // wrong rank
    var inName = it.filter(function (t) { return !RANKS.has(t) && t.length > 1 && !STOP.has(t); });
    if (!inName.length || !name.length) return false;
    if (!inName.every(function (t) { return has(name, t); })) return false;
    return has(inName, name[name.length - 1]); // surname required
  }
  // -> {ok, why, missing?}
  function gradeLocal(input, card) {
    EXPAND = !/what does jrotc stand for/i.test(card.q || "");
    var a = norm(input);
    if (!a) return { ok: false, why: "empty" };
    if (card.items) {
      var inp = key(input);
      var missing = card.items.filter(function (variants) {
        return !variants.some(function (v) { var k = key(v); return k.every(function (t) { return has(inp, t); }); });
      }).map(function (v) { return v[0]; });
      return { ok: !missing.length, why: "items", missing: missing };
    }
    var variants = [card.a].concat(card.accept || []);
    for (var i = 0; i < variants.length; i++) if (a === norm(variants[i])) return { ok: true, why: "exact" };
    if (card.person) return { ok: personMatch(input, card.a), why: "person" };
    for (i = 0; i < variants.length; i++) if (generalMatch(input, variants[i])) return { ok: true, why: "keywords" };
    return { ok: false, why: "no" };
  }
  var api = { norm: norm, lev: lev, tokens: tokens, tokMatch: tokMatch, gradeLocal: gradeLocal };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.GKGrade = api;
})(typeof window !== "undefined" ? window : globalThis);
