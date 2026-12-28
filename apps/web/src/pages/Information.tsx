import { Link, useLocation } from "react-router";
import { State } from "@/components/ui/common";
import { planned } from "@/config/catalog";
export default function Information() {
  const { pathname } = useLocation();
  if (pathname === "/privacy")
    return (
      <State label="Preview information" title="Privacy">
        <p>
          Sample answers and code checks stay in memory. Accounts store name,
          email, a password hash, preferences, session records, security events
          and any enrolled passkey public key. The browser uses an HttpOnly
          session cookie and stores a local theme preference. Staff enrollment
          stores an encrypted authenticator key and hashed recovery codes.
          Trusting a browser adds a separate HttpOnly cookie for seven days.
        </p>
        <p>
          Studio stores drafts, revisions, uploaded images, access lists,
          reports and review history. Public submissions are reviewed by staff.
          Anyone with an unlisted link can read its instructions. Starting an
          exam requires sign-in. Exams store responses, progress, timing and
          scores. Creators see participant names and performance. Pending edits
          may remain in this tab’s session storage. Deleted items may remain in
          version history and earlier quiz snapshots. Gaming Arena stores timed
          responses, game membership and reward history. Rankings show a random
          alias and aggregate points. Account exports currently cover identity
          data only.
        </p>
        <p>
          Use test information only. Local development mail is visible to anyone
          with access to the local inbox. Export details or request deletion in
          Settings. Requests disable access immediately and require manual
          erasure review. No exam monitoring is active.
        </p>
        <p>
          Future exams will disclose observation rules and review options before
          entry. Visibility and network events can have innocent causes. They
          cannot prove misconduct. We plan no covert monitoring.
        </p>
      </State>
    );
  if (pathname === "/terms")
    return (
      <State label="Preview information" title="Terms">
        <p>
          Use only test accounts and unique passwords in this local development
          environment. Keep verification and recovery links private. The sample
          questions are for exploration only. No exam entry, certification or
          official results are available. Please use sample codes and avoid
          sharing personal information.
        </p>
        <p>
          Only share material you have permission to publish. Review answers and
          sources before submitting a quiz. Full service terms will be provided
          before public registration.
        </p>
      </State>
    );
  const match = Object.entries(planned).find(([path]) => path === pathname);
  if (!match)
    return (
      <State label="404" title="Page not found">
        <p>That address doesn’t match a QuizTantra page.</p>
      </State>
    );
  return (
    <State label="In development" title={match[1][0]}>
      <p>{match[1][1]}</p>

      <p>
        <Link to="/#sample">Try the sample questions</Link>
      </p>
    </State>
  );
}
