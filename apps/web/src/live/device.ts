export const device = (() => {
  const id = crypto.randomUUID();
  try {
    const saved = sessionStorage.getItem("qt-device");
    if (saved) return saved;
    sessionStorage.setItem("qt-device", id);
  } catch {
    /* explicit takeover after reload */
  }
  return id;
})();
