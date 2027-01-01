import { Classrooms } from "./StudyFrame";
import { Link, useLocation } from "react-router";
import { State } from "@/components/ui/common";
import { planned } from "@/config/catalog";
export default function Information() {
  const { pathname } = useLocation();
  if (pathname === "/classrooms") return <Classrooms />;
  if (pathname === "/privacy")
    return (
      <State label="QuizTantra" title="Privacy">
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
          We store private learning activity, notes and study goals. With
          consent, AI generation sends selected text to the configured provider.
          Do not upload sensitive material. Export details or request deletion
          in Settings. Requests disable access immediately and require manual
          erasure review. Exam integrity events depend on the test rules.
        </p>
        <p>
          Exams disclose observation rules and review options before entry.
          Visibility and network events can have innocent causes. They cannot
          prove misconduct. We plan no covert monitoring.
        </p>
      </State>
    );
  if (pathname === "/terms")
    return (
      <State label="QuizTantra" title="Terms">
        <p>
          Use a unique password. Keep verification and recovery links private.
          Signed-in learners can take published tests and view released results.
          Practice scores are not certifications. Avoid sharing personal
          information.
        </p>
        <p>
          Only share material you have permission to publish. Review answers and
          sources before submitting a quiz. Do not impersonate others or misuse
          assessments.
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
        <Link to="/tests">Explore published tests</Link>
      </p>
    </State>
  );
}
