import { items, groups } from "./catalog.js";
const host = (import.meta.env?.VITE_API_URL || "/api").replace(/\/$/, "");
const base = host.endsWith("/api") ? host : host + "/api";
export const token = () => sessionStorage.getItem("srr.customer");
export async function api(path, method = "GET", body) {
  const auth = token();
  const multipart = body instanceof FormData;
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(auth ? { Authorization: "Bearer " + auth } : {}),
      ...(body && !multipart ? { "Content-Type": "application/json" } : {}),
    },
    body: multipart ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(35000),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 401 && auth && token() === auth) {
    sessionStorage.removeItem("srr.customer");
    window.dispatchEvent(new Event("expired"));
  }
  if (!res.ok || !data)
    throw Object.assign(
      Error(
        data?.errors?.join?.(" ") ||
          data?.error ||
          data?.message ||
          "Store unavailable. Please try again.",
      ),
      { status: res.status },
    );
  return data;
}
export function photo(url) {
  if (!url) return undefined;
  return new URL(url, new URL(base, location.href).origin + "/").href;
}
export function populate(products, categories) {
  const names = new Set(products.map((p) => p.category_name || "Other"));
  const flatten = (tree) =>
    tree.flatMap((c) => [c.name, ...flatten(c.children || [])]);
  groups.splice(
    0,
    groups.length,
    ...new Set([...flatten(categories).filter((n) => names.has(n)), ...names]),
  );
  items.length = 0;
  for (const p of products) {
    const style = p.category_name || "Other";
    for (const color of new Set(
      p.variants.length ? p.variants.map((v) => v.color) : ["One colour"],
    )) {
      const variants = p.variants.filter(
        (v) => v.color === color && v.stock_quantity > 0,
      );
      items.push({
        ...p,
        id: p.id + ":" + color,
        productId: p.id,
        style,
        group: [groups.indexOf(style)],
        color,
        hue: color.toLowerCase().replaceAll(" ", ""),
        variants,
        price: Number(p.selling_price),
        image: photo(p.images[0]?.image_url),
      });
    }
  }
}
export let home = {};
export async function loadShop() {
  const [{ categories }, first, homepage] = await Promise.all([
    api("/categories"),
    api("/products?limit=40"),
    api("/home").catch(() => ({})),
  ]);
  home = homepage;
  const products = first.products;
  for (let i = 2; i <= first.pagination.totalPages; i++)
    products.push(...(await api("/products?limit=40&page=" + i)).products);
  populate(products, categories);
}
export const money = (n) =>
  "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const apiOrigin = new URL(
  base,
  globalThis.location?.href || "http://localhost",
).origin;
