import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
const admin = () => /^#\/?admin(\/|$)/.test(location.hash);
if (!admin() && /^\/admin(\/|$)/.test(location.pathname))
  window.history.replaceState(
    null,
    "",
    "/#" + location.pathname.replace(/\/login$/, ""),
  );
const initial = admin();
window.addEventListener("hashchange", () => {
  if (admin() !== initial) location.reload();
});
if (initial) {
  import("./components/admin/index.jsx").then(({ default: Admin }) => {
    function Portal() {
      const [hash, set] = useState(location.hash);
      useEffect(() => {
        const onHash = () => set(location.hash);
        window.addEventListener("hashchange", onHash);
        return () => window.removeEventListener("hashchange", onHash);
      }, []);
      return <Admin hash={hash} />;
    }
    createRoot(document.getElementById("root")).render(<Portal />);
  });
} else import("./main.jsx");
