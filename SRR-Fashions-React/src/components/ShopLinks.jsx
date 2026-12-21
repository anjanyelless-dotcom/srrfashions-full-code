import { useEffect } from "react";
import { useStore } from "../store";
import { items, groups } from "../catalog";
import { api, home, photo } from "../api";
export default function ShopLinks() {
  const { open, shop, run } = useStore();
  useEffect(() => {
    const path = location.hash.startsWith("#/")
      ? location.hash.slice(1)
      : location.pathname;
    const m = path.match(/^\/(product|category|product-category)\/([^/?#]+)/);
    if (!m || location.search.includes("orderId=")) return;
    const key = encodeURIComponent(decodeURIComponent(m[2]));
    const route = /^\d+$/.test(key) ? key : "slug/" + key;
    run(async () => {
      try {
        if (m[1] === "product") {
          const { product } = await api("/products/" + route);
          const p = items.find((i) => i.productId === product.id);
          if (!p) throw Error("Product unavailable");
          open("detail", { id: p.id, size: "" });
        } else {
          const url = "/categories/" + route;
          const [{ category }, result] = await Promise.all([
            api(url),
            api(url + "/products?limit=40"),
          ]);
          const found = result.products;
          for (let i = 2; i <= result.pagination.totalPages; i++)
            found.push(
              ...(await api(url + "/products?limit=40&page=" + i)).products,
            );
          const cats = groups
            .map((name, i) =>
              name === category.name ||
              found.some((p) => p.category_name === name)
                ? i
                : -1,
            )
            .filter((i) => i >= 0);
          if (!cats.length) throw Error("This collection is empty");
          shop("all", cats);
        }
      } catch (e) {
        open("search");
        throw e;
      }
    });
  }, []);
  const banners = [...(home.home_banners || []), ...(home.offer_banners || [])];
  if (!banners.length) return null;
  return (
    <section className="storeBanners" aria-label="Store promotions">
      {banners.map((b) => {
        const img = (
          <img
            alt="SRR Fashions promotion"
            loading="lazy"
            src={photo(b.image_url)}
          />
        );
        return b.link_url && /^(https?:\/\/|\/[^/])/.test(b.link_url) ? (
          <a key={b.id} href={b.link_url}>
            {img}
          </a>
        ) : (
          <button key={b.id} onClick={() => shop()}>
            {img}
          </button>
        );
      })}
    </section>
  );
}
