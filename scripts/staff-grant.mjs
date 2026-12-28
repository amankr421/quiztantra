// Only the local operator can authorize setup. Never accept a role from stdin.
export function staffGrant(address, legacy = false) {
  if (!/^[^\s@]+@[^\s@]+$/.test(address) || address.length > 254)
    throw Error("Enter a verified account email");
  const hex = Buffer.from(address).toString("hex");
  const condition = legacy
    ? "EXISTS(SELECT 1 FROM user_roles JOIN passkeys USING(user_id) WHERE user_id=users.id AND role='super_admin') AND NOT EXISTS(SELECT 1 FROM staff_factors WHERE user_id=users.id)"
    : "NOT EXISTS(SELECT 1 FROM user_roles WHERE role='super_admin')";
  return `INSERT OR REPLACE INTO staff_invites SELECT id,'super_admin',${legacy ? "id" : "NULL"},unixepoch()+900,epoch FROM users WHERE email=CAST(X'${hex}' AS TEXT) AND status='active' AND verified_at IS NOT NULL AND ${condition} RETURNING 'Authorized for 15 minutes. Sign in at http://localhost:8787/login then open http://localhost:8787/admin/enroll in the same browser.' AS result`;
}
