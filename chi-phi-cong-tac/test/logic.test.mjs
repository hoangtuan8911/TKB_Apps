// Test hàm thuần của Chi phí công tác. Chạy: node chi-phi-cong-tac/test/logic.test.mjs (không cần cài gì).
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const code = /<script id="logic">([\s\S]*?)<\/script>/.exec(html)[1];
const ctx = {};
vm.runInNewContext(code + "\nthis.CT = CT;", ctx);
const CT = ctx.CT;

let pass = 0, fail = 0;
function test(name, fn) {
  try { fn(); pass++; console.log("✓ " + name); }
  catch (e) { fail++; console.log("✗ " + name + "\n   " + e.message); }
}
const plain = (v) => JSON.parse(JSON.stringify(v));
const B2 = { id: "b1", name: "Test", people: [{ name: "Nick", color: "#111111" }, { name: "Robert", color: "#222222" }], default_payer: "Robert" };
const B3 = { id: "b3", name: "HN", people: [{ name: "A" }, { name: "B" }, { name: "C" }] };
let n = 0;
const E = (o) => Object.assign({ id: "i" + (++n), book_id: "b1", kind: "expense", date: "2026-10-29", title: "Cơm", amount: 60000, payer: "Robert", split: ["Nick", "Robert"], ord: n, deleted: false, created_at: "2026-10-29T00:00:0" + (n % 10) + "Z" }, o);

test("T1 money: phẩy phần nghìn, làm tròn tới đồng, số âm", () => {
  assert.equal(CT.money(1744000), "1,744,000");
  assert.equal(CT.money(33333.33), "33,333");
  assert.equal(CT.money(0), "0");
  assert.equal(CT.money(-431000), "-431,000");
});
test("T2 formatInput: chèn phẩy khi gõ, bỏ chữ, giữ 1 dấu chấm 2 số lẻ", () => {
  assert.equal(CT.formatInput("1250000"), "1,250,000");
  assert.equal(CT.formatInput("1,25a0,000"), "1,250,000");
  assert.equal(CT.formatInput("1234.567"), "1,234.56");
  assert.equal(CT.formatInput("1234.5.6"), "1,234.56");
  assert.equal(CT.formatInput("007"), "7");
  assert.equal(CT.formatInput(".5"), "0.5");
  assert.equal(CT.formatInput(""), "");
});
test("T3 parseAmount: chỉ nhận số đầy đủ, không gõ tắt k", () => {
  assert.equal(CT.parseAmount("60,000"), 60000);
  assert.equal(CT.parseAmount("1,234,567.5"), 1234567.5);
  assert.equal(CT.parseAmount("60"), 60);
  assert.equal(CT.parseAmount("60k"), null);
  assert.equal(CT.parseAmount("0"), null);
  assert.equal(CT.parseAmount(""), null);
});
test("T4 caretPos: con trỏ đứng sau đúng chữ số", () => {
  assert.equal(CT.caretPos("1,250,000", 4), 5);   // sau "1,250"
  assert.equal(CT.caretPos("1,250,000", 7), 9);
  assert.equal(CT.caretPos("1,250,000", 0), 0);
});
test("T5 calc: dữ liệu cũ Nick & Robert ra Nick trả Robert 431,000", () => {
  // Nick chi 441,000; Robert chi 1,303,000; tổng 1,744,000 chia đôi
  const items = [E({ payer: "Nick", amount: 441000 }), E({ payer: "Robert", amount: 1303000 })];
  const c = CT.calc(B2, items);
  assert.equal(c.total, 1744000);
  assert.equal(c.share.Nick, 872000);
  assert.deepEqual(plain(c.settle), [{ from: "Nick", to: "Robert", amount: 431000 }]);
});
test("T6 calc: chi riêng chỉ người đó chịu; chuyển tiền trừ nợ, không tính tổng", () => {
  const items = [E({ payer: "Robert", amount: 100000, split: ["Nick"] }),
    E({ kind: "transfer", from_person: "Nick", to_person: "Robert", amount: 40000, title: "", payer: "", split: [] })];
  const c = CT.calc(B2, items);
  assert.equal(c.total, 100000);
  assert.equal(c.share.Robert, 0);
  assert.deepEqual(plain(c.settle), [{ from: "Nick", to: "Robert", amount: 60000 }]);
});
test("T7 calc: bỏ khoản đã xoá và khoản của bảng khác; đếm ngày", () => {
  const items = [E({ date: "2026-10-29" }), E({ date: "2026-10-30" }), E({ deleted: true, amount: 999999 }), E({ book_id: "zz", amount: 5 })];
  const c = CT.calc(B2, items);
  assert.equal(c.total, 120000); assert.equal(c.days, 2); assert.equal(c.expenses.length, 2);
});
test("T8 settle 3 người: ít lần chuyển nhất, cân bằng thì rỗng", () => {
  const items = [E({ book_id: "b3", payer: "A", amount: 90000, split: ["A", "B", "C"] })];
  const c = CT.calc(B3, items);
  assert.deepEqual(plain(c.settle), [{ from: "B", to: "A", amount: 30000 }, { from: "C", to: "A", amount: 30000 }]);
  assert.deepEqual(plain(CT.settle(["A", "B"], { A: 0.4, B: -0.4 })), []);
});
test("T9 groupByDay: ngày mới trước, trong ngày theo ord, tổng ngày không tính chuyển tiền", () => {
  const items = [E({ id: "a", date: "2026-10-29", ord: 2 }), E({ id: "b", date: "2026-10-29", ord: 1 }), E({ id: "c", date: "2026-10-30", ord: 5 }),
    E({ id: "t", date: "2026-10-30", kind: "transfer", amount: 7, ord: 6 })];
  const g = CT.groupByDay(items, "b1");
  assert.deepEqual(plain(g.map((d) => d.date)), ["2026-10-30", "2026-10-29"]);
  assert.deepEqual(plain(g[1].items.map((r) => r.id)), ["b", "a"]);
  assert.equal(g[0].total, 60000);
});
test("T10 moveItem: đổi ord với khoản kề; đầu/cuối không đổi; ord bằng nhau thì lệch 0.5", () => {
  const d = [{ id: "a", ord: 1 }, { id: "b", ord: 5 }];
  assert.deepEqual(plain(CT.moveItem(d, "b", -1)), [{ id: "b", ord: 1 }, { id: "a", ord: 5 }]);
  assert.deepEqual(plain(CT.moveItem(d, "a", -1)), []);
  assert.deepEqual(plain(CT.moveItem([{ id: "a", ord: 3 }, { id: "b", ord: 3 }], "a", 1)), [{ id: "a", ord: 3.5 }]);
});
test("T11 splitLabel: đủ người là Tất cả", () => {
  assert.equal(CT.splitLabel(B2, ["Robert", "Nick"]), "Tất cả");
  assert.equal(CT.splitLabel(B2, ["Nick"]), "Nick");
  assert.equal(CT.splitLabel(B3, ["A", "C"]), "A, C");
});
test("T12 suggest: khớp đầu từ, không dấu, hay dùng trước, bỏ đúng chữ đang gõ", () => {
  const items = [E({ title: "Cafe sáng" }), E({ title: "Cafe sáng" }), E({ title: "Cafe" }), E({ title: "Cơm trưa" }), E({ title: "Bánh cuốn" }), E({ title: "Ca ngừ", deleted: true })];
  assert.deepEqual(plain(CT.suggest(items, "ca")), ["Cafe sáng", "Cafe"]);
  assert.deepEqual(plain(CT.suggest(items, "com")), ["Cơm trưa"]);
  assert.deepEqual(plain(CT.suggest(items, "cuon")), ["Bánh cuốn"]);
  assert.deepEqual(plain(CT.suggest(items, "Cafe")), ["Cafe sáng"]);
  assert.deepEqual(plain(CT.suggest(items, "")), []);
});
test("T13 validateExpense / validateTransfer", () => {
  const ok = { amount: 1, title: "x", date: "2026-10-29", payer: "Nick", split: ["Nick"] };
  assert.equal(CT.validateExpense(B2, ok), "");
  assert.notEqual(CT.validateExpense(B2, Object.assign({}, ok, { amount: null })), "");
  assert.notEqual(CT.validateExpense(B2, Object.assign({}, ok, { title: " " })), "");
  assert.notEqual(CT.validateExpense(B2, Object.assign({}, ok, { split: [] })), "");
  assert.notEqual(CT.validateExpense(B2, Object.assign({}, ok, { payer: "Lạ" })), "");
  assert.equal(CT.validateTransfer(B2, { from_person: "Nick", to_person: "Robert", amount: 5, date: "2026-10-29" }), "");
  assert.notEqual(CT.validateTransfer(B2, { from_person: "Nick", to_person: "Nick", amount: 5, date: "2026-10-29" }), "");
});
test("T14 validatePerson / validateBook: trùng tên (không phân biệt hoa, dấu), trống", () => {
  assert.notEqual(CT.validatePerson(B2.people, "nick"), "");
  assert.notEqual(CT.validatePerson(B2.people, " "), "");
  assert.equal(CT.validatePerson(B2.people, "Jarvis"), "");
  assert.notEqual(CT.validateBook("", B2.people), "");
  assert.notEqual(CT.validateBook("A", []), "");
});
test("T15 merge: giữ bản updated_at mới nhất, bỏ khỏi hàng chờ khi mây mới hơn", () => {
  const local = [{ id: "x", v: 1, updated_at: "2026-12-31T10:00:00Z" }, { id: "y", v: 1, updated_at: "2026-12-31T10:00:00Z" }];
  const remote = [{ id: "x", v: 2, updated_at: "2026-12-31T11:00:00Z" }, { id: "y", v: 0, updated_at: "2026-12-31T09:00:00Z" }, { id: "z", v: 3, updated_at: "2026-12-31T09:00:00Z" }];
  const m = CT.merge(local, remote, ["x", "y"], (r) => r);
  const by = Object.fromEntries(m.list.map((r) => [r.id, r.v]));
  assert.deepEqual(by, { x: 2, y: 1, z: 3 });
  assert.deepEqual(plain(m.pending), ["y"]);
});
test("T16 normItem/normBook: số tiền dạng chuỗi từ mây thành số; người dạng chuỗi có màu", () => {
  assert.equal(CT.normItem({ amount: "1744000.00", ord: "3" }).amount, 1744000);
  const b = CT.normBook({ id: "q", people: ["A", { name: "B" }] });
  assert.equal(b.people[0].name, "A"); assert.ok(b.people[1].color);
});

console.log("\n" + pass + " đạt, " + fail + " lỗi");
process.exit(fail ? 1 : 0);
