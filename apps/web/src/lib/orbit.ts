// Decode once per export, even for multi-page PDFs.
export async function reportLogo(dark = false) {
  const logo = new Image(338, 64);
  logo.src = dark
    ? "/orbit-horizontal-dark.svg"
    : "/orbit-horizontal-light.svg";
  try {
    await logo.decode();
  } catch {
    // A missing image must never block the report download.
    return null;
  }
  return logo;
}
