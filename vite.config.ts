import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const base = "/cringedin/";

function pagesFallback() {
  return {
    name: "pages-fallback",
    apply: "build" as const,
    closeBundle() {
      const dist = path.resolve("dist");
      const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>CringedIn</title>
    <script>
      sessionStorage.setItem("cringedin-redirect", location.href);
      location.replace(${JSON.stringify(base)});
    </script>
  </head>
  <body></body>
</html>
`;
      fs.writeFileSync(path.join(dist, "404.html"), page);
      fs.writeFileSync(path.join(dist, ".nojekyll"), "");
    },
  };
}

export default defineConfig({
  base,
  plugins: [react(), pagesFallback()],
  server: { host: "127.0.0.1", port: 5173 },
});
