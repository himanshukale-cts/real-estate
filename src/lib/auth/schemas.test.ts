import { describe, expect, it } from "vitest";
import { fieldErrors, passwordSchema, resetPasswordSchema, signUpSchema } from "./schemas";

describe("auth schemas", () => {
  it("enforces the password policy", () => {
    expect(passwordSchema.safeParse("short1").success).toBe(false);
    expect(passwordSchema.safeParse("onlyletterslong").success).toBe(false);
    expect(passwordSchema.safeParse("1234567890").success).toBe(false);
    expect(passwordSchema.safeParse("letters1234").success).toBe(true);
  });

  it("normalises email and rejects unknown fields like role", () => {
    const parsed = signUpSchema.safeParse({
      fullName: " Ana ",
      email: " Ana@Example.COM ",
      phone: "",
      password: "letters1234",
      terms: "on",
      role: "developer_admin",
    });
    expect(parsed.success).toBe(true);
    expect(parsed.data).toEqual({ fullName: "Ana", email: "ana@example.com", phone: undefined, password: "letters1234", terms: "on" });
    expect(parsed.data).not.toHaveProperty("role");
  });

  it("requires accepting the terms", () => {
    const parsed = signUpSchema.safeParse({ fullName: "A", email: "a@example.com", password: "letters1234" });
    expect(parsed.success).toBe(false);
    expect(fieldErrors(parsed.error!)).toHaveProperty("terms");
  });

  it("checks password confirmation", () => {
    const parsed = resetPasswordSchema.safeParse({ password: "letters1234", confirm: "letters12345" });
    expect(fieldErrors(parsed.error!)).toEqual({ confirm: "Passwords don't match" });
  });
});
