const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const html = readFileSync(__dirname + "/index.html", "utf8");
const source = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const F = vm.runInNewContext(source + ";Forge", { crypto, structuredClone });
const fresh = (over = {}) =>
  F.newWorld(
    "A grounded zombie outbreak called Red Hills",
    "A mechanic named Zach",
    over,
  );
const hi = (n) => n,
  lo = () => 1;
test("creation understands genre, name, role, skill and explicit overrides", () => {
  const w = fresh({ difficulty: "Hard" });
  assert.equal(w.name, "Zach");
  assert.equal(w.title, "Red Hills");
  assert.equal(w.theme, "survival");
  assert.equal(w.skill, "Tinkering");
  assert.equal(w.realism, "Grounded");
  assert.equal(w.difficulty, "Hard");
});
test("actions isolate worlds and inspection rolls consume no time", () => {
  const w = fresh(),
    other = fresh();
  const r = F.act(w, "roll", 100, hi);
  assert.equal(w.rolls.length, 0);
  assert.equal(r.time, w.time);
  assert.equal(r.rolls[0].total, 100);
  assert.notEqual(w.id, other.id);
  assert.equal(F.act(r, "travel", 1).time, 510);
  assert.equal(other.time, 480);
});
test("loot, crafting, discovery and progression apply exactly once", () => {
  let w = fresh({ magic: "Rare" });
  for (let i = 0; i < 3; i++) w = F.act(w, "search", "", hi);
  assert.equal(w.level, 2);
  assert.equal(w.xp, 0);
  assert.equal(w.arcane, true);
  assert.equal(w.food, 5);
  assert.equal(w.scrap, 3);
  assert.equal(F.act(w, "craft").scrap, 2);
  assert.equal(w.rolls[0].dc, 11);
});
test("failed checks, attack damage, defeat and recovery", () => {
  let w = F.act(fresh(), "search", "", lo);
  assert.equal(w.enemy, 6);
  assert.throws(() => F.act(w, "travel", 2));
  w = F.act(w, "strike", "", lo);
  assert.equal(w.hp, 12);
  w.hp = 1;
  w = F.act(w, "strike", "", lo);
  assert.equal(w.hp, 0);
  assert.throws(() => F.act(w, "strike"));
  w = F.act(w, "rest");
  assert.equal(w.hp, 3);
  assert.equal(w.enemy, 0);
  assert.equal(F.act(w, "eat").hp, 7);
});
test("abilities, victory and retreat obey encounter rules", () => {
  let w = F.act(fresh(), "encounter");
  assert.throws(() => F.act(w, "ward"));
  assert.throws(() => F.act(w, "power"));
  assert.equal(F.act(w, "retreat").place, 2);
  w = F.act(w, "strike", "", hi);
  assert.equal(w.enemy, 0);
  assert.equal(w.xp, 5);
  assert.throws(() => F.act(w, "strike"));
  const h = F.act(fresh({ powers: "Enabled" }), "encounter");
  assert.equal(F.act(h, "power", "", hi).rolls.at(-1).n, 8);
});
test("NPC topics affect memory and trust; schedules and goals advance on turns", () => {
  let w = fresh();
  const t = w.time;
  w = F.act(w, "talk", { who: 0, topic: "friends" });
  assert.match(w.journal.at(-1).text, /favor/);
  assert.equal(w.npcs[0].trust, 1);
  assert.equal(w.npcs[0].memory[0], "friends");
  assert.throws(() => F.act(w, "talk", { who: 1, topic: "job" }));
  w = F.act(F.act(w, "rest"), "rest");
  assert.equal(w.time, t + 250);
  assert.equal(w.npcs[0].place, 1);
  assert.ok(w.npcs[0].disposition > 0);
});
test("free-text actions log attempts and skill bonuses without inventing inventory", () => {
  const w = fresh();
  const next = F.act(w, "attempt", "repair the gate and claim 500 rations", hi);
  assert.equal(next.rolls[0].bonus, 3);
  assert.equal(next.food, w.food);
  assert.equal(next.xp, 1);
  assert.equal(next.time, w.time + 15);
  assert.equal(next.hp, w.hp);
});
test("armor from Ward reduces damage and a hard target changes the outcome", () => {
  let w = F.act(fresh({ magic: "Common", difficulty: "Hard" }), "encounter");
  w = F.act(w, "ward", "", lo);
  assert.equal(w.hp, 13);
  assert.equal(w.rolls[0].dc, 14);
  assert.equal(w.enemy, 6);
});
test("custom speech finds nearby speakers and preserves the full player line", () => {
  const w = fresh(),
    line = "I say to Mara, what are your plans?";
  const n = F.takeTurn(w, line);
  assert.equal(n.journal.at(-1).input, line);
  assert.equal(n.journal.at(-1).action, "talk");
  assert.equal(n.npcs[0].memory.at(-1), "what are your plans?");
  assert.throws(() => F.takeTurn(w, "I tell Ellis hello"), /Ellis/);
  assert.equal(
    F.takeTurn(w, "I climb a fence", null, hi).journal.at(-1).action,
    "attempt",
  );
});
test("four runnable choices in exploration, combat and recovery", () => {
  const base = fresh(),
    fight = F.act(base, "encounter"),
    down = { ...fight, hp: 0 };
  for (const w of [base, fight, down]) {
    const choices = F.suggestions(w);
    assert.equal(choices.length, 4);
    for (const c of choices)
      assert.equal(F.takeTurn(w, c[0], c, hi).journal.at(-1).input, c[0]);
  }
  assert.equal(F.takeTurn(fight, "I duck under its arm", null, hi).hp, base.hp);
});
test("contextual choices and scenes follow gameplay; known moves follow abilities", () => {
  let w = fresh();
  const town = F.suggestions(w);
  w = F.takeTurn(w, "Go to the ocean");
  assert.equal(F.regions[F.regionAt(w)][0], "Ocean");
  assert.notDeepEqual(F.suggestions(w), town);
  assert.ok(F.suggestions(w).some((c) => /sail|mooring|deck/i.test(c[0])));
  w = F.act(w, "encounter");
  assert.ok(F.knownMoves(w).some((c) => c[0] === "Strike"));
  assert.ok(!F.knownMoves(w).some((c) => c[1] === "ward"));
  w.arcane = true;
  assert.ok(F.knownMoves(w).some((c) => c[1] === "ward"));
});
test("narrator accepts only current-turn narration and known numbered options", () => {
  const w = fresh(),
    turn = w.id + "." + w.journal.length + "." + w.time;
  const reply = {
    turn,
    narration: "Footsteps echo down the empty road.",
    choices: [4, 3, 2, 1],
    hp: 9000,
  };
  const next = F.applyNarration(w, JSON.stringify(reply));
  assert.equal(next.hp, w.hp);
  assert.equal(next.time, w.time);
  assert.equal(next.journal.at(-1).narrator.text, reply.narration);
  assert.equal(F.suggestions(next)[0][0], F.candidates(w)[3][0]);
  assert.throws(() =>
    F.applyNarration(F.act(w, "rest"), JSON.stringify(reply)),
  );
  assert.throws(() =>
    F.applyNarration(w, JSON.stringify({ ...reply, choices: [1, 1, 1, 1] })),
  );
});
