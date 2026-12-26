import assert from "node:assert/strict";
import { test } from "node:test";
import { judgeAddress } from "./address-policy.ts";
import { cartFor, checkout } from "./checkout.ts";
import { score } from "./detector.ts";
import { splitOrder } from "./order-split.ts";

test("address policy blocks internal addresses, however they are written", () => {
  for (const ip of ["127.0.0.1", "169.254.169.254", "10.1.2.3", "172.31.255.255", "::1", "fe80::1",
    "::ffff:127.0.0.1", "::ffff:a9fe:a9fe", "64:ff9b::10.0.0.1", "2002:7f00:1::", "2001:db8::1", "::"])
    assert.equal(judgeAddress(ip).kind, "blocked", ip);
});

test("address policy allows public addresses", () => {
  for (const ip of ["8.8.8.8", "172.32.0.1", "2606:4700:4700::1111", "::ffff:8.8.8.8", "64:ff9b::8.8.8.8"])
    assert.equal(judgeAddress(ip).kind, "allowed", ip);
});

test("address policy rejects things that are not addresses", () => {
  for (const ip of ["", "localhost", "1.2.3", "256.1.1.1", "01.2.3.4", "1::2::3", ":"])
    assert.equal(judgeAddress(ip).kind, "invalid", ip);
});

test("one strong signal is not enough, and a login form vetoes", () => {
  assert.equal(score(new Set(["url"])).onTranscript, false);
  assert.equal(score(new Set(["url", "semesters"])).onTranscript, true);
  assert.deepEqual(score(new Set(["url", "title", "login"])), { total: 2, onTranscript: false });
});

test("checkout changes everything or nothing", () => {
  assert.deepEqual(checkout(cartFor("ok"), "ok").stockAfter, [4, 1]);
  assert.equal(checkout(cartFor("ok"), "ok").total, 111);
  assert.deepEqual(checkout(cartFor("short"), "short").stockAfter, [6, 1]);
  assert.deepEqual(checkout(cartFor("crash"), "crash").stockAfter, [6, 4]);
});

test("each extra store adds to delivery and gets its own sub-order", () => {
  const p = (id: number, store: string) => ({ id, name: `p${id}`, price: 10, store });
  const order = splitOrder([p(1, "a"), p(2, "b"), p(3, "a")]);
  assert.equal(order.subOrders.length, 2);
  assert.equal(order.deliveryFee, 35);
  assert.equal(order.totalPayable, 70);
});
