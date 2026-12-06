const assert = require("assert");
const Q = require("./quiz.js");
global.window = {}; require("./cards.js"); const C = window.GK_CARDS;
const P = Q.playable(C);
assert.equal(P.length, 40);
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// distractors: 4 unique choices, correct included exactly once
for (let r = 0; r < 20; r++) for (const c of P) {
  const b = Q.buildChoices(c, P, rnd);
  assert.equal(b.choices.length, 4, c.q);
  assert.equal(new Set(b.choices.map(Q.norm)).size, 4, c.q + " dup");
  assert.equal(b.choices[b.correct], c.a);
}
const ch = P.find((c) => c.section === "Chain of Command");
const secAns = new Set(P.filter((c) => c.section === ch.section).map((c) => c.a));
assert(Q.buildChoices(ch, P, rnd).choices.every((x) => secAns.has(x)));
// shuffle
const a = [1, 2, 3, 4, 5, 6, 7, 8], s = Q.shuffle(a, rnd);
assert.deepEqual(s.slice().sort(), a); assert.deepEqual(a, [1, 2, 3, 4, 5, 6, 7, 8]);
assert.notDeepEqual(Q.shuffle(a, () => 0), a);
// runs
let run = Q.startRun(C, "all", rnd); assert.equal(run.qs.length, 40);
assert(Q.startRun(C, "Drill and Ceremony", rnd).qs.every((c) => c.section === "Drill and Ceremony"));
let done = false, k = 0; while (!done) { done = Q.record(run, k++ % 4 !== 0); }
assert.equal(run.correct + run.missed.length, 40); assert.equal(run.missed.length, 10);
// missed-only rerun
const re = Q.missedRun(run, rnd);
assert.equal(re.qs.length, 10); assert.deepEqual(re.qs.map((c) => c.id).sort(), run.missed.map((c) => c.id).sort());
assert.equal(re.i, 0); assert.equal(re.missed.length, 0);
done = false; while (!done) done = Q.record(re, true);
assert.equal(re.correct, 10); assert.equal(re.missed.length, 0);
console.log("tests passed; cards:", P.length);
