import test from "node:test";
import assert from "node:assert/strict";
import { populate, api } from "../src/api.js";
import { groups, items } from "../src/catalog.js";
import { filterItems, searchItems } from "../src/shop.js";
test("Catalogue keeps real colour/size combinations and isolates sold-out variants", () => {
  const row = {
    id: 12,
    name: "Rose Kurti",
    category_name: "Kurtis",
    selling_price: "499.00",
    images: [],
    variants: [
      { id: 23, color: "Blue", size: "S", stock_quantity: 0 },
      { id: 24, color: "Blue", size: "M", stock_quantity: 2 },
      { id: 25, color: "Red", size: "L", stock_quantity: 0 },
    ],
  };
  populate([row, { ...row, id: 13 }], [{ name: "Kurtis" }]);
  assert.deepEqual(groups, ["Kurtis"]);
  assert.deepEqual(
    items[0].variants.map((v) => v.id),
    [24],
  );
  assert.equal(items[1].variants.length, 0);
  assert.equal(items[0].price, 499);
  assert.equal(filterItems([], [items[0].id]).length, 2);
  assert.equal(searchItems("rose blue").length, 2);
});
test("Authenticated cart writes and validation errors", async (t) => {
  globalThis.sessionStorage = { getItem: () => "test" };
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(url, "/api/cart/items");
    assert.equal(opts.headers.Authorization, "Bearer test");
    assert.equal(opts.method, "POST");
    assert.equal(JSON.parse(opts.body).variant_id, 24);
    return Response.json({ error: "Insufficient stock" }, { status: 400 });
  });
  await assert.rejects(
    api("/cart/items", "POST", { product_id: 12, variant_id: 24, quantity: 3 }),
    /Insufficient stock/,
  );
});
