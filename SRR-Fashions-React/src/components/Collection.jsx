import { home, photo } from "../api";
import { photos } from "../photos";
import { groups, items } from "../catalog";
import { filterItems, product, toggle } from "../shop";
import { useStore } from "../store";
import { Colour, Empty, Favourite, Icon, Photo, Swatch } from "./Common";

function Arch({ i, edge }) {
  const category = home.featured_categories?.find((c) => c.name === groups[i]);
  if (category?.image_url)
    return (
      <Photo
        p={{
          id: "category",
          image: photo(category.image_url),
          color: "",
          name: category.name,
        }}
        edge={edge}
      />
    );
  if (items.length)
    return <Photo p={items.find((p) => p.group.includes(i))} edge={edge} />;
  if (i >= 2)
    return <Photo p={product(["navy", "ivory", "cocoa"][i - 2])} edge={edge} />;
  return (
    <span
      className={`visual portrait pair ${i ? "" : "evening"} ${edge ? "edge" : ""}`}
      aria-hidden={edge || undefined}
      style={{ "--cx": i ? "-1%" : "-4%" }}
    >
      <img src={photos.duo} draggable="false" alt="" />
    </span>
  );
}

export function Categories() {
  const { shop } = useStore();
  return (
    <section id="categories" className="wrap">
      <div className="crest">
        <Icon name="lotus" className="lotus" />
      </div>
      <div className="title">
        <Icon name="flourish" />
        <h2>
          Shop by <em>Category</em>
        </h2>
        <Icon name="flourish" />
      </div>
      <div className="cats" id="cats">
        {groups.map((group, i) => (
          <button
            key={group}
            className="cat arrive"
            style={{ "--wait": i * 65 + "ms" }}
            onClick={() => shop("all", [i])}
            aria-label={"Shop " + group}
          >
            <span className="frame">
              <Arch i={i} edge />
              <Arch i={i} />
            </span>
            <span className="catname">{group}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Card({ p, featured, index }) {
  const { details } = useStore();
  const view = () => details(p.id);
  const attrs = { "aria-label": "View " + p.name, onClick: view };
  const delay = { "--delay": (index % 4) * 70 + "ms" };
  if (featured)
    return (
      <article className="featured" style={delay}>
        <div className="card">
          <button className="frame" {...attrs}>
            <Photo p={p} />
          </button>
          <Favourite p={p} />
        </div>
        <div className="featuredText">
          <span className="mini">{p.style}</span>
          <h3>{p.name}</h3>
          <Colour p={p} />
          <p>{p.description}</p>
          <button className="line" onClick={view}>
            View details
          </button>
        </div>
      </article>
    );
  return (
    <article className="card" style={delay}>
      <button className="cardOpen" {...attrs}>
        <span className="frame">
          <Photo p={p} />
          <span className="quick">View details</span>
        </span>
        <h3>{p.name}</h3>
        <Colour p={p} />
      </button>
      <Favourite p={p} />
    </article>
  );
}

export function Collection() {
  const { shop, filter, shopRef, open } = useStore();
  const { mode, cats, colors } = filter;
  const latest = mode === "new";
  const list = latest ? items.slice(0, 4) : filterItems(cats, colors);
  const selected = cats.length + colors.length > 0,
    featured = list.length > 0 && list.length < 3;
  const title = latest
    ? "New Arrivals"
    : cats.length === 1
      ? groups[cats[0]]
      : selected
        ? "Your selection"
        : "All Styles";
  const layout = featured
    ? "featureList"
    : list.length === 3
      ? "triple"
      : list.length > 4
        ? "expanded"
        : "";
  return (
    <section id="shop" className="wrap" ref={shopRef}>
      <div className="shopHead arrive">
        <h2 id="shopTitle" aria-live="polite">
          {title}
        </h2>
        <div className="subnav">
          {(latest || selected) && (
            <button className="line" onClick={() => shop()}>
              Shop all
            </button>
          )}
          <button onClick={() => open("filters")}>
            <Icon name="filter" />
            Filters
          </button>
        </div>
      </div>
      <div id="activeFilters">
        {cats.map((i) => (
          <button
            key={i}
            aria-label={"Remove " + groups[i]}
            onClick={() => shop("all", toggle(cats, i), colors)}
          >
            {groups[i]}
            <Icon name="x" />
          </button>
        ))}
        {colors.map((id) => (
          <button
            key={id}
            aria-label={"Remove " + product(id).color}
            onClick={() => shop("all", cats, toggle(colors, id))}
          >
            <Swatch p={product(id)} />
            {product(id).color}
            <Icon name="x" />
          </button>
        ))}
      </div>
      <div className={"products arrive " + layout} id="products">
        {list.length ? (
          list.map((p, i) => (
            <Card key={p.id + layout} p={p} index={i} featured={featured} />
          ))
        ) : (
          <Empty
            icon="filter"
            title="No matching pieces"
            body="Try a different colour or collection."
          />
        )}
      </div>
      <div id="more">
        {latest ? (
          <button className="cta outline" onClick={() => shop()}>
            View all styles
          </button>
        ) : selected && list.length > 0 ? (
          <button className="line" onClick={() => shop()}>
            Explore all styles
          </button>
        ) : null}
      </div>
    </section>
  );
}
