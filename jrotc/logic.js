// Pure study logic. Works in browser (window.JL) and node (module.exports).
(function (root) {
  function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ""); }

  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  // Case/punctuation/space ignored. Typos: <=4 chars exact, 5-12 -> 1 edit, >12 -> 2 edits.
  function isMatch(input, answer) {
    const a = norm(input), b = norm(answer);
    if (!a) return false;
    const tol = b.length <= 4 ? 0 : b.length <= 12 ? 1 : 2;
    return lev(a, b) <= tol;
  }

  function shuffle(arr, rnd) {
    rnd = rnd || Math.random;
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // 4 choices: right answer + 3 distractors from OTHER questions' answers. Same group preferred.
  function buildChoices(item, all, rnd) {
    const seen = new Set([norm(item.a)]);
    const others = all.filter((x) => x !== item && !seen.has(norm(x.a)));
    const same = shuffle(others.filter((x) => x.group === item.group), rnd);
    const diff = shuffle(others.filter((x) => x.group !== item.group), rnd);
    const picks = [];
    for (const x of same.concat(diff)) {
      const k = norm(x.a);
      if (seen.has(k)) continue;
      seen.add(k);
      picks.push(x.a);
      if (picks.length === 3) break;
    }
    return shuffle([item.a].concat(picks), rnd);
  }

  // Drill queue. next() -> current index or -1 when every question answered correctly.
  function makeDrill(n, rnd) {
    const order = shuffle(Array.from({ length: n }, (_, i) => i), rnd);
    const queue = order.slice();
    const done = new Set();
    return {
      current() { return queue.length ? queue[0] : -1; },
      answer(correct) {
        const idx = queue.shift();
        if (correct) { done.add(idx); }
        else {
          // requeue: come back after a few others (or at the end if fewer remain)
          const pos = Math.min(queue.length, 3);
          queue.splice(pos, 0, idx);
        }
        return idx;
      },
      isDone() { return queue.length === 0; },
      correctCount() { return done.size; },
      total() { return n; },
      remaining() { return queue.length; },
    };
  }

  // US Eastern date, so "today" resets at ET midnight regardless of device TZ.
  function today(now) {
    const d = now ? new Date(now) : new Date();
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  }

  // Per-name per-day progress record. Different date -> fresh record (daily reset).
  function loadDay(stored, name, date) {
    if (stored && stored.name === name && stored.date === date) return stored;
    return { name, date, stage1: false, stage2: false };
  }
  function stageGate(day) { return !day.stage1 ? 1 : !day.stage2 ? 2 : 3; } // 3 = complete

  const api = { norm, lev, isMatch, shuffle, buildChoices, makeDrill, today, loadDay, stageGate };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.JL = api;
})(typeof window !== "undefined" ? window : globalThis);
