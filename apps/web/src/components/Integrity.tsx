import { useState } from "react";
import type { Policy } from "../../../../packages/validation/integrity";
import "./integrity.css";
export function Disclosure({
  p,
  checked,
  onChange,
}: {
  p: Policy;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <fieldset className="integrity">
      <legend>Examination integrity</legend>
      <p>
        To help the creator review interruptions, this exam records{" "}
        {[
          p.tab && "when the page is hidden",
          p.focus && "window focus loss (advisory only)",
          p.exit && "fullscreen exits",
          p.clipboard !== "off" && "copy and paste actions",
          "connection interruptions (advisory only)",
        ]
          .filter(Boolean)
          .join(", ")}
        .{" "}
        {p.clipboard === "restrict" &&
          "Copy and paste are blocked in the exam."}
      </p>
      <p>
        {p.fullscreen && "Fullscreen is required where supported. "}Mobile
        browsers may interrupt or lack fullscreen. Ask the creator for an
        accessible alternative before starting if needed.
      </p>
      <p>
        Limit · {p.max} counted warnings.{" "}
        {p.auto
          ? "At the limit, saved answers submit automatically after 10 seconds."
          : "Warnings only. No automatic submission for these events."}{" "}
        Focus and connection loss never count.
      </p>
      <p>
        Only event type, time and question are linked to your attempt. No
        clipboard contents, screen or camera capture. You and the creator can
        review the record. Local records remain until manual removal. Request
        review from your released result.
      </p>
      <label className="tick">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        I understand and accept these examination rules
      </label>
    </fieldset>
  );
}
export async function enterFullscreen() {
  if (!document.fullscreenEnabled || document.fullscreenElement) return;
  try {
    await document.documentElement.requestFullscreen();
  } catch {
    throw Error(
      "Allow fullscreen and try again, or ask the creator for an alternative.",
    );
  }
}
export function useConsent() {
  const [checked, set] = useState(false);
  return {
    checked,
    set,
    async accept(p?: Policy) {
      if (!p?.enabled) return;
      if (!checked) throw Error("Please acknowledge the examination rules.");
      if (p.fullscreen) await enterFullscreen();
    },
  };
}
