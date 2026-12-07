// Name filter: slurs + common profanity, with leetspeak / spacing / punctuation / repeated-letter evasion handled.
// Same file is copied into the Worker (cipher/jrotc-class-board/src/namefilter.js). Browser: window.GKNameFilter.
(function (root) {
  // matched as substrings of the squashed name (letters only, repeats collapsed)
  var STRONG = ["niger", "niga", "nigra", "fagot", "faget", "fuck", "fuk", "shit", "bitch", "cunt", "whore", "slut", "retard", "tranny", "wetback", "hitler", "bastard", "asshole", "dumbass", "jackass", "motherfuck", "pussy", "chink", "spick", "kike", "coon", "gook", "beaner", "raghead", "towelhead", "sandnig", "dikhead", "dickhead", "cocksuck", "blowjob", "handjob", "jerkoff", "jizz", "cumshot", "rapist", "pedo", "molest"];
  // matched only as whole words (avoid false hits inside real names)
  var WORD = ["ass", "dick", "cock", "cum", "tit", "tits", "fag", "fags", "spic", "paki", "homo", "dyke", "rape", "penis", "vagina", "anus", "piss", "porn", "sex", "negro", "twat", "kys", "hoe", "thot", "nazi", "coon", "gay", "lesbo", "dildo", "boob", "boobs", "butt", "shut", "wank", "tard"];
  // real words that contain a strong stem
  var SAFE = ["nigeria", "nigerian", "niger", "snigar", "cocksure", "cumberland", "cucumber", "scunthorpe", "peacock", "hancock", "babcock", "woodcock", "raccoon", "cocoon", "tycoon", "cooncat"];
  var LEET = { "0": "o", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "9": "g", "@": "a", "$": "s", "!": "i", "|": "i", "+": "t", "€": "e", "£": "l", "(": "c", "<": "c" };
  function norm(s) { // lowercase, strip accents, map leetspeak; "1" can be i or l -> two variants
    s = String(s).normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
    var base = s.replace(/[0345789@$!|+€£(<]/g, function (c) { return LEET[c]; });
    return [base.replace(/1/g, "i"), base.replace(/1/g, "l"), base.replace(/[1l]/g, "i")];
  }
  var collapse = function (s) { return s.replace(/(.)\1+/g, "$1"); };
  var STRONGC = STRONG.map(collapse), WORDC = WORD.map(collapse);
  function bad(raw) {
    if (typeof raw !== "string") return false;
    var vars = norm(raw);
    for (var v = 0; v < vars.length; v++) {
      var t = vars[v];
      var squashed = t.replace(/[^a-z]/g, "");
      if (/k\s*k\s*k/.test(t.replace(/[^a-z]/g, "")) && /kkk/.test(squashed)) return true;
      var sc = squashed; for (var i = 0; i < SAFE.length; i++) sc = sc.split(SAFE[i]).join(" ");
      var c = collapse(sc.replace(/ +/g, " "));
      var cc = c.replace(/ /g, "");
      for (var j = 0; j < STRONGC.length; j++) if (c.indexOf(STRONGC[j]) >= 0 || (cc.indexOf(STRONGC[j]) >= 0 && STRONGC[j].length > 4)) return true;
      var toks = t.split(/[^a-z]+/).filter(Boolean);
      for (var k = 0; k < toks.length; k++) { var w = toks[k], wc = collapse(w); for (var m = 0; m < WORDC.length; m++) if (wc === WORDC[m] || w === WORD[m]) return true; }
      // spaced-out letters ("n i g g e r"): join runs of single letters and test again
      var runs = t.match(/(?:^|[^a-z])((?:[a-z][^a-z]+){2,}[a-z])(?=$|[^a-z])/g);
      if (runs) for (var r = 0; r < runs.length; r++) { var q = collapse(runs[r].replace(/[^a-z]/g, "")); for (var s2 = 0; s2 < STRONGC.length; s2++) if (q.indexOf(STRONGC[s2]) >= 0) return true; }
    }
    return false;
  }
  var api = { bad: bad };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.GKNameFilter = api;
})(typeof window !== "undefined" ? window : globalThis);
