import { Orbit } from "@/components/Orbit";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useSession } from "@/lib/session";
import "./study-frame.css";

function Illustration({ room = false }: { room?: boolean }) {
  return (
    <svg viewBox="0 0 420 300" aria-hidden="true" className="study-art">
      <defs>
        <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.4" fill="#87ba96" />
        </pattern>
      </defs>
      <rect
        x="12"
        y="8"
        width="396"
        height="265"
        fill="url(#dots)"
        opacity=".55"
      />
      <circle cx="211" cy="150" r="127" fill="#21664e" />
      <g
        stroke="#092f26"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {room ? (
          <g>
            <path
              fill="#edce93"
              d="M85 255 123 90h14l-38 165zm250 0L297 90h-14l38 165z"
            />
            <rect
              x="49"
              y="38"
              width="322"
              height="165"
              rx="8"
              fill="#fff5d9"
            />
            <rect
              x="60"
              y="49"
              width="300"
              height="143"
              rx="3"
              fill="#104635"
            />
            <path
              d="M92 152l46-78 42 78zM138 77v75m66-65h105m-105 20h70m-70 21h90"
              stroke="#d9ff84"
              fill="none"
            />
            <path d="M265 186h35" stroke="white" strokeWidth="7" />
          </g>
        ) : (
          <g transform="rotate(-10 202 134)">
            <rect
              x="112"
              y="40"
              width="162"
              height="174"
              rx="12"
              fill="#82cf9d"
            />
            <rect
              x="127"
              y="28"
              width="162"
              height="174"
              rx="12"
              fill="#fffae8"
            />
            <path d="M153 55h81M153 67h46" stroke="#205743" strokeWidth="6" />
            {[90, 119, 148].map((y, i) => (
              <g key={y}>
                <circle
                  cx="159"
                  cy={y}
                  r="8"
                  fill={i === 1 ? "#d8fa64" : "none"}
                />
                <path
                  d={"M180 " + y + "h" + (i === 1 ? 76 : 56)}
                  strokeWidth="5"
                  stroke="#75ab8f"
                />
              </g>
            ))}
            <circle cx="294" cy="92" r="41" fill="#dafa75" />
            <path d="m275 92 13 13 25-28" strokeWidth="9" fill="none" />
          </g>
        )}
        <path d="M32 247h356" stroke="#99bda9" />
        <path d="m63 235 12-50 132 21 128-23 18 52-143 37Z" fill="#d7fd77" />
        <path
          d="m69 224 16-55q56-6 124 39 54-40 122-39l14 52q-76 2-136 39-56-31-140-36Z"
          fill="#fff9e7"
        />
        <path
          d="M209 208v52m-104-71q44 6 80 26m-86-12q44 5 80 23m53-10q35-21 80-27m-76 38q34-19 80-24"
          stroke="#549277"
          fill="none"
        />
        <path d="m309 231 61-106 18 11-62 106-24 20z" fill="#f9c277" />
        <path d="m309 231 17 11m-17 4 6 4m49-113 17 10" />
        <path
          fill="#dcff7c"
          d="M61 67q0 23-22 25 22 2 22 25 3-23 23-25-20-2-23-25Z"
        />
      </g>
    </svg>
  );
}
export function StudyFrame({
  children,
  staff = false,
}: {
  children: ReactNode;
  staff?: boolean;
}) {
  return (
    <div className="study-page">
      <div className="study-frame">
        <aside className="study-cover">
          <div className="cover-brand">
            <Orbit />
          </div>
          <Illustration />
          <div>
            <strong>
              {staff ? "Administrator access" : "Pick up where you left off."}
            </strong>
            <p>
              {staff
                ? "Use your administrator credentials and keep verification codes private."
                : "Review a tricky question, practise a topic or check your progress."}
            </p>
          </div>
        </aside>
        <section className="auth">
          {staff && (
            <small>
              <ShieldCheck size={16} />
              QuizTantra / Administration
            </small>
          )}
          {children}
        </section>
      </div>
    </div>
  );
}
export function Classrooms() {
  const user = useSession();
  return (
    <div className="study-page">
      <section className="study-frame classroom">
        <div className="study-cover">
          <Illustration room />
        </div>
        <div className="room-copy">
          <strong>Coming soon</strong>
          <h1>Classrooms</h1>
          <p>
            We’re planning a shared space for teachers and students to organise
            tests, follow assignments and review class progress.
          </p>
          <p>
            Classrooms aren’t open yet. You can already explore official tests
            and practise independently.
          </p>
          <div>
            <Link className="btn primary" to="/tests">
              Explore Tests <ArrowRight size={17} />
            </Link>
            {user.data && (
              <Link className="btn outline-btn" to="/dashboard">
                Dashboard
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
