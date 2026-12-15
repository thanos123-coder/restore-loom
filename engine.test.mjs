import test from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";
test("older consumer needed", () => {
  const x = structuredClone(example);
  assert.equal(analyze(x).selected[1].id, "c1");
});
test("exact offset", () => {
  const x = structuredClone(example);
  x.images[0].offset = 15;
  assert.equal(analyze(x).selected[1].id, "c2");
});
test("no valid combination", () => {
  const x = structuredClone(example);
  x.images[0].offset = 0;
  assert.equal(analyze(x).summary[0].status, "unresolved");
});

test("A service cannot validate itself as a separate producer", () => {
  const x = structuredClone(example);
  x.reads[0] = { image: "c2", producer: "index", through: 8 };
  assert.throws(() => analyze(x), /another service/);
});

test("Require named services and whole event counts on both sides", () => {
  const x = structuredClone(example);
  x.images[0].service = " ";
  assert.throws(() => analyze(x), /service name/);
  x.images[0].service = "feed";
  x.images[0].offset = 14.5;
  assert.throws(() => analyze(x), /integer image offset/);
  x.images[0].offset = 15;
  x.reads[0].through = 14.5;
  assert.throws(() => analyze(x), /integer read offset/);
});

test("unique consistent pair leaves no spare image", () => {
  assert.ok(analyze(example).fallbacks.every((r) => r.status === "no valid replacement"));
});
test("losing a feed may force a consumer rollback too", () => {
  const x = structuredClone(example);
  x.images.push({ id: "p2", service: "feed", time: 7, offset: 15 });
  const r = analyze(x).fallbacks[0];
  assert.equal(r.lost, "p2");
  assert.equal(r.otherChanges, 1);
  assert.deepEqual(JSON.parse(r.set), ["p1", "c1"]);
});
test("runner-up for each service agrees with independent re-enumeration", () => {
  const x = structuredClone(example);
  x.images.push(
    { id: "p2", service: "feed", time: 1, offset: 16 },
    { id: "p3", service: "feed", time: 20, offset: 19 },
  );
  for (const r of analyze(x).fallbacks) {
    const y = analyze({
      images: x.images.filter((i) => i.id !== r.lost),
      reads: x.reads.filter((i) => i.image !== r.lost),
    });
    assert.deepEqual(
      JSON.parse(r.set),
      y.selected.map((i) => i.id),
    );
  }
});

test("microsecond sums preserve the second recovery objective", () => {
  const epoch = 1700000000000000;
  const images = [
    ["A1", "A", 5, 1],
    ["A2", "A", 3, 2],
    ["B1", "B", 5, 0],
    ["B2", "B", 4, 0],
    ...["C", "D", "E", "F"].map((s) => [s, s, 0, 0]),
  ].map(([id, service, t, offset]) => ({ id, service, time: epoch + t, offset }));
  const y = analyze({ images, reads: [{ image: "B1", producer: "A", through: 2 }] });
  assert.deepEqual(
    y.selected.slice(0, 2).map((i) => i.id),
    ["A1", "B2"],
  );
});
test("rollback exposes the linked downgrade per lost producer", () => {
  const x = structuredClone(example);
  x.images.push({ id: "p2", service: "feed", time: 7, offset: 15 });
  const y = analyze(x);
  assert.deepEqual(
    y.rollback.filter((r) => r.lost === "p2").map((r) => [r.service, r.beforeTime, r.afterTime]),
    [
      ["feed", 7, 5],
      ["index", 6, 4],
    ],
  );
});
