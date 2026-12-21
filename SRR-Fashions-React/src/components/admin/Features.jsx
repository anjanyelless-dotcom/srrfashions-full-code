import { useEffect, useState } from "react";
import { apiOrigin } from "../../api";
async function staff(path, method = "GET", body) {
  const res = await fetch(apiOrigin + "/api/admin/" + path, {
    method,
    headers: {
      Authorization: "Bearer " + localStorage.getItem("admin_token"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "Could not save changes.");
  return data;
}
export function Tracking({ order }) {
  const [saved, set] = useState(order),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  if (
    !["CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED"].includes(
      order.order_status,
    )
  )
    return null;
  async function submit(e) {
    e.preventDefault();
    wait(true);
    try {
      const data = await staff(
        "orders/" + order.id + "/tracking",
        "PUT",
        Object.fromEntries(new FormData(e.currentTarget)),
      );
      set(data.order);
      say("Tracking saved. Update shipping status separately.");
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <details className="manager">
      <summary>Parcel tracking</summary>
      <form onSubmit={submit} className="managerGrid">
        <label>
          Courier
          <input
            name="courier_name"
            defaultValue={saved.courier_name || ""}
            required
            maxLength={100}
          />
        </label>
        <label>
          Tracking number
          <input
            name="tracking_number"
            defaultValue={saved.tracking_number || ""}
            required
            maxLength={100}
          />
        </label>
        <label>
          Tracking link (optional)
          <input
            type="url"
            name="tracking_url"
            defaultValue={saved.tracking_url || ""}
            placeholder="https://"
          />
        </label>
        <button disabled={busy}>Save tracking</button>
        <span role="status">{msg}</span>
      </form>
    </details>
  );
}
function local(value) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(+date - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function Offers() {
  const [rows, set] = useState([]),
    [edit, choose] = useState(null),
    [msg, say] = useState(""),
    [busy, wait] = useState(false);
  const load = async () => set((await staff("offers")).offers);
  useEffect(() => {
    load().catch((e) => say(e.message));
  }, []);
  async function save(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    body.is_active = !!body.is_active;
    for (const name of ["maximum_discount", "usage_limit", "per_user_limit"])
      body[name] ||= null;
    for (const name of ["start_date", "end_date"])
      body[name] = body[name] ? new Date(body[name]).toISOString() : null;
    wait(true);
    say("");
    try {
      await staff(
        edit.id ? "offers/" + edit.id : "offers",
        edit.id ? "PUT" : "POST",
        body,
      );
      choose(null);
      await load();
      say("Offer saved");
    } catch (e) {
      say(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="manager">
      <h2>Offers</h2>
      <p>
        Save a new offer or edit an existing one. Uncheck Active to stop an
        offer and preserve its order history.
      </p>
      <button
        onClick={() => choose({ is_active: true, minimum_order_value: 0 })}
      >
        New offer
      </button>
      <p role="status">{msg}</p>
      {edit && (
        <form className="managerGrid" onSubmit={save} key={edit.id || "new"}>
          {["title", "description", "coupon_code"].map((k) => (
            <label key={k}>
              {k.replaceAll("_", " ")}
              <input
                name={k}
                defaultValue={edit[k] || ""}
                required={k === "title"}
              />
            </label>
          ))}
          <label>
            Offer type
            <select name="offer_type" defaultValue={edit.offer_type}>
              {[
                "FIRST_ORDER",
                "NEXT_ORDER",
                "SPECIAL",
                "REFERRAL",
                "BIRTHDAY",
              ].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Discount type
            <select name="discount_type" defaultValue={edit.discount_type}>
              <option>FIXED</option>
              <option>PERCENTAGE</option>
            </select>
          </label>
          {[
            "discount_value",
            "minimum_order_value",
            "maximum_discount",
            "usage_limit",
            "per_user_limit",
          ].map((k, i) => (
            <label key={k}>
              {k.replaceAll("_", " ")}
              <input
                type="number"
                min={i === 1 ? 0 : i >= 3 ? 1 : 0.01}
                step={i >= 3 ? 1 : 0.01}
                name={k}
                defaultValue={edit[k] ?? ""}
                required={i < 2}
              />
            </label>
          ))}
          {["start_date", "end_date"].map((k) => (
            <label key={k}>
              {k.replaceAll("_", " ")}
              <input
                type="datetime-local"
                name={k}
                defaultValue={local(edit[k])}
              />
            </label>
          ))}
          <label>
            Active
            <input
              type="checkbox"
              name="is_active"
              defaultChecked={edit.is_active}
            />
          </label>
          <button disabled={busy}>Save offer</button>
          <button type="button" onClick={() => choose(null)}>
            Cancel
          </button>
        </form>
      )}
      {rows.map((r) => (
        <article key={r.id}>
          #{r.id} · {r.title} · {r.offer_type} ·{" "}
          {r.discount_type === "FIXED"
            ? "₹" + r.discount_value
            : r.discount_value + "%"}{" "}
          · {r.is_active ? "Enabled" : "Disabled"}{" "}
          <button onClick={() => choose(r)}>Edit</button>
        </article>
      ))}
    </section>
  );
}
