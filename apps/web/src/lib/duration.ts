export function duration(seconds: number) {
  const n = Math.max(0, Math.round(seconds));
  const parts = [
    Math.floor(n / 3600) ? Math.floor(n / 3600) + " hr" : "",
    Math.floor(n / 60) % 60 ? (Math.floor(n / 60) % 60) + " min" : "",
    n % 60 || !n ? (n % 60) + " sec" : "",
  ];
  return parts.filter(Boolean).join(" ");
}
