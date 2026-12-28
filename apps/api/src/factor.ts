import { existingPassword } from "./core";
import { Hono } from "hono";
import { z } from "zod";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";
import {
  body,
  issue,
  ok,
  reauth,
  refuse,
  requireUser,
  sql,
  staff,
  type App,
} from "./core";
const factor = new Hono<App>();
factor.use("*", async (c, next) => {
  if (staff(requireUser(c).role))
    refuse(403, "Use Admin Login and your authenticator.");
  await next();
});
factor.post("/options", async (c) => {
  const u = requireUser(c);
  const data = await body(c, z.strictObject({ current: existingPassword }));
  await reauth(c, data.current);
  const rpID = new URL(c.env.ORIGIN).hostname;
  const key = await sql(
    c,
    "SELECT credential_id FROM passkeys WHERE user_id=?",
    u.id,
  ).first<string>("credential_id");
  const options = key
    ? await generateAuthenticationOptions({
        rpID,
        userVerification: "required",
        allowCredentials: [{ id: key }],
      })
    : await generateRegistrationOptions({
        rpID,
        rpName: "QuizTantra",
        userName: u.email,
        userID: new TextEncoder().encode(u.id),
        attestationType: "none",
        authenticatorSelection: { userVerification: "required" },
      });
  await sql(
    c,
    "UPDATE sessions SET challenge=?,challenge_until=unixepoch()+180 WHERE id=?",
    (key ? "get:" : "create:") + options.challenge,
    u.session,
  ).run();
  return ok(c, { options, enroll: !key });
});
factor.post("/finish", async (c) => {
  const u = requireUser(c);
  const { response } = await body(
    c,
    z.strictObject({ response: z.record(z.string(), z.unknown()) }),
  );
  const saved = await sql(
    c,
    "SELECT challenge FROM sessions WHERE id=? AND challenge_until>unixepoch()",
    u.session,
  ).first<string>("challenge");
  if (!saved) refuse(400, "Start a fresh passkey check.");
  const used = await sql(
    c,
    "UPDATE sessions SET challenge=NULL WHERE id=? AND challenge=? AND challenge_until>unixepoch()",
    u.session,
    saved,
  ).run();
  if (!used.meta.changes) refuse(400, "Start a fresh passkey check.");
  const [mode, challenge] = saved.split(":");
  const check = {
    expectedChallenge: challenge!,
    expectedOrigin: c.env.ORIGIN,
    expectedRPID: new URL(c.env.ORIGIN).hostname,
    requireUserVerification: true,
  };
  const fail = () => refuse(403, "Passkey verification failed.");
  if (mode === "create" && !staff(u.role)) {
    const result = await verifyRegistrationResponse({
      ...check,
      response: response as unknown as RegistrationResponseJSON,
    }).catch(fail);
    if (!result.verified) return fail();
    const key = result.registrationInfo.credential;
    const resultInsert = await sql(
      c,
      "INSERT OR IGNORE INTO passkeys SELECT user_id,?,?,? FROM sessions WHERE id=?",
      key.id,
      bytesToHex(key.publicKey),
      key.counter,
      u.session,
    ).run();
    if (!resultInsert.meta.changes) return fail();
  } else {
    const key = await sql(
      c,
      "SELECT * FROM passkeys WHERE user_id=?",
      u.id,
    ).first<{ credential_id: string; public_key: string; counter: number }>();
    if (!key || response.id !== key.credential_id) return fail();
    const result = await verifyAuthenticationResponse({
      ...check,
      response: response as unknown as AuthenticationResponseJSON,
      credential: {
        id: key.credential_id,
        publicKey: hexToBytes(key.public_key),
        counter: key.counter,
      },
    }).catch(fail);
    if (!result.verified) return fail();
    const updated = await sql(
      c,
      "UPDATE passkeys SET counter=? WHERE user_id=? AND counter=? AND EXISTS(SELECT 1 FROM sessions WHERE id=?)",
      result.authenticationInfo.newCounter,
      u.id,
      key.counter,
      u.session,
    ).run();
    if (!updated.meta.changes) return fail();
  }
  await issue(c, u.id, u.epoch, !!u.remembered, true);
  return ok(c);
});
export default factor;
