import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hashPassword, verifyPassword, type ARGON2_PARAMS } from "./password.ts";
import { createCsrfToken, hashToken, randomToken, verifyCsrfToken } from "./tokens.ts";
import { loginSchema, registerSchema, resetConfirmSchema } from "./validation.ts";

const fast = { t: 1, m: 1024, p: 1, dkLen: 32 } satisfies typeof ARGON2_PARAMS;

describe("Argon2id passwords", () => {
  it("hashes and verifies, with unique salts", () => {
    const first = hashPassword("correct horse battery staple", fast);
    const second = hashPassword("correct horse battery staple", fast);
    assert.match(first, /^argon2id\$t=1,m=1024,p=1\$/);
    assert.notEqual(first, second);
    assert.equal(verifyPassword(first, "correct horse battery staple"), true);
    assert.equal(verifyPassword(first, "wrong password"), false);
  });

  it("rejects tampered or malformed hashes", () => {
    const stored = hashPassword("a long password", fast);
    assert.equal(verifyPassword(stored.replace(/[0-9a-f]$/, "0"), "a long password"), false);
    assert.equal(verifyPassword("not-a-phc-string", "a long password"), false);
  });
});

describe("tokens and CSRF", () => {
  it("hashes tokens deterministically and generates unique values", () => {
    assert.notEqual(randomToken(), randomToken());
    assert.equal(hashToken("abc"), hashToken("abc"));
    assert.notEqual(hashToken("abc"), hashToken("abd"));
  });

  it("binds CSRF tokens to the session and rejects mismatches", () => {
    const token = createCsrfToken("secret", "session-1");
    assert.equal(verifyCsrfToken("secret", "session-1", token), true);
    assert.equal(verifyCsrfToken("secret", "session-2", token), false);
    assert.equal(verifyCsrfToken("other", "session-1", token), false);
  });
});

describe("auth validation", () => {
  it("enforces a password policy and normalises email", () => {
    assert.equal(registerSchema.safeParse({ name: "A", email: "x", password: "short" }).success, false);
    const valid = registerSchema.safeParse({
      name: "Aarav Sharma",
      email: "STUDENT@EXAMPLE.EDU",
      password: "a-very-long-password",
    });
    assert.equal(valid.success, true);
    if (valid.success) assert.equal(valid.data.email, "student@example.edu");
    assert.equal(loginSchema.safeParse({ email: "a@b.com", password: "" }).success, false);
    assert.equal(resetConfirmSchema.safeParse({ token: "short", password: "a-very-long-password" }).success, false);
  });
});
