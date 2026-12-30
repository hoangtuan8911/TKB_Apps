// Test hàm thuần của Planner. Chạy: node planner/test/logic.test.mjs (không cần cài gì).
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const code = /<script id="logic">([\s\S]*?)<\/script>/.exec(html)[1];
const ctx = {};
vm.runInNewContext(code + "\nthis.PL = PL;", ctx);
const PL = ctx.PL;

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log("✓ " + name); }
  catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); }
}
const ids = (a) => plain(a.map((t) => t.id));
const T = (o) => Object.assign({ id: "x", title: "t", due: null, priority: 2, note: "", done: false, deleted: false, created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z" }, o);
const plain = (v) => JSON.parse(JSON.stringify(v));

test("T1 weekStart ra Thứ 2", () => {
  assert.equal(PL.weekStart("2026-12-30"), "2026-12-28");
  assert.equal(PL.weekStart("2027-01-03"), "2026-12-28");
  assert.equal(PL.weekStart("2026-12-28"), "2026-12-28");
});
test("T2 weekDays 7 ngày, qua năm đúng", () => {
  assert.deepEqual(plain(PL.weekDays("2026-12-28")), ["2026-12-28","2026-12-29","2026-12-30","2026-12-31","2027-01-01","2027-01-02","2027-01-03"]);
});
test("T3 isOverdue", () => {
  const today = "2026-12-30";
  assert.equal(PL.isOverdue(T({ due: "2026-12-29" }), today), true);
  assert.equal(PL.isOverdue(T({ due: "2026-12-29", done: true }), today), false);
  assert.equal(PL.isOverdue(T({ due: "2026-12-30" }), today), false);
  assert.equal(PL.isOverdue(T({ due: null }), today), false);
});
test("T4 sortTasks", () => {
  const list = [
    T({ id: "a", done: true, priority: 1 }),
    T({ id: "b", priority: 3 }),
    T({ id: "c", priority: 1, created_at: "2026-12-02T00:00:00Z" }),
    T({ id: "d", priority: 1, created_at: "2026-12-01T00:00:00Z" }),
    T({ id: "e", priority: 2 }),
  ];
  assert.deepEqual(ids(PL.sortTasks(list)), ["d","c","e","b","a"]);
});
test("T5 groupWeek", () => {
  const g = PL.groupWeek([
    T({ id: "day", due: "2026-12-31" }),
    T({ id: "late", due: "2026-12-26" }),
    T({ id: "lateWeek", due: "2026-12-29" }),
    T({ id: "doneOld", due: "2026-12-29", done: true }),
    T({ id: "none" }),
    T({ id: "gone", due: "2026-12-31", deleted: true }),
    T({ id: "next", due: "2027-01-05" }),
  ], "2026-12-28", "2026-12-30");
  assert.deepEqual(ids(g.days["2026-12-31"]), ["day"]);
  assert.deepEqual(ids(g.days["2026-12-29"]), ["doneOld"]);
  assert.deepEqual(ids(g.overdue), ["late","lateWeek"]);
  assert.deepEqual(ids(g.nodue), ["none"]);
  const all = Object.values(g.days).flat().map((t) => t.id);
  assert.ok(!all.includes("gone") && !all.includes("next") && !all.includes("late"));
});
test("T6 validateTask", () => {
  assert.equal(PL.validateTask({ title: "", priority: 2 }).ok, false);
  assert.equal(PL.validateTask({ title: "   ", priority: 2 }).ok, false);
  assert.equal(PL.validateTask({ title: "a".repeat(201), priority: 2 }).ok, false);
  assert.equal(PL.validateTask({ title: "a", due: "2026-02-31", priority: 2 }).ok, false);
  assert.equal(PL.validateTask({ title: "a", priority: 4 }).ok, false);
  assert.equal(PL.validateTask({ title: "a", priority: 0 }).ok, false);
  const ok = PL.validateTask({ title: "  Gửi báo giá  ", due: "2026-12-31", priority: "1", note: "" });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.title, "Gửi báo giá");
  assert.equal(ok.value.priority, 1);
  assert.equal(PL.validateTask({ title: "a".repeat(200), priority: 3 }).ok, true);
});
test("T7 mergeTasks", () => {
  const old = "2026-12-30T10:00:00Z", neu = "2026-12-30T11:00:00Z";
  let r = PL.mergeTasks([T({ id: "1", title: "máy", updated_at: old })], [T({ id: "1", title: "mây", updated_at: neu })], ["1"]);
  assert.equal(r.tasks[0].title, "mây"); assert.deepEqual(plain(r.pending), []);
  r = PL.mergeTasks([T({ id: "1", title: "máy", updated_at: neu })], [T({ id: "1", title: "mây", updated_at: old })], ["1"]);
  assert.equal(r.tasks[0].title, "máy"); assert.deepEqual(plain(r.pending), ["1"]);
  r = PL.mergeTasks([T({ id: "1" })], [T({ id: "2" })], []);
  assert.deepEqual(ids(r.tasks).sort(), ["1","2"]);
  r = PL.mergeTasks([T({ id: "1", due: "2026-12-31", updated_at: old })], [T({ id: "1", due: "2026-12-31", deleted: true, updated_at: neu })], []);
  assert.equal(PL.groupWeek(r.tasks, "2026-12-28", "2026-12-30").days["2026-12-31"].length, 0);
});
test("T8 formatDate, nhãn tuần, số ngày trễ", () => {
  assert.equal(PL.formatDate("2026-12-30"), "30/12/2026");
  assert.equal(PL.weekLabel("2026-12-28"), "28/12 – 03/01/2027");
  assert.equal(PL.daysLate("2026-12-26", "2026-12-30"), 4);
  assert.equal(PL.daysLate("2027-03-29", "2027-03-31"), 2); // qua đổi giờ mùa hè (nếu máy có)
});

console.log(`\n${pass} đạt, ${fail} lỗi`);
if (fail) process.exit(1);
