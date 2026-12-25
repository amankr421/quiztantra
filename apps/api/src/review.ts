import { z } from "zod";
import { type C, body, ok, refuse, limit, sql } from "./core";
export async function review(c: C, actor: string, room?: string, host = false) {
  const p = await body(
    c,
    z.strictObject({
      id: z.uuid(),
      reason: z
        .enum(["Interruption", "Accessibility", "Browser issue", "Other"])
        .optional(),
      decision: z.enum(["Dismissed", "Reviewed"]).optional(),
    }),
  );
  await limit(c, "integrity-review", actor, 60, 60);
  const access = room
    ? await sql(
        c,
        "SELECT 1 FROM live_seats s JOIN live_rooms r ON r.id=s.room WHERE s.room=? AND s.id=? AND json_extract(s.responses,'$.integrity') IS NOT NULL AND r.phase='closed' AND (r.host=? OR (s.id=? AND r.published=1))",
        room,
        p.id,
        actor,
        actor,
      ).first()
    : await sql(
        c,
        "SELECT w.owner,a.student,a.released FROM attempts a JOIN releases r ON r.id=a.release JOIN works w ON w.id=r.work WHERE a.id=? AND json_extract(a.responses,'$.integrity') IS NOT NULL AND (w.owner=? OR (a.student=? AND a.released IS NOT NULL))",
        p.id,
        actor,
        actor,
      ).first();
  if (!access) return refuse(404, "Report unavailable.");
  const key = room ? "seat" : "attempt";
  if (p.reason) {
    if (
      p.decision ||
      (room
        ? host || actor !== p.id
        : access.student !== actor || !access.released)
    )
      refuse(403, "Participant only.");
    await sql(
      c,
      `INSERT OR IGNORE INTO integrity_reviews(${key},reason,requested) VALUES(?,?,?)`,
      p.id,
      p.reason,
      Date.now(),
    ).run();
  }
  if (p.decision) {
    if (room ? !host : access.owner !== actor) refuse(403, "Creator only.");
    await sql(
      c,
      `UPDATE integrity_reviews SET decision=?,resolved=? WHERE ${key}=? AND decision IS NULL`,
      p.decision,
      Date.now(),
      p.id,
    ).run();
  }
  return ok(
    c,
    await sql(
      c,
      `SELECT reason,decision FROM integrity_reviews WHERE ${key}=?`,
      p.id,
    ).first(),
  );
}
