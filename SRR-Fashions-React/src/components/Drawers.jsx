import { Account, Checkout } from "./Commerce";
import { api, money } from "../api";
import { useState } from "react";
import { groups, items } from "../catalog";
import { filterItems, product, searchItems, toggle } from "../shop";
import { useStore } from "../store";
import {
  Badge,
  Close,
  CollectionLinks,
  Empty,
  Favourite,
  Icon,
  Photo,
  Swatch,
} from "./Common";

function Menu() {
  const { shop, play, open, close } = useStore();
  return (
    <nav className="menuList">
      <button onClick={() => open("account")}>My account</button>
      <button onClick={() => shop("new")}>New Arrivals</button>
      <button onClick={() => shop()}>All Styles</button>
      <CollectionLinks />
      <button onClick={() => play()}>Lookbook</button>
      <a href="#lookbook" onClick={close}>
        The finer details
      </a>
      <button onClick={() => open("saved")}>Wishlist</button>
    </nav>
  );
}
function Row({ p, wish = false }) {
  const { details } = useStore();
  const view = () => details(p.id);
  return (
    <div className="row">
      <button className="thumb" aria-label={"View " + p.name} onClick={view}>
        <Photo p={p} />
      </button>
      <button className="desc" onClick={view}>
        <span className="itemName">{p.name}</span>
        <small>
          {p.color} · {p.style}
        </small>
        <Badge p={p} />
      </button>
      {wish ? (
        <Favourite p={p} />
      ) : (
        <button
          className="next"
          aria-label={"See details for " + p.name}
          onClick={view}
        >
          <Icon name="next" />
        </button>
      )}
    </div>
  );
}
function Saved() {
  const { saved, wishError, syncWishlist, user } = useStore();
  if (user && wishError)
    return (
      <p role="alert">
        {wishError}{" "}
        <button className="line" onClick={syncWishlist}>
          Retry sync
        </button>
      </p>
    );
  return saved.length ? (
    saved.map((id) => <Row p={product(id)} key={id} wish />)
  ) : (
    <Empty
      icon="heart"
      title="Your wishlist is empty"
      body="Tap the heart on a piece to save it here."
    />
  );
}
const pieceCount = (n) => (n === 1 ? "piece" : "pieces");
function Search() {
  const { panel, change } = useStore();
  const query = panel.query || "";
  const list = searchItems(query);
  return (
    <>
      <label className="field">
        <Icon name="search" />
        <input
          id="query"
          type="search"
          placeholder="Try Anarkali, mint or T-shirt"
          aria-label="Search the collection"
          autoComplete="off"
          value={query}
          onChange={(e) => change({ query: e.target.value })}
        />
      </label>
      <div id="results" aria-live="polite">
        <div className="mini">
          {query.trim()
            ? list.length + " matching " + pieceCount(list.length)
            : "All styles"}
        </div>
        {list.length ? (
          list.map((p) => <Row key={p.id} p={p} />)
        ) : (
          <Empty
            icon="search"
            title="No matches"
            body="Try a colour or a shorter search."
          />
        )}
      </div>
    </>
  );
}

function Filters() {
  const { filter, shop } = useStore();
  const [cats, setCats] = useState(filter.cats),
    [colors, setColors] = useState(filter.colors);
  const count = filterItems(cats, colors).length;
  function submit(e) {
    e.preventDefault();
    if (count) shop("all", cats, colors);
  }
  return (
    <form className="filters" onSubmit={submit}>
      <fieldset>
        <legend>Category</legend>
        {groups.map((name, i) => (
          <label key={name}>
            <input
              type="checkbox"
              name="category"
              checked={cats.includes(i)}
              onChange={() => setCats(toggle(cats, i))}
            />
            {name}
            <small>{items.filter((p) => p.group.includes(i)).length}</small>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Colour</legend>
        {[...new Map(items.map((p) => [p.color, p])).values()].map((p) => (
          <label key={p.id}>
            <input
              type="checkbox"
              name="shade"
              checked={colors.includes(p.id)}
              onChange={() => setColors(toggle(colors, p.id))}
            />
            <Swatch p={p} />
            {p.color}
          </label>
        ))}
      </fieldset>
      <div className="bagFoot">
        <button className="cta full" id="apply" type="submit" disabled={!count}>
          {count
            ? "Show " + count + " " + pieceCount(count)
            : "No matching pieces"}
        </button>
        <button
          className="line"
          type="button"
          onClick={() => {
            setCats([]);
            setColors([]);
          }}
        >
          Clear filters
        </button>
      </div>
    </form>
  );
}

function BagLine({ line, index }) {
  const { details, quantity } = useStore();
  const { id, size, qty } = line;
  const p = product(id) && {
    ...product(id),
    price: Number(line.current_price),
  };
  if (!p)
    return (
      <div className="row">
        {line.product_name} · Unavailable{" "}
        <button className="line" onClick={() => quantity(index, 0)}>
          Remove
        </button>
      </div>
    );
  return (
    <div className="row">
      <button
        className="thumb"
        aria-label={"View " + p.name}
        onClick={() => details(id)}
      >
        <Photo p={p} />
      </button>
      <div className="desc">
        <button className="itemName" onClick={() => details(id)}>
          {p.name}
        </button>
        <small>
          {p.color}
          {size ? " · Size " + size : ""}
        </small>
        <Badge p={p} />
        {!line.can_fulfill_quantity && <p>Insufficient stock</p>}
        <div className="quantity">
          <button
            className="step"
            aria-label="Decrease quantity"
            disabled={qty === 1}
            onClick={() => quantity(index, qty - 1)}
          >
            <Icon name="minus" />
          </button>
          <span aria-live="polite">{qty}</span>
          <button
            className="step"
            aria-label="Increase quantity"
            disabled={qty >= line.available_stock}
            onClick={() => quantity(index, qty + 1)}
          >
            <Icon name="plus" />
          </button>
          <button className="line remove" onClick={() => quantity(index, 0)}>
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}
function Bag() {
  const { bag, close, push, user, run, refresh } = useStore();
  if (!user)
    return (
      <button className="cta full" onClick={() => push("account")}>
        Sign in to view bag
      </button>
    );
  if (!bag.length)
    return (
      <Empty
        icon="bag"
        title="Your bag is empty"
        body="Choose a style and size to get started."
      />
    );
  return (
    <>
      {bag.map((b, i) => (
        <BagLine line={b} key={b.id + "-" + b.size} index={i} />
      ))}
      <p className="explainer">
        Subtotal · {money(bag.reduce((n, b) => n + Number(b.item_total), 0))}
      </p>
      <div className="bagFoot">
        <button
          className="cta full"
          disabled={bag.some((b) => !b.can_fulfill_quantity || !product(b.id))}
          onClick={() =>
            run(async () => {
              await refresh();
              push("checkout");
            })
          }
        >
          Checkout
        </button>
        <button
          className="line"
          onClick={() =>
            confirm("Remove all items from your bag?") &&
            run(async () => {
              await api("/cart/items", "DELETE");
              await refresh();
            })
          }
        >
          Clear bag
        </button>
        <button className="line" onClick={close}>
          Continue shopping
        </button>
      </div>
    </>
  );
}
const drawers = {
  account: ["My account", Account],
  checkout: ["Checkout", Checkout],
  bag: ["Shopping Bag", Bag],
  saved: ["Wishlist", Saved],
  filters: ["Filters", Filters],
  search: ["Search", Search],
  menu: ["Menu", Menu],
};
export function Drawer({ type }) {
  const [title, Content] = drawers[type];
  return (
    <>
      <div className="panelHead">
        <h2 id="panelTitle">{title}</h2>
        <Close />
      </div>
      <div className="inner">
        <Content />
      </div>
    </>
  );
}
