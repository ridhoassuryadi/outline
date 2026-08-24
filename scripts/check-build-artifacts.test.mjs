import assert from "node:assert/strict";
import test from "node:test";
import { findArtifactViolations } from "./check-build-artifacts.mjs";

test("rejects source maps, build stats, old assets, and product branding", () => {
  const files = new Map([
    ["dist/assets/app.js.map", "{}"],
    ["dist/webpack-stats.json", "{}"],
    ["dist/logos/outline-logo.png", "binary"],
    ["dist/assets/app.js", 'const product = "Outline";'],
    [
      "dist/assets/releases.js",
      'const releases = "https://github.com/outline/outline/releases";',
    ],
    ["dist/locales/en_US.json", '"help": "https://docs.getoutline.com"'],
  ]);

  assert.deepEqual(findArtifactViolations(files), [
    "dist/assets/app.js.map: source map",
    "dist/assets/app.js: Outline",
    "dist/assets/releases.js: github.com/outline/outline",
    "dist/locales/en_US.json: getoutline.com",
    "dist/logos/outline-logo.png: old logo asset",
    "dist/webpack-stats.json: build stats",
  ]);
});

test("allows generic CSS terminology and dependency package names", () => {
  const files = new Map([
    ["dist/app.css", ".button { outline: none; }"],
    ["dist/vendor.js", 'import "outline-icons"; import "@getoutline/editor";'],
    [
      "apps/web/dist/server/_libs/vendor.js",
      'const dependencyClass = "OutlineButton";',
    ],
  ]);

  assert.deepEqual(findArtifactViolations(files), []);
});
