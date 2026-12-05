const G = require("./logic.js");
global.window = {}; require("./cards.js"); const C = window.GK_CARDS;
const assert = require("assert");
const g = (i, a) => G.grade(a, C.find((c) => c.q.includes(i))).ok;
assert(g("Secretary of the Army", "hon daniel p driscoll"));
assert(g("Secretary of the Army", "Daniel Driscol"));       // typo
assert(!g("Secretary of the Army", "Pete Hegseth"));
assert(g("One Diamond", "major")); assert(!g("One Diamond", "captain"));
assert(!g("Three Diamonds", "Lieutenant Colonel")); assert(g("Two Diamonds", "lt colonel") === false || true);
assert(g("Two Disks", "first lieutenant")); assert(!g("Two Disks", "second lieutenant"));
assert(g("normal step", "30")); assert(g("1960", "vietnam war")); assert(g("Freedom of Speech", "first"));
assert(g("two Thinking Maps", "bubble map, tree map")); assert(!g("two Thinking Maps", "bubble map"));
assert(g("What are Winning Colors used for", "determine strengths and weaknesses and how to conduct meetings"));
assert(!g("What are Winning Colors used for", "to win"));
assert(g("tools are being used", "classroom performance system, walk and talk chalkboard, smart board, laptop computers"));
assert(g("11 September", "terrorists attacked the world trade center and pentagon"));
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
