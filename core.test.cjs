"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const context = vm.createContext({});
vm.runInContext(fs.readFileSync(__dirname + "/core.js", "utf8"), context);
const { run } = context.FieldCore;
const examples = {
  handoff: { open: "17", people: "4", minutes: "6" },
  window: { arrival: "16:50", close: "17:00", duration: "15" },
  quotes: { a: "4200", extrasA: "650", b: "4700", extrasB: "0" },
  scope: { hours: "11", rate: "90", buffer: "15" },
  facts: { first: "9 AM–5 PM", second: "9 AM–4 PM", verified: "2026-10-01", asof: "2026-12-14" },
  skills: { task: "Reorganized stock checks", method: "a shared checklist", result: "reduced missed items" }
};
const check = (id, overrides = {}) => run(id, { ...examples[id], ...overrides });
test("only six tools, one global, and no input mutation", () => {
  assert.deepEqual(Object.keys(context), ["FieldCore"]);
  for (const k of ["__proto__", "constructor", "toString", "missing", null]) assert.throws(() => run(k, {}), /Choose/);
  for (const v of [null, [], 0, false, ""]) assert.throws(() => run("facts", v), /Enter/);
  for (const [id, input] of Object.entries(examples)) {
    const output = run(id, Object.freeze(input));
    assert.deepEqual(Object.keys(output).sort(), ["detail", "next", "title"]);
    for (const value of Object.values(output)) assert.ok(typeof value === "string" && value.length);
    assert.deepEqual(run(id, input), output);
  }
});
test("all required fields reject blanks and non-string values", () => {
  for (const [id, sample] of Object.entries(examples)) {
    if (id === "facts") continue;
    for (const key of Object.keys(sample)) {
      for (const value of ["", "  ", null, undefined, 0, [], {}]) assert.throws(() => check(id, { [key]: value }));
    }
  }
});
test("balance handles remainder, even teams, no work and surplus staff", () => {
  assert.equal(check("handoff").title, "30 minutes in parallel");
  assert.match(check("handoff").detail, /1 person × 5 tasks · 3 people × 4 tasks/);
  assert.match(check("handoff", { open: "8" }).detail, /2 tasks per person/);
  assert.match(check("handoff", { open: "1" }).detail, /1 person × 1 task · 3 people × 0 tasks/);
  assert.match(check("handoff", { open: "0" }).title, /No tasks/);
  for (const override of [{people:"0"}, {open:"1.2"}, {minutes:"0"}, {minutes:"1441"}, {open:"100001"}, {people:"10001"}])
    assert.throws(() => check("handoff", override));
});
test("parallel duration agrees with an independent round-robin queue", () => {
  for (let n = 1; n <= 45; n++) for (let p = 1; p <= 10; p++) {
    const staff = Array(p).fill(0);
    for (let i = 0; i < n; i++) staff[i % p] += 6;
    assert.equal(parseInt(check("handoff", {open:String(n),people:String(p)}).title), Math.max(...staff));
  }
});
test("same-day window separates five boundary outcomes", () => {
  for (const [arrival, title, margin] of [
    ["17:01","Arrival 1 minute after closing","-16"], ["17:00","Arrival at closing","-15"],
    ["16:50","5 minutes short","-5"], ["16:45","Finish exactly at closing","0"], ["16:44","1 minute to spare","+1"]
  ]) {
    const actual = check("window", { arrival });
    assert.equal(actual.title, title);
    assert.ok(actual.detail.includes("margin " + margin + " min"));
  }
  assert.match(check("window", {arrival:"23:50", close:"00:01"}).title, /1429 minutes after/);
  for (const arrival of ["24:00","12:60","1:30","2pm","12:33:00"]) assert.throws(() => check("window", {arrival}));
  for (const duration of ["0","1.5","1441"]) assert.throws(() => check("window", {duration}));
});
test("quotes compare exact cents, including extras on either side", () => {
  const q = check("quotes");
  assert.equal(q.title, "Bid B is $150.00 lower");
  assert.match(q.detail, /\$4,850\.00.*\$4,700\.00/);
  assert.match(check("quotes", {a:" .10 ", extrasA:"0.20", b:"0.30"}).title, /tied/);
  assert.equal(check("quotes", {extrasB:"150.01"}).title, "Bid A is $0.01 lower");
});
test("scope rounds line items half up and itemizes the buffer", () => {
  assert.equal(check("scope").title, "$1,138.50 estimated labor");
  assert.match(check("scope").detail, /\$990\.00.*\$148\.50/);
  assert.match(check("scope", {hours:".5",rate:"0.01",buffer:"50"}).title,/^\$0\.02 /);
  assert.match(check("scope", {hours:"10000",rate:"100000",buffer:"100"}).title,/^\$2,000,000,000\.00 /);
  for (const override of [{rate:"0"},{hours:"0"},{hours:"10000.01"},{rate:"100000.01"},{buffer:"100.01"}]) assert.throws(() => check("scope", override));
});
test("malformed money and excessively precise input are rejected", () => {
  for (const v of ["-1", "1e3", "Infinity", "NaN", "0x10", "$1", "1,200", "1.001", ".","100000001","1 2"]) {
    assert.throws(() => check("quotes", {b:v}));
    assert.throws(() => check("scope", {rate:v}));
  }
});
test("hours compare only explicit wording and use UTC calendar age", () => {
  assert.match(check("facts").title, /differ/);
  assert.match(check("facts").detail, /^74 days/);
  assert.match(check("facts", {second:"  9   am–5 pm "}).title, /match in writing/);
  assert.match(check("facts", {verified:"2024-02-28",asof:"2024-03-01"}).detail,/^2 days/);
  assert.match(check("facts", {verified:"2026-03-08",asof:"2026-03-09"}).detail,/^1 day /);
  assert.match(check("facts", {verified:"2026-12-14"}).detail,/on the comparison date/);
  for (const first of ["?", "", "Unknown", "N/A", "—"]) assert.match(check("facts", {first}).title, /unknown/);
  assert.match(run("facts", {}).detail, /Age unknown/);
  for (const verified of ["2025-02-29", "2026-04-31", "2026-12-15", "11/25/2026", "0000-01-01"]) assert.throws(() => check("facts",{verified}));
});
test("résumé draft contains the supplied outcome without invented metrics", () => {
  assert.equal(check("skills").detail, "• Reorganized stock checks using a shared checklist — reduced missed items.");
  assert.equal(check("skills", {task:"  Led  QA.",method:"with peers",result:"resolved 2 defects."}).detail, "• Led QA with peers — resolved 2 defects.");
  assert.throws(() => check("skills", {result:"..."}));
  assert.throws(() => check("skills", {result:"a".repeat(121)}));
});
test("arrival cutoff shows the local clock or an impossible same-day window", () => {
  assert.match(check("window").detail,/4:45 PM/);
  assert.match(check("window",{close:"00:15"}).detail,/12:00 AM/);
  assert.match(check("window",{close:"12:15"}).detail,/12:00 PM/);
  assert.match(check("window",{close:"00:14"}).detail,/cannot fit/);
  assert.match(check("window",{close:"23:59",duration:"1440"}).detail,/cannot fit/);
});
