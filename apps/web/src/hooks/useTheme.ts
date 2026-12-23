import { useEffect, useState } from "react";
export function useTheme() {
  const root = document.documentElement;
  const [dark, setDark] = useState(root.dataset.theme === "dark");
  const [manual, setManual] = useState(() => {
    try {
      return !!localStorage.getItem("qt-theme");
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (manual) return;
    const media = matchMedia("(prefers-color-scheme: dark)");
    const change = () => {
      root.dataset.theme = media.matches ? "dark" : "light";
      setDark(media.matches);
    };
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, [manual, root]);
  useEffect(() => {
    const sync = () => {
      setDark(root.dataset.theme === "dark");
      try {
        setManual(!!localStorage.getItem("qt-theme"));
      } catch {
        setManual(true);
      }
    };
    window.addEventListener("qt-theme", sync);
    return () => window.removeEventListener("qt-theme", sync);
  }, [root]);
  function toggle() {
    const theme = dark ? "light" : "dark";
    root.dataset.theme = theme;
    setDark(!dark);
    setManual(true);
    try {
      localStorage.setItem("qt-theme", theme);
    } catch {
      /* keep in memory */
    }
  }
  return { dark, toggle };
}
