import { describe, expect, it } from "vitest";
import { isPasswordLongEnough, isValidEmail, MIN_PASSWORD_LENGTH } from "./authValidation";

describe("isValidEmail", () => {
  it("accepts an ordinary address, ignoring surrounding spaces", () => {
    expect(isValidEmail("anna@studio.com.ua")).toBe(true);
    expect(isValidEmail("  anna@studio.ua  ")).toBe(true);
  });

  it("rejects blanks, missing parts and inner spaces", () => {
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("anna")).toBe(false);
    expect(isValidEmail("anna@")).toBe(false);
    expect(isValidEmail("anna@studio")).toBe(false);
    expect(isValidEmail("@studio.ua")).toBe(false);
    expect(isValidEmail("an na@studio.ua")).toBe(false);
  });
});

describe("isPasswordLongEnough", () => {
  it("matches the backend's 6-character minimum exactly", () => {
    expect(MIN_PASSWORD_LENGTH).toBe(6);
    expect(isPasswordLongEnough("12345")).toBe(false);
    expect(isPasswordLongEnough("123456")).toBe(true);
  });
});
