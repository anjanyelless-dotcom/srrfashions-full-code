import { groups, items, storePhone, reelFrames } from "./catalog.js";

const editorial = [...items];
export const product = (id) =>
  items.find((p) => p.id === id) || editorial.find((p) => p.id === id);
export const isSample = (p) => p.panel !== undefined;
export const looks = reelFrames.map((frame) => ({
  ...frame,
  product: product(frame.item),
}));
export const sizes = ["XS", "S", "M", "L", "XL", "XXL"];
export const toggle = (values, value) =>
  values.includes(value)
    ? values.filter((v) => v !== value)
    : [...values, value];
export const whatsapp = (message) =>
  "https://wa.me/" + storePhone + "?text=" + encodeURIComponent(message);

export function enquiry(bag) {
  const lines = bag.map(({ id, size, qty }) => {
    const p = product(id);
    return (
      (isSample(p) ? "Similar to the sample " : "") +
      p.name +
      " (" +
      p.color +
      ")" +
      (size ? " – " + size : "") +
      " × " +
      qty
    );
  });
  return whatsapp(
    [
      "Hello SRR Fashions, could you confirm the prices and availability of the following?",
      ...lines,
    ].join("\n"),
  );
}

export function fromStorage(key) {
  try {
    const rows = JSON.parse(localStorage.getItem("srr.classic." + key));
    if (!Array.isArray(rows)) return [];
    if (key === "saved") return [...new Set(rows.filter(product))];
    return rows.filter(
      (line) =>
        product(line?.id) &&
        (line.size === "" || sizes.includes(line.size)) &&
        Number.isInteger(line.qty) &&
        line.qty > 0 &&
        line.qty <= 99,
    );
  } catch {
    return [];
  }
}

export function addLine(bag, id, size) {
  const existing = bag.find((line) => line.id === id && line.size === size);
  if (!existing) return [...bag, { id, size, qty: 1 }];
  return bag.map((line) =>
    line === existing ? { ...line, qty: Math.min(line.qty + 1, 99) } : line,
  );
}
export function filterItems(cats, colors) {
  return items.filter(
    (p) =>
      (!cats.length || cats.some((g) => p.group.includes(g))) &&
      (!colors.length ||
        colors.includes(p.id) ||
        (p.productId && colors.some((id) => product(id)?.color === p.color))),
  );
}
function normal(text) {
  return text
    .toLowerCase()
    .replace(/three/g, "3")
    .replace(/two/g, "2")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
export function searchItems(query) {
  const terms = normal(query).split(" ");
  return items.filter((p) => {
    const label = normal(
      [
        p.name,
        p.color,
        p.style,
        p.description,
        p.group.map((g) => groups[g]).join(" "),
        !p.productId && p.group.some((g) => [0, 1, 2].includes(g))
          ? "churidar churidars kurti kurtis dresses"
          : "",
        !p.productId && p.group.includes(4) ? "tees tshirts" : "",
      ].join(" "),
    );
    return terms.every((term) => label.includes(term));
  });
}
