import { Link, useLocation } from "react-router";
import { State } from "@/components/ui/common";
import { planned } from "@/config/catalog";
export default function Information() {
  const { pathname } = useLocation();
  if (pathname === "/privacy")
    return (
      <State label="Preview information" title="Privacy">
        <p>
          Sample answers and code checks stay in the page’s memory. Only your
          theme preference is saved to this site’s local storage. This preview
          has no accounts, analytics or exam monitoring.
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
          This is a development preview. The sample questions are for
          exploration only. No exam entry, certification or official results are
          available. Please use sample codes and avoid sharing personal
          information.
        </p>
        <p>Full service terms will be provided before public registration.</p>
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
      {pathname === "/login" && (
        <p>
          <Link to="/register">Registration</Link> ·{" "}
          <Link to="/forgot-password">Forgot password?</Link>
        </p>
      )}
      <p>
        <Link to="/#sample">Try the sample questions</Link>
      </p>
    </State>
  );
}
