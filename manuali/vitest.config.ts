import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: ["manuali/dati.test.ts"], environment: "node" } });
