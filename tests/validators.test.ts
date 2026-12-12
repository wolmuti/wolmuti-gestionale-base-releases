import { describe, expect, it } from "vitest";
import { isValidCodiceFiscale, isValidPartitaIva } from "../src/lib/validators";

describe("validatori", () => {
  it("partita IVA", () => {
    expect(isValidPartitaIva("01234567897")).toBe(true);
    expect(isValidPartitaIva("12345678903")).toBe(true);
    expect(isValidPartitaIva("12345678901")).toBe(false);
    expect(isValidPartitaIva("1234")).toBe(false);
  });
  it("codice fiscale", () => {
    expect(isValidCodiceFiscale("RSSMRA80A01H501U")).toBe(true);
    expect(isValidCodiceFiscale("RSSMRA80A01H501X")).toBe(false);
    expect(isValidCodiceFiscale("01234567897")).toBe(true);
  });
});
