import { reportLogo } from "@/lib/orbit";
import { useState } from "react";
type Lines = (string | number)[][];
export function csv(lines: Lines) {
  return (
    "\uFEFF" +
    lines
      .map((row) =>
        row
          .map((v) => {
            const text =
              typeof v === "string" && /^\s*[=+@\-\t\r\n]/.test(v)
                ? "'" + v
                : String(v);
            return '"' + text.replaceAll('"', '""') + '"';
          })
          .join(","),
      )
      .join("\r\n")
  );
}
async function pdf(lines: Lines) {
  const file = await import("pdf-lib").then((lib) => lib.PDFDocument.create());
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext("2d")!;
  const logo = await reportLogo();
  const rows: string[] = [];
  ctx.font = "24px sans-serif";
  for (const line of lines) {
    let s = "";
    for (const ch of line.join("   ·   ")) {
      if (ctx.measureText(s + ch).width > 1090) {
        rows.push(s);
        s = "    ";
      }
      s += ch;
    }
    rows.push(s);
  }
  for (let i = 0; i < rows.length; i += 38) {
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 1240, 1754);
    ctx.fillStyle = "#20211c";
    ctx.font = "bold 42px sans-serif";
    if (logo) ctx.drawImage(logo, 64, 50, 285.1875, 54);
    ctx.fillText(
      (logo ? "" : "QuizTantra") + "  /  Progress " + (i / 38 + 1),
      logo ? 350 : 64,
      96,
    );
    ctx.fillRect(64, 130, 1112, 3);
    ctx.font = "24px sans-serif";
    rows.slice(i, i + 38).forEach((s, n) => ctx.fillText(s, 64, 195 + n * 39));
    const img = await file.embedPng(canvas.toDataURL());
    file.addPage([620, 877]).drawImage(img, { width: 620, height: 877 });
  }
  return new Blob([new Uint8Array(await file.save())], {
    type: "application/pdf",
  });
}
export function Export({ lines }: { lines: Lines }) {
  const [busy, set] = useState(false),
    [error, say] = useState(false);
  async function download(format: string) {
    set(true);
    say(false);
    try {
      const blob =
        format === "pdf"
          ? await pdf(lines)
          : new Blob([csv(lines)], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "quiztantra-progress." + format;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      say(true);
    } finally {
      set(false);
    }
  }
  return (
    <div className="tools">
      <button disabled={busy} onClick={() => download("pdf")}>
        Download PDF
      </button>
      <button disabled={busy} onClick={() => download("csv")}>
        Download CSV
      </button>
      <button onClick={() => window.print()}>Print report</button>
      {error && <p role="alert">Could not export. Try a shorter range.</p>}
    </div>
  );
}
