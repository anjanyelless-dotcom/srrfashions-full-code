// Drop in a WebP, JPG, PNG or AVIF with the same basename as the product ID.
const files = import.meta.glob("./assets/images/*.{webp,jpg,jpeg,png,avif}", {
  eager: true,
  query: "?url",
  import: "default",
});
export const photos = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [
    path
      .split("/")
      .pop()
      .replace(/\.[^.]+$/, ""),
    url,
  ]),
);
