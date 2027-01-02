import { Drawer } from "./Canopy";
import { useLocation } from "react-router";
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
export function Users({ user }: { user: Account }) {
  const [status, filter] = useState(""),
    [role, byRole] = useState(""),
    [action, setAction] = useState(""),
    [page, setPage] = useState(1),
    [search, setSearch] = useState<string>(
      useLocation().state?.adminSearch || "",
    ),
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
  const data = listing.data;
  const target = data?.users.find((u) => u.id === selected);
  const superUser = user.permissions.includes("roles.grant");
  return (
    <>
      <div className="cp-user-filters">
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
            <Input
              type="search"
              name="q"
              defaultValue={search}
              maxLength={100}
            />
          </label>
          <Button>Search</Button>
        </form>
      </div>
      {listing.isPending ? (
        <Loading />
      ) : !data ? (
        <Notice urgent>Unable to load users.</Notice>
      ) : (
        <>
          <p>
            {data.total} {data.total === 1 ? "account" : "accounts"} ·{" "}
            {data.active} active
          </p>
          <div className="op-scroll cp-directory">
            <table>
              <thead>
                <tr>
                  {[
                    "Member",
                    "Email",
                    "Role",
                    "Verification",
                    "Status",
                    "Registered",
                  ].map((n) => (
                    <th key={n}>{n}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td data-label="Member">
                      <button
                        className="cp-inspect"
                        onClick={() => {
                          setAction("");
                          setSelected(u.id);
                        }}
                      >
                        {u.name}
                      </button>
                    </td>
                    <td data-label="Email">{u.email}</td>
                    <td data-label="Role">{u.role.replaceAll("_", " ")}</td>
                    <td data-label="Verification">
                      {u.verified_at ? "Verified" : "Unverified"}
                    </td>
                    <td data-label="Status">
                      <span className="cp-status" data-value={u.status}>
                        {u.status}
                      </span>
                    </td>
                    <td data-label="Registered">
                      {new Date(u.created_at * 1000).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
            <Drawer
              title={target.name}
              key={target.id}
              close={() => setSelected("")}
            >
              <p>
                {target.role} · {target.status}
              </p>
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
              <details>
                <summary>Effective permissions</summary>
                <p>{target.permissions}</p>
              </details>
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
                      setAction("");
                      await listing.refetch();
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
                          autoComplete="off"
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
            </Drawer>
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
                  await listing.refetch();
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
    </>
  );
}
