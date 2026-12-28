export const languages = {
  "": "Mixed",
  en: "English",
  hi: "Hindi",
  roman: "Roman Hindi",
};
export function ContentLanguage({
  value,
  set,
}: {
  value: string;
  set: (value: string) => void;
}) {
  return (
    <label>
      Language
      <select
        aria-label="Language"
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        {Object.entries(languages).map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
