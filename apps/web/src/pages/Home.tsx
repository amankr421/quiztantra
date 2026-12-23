import {
  ArrowRight,
  Hash,
  Plus,
  Radio,
  ShieldCheck,
  FileText,
  PenLine,
  ChartNoAxesCombined,
  Zap,
} from "lucide-react";
import { Link } from "react-router";
import { Assessment } from "@/components/Assessment";
import { Categories } from "@/components/Categories";
import { JoinForm } from "@/components/Join";
import { Badge, Card } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import { modes, faq } from "@/config/content";

export function Home() {
  return (
    <>
      <section className="wrap hero">
        <h1>
          Practice better. <span>Test smarter.</span>
        </h1>
        <p>
          Try three sample questions today. We’re building mock tests, live
          exams, AI tools for creating quizzes and personalized practice.
        </p>
        <div className="actions">
          <Button asChild>
            <Link to="/tests">
              Explore Tests <ArrowRight />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/join">
              <Hash />
              Join with Code
            </Link>
          </Button>
        </div>
        <Assessment />
      </section>

      <section className="wrap split block-section">
        <div>
          <Badge>Joining a class?</Badge>
          <h2>Have a code?</h2>
          <p>Your host will share a code before the exam starts.</p>
        </div>
        <JoinForm />
      </section>

      <div className="wash">
        <section className="wrap block-section split">
          <div>
            <Badge>Planned features</Badge>
            <h2>One quiz, different goals.</h2>
            <p>
              Practice a skill on your own or turn a set of questions into a
              classroom assessment.
            </p>
            <Button variant="solid" asChild>
              <Link to="/create">
                Quiz Studio <ArrowRight />
              </Link>
            </Button>
          </div>
          <div>
            {modes.map(([name, desc], i) => (
              <details key={name} open={i === 0}>
                <summary>
                  <span className="number">0{i + 1}</span>
                  {name}
                  <Plus />
                </summary>
                <p>{desc}</p>
              </details>
            ))}
          </div>
        </section>
      </div>

      <section className="wrap block-section">
        <Badge>Test library</Badge>
        <h2>Choose a subject.</h2>
        <p>
          Explore the planned categories. Published tests will appear here as
          they become available.
        </p>
        <Categories />
      </section>

      <section className="wrap block-section split ruled">
        <div>
          <Badge>Live exams · Planned</Badge>
          <h2>From lobby to last answer.</h2>
          <ol className="flow">
            {[
              "Create an exam and set its rules.",
              "Share the join code with your class.",
              "Start the exam from the lobby.",
              "Collect answers as participants submit.",
              "Review results and release feedback.",
            ].map((step, i) => (
              <li key={step}>
                <span className="mono">0{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
        <Card className="lobby">
          <div className="flex items-center gap-2">
            <Radio /> Host lobby preview
          </div>
          <h3>Mathematics</h3>
          <p>Sample room · Joining disabled</p>
          <div className="room-code" aria-label="Code hidden">
            — — — — — —
          </div>
          <div className="flex justify-between gap-4 border-t pt-4">
            <span>Participants</span>
            <strong>Waiting to start</strong>
          </div>
        </Card>
      </section>

      <div className="wash">
        <section className="wrap block-section">
          <Badge>Learning tools · Planned</Badge>
          <h2>What comes after a test?</h2>
          <div className="lesson">
            <FileText />
            <h3>Start with your notes</h3>
            <p>
              Ask AI Studio for a quiz on one unit. Check the draft answers and
              edit explanations before publishing.
            </p>
          </div>
          <div className="lesson">
            <ChartNoAxesCombined />
            <h3>Read your results</h3>
            <p>
              Compare accuracy and time by topic. See where mistakes repeat and
              choose a skill to revisit.
            </p>
          </div>
          <div className="lesson">
            <PenLine />
            <h3>Practice where it helps</h3>
            <p>
              Recommendations will adapt to your learning history. Official
              exams will keep the same scoring rules for everyone.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link to="/ai-studio">
              About AI Studio <ArrowRight />
            </Link>
          </Button>
        </section>
      </div>

      <section className="arena">
        <div className="wrap block-section split">
          <div>
            <Badge>Gaming Arena · Planned</Badge>
            <h2>Ready for a rematch?</h2>
            <Button asChild>
              <Link to="/arena">
                Gaming Arena <Zap />
              </Link>
            </Button>
          </div>
          <div>
            <h3>On your own</h3>
            <p>
              Race the clock in Rapid Fire, keep a streak alive in Survival Mode
              or solve the Daily Challenge.
            </p>
            <h3>With friends</h3>
            <p>
              Invite a rival to a 1v1 Battle or pool your points in Team Battle.
              All points are virtual.
            </p>
          </div>
        </div>
      </section>

      <section className="wrap block-section split">
        <div>
          <Badge>
            <ShieldCheck size={17} />
            Privacy and exam integrity
          </Badge>
          <h2>Know the rules before you join.</h2>
        </div>
        <div>
          <p>
            Hosts will disclose any browser observations before an exam. A tab
            change or lost connection can prompt a review. Neither proves
            cheating.
          </p>
          <p>
            A browser can’t guarantee a cheat-free exam, identify other apps or
            detect a second device. No hidden recording is planned.
          </p>
          <Button variant="outline" asChild>
            <Link to="/privacy">
              Read about privacy <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
      <section
        className="wrap block-section split ruled"
        id="faq"
        tabIndex={-1}
      >
        <h2>Common questions</h2>
        <div>
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <section className="wash text-center">
        <div className="wrap block-section">
          <h2>Try a question now.</h2>
          <p className="mx-auto">Three examples. No account required.</p>
          <Button asChild>
            <Link to="/#sample">
              Try the preview <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
