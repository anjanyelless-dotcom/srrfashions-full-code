import { useState, useEffect } from "react";
import * as a from "../../services/adminApi";
import * as r from "../../services/adminReferralApi";
import { money, photo } from "../../api";
const loaders = {
  coupons: a.getAllCoupons,
  referrals: r.getAllReferrals,
  settings: a.getReferralSettings,
};
const fields = {
  coupons:
    "code discount_type discount_value minimum_order maximum_discount start_date expiry_date total_usage_limit usage_limit_per_customer is_active",
  settings:
    "is_enabled reward_type new_customer_reward_value referrer_reward_value minimum_order maximum_discount reward_validity_days",
  password: "current_password new_password",
  variant: "color size sku stock_quantity",
};
function Editor({ kind, row = {}, save }) {
  return (
    <form
      className="managerGrid"
      onSubmit={(e) => {
        e.preventDefault();
        const result = {};
        for (const input of e.currentTarget.elements) {
          if (input.name)
            result[input.name] =
              input.type === "checkbox"
                ? input.checked
                : input.type === "number"
                  ? input.value === ""
                    ? null
                    : Number(input.value)
                  : input.type === "datetime-local"
                    ? new Date(input.value).toISOString()
                    : input.value;
        }
        save(result);
      }}
    >
      {fields[kind].split(" ").map((name) => {
        const value = row[name];
        const type = name.startsWith("is_")
          ? "checkbox"
          : name.endsWith("_date")
            ? "datetime-local"
            : name.includes("password")
              ? "password"
              : ["code", "color", "size", "sku"].includes(name)
                ? "text"
                : "number";
        const date =
          type === "datetime-local" && value ? new Date(value) : null;
        return (
          <label key={name}>
            {name.replaceAll("_", " ")}
            {name.endsWith("_type") ? (
              <select name={name} defaultValue={value}>
                <option>FLAT</option>
                <option>PERCENT</option>
              </select>
            ) : (
              <input
                name={name}
                type={type}
                step="any"
                required={
                  type !== "checkbox" &&
                  ![
                    "maximum_discount",
                    "total_usage_limit",
                    "usage_limit_per_customer",
                  ].includes(name)
                }
                defaultChecked={
                  type === "checkbox" ? (value ?? true) : undefined
                }
                defaultValue={
                  type === "checkbox"
                    ? undefined
                    : date
                      ? new Date(+date - date.getTimezoneOffset() * 60000)
                          .toISOString()
                          .slice(0, 16)
                      : (value ?? (name === "minimum_order" ? 0 : ""))
                }
              />
            )}
          </label>
        );
      })}
      <button>Save {kind === "coupons" ? "coupon" : kind}</button>
    </form>
  );
}
function Record({ value }) {
  if (value == null) return null;
  if (typeof value !== "object") return String(value);
  return (
    <dl>
      {Object.entries(value)
        .filter(([k]) => !/password|token|session|secret/i.test(k))
        .map(([k, v]) => (
          <div key={k}>
            <dt>{k.replaceAll("_", " ")}</dt>
            <dd>
              <Record value={v} />
            </dd>
          </div>
        ))}
    </dl>
  );
}
function Lookup({ run }) {
  const [data, set] = useState(null);
  const [id, select] = useState("");
  const [kind, change] = useState("Order");
  const [edit, choose] = useState(null);
  const lookup = {
    Order: a.getAdminOrderDetail,
    Customer: a.getCustomerDetail,
    "Low stock": a.getLowStock,
    "Out of stock": a.getOutOfStock,
    Product: a.getProductById,
  };
  const load = async () => {
    const result = await lookup[kind](id);
    if (kind === "Product")
      result.variants = (await a.getVariantsByProduct(id)).variants;
    set(result);
    choose(null);
  };
  const act = (fn) =>
    run(async () => {
      await fn();
      await load();
    });
  return (
    <>
      <form
        className="managerGrid"
        onSubmit={(e) => {
          e.preventDefault();
          run(load);
        }}
      >
        <select
          value={kind}
          onChange={(e) => {
            change(e.target.value);
            set(null);
          }}
        >
          {Object.keys(lookup).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        {!kind.includes("stock") && (
          <input
            required
            type="number"
            min="1"
            placeholder={kind + " ID"}
            value={id}
            onChange={(e) => {
              select(e.target.value);
              set(null);
            }}
          />
        )}
        <button>View</button>
      </form>
      {kind === "Product" && data && (
        <>
          <h3>Variants</h3>
          {data.variants?.map((v) => (
            <div key={v.id}>
              {v.color} / {v.size} · {v.sku} · {v.stock_quantity} in stock{" "}
              <button onClick={() => choose(v)}>Edit</button>
              <button
                onClick={() =>
                  confirm("Delete this variant?") &&
                  act(() => a.deleteVariant(v.id))
                }
              >
                Delete
              </button>
            </div>
          ))}
          <button onClick={() => choose({})}>Add variant</button>
          {edit && (
            <Editor
              kind="variant"
              key={edit.id || "new"}
              row={edit}
              save={(body) =>
                act(() =>
                  edit.id
                    ? a.updateVariant(edit.id, body)
                    : a.addVariant(id, body),
                )
              }
            />
          )}
          <h3>Product images</h3>
          {data.images?.map((img, i) => (
            <div key={img.id}>
              <img width="64" src={photo(img.image_url)} alt="Product" />{" "}
              <button
                onClick={() =>
                  confirm("Remove image?") &&
                  act(() => a.deleteProductImage(id, img.id))
                }
              >
                Remove
              </button>
              {i > 0 && (
                <button
                  onClick={() =>
                    act(() =>
                      a.reorderProductImages(id, {
                        image_orders: [
                          img,
                          ...data.images.filter((x) => x.id !== img.id),
                        ].map((v, index) => ({
                          image_id: v.id,
                          display_order: index + 1,
                        })),
                      }),
                    )
                  }
                >
                  Move first
                </button>
              )}
            </div>
          ))}
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => {
              const files = Array.from(e.target.files);
              if (files.length) act(() => a.uploadProductImages(id, files));
            }}
          />
        </>
      )}
      <Record value={data} />
    </>
  );
}
export default function Management({ view, onAuthError }) {
  const [data, set] = useState(null),
    [edit, choose] = useState(null),
    [message, say] = useState(""),
    [busy, wait] = useState(false);
  const load = async () => set(loaders[view] ? await loaders[view]() : {});
  async function run(fn) {
    wait(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(e.message);
      if (/expired token/i.test(e.message)) onAuthError();
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    run(load);
  }, [view]);
  const act = (fn) =>
    run(async () => {
      await fn();
      choose(null);
      await load();
      say("Changes saved");
    });
  return (
    <section className="manager">
      <h2>{view === "details" ? "Record lookup" : view}</h2>
      <p role="status">{message}</p>
      <fieldset disabled={busy}>
        {data && (
          <>
            {view === "details" && <Lookup run={run} />}
            {view === "password" && (
              <Editor
                kind="password"
                save={(v) => act(() => a.changeAdminPassword(v))}
              />
            )}
            {view === "settings" && (
              <Editor
                kind="settings"
                row={data.settings || {}}
                save={(v) => act(() => a.updateReferralSettings(v))}
              />
            )}
            {view === "coupons" && (
              <>
                <button onClick={() => choose({})}>New coupon</button>
                {edit && (
                  <Editor
                    kind="coupons"
                    key={edit.id || "new"}
                    row={edit}
                    save={(v) =>
                      act(() =>
                        edit.id
                          ? a.updateCoupon(edit.id, v)
                          : a.createCoupon(v),
                      )
                    }
                  />
                )}
                {data.coupons.map((c) => (
                  <article key={c.id}>
                    {c.code} ·{" "}
                    {c.discount_type === "FLAT"
                      ? money(c.discount_value)
                      : c.discount_value + "%"}{" "}
                    <button onClick={() => choose(c)}>Edit</button>
                    <button
                      onClick={() =>
                        act(() =>
                          a.updateCouponStatus(c.id, {
                            is_active: !c.is_active,
                          }),
                        )
                      }
                    >
                      {c.is_active ? "Disable" : "Enable"}
                    </button>
                    <button
                      onClick={() =>
                        confirm("Delete " + c.code + "?") &&
                        act(() => a.deleteCoupon(c.id))
                      }
                    >
                      Delete
                    </button>
                  </article>
                ))}
              </>
            )}
            {view === "referrals" && (
              <>
                <h3>Referrals ({data.referrals.length})</h3>
                {data.referrals.map((f) => (
                  <article key={f.id}>
                    #{f.id} {f.referrer_name} → {f.referred_user_name} ·{" "}
                    {f.status}{" "}
                    {f.status !== "DISABLED" && (
                      <button
                        onClick={() =>
                          confirm("Disable referral?") &&
                          act(() => r.disableReferral(f.id))
                        }
                      >
                        Disable
                      </button>
                    )}
                  </article>
                ))}
                <h3>Rewards</h3>
                {data.rewards?.map((v) => (
                  <article key={v.id}>
                    Referral #{v.referral_id} · {money(v.reward_amount)}{" "}
                    {v.is_used ? (
                      "Used"
                    ) : (
                      <button
                        onClick={() =>
                          act(() =>
                            v.is_approved
                              ? r.rejectReward(v.id)
                              : r.approveReward(v.id),
                          )
                        }
                      >
                        {v.is_approved ? "Reject" : "Approve"}
                      </button>
                    )}
                  </article>
                ))}
              </>
            )}
          </>
        )}
      </fieldset>
    </section>
  );
}
