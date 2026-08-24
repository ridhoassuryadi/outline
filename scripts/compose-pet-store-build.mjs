import { cpSync, existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const frontendBuild = resolve(root, "build/app");
const workerClient = resolve(root, "apps/web/dist/client");

if (!existsSync(resolve(root, "apps/web/dist/server/index.mjs"))) {
  throw new Error("Pet Store API build is missing.");
}
if (!existsSync(resolve(frontendBuild, "index.html"))) {
  throw new Error("Petso frontend build is missing.");
}

rmSync(workerClient, { recursive: true, force: true });
cpSync(frontendBuild, workerClient, { recursive: true });
