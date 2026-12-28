import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type Account } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Action, Current } from "@/components/Action";
import { Input, Loading, Notice } from "@/components/ui/common";
type Person = {
  id: string;
  email: string;
  name: string;
  status: string;
  role: string;
  permissions: string;
  verified_at: number | null;
  created_at: number;
  seen: number | null;
  quizzes: number;
  attempts: number;
  practice: number;
  invited?: string;
  enrolled: number;
};
type Result = {
  users: Person[];
  total: number;
  active: number;
  more: boolean;
  roles: { role: string; permissions: string }[];
};
type Audit = {
  id: number;
  at: number;
  actor: string | null;
  target: string;
  action: string;
  detail: string | null;
};
export function Users({ user }: { user: Account }) {
  const [status, filter] = useState(""),
    [role, byRole] = useState(""),
    [action, setAction] = useState(""),
    [page, setPage] = useState(1),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState("");
  const listing = useQuery({
    queryKey: ["users", user.id, page, search, status, role],
    queryFn: () =>
      api<Result>(
        "admin/users?page=" +
          page +
          "&q=" +
          encodeURIComponent(search) +
          "&status=" +
          status +
          "&role=" +
          role,
      ),
  });
  const audit = user.permissions.includes("audit.read");
  const logs = useQuery({
    queryKey: ["audit", user.id],
    enabled: audit,
    queryFn: () => api<Audit[]>("admin/audit"),
  });
  const data = listing.data;
  const target = data?.users.find((u) => u.id === selected);
  const superUser = user.permissions.includes("roles.grant");
  return (
    <>
      <div className="tools">
        {[
          [
            "Status",
            status,
            filter,
            [
              "active",
              "suspended",
              "deletion_requested",
              "verified",
              "unverified",
            ],
          ],
          [
            "Role",
            role,
            byRole,
            ["student", "teacher", "moderator", "admin", "super_admin"],
          ],
        ].map(([label, v, set, items]) => (
          <label key={String(label)}>
            {String(label)}
            <select
              className="field"
              value={String(v)}
              onChange={(e) => {
                setPage(1);
                (set as (s: string) => void)(e.target.value);
              }}
            >
              <option value="">All</option>
              {(items as string[]).map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <form
        className="admin-search"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setSelected("");
          setSearch(String(new FormData(e.currentTarget).get("q")).trim());
        }}
      >
        <label>
          Search by name or email
          <Input type="search" name="q" maxLength={100} />
        </label>
        <Button>Search</Button>
      </form>
      {listing.isPending ? (
        <Loading />
      ) : !data ? (
        <Notice urgent>Unable to load users.</Notice>
      ) : (
        <>
          <p>
            {data.total} accounts · {data.active} active
          </p>
          <div className="user-list">
            {data.users.map((u) => (
              <button
                key={u.id}
                onClick={() => setSelected(u.id)}
                aria-pressed={selected === u.id}
              >
                <span>
                  <strong>{u.name}</strong>
                  <br />
                  {u.email}
                </span>
                <span>
                  {u.role} · {u.status} ·{" "}
                  {u.verified_at ? "Verified" : "Unverified"} ·{" "}
                  {new Date(u.created_at * 1000).toLocaleDateString()}
                </span>
              </button>
            ))}
          </div>
          {!data.users.length && <p>No matching accounts.</p>}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            Page {page}
            <Button
              variant="outline"
              disabled={!data.more}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
          {target && (
            <section key={target.id}>
              <h2>{target.name}</h2>
              <p>
                {target.email} ·{" "}
                {target.verified_at ? "Verified" : "Unverified"} ·{" "}
                {target.enrolled
                  ? "Authenticator enrolled"
                  : target.invited
                    ? "Awaiting authenticator · " + target.invited
                    : "No authenticator"}
              </p>
              {target.invited && (
                <p>
                  Ask the invited user to sign in with their regular account,
                  then visit /admin/enroll within 24 hours.
                </p>
              )}
              <p>
                {target.id} · Joined{" "}
                {new Date(target.created_at * 1000).toLocaleDateString()}
              </p>
              <p>
                Last active ·{" "}
                {target.seen
                  ? new Date(target.seen * 1000).toLocaleString()
                  : "No current session"}{" "}
                · {target.quizzes} quizzes · {target.attempts} attempts ·{" "}
                {target.practice} practice sessions
              </p>
              <p>Permissions · {target.permissions}</p>
              {user.permissions.includes("users.manage") &&
                user.id !== target.id &&
                target.status !== "deletion_requested" &&
                (superUser ||
                  !["moderator", "admin", "super_admin"].includes(
                    target.role,
                  )) && (
                  <Action
                    label="Confirm action"
                    run={async (f) => {
                      const [action, role] = String(f.get("action")).split(":");
                      await api("admin/action", {
                        id: target.id,
                        reason:
                          action === "suspend" ? f.get("reason") : undefined,
                        action,
                        role,
                        confirm: f.has("confirm"),
                        current: f.get("current"),
                      });
                      await Promise.all([
                        listing.refetch(),
                        audit && logs.refetch(),
                      ]);
                    }}
                  >
                    <label>
                      Account action
                      <select
                        className="field"
                        name="action"
                        onChange={(e) => setAction(e.target.value)}
                        required
                        defaultValue=""
                      >
                        <option value="">Select an action</option>
                        <option value="revoke">Revoke all sessions</option>
                        {target.status === "active" ? (
                          <option value="suspend">Suspend account</option>
                        ) : (
                          <option value="restore">Restore account</option>
                        )}
                        {target.status === "active" &&
                          data.roles
                            .filter(
                              (r) =>
                                r.role !== target.role &&
                                (["student", "teacher"].includes(r.role) ||
                                  (superUser && target.verified_at)),
                            )
                            .map((r) => (
                              <option value={"role:" + r.role} key={r.role}>
                                {!target.enrolled &&
                                !["student", "teacher"].includes(r.role)
                                  ? "Invite"
                                  : "Grant"}{" "}
                                {r.role}
                              </option>
                            ))}
                      </select>
                    </label>
                    {action === "suspend" && (
                      <label>
                        Suspension reason
                        <Input
                          name="reason"
                          required
                          minLength={4}
                          maxLength={300}
                        />
                      </label>
                    )}
                    <Current />
                    <label className="check">
                      <input type="checkbox" required name="confirm" />I confirm
                      this change for {target.email}.
                    </label>
                  </Action>
                )}
            </section>
          )}
          <details>
            <summary>Role permissions</summary>
            {data.roles.map((r) => (
              <p key={r.role}>
                {r.role} · {r.permissions}
              </p>
            ))}
            {superUser && (
              <Action
                label="Change admin permission"
                run={async (f) => {
                  const permission = String(f.get("permission"));
                  const enabled = !data.roles
                    .find((r) => r.role === "admin")
                    ?.permissions.split(",")
                    .includes(permission);
                  await api("admin/permission", {
                    permission,
                    enabled,
                    current: f.get("current"),
                    confirm: f.has("confirm"),
                  });
                  await Promise.all([listing.refetch(), logs.refetch()]);
                }}
              >
                <label>
                  Admin permission
                  <select
                    name="permission"
                    className="field"
                    required
                    defaultValue=""
                  >
                    <option value="">Select permission</option>
                    {["audit.read", "users.manage"].map((p) => (
                      <option key={p} value={p}>
                        {data.roles
                          .find((r) => r.role === "admin")
                          ?.permissions.split(",")
                          .includes(p)
                          ? "Remove"
                          : "Grant"}{" "}
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
                <Current />
                <label className="check">
                  <input type="checkbox" required name="confirm" />
                  Apply to all ordinary administrators and revoke their
                  sessions.
                </label>
              </Action>
            )}
          </details>
        </>
      )}
      {audit && (
        <section>
          <h2>Recent audit events</h2>
          {logs.error ? (
            <Notice urgent>Unable to load events.</Notice>
          ) : logs.isPending ? (
            <Loading />
          ) : !logs.data?.length ? (
            <p>No events yet.</p>
          ) : (
            logs.data.map((item) => (
              <article key={item.id} className="session-row">
                <strong>
                  {item.action} {item.detail}
                </strong>
                <p>
                  {new Date(item.at * 1000).toLocaleString()} ·{" "}
                  {item.actor ?? "Local operator"} → {item.target}
                </p>
              </article>
            ))
          )}
        </section>
      )}
    </>
  );
}
