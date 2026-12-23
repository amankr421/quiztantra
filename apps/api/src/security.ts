import { DurableObject } from "cloudflare:workers";
import { argon2id } from "@noble/hashes/argon2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
export const random = () =>
  bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
export const digest = async (s: string) =>
  bytesToHex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  );
export const stamp = () => Math.floor(Date.now() / 1000);
const prefix = "argon2id$v=19$m=19456,t=2,p=1";
export function derive(password: string, salt: string) {
  return (
    prefix +
    "$" +
    salt +
    "$" +
    bytesToHex(argon2id(password, salt, { m: 19456, t: 2, p: 1, dkLen: 32 }))
  );
}
// One synchronous hash per object turn. No persistence or public HTTP route.
export class Hasher extends DurableObject {
  encode(password: string) {
    return derive(password, random());
  }
  matches(password: string, stored: string) {
    const salt = stored.split("$")[3] ?? random();
    const candidate = derive(password, salt);
    const encoder = new TextEncoder();
    return (
      stored.length === candidate.length &&
      crypto.subtle.timingSafeEqual(
        encoder.encode(stored),
        encoder.encode(candidate),
      )
    );
  }
}
