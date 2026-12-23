import { useRef, useState } from "react";
import { ArrowRight, BookOpenText, RotateCcw } from "lucide-react";
import { Button } from "./ui/button";
import { Card, Badge } from "./ui/common";

function Stack() {
  const cubes = [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      for (let z = 0; z < 3 - i - j; z++) {
        const accent = z === 2 || i === 2 || j === 2;
        cubes.push(
          <g
            key={i + "-" + j + "-" + z}
            transform={`translate(${(i - j) * 48} ${(i + j) * 26 - z * 54})`}
          >
            <path
              fill={accent ? "#c3fa38" : "#fff"}
              d="M0 -26L48 0V54L0 80L-48 54V0Z"
            />
            <path
              fill={accent ? "#a4d02d" : "url(#hatch)"}
              d="M0 26L48 0V54L0 80Z"
            />
            <path fill="none" d="M-48 0L0 26V80M0 26L48 0" />
          </g>,
        );
      }
  return (
    <svg
      viewBox="-240 -170 480 350"
      role="img"
      aria-label="The bottom layer has rows of three, two and one cube. Each layer above has one fewer row, ending with a single cube."
    >
      <defs>
        <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 5L5 0" stroke="#161616" strokeWidth="1.5" />
        </pattern>
      </defs>
      <g stroke="#141414" strokeWidth="2.4" strokeLinejoin="round">
        {cubes}
      </g>
      <path
        d="M-70 -108l-15 -6m23 -6l-7 -14m-9 35l-15 5M119 -92q82 25 34 94m-1 -18l1 18l15 -7"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}
// Released examples only. This module must never receive real exam data.
const examples = [
  {
    topic: "Spatial reasoning",
    image: <Stack />,
    question: "How many cubes are in the stack?",
    hint: "Count the hidden cubes too. There are no gaps.",
    options: ["6", "8", "9", "10"],
    answer: "10",
    why: "Six on the bottom, three in the middle and one on top make ten.",
  },
  {
    topic: "Statistics",
    image: <span>3, 7, 8, 6, 1</span>,
    question: "What is the median of these numbers?",
    hint: "Arrange the five values in ascending order.",
    options: ["3", "5", "6", "7"],
    answer: "6",
    why: "In 1, 3, 6, 7, 8 the middle value is 6.",
  },
  {
    topic: "Computer science",
    image: <span>1011₂</span>,
    question: "What is this binary number in decimal?",
    hint: "Use the place values 8, 4, 2 and 1.",
    options: ["9", "10", "11", "13"],
    answer: "11",
    why: "The set bits contribute 8 + 2 + 1 = 11.",
  },
] as const;
export function Assessment() {
  const [index, setIndex] = useState(0);
  const [choice, select] = useState("");
  const prompt = useRef<HTMLHeadingElement>(null);
  const q = examples[index]!;
  const end = index === examples.length - 1;
  function next() {
    setIndex(end ? 0 : index + 1);
    select("");
    requestAnimationFrame(() => {
      prompt.current?.focus({ preventScroll: true });
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        void import("motion/mini")
          .then(({ animate }) => {
            if (prompt.current)
              animate(
                prompt.current,
                { opacity: [0.65, 1] },
                { duration: 0.18 },
              );
          })
          .catch(() => {
            /* Animation is optional. */
          });
    });
  }
  return (
    <Card
      id="sample"
      tabIndex={-1}
      className="assessment"
      aria-label="Assessment preview"
    >
      <div className="diagram">
        <div className="sample-label">
          <BookOpenText size={17} />
          Assessment preview
        </div>
        {q.image}
      </div>
      <div className="question">
        <div className="flex items-center justify-between gap-2">
          <Badge>{q.topic}</Badge>
          <span className="mono">0{index + 1} / 03</span>
        </div>
        <h2 ref={prompt} tabIndex={-1} id="prompt">
          {q.question}
        </h2>
        <p>{q.hint}</p>
        <div
          role="group"
          aria-labelledby="prompt"
          className="grid grid-cols-4 gap-2 my-5"
        >
          {q.options.map((option) => (
            <Button
              variant="outline"
              key={option}
              aria-pressed={choice === option}
              onClick={() => select(option)}
            >
              {option}
            </Button>
          ))}
        </div>
        <div role="status" className="feedback">
          {choice &&
            (choice === q.answer
              ? "Correct. " + q.why
              : "Try another answer. " + q.hint)}
        </div>
        <div className="sample-actions">
          <span>Sample only · No scores saved</span>
          <Button variant="ghost" size="compact" onClick={next}>
            {end ? "Restart" : "Next"}
            {end ? <RotateCcw /> : <ArrowRight />}
          </Button>
        </div>
      </div>
    </Card>
  );
}
