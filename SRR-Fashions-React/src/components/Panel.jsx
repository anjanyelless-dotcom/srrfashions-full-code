import { useLayoutEffect, useRef } from "react";
import { useStore } from "../store";
import { looks } from "../shop";
import { useCarousel } from "../hooks";
import { Drawer } from "./Drawers";
import { Detail, Viewer } from "./Product";
import { Lookbook } from "./Lookbook";

export default function Panel() {
  const { panel, change, back, close, error, busy } = useStore();
  const dialog = useRef(null);
  const type = panel?.type;
  const css =
    {
      detail: "detail",
      zoom: "viewer",
      reel: panel?.paused ? "film paused" : "film",
    }[type] || "drawer";
  const controls = useCarousel((n) =>
    change({
      step: (panel.step + n + looks.length) % looks.length,
      ended: false,
    }),
  );
  const shown = !!panel;
  useLayoutEffect(() => {
    if (!shown) return;
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, [shown]);
  useLayoutEffect(() => {
    if (!type) return;
    const el = dialog.current;
    el.scrollTop = 0;
    el.querySelector(type === "search" ? "#query" : ".close")?.focus({
      preventScroll: true,
    });
  }, [type]);
  if (!panel) return null;
  function backdrop(e) {
    if (e.target !== dialog.current) return;
    const rect = e.target.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      close();
  }
  return (
    <dialog
      id="panel"
      key="panel"
      className={css}
      ref={dialog}
      aria-labelledby="panelTitle"
      onCancel={(e) => {
        e.preventDefault();
        back();
      }}
      onClick={backdrop}
      {...(type === "reel" ? controls : {})}
    >
      {error && (
        <div role="alert" className="shopError">
          {error}
        </div>
      )}
      {busy && (
        <div className="working" role="status">
          Please wait…
        </div>
      )}
      {type === "detail" ? (
        <Detail />
      ) : type === "zoom" ? (
        <Viewer />
      ) : type === "reel" ? (
        <Lookbook />
      ) : (
        <Drawer type={type} />
      )}
    </dialog>
  );
}
