/*
 * Applies the saved (or system) colour theme before the first paint so
 * dark-mode visitors never see a white flash while React boots.
 * Kept as a same-origin file (not inline) so it passes `script-src 'self'`.
 * Must stay in sync with the "theme" localStorage key in src/hooks/useTheme.tsx.
 */
(function () {
  try {
    var theme = localStorage.getItem("theme");
    if (theme !== "light" && theme !== "dark") {
      theme = window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
    }
    if (theme === "dark") document.documentElement.classList.add("dark");
  } catch (e) {
    /* storage blocked: React applies the theme after mount instead */
  }
})();
