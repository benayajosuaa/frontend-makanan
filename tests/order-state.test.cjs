const { test } = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const vm = require("node:vm");
const fs = require("node:fs");
const context = { exports: {} };
vm.runInNewContext(
  ts.transpileModule(fs.readFileSync("src/lib/order-state.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText,
  context,
);
const { orderAttempt, canShowPickup, nextAdminStatus } = context.exports;
test("identical order retry preserves its idempotency key; changed payload creates another key", () => {
  let calls = 0;
  const key = () => `key-${++calls}`;
  const first = orderAttempt('{"quantity":1}', null, key);
  assert.equal(orderAttempt(first.payload, first, key).key, "key-1");
  assert.equal(calls, 1);
  assert.equal(orderAttempt('{"quantity":2}', first, key).key, "key-2");
});
test("pickup stays blocked for unpaid, refunded, disputed, terminal and review orders", () => {
  for (const payment_status of [
    "unpaid",
    "pending",
    "refunded",
    "partially_refunded",
    "disputed",
  ])
    assert.equal(
      canShowPickup({ order_status: "ready", payment_status }),
      false,
    );
  for (const order_status of [
    "completed",
    "cancelled",
    "expired",
    "awaiting_payment",
  ])
    assert.equal(
      canShowPickup({ order_status, payment_status: "paid" }),
      false,
    );
  assert.equal(
    canShowPickup({
      order_status: "ready",
      payment_status: "paid",
      requires_review: true,
    }),
    false,
  );
  for (const order_status of ["paid", "preparing", "ready"])
    assert.equal(canShowPickup({ order_status, payment_status: "paid" }), true);
});
test("admin may only prepare paid orders and mark preparing orders ready; completion is separate", () => {
  assert.equal(
    nextAdminStatus({ order_status: "paid", payment_status: "paid" }),
    "preparing",
  );
  assert.equal(
    nextAdminStatus({ order_status: "preparing", payment_status: "paid" }),
    "ready",
  );
  for (const order_status of [
    "awaiting_payment",
    "ready",
    "completed",
    "cancelled",
    "expired",
  ])
    assert.equal(
      nextAdminStatus({ order_status, payment_status: "paid" }),
      null,
    );
  assert.equal(
    nextAdminStatus({ order_status: "paid", payment_status: "disputed" }),
    null,
  );
  assert.equal(
    nextAdminStatus({
      order_status: "preparing",
      payment_status: "paid",
      requires_review: true,
    }),
    null,
  );
});
