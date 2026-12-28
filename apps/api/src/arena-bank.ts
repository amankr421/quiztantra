import { blankQuestion, question } from "../../../packages/validation/studio";
import type { Rules } from "../../../packages/validation/arena";
import { digest } from "./security";
// Original parameterized bank v1. A permutation of distinct inputs, then an independent choice shuffle.
export async function deck(r: Rules, seed: string) {
  const hex = await digest("bank-v1:" + seed);
  let state = parseInt(hex.slice(0, 8), 16) || 1;
  function shuffle<T>(a: T[]) {
    for (let i = a.length - 1; i > 0; i--) {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      const j = (state >>> 0) % (i + 1);
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  }
  const level = ["Easy", "Medium", "Hard"].indexOf(r.difficulty);
  // The UTC daily deck cycles through all 73 × 5 operand pairs in each of five expression families.
  const day =
    r.topic === "Arithmetic" &&
    r.count === 5 &&
    /^\d{4}-\d{2}-\d{2}$/.test(seed)
      ? Math.floor(Date.parse(seed) / 86400000)
      : null;
  return shuffle(
    Array.from({ length: 60 }, (_, i) => i + 4 + [0, 64, 192][level]!),
  )
    .slice(0, r.count)
    .map((n, index) => {
      const pair = day === null ? null : (day * 37 + index * 71) % 365;
      if (pair !== null) n = 4 + (pair % 73) + [0, 73, 146][level]!;
      const b = pair === null ? (n % 8) + 2 : 2 + Math.floor(pair / 73),
        k = [2, 4, 8][level]!;
      let title: string, answer: number, explanation: string;
      switch (r.topic) {
        case "Binary":
          title = "Convert " + n.toString(2) + "₂ to decimal.";
          answer = n;
          explanation =
            "Sum the active place values. " +
            Array.from(n.toString(2))
              .reverse()
              .flatMap((x, i) => (x === "1" ? [2 ** i] : []))
              .reverse()
              .join(" + ") +
            " = " +
            n;
          break;
        case "Arrays":
          title =
            "A zero-based array starts at byte " +
            n +
            ". Each element occupies " +
            k +
            " bytes. Where does element at index " +
            b +
            " start?";
          answer = n + k * b;
          explanation =
            "Add the offset to the base address. " +
            n +
            " + " +
            b +
            " × " +
            k +
            " = " +
            answer;
          break;
        case "Equations":
          title = "Solve for x. " + b + "x + " + k + " = " + (b * n + k);
          answer = n;
          explanation =
            "Subtract " +
            k +
            " from both sides and divide by " +
            b +
            " to get " +
            n +
            ".";
          break;
        default: {
          // Vary precedence and grouping even in the shortest daily set.
          const forms: [string, number, string][] = [
            [
              n + " + " + b + " × " + k,
              n + b * k,
              "Multiply first, then add " + b * k + " to " + n,
            ],
            [
              "(" + n + " + " + b + ") × " + k,
              (n + b) * k,
              "Add inside the brackets, then multiply " + (n + b) + " by " + k,
            ],
            [
              n + " × " + k + " − " + b,
              n * k - b,
              "Multiply first, then subtract " + b + " from " + n * k,
            ],
            [
              n + " × " + b + " + " + k,
              n * b + k,
              "Multiply first, then add " + k + " to " + n * b,
            ],
            [
              n + " × (" + b + " + " + k + ")",
              n * (b + k),
              "Add inside the brackets, then multiply " + n + " by " + (b + k),
            ],
          ];
          const [expression, result, why] = forms[index % forms.length]!;
          title = "Evaluate " + expression;
          answer = result;
          explanation = why + ". The result is " + answer + ".";
        }
      }
      return question.parse({
        ...blankQuestion(r.category === "Computing" ? 1 : 5),
        title,
        explanation,
        answers: [String(answer)],
        options: shuffle(
          [
            answer,
            ...shuffle([-1, 1, -2, 2, 3, -3])
              .slice(0, 3)
              .map((d) => answer + d),
          ].map(String),
        ),
        difficulty: r.difficulty,
        tags: r.topic,
        source: "Arena v1",
      });
    });
}
