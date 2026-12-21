import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/base.css";
import "./styles/royale.css";
import "./styles/effects.css";

import { loadShop } from "./api";
import "./styles/commerce.css";
const root = createRoot(document.getElementById("root"));
root.render(<p className="loading">SRR Fashions · Loading collection…</p>);
loadShop()
  .then(() =>
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  )
  .catch((e) =>
    root.render(
      <div className="loading">
        <p>{e.message}</p>
        <button className="line" onClick={() => location.reload()}>
          Reload collection
        </button>
      </div>,
    ),
  );
