import { useState, useEffect } from "react";
import { api, money, photo } from "../api";
import { useStore } from "../store";
const values = (e) => Object.fromEntries(new FormData(e.currentTarget));
function Fields({ names, row = {} }) {
  return names.split(" ").map((name) => (
    <label key={name}>
      {name === "identifier" ? "Email or mobile" : name.replaceAll("_", " ")}
      <input
        required
        name={name}
        defaultValue={row[name] || ""}
        type={
          name.endsWith("password")
            ? "password"
            : ["password", "email"].includes(name)
              ? name
              : "text"
        }
        pattern={
          name === "mobile_number"
            ? "[6-9][0-9]{9}"
            : name === "pincode"
              ? "[1-9][0-9]{5}"
              : undefined
        }
      />
    </label>
  ));
}
function useData(path) {
  const [state, set] = useState({});
  useEffect(() => {
    let live = true;
    api(path)
      .then((data) => live && set({ data, path }))
      .catch((e) => live && set({ error: e.message, path }));
    return () => {
      live = false;
    };
  }, [path]);
  return state.path === path ? state : {};
}
function Auth() {
  const { sign, busy } = useStore();
  const referral = new URLSearchParams(location.search).get("ref");
  const [register, toggle] = useState(
    !!referral || location.pathname === "/register",
  );
  return (
    <form
      className="commerce"
      key={String(register)}
      onSubmit={(e) => {
        e.preventDefault();
        const input = values(e);
        if (!input.referral_code) delete input.referral_code;
        sign(input, register);
      }}
    >
      <Fields
        names={
          register
            ? "full_name email mobile_number password"
            : "identifier password"
        }
      />
      {register && (
        <label>
          Referral code (optional)
          <input name="referral_code" defaultValue={referral || ""} />
        </label>
      )}
      {register && (
        <small>
          Use 8 or more characters with uppercase, lowercase, a number and a
          symbol.
        </small>
      )}
      <button disabled={busy} className="cta">
        {register ? "Create account" : "Sign in"}
      </button>
      <button type="button" className="line" onClick={() => toggle(!register)}>
        {register ? "Already registered? Sign in" : "Create account"}
      </button>
    </form>
  );
}
async function pay(session, id) {
  if (!session) throw Error("Payment session unavailable. Check your orders.");
  const settings = await api("/payment-settings");
  if (!settings.cashfree_enabled || settings.demo_mode)
    throw Error("Payment unavailable.");
  if (!window.Cashfree)
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
      script.onload = resolve;
      script.onerror = () =>
        reject(Error("Cashfree unavailable. Retry from your orders."));
      document.head.append(script);
    });

  const cf = window.Cashfree({ mode: settings.cashfree_mode });
  const result = await cf.checkout({
    paymentSessionId: session,
    redirectTarget: "_modal",
  });
  if (result?.error) throw Error(result.error.message);
  location.assign("/?orderId=" + id);
}
function Order({ id }) {
  const { refresh, run, busy, open } = useStore();
  const settings = useData("/payment-settings").data;
  const [attemptMessage, note] = useState("");
  const [tick, set] = useState(0);
  const { data, error } = useData("/customer/orders/" + id);
  const check = useData(
    "/customer/orders/" + id + "/payment-status?check=" + tick,
  );
  const status = check.data;
  useEffect(() => {
    if (status?.payment_status === "PAID") run(refresh);
    if (status?.payment_status !== "PAYMENT_PENDING" || tick >= 5) return;
    const timer = setTimeout(() => set(tick + 1), 4000);
    return () => clearTimeout(timer);
  }, [status, tick]);
  return (
    <section className="commerce">
      <button className="line" onClick={() => open("account")}>
        All orders
      </button>
      {error || check.error}
      {data && (
        <>
          <h3>
            {data.order.order_number} · {money(data.order.final_amount)}
          </h3>
          {data.order.tracking_number &&
            data.order.order_status !== "CANCELLED" && (
              <article>
                <strong>{data.order.courier_name}</strong>
                <p>Tracking number · {data.order.tracking_number}</p>
                {data.order.tracking_url && (
                  <a
                    className="line"
                    href={data.order.tracking_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Track parcel
                  </a>
                )}
              </article>
            )}
          {data.items.map((i) => (
            <p key={i.id}>
              {i.product_name} · {i.color} / {i.size} × {i.quantity}
            </p>
          ))}
          <p>
            {status?.order_status || data.order.order_status} ·{" "}
            {status?.payment_status ||
              data.order.payment_status ||
              "No payment session"}
          </p>
        </>
      )}
      {attemptMessage && status?.payment_status !== "PAID" && (
        <p role="status">{attemptMessage}</p>
      )}
      {settings?.demo_mode &&
        status?.payment_status === "PAYMENT_PENDING" &&
        status.payment_session_id && (
          <>
            <p>Test payment · No money will move</p>
            {["success", "failure"].map((outcome) => (
              <button
                key={outcome}
                disabled={busy}
                className={outcome === "success" ? "cta" : "line"}
                onClick={() =>
                  run(async () => {
                    await api("/demo/payments/" + id, "POST", { outcome });
                    note(
                      outcome === "success"
                        ? "Simulation submitted. Checking status…"
                        : "Simulated failure. Retry this order without creating a new one.",
                    );
                    set((t) => t + 1);
                  })
                }
              >
                Simulate {outcome}
              </button>
            ))}
          </>
        )}
      {settings?.cashfree_enabled &&
        !settings.demo_mode &&
        status?.payment_status === "PAYMENT_PENDING" &&
        status.cf_order_status === "ACTIVE" &&
        status.payment_session_id && (
          <button
            disabled={busy}
            className="cta"
            onClick={() => run(() => pay(status.payment_session_id, id))}
          >
            Continue payment
          </button>
        )}
      {data && <OrderActions order={data.order} status={status} />}
      <button className="line" onClick={() => set(tick + 1)}>
        Refresh payment status
      </button>
    </section>
  );
}
function History() {
  const { user, logout, open } = useStore();
  const [page, set] = useState(1);
  const { data, error } = useData("/customer/orders?page=" + page);
  return (
    <div className="commerce">
      <h3>{user.full_name}</h3>
      {user.email}
      <button className="line" onClick={logout}>
        Sign out
      </button>
      <Personal />
      <h3>My orders</h3>
      {error ||
        (!data
          ? "Loading…"
          : !data.orders.length
            ? "No orders yet."
            : data.orders.map((o) => (
                <button
                  className="orderRow"
                  key={o.id}
                  onClick={() => open("account", { orderId: o.id })}
                >
                  {o.order_number} · {money(o.final_amount)}
                  <br />
                  {o.order_status} · {o.payment_status || "No payment session"}
                </button>
              )))}
      {page > 1 && <button onClick={() => set(page - 1)}>Previous</button>}
      {page < data?.pagination.totalPages && (
        <button onClick={() => set(page + 1)}>Next</button>
      )}
    </div>
  );
}
export function Account() {
  const { user, panel } = useStore();
  return !user ? (
    <Auth />
  ) : panel.orderId ? (
    <Order key={panel.orderId} id={panel.orderId} />
  ) : (
    <History />
  );
}
export function Checkout() {
  const { bag, run, busy, open } = useStore();
  const { data, error } = useData("/customer/addresses");
  const settings = useData("/payment-settings");
  const [address, choose] = useState(null);
  const [code, type] = useState("");
  const [coupon, apply] = useState(null);
  const [manual, setManual] = useState(false);
  const [placed, mark] = useState(false);
  const subtotal = bag.reduce((n, b) => n + Number(b.item_total), 0);
  const [attempt, retry] = useState(0);
  const [estimate, showEstimate] = useState({});
  const selection = JSON.stringify({
    offer_type: coupon?.offer_type,
    use_referral_reward: !!coupon?.reward,
    coupon_code: coupon?.code,
  });
  const quoteKey = selection + ":" + subtotal + ":" + attempt;
  useEffect(() => {
    let active = true;
    api("/checkout/quote", "POST", JSON.parse(selection))
      .then((q) => {
        if (active) showEstimate({ key: quoteKey, q });
      })
      .catch((e) => {
        if (active) showEstimate({ key: quoteKey, error: e.message });
      });
    return () => {
      active = false;
    };
  }, [quoteKey, selection]);
  const quote = estimate.key === quoteKey ? estimate.q : null;
  const total = quote?.final_amount;

  if (!bag.length || bag.some((i) => !i.can_fulfill_quantity))
    return (
      <button className="line" onClick={() => open("bag")}>
        Review bag availability
      </button>
    );
  if (!data || !settings.data)
    return <p>{error || settings.error || "Loading checkout…"}</p>;
  const {
    cashfree_enabled: gateway,
    manual_upi_enabled: upi,
    demo_mode: demo,
  } = settings.data;
  const available = gateway || upi;
  const useManual = upi && (!gateway || manual);
  const selected =
    address ??
    data.addresses.find((a) => a.is_default)?.id ??
    data.addresses[0]?.id ??
    "";
  function submit(e) {
    e.preventDefault();
    if (!available || !quote || placed || busy) return;
    const fields = values(e);
    run(async () => {
      let address_id = selected;
      if (!selected) {
        const res = await api("/customer/addresses", "POST", {
          ...fields,
          country: "India",
        });
        address_id = res.address.id;
        data.addresses.push(res.address);
        choose(address_id);
      }
      mark(true);
      try {
        const { order, payment } = await api("/checkout", "POST", {
          address_id: Number(address_id),
          payment_method: useManual ? "MANUAL_UPI" : "UPI",
          offer_type: coupon?.offer_type,
          use_referral_reward: !!coupon?.reward,
          expected_total: total,
          coupon_code: coupon?.code,
        });
        open("account", { orderId: order.id });
        if (!useManual && !demo)
          await pay(payment.payment_session_id, order.id);
      } catch (e) {
        if (
          e.status === 502 ||
          (!e.message.includes("session") &&
            e.name === "Error" &&
            e.status < 500)
        )
          mark(false);
        throw e;
      }
    });
  }
  return (
    <form className="commerce" onSubmit={submit}>
      <h3>Delivery address</h3>
      <select
        aria-label="Delivery address"
        value={selected}
        onChange={(e) => choose(e.target.value)}
      >
        {data.addresses.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name} · {a.house_flat}, {a.street_area}, {a.city} {a.pincode}
          </option>
        ))}
        <option value="">New address</option>
      </select>
      {!selected && (
        <Fields names="name mobile_number house_flat street_area city state pincode" />
      )}
      <Discounts
        chosen={coupon}
        apply={apply}
        type={type}
        subtotal={subtotal}
      />
      <label>
        Coupon
        <input
          value={code}
          disabled={!!coupon}
          onChange={(e) => type(e.target.value)}
        />
      </label>
      <button
        type="button"
        className="line"
        disabled={busy || !code.trim()}
        onClick={() =>
          run(async () => {
            if (coupon) {
              if (coupon.code) await api("/cart/coupon", "DELETE");
              apply(null);
              type("");
            } else
              apply(
                (await api("/cart/coupon/apply", "POST", { code: code.trim() }))
                  .coupon,
              );
          })
        }
      >
        {coupon
          ? "Remove discount · " + money(coupon.discount)
          : "Apply coupon"}
      </button>
      <p>
        {quote ? (
          <>
            Subtotal {money(quote.subtotal)} · Shipping{" "}
            {money(quote.shipping_fee)}
            {quote.discount > 0 && " · Discount " + money(quote.discount)}
          </>
        ) : estimate.key === quoteKey && estimate.error ? (
          <>
            {estimate.error}{" "}
            <button
              type="button"
              className="line"
              onClick={() => retry(attempt + 1)}
            >
              Retry
            </button>
          </>
        ) : (
          "Checking total…"
        )}
      </p>
      {demo && <p role="status">Demo checkout · No money will move.</p>}
      {!available && (
        <p role="alert">
          Payments are currently unavailable. Your bag is saved. Please contact
          SRR Fashions or try again later.
        </p>
      )}
      {gateway && upi && (
        <label>
          Payment method
          <select
            value={manual ? "manual" : "gateway"}
            onChange={(e) => setManual(e.target.value === "manual")}
          >
            <option value="gateway">
              {demo ? "Simulated payment" : "Cashfree"}
            </option>
            <option value="manual">Manual UPI verification</option>
          </select>
        </label>
      )}
      <button disabled={!available || busy || placed || !quote} className="cta">
        {!available
          ? "Checkout unavailable"
          : !quote
            ? "Checking total…"
            : useManual
              ? "Place manual UPI order · " + money(total)
              : demo
                ? "Create test order · " + money(total)
                : settings.data.live_payment_test_mode
                  ? "Sandbox payment · " +
                    money(settings.data.live_payment_test_amount)
                  : "Pay " + money(total) + " via Cashfree"}
      </button>
      {placed && (
        <button className="line" type="button" onClick={() => open("account")}>
          Check orders before retrying
        </button>
      )}
    </form>
  );
}
function Personal() {
  const { run, updateUser } = useStore();
  const profile = useData("/auth/customer/profile");
  const ref = useData("/referrals/me");
  const [revision, reload] = useState(0);
  const book = useData("/customer/addresses?v=" + revision);
  const [edit, select] = useState(null);
  const [notice, show] = useState("");
  function save(fn) {
    run(async () => {
      show("");
      await fn();
      reload((n) => n + 1);
      select(null);
      show("Changes saved");
    });
  }
  return (
    <>
      <p role="status">{notice || profile.error || book.error || ref.error}</p>
      <details>
        <summary>Profile and password</summary>
        {profile.data && (
          <form
            className="commerce"
            onSubmit={(e) => {
              e.preventDefault();
              const body = values(e);
              body.date_of_birth ||= null;
              save(async () =>
                updateUser(
                  (await api("/auth/customer/profile", "PUT", body)).user,
                ),
              );
            }}
          >
            <Fields
              names="full_name email mobile_number"
              row={profile.data.user}
            />
            <label>
              Date of birth
              <input
                type="date"
                name="date_of_birth"
                defaultValue={profile.data.user.date_of_birth || ""}
              />
            </label>
            <button className="cta">Save profile</button>
          </form>
        )}
        <form
          className="commerce"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              body = values(e);
            save(async () => {
              await api("/auth/customer/change-password", "PUT", body);
              form.reset();
            });
          }}
        >
          <Fields names="current_password new_password" />
          <button className="line">Change password</button>
        </form>
      </details>
      <details>
        <summary>Delivery addresses</summary>
        {book.data?.addresses.map((a) => (
          <article key={a.id}>
            <p>
              {a.name} · {a.mobile_number}
            </p>
            <p>
              {[
                a.house_flat,
                a.street_area,
                a.landmark,
                a.city,
                a.state,
                a.pincode,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
            <button className="line" onClick={() => select(a)}>
              Edit
            </button>{" "}
            {a.is_default ? (
              "Default"
            ) : (
              <button
                className="line"
                onClick={() =>
                  save(() =>
                    api("/customer/addresses/" + a.id + "/default", "PATCH"),
                  )
                }
              >
                Make default
              </button>
            )}{" "}
            <button
              className="line"
              onClick={() =>
                confirm("Remove this address?") &&
                save(() => api("/customer/addresses/" + a.id, "DELETE"))
              }
            >
              Remove
            </button>
          </article>
        ))}
        <button className="line" onClick={() => select({})}>
          Add address
        </button>
        {edit && (
          <form
            className="commerce"
            key={edit.id || "new"}
            onSubmit={(e) => {
              e.preventDefault();
              const body = { ...values(e), country: "India" };
              save(() =>
                api(
                  "/customer/addresses" + (edit.id ? "/" + edit.id : ""),
                  edit.id ? "PUT" : "POST",
                  body,
                ),
              );
            }}
          >
            <Fields
              names="name mobile_number house_flat street_area city state pincode"
              row={edit}
            />
            <label>
              Landmark
              <input name="landmark" defaultValue={edit.landmark || ""} />
            </label>
            <button className="cta">Save address</button>
          </form>
        )}
      </details>
      {ref.data?.referralCode && (
        <details>
          <summary>Refer a friend</summary>
          <p>Code · {ref.data.referralCode}</p>
          <input
            readOnly
            aria-label="Referral link"
            onFocus={(e) => e.target.select()}
            value={
              location.origin +
              "/?ref=" +
              encodeURIComponent(ref.data.referralCode)
            }
          />
          <p>
            {ref.data.totalReferrals} referrals ·{" "}
            {money(ref.data.totalRewardsEarned)} earned
          </p>
          {ref.data.referrals.map((r) => (
            <p key={r.id}>
              {r.referred_user_name} · {r.status}
            </p>
          ))}
        </details>
      )}
    </>
  );
}
function Discounts({ subtotal, chosen, apply, type }) {
  const { run } = useStore();
  const coupons = useData("/cart/coupon/available"),
    offers = useData("/offers"),
    eligible = useData("/offers/eligibility"),
    ref = useData("/customer/referral");
  const reward = ref.data?.rewards
    .filter((r) => r.is_approved && !r.is_used)
    .at(-1);
  if (chosen) return null;
  return (
    <details>
      <summary>Available coupons and offers</summary>
      {[coupons, offers, eligible, ref].map(
        (x, i) => x.error && <p key={i}>{x.error}</p>,
      )}
      {coupons.data?.available_coupons.map((c) => (
        <button
          key={c.id}
          type="button"
          className="orderRow"
          onClick={() =>
            run(async () => {
              apply(
                (await api("/cart/coupon/apply", "POST", { code: c.code }))
                  .coupon,
              );
              type(c.code);
            })
          }
        >
          {c.code} · Save {money(c.discount)}
        </button>
      ))}
      {offers.data?.offers.map((o) => (
        <button
          type="button"
          key={o.id}
          className="orderRow"
          disabled={eligible.data?.eligibility[o.offerType]?.eligible === false}
          onClick={() =>
            run(async () => {
              const d = await api("/offers/apply", "POST", {
                offer_type: o.offerType,
                subtotal,
              });
              apply({ offer_type: d.offer.type, discount: d.discount });
              type(d.offer.title);
            })
          }
        >
          {o.title} ·{" "}
          {eligible.data?.eligibility[o.offerType]?.reason ||
            o.description ||
            "Apply"}
        </button>
      ))}
      {reward && (
        <button
          type="button"
          className="orderRow"
          onClick={() => {
            apply({ reward: true, discount: Number(reward.reward_amount) });
            type("Referral reward");
          }}
        >
          Use reward · {money(reward.reward_amount)}
        </button>
      )}
      {!reward &&
        !coupons.data?.available_coupons.length &&
        !offers.data?.offers.length && <p>No discounts available.</p>}
    </details>
  );
}
function OrderActions({ order, status }) {
  const { run, open } = useStore();
  const settings = useData("/payment-settings");
  const state = status?.order_status || order.order_status;
  const payment = status?.payment_status || order.payment_status;
  const manual =
    settings.data?.manual_upi_enabled &&
    !order.cashfree_order_id &&
    ["PAYMENT_PENDING", "REJECTED"].includes(payment);
  return (
    <>
      {order.rejection_reason && <p>{order.rejection_reason}</p>}
      {manual && (
        <form
          className="commerce"
          onSubmit={(e) => {
            e.preventDefault();
            const body = new FormData(e.currentTarget);
            run(async () => {
              await api(
                "/orders/" +
                  order.id +
                  "/payment/" +
                  (payment === "REJECTED" ? "resubmit" : "submit"),
                "POST",
                body,
              );
              open("account");
            });
          }}
        >
          <p>
            {settings.data?.demo_mode
              ? "Demo only. Enter a sample UTR such as 123456789012. Do not transfer money."
              : "Send " +
                money(order.final_amount) +
                " to " +
                settings.data?.payee_name +
                " · " +
                settings.data?.upi_id +
                "."}{" "}
            Submit your UTR or payment screenshot for review.
          </p>
          {settings.data?.upi_qr_url && (
            <img
              width="170"
              src={photo(settings.data.upi_qr_url)}
              alt="UPI QR code"
            />
          )}
          <label>
            UTR
            <input name="utr_number" pattern="[a-zA-Z0-9]{12,22}" />
          </label>
          <label>
            Screenshot
            <input
              type="file"
              name="screenshot"
              accept="image/jpeg,image/png,image/webp"
            />
          </label>
          <label>
            Notes
            <input name="notes" />
          </label>
          <button className="cta">
            {payment === "REJECTED" ? "Resubmit" : "Submit"} proof
          </button>
        </form>
      )}
      {[
        "PENDING",
        "PAYMENT_REJECTED",
        "PAYMENT_VERIFICATION_PENDING",
        "CONFIRMED",
      ].includes(state) &&
        (!order.cashfree_order_id ||
          (status && status.cf_order_status !== "ACTIVE")) && (
          <button
            className="line"
            onClick={() =>
              confirm(
                "Cancel this order? Refunds are handled separately by the store.",
              ) &&
              run(async () => {
                await api("/customer/orders/" + order.id + "/cancel", "PATCH");
                open("account");
              })
            }
          >
            Cancel order
          </button>
        )}
    </>
  );
}
