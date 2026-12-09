import { randomBytes, timingSafeEqual } from "node:crypto";
import { argon2id } from "@noble/hashes/argon2.js";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";

export interface ArgonParams {
  t: number;
  m: number;
  p: number;
  dkLen: number;
}

/** OWASP-style parameters; pure JS, no native binary required. */
export const ARGON2_PARAMS: ArgonParams = { t: 2, m: 19_456, p: 1, dkLen: 32 };

const PHC_PATTERN = /^argon2id\$t=(\d+),m=(\d+),p=(\d+)\$([0-9a-f]+)\$([0-9a-f]+)$/;

export function hashPassword(
  password: string,
  params: ArgonParams = ARGON2_PARAMS,
): string {
  const salt = randomBytes(16);
  const derived = argon2id(password, salt, params);
  return `argon2id$t=${params.t},m=${params.m},p=${params.p}$${bytesToHex(salt)}$${bytesToHex(derived)}`;
}

export function verifyPassword(stored: string, password: string): boolean {
  const match = PHC_PATTERN.exec(stored);
  if (!match) return false;
  const [, t, m, p, saltHex, hashHex] = match;
  try {
    const derived = argon2id(password, hexToBytes(saltHex!), {
      t: Number(t),
      m: Number(m),
      p: Number(p),
      dkLen: hexToBytes(hashHex!).length,
    });
    const expected = hexToBytes(hashHex!);
    return expected.length === derived.length && timingSafeEqual(Buffer.from(expected), Buffer.from(derived));
  } catch {
    return false;
  }
}
