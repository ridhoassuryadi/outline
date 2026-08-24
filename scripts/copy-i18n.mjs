import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const sourceRoot = resolve("shared/i18n/locales");
const destinationRoot = resolve("public/locales");
const unsafeVendorReferencePattern =
  /getoutline\.com|outline\.dev|priority@getoutline\.com|\/outline\b/i;
const productNamePattern = /\bOutline\b/g;

/**
 * Keeps active translation keys while removing legacy product references.
 *
 * @param translations the locale translations to sanitize.
 * @param activeTranslations the current English source messages.
 * @returns translations safe to publish with the Petso client.
 */
export function sanitizeTranslations(translations, activeTranslations) {
  return Object.fromEntries(
    Object.entries(activeTranslations).map(([key, fallback]) => {
      const translated = translations[key];
      if (typeof translated !== "string") {
        return [key, fallback];
      }
      if (unsafeVendorReferencePattern.test(translated)) {
        return [key, fallback];
      }
      return [key, translated.replace(productNamePattern, "Petso")];
    })
  );
}

/**
 * Generates public locale files from the maintained translation sources.
 *
 * @returns nothing.
 */
export function copyTranslations() {
  const activeTranslations = JSON.parse(
    readFileSync(resolve(sourceRoot, "en_US", "translation.json"), "utf8")
  );

  rmSync(destinationRoot, { force: true, recursive: true });
  mkdirSync(destinationRoot, { recursive: true });

  for (const entry of readdirSync(sourceRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }

    const translations = JSON.parse(
      readFileSync(resolve(sourceRoot, entry.name, "translation.json"), "utf8")
    );
    const sanitized = sanitizeTranslations(translations, activeTranslations);
    writeFileSync(
      resolve(destinationRoot, `${entry.name}.json`),
      `${JSON.stringify(sanitized, null, 2)}\n`
    );
  }
}

const isDirectExecution =
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isDirectExecution) {
  copyTranslations();
}
