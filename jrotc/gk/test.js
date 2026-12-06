const G = require("./logic.js");
global.window = {}; require("./cards.js"); const C = window.GK_CARDS;
const assert = require("assert");
const g = (i, a) => G.grade(a, C.find((c) => c.q.includes(i))).ok;
assert(g("Army Chief of Staff", "gen christopher laneve"));
assert(g("Army Chief of Staff", "Christopher Laneve"));
assert(!g("Army Chief of Staff", "Randy George"));
assert(g("Secretary of the Army", "Daniel Driscol"));       // typo
assert(!g("Secretary of the Army", "Pete Hegseth"));
assert(g("CG USAREC", "Johnny Davis")); assert(g("who is the Army Instructor", "Jonathan Napier"));
assert(g("normal cadence", "120")); assert(g("full step", "30")); assert(!g("backward step", "30"));
assert(g("foot do you step off", "left")); assert(g("command of halt", "either"));
assert(g("What does JROTC stand for", "junior reserve officer training corps"));
assert(g("seven Army values", "loyalty duty respect selfless service honor integrity personal courage"));
assert(!g("seven Army values", "loyalty duty"));
assert(g("S-3", "operations and training"));
assert(!G.grade("", C[0]).ok);
// state machine
const N = C.length, s = G.newState(N);
assert(!G.seenAll(s)); for (let i = 1; i < N; i++) G.readGo(s, i); assert(G.seenAll(s));
G.startQuiz(s, () => 0.5); assert.equal(s.queue.length, N);
let k = 0; while (s.phase === "quiz") { G.answer(s, k++ >= 3); } // first 3 wrong
assert.equal(s.phase, "review"); assert.equal(s.reviewIds.length, 3);
assert(!G.reviewComplete(s)); G.reviewGo(s, 1); G.reviewGo(s, 2); assert(G.reviewComplete(s));
G.startQuiz(s); assert.equal(s.queue.length, 3);
G.answer(s, false); G.answer(s, true); G.answer(s, true); assert.equal(s.phase, "review"); assert.equal(s.reviewIds.length, 1);
G.reviewGo(s, 0); G.startQuiz(s); G.answer(s, true); assert.equal(s.phase, "done"); assert.equal(s.done.length, N);
console.log("all tests passed, cards:", N);
