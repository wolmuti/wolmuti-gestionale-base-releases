import { describe, expect, it } from "vitest";
import { isNewer } from "../src/lib/version";

describe("isNewer", () => {
  it("confronta le versioni", () => {
    expect(isNewer("0.5.0", "0.4.0-beta.1")).toBe(true);
    expect(isNewer("0.4.0", "0.4.0-beta.1")).toBe(true);
    expect(isNewer("0.4.0-beta.2", "0.4.0-beta.1")).toBe(true);
    expect(isNewer("0.4.0-beta.10", "0.4.0-beta.9")).toBe(true);
    expect(isNewer("0.4.0-beta.1", "0.4.0-beta.1")).toBe(false);
    expect(isNewer("0.3.0", "0.4.0-beta.1")).toBe(false);
  });
});
