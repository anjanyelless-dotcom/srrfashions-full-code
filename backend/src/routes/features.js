const router = require("express").Router();
const db = require("../config/database");
const { authenticate, authorize } = require("../middleware/auth");
const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (e) {
    next(e);
  }
};
const staff = [authenticate, authorize("ADMIN")];
const customer = [authenticate, authorize("CUSTOMER")];
const id = (x) => /^\d{1,9}$/.test(String(x)) && Number(x) > 0;
const clean = (x) => (typeof x === "string" ? x.trim() : "");
const bad = (res, error) => res.status(400).json({ error });
router.get(
  "/customer/wishlist",
  ...customer,
  handle(async (req, res) => {
    const result = await db.query(
      "SELECT w.product_id,w.color FROM customer_wishlist w JOIN products p ON p.id=w.product_id WHERE w.user_id=$1 AND p.is_active ORDER BY w.created_at DESC",
      [req.user.id],
    );
    res.json({ items: result.rows });
  }),
);
router.put(
  "/customer/wishlist",
  ...customer,
  handle(async (req, res) => {
    const items = req.body?.items;
    if (
      !Array.isArray(items) ||
      !items.length ||
      items.length > 500 ||
      items.some(
        (i) => !id(i?.product_id) || !clean(i?.color) || i.color.length > 50,
      )
    )
      return bad(res, "Choose valid products and colours.");
    const rows = await db.query(
      `WITH choices AS (SELECT DISTINCT x.product_id,x.color FROM jsonb_to_recordset($2::jsonb) x(product_id integer,color text)
 JOIN products p ON p.id=x.product_id AND p.is_active
 WHERE EXISTS(SELECT 1 FROM product_variants v WHERE v.product_id=x.product_id AND v.color=x.color)),
 added AS (INSERT INTO customer_wishlist(user_id,product_id,color) SELECT $1,product_id,color FROM choices ON CONFLICT DO NOTHING)
 SELECT * FROM choices`,
      [req.user.id, JSON.stringify(items)],
    );
    if (!rows.rowCount) return bad(res, "The selected styles are unavailable.");
    res.json({ items: rows.rows });
  }),
);
router.delete(
  "/customer/wishlist/:id",
  ...customer,
  handle(async (req, res) => {
    if (!id(req.params.id) || !clean(req.query.color))
      return bad(res, "Choose a colour.");
    await db.query(
      "DELETE FROM customer_wishlist WHERE user_id=$1 AND product_id=$2 AND color=$3",
      [req.user.id, req.params.id, req.query.color],
    );
    res.json({ removed: true });
  }),
);
router.delete(
  "/cart/items",
  ...customer,
  handle(async (req, res) => {
    const result = await db.query(
      "DELETE FROM cart_items i USING carts c WHERE c.id=i.cart_id AND c.user_id=$1",
      [req.user.id],
    );
    res.json({ removed: result.rowCount });
  }),
);
router.put(
  "/admin/orders/:id/tracking",
  ...staff,
  handle(async (req, res) => {
    const carrier = clean(req.body?.courier_name),
      num = clean(req.body?.tracking_number),
      url = clean(req.body?.tracking_url);
    if (
      !id(req.params.id) ||
      !carrier ||
      !num ||
      carrier.length > 100 ||
      num.length > 100 ||
      url.length > 1000
    )
      return bad(res, "Enter the courier and tracking number.");
    if (
      url &&
      (!URL.canParse(url) ||
        new URL(url).protocol !== "https:" ||
        new URL(url).username ||
        new URL(url).password)
    )
      return bad(res, "Use an HTTPS tracking link.");
    const result = await db.query(
      `UPDATE orders SET courier_name=$2,tracking_number=$3,tracking_url=$4,updated_at=now() WHERE id=$1 AND order_status IN ('CONFIRMED','PROCESSING','PACKED','SHIPPED','DELIVERED') RETURNING id,courier_name,tracking_number,tracking_url`,
      [req.params.id, carrier, num, url || null],
    );
    if (!result.rowCount)
      return res
        .status(409)
        .json({ error: "Tracking requires a confirmed order." });
    res.json({ order: result.rows[0] });
  }),
);
router.get(
  "/admin/offers",
  ...staff,
  handle(async (req, res) =>
    res.json({
      offers: (await db.query("SELECT * FROM offers ORDER BY id DESC")).rows,
    }),
  ),
);
const fields = [
  "title",
  "description",
  "offer_type",
  "discount_type",
  "discount_value",
  "minimum_order_value",
  "maximum_discount",
  "coupon_code",
  "start_date",
  "end_date",
  "usage_limit",
  "per_user_limit",
  "is_active",
];
const save = handle(async (req, res) => {
  const x = req.body || {},
    edit = req.method === "PUT";
  if (edit && !id(req.params.id)) return bad(res, "Invalid offer");
  const data = {
    ...x,
    title: clean(x.title),
    description: clean(x.description),
    coupon_code: clean(x.coupon_code) || null,
    start_date: x.start_date || new Date().toISOString(),
    end_date: x.end_date || null,
    minimum_order_value: x.minimum_order_value ?? 0,
    is_active: x.is_active ?? true,
  };
  if (
    !data.title ||
    data.title.length > 255 ||
    data.description.length > 500 ||
    data.coupon_code?.length > 50 ||
    !["FIRST_ORDER", "REFERRAL", "NEXT_ORDER", "SPECIAL", "BIRTHDAY"].includes(
      x.offer_type,
    ) ||
    !["FIXED", "PERCENTAGE"].includes(x.discount_type) ||
    typeof data.is_active !== "boolean"
  )
    return bad(res, "Check offer details.");
  for (const key of [
    "discount_value",
    "minimum_order_value",
    "maximum_discount",
  ]) {
    if (key === "maximum_discount" && data[key] == null) continue;
    if (
      !/^\d{1,8}(\.\d{1,2})?$/.test(String(data[key])) ||
      (key !== "minimum_order_value" && Number(data[key]) <= 0)
    )
      return bad(res, "Check discount and order amounts.");
  }
  if (x.discount_type === "PERCENTAGE" && x.discount_value > 100)
    return bad(res, "Percentage cannot exceed 100.");
  if (["usage_limit", "per_user_limit"].some((k) => x[k] != null && !id(x[k])))
    return bad(res, "Usage limits must be positive integers.");
  if (
    !Number.isFinite(Date.parse(data.start_date)) ||
    (data.end_date &&
      !(Date.parse(data.end_date) > Date.parse(data.start_date)))
  )
    return bad(res, "Check offer dates.");
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(23450,hashtext($1))", [
      x.offer_type,
    ]);
    if (
      data.is_active &&
      (
        await client.query(
          `SELECT 1 FROM offers WHERE offer_type=$1 AND id<>$2 AND is_active AND start_date<=COALESCE($4::timestamp,'infinity') AND COALESCE(end_date,'infinity')>=$3`,
          [data.offer_type, req.params.id || 0, data.start_date, data.end_date],
        )
      ).rowCount
    ) {
      await client.query("ROLLBACK");
      return res
        .status(409)
        .json({
          error: "Another active offer of this type overlaps these dates.",
        });
    }
    const values = fields.map((k) => data[k] ?? null),
      params = fields.map((_, i) => "$" + (i + 1));
    const sql = edit
      ? "UPDATE offers SET " +
        fields.map((k, i) => k + "=" + params[i]).join(",") +
        ",updated_at=now() WHERE id=$14"
      : "INSERT INTO offers (" +
        fields.join(",") +
        ") VALUES (" +
        params.join(",") +
        ")";
    if (edit) values.push(req.params.id);
    const result = await client.query(sql + " RETURNING *", values);
    await client.query("COMMIT");
    if (!result.rowCount)
      return res.status(404).json({ error: "Offer not found" });
    res.status(edit ? 200 : 201).json({ offer: result.rows[0] });
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
});
router.post("/admin/offers", ...staff, save);
router.put("/admin/offers/:id", ...staff, save);
module.exports = router;
