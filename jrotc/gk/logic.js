// Pure logic for the General Knowledge book + quiz. Browser: window.GK, node: module.exports.
(function (root) {
  function norm(s) { return String(s).toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, ""); }
  function lev(a, b) {
    if (a === b) return 0;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  const STOP = new Set("the a an of to and or in on for is are was be as at by it its with that this".split(" "));
  function tokens(s) {
    return String(s).toLowerCase().replace(/&/g, " and ").split(/[^a-z0-9]+/).filter(Boolean);
  }
  const RANKS = new Set("hon gen ltg mg bg col ltc csm".split(" "));
  function sig(s) { const t = tokens(s).filter((w) => !STOP.has(w) && w.length > 1 && !RANKS.has(w)); return t.length ? t : tokens(s); }
  function tokHit(t, pool) {
    return pool.some((p) => p === t || (t.length >= 5 && p.length >= 5 && lev(p, t) <= 1) || (t.length >= 9 && lev(p, t) <= 2));
  }
  function similar(a, b) { // normalized edit distance
    if (!a || !b) return false;
    const tol = Math.max(b.length <= 4 ? 0 : 1, Math.floor(b.length * 0.15));
    return lev(a, b) <= tol;
  }
  // -> {ok:boolean, why:string}
  function grade(input, card) {
    const a = norm(input);
    if (!a) return { ok: false, why: "empty" };
    const answers = [card.a].concat(card.alt || []);
    for (const ans of answers) {
      const b = norm(ans);
      if (a === b) return { ok: true, why: "exact" };
      if (similar(a, b)) return { ok: true, why: "typo" };
    }
    if (card.any) { // "name any N of these"
      const items = card.a.split(/,|\band\b/i).map((x) => x.trim()).filter(Boolean);
      const got = items.filter((it) => {
        const n = norm(it);
        return a.includes(n) || sig(it).every((t) => tokHit(t, tokens(input)));
      }).length;
      return { ok: got >= card.any, why: "any" };
    }
    // key-term match: every significant token (or >=70% when 4+) present in the input
    const need = Array.from(new Set(sig(card.a))), have = tokens(input);
    const hit = need.filter((t) => tokHit(t, have)).length;
    const ratio = hit / need.length;
    if (need.length < 4 && sig(input).length > need.length + (need.length >= 3 ? 1 : 0)) return { ok: false, why: "extra" };
    if (need.length >= 4 ? ratio >= (need.length >= 8 ? 0.5 : 0.7) : hit === need.length) return { ok: true, why: "keyterms" };
    return { ok: false, why: "no" };
  }

  // ---- study state machine ----
  // phase: read -> quiz -> (review -> quiz)* -> done
  function newState(n) {
    const ids = Array.from({ length: n }, (_, i) => i);
    return { phase: "read", n, seen: [0], pos: 0, queue: [], wrong: [], done: [], round: 0, reviewIds: [], reviewSeen: [] };
  }
  function seenAll(s) { return s.seen.length >= s.n; }
  function readGo(s, pos) { // book page turn in read phase
    s.pos = Math.max(0, Math.min(s.n - 1, pos));
    if (!s.seen.includes(s.pos)) s.seen.push(s.pos);
    return s;
  }
  function shuffle(a, rnd) {
    rnd = rnd || Math.random; a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function startQuiz(s, rnd) {
    const ids = s.round === 0 ? Array.from({ length: s.n }, (_, i) => i) : s.reviewIds;
    s.queue = shuffle(ids, rnd); s.wrong = []; s.phase = "quiz"; return s;
  }
  function answer(s, ok) { // answers current head of queue
    const id = s.queue.shift();
    if (ok) { if (!s.done.includes(id)) s.done.push(id); } else if (!s.wrong.includes(id)) s.wrong.push(id);
    if (!s.queue.length) {
      if (!s.wrong.length) s.phase = "done";
      else { s.phase = "review"; s.round++; s.reviewIds = s.wrong.slice().sort((x, y) => x - y); s.reviewSeen = []; s.pos = 0; s.reviewSeen.push(s.reviewIds[0]); }
    }
    return id;
  }
  function reviewGo(s, k) { // k = index into reviewIds
    k = Math.max(0, Math.min(s.reviewIds.length - 1, k)); s.pos = k;
    if (!s.reviewSeen.includes(s.reviewIds[k])) s.reviewSeen.push(s.reviewIds[k]);
    return s;
  }
  function reviewComplete(s) { return s.reviewSeen.length >= s.reviewIds.length; }
  const api = { norm, lev, grade, newState, seenAll, readGo, startQuiz, answer, reviewGo, reviewComplete, shuffle };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.GK = api;
})(typeof window !== "undefined" ? window : globalThis);
