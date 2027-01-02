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
const T = (o) => Object.assign({ id: "x", title: "t", due: null, due_time: null, subtasks: [], priority: 2, note: "", done: false, deleted: false, created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z" }, o);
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
  // 1.1.0: có giờ
  assert.equal(PL.isOverdue(T({ due: today, due_time: "10:00" }), today, "11:23"), true);
  assert.equal(PL.isOverdue(T({ due: today, due_time: "12:00" }), today, "11:23"), false);
  assert.equal(PL.isOverdue(T({ due: today }), today, "11:23"), false);
  assert.equal(PL.isOverdue(T({ due: today, due_time: "10:00", done: true }), today, "11:23"), false);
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
  // 1.1.0: có giờ sớm → muộn trước, không giờ sau, xong cuối; cùng giờ thì Cao trước
  const l2 = [
    T({ id: "none1", priority: 1 }),
    T({ id: "t14", due_time: "14:30", priority: 3 }),
    T({ id: "t09v", due_time: "09:00", priority: 2 }),
    T({ id: "t09c", due_time: "09:00", priority: 1 }),
    T({ id: "doneT", due_time: "08:00", done: true }),
  ];
  assert.deepEqual(ids(PL.sortTasks(l2)), ["t09c","t09v","t14","none1","doneT"]);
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
  // 1.1.0: giờ + việc con
  assert.equal(PL.validateTask({ title: "a", dueTime: "10:00", priority: 2 }).ok, false);
  assert.equal(PL.validateTask({ title: "a", due: "2026-12-31", dueTime: "25:00", priority: 2 }).ok, false);
  const subs = (n, len = 3) => Array.from({ length: n }, (_, i) => ({ id: "s" + i, title: "b".repeat(len), done: false }));
  assert.equal(PL.validateTask({ title: "a", priority: 2, subtasks: subs(21) }).ok, false);
  assert.equal(PL.validateTask({ title: "a", priority: 2, subtasks: subs(1, 201) }).ok, false);
  const v2 = PL.validateTask({ title: "a", due: "2026-12-31", dueTime: "14:30", priority: 2, subtasks: [{ id: "1", title: "  x ", done: true }, { id: "2", title: "   " }] });
  assert.equal(v2.ok, true);
  assert.equal(v2.value.due_time, "14:30");
  assert.deepEqual(plain(v2.value.subtasks), [{ id: "1", title: "x", done: true }]);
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

test("T9 lateText", () => {
  assert.equal(PL.lateText(T({ due: "2026-12-26" }), "2026-12-30", "11:23"), "hạn 26/12, trễ 4 ngày");
  assert.equal(PL.lateText(T({ due: "2026-12-30", due_time: "10:00" }), "2026-12-30", "11:23"), "hạn hôm nay 10:00, trễ 1 giờ 23 phút");
  assert.equal(PL.lateText(T({ due: "2026-12-30", due_time: "11:18" }), "2026-12-30", "11:23"), "hạn hôm nay 11:18, trễ 5 phút");
});
test("T10 moveOverdueToToday", () => {
  const list = [
    T({ id: "late", due: "2026-12-26", due_time: "09:00" }),
    T({ id: "lateT", due: "2026-12-30", due_time: "10:00" }),
    T({ id: "ok", due: "2026-12-31" }),
    T({ id: "doneOld", due: "2026-12-20", done: true }),
  ];
  const r = PL.moveOverdueToToday(list, "2026-12-30", "11:23", "2026-12-30T04:23:00.000Z");
  assert.deepEqual(plain(r.changed), ["late","lateT"]);
  const by = Object.fromEntries(r.tasks.map((t) => [t.id, t]));
  assert.equal(by.late.due, "2026-12-30"); assert.equal(by.late.due_time, null); assert.equal(by.late.updated_at, "2026-12-30T04:23:00.000Z");
  assert.equal(by.lateT.due_time, null);
  assert.equal(by.ok, list[2]); assert.equal(by.doneOld, list[3]);
});
test("T11 todayProgress", () => {
  const today = "2026-12-30";
  const p = PL.todayProgress([T({ due: today, done: true }), T({ due: today }), T({ due: today }), T({ due: today, due_time: "10:00" }),
    T({ due: today, deleted: true }), T({ due: "2026-12-31" })], today);
  assert.equal(p.text, "1/4 việc · 25%");
  const z = PL.todayProgress([], today);
  assert.equal(z.total, 0); assert.equal(z.done, 0);
});
test("T12 monthGrid", () => {
  const dec = PL.monthGrid(2026, 12);
  assert.equal(dec.length, 35); assert.equal(dec[0], "2026-11-30"); assert.equal(dec[34], "2027-01-03");
  const feb = PL.monthGrid(2027, 2);
  assert.equal(feb.length, 28); assert.equal(feb[0], "2027-02-01"); assert.equal(feb[27], "2027-02-28");
  assert.equal(PL.monthGrid(2026, 8).length, 42);
});
test("T13 countByDay", () => {
  const days = ["2026-12-26", "2026-12-30", "2026-12-31"];
  const c = PL.countByDay([
    T({ due: "2026-12-26" }), T({ due: "2026-12-30", due_time: "10:00" }), T({ due: "2026-12-30" }),
    T({ due: "2026-12-30", done: true }), T({ due: "2026-12-31" }), T({ due: "2026-12-31", deleted: true }),
  ], days, "2026-12-30", "11:23");
  assert.deepEqual(plain(c), { "2026-12-26": { open: 1, late: true }, "2026-12-30": { open: 2, late: true }, "2026-12-31": { open: 1, late: false } });
});
test("T14 subtaskCount", () => {
  assert.equal(PL.subtaskCount(T({ subtasks: [{ done: true }, { done: true }, { done: false }, { done: false }] })), "2/4");
  assert.equal(PL.subtaskCount(T({})), "");
});

test("T15 dương → âm", () => {
  const L = (iso) => { const r = PL.solarToLunar(iso); return r.d + "/" + r.m + "/" + r.y + (r.leap ? " nhuận" : ""); };
  assert.equal(L("2026-02-17"), "1/1/2026");
  assert.equal(L("2027-02-06"), "1/1/2027");
  assert.equal(L("2027-01-30"), "23/12/2026");
  assert.equal(L("2027-02-20"), "15/1/2027");
  assert.equal(L("2026-09-25"), "15/8/2026");
});
test("T16 holidaysOn", () => {
  const H = (iso) => plain(PL.holidaysOn(iso));
  assert.deepEqual(H("2027-02-05"), [{ icon: "🎆", name: "Đêm giao thừa", off: true }]); // tháng Chạp 2026 thiếu → 29 Tết (1.4.4 đổi tên, 1.4.5 anh chốt là ngày nghỉ)
  assert.deepEqual(H("2026-12-31"), [{ icon: "🥂", name: "Đêm giao thừa", off: false }]); // 1.4.4
  assert.deepEqual(H("2027-12-31"), [{ icon: "🥂", name: "Đêm giao thừa", off: false }]);
  assert.deepEqual(H("2027-02-06"), [{ icon: "🧧", name: "Mùng 1 Tết", off: true }]);
  assert.equal(H("2026-09-02")[0].off, true);
  assert.equal(H("2027-02-14")[0].name, "Valentine"); assert.equal(H("2027-02-14")[0].off, false);
  assert.equal(H("2026-04-26")[0].name, "Giỗ Tổ Hùng Vương"); // 10/3 âm 2026
  assert.deepEqual(H("2026-12-30"), []);
});
test("T18 weekendOf", () => {
  assert.equal(PL.weekendOf("2027-01-02"), "sat");
  assert.equal(PL.weekendOf("2027-01-03"), "sun");
  assert.equal(PL.weekendOf("2026-12-31"), "");
});

test("T19 lunarLabel", () => {
  assert.equal(PL.lunarLabel("2027-02-01"), "25/12");
  assert.equal(PL.lunarLabel("2027-02-02"), "26");
  assert.equal(PL.lunarLabel("2027-02-06"), "1/1");
  assert.equal(PL.lunarLabel("2028-06-23"), "1/5n");
});
test("T20 validateDayOff", () => {
  assert.equal(PL.validateDayOff({ name: " ", start: "2027-02-04", end: "2027-02-10" }).ok, false);
  assert.equal(PL.validateDayOff({ name: "Tết", start: "2027-02-10", end: "2027-02-04" }).ok, false);
  assert.equal(PL.validateDayOff({ name: "Dài", start: "2027-01-01", end: "2027-03-02" }).ok, false); // 61 ngày
  assert.equal(PL.validateDayOff({ name: "Đủ 60", start: "2027-01-01", end: "2027-03-01" }).ok, true);
  const v = PL.validateDayOff({ name: "  Nghỉ Tết công ty ", start: "2027-02-04", end: "2027-02-10" });
  assert.equal(v.ok, true); assert.equal(v.value.name, "Nghỉ Tết công ty");
});
test("T21 daysOffOn", () => {
  const offs = [{ id: "a", name: "Tết", start_date: "2027-02-04", end_date: "2027-02-10", deleted: false },
    { id: "b", name: "Cũ", start_date: "2027-02-05", end_date: "2027-02-05", deleted: true }];
  assert.deepEqual(plain(PL.daysOffOn(offs, "2027-02-04").map((o) => o.id)), ["a"]);
  assert.deepEqual(plain(PL.daysOffOn(offs, "2027-02-10").map((o) => o.id)), ["a"]);
  assert.deepEqual(plain(PL.daysOffOn(offs, "2027-02-05").map((o) => o.id)), ["a"]);
  assert.equal(PL.daysOffOn(offs, "2027-02-11").length, 0);
});

test("T22 splitDayOff", () => {
  // Tết 2027: giao thừa 05, mùng 1–3 = 06 (T7), 07 (CN), 08/02, nghỉ bù 09, 10 → bỏ hết, còn 04 và 11–12 (1.4.5: giao thừa là ngày nghỉ).
  let r = PL.splitDayOff([], "2027-02-04", "2027-02-12");
  assert.deepEqual(plain(r.segments), [["2027-02-04", "2027-02-04"], ["2027-02-11", "2027-02-12"]]);
  assert.deepEqual(plain(r.skipped), ["2027-02-05", "2027-02-06", "2027-02-07", "2027-02-08", "2027-02-09", "2027-02-10"]);
  // Trùng ngày nghỉ đã nhập; ngày đã xoá thì không tính.
  const offs = [{ id: "a", start_date: "2027-03-03", end_date: "2027-03-03", deleted: false },
    { id: "b", start_date: "2027-03-01", end_date: "2027-03-01", deleted: true }];
  r = PL.splitDayOff(offs, "2027-03-01", "2027-03-05");
  assert.deepEqual(plain(r.segments), [["2027-03-01", "2027-03-02"], ["2027-03-04", "2027-03-05"]]);
  // 1 ngày lẻ: luôn thêm, kể cả ngày lễ hoặc ngày đã nhập.
  assert.deepEqual(plain(PL.splitDayOff(offs, "2027-02-08", "2027-02-08")), { segments: [["2027-02-08", "2027-02-08"]], skipped: [] });
  assert.deepEqual(plain(PL.splitDayOff(offs, "2027-03-03", "2027-03-03").segments), [["2027-03-03", "2027-03-03"]]);
  // Cả khoảng đều trùng (T7 + CN) → không còn đoạn nào.
  r = PL.splitDayOff([], "2027-01-02", "2027-01-03");
  assert.equal(r.segments.length, 0); assert.equal(r.skipped.length, 2);
  // Qua năm: 31/12 (T5) giữ, 1/1 lễ, 2–3 cuối tuần, 4/1 giữ.
  r = PL.splitDayOff([], "2026-12-31", "2027-01-04");
  assert.deepEqual(plain(r.segments), [["2026-12-31", "2026-12-31"], ["2027-01-04", "2027-01-04"]]);
  // Không có ngày trùng → giữ nguyên 1 đoạn.
  r = PL.splitDayOff([], "2027-03-01", "2027-03-05");
  assert.deepEqual(plain(r.segments), [["2027-03-01", "2027-03-05"]]); assert.equal(r.skipped.length, 0);
});

test("T23 nghỉ bù lễ rơi vào T7, CN", () => {
  const bu = (d) => plain(PL.holidaysOn(d).filter((h) => h.bu).map((h) => h.name));
  assert.deepEqual(bu("2026-04-27"), ["Nghỉ bù lễ Giỗ Tổ Hùng Vương"]);   // Giỗ Tổ CN 26/4 → T2
  assert.deepEqual(bu("2027-02-09"), ["Nghỉ bù lễ Mùng 1 Tết"]);          // mùng 1 T7, mùng 2 CN, mùng 3 T2
  assert.deepEqual(bu("2027-02-10"), ["Nghỉ bù lễ Mùng 2 Tết"]);
  assert.deepEqual(bu("2027-02-08"), []);                                  // mùng 3 vẫn là lễ, không bù
  assert.deepEqual(bu("2028-05-02"), ["Nghỉ bù lễ Giải phóng miền Nam"]);  // 30/4 CN, 1/5 T2 lễ → T3
  assert.deepEqual(bu("2028-09-04"), ["Nghỉ bù lễ Quốc khánh"]);          // 2/9 T7 → T2
  assert.deepEqual(bu("2026-02-14"), []);                                  // Valentine T7: không phải lễ nghỉ
  const h = PL.holidaysOn("2027-02-09").find((x) => x.bu);
  assert.equal(h.off, true);
});

test("T24 validateEvent", () => {
  const base = { name: "Sinh nhật Vy", kind: "birthday", cal: "solar", month: 1, day: 1, year: "", yearly: true, note: "" };
  let v = PL.validateEvent(base);
  assert.equal(v.ok, true); assert.equal(v.value.year, null);
  assert.equal(PL.validateEvent({ ...base, name: " " }).ok, false);
  assert.equal(PL.validateEvent({ ...base, kind: "x" }).ok, false);
  assert.equal(PL.validateEvent({ ...base, month: 13 }).ok, false);
  assert.equal(PL.validateEvent({ ...base, month: 4, day: 31 }).ok, false);          // tháng 4 không có 31
  assert.equal(PL.validateEvent({ ...base, month: 2, day: 29 }).ok, true);           // hằng năm không năm: cho 29/2
  assert.equal(PL.validateEvent({ ...base, month: 2, day: 29, year: 2027 }).ok, false); // 2027 không nhuận
  assert.equal(PL.validateEvent({ ...base, yearly: false }).ok, false);              // 1 lần cần năm
  assert.equal(PL.validateEvent({ ...base, year: "1899" }).ok, false);
  assert.equal(PL.validateEvent({ ...base, cal: "lunar", day: 30 }).ok, true);
  assert.equal(PL.validateEvent({ ...base, cal: "lunar", day: 31 }).ok, false);
  v = PL.validateEvent({ ...base, year: "2018", note: "  quà " });
  assert.equal(v.value.year, 2018); assert.equal(v.value.note, "quà");
});
test("T25 eventsOn lịch dương", () => {
  const ev = [{ id: "a", name: "Sinh nhật Vy", kind: "birthday", cal: "solar", month: 1, day: 1, year: 2018, yearly: true, deleted: false },
    { id: "b", name: "Cưới", kind: "anniv", cal: "solar", month: 1, day: 1, year: null, yearly: true, deleted: false },
    { id: "c", name: "Họp lớp", kind: "other", cal: "solar", month: 3, day: 5, year: 2027, yearly: false, deleted: false },
    { id: "d", name: "Đã xoá", kind: "other", cal: "solar", month: 1, day: 1, year: null, yearly: true, deleted: true },
    { id: "e", name: "Bé 29/2", kind: "birthday", cal: "solar", month: 2, day: 29, year: 2024, yearly: true, deleted: false }];
  const on = (d) => plain(PL.eventsOn(ev, d).map((x) => x.id + ":" + x.icon + ":" + x.label));
  assert.deepEqual(on("2027-01-01"), ["a:🎂:9 tuổi", "b:💍:"]);
  assert.deepEqual(on("2018-01-01"), ["a:🎂:", "b:💍:"]);     // năm gốc: không ghi 0 tuổi
  assert.deepEqual(on("2017-01-01"), ["b:💍:"]);              // trước năm gốc: không hiện
  assert.deepEqual(on("2027-03-05"), ["c:⭐:"]);
  assert.deepEqual(on("2028-03-05"), []);                     // 1 lần: năm khác không hiện
  assert.deepEqual(on("2027-02-28"), ["e:🎂:3 tuổi"]);        // 2027 không nhuận → 28/2
  assert.deepEqual(on("2028-02-28"), []);
  assert.deepEqual(on("2028-02-29"), ["e:🎂:4 tuổi"]);
});
test("T26 eventsOn lịch âm", () => {
  const ev = [{ id: "g", name: "Giỗ ông", kind: "other", cal: "lunar", month: 3, day: 10, year: null, yearly: true, deleted: false },
    { id: "h", name: "Đoan ngọ nhà", kind: "other", cal: "lunar", month: 5, day: 15, year: null, yearly: true, deleted: false },
    { id: "k", name: "Cuối năm", kind: "other", cal: "lunar", month: 12, day: 30, year: null, yearly: true, deleted: false },
    { id: "s", name: "Sinh nhật âm", kind: "birthday", cal: "lunar", month: 1, day: 30, year: 2020, yearly: true, deleted: false },
    { id: "o", name: "1 lần âm", kind: "anniv", cal: "lunar", month: 3, day: 10, year: 2027, yearly: false, deleted: false }];
  const on = (d) => plain(PL.eventsOn(ev, d).map((x) => x.id + ":" + x.label));
  assert.deepEqual(on("2027-04-16"), ["g:", "o:"]);           // 10/3 âm 2027
  assert.deepEqual(on("2028-04-04"), ["g:"]);                 // 10/3 âm 2028, sự kiện 1 lần không hiện
  assert.deepEqual(on("2028-06-07"), ["h:"]);                 // 15/5 âm 2028
  assert.deepEqual(on("2028-07-07"), []);                     // 15/5 nhuận: bỏ qua
  assert.deepEqual(on("2027-02-05"), ["k:"]);                 // tháng Chạp 2026 chỉ 29 ngày → hiện 29
  assert.deepEqual(on("2027-03-07"), ["s:7 tuổi"]);           // 30/1 âm 2027 có thật
  assert.deepEqual(on("2027-03-06"), []);                     // 29/1: tháng có ngày 30 nên không hiện
});

test("T27 nextEventDate", () => {
  const vy = { id: "a", name: "Vy", kind: "birthday", cal: "solar", month: 1, day: 1, year: 2018, yearly: true, deleted: false };
  assert.equal(PL.nextEventDate(vy, "2026-12-31"), "2027-01-01");
  assert.equal(PL.nextEventDate(vy, "2027-01-01"), "2027-01-01");             // hôm nay là ngày đó
  const gio = { id: "g", name: "Giỗ", kind: "other", cal: "lunar", month: 3, day: 10, year: null, yearly: true, deleted: false };
  assert.equal(PL.nextEventDate(gio, "2026-12-31"), "2027-04-16");
  const once = { id: "o", name: "Họp lớp", kind: "other", cal: "solar", month: 3, day: 5, year: 2026, yearly: false, deleted: false };
  assert.equal(PL.nextEventDate(once, "2026-12-31"), null);                    // 1 lần, đã qua
});

test("T28 listSpecial", () => {
  const offs = [{ id: "o1", name: "Tết cty", start_date: "2027-02-04", end_date: "2027-02-05", deleted: false },
    { id: "o2", name: "Cũ", start_date: "2026-12-01", end_date: "2026-12-02", deleted: false },
    { id: "o3", name: "Đã xoá", start_date: "2027-03-01", end_date: "2027-03-01", deleted: true }];
  const evs = [{ id: "e1", name: "Sinh nhật Vy", kind: "birthday", cal: "solar", month: 1, day: 1, year: 2018, yearly: true, deleted: false },
    { id: "e2", name: "Họp lớp", kind: "other", cal: "solar", month: 3, day: 5, year: 2026, yearly: false, deleted: false }];
  const r = PL.listSpecial(offs, evs, "2026-12-31", 365);
  const off = plain(r.off.map((x) => x.date + " " + x.name + (x.builtin ? " *" : "")));
  assert.equal(off[0], "2027-01-01 Tết Dương lịch *");
  assert.ok(off.includes("2027-02-04 Tết cty"));
  assert.ok(off.includes("2027-02-06 Mùng 1 Tết *") && off.includes("2027-02-09 Nghỉ bù lễ Mùng 1 Tết *"));
  assert.ok(off.includes("2027-04-16 Giỗ Tổ Hùng Vương *") && off.includes("2027-09-02 Quốc khánh *"));
  assert.ok(!off.some((x) => x.includes("Valentine") || x.includes("Đã xoá") || x.includes("Cũ")));
  assert.equal(off.indexOf("2027-02-04 Tết cty") < off.indexOf("2027-02-06 Mùng 1 Tết *"), true); // theo ngày
  const ev = plain(r.ev.map((x) => x.date + " " + x.name + (x.label ? " · " + x.label : "") + (x.builtin ? " *" : "")));
  assert.ok(ev.includes("2027-01-01 Sinh nhật Vy · 9 tuổi") && ev.includes("2027-02-14 Valentine *") && ev.includes("2027-09-15 Trung thu *"));
  assert.ok(!ev.some((x) => x.includes("Tết Dương lịch")));
  assert.deepEqual(plain(r.past.off.map((x) => x.id)), ["o2"]);
  assert.deepEqual(plain(r.past.ev.map((x) => x.id)), ["e2"]);
});

test("T29 biểu tượng", () => {
  const all = PL.ICON_GROUPS.flatMap((g) => g[1]);
  assert.equal(all.length, 40); assert.equal(new Set(all).size, 40);
  assert.equal(PL.defaultIcon("off"), "🏖️"); assert.equal(PL.defaultIcon("birthday"), "🎂"); assert.equal(PL.defaultIcon("anniv"), "💍"); assert.equal(PL.defaultIcon("other"), "⭐");
  assert.equal(PL.validateDayOff({ name: "Tết", start: "2027-02-04", end: "2027-02-05", icon: "🧧" }).value.icon, "🧧");
  assert.equal(PL.validateDayOff({ name: "Tết", start: "2027-02-04", end: "2027-02-05" }).value.icon, "");
  assert.equal(PL.validateDayOff({ name: "Tết", start: "2027-02-04", end: "2027-02-05", icon: "<b>" }).ok, false);
  const base = { name: "Vy", kind: "birthday", cal: "solar", month: 1, day: 1, year: "", yearly: true, note: "" };
  assert.equal(PL.validateEvent({ ...base, icon: "🎈" }).value.icon, "🎈");
  assert.equal(PL.validateEvent({ ...base, icon: "x" }).ok, false);
  const ev = [{ id: "a", name: "Vy", kind: "birthday", cal: "solar", month: 1, day: 1, year: null, yearly: true, icon: "🎈", deleted: false },
    { id: "b", name: "Cưới", kind: "anniv", cal: "solar", month: 1, day: 1, year: null, yearly: true, icon: "", deleted: false }];
  assert.deepEqual(plain(PL.eventsOn(ev, "2027-01-01").map((x) => x.icon)), ["🎈", "💍"]);
  const r = PL.listSpecial([{ id: "o", name: "Tết cty", start_date: "2027-02-04", end_date: "2027-02-05", icon: "🧧", deleted: false },
    { id: "p", name: "Nghỉ", start_date: "2027-03-01", end_date: "2027-03-01", deleted: false }], [], "2026-12-31", 365);
  assert.equal(r.off.find((x) => x.id === "o").icon, "🧧"); assert.equal(r.off.find((x) => x.id === "p").icon, "🏖️");
});

test("T30 Đêm giao thừa Tết Nguyên Đán là ngày nghỉ (1.4.5)", () => {
  const off = (d) => PL.holidaysOn(d).some((h) => h.off && h.name === "Đêm giao thừa");
  assert.equal(off("2026-02-16"), true); assert.equal(off("2027-02-05"), true); assert.equal(off("2028-01-25"), true);
  assert.equal(PL.holidaysOn("2026-12-31").some((h) => h.off), false);       // Đêm giao thừa 31/12: chỉ là sự kiện
  // tìm 1 năm giao thừa rơi T7/CN trong 2026–2040 → ngày đi làm kế tiếp sau chuỗi lễ phải có "Nghỉ bù lễ Đêm giao thừa"
  let found = 0;
  for (let y = 2026; y <= 2040; y++) for (let d = y + "-01-15"; d <= y + "-02-25"; d = PL.addDays(d, 1)) {
    if (off(d) && PL.weekendOf(d)) {
      found++;
      let k = PL.addDays(d, 1), seen = false;
      for (let i = 0; i < 14; i++, k = PL.addDays(k, 1)) if (PL.holidaysOn(k).some((h) => h.name === "Nghỉ bù lễ Đêm giao thừa")) { seen = true; break; }
      assert.equal(seen, true, "giao thừa " + d + " rơi cuối tuần phải có nghỉ bù");
    }
  }
  assert.ok(found > 0);
  const r = PL.listSpecial([], [], "2026-12-31", 365);
  assert.ok(r.off.some((x) => x.date === "2027-02-05" && x.name === "Đêm giao thừa") && !r.ev.some((x) => x.date === "2027-02-05"));
});

// ---- 1.6.0 Kế hoạch PDCA ----
const PH = { P: { s: "2027-01-01", e: "2027-01-15" }, D: { s: "2027-01-10", e: "2027-05-31" }, C: { s: "2027-03-01", e: "2027-06-15" }, A: { s: "2027-06-10", e: "2027-06-30" } };
test("T31 validatePlan: tên, ngày giai đoạn, chỉ tiêu", () => {
  assert.equal(PL.validatePlan({ name: "  ", phases: PH }).error, "Chưa nhập tên kế hoạch.");
  assert.equal(PL.validatePlan({ name: "HSK", phases: { P: PH.P, D: PH.D, C: PH.C } }).error, "Chưa nhập đủ ngày của giai đoạn A.");
  assert.equal(PL.validatePlan({ name: "HSK", phases: Object.assign({}, PH, { D: { s: "2027-05-01", e: "2027-04-01" } }) }).error, "Giai đoạn D: đến ngày phải sau từ ngày.");
  assert.equal(PL.validatePlan({ name: "HSK", phases: PH, metrics: [{ id: "m", name: "Từ", kind: "num", target: "0" }] }).ok, false);
  const v = PL.validatePlan({ name: " HSK 1 ", phases: PH, metrics: [{ id: "m1", name: "Từ vựng", kind: "num", target: "1,500", unit: "từ" }, { id: "m2", name: "Giao tiếp", kind: "text", goal: "tự giới thiệu 2 phút" }] });
  assert.equal(v.ok, true);
  assert.equal(v.value.name, "HSK 1");
  assert.deepEqual(plain(v.value.metrics), [{ id: "m1", name: "Từ vựng", kind: "num", target: 1500, unit: "từ" }, { id: "m2", name: "Giao tiếp", kind: "text", goal: "tự giới thiệu 2 phút" }]);
  assert.deepEqual(plain(PL.planRange({ phases: PH })), { s: "2027-01-01", e: "2027-06-30" });
});
test("T32 planProgress: % từng giai đoạn và cả kế hoạch", () => {
  const plan = { id: "p1", phases: PH, reviews: [] };
  const tk = (id, phase, done, o) => T(Object.assign({ id, plan_id: "p1", phase, done }, o));
  const list = [tk("a", "P", true), tk("b", "P", true), tk("c", "D", true), tk("d", "D", false), tk("e", "D", false), tk("f", "D", false),
    tk("g", "D", true, { deleted: true }), T({ id: "h", done: true }), tk("i", "A", true, { plan_id: "p2" })];
  const r = PL.planProgress(plan, list);
  assert.equal(r.phases.P.pct, 100); assert.equal(r.phases.D.pct, 25);
  assert.equal(r.done, 3); assert.equal(r.total, 6); assert.equal(r.pct, 50);
  const e = PL.planProgress(plan, []);
  assert.equal(e.total, 0); assert.equal(e.pct, 0);
  const rv = PL.planProgress({ id: "p1", phases: PH, reviews: [{ id: "r1", date: "2027-03-01", done: true }, { id: "r2", date: "2027-04-01", done: false }] }, []);
  assert.equal(rv.phases.C.total, 2); assert.equal(rv.phases.C.pct, 50);
});
test("T33 phaseState: chưa tới / đang làm / xong / trễ", () => {
  const p = { s: "2027-01-10", e: "2027-05-31" };
  assert.equal(PL.phaseState(p, { done: 1, total: 4 }, "2027-06-01"), "late");
  assert.equal(PL.phaseState(p, { done: 0, total: 0 }, "2027-06-01"), "late");
  assert.equal(PL.phaseState(p, { done: 0, total: 4 }, "2027-01-09"), "wait");
  assert.equal(PL.phaseState(p, { done: 1, total: 4 }, "2027-01-10"), "go");
  assert.equal(PL.phaseState(p, { done: 1, total: 4 }, "2027-05-31"), "go");
  assert.equal(PL.phaseState(p, { done: 4, total: 4 }, "2027-06-05"), "done");
});
test("T34 chỉ tiêu số: % so mục tiêu, đọc số có dấu phẩy", () => {
  const m = { kind: "num", target: 1000000 };
  assert.deepEqual(plain(PL.metricPct(m, "600,000")), { pct: 60, bad: false });
  assert.deepEqual(plain(PL.metricPct(m, 400000)), { pct: 40, bad: true });
  assert.equal(PL.metricPct(m, ""), null);
  assert.equal(PL.metricPct({ kind: "text", goal: "x" }, "600"), null);
  assert.equal(PL.parseNum("1,000,000"), 1000000); assert.equal(PL.parseNum("1,234.5"), 1234.5); assert.ok(isNaN(PL.parseNum("abc")));
  assert.equal(PL.fmtNum(1234567.5), "1,234,567.5"); assert.equal(PL.fmtNum(600), "600");
});
test("T35 reviewsOn: mốc review đúng ngày, bỏ kế hoạch đã xoá", () => {
  const plans = [{ id: "p1", name: "HSK", reviews: [{ id: "r1", date: "2027-03-01" }, { id: "r2", date: "2027-04-01" }] },
    { id: "p2", name: "Xoá", deleted: true, reviews: [{ id: "r3", date: "2027-03-01" }] }];
  const r = PL.reviewsOn(plans, "2027-03-01");
  assert.equal(r.length, 1); assert.equal(r[0].plan.id, "p1"); assert.equal(r[0].review.id, "r1");
  assert.equal(PL.reviewsOn(plans, "2027-03-02").length, 0);
});
test("T36 newCycle: vòng mới chép mục tiêu + chỉ tiêu, không chép việc, đóng vòng cũ", () => {
  const old = { id: "p1", name: "HSK 1", goal: "Thi đạt", phases: PH, metrics: [{ id: "m1", name: "Từ", kind: "num", target: 1500, unit: "từ" }],
    reviews: [{ id: "r1", date: "2027-03-01", done: true }], act_note: "x", status: "active", cycle: 1 };
  const r = PL.newCycle(old, "p9", "2027-07-01T00:00:00Z");
  assert.equal(r.plan.name, "HSK 1 (vòng 2)"); assert.equal(r.plan.cycle, 2); assert.equal(r.plan.parent_id, "p1");
  assert.deepEqual(plain(r.plan.metrics), plain(old.metrics)); assert.deepEqual(plain(r.plan.reviews), []); assert.deepEqual(plain(r.plan.phases), {});
  assert.equal(r.plan.status, "active"); assert.equal(r.old.status, "done"); assert.equal(old.status, "active");
  assert.equal(PL.newCycle(Object.assign({}, old, { name: "HSK 1 (vòng 2)", cycle: 2 }), "p10", "x").plan.name, "HSK 1 (vòng 3)");
});

test("T37 phaseMarksOn: ngày bắt đầu/kết thúc giai đoạn, bỏ kế hoạch đã xoá", () => {
  const plans = [{ id: "p1", name: "HSK", phases: PH }, { id: "p2", name: "Xoá", deleted: true, phases: PH },
    { id: "p3", name: "1 ngày", phases: { P: { s: "2027-02-01", e: "2027-02-01" } } }];
  assert.deepEqual(plain(PL.phaseMarksOn(plans, "2027-01-10").map((x) => x.phase + x.kind)), ["Ds"]);
  assert.deepEqual(plain(PL.phaseMarksOn(plans, "2027-01-15").map((x) => x.phase + x.kind)), ["Pe"]);
  assert.deepEqual(plain(PL.phaseMarksOn(plans, "2027-06-15").map((x) => x.plan.id + x.phase + x.kind)), ["p1Ce"]);
  assert.deepEqual(plain(PL.phaseMarksOn(plans, "2027-02-01").map((x) => x.plan.id + x.phase + x.kind)), ["p3Pse"]);
  assert.equal(PL.phaseMarksOn(plans, "2027-01-11").length, 0);
});

console.log(`\n${pass} đạt, ${fail} lỗi`);
if (fail) process.exit(1);
