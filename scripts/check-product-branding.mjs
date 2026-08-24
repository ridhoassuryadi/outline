import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const defaultPaths = [
  "app",
  "shared",
  "public",
  "apps/web/src",
  "apps/web/public",
];
const productMarkerPattern =
  /getoutline\.com|outline-logo|outlineicon|(?<![\p{L}\p{N}_-])outline(?![\p{L}\p{N}_-])/giu;
const legalPathPattern =
  /(?:^|\/)(?:legal|licenses?|notices?)(?:\/|$)|(?:^|\/)(?:copyright|legal|licen[cs]e|copying|notice)(?:\.[^/]*)?$/i;
const lockfilePattern =
  /(?:^|\/)(?:bun\.lockb?|package-lock\.json|pnpm-lock\.yaml|yarn\.lock)$/i;
const generatedLocalePattern = /(?:^|\/)locales(?:\/|$)/i;
const provenanceNoticePattern = /^shared\/i18n\/README\.md$/i;
const testFilePattern =
  /(?:\.(?:e2e|spec|test)\.[cm]?[jt]sx?|__snapshots__\/)/i;

/**
 * Options controlling product-branding detection.
 *
 * @typedef {object} ProductBrandingOptions
 * @property {readonly string[]} [ignoredPaths] file or directory paths to ignore.
 */

/**
 * Finds forbidden Outline product branding in file paths and textual contents.
 *
 * @param {readonly string[]} files paths to inspect.
 * @param {ReadonlyMap<string, string>} contents file contents keyed by path.
 * @param {ProductBrandingOptions} [options] scanner exclusions.
 * @returns {string[]} sorted product-branding violations.
 */
export function findProductBrandingViolations(files, contents, options = {}) {
  const violations = [];

  for (const file of files) {
    const normalizedFile = normalizePath(file);
    if (isIgnoredPath(normalizedFile, options.ignoredPaths ?? [])) {
      continue;
    }

    const pathMarker = firstForbiddenMarker(normalizedFile);
    if (pathMarker) {
      violations.push(`${normalizedFile}:1: ${pathMarker}`);
    }

    const source = contents.get(file) ?? contents.get(normalizedFile) ?? "";
    const lines = source.split("\n");
    lines.forEach((line, index) => {
      for (const match of line.matchAll(productMarkerPattern)) {
        const matchedValue = match[0];
        if (
          matchedValue.toLowerCase() === "outline" &&
          isAllowedOutlineUse(line, match.index)
        ) {
          continue;
        }
        violations.push(`${normalizedFile}:${index + 1}: ${matchedValue}`);
      }
    });
  }

  return violations.sort();
}

function firstForbiddenMarker(value) {
  productMarkerPattern.lastIndex = 0;
  const match = productMarkerPattern.exec(value);
  productMarkerPattern.lastIndex = 0;
  return match?.[0];
}

function isAllowedOutlineUse(line, matchIndex) {
  const before = line.slice(0, matchIndex);
  const after = line.slice(matchIndex + "outline".length);
  const matchedValue = line.slice(matchIndex, matchIndex + "outline".length);
  const isLowercaseOutline = matchedValue === "outline";
  if (isHeroiconsOutlineUse(before, after, matchedValue)) {
    return true;
  }
  if (isAllCapsTechnicalComment(before, after, matchedValue)) {
    return true;
  }
  if (!isLowercaseOutline) {
    if (before.endsWith("${")) {
      return true;
    }
    return (
      !isInsideQuotedValue(line, matchIndex) &&
      (isGenericOutlineIdentifier(before, after, matchedValue) ||
        /\bimport\b.*(?:[,{])\s*$/i.test(before) ||
        /\bexport\s*\{[^}]*$/i.test(before) ||
        (/<\s*$/.test(before) && /^\s+(?:[$\p{L}_]|\/?>)/u.test(after)))
    );
  }
  if (
    !isCommentContext(before) &&
    !isInsideQuotedValue(line, matchIndex) &&
    isGenericOutlineIdentifier(before, after, matchedValue)
  ) {
    return true;
  }
  if (
    /:\s*$/.test(before) ||
    before.endsWith(".") ||
    before.endsWith("${") ||
    /^\s*\./.test(after) ||
    /\breturn\s+$/i.test(before) ||
    /\bimport\b.*(?:[,{])\s*$/i.test(before) ||
    /\bexport\s*\{[^}]*$/i.test(before) ||
    /\b(?:const|let|var)\s+$/i.test(before) ||
    /\bvariant\b/i.test(before) ||
    /\bvariant\s*:\s*["']$/i.test(before) ||
    /\b(?:type|variant)\s*=\s*["']$/i.test(before) ||
    /^\s*\|\s*["']$/.test(before) ||
    (before.includes("<") && /^\s*=/.test(after)) ||
    /\bclassName\s*=/.test(before) ||
    (isLowercaseOutline &&
      /\b[\p{L}\p{N}_$]*(?:type|style|variant)\s*=/iu.test(before))
  ) {
    return true;
  }
  if (
    isLowercaseOutline &&
    /\b(?:an?|the)\s+$/i.test(before) &&
    /\b/i.test(after)
  ) {
    return true;
  }
  if (
    (isLowercaseOutline &&
      /\b(?:default|focus|image|light|property|visual)\s+$/i.test(before)) ||
    (/\bin\s+$/i.test(before) && /^\s*,/.test(after)) ||
    /^\s+(?:color|property|style|width)\b/i.test(after)
  ) {
    return true;
  }

  return /^\s*:\s*/.test(after);
}

function isHeroiconsOutlineUse(before, after) {
  return (
    /@heroicons\/[^"'`]*\/$/i.test(before) ||
    (/(?:^|["'`])heroicons\s+$/i.test(before) && /^["'`]/.test(after))
  );
}

function isAllCapsTechnicalComment(before, after, matchedValue) {
  if (matchedValue !== "OUTLINE" || !isCommentContext(before)) {
    return false;
  }

  return /^\s+(?:CSS|DEFAULT|FOCUS|PROPERTY|STYLE|VISUAL)\b/i.test(after);
}

function isGenericOutlineIdentifier(before, after, matchedValue) {
  if (/\b(?:const|let|var|class|function|interface|type)\s+$/i.test(before)) {
    return true;
  }
  if (/^\s*\./.test(after)) {
    return true;
  }
  if (/\b(?:type|style|variant)\s*(?::|=)\s*$/i.test(before)) {
    return true;
  }
  if (
    matchedValue === "outline" &&
    /^\s*$/.test(before) &&
    /^\s*=/.test(after)
  ) {
    return true;
  }
  if (
    matchedValue === "Outline" &&
    /<\s*$/.test(before) &&
    /^\s*\/?>/.test(after)
  ) {
    return true;
  }
  if (
    matchedValue === "Outline" &&
    /<\/\s*$/.test(before) &&
    /^\s*>/.test(after)
  ) {
    return true;
  }

  return (
    /<[\p{L}_$][\p{L}\p{N}.$-]*(?:\s+[\p{L}_$][\p{L}\p{N}.$-]*(?:\s*=\s*[^\s>]+)?)*\s+$/u.test(
      before
    ) && /^\s*(?:=|\/?>)/.test(after)
  );
}

function isCommentContext(before) {
  return /\/\/|\/\*|^\s*\*/.test(before);
}

function isInsideQuotedValue(line, matchIndex) {
  let quote = "";

  for (let index = 0; index < matchIndex; index += 1) {
    const character = line[index];
    if (character === "\\") {
      index += 1;
      continue;
    }
    if (quote && character === quote) {
      quote = "";
      continue;
    }
    if (
      !quote &&
      (character === '"' || character === "'" || character === "`")
    ) {
      quote = character;
    }
  }

  return Boolean(quote);
}

function isIgnoredPath(file, ignoredPaths) {
  if (
    legalPathPattern.test(file) ||
    lockfilePattern.test(file) ||
    generatedLocalePattern.test(file) ||
    provenanceNoticePattern.test(file)
  ) {
    return true;
  }

  return ignoredPaths.some((ignoredPath) => {
    const normalizedIgnoredPath = normalizePath(ignoredPath).replace(/\/$/, "");
    return (
      file === normalizedIgnoredPath ||
      file.startsWith(`${normalizedIgnoredPath}/`)
    );
  });
}

function normalizePath(file) {
  return file.split(sep).join("/");
}

function collectFiles(paths, useDefaultPaths) {
  const files = [];

  for (const path of paths) {
    const absolutePath = resolve(path);
    const pathStat = statSync(absolutePath);
    if (pathStat.isDirectory()) {
      collectDirectoryFiles(absolutePath, files);
      continue;
    }
    files.push(displayPath(absolutePath));
  }

  return files
    .filter((file) => !isIgnoredPath(file, []))
    .filter((file) => !useDefaultPaths || !testFilePattern.test(file))
    .sort();
}

function collectDirectoryFiles(directory, files) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist") {
      continue;
    }

    const absolutePath = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      collectDirectoryFiles(absolutePath, files);
      continue;
    }
    if (entry.isFile()) {
      files.push(displayPath(absolutePath));
    }
  }
}

function displayPath(absolutePath) {
  const workspacePath = relative(process.cwd(), absolutePath);
  if (workspacePath && !workspacePath.startsWith(`..${sep}`)) {
    return normalizePath(workspacePath);
  }
  return normalizePath(absolutePath);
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
  const useDefaultPaths = requestedPaths.length === 0;
  const files = collectFiles(
    useDefaultPaths ? defaultPaths : requestedPaths,
    useDefaultPaths
  );
  const contents = new Map(files.map((file) => [file, readTextFile(file)]));
  const violations = findProductBrandingViolations(files, contents);

  if (violations.length > 0) {
    console.error(violations.join("\n"));
    process.exitCode = 1;
    return;
  }
  console.log(`Petso product branding check passed (${files.length} files)`);
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
) {
  run();
}
