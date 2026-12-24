import { limit, local, sql, type C } from "./core";
const network = (c: C) => c.req.header("cf-connecting-ip") ?? "local";

// Coarse per-operation burst guard, including malformed bodies. These
// requests never spend another operation's or a valid signup's allowance.
export async function authBurst(c: C, action: string) {
  const max = action === "login" ? 600 : action === "verify" ? 300 : 180;
  await limit(
    c,
    "auth-net-" + action,
    network(c),
    local(c.env) ? max * 4 : max,
    60,
  );
}

export async function registration(c: C, email: string) {
  const dev = local(c.env);
  await limit(c, "register", email, dev ? 8 : 4, dev ? 900 : 3600);
  await limit(c, "register-net", network(c), dev ? 2400 : 600, 3600);
}

// Reserve before Argon2 so simultaneous attempts cannot all observe an
// unused allowance. Refund only this request's reservations in their original
// windows on success, throttling by a later guard, or infrastructure failure.
export async function checkLogin(
  c: C,
  email: string,
  check: () => Promise<boolean>,
) {
  const dev = local(c.env);
  const reservations: Awaited<ReturnType<typeof limit>>[] = [];
  let failed = false;
  try {
    reservations.push(
      await limit(c, "failed-email-long", email, dev ? 15 : 10, 900),
    );
    reservations.push(
      await limit(c, "failed-email-short", email, dev ? 10 : 5, 60),
    );
    reservations.push(
      await limit(c, "failed-network", network(c), dev ? 480 : 120, 60),
    );
    failed = !(await check());
    return !failed;
  } finally {
    if (!failed && reservations.length)
      await c.env.DB.batch(
        reservations.map(({ bucket, until }) =>
          sql(
            c,
            "UPDATE limits SET hits=hits-1 WHERE bucket=? AND until=? AND hits>0",
            bucket,
            until,
          ),
        ),
      );
  }
}
