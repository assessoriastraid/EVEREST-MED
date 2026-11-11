import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { build } from "esbuild";
execFileSync(process.execPath, ["node_modules/vite/bin/vite.js", "build"], {
  stdio: "inherit",
});
// Unreferenced uploads from the original editor are not part of the application.
await fs.rm("dist/straid_logo.png", { force: true });
await fs.rm("dist/assets/aistudio", { recursive: true, force: true });
const assets = {};
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".JPG": "image/jpeg",
  ".svg": "image/svg+xml",
};
async function collect(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) await collect(file);
    else
      assets["/" + path.relative("dist", file).split(path.sep).join("/")] = {
        data: (await fs.readFile(file)).toString("base64"),
        type: types[path.extname(file)] ?? "application/octet-stream",
      };
  }
}
await collect("dist");
await fs.mkdir(".sites-build", { recursive: true });
await fs.writeFile(".sites-build/assets.json", JSON.stringify(assets));
await fs.rm("dist", { recursive: true, force: true });
await build({
  entryPoints: ["worker/index.ts"],
  bundle: true,
  platform: "browser",
  target: "es2022",
  format: "esm",
  outfile: "dist/server/index.js",
  minify: true,
});
await fs.mkdir("dist/.openai", { recursive: true });
await fs.copyFile(".openai/hosting.json", "dist/.openai/hosting.json");
console.log(
  "Sites Worker built with",
  Object.keys(assets).length,
  "embedded assets.",
);
