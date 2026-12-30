import fs from "node:fs";
import { expect, it } from "vitest";
import { PROGRESSIVO_SQL } from "../src/lib/repo";

it("l'unica modifica alle impostazioni permessa agli operatori è la stessa in TypeScript e in Rust", () => {
  expect(fs.readFileSync("src-tauri/src/db.rs", "utf8")).toContain(`"${PROGRESSIVO_SQL}"`);
});
