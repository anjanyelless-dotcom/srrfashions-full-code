const test = require("node:test"),
  assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
test("Storefront API integration on an empty, migrated srr_test database", async (t) => {
  const url = new URL(process.env.TEST_DATABASE_URL);
  assert.equal(url.pathname, "/srr_test");
  Object.assign(process.env, {
    DATABASE_URL: url.href,
    JWT_SECRET: randomBytes(32).toString("hex"),
    NODE_ENV: "test",
    ENABLE_MANUAL_UPI: "true",
    UPI_ID: "mock@local",
  });
  const db = require("../src/config/database");
  t.after(() => db.end());
  assert.equal(
    (await db.query("select id from users limit 1")).rowCount,
    0,
    "Provide an empty test database",
  );
  const server = require("../src/app").listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  t.after(() => server.close());
  const call = async (token, path, method = "GET", body, status = 200) => {
    const res = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + path,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
        body: JSON.stringify(body),
      },
    );
    const result = await res.json();
    assert.equal(
      res.status,
      status,
      method + " " + path + " " + JSON.stringify(result),
    );
    return result;
  };
  const register = async (i) =>
    (
      await call(
        null,
        "auth/customer/register",
        "POST",
        {
          email: "buyer" + i + "@example.org",
          mobile_number: "900000000" + i,
          full_name: "Test Buyer",
          password: "TestOnly!948",
        },
        201,
      )
    ).token;
  const first = await register(1),
    second = await register(2);
  const a = (...args) => call(first, ...args),
    b = (...args) => call(second, ...args);
  const adminId = (
    await db.query(
      "insert into users(full_name,email,mobile_number,password_hash,role) values('Test Staff','staff@example.org','9000000003','unused','ADMIN') returning id",
    )
  ).rows[0].id;
  const staff = require("jsonwebtoken").sign(
    { id: adminId, role: "ADMIN" },
    process.env.JWT_SECRET,
  );
  const admin = (...args) => call(staff, ...args);
  const cat = (
    await admin("admin/categories", "POST", { name: "Test Kurtis" }, 201)
  ).category;
  await admin(
    "admin/products",
    "POST",
    {
      name: "Test kurti",
      regular_price: 650,
      selling_price: 499,
      category_id: cat.id,
      images: ["https://example.org/mock.jpg"],
      variants: [{ size: "M", color: "Red", stock_quantity: 8, sku: "test" }],
    },
    201,
  );
  const p = (await a("products")).products[0],
    choice = { product_id: p.id, color: "Red" };
  await t.test("Wishlist is private, repeatable and removable", async () => {
    await call(null, "customer/wishlist", "GET", undefined, 401);
    for (let i = 0; i < 2; i++)
      await a("customer/wishlist", "PUT", { items: [choice] });
    assert.deepEqual((await a("customer/wishlist")).items, [choice]);
    assert.deepEqual((await b("customer/wishlist")).items, []);
    await a("customer/wishlist/" + p.id + "?color=Red", "DELETE");
    assert.equal((await a("customer/wishlist")).items.length, 0);
  });
  const line = { product_id: p.id, variant_id: p.variants[0].id, quantity: 1 };
  await a("cart/items", "POST", line, 201);
  await b("cart/items", "POST", line, 201);
  await t.test("Clear bag only affects the signed-in buyer", async () => {
    assert.equal((await b("cart/items", "DELETE")).removed, 1);
    assert.equal((await a("cart")).cart.items.length, 1);
  });
  const offer = {
    offer_type: "FIRST_ORDER",
    title: "Welcome",
    discount_type: "FIXED",
    discount_value: 49,
  };
  await t.test(
    "Offers require staff access and cannot overlap. Quotes never place an order",
    async () => {
      await a("admin/offers", "POST", offer, 403);
      const saved = (await admin("admin/offers", "POST", offer, 201)).offer;
      await admin("admin/offers", "POST", offer, 409);
      assert.equal((await admin("admin/offers")).offers.length, 1);
      const q = await a("checkout/quote", "POST", {
        offer_type: offer.offer_type,
      });
      assert.equal(q.final_amount, 500);
      assert.equal(q.shipping_fee, 50);
      assert.equal((await a("customer/orders")).orders.length, 0);
      await admin("admin/offers/" + saved.id, "PUT", {
        ...offer,
        is_active: false,
      });
      assert.equal((await a("offers")).offers.length, 0);
    },
  );
  await t.test(
    "Tracking requires staff and an eligible order. Only the owner sees it",
    async () => {
      const address = (
        await a(
          "customer/addresses",
          "POST",
          {
            name: "Buyer",
            mobile_number: "9000000001",
            city: "Hyderabad",
            state: "Telangana",
            pincode: "500001",
            house_flat: "23",
            street_area: "Main Road",
          },
          201,
        )
      ).address;
      const request = {
        address_id: address.id,
        payment_method: "UPI",
        expected_total: 549,
      };
      Object.assign(process.env, {
        ENABLE_MANUAL_UPI: "false",
        CASHFREE_CLIENT_ID: "",
        CASHFREE_CLIENT_SECRET: "",
        LIVE_PAYMENT_TEST_MODE: "true",
        CASHFREE_BASE_URL: "https://api.cashfree.com",
      });
      const disabled = await a("payment-settings");
      assert.equal(disabled.cashfree_enabled, false);
      assert.equal(disabled.manual_upi_enabled, false);
      await a("checkout", "POST", request, 503);
      Object.assign(process.env, {
        CASHFREE_CLIENT_ID: "test",
        CASHFREE_CLIENT_SECRET: "test",
      });
      assert.equal((await a("payment-settings")).cashfree_enabled, false);
      Object.assign(process.env, {
        CASHFREE_BASE_URL: "https://sandbox.cashfree.com",
        LIVE_PAYMENT_TEST_MODE: "false",
      });
      const realFetch = global.fetch;
      global.fetch = (url, ...args) =>
        String(url).startsWith("https://sandbox.cashfree.com")
          ? Promise.resolve(
              Response.json({ message: "simulated failure" }, { status: 503 }),
            )
          : realFetch(url, ...args);
      try {
        await a("checkout", "POST", request, 502);
      } finally {
        global.fetch = realFetch;
      }
      assert.equal((await a("customer/orders")).orders.length, 0);
      assert.equal((await a("cart")).cart.items.length, 1);
      Object.assign(process.env, {
        ENABLE_MANUAL_UPI: "true",
        CASHFREE_CLIENT_ID: "",
        CASHFREE_CLIENT_SECRET: "",
      });
      const { order, payment } = await a(
        "checkout",
        "POST",
        {
          payment_method: "MANUAL_UPI",
          address_id: address.id,
          expected_total: 549,
        },
        201,
      );
      const path = "admin/orders/" + order.id + "/tracking",
        body = {
          courier_name: "Test courier",
          tracking_number: "TEST12",
          tracking_url: "https://example.org/TEST12",
        };
      await admin(path, "PUT", body, 409);
      await a(
        "orders/" + order.id + "/payment/submit",
        "POST",
        { utr_number: "000011112222" },
        201,
      );
      await admin("admin/payments/" + payment.id + "/approve", "POST", {});
      await a(path, "PUT", body, 403);
      await admin(
        path,
        "PUT",
        { ...body, tracking_url: "http://example.org" },
        400,
      );
      await admin(path, "PUT", body);
      assert.equal(
        (await a("customer/orders/" + order.id)).order.tracking_number,
        "TEST12",
      );
      await b("customer/orders/" + order.id, "GET", undefined, 404);
    },
  );
});
