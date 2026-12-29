import { Link, Navigate, useLocation, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useSession, isAdmin } from "@/lib/session";
import { Loading, Notice } from "@/components/ui/common";
import { call, type Term } from "./shared";
import { Bank } from "./Bank";
import { Editor } from "./Editor";
import { Catalog, Shared, Taxonomy } from "./Catalog";
import "./studio.css";
export default function Studio() {
  const { pathname } = useLocation(),
    { id } = useParams(),
    u = useSession();
  const terms = useQuery({
    queryKey: ["terms"],
    queryFn: () => call<Term[]>("terms"),
  });
  const bank = pathname === "/bank",
    review = pathname === "/moderation";
  if (pathname.startsWith("/share/")) return <Shared key={id} />;
  if (pathname === "/library")
    return (
      <section className="wrap page studio">
        <h1>Published library</h1>
        <p>Open a quiz for instructions or select a question to practise.</p>
        <Link className="underline" to="/tests">
          Browse official tests by subject and topic
        </Link>
        <Catalog />
      </section>
    );
  if (u.isPending || terms.isPending) return <Loading />;
  if (u.error || terms.error)
    return <Notice urgent>Unable to load the workspace.</Notice>;
  if (!u.data) return <Navigate replace to="/login" />;
  if (isAdmin(u.data) && !u.data.mfa)
    return <Navigate replace to="/dashboard" />;
  const canReview = u.data.permissions.includes("content.review");
  if (review && !canReview) return <Navigate replace to="/dashboard" />;
  return (
    <section className="wrap page studio" key={u.data.id}>
      <nav className="tools">
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/ai-studio">AI Studio</Link>
        <Link aria-current={bank ? "page" : undefined} to="/bank">
          Question bank
        </Link>
        <Link aria-current={!bank && !review ? "page" : undefined} to="/create">
          My quizzes
        </Link>
        <Link to="/library">Published library</Link>
        {canReview && <Link to="/moderation">Moderation</Link>}
      </nav>
      <h1>
        {bank
          ? "Question bank"
          : review
            ? "Content review"
            : id
              ? "Quiz editor"
              : "Quiz Studio"}
      </h1>
      {review ? (
        <>
          {u.data.permissions.includes("operations.read") && (
            <Taxonomy terms={terms.data} refresh={() => terms.refetch()} />
          )}
          <Catalog review />
        </>
      ) : id ? (
        <Editor key={id} id={id} terms={terms.data} />
      ) : (
        <Bank key={pathname} terms={terms.data} quizzes={!bank} />
      )}
    </section>
  );
}
