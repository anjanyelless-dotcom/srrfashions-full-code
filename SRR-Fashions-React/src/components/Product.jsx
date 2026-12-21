import { photo } from "../api";
import { items } from "../catalog";
import { useLayoutEffect, useRef, useState } from "react";
import { looks, product } from "../shop";
import { useStore } from "../store";
import { CampaignPhoto, Close, Colour, Favourite, Icon, Photo } from "./Common";

function ImageChoice({ p, styled }) {
  const look = looks.find((entry) => entry.product.id === p.id);
  return (
    <span className="photoChoice" key={styled ? "campaign" : "original"}>
      {styled && look ? <CampaignPhoto look={look} /> : <Photo p={p} />}
    </span>
  );
}
export function Detail() {
  const { panel, change, push, add } = useStore();
  const { id, size, styled } = panel;
  const p = { ...product(id), image: panel.image || product(id).image };
  const shades = items.filter((i) => i.productId === p.productId);
  return (
    <>
      <Close floating />
      <div className="detailGrid">
        <div className="detailImageWrap">
          <button
            className="detailImage"
            aria-label="Enlarge product photo"
            onClick={() => push("zoom", { id, styled, image: p.image })}
          >
            <ImageChoice p={p} styled={styled} />
            <span className="zoom">
              <Icon name="zoom" />
            </span>
          </button>
          {p.images.length > 1 && (
            <div className="photoSwitch">
              {p.images.map((img, i) => (
                <button
                  key={img.id}
                  aria-pressed={p.image === photo(img.image_url)}
                  onClick={() => change({ image: photo(img.image_url) })}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="detailInfo">
          <span className="mini">{p.style}</span>
          <h2 id="panelTitle">{p.name}</h2>
          <Colour p={p} />
          {shades.length > 1 && (
            <div className="shades">
              {shades.map((v) => (
                <button
                  key={v.id}
                  className="line"
                  aria-pressed={id === v.id}
                  onClick={() => change({ id: v.id, size: "" })}
                >
                  {v.color}
                </button>
              ))}
            </div>
          )}
          <p>{p.description}</p>
          {p.video_url && (
            <video
              src={photo(p.video_url)}
              controls
              playsInline
              preload="none"
              style={{ maxWidth: "100%", maxHeight: 320 }}
            />
          )}
          <div className="sizes">
            <span>Choose size</span>
            <div>
              {p.variants
                .map((v) => v.size)
                .map((sz) => (
                  <button
                    key={sz}
                    className="sz"
                    onClick={() => change({ size: size === sz ? "" : sz })}
                    aria-pressed={size === sz}
                  >
                    {sz}
                  </button>
                ))}
            </div>
          </div>
          <p className="note">
            {p.variants.length ? "Select your size to add to bag." : "Sold out"}
          </p>
          <button
            className="cta full"
            disabled={!size}
            onClick={() => add(id, size)}
          >
            <Icon name="bag" />
            Add to bag
          </button>
          <Favourite p={p} row />
        </div>
      </div>
    </>
  );
}

export function Viewer() {
  const { panel } = useStore();
  const p = {
    ...product(panel.id),
    image: panel.image || product(panel.id).image,
  };
  const [point, setPoint] = useState(null);
  const pan = useRef(null),
    image = useRef(null);
  function zoom(e) {
    if (point) return setPoint(null);
    if (e.currentTarget !== image.current || e.detail === 0)
      return setPoint([0.5, 0.42]);
    const r = image.current.getBoundingClientRect();
    setPoint([(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]);
  }
  useLayoutEffect(() => {
    if (!point) return;
    const el = pan.current;
    el.scrollLeft = image.current.clientWidth * point[0] - el.clientWidth / 2;
    el.scrollTop = image.current.clientHeight * point[1] - el.clientHeight / 2;
  }, [point]);
  return (
    <>
      <span hidden id="panelTitle">
        {p.name}
      </span>
      <Close floating />
      <div className="zoomPan" ref={pan}>
        <button
          className={"zoomImage " + (point ? "enlarged" : "")}
          ref={image}
          aria-label="Toggle magnification"
          aria-pressed={!!point}
          onClick={zoom}
        >
          <ImageChoice p={p} styled={panel.styled} />
        </button>
      </div>
      <button
        className="zoom"
        aria-label={point ? "Zoom out" : "Zoom in"}
        onClick={zoom}
      >
        <Icon name={point ? "minus" : "zoom"} />
      </button>
    </>
  );
}
