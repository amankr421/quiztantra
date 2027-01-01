import { QuizManager } from "./QuizManager";
import { StudioLinks } from "./Workspace";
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
      <section className="wrap page studio publications">
        <h1>Published library</h1>
        <p>Open a quiz for instructions or select a question to practise.</p>
        <Link className="back-tests" to="/tests">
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
  if (!bank && !review)
    return (
      <div className="maker-page">
        <section
          className={"wrap studio maker " + (id ? "composer" : "manager")}
          key={u.data.id}
        >
          <StudioLinks review={canReview} />
          {id ? (
            <>
              <h1>Quiz editor</h1>
              <Editor key={id} id={id} terms={terms.data} />
            </>
          ) : (
            <QuizManager uid={u.data.id} terms={terms.data} />
          )}
        </section>
      </div>
    );
  return (
    <section
      className={
        review ? "wrap page studio" : "wrap studio maker personal-bank"
      }
      key={u.data.id}
    >
      <StudioLinks review={canReview} />{" "}
      <h1>{review ? "Content review" : "Question bank"}</h1>
      {review ? (
        <>
          {u.data.permissions.includes("operations.read") && (
            <Taxonomy terms={terms.data} refresh={() => terms.refetch()} />
          )}
          <Catalog review />
        </>
      ) : (
        <Bank key={pathname} terms={terms.data} />
      )}
    </section>
  );
}
