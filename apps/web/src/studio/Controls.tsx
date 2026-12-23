import { useRetry } from "@/lib/session";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/common";
import { type Term } from "./shared";
export function Run({
  children,
  run,
  primary = false,
  disabled = false,
}: {
  children: ReactNode;
  run: () => Promise<unknown>;
  primary?: boolean;
  disabled?: boolean;
}) {
  const [busy, set] = useState(false),
    [problem, warn] = useState<unknown>();
  const { seconds, message: error } = useRetry(problem);
  return (
    <>
      <Button
        type="button"
        size="compact"
        variant={primary ? "primary" : "outline"}
        disabled={busy || disabled || seconds > 0}
        onClick={async () => {
          set(true);
          warn("");
          try {
            await run();
          } catch (e) {
            warn(e);
          } finally {
            set(false);
          }
        }}
      >
        {busy ? "Working…" : children}
      </Button>
      {error && <Notice urgent>{error}</Notice>}
    </>
  );
}
export function Field({
  label,
  value,
  set,
  area = false,
  placeholder = "",
  limit = 3000,
}: {
  label: string;
  value: string;
  set: (s: string) => void;
  area?: boolean;
  placeholder?: string;
  limit?: number;
}) {
  const props = { className: "field", placeholder, value, maxLength: limit };
  return (
    <label>
      {label}
      {area ? (
        <textarea {...props} rows={3} onChange={(e) => set(e.target.value)} />
      ) : (
        <input {...props} onChange={(e) => set(e.target.value)} />
      )}
    </label>
  );
}
export function Select({
  label,
  value,
  set,
  options,
}: {
  label: string;
  value: string;
  set: (s: string) => void;
  options: readonly string[];
}) {
  return (
    <label>
      {label}
      <select
        className="field"
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
export function termName(terms: Term[], id: number): string {
  const t = terms.find((t) => t.id === id);
  return !t ? "" : (t.parent ? termName(terms, t.parent) + " / " : "") + t.name;
}
export function Taxon({
  terms,
  value,
  set,
  all = false,
  label = "Category or topic",
}: {
  terms: Term[];
  value: number;
  set: (v: number) => void;
  all?: boolean;
  label?: string;
}) {
  return (
    <label>
      {label}
      <select
        className="field"
        value={value}
        onChange={(e) => set(Number(e.target.value))}
      >
        {all && <option value={0}>All categories</option>}
        {terms
          .filter((t) => !t.retired || t.id === value)
          .map((t) => (
            <option key={t.id} value={t.id}>
              {termName(terms, t.id)}
              {t.retired ? " (retired)" : ""}
            </option>
          ))}
      </select>
    </label>
  );
}
export function Picture({
  image,
  alt,
  set,
}: {
  image: string;
  alt: string;
  set: (image: string, alt: string) => void;
}) {
  const [error, warn] = useState("");
  return (
    <div>
      <label>
        Optional image · PNG, JPEG or WebP up to 2 MB
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try {
              if (
                f.size > 2000000 ||
                !["image/jpeg", "image/png", "image/webp"].includes(f.type)
              )
                throw Error();
              const bitmap = await createImageBitmap(f);
              const factor = Math.min(
                1,
                960 / Math.max(bitmap.width, bitmap.height),
              );
              const canvas = document.createElement("canvas");
              canvas.width = Math.max(1, Math.round(bitmap.width * factor));
              canvas.height = Math.max(1, Math.round(bitmap.height * factor));
              canvas
                .getContext("2d")!
                .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
              bitmap.close();
              const src = canvas.toDataURL("image/webp", 0.76);
              if (src.length > 90000 || !src.startsWith("data:image/webp"))
                throw Error();
              set(src, alt);
              warn("");
            } catch {
              warn(
                "Use a smaller PNG, JPEG or WebP. The compressed image must fit in 65 KiB.",
              );
            }
          }}
        />
      </label>
      {error && <Notice urgent>{error}</Notice>}
      {image && (
        <>
          <img src={image} alt={alt} />
          <Field
            label="Image description"
            limit={200}
            value={alt}
            set={(v) => set(image, v)}
          />
          <button type="button" onClick={() => set("", "")}>
            Remove image
          </button>
        </>
      )}
    </div>
  );
}
export function Pages({
  page,
  set,
  more,
}: {
  page: number;
  set: (v: number) => void;
  more: boolean;
}) {
  return (
    <div className="tools">
      <button disabled={page === 1} onClick={() => set(page - 1)}>
        Previous
      </button>
      Page {page}
      <button disabled={!more} onClick={() => set(page + 1)}>
        Next
      </button>
    </div>
  );
}
