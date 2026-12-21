import { photos } from "../photos";
import { useState } from "react";
import { slides } from "../catalog";
import { looks, product } from "../shop";
import { useStore } from "../store";
import { pointerPosition, useCarousel } from "../hooks";
import { Icon, Photo, Watch } from "./Common";

const twoDigits = (n) => String(n).padStart(2, "0");
const lights = Array.from({ length: 25 }, (_, i) => (
  <i
    key={i}
    style={{
      left: ((i * 29 + 6) % 98) + "%",
      top: ((i * 39 + 4) % 78) + 17 + "%",
      "--d": 8 + (i % 7) + "s",
      "--lag": -((i % 12) + 1) + "s",
      "--px": 1.2 + (i % 4) * 0.58 + "px",
    }}
  />
));

function floatScenery(e) {
  const point = pointerPosition(e);
  if (!point) return;
  const hero = e.currentTarget;
  hero.style.setProperty("--drift-x", (0.5 - point[0]) * 12 + "px");
  hero.style.setProperty("--drift-y", (0.5 - point[1]) * 8 + "px");
}
function centreScenery(e) {
  e.currentTarget.style.removeProperty("--drift-x");
  e.currentTarget.style.removeProperty("--drift-y");
}
export function Campaign() {
  const { slide, setSlide, shop, details } = useStore();
  const move = (delta) =>
    setSlide((prev) => (prev + delta + slides.length) % slides.length);
  const controls = useCarousel(move);
  const s = slides[slide],
    p = product(s.item);
  return (
    <section
      id="campaign"
      className="hero"
      data-slide={slide}
      aria-label="Featured collections"
      aria-roledescription="carousel"
      {...controls}
      onPointerMove={floatScenery}
      onPointerLeave={centreScenery}
    >
      <div className="scenery" id="scenery">
        {slides.map((entry, i) => {
          const img = (
            <img
              alt={entry.alt}
              draggable="false"
              fetchPriority={i === 0 ? "high" : "auto"}
              src={photos[i ? "garden" : "noor"]}
            />
          );
          return (
            <div
              key={entry.item}
              className={`scene ${i === 2 ? "third" : ""} ${slide === i ? "active" : ""}`}
              aria-hidden={slide !== i}
            >
              {i ? <span className="cut">{img}</span> : img}
            </div>
          );
        })}
      </div>
      <div className="lights" aria-hidden="true">
        {lights}
      </div>
      <div
        className="heroCopy"
        id="heroCopy"
        aria-live="polite"
        aria-atomic="true"
      >
        <div className="heroWords" key={s.item}>
          <span className="eyebrow">
            <i />
            {s.tag}
            <i />
          </span>
          <h1>
            {s.title} <em>{s.italic}</em>
          </h1>
          <div className="campaignActions">
            <button className="cta" onClick={() => shop()}>
              Shop the collection
            </button>
            <Watch id={s.item} />
          </div>
        </div>
      </div>
      <div className="heroFoot">
        <div className="pager">
          <button
            className="circle"
            aria-label="Previous collection"
            onClick={() => move(-1)}
          >
            <Icon name="prev" />
          </button>
          <div className="readout">
            <span id="num">{twoDigits(slide + 1)}</span>
            <div className="meter" id="meter">
              {slides.map((entry, i) => (
                <button
                  key={entry.item}
                  aria-label={"Show " + entry.tag}
                  onClick={() => setSlide(i)}
                  aria-current={slide === i}
                />
              ))}
            </div>
            <span>{twoDigits(slides.length)}</span>
          </div>
          <button
            className="circle"
            aria-label="Next collection"
            onClick={() => move(1)}
          >
            <Icon name="next" />
          </button>
        </div>
        <button className="theLook" onClick={() => details(p.id)}>
          <span className="pieceThumb" id="pieceThumb" key={p.id}>
            <Photo p={p} />
          </span>
          <span className="featuredName">
            <small>Explore styles</small>
            <span id="lookTitle">{p.name}</span>
          </span>
          <span className="pulse">
            <Icon name="plus" />
          </span>
        </button>
      </div>
    </section>
  );
}

export function Embroidery() {
  const [index, select] = useState(0);
  const { details } = useStore();
  const p = looks[index].product;
  function focus(e) {
    const xy = pointerPosition(e);
    if (xy)
      e.currentTarget.style.setProperty(
        "--focal",
        xy.map((n) => n * 100 + "%").join(" "),
      );
  }
  return (
    <section id="lookbook" aria-label="Lookbook">
      <div id="fabric" className="arrive" onPointerMove={focus}>
        <button
          className="fabricLink"
          aria-label={"See full " + p.name}
          onClick={() => details(p.id)}
        >
          <span
            className="visual"
            key={p.id}
            style={{ "--x": p.x, "--y": p.y }}
          >
            <img src={photos[p.id]} alt={p.name + " embroidery detail"} />
          </span>
          <span className="zoom">
            <Icon name="zoom" />
          </span>
        </button>
      </div>
      <div className="journal arrive">
        <Icon name="lotus" className="lotus" />
        <div className="eyebrow">Up close</div>
        <h2>
          The finer <em>details</em>
        </h2>
        <div id="caption" key={p.id} aria-live="polite">
          <h3>{p.name}</h3>
          <p>{p.description}</p>
        </div>
        <div id="swatches">
          {looks.map(({ product: v }, i) => (
            <button
              key={v.id}
              onClick={() => select(i)}
              title={v.color}
              aria-label={v.color}
              aria-pressed={index === i}
            >
              <span className="fabricSwatch">
                <Photo p={v} />
              </span>
            </button>
          ))}
        </div>
        <div className="journalActions">
          <button className="cta" onClick={() => details(p.id)}>
            View this piece
          </button>
          <Watch id={p.id} />
        </div>
      </div>
    </section>
  );
}
