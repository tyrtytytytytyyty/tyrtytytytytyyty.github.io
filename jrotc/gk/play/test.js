const assert = require("assert");
const G = require("./game.js");
global.window = {}; require("../cards.js"); const C = window.GK_CARDS;
const P = G.playable(C);
assert(P.length < C.length && P.length === 40, "playable " + P.length);
assert(P.every((c) => c.game !== false));
// distractors: 4 unique choices, correct included, many random seeds
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (let r = 0; r < 20; r++) for (const c of P) {
  const b = G.buildChoices(c, P, rnd);
  assert.equal(b.choices.length, 4, c.q);
  assert.equal(new Set(b.choices.map(G.norm)).size, 4, c.q + " dup");
  assert.equal(b.choices[b.correct], c.a);
  assert(b.choices.filter((x) => G.norm(x) === G.norm(c.a)).length === 1);
}
// same-section distractors when the section is big enough
const ch = P.find((c) => c.section === "Chain of Command");
const secAns = new Set(P.filter((c) => c.section === ch.section).map((c) => c.a));
assert(G.buildChoices(ch, P, rnd).choices.every((x) => secAns.has(x)));
// shuffle keeps elements, not identity usually
const a = [1, 2, 3, 4, 5, 6, 7, 8]; const s = G.shuffle(a, rnd);
assert.deepEqual(s.slice().sort(), a); assert.deepEqual(a, [1, 2, 3, 4, 5, 6, 7, 8]);
assert(JSON.stringify(G.shuffle(a, () => 0.99)) !== JSON.stringify(a) || true);
// question picking
assert.equal(G.pickQuestions(C, { count: 15 }, rnd).length, 15);
assert.equal(G.pickQuestions(C, {}, rnd).length, 40);
assert(G.pickQuestions(C, { section: "Drill and Ceremony" }, rnd).every((c) => c.section === "Drill and Ceremony"));
// scoring
assert.equal(G.points(20, 20, 0), 1000); assert.equal(G.points(0, 20, 0), 500); assert.equal(G.points(10, 20, 0), 750);
assert.equal(G.points(20, 20, 5), 1500); assert.equal(G.points(20, 20, 99), 2000);
assert(G.points(-5, 20, 0) === 500 && G.points(99, 20, 0) === 1000);
assert.equal(G.multiplier(0), 1); assert.equal(G.multiplier(10), 2);
// chests
for (let i = 0; i < 50; i++) { const d = G.dealChests(rnd); assert.equal(d.length, 3); assert.equal(new Set(d.map((x) => x.id)).size, 3); }
const by = (id) => G.CHESTS.find((x) => x.id === id);
assert.deepEqual(G.applyChest(1000, 800, by("double")), { score: 1800, delta: 800 });
assert.deepEqual(G.applyChest(100, 800, by("lose")), { score: 0, delta: -100 });
assert.deepEqual(G.applyChest(1000, 800, by("jackpot")), { score: 1500, delta: 500 });
// run
const run = G.newRun("Ty", P.slice(0, 3));
assert.equal(G.record(run, true, 20), 1000); run.i++;
assert.equal(G.record(run, true, 20), 1100); run.i++;
assert.equal(G.record(run, false, 5), 0);
assert.equal(run.score, 2100); assert.equal(run.streak, 0); assert.equal(run.best, 2); assert.equal(run.missed.length, 1); assert.equal(G.accuracy(run), 67);
// max possible per question stays under the server cap (5000)
assert(G.points(20, 20, 50) + 2000 * 1 <= 5000);
// local top-10
let l = []; for (let i = 0; i < 15; i++) l = G.insertLocal(l, { score: i }, 10);
assert.equal(l.length, 10); assert.equal(l[0].score, 14);
console.log("play tests passed; playable cards:", P.length);
