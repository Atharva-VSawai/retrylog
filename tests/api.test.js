import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { sandbox } from "./db.js";
import { Check } from "../server/model.js";
import { seed } from "../server/seed.js";
let db;
before(async () => {
  db = await sandbox();
});
after(async () => {
  await db?.close();
});
const base = { suite: "Chat", name: "Resume", id: "101", outcome: "retried" };
async function call(method, data, path = "", expected = 201) {
  const res = await fetch(db.url + "/api/checks" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const body = await res.json();
  assert.equal(res.status, expected, JSON.stringify(body).slice(0, 220));
  return body;
}
test("invalid fields and malformed requests never insert a test", async () => {
  for (const change of [
    { name: " " },
    { suite: "x".repeat(49) },
    { id: 123 },
    { outcome: "unknown" },
  ])
    await call("POST", { ...base, ...change }, "", 400);
  await call("PATCH", {}, "/bogus", 400);
  await call("PATCH", {}, "/" + "0".repeat(24), 404);
  const res = await fetch(db.url + "/api/checks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  assert.equal(res.status, 400);
  assert.equal(await Check.countDocuments(), 0);
});
test("case-folded uniqueness, partial triage, duplicate runs and reopening", async () => {
  const first = await call("POST", base);
  const path = "/" + first._id;
  await call("POST", { ...base, name: " resume " }, "", 409);
  await call("PATCH", { version: 0, owner: 42 }, path, 400);
  const assigned = await call(
    "PATCH",
    { version: 0, owner: "Dev", note: "trace" },
    path,
    200,
  );
  const closed = await call(
    "PATCH",
    { version: assigned.__v, status: "Resolved" },
    path,
    200,
  );
  assert.equal(closed.owner, "Dev");
  await call("PATCH", { version: 0, status: "Watching" }, path, 409);
  const duplicate = await call(
    "POST",
    { ...base, version: closed.__v },
    path + "/runs",
    409,
  );
  assert.match(duplicate.error, /already logged/);
  const pass = await call(
    "POST",
    { version: closed.__v, id: "102", outcome: "passed" },
    path + "/runs",
  );
  assert.equal(pass.status, "Resolved");
  const retry = await call(
    "POST",
    { version: pass.__v, id: "103", outcome: "retried" },
    path + "/runs",
  );
  assert.equal(retry.status, "Investigating");
  const [row] = await call("GET", undefined, "", 200);
  assert.equal(row.runs.length, 3);
  assert.equal(row.note, "trace");
});
test("racing writes load the same version but only one persists", async (t) => {
  const first = await call("POST", { ...base, name: "Race" });
  const original = Check.prototype.save;
  const gate = Promise.withResolvers();
  let arrivals = 0;
  t.mock.method(Check.prototype, "save", async function (...args) {
    if (++arrivals === 2) gate.resolve();
    await gate.promise;
    return original.apply(this, args);
  });
  const results = await Promise.all(
    ["102", "103"].map(async (id) => {
      const res = await fetch(db.url + "/api/checks/" + first._id + "/runs", {
        method: "POST",
        signal: AbortSignal.timeout(7000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ version: first.__v, id, outcome: "failed" }),
      });
      return { id, status: res.status };
    }),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  const stored = await Check.findById(first._id);
  assert.deepEqual(
    stored.runs.map((r) => r.id),
    ["101", results.find((r) => r.status === 201).id],
  );
});
test("seeding twice preserves existing work", async () => {
  const count = await Check.countDocuments();
  await seed();
  await seed();
  assert.equal(await Check.countDocuments(), count + 8);
});
