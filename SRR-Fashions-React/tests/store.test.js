import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { items, groups, slides, storePhone } from "../src/catalog.js";
import {
  looks,
  searchItems,
  filterItems,
  isSample,
  addLine,
  enquiry,
  product,
  toggle,
} from "../src/shop.js";

test("Catalogue IDs, categories, campaign references and photographs resolve", () => {
  const names = readdirSync(
    new URL("../src/assets/images/", import.meta.url),
  ).map((file) => file.replace(/\.[^.]+$/, ""));
  assert.equal(new Set(names).size, names.length);
  assert.equal(new Set(items.map((p) => p.id)).size, items.length);
  for (const p of items) {
    assert.ok(names.includes(isSample(p) ? "styles" : p.id), p.name);
    assert.ok(p.group.length > 0 && p.group.every((i) => groups[i]));
  }
  for (const look of looks) {
    assert.ok(look.product && !isSample(look.product));
    assert.ok(names.includes(look.image));
  }
  for (const slide of slides)
    assert.ok(product(slide.item).group.includes(slide.group));
});

test("Search recognizes spoken collection names, colours and alternative spellings", () => {
  assert.ok(searchItems("three piece mint").some((p) => p.id === "mint"));
  assert.ok(searchItems("Tshirt").some((p) => p.id === "cocoa"));
  assert.ok(searchItems("kurti butter").some((p) => p.id === "yellow"));
  assert.equal(searchItems("zz-no-match").length, 0);
});

test("Category and colour filters work together", () => {
  assert.deepEqual(
    filterItems([1], ["yellow", "wine"]).map((p) => p.id),
    ["yellow"],
  );
  assert.deepEqual(filterItems([2], ["mint"]), []);
  assert.equal(filterItems([], []).length, items.length);
});

test("Wishlist toggles are reversible", () => {
  const saved = toggle(["red"], "mint");
  assert.deepEqual(saved, ["red", "mint"]);
  assert.deepEqual(toggle(saved, "mint"), ["red"]);
});

test("Matching sizes combine, different sizes stay separate and quantity stays within bounds", () => {
  const initial = addLine([], "red", "S");
  const merged = addLine(initial, "red", "S");
  const mixed = addLine(merged, "red", "M");
  assert.equal(initial[0].qty, 1);
  assert.equal(merged[0].qty, 2);
  assert.equal(mixed.length, 2);
  assert.equal(
    addLine([{ id: "red", qty: 99, size: "S" }], "red", "S")[0].qty,
    99,
  );
});

test("The WhatsApp enquiry includes colour, size, quantity and the sample disclaimer", () => {
  const link = new URL(
    enquiry([
      { id: "red", size: "M", qty: 2 },
      { id: "cocoa", size: "", qty: 1 },
    ]),
  );
  assert.equal(link.origin, "https://wa.me");
  assert.equal(link.pathname, "/" + storePhone);
  const message = link.searchParams.get("text");
  assert.ok(
    message.includes(
      product("red").name + " (" + product("red").color + ") – M × 2",
    ),
  );
  assert.ok(message.includes("Similar to the sample " + product("cocoa").name));
});
