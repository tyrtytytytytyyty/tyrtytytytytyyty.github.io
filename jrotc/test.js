const assert = require("assert");
const Q = require("./quiz.js"), G = require("./grade.js");
global.window = {}; require("./cards.js"); const C = window.GK_CARDS;
const P1 = Q.part1(C), P2 = Q.part2(C);
assert.equal(C.length, 58); assert.equal(P1.length, 57); assert.equal(P2.length, 57);
assert(C.some((c) => c.section === "Cadet Officer Ranks") && C.some((c) => c.section === "Cadet Enlisted Ranks"));
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// choices: 4 unique, correct included once, no wrong equals correct
for (let r = 0; r < 10; r++) for (const c of P1) {
  const b = Q.buildChoices(c, rnd);
  assert.equal(b.choices.length, 4, c.q);
  assert.equal(new Set(b.choices.map(Q.norm)).size, 4, c.q + " dup");
  assert.equal(b.choices[b.correct], c.a);
}
// hand-written distractors exist for every Part 1 card and never accepted by the grader
for (const c of P1) { assert.equal(c.wrong.length, 3, c.q); for (const w of c.wrong) if (!c.items) assert(!G.gradeLocal(w, c).ok || c.section === "Leadership" && c.q.includes("NOT"), "wrong option graded right: " + c.q + " / " + w); }
// shuffle
const a = [1, 2, 3, 4, 5, 6, 7, 8], s = Q.shuffle(a, rnd);
assert.deepEqual(s.slice().sort(), a); assert.deepEqual(a, [1, 2, 3, 4, 5, 6, 7, 8]); assert.notDeepEqual(Q.shuffle(a, () => 0), a);
// mastery queue: a miss comes back a few questions later; finish only when all are correct
const q = Q.makeQueue(P1.slice(0, 8), rnd); assert.equal(q.total, 8);
const first = q.current(); q.answer(false);
assert.equal(q.remaining(), 8); assert.equal(q.mastered(), 0);
let pos = 0, seen = [], guard = 0;
while (!q.isDone() && guard++ < 100) { const c = q.current(); seen.push(c.id); q.answer(true); }
assert(q.isDone() && q.mastered() === 8);
assert.equal(seen.indexOf(first.id), 3); // returned after 3 others
const q2 = Q.makeQueue(P1.slice(0, 5), rnd); let misses = 0; guard = 0;
while (!q2.isDone() && guard++ < 200) { const c = q2.current(); const ok = !(c.id % 2 === 0 && misses++ < 3); q2.answer(ok); }
assert(q2.isDone() && q2.mastered() === 5 && misses >= 3);
const q3 = Q.makeQueue(P1.slice(0, 1), rnd); q3.answer(false); assert(!q3.isDone()); assert(q3.current()); q3.answer(true); assert(!q3.isDone() && q3.mastered() === 0); q3.answer(false); q3.answer(true); assert(!q3.isDone()); q3.answer(true); assert(q3.isDone() && q3.mastered() === 1);
// first-try-correct counts at once; a guess after a miss never does
const q5 = Q.makeQueue(P1.slice(0, 2), rnd); q5.answer(true); assert.equal(q5.mastered(), 1);
// forgive: taking back a miss removes the requeued copy and counts it mastered
const q4 = Q.makeQueue(P1.slice(0, 3), rnd); const c4 = q4.answer(false); q4.forgive(c4);
assert.equal(q4.mastered(), 1); assert.equal(q4.remaining(), 2);
// grading
const g = (frag, input) => G.gradeLocal(input, C.find((c) => c.q.includes(frag))).ok;
assert(g("does LET stand", "leadership education training"));
assert(g("does LET stand", "Leadership Education and Training"));
assert(!g("does LET stand", "Leadership Evaluation and Training"));
assert(g("Secretary of Defense", "Hegseth")); assert(g("Secretary of Defense", "Pete Hegseth")); assert(g("Secretary of Defense", "hon pete hegseth"));
assert(!g("Secretary of Defense", "Driscoll")); assert(!g("Secretary of Defense", "GEN Hegseth"));
assert(g("Army Chief of Staff", "Christopher LaNeeve")); assert(g("Army Chief of Staff", "GEN Laneve"));
assert(!g("Army Chief of Staff", "Randy George"));
assert(g("Senior Army Instructor", "Sider")); assert(g("Senior Army Instructor", "LTC Sider")); assert(g("Senior Army Instructor", "Samson Sider")); assert(g("Senior Army Instructor", "LTC (R) Samson T. Sider"));
assert(!g("who is the Army Instructor", "Sider")); assert(g("who is the Army Instructor", "napier"));
assert(g("Commander-Chief", "Trump")); assert(g("Commander-Chief", "President Trump"));
assert(g("normal cadence", "120")); assert(!g("normal cadence", "100")); assert(g("full step", "30")); assert(!g("backward step", "30"));
assert(g("foot do you step off", "left")); assert(!g("foot do you step off", "right foot")); assert(g("command of halt", "either"));
assert(g("Three Diamonds", "colonel")); assert(!g("Three Diamonds", "lieutenant colonel")); assert(g("Two Diamonds", "lt colonel")); assert(g("Two Disks", "1st lieutenant")); assert(!g("Two Disks", "second lieutenant"));
assert(g("Three Stripes?", "sgt")); assert(!g("Three Stripes?", "staff sergeant")); assert(g("Three Stripes Up/two down", "sfc"));
assert(g("and a diamond", "first sergeant")); assert(!g("and a diamond", "sergeant first class"));
assert(g("What are the seven Army values", "Loyalty, duty, respect, selfless service, honor, integrity, personal courage"));
assert(g("What are the seven Army values", "personal courage; integrity; honor; selfless-service; respect; duty; loyalty"));
assert(!g("What are the seven Army values", "loyalty duty respect honor integrity personal courage"));
assert(G.gradeLocal("loyalty duty", C.find((c) => c.q.includes("What are the seven"))).missing.length === 5);
assert(g("S-1", "administrative")); assert(g("S-3", "operations and training")); assert(!g("S-3", "operations"));
assert(g("first P", "pride")); assert(!g("first P", "purpose"));
assert(g("mission of JROTC", "to motivate young people to become better citizens")); assert(g("key to success", "teamwork"));
assert(!g("definition of leadership", "the ability to command subordinates in order to accomplish a mission"));
assert(!G.gradeLocal("", C[0]).ok);
console.log("tests passed; cards:", C.length, "part1:", P1.length, "part2:", P2.length);
// 2026-12-06 his JPA case: "JROTC" shorthand counts inside a longer answer, but not for "what does JROTC stand for"
(function () {
  var A = require("assert"), G = require("./grade.js"), fs = require("fs");
  var src = fs.readFileSync(__dirname + "/cards.js", "utf8"), C = JSON.parse(src.slice(src.indexOf("["), src.lastIndexOf("]") + 1));
  function c(id) { return C.find(function (x) { return x.id === id; }); }
  A.ok(G.gradeLocal("JROTC Program for Accreditation", c(20)).ok);
  A.ok(!G.gradeLocal("JROTC Program for Achievement", c(20)).ok);
  A.ok(!G.gradeLocal("JROTC", c(19)).ok);
  console.log("jrotc shorthand tests passed");
})();
