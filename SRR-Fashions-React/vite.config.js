import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

function includeLicences() {
  return {
    name: "licences",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const licenses = ["src/assets/fonts/OFL.txt", "THIRD-PARTY-NOTICES.txt"]
          .map((file) => readFileSync(file, "utf8"))
          .join("\n")
          .replaceAll("--", "- -");
        return html.replace(
          "</body>",
          () => "<!--\n" + licenses + "\n-->\n</body>",
        );
      },
    },
  };
}
export default defineConfig(({ mode }) => {
  const offline = mode === "standalone";
  return {
    base: "/",
    server: {
      proxy: {
        "/api": "http://127.0.0.1:3000",
        "/uploads": "http://127.0.0.1:3000",
      },
    },
    plugins: [react(), offline && viteSingleFile(), includeLicences()],
    build: { outDir: offline ? "standalone" : "dist", sourcemap: false },
  };
});
