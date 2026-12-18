import { build } from "esbuild";
import {
  cpSync,
  mkdirSync,
  writeFileSync,
  copyFileSync,
  readdirSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const root = "aws/runtime/";
const web = root + "web/";
mkdirSync(web, { recursive: true });
await build({
  stdin: {
    contents:
      'import {createRoot} from "react-dom/client"; import Home from "./app/page"; createRoot(document.getElementById("app")).render(<Home/>);',
    loader: "tsx",
    resolveDir: process.cwd(),
  },
  outfile: web + "app.js",
  bundle: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
  minify: true,
  legalComments: "inline",
});
await build({
  entryPoints: ["app/service.ts"],
  outfile: root + "service.mjs",
  format: "esm",
  bundle: true,
  platform: "node",
  target: "node22",
});
for (const file of ["handler.mjs", "local.mjs", "auth.mjs"])
  copyFileSync("aws/" + file, root + file);
for (const file of [
  "delhi.webp",
  "blankets.webp",
  "jackets.webp",
  "roles.webp",
  "favicon.svg",
  "dm-sans.woff2",
  "OFL.txt",
  "dependency-licenses.txt",
])
  copyFileSync("public/" + file, web + file);
copyFileSync("app/globals.css", web + "style.css");
for (const entry of readdirSync("aws/node_modules", { withFileTypes: true })) {
  if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
  cpSync(
    "aws/node_modules/" + entry.name,
    root + "node_modules/" + entry.name,
    {
      recursive: true,
      filter: (source) =>
        !source.includes("cedar-wasm/web") &&
        !source.includes("cedar-wasm/esm"),
    },
  );
}
copyFileSync("public/cedar/LICENSE.txt", root + "Cedar-LICENSE.txt");
writeFileSync(
  web + "index.html",
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Blanket Run · Delhi winter drive</title><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/style.css"></head><body><div id="app"></div><script src="/app.js"></script></body></html>',
);
console.log(
  "Ready. Run node aws/runtime/local.mjs for the offline Cedar demo.",
);
