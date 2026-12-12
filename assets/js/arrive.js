/* Runs before first paint: a page opened from the language switch fades in calmly. */
try {
  if (sessionStorage.getItem("ofLang")) {
    sessionStorage.removeItem("ofLang");
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) document.documentElement.classList.add("of-arriving");
  }
} catch (error) {}
