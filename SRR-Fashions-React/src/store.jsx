import { createContext, useContext, useEffect, useRef, useState } from "react";
import { slides } from "./catalog";
import { api, token } from "./api";
import { product, fromStorage, toggle } from "./shop";

const Store = createContext(null);
export const useStore = () => useContext(Store);

function useStoredList(key) {
  const [value, setValue] = useState(() => fromStorage(key));
  useEffect(() => {
    try {
      localStorage.setItem("srr.classic." + key, JSON.stringify(value));
    } catch {
      /* Private browsing may allow only in-memory storage. */
    }
  }, [key, value]);
  return [value, setValue];
}

export function Boutique({ children }) {
  const [guest, setGuest] = useStoredList("saved");
  const [accountSaved, setAccountSaved] = useState([]);
  const [wishError, setWishError] = useState("");
  const [saving, setSaving] = useState(false);
  const [bag, setBag] = useState([]);
  const [slide, setSlide] = useState(0);
  const [filter, setFilter] = useState({ mode: "new", cats: [], colors: [] });
  const [stack, setStack] = useState([]);
  const panel = stack.at(-1);
  const [toast, setToast] = useState("");
  const timer = useRef();
  const shopRef = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  function open(type, options = {}) {
    setError("");
    setStack([{ type, ...options }]);
  }
  function push(type, options = {}) {
    setError("");
    setStack((prev) => [...prev, { type, ...options }]);
  }
  function change(options) {
    setStack((prev) =>
      prev.map((p, i) => (i === prev.length - 1 ? { ...p, ...options } : p)),
    );
  }
  const close = () => setStack([]);
  const back = () => setStack((prev) => prev.slice(0, -1));
  const details = (id) =>
    !product(id)?.productId
      ? shop()
      : push("detail", { id, size: "", styled: false });
  const play = (id = slides[slide].item) =>
    open("reel", {
      first: id,
      step: 0,
      paused: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    });

  function shop(mode = "all", cats = [], colors = []) {
    close();
    setFilter({ mode, cats, colors });
    requestAnimationFrame(() =>
      shopRef.current?.scrollIntoView({ block: "start" }),
    );
  }
  const choice = (p) => ({ product_id: p.productId, color: p.color });
  async function syncWishlist() {
    const auth = token();
    if (!auth) return;
    setSaving(true);
    try {
      const local = guest
        .map(product)
        .filter((p) => p?.productId && p.color !== "One colour")
        .map(choice);
      for (let i = 0; i < local.length; i += 500)
        await api("/customer/wishlist", "PUT", {
          items: local.slice(i, i + 500),
        });
      const result = await api("/customer/wishlist");
      if (token() !== auth) return;
      setAccountSaved(
        result.items.map((i) => i.product_id + ":" + i.color).filter(product),
      );
      setGuest([]);
      setWishError("");
    } catch (e) {
      setWishError(e.message);
    } finally {
      setSaving(false);
    }
  }
  async function wish(id) {
    if (saving || busy) return;
    if (user) {
      const auth = token(),
        p = product(id);
      setSaving(true);
      try {
        if (saved.includes(id))
          await api(
            "/customer/wishlist/" +
              p.productId +
              "?color=" +
              encodeURIComponent(p.color),
            "DELETE",
          );
        else await api("/customer/wishlist", "PUT", { items: [choice(p)] });
        if (token() !== auth) return;
        setAccountSaved((prev) => toggle(prev, id));
        setWishError("");
      } catch (e) {
        setWishError(e.message);
        if (!panel) open("saved");
        return;
      } finally {
        setSaving(false);
      }
    } else setGuest((prev) => toggle(prev, id));
    if (panel) return;
    clearTimeout(timer.current);
    setToast(
      saved.includes(id) ? "Removed from wishlist" : "Saved to wishlist",
    );
    timer.current = setTimeout(() => setToast(""), 1750);
  }
  const [user, setUser] = useState(null);
  const saved = user ? accountSaved : guest;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const returned =
    new URLSearchParams(location.search).get("orderId") ||
    new URLSearchParams(location.hash.split("?")[1]).get("orderId");
  const orderId = /^\d+$/.test(returned) ? returned : null;
  async function run(fn) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  async function refresh() {
    const { cart } = await api("/cart");
    setBag(
      cart.items.map((row) => ({
        ...row,
        id: row.product_id + ":" + row.color,
        qty: row.quantity,
      })),
    );
  }
  function logout() {
    sessionStorage.removeItem("srr.customer");
    setUser(null);
    setAccountSaved([]);
    setWishError("");
    setBag([]);
    open("account");
  }
  useEffect(() => {
    window.addEventListener("expired", logout);
    if (!token() && new URLSearchParams(location.search).get("ref"))
      open("account");
    const route =
      location.hash.replace(/^#\/?/, "") || location.pathname.slice(1);
    if (
      ["account", "my-account", "orders", "register", "login"].includes(route)
    )
      open("account");
    if (route === "wishlist") open("saved");
    if (["cart", "checkout"].includes(route)) open("bag");
    if (orderId) open("account", { orderId });
    if (token())
      run(async () => {
        const { user } = await api("/auth/customer/profile");
        setUser(user);
        await syncWishlist();
        await refresh();
      });
    return () => window.removeEventListener("expired", logout);
  }, []);
  function sign(data, register) {
    run(async () => {
      const response = await api(
        "/auth/customer/" + (register ? "register" : "login"),
        "POST",
        data,
      );
      sessionStorage.setItem("srr.customer", response.token);
      setUser(response.user);
      await syncWishlist();
      if (panel.pending) await insert(...panel.pending);
      else await refresh();
    });
  }
  async function insert(id, size) {
    const p = product(id);
    const variant = p.variants.find((v) => v.size === size);
    if (!variant) throw Error("Select an available size.");
    await api("/cart/items", "POST", {
      product_id: p.productId,
      variant_id: variant.id,
      quantity: 1,
    });
    open("bag");
    await refresh();
  }
  function add(id, size) {
    if (!user) return push("account", { pending: [id, size] });
    run(() => insert(id, size));
  }
  function quantity(index, qty) {
    run(async () => {
      await api(
        "/cart/items/" + bag[index].item_id,
        qty ? "PUT" : "DELETE",
        qty ? { quantity: qty } : undefined,
      );
      await refresh();
    });
  }
  const value = {
    user,
    updateUser: setUser,
    busy,
    run,
    error,
    sign,
    logout,
    refresh,
    saved,
    syncWishlist,
    wishError,
    saving,
    bag,
    slide,
    setSlide,
    filter,
    shopRef,
    shop,
    wish,
    add,
    quantity,
    panel,
    open,
    push,
    change,
    close,
    back,
    hasParent: stack.length > 1,
    details,
    play,
  };
  return (
    <Store.Provider value={value}>
      {children}
      <div id="toast" role="status" className={toast ? "show" : ""}>
        {toast}
      </div>
    </Store.Provider>
  );
}
