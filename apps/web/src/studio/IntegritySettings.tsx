import {
  practice,
  standard,
  strict,
  type Policy,
} from "../../../../packages/validation/integrity";
import "../components/integrity.css";
export function IntegritySettings({
  p = practice,
  set,
}: {
  p?: Policy;
  set: (v: Policy) => void;
}) {
  const presets = { Practice: practice, Standard: standard, Strict: strict };
  const match =
    Object.entries(presets).find(
      ([, v]) => JSON.stringify(v) === JSON.stringify(p),
    )?.[0] ?? "Custom";
  return (
    <fieldset className="integrity">
      <legend>Examination integrity</legend>
      <div className="tools">
        {Object.entries(presets).map(([name, v]) => (
          <button
            key={name}
            type="button"
            aria-pressed={match === name}
            onClick={() => set(v)}
          >
            {name}
          </button>
        ))}
      </div>
      <p>
        {match} · Practice leaves the exam unrestricted. Standard warns. Strict
        requests fullscreen and submits after the limit.
      </p>
      {(
        [
          ["enabled", "Enable monitoring"],
          ["fullscreen", "Require fullscreen where supported"],
          ["tab", "Detect tab switches (page hidden)"],
          ["focus", "Record focus loss for review only"],
          ["exit", "Detect fullscreen exits"],
        ] as const
      ).map(([k, label]) => (
        <label key={k} className="tick">
          <input
            type="checkbox"
            checked={p[k]}
            disabled={k !== "enabled" && !p.enabled}
            onChange={(e) => set({ ...p, [k]: e.target.checked })}
          />
          {label}
        </label>
      ))}
      {p.enabled && (
        <>
          <div className="tools">
            <label>
              Copy and paste{" "}
              <select
                value={p.clipboard}
                onChange={(e) =>
                  set({
                    ...p,
                    clipboard: e.target.value as Policy["clipboard"],
                  })
                }
              >
                <option value="off">Allow without monitoring</option>
                <option value="monitor">Monitor actions</option>
                <option value="restrict">Block and monitor</option>
              </select>
            </label>
            <label>
              Violation limit{" "}
              <select
                value={p.max}
                onChange={(e) => set({ ...p, max: Number(e.target.value) })}
              >
                {Array.from({ length: 20 }, (_, i) => (
                  <option key={i}>{i + 1}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            At the limit{" "}
            <select
              value={p.auto ? "submit" : "warn"}
              onChange={(e) => set({ ...p, auto: e.target.value === "submit" })}
            >
              <option value="warn">Warnings only</option>
              <option value="submit">Submit after 10 seconds</option>
            </select>
          </label>
          <p>
            Focus and connection loss never count. Browser observations can be
            mistaken. Offer a separate practice or warning-only release for
            accommodations.
          </p>
        </>
      )}
    </fieldset>
  );
}
