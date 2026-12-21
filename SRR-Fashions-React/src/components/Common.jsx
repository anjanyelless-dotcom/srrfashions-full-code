import { photos } from "../photos";
import { groups } from "../catalog";
import { isSample } from "../shop";
import { useStore } from "../store";

export function Icon({ name, className = "" }) {
  return (
    <svg className={"ico " + className} aria-hidden="true">
      <use href={"#s-" + name} />
    </svg>
  );
}
export function Brand() {
  return (
    <a href="#top" className="brand" aria-label="SRR Fashions home">
      <span>SRR</span>
      <small>Fashions</small>
      <Icon name="wing" className="wing" />
      <Icon name="wing" className="wing rightWing" />
    </a>
  );
}

export function Photo({ p, edge = false }) {
  if (p.productId && !p.image)
    return <span className="visual noPhoto">Image unavailable</span>;
  const panel = p.panel ?? p.image?.match(/styles\.webp#panel=([0-3])$/)?.[1];
  const sample = panel !== undefined;
  const sheet = sample
    ? `sheet ${panel % 2 ? "right" : ""} ${panel >= 2 ? "bottom" : ""}`
    : "";
  return (
    <span
      className={`visual ${sheet} ${edge ? "edge" : ""}`}
      aria-hidden={edge || undefined}
    >
      <img
        src={p.image || photos[sample ? "styles" : p.id]}
        draggable="false"
        alt={edge ? "" : p.color + " · " + p.name}
      />
    </span>
  );
}
export function CampaignPhoto({ look }) {
  return (
    <div
      className={"filmImage " + look.part}
      style={{ "--pos": look.pos, "--phone": look.phone }}
    >
      <img
        draggable="false"
        src={photos[look.image]}
        alt={look.product.name + " campaign"}
      />
    </div>
  );
}
export function Swatch({ p }) {
  return <span className="swatch" style={{ "--hue": p.hue }} />;
}
export function Badge({ p }) {
  if (p.productId)
    return (
      <strong>
        {" "}
        ₹{p.price.toLocaleString("en-IN")} {!p.variants.length && " · Sold out"}
      </strong>
    );
  return isSample(p) ? <span className="sample">Sample style</span> : null;
}
export function Colour({ p }) {
  return (
    <span className="meta">
      <Swatch p={p} />
      {p.color} <Badge p={p} />
    </span>
  );
}
export function Favourite({ p, row = false }) {
  const { saved, wish, saving, busy } = useStore();
  const active = saved.includes(p.id);
  const label = active ? "Remove from wishlist" : "Save to wishlist";
  return (
    <button
      className={row ? "saveRow" : "fav"}
      disabled={saving || busy}
      onClick={() => wish(p.id)}
      aria-label={label + ", " + p.name}
      aria-pressed={active}
    >
      <Icon name="heart" className={row ? "filled" : ""} />
      {row && (active ? "Saved to wishlist" : label)}
    </button>
  );
}
export function CollectionLinks({ arrows = true }) {
  const { shop } = useStore();
  return groups.map((g, i) => (
    <button
      key={g}
      className={arrows ? "item" : ""}
      onClick={() => shop("all", [i])}
    >
      {g}
      {arrows && <Icon name="next" />}
    </button>
  ));
}
export function Empty({ icon, title, body }) {
  const { shop } = useStore();
  return (
    <div className="empty">
      <Icon name={icon} />
      <h3>{title}</h3>
      <p>{body}</p>
      <button className="cta" onClick={() => shop()}>
        Shop all styles
      </button>
    </div>
  );
}
export function Watch({ id }) {
  const { play } = useStore();
  return (
    <button className="watch" onClick={() => play(id)}>
      <span>
        <Icon name="play" />
      </span>
      Play lookbook
    </button>
  );
}
export function Close({ floating = false }) {
  const { hasParent, back } = useStore();
  return (
    <button
      className={"close " + (floating ? "floating" : "")}
      onClick={back}
      aria-label={hasParent ? "Back" : "Close"}
    >
      <Icon name={hasParent ? "prev" : "x"} />
    </button>
  );
}
