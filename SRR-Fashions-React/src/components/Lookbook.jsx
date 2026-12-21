import { useEffect } from "react";
import { looks } from "../shop";
import { useStore } from "../store";
import { CampaignPhoto, Close, Icon, Photo } from "./Common";

export function Lookbook() {
  const { panel, change, details } = useStore();
  const { step, first, paused, ended } = panel;
  const start = Math.max(
    0,
    looks.findIndex((look) => look.product.id === first),
  );
  const sequence = [...looks.slice(start), ...looks.slice(0, start)];
  const look = sequence[step],
    p = look.product;

  useEffect(() => {
    function onHide() {
      if (document.hidden) change({ paused: true });
    }
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [change]);

  function toggle() {
    if (ended) change({ step: 0, paused: false, ended: false });
    else change({ paused: !paused });
  }
  function nextFrame(e) {
    // Use the progress bar as a single clock. CSS pauses the bar and the photo together.
    if (e.animationName !== "storyTime" || paused) return;
    if (step === sequence.length - 1) change({ paused: true, ended: true });
    else change({ step: step + 1 });
  }
  function view() {
    change({ paused: true });
    details(p.id);
  }
  return (
    <>
      <div id="storyImage">
        <div className="still" key={p.id}>
          <CampaignPhoto look={look} />
        </div>
      </div>
      <div className="storyControls">
        <div id="progressStories">
          {sequence.map(({ product: entry }, i) => (
            <button
              key={entry.id}
              aria-label={"Show " + entry.name}
              onClick={() => {
                if (step !== i) change({ step: i, ended: false });
              }}
              aria-current={step === i}
              className={step === i ? "current" : i < step ? "played" : ""}
              onAnimationEnd={i === step ? nextFrame : undefined}
            />
          ))}
        </div>
        <div className="filmTop">
          <div>
            <span>SRR</span> Lookbook
          </div>
          <div>
            <button
              className="circle"
              id="playStory"
              onClick={toggle}
              aria-label={paused ? "Play lookbook" : "Pause lookbook"}
            >
              <Icon name={paused ? "play" : "pause"} />
            </button>
            <Close />
          </div>
        </div>
        <div className="filmCaption">
          <div id="filmName" aria-live="polite" key={p.id}>
            <span className="mini">{p.color}</span>
            <h2 id="panelTitle">{p.name}</h2>
          </div>
          <button className="filmProduct" onClick={view}>
            <span id="filmDetail">
              <Photo p={p} />
            </span>
            <span>Shop this look</span>
            <Icon name="plus" />
          </button>
        </div>
        <div className="filmNav">
          <button
            className="circle"
            aria-label="Previous look"
            onClick={() =>
              change({
                step: (step + sequence.length - 1) % sequence.length,
                ended: false,
              })
            }
          >
            <Icon name="prev" />
          </button>
          <button
            className="circle"
            aria-label="Next look"
            onClick={() =>
              change({ step: (step + 1) % sequence.length, ended: false })
            }
          >
            <Icon name="next" />
          </button>
        </div>
      </div>
    </>
  );
}
