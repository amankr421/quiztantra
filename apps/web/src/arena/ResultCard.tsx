import { reportLogo } from "@/lib/orbit";
import { Button } from "@/components/ui/button";
import type { Game } from "../../../../packages/validation/arena";
export function ResultCard({ game }: { game: Game }) {
  async function download() {
    const p = game.players.find((x) => x.alias === game.me)!,
      s = game.config.spec;
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext("2d")!;
    const logo = await reportLogo(true);
    ctx.fillStyle = "#1b1b19";
    ctx.fillRect(0, 0, 1200, 630);
    ctx.fillStyle = "#c3fa38";
    ctx.fillRect(0, 0, 1200, 18);
    ctx.font = "bold 38px DM, sans-serif";
    if (logo) ctx.drawImage(logo, 64, 54, 285.1875, 54);
    ctx.fillText(
      (logo ? "" : "QuizTantra") + "  /  Gaming Arena ",
      logo ? 350 : 64,
      100,
    );
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 72px DM, sans-serif";
    ctx.fillText(
      s?.mode ??
        (game.config.capacity === 1 ? "Daily Challenge" : "Quiz Battle"),
      64,
      216,
    );
    ctx.font = "bold 115px DM, sans-serif";
    ctx.fillText(p.score + " pts", 64, 375, 1050);
    ctx.fillStyle = "#c3fa38";
    ctx.font = "bold 40px DM,sans-serif";
    ctx.fillText(
      (s?.custom ? "Custom   /   " : "") +
        p.outcome +
        "   /   " +
        p.hits +
        " correct   /   " +
        (p.elapsed / 1000).toFixed(1) +
        " s",
      64,
      495,
      1040,
    );
    ctx.fillStyle = "#eeeeea";
    ctx.font = "30px DM,sans-serif";
    ctx.fillText(
      "Accuracy " +
        (p.attempts ? Math.round((100 * p.hits) / p.attempts) : 0) +
        "%     ·     Best streak " +
        p.best +
        "     ·     +" +
        p.xp +
        " XP",
      64,
      560,
    );
    const a = document.createElement("a");
    a.href = canvas.toDataURL();
    a.download = "quiztantra-result.png";
    a.click();
  }
  return (
    <Button variant="outline" onClick={download}>
      Download result card
    </Button>
  );
}
