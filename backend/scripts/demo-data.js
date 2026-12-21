const bcrypt = require("bcryptjs");

module.exports = async (pool) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(776669)");
    await client.query(
      "CREATE TABLE IF NOT EXISTS srr_demo_install(version integer PRIMARY KEY)",
    );
    if (
      (await client.query("SELECT 1 FROM srr_demo_install WHERE version=1"))
        .rowCount
    ) {
      await client.query("COMMIT");
      return;
    }
    if (
      (
        await client.query(
          "SELECT 1 FROM users UNION ALL SELECT 1 FROM products LIMIT 1",
        )
      ).rowCount
    )
      throw Error("Demo database has pre-existing data. No changes made.");
    const { items, groups } =
      await import("../../SRR-Fashions-React/src/catalog.js");
    const insert = async (sql, args = []) =>
      (await client.query(sql + " RETURNING id", args)).rows[0].id;
    const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const image = (p) =>
      "http://127.0.0.1:3000/demo-images/" +
      (p.panel == null ? p.id + ".webp" : "styles.webp#panel=" + p.panel);
    const categories = [];
    for (const [i, g] of groups.entries()) {
      const first = items.find((p) => p.group.includes(i));
      categories.push(
        await insert(
          "INSERT INTO categories(name,slug,display_order,image_url) VALUES($1,$2,$3,$4)",
          [g, slug(g), i, image(first)],
        ),
      );
    }
    const styles = [];
    for (const [i, p] of items.entries()) {
      const price = [1499, 1099, 1399, 999, 1299, 799, 499, 349, 849][i];
      const product = await insert(
        "INSERT INTO products(name,slug,description,category_id,regular_price,selling_price,discount,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,now()-$8*interval '1 minute')",
        [
          p.name,
          slug(p.name),
          p.description,
          categories[p.group.at(-1)],
          price + 300,
          price,
          Math.round(30000 / (price + 300)),
          i,
        ],
      );
      await client.query(
        "INSERT INTO product_images(product_id,image_url,display_order) VALUES($1,$2,1)",
        [product, image(p)],
      );
      let variant;
      for (const size of ["S", "M", "L", "XL", "XXL"]) {
        const id = await insert(
          "INSERT INTO product_variants(product_id,color,size,sku,stock_quantity) VALUES($1,$2,$3,$4,$5)",
          [
            product,
            p.color,
            size,
            "SRR-" + p.id.toUpperCase() + "-" + size,
            size === "XXL" ? i % 4 : 12 + i,
          ],
        );
        if (size === "M") variant = id;
      }
      styles.push({ p, price, product, variant });
    }
    const password = await bcrypt.hash("SrrDemo!2026", 10);
    const people = [];
    for (const [i, name] of [
      "Store Admin",
      "Ananya Rao",
      "Meera Reddy",
      "Kavya Devi",
      "Priya Rao",
    ].entries()) {
      const user = await insert(
        "INSERT INTO users(full_name,email,mobile_number,password_hash,role,referral_code) VALUES($1,$2,$3,$4,$5,$6)",
        [
          name,
          ["admin", "buyer", "meera", "kavya", "priya"][i] + "@example.test",
          "900100100" + i,
          password,
          i ? "CUSTOMER" : "ADMIN",
          "SRRDEMO" + i,
        ],
      );
      if (!i) continue;
      const address = await insert(
        "INSERT INTO addresses(user_id,name,mobile_number,house_flat,street_area,city,state,pincode,is_default) VALUES($1,$2,$3,'12','Demo Lane','Hyderabad','Telangana','500001',true)",
        [user, name, "900100100" + i],
      );
      people.push({ user, address });
    }
    for (const [i, state] of [
      "DELIVERED",
      "SHIPPED",
      "PACKED",
      "PAYMENT_VERIFICATION_PENDING",
      "CONFIRMED",
      "PROCESSING",
    ].entries()) {
      const { p, price, product, variant } = styles[i];
      const { user, address } = people[[0, 0, 1, 2, 3, 1][i]],
        fee = price >= 999 ? 0 : 50;
      const id = await insert(
        "INSERT INTO orders(order_number,user_id,address_id,subtotal,shipping_fee,final_amount,order_status,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,now()-$8*interval '1 day')",
        [
          "ORD" + String(i + 1).padStart(6, "0"),
          user,
          address,
          price,
          fee,
          price + fee,
          state,
          5 - i,
        ],
      );
      await client.query(
        "INSERT INTO order_items(order_id,product_id,variant_id,product_name,color,size,quantity,price_at_purchase) VALUES($1,$2,$3,$4,$5,'M',1,$6)",
        [id, product, variant, p.name, p.color, price],
      );
      await client.query(
        "INSERT INTO payments(order_id,amount,payment_method,payment_status,utr_number) VALUES($1,$2,'MANUAL_UPI',$3,$4)",
        [id, price + fee, i === 3 ? state : "PAID", "DEMO0000000" + i],
      );
      if (i === 1)
        await client.query(
          "UPDATE orders SET courier_name='Demo Express',tracking_number='SRR-DEMO-002' WHERE id=$1",
          [id],
        );
    }
    await client.query(
      "INSERT INTO coupons(code,discount_type,discount_value,start_date,expiry_date) VALUES('SAVE100','FLAT',100,now()-interval '1 day',now()+interval '1 year')",
    );
    await client.query(
      "INSERT INTO offers(title,description,offer_type,discount_type,discount_value,maximum_discount) VALUES('The festive edit','10% off up to ₹150','SPECIAL','PERCENTAGE',10,150)",
    );
    await client.query(
      "INSERT INTO referral_settings(is_enabled,reward_type,new_customer_reward_value,referrer_reward_value,minimum_order) VALUES(true,'FLAT',50,50,499)",
    );
    await client.query("INSERT INTO srr_demo_install VALUES(1)");
    await client.query("COMMIT");
    console.log(
      "Loaded nine products, 45 variants, four customers and six orders.",
    );
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
};
