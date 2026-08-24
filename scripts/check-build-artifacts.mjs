import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { findProductBrandingViolations } from "./check-product-branding.mjs";

const defaultPaths = ["apps/web/dist/client", "apps/web/dist/server"];

/**
 * Finds files and product markers that must not ship in production artifacts.
 *
 * @param {ReadonlyMap<string, string>} files artifact contents keyed by path.
 * @returns {string[]} sorted artifact violations.
 */
export function findArtifactViolations(files) {
  const violations = [];

  for (const [file, contents] of [...files.entries()].sort(([left], [right]) =>
    left.localeCompare(right)
  )) {
    if (file.endsWith(".map")) {
      violations.push(`${file}: source map`);
      continue;
    }
    if (file.endsWith("webpack-stats.json")) {
      violations.push(`${file}: build stats`);
      continue;
    }
    if (/outline-logo/i.test(file)) {
      violations.push(`${file}: old logo asset`);
      continue;
    }

    if (/getoutline\.com/i.test(contents)) {
      violations.push(`${file}: getoutline.com`);
    }
    if (/outline\.dev/i.test(contents)) {
      violations.push(`${file}: outline.dev`);
    }
    if (/github\.com\/outline\/outline/i.test(contents)) {
      violations.push(`${file}: github.com/outline/outline`);
    }

    if (file.includes("/server/_libs/")) {
      continue;
    }

    const branding = findProductBrandingViolations(
      [file],
      new Map([[file, contents]])
    );
    for (const violation of branding) {
      const marker = violation.match(/:\d+: (.+)$/)?.[1];
      if (marker && marker !== "outline") {
        violations.push(`${file}: ${marker}`);
      }
    }
  }

  return [...new Set(violations)].sort();
}

function collectFiles(paths) {
  const files = [];
  for (const path of paths) {
    const absolutePath = resolve(path);
    if (statSync(absolutePath).isDirectory()) {
      collectDirectoryFiles(absolutePath, files);
      continue;
    }
    files.push(displayPath(absolutePath));
  }
  return files.sort();
}

function collectDirectoryFiles(directory, files) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const absolutePath = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      collectDirectoryFiles(absolutePath, files);
      continue;
    }
    files.push(displayPath(absolutePath));
  }
}

function displayPath(absolutePath) {
  const workspacePath = relative(process.cwd(), absolutePath);
  if (workspacePath && !workspacePath.startsWith(`..${sep}`)) {
    return workspacePath.split(sep).join("/");
  }
  return absolutePath.split(sep).join("/");
}

function readTextFile(file) {
  const buffer = readFileSync(resolve(file));
  if (buffer.includes(0) || isKnownBinary(file)) {
    return "";
  }
  return buffer.toString("utf8");
}

function isKnownBinary(file) {
  return /\.(?:gif|ico|jpe?g|pdf|png|webp|woff2?)$/i.test(extname(file));
}

function run() {
  const requestedPaths = process.argv.slice(2);
  const files = collectFiles(
    requestedPaths.length ? requestedPaths : defaultPaths
  );
  const contents = new Map(files.map((file) => [file, readTextFile(file)]));
  const violations = findArtifactViolations(contents);

  if (violations.length) {
    console.error(violations.join("\n"));
    process.exitCode = 1;
    return;
  }
  console.log(`Petso build artifact check passed (${files.length} files)`);
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  run();
}
