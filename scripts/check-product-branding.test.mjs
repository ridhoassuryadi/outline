import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { findProductBrandingViolations } from "./check-product-branding.mjs";

test("reports every forbidden product marker with its path and line", () => {
  const files = [
    "app/name.ts",
    "app/domain.ts",
    "app/icon.tsx",
    "public/logos/outline-logo-dark.png",
  ];
  const contents = new Map([
    ["app/name.ts", 'export const product = "OuTlInE";'],
    ["app/domain.ts", "first line\nhttps://GETOUTLINE.COM/start"],
    ["app/icon.tsx", "first line\nsecond line\n<outlineicon />"],
    ["public/logos/outline-logo-dark.png", ""],
  ]);

  assert.deepEqual(findProductBrandingViolations(files, contents), [
    "app/domain.ts:2: GETOUTLINE.COM",
    "app/icon.tsx:3: outlineicon",
    "app/name.ts:1: OuTlInE",
    "public/logos/outline-logo-dark.png:1: outline-logo",
  ]);
});

test("allows generic outline terminology and dependency package names", () => {
  const files = ["app/styles.tsx", "app/dependencies.ts"];
  const contents = new Map([
    [
      "app/styles.tsx",
      [
        "outline: none;",
        "outline-offset: 2px;",
        'className="outline-none focus:outline-2"',
        'import { XMarkIcon } from "@heroicons/react/24/outline";',
        'const label = "Heroicons Outline";',
        'const instruction = "Create an outline before writing.";',
        "const outline = new URL(href);",
        "if (outline.hostname === parsed.hostname) {}",
        "return outline;",
        "export const Outline = styled.div``;",
        "export { Outline };",
        'import Input, { Outline } from "./Input";',
        "const field = <Outline />;",
        "const focusedField = <Outline $focused={focused} />;",
        "const nestedField = <Outline></Outline>;",
        "const Styled = styled.div` ${Outline} { border: 0; } `;",
        "const icon = <DoneIcon outline />;",
        "const draftIcon = <DocumentIcon outline={isDraft} />;",
        'className="focus-visible:outline"',
        'variant: "outline",',
        '<Button variant="outline" />',
        '<Button variant={selected ? "default" : "outline"} />',
        '<Icon type="outline" />',
        '| "outline"',
        'const description = "Available styles: outline, filled, and solid.";',
        'const alt = "Friendly details in outline, filled, and solid styles.";',
        "/* Hide the default outline on chart elements. */",
        "/* Add a light outline around the selected image. */",
        "/* OUTLINE PROPERTY COLORS */",
        ".outline { outline: 2px solid currentColor; }",
      ].join("\n"),
    ],
    [
      "app/dependencies.ts",
      [
        'import roving from "@getoutline/react-roving-tabindex";',
        'import passport from "@outlinewiki/koa-passport";',
        'import { EditIcon } from "outline-icons";',
      ].join("\n"),
    ],
  ]);

  assert.deepEqual(findProductBrandingViolations(files, contents), []);
});

test("reports lowercase product identifiers in vendor URLs and integrations", () => {
  const files = ["app/vendor.tsx"];
  const contents = new Map([
    [
      "app/vendor.tsx",
      [
        'const releases = "https://github.com/outline/outline/releases";',
        'const command = "/outline";',
        '<zapier-app-directory app="outline" />',
        'const plugin = { id: "outline" };',
      ].join("\n"),
    ],
  ]);

  assert.deepEqual(findProductBrandingViolations(files, contents), [
    "app/vendor.tsx:1: outline",
    "app/vendor.tsx:1: outline",
    "app/vendor.tsx:2: outline",
    "app/vendor.tsx:3: outline",
    "app/vendor.tsx:4: outline",
  ]);
});

test("allows lowercase outline in a variant-named assignment", () => {
  const files = ["apps/web/src/routes/download.tsx"];
  const contents = new Map([
    [
      "apps/web/src/routes/download.tsx",
      'const buttonVariant = isPrimary ? "default" : "outline";',
    ],
  ]);

  assert.deepEqual(findProductBrandingViolations(files, contents), []);
});

test("allows lowercase outline as a standalone multiline JSX prop", () => {
  const files = ["app/components/NoteListItem.tsx"];
  const contents = new Map([
    [
      "app/components/NoteListItem.tsx",
      ["<DocumentIcon", "  outline={note.isDraft}", "/>"].join("\n"),
    ],
  ]);

  assert.deepEqual(findProductBrandingViolations(files, contents), []);
});

test("reports capitalized Outline after an English article", () => {
  const files = ["app/copy.ts"];
  const contents = new Map([
    ["app/copy.ts", 'const copy = "the Outline app";'],
  ]);

  assert.deepEqual(findProductBrandingViolations(files, contents), [
    "app/copy.ts:1: Outline",
  ]);
});

test("reports capitalized Outline after a generic context word", () => {
  const files = ["app/title.ts"];
  const contents = new Map([
    ["app/title.ts", 'const title = "Default Outline";'],
  ]);

  assert.deepEqual(findProductBrandingViolations(files, contents), [
    "app/title.ts:1: Outline",
  ]);
});

test("reports capitalized Outline used as an object id", () => {
  const files = ["app/item.ts"];
  const contents = new Map([
    ["app/item.ts", 'const item = { id: "Outline" };'],
  ]);

  assert.deepEqual(findProductBrandingViolations(files, contents), [
    "app/item.ts:1: Outline",
  ]);
});

test("reports capitalized Outline used as a product value", () => {
  const files = ["app/product.ts"];
  const contents = new Map([
    ["app/product.ts", "const item = { product: Outline };"],
  ]);

  assert.deepEqual(findProductBrandingViolations(files, contents), [
    "app/product.ts:1: Outline",
  ]);
});

test("reports capitalized Outline used as a variant value", () => {
  const files = ["app/button.tsx"];
  const contents = new Map([
    ["app/button.tsx", '<Button variant="Outline" />'],
  ]);

  assert.deepEqual(findProductBrandingViolations(files, contents), [
    "app/button.tsx:1: Outline",
  ]);
});

test("reports lowercase outline when it is used as a product value", () => {
  const files = ["app/product.ts", "app/icon.tsx"];
  const contents = new Map([
    ["app/product.ts", "const product = outline;"],
    ["app/icon.tsx", "const productIcon = <outline />;"],
  ]);

  assert.deepEqual(findProductBrandingViolations(files, contents), [
    "app/icon.tsx:1: outline",
    "app/product.ts:1: outline",
  ]);
});

test("does not let a Heroicons path exempt a separate product string", () => {
  const files = ["app/icons.ts"];
  const contents = new Map([
    [
      "app/icons.ts",
      'import { XMarkIcon } from "@heroicons/react/24/outline"; const product = "Outline";',
    ],
  ]);

  assert.deepEqual(findProductBrandingViolations(files, contents), [
    "app/icons.ts:1: Outline",
  ]);
});

test("ignores legal paths and caller-specified exclusions", () => {
  const files = [
    "LICENSE",
    "docs/LEGAL.txt",
    "vendor/COPYRIGHT",
    "legal/NOTICE.txt",
    "third-party/attribution.txt",
  ];
  const contents = new Map(
    files.map((file) => [file, "Outline getoutline.com"])
  );

  assert.deepEqual(
    findProductBrandingViolations(files, contents, {
      ignoredPaths: ["third-party/attribution.txt"],
    }),
    []
  );
});

test("returns stable sorted output independent of input order", () => {
  const contents = new Map([
    ["z-last.ts", "Outline"],
    ["a-first.ts", "Outline\ngetoutline.com"],
  ]);

  assert.deepEqual(
    findProductBrandingViolations(["z-last.ts", "a-first.ts"], contents),
    [
      "a-first.ts:1: Outline",
      "a-first.ts:2: getoutline.com",
      "z-last.ts:1: Outline",
    ]
  );
});

test("default CLI scope includes apps/web and excludes unbundled plugins", () => {
  const fixtureRoot = mkdtempSync(resolve(tmpdir(), "petso-branding-"));
  const script = fileURLToPath(
    new URL("./check-product-branding.mjs", import.meta.url)
  );

  try {
    for (const directory of [
      "app",
      "shared",
      "public",
      "plugins/example/client",
      "plugins/example/server",
      "apps/web/src",
      "apps/web/public",
    ]) {
      mkdirSync(resolve(fixtureRoot, directory), { recursive: true });
    }
    writeFileSync(
      resolve(fixtureRoot, "app/runtime.ts"),
      'const app = "Petso";'
    );
    writeFileSync(
      resolve(fixtureRoot, "plugins/example/client/index.tsx"),
      'const id = "Outline";'
    );
    writeFileSync(
      resolve(fixtureRoot, "plugins/example/server/index.ts"),
      'const id = "Outline";'
    );
    writeFileSync(
      resolve(fixtureRoot, "plugins/example/plugin.json"),
      '{ "name": "Outline" }'
    );
    writeFileSync(
      resolve(fixtureRoot, "apps/web/src/server.ts"),
      'const legacy = "Outline";'
    );
    writeFileSync(resolve(fixtureRoot, "apps/web/public/brand.txt"), "Outline");

    const result = spawnSync(process.execPath, [script], {
      cwd: fixtureRoot,
      encoding: "utf8",
    });

    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /apps\/web\/src\/server\.ts:1: Outline/);
    assert.match(result.stderr, /apps\/web\/public\/brand\.txt:1: Outline/);
    assert.doesNotMatch(result.stderr, /plugins\/example\/client\/index\.tsx/);
    assert.doesNotMatch(result.stderr, /plugins\/example\/server\/index\.ts/);
    assert.doesNotMatch(result.stderr, /plugins\/example\/plugin\.json/);
  } finally {
    rmSync(fixtureRoot, { recursive: true, force: true });
  }
});
