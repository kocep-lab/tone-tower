import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

function getBuildId() {
  const pkg = JSON.parse(readFileSync("./package.json", "utf8"));
  let sha = process.env.GITHUB_SHA?.slice(0, 7) || "";
  if (!sha) {
    try {
      sha = execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
    } catch {
      sha = "dev";
    }
  }
  return `v${pkg.version} (${sha})`;
}

export default defineConfig({
  base: "./",
  plugins: [tailwindcss()],
  define: {
    __BUILD_ID__: JSON.stringify(getBuildId()),
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
