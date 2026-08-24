import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeTranslations } from "./copy-i18n.mjs";

test("keeps active translations and removes stale product copy", () => {
  const activeTranslations = {
    Greeting: "Greeting",
    Support: "Contact support",
    "Welcome to Petso": "Welcome to Petso",
  };
  const translations = {
    Greeting: "Hello from Outline",
    Support: "Email priority@getoutline.com",
    "Legacy Outline key": "priority@getoutline.com /outline",
  };

  assert.deepEqual(sanitizeTranslations(translations, activeTranslations), {
    Greeting: "Hello from Petso",
    Support: "Contact support",
    "Welcome to Petso": "Welcome to Petso",
  });
});
