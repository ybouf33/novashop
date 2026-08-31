/**
 * Password hashing with `node:crypto` scrypt — no bcrypt/argon2 dependency.
 *
 * Stored format is `scrypt$<N>$<saltHex>$<hashHex>`, so the cost parameter travels
 * with the hash and can be raised later without invalidating existing accounts.
 */

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const COST = 16_384; // scrypt N — ~50ms per hash on this machine.
const KEYLEN = 64;

export function hashPassword(password: string, cost = COST) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEYLEN, { N: cost });
  return `scrypt$${cost}$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export function verifyPassword(password: string, stored: string) {
  const [scheme, cost, saltHex, hashHex] = stored.split('$');
  if (scheme !== 'scrypt' || !cost || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length, {
    N: Number(cost),
  });
  // Constant-time compare so a wrong password cannot be narrowed down by timing.
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function newSessionToken() {
  return randomBytes(32).toString('hex');
}
