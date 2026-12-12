/* Runs before first paint.
   1) A page opened from the language switch fades in calmly.
   2) Desktop: the page is laid out as a 1440px design and zoomed to the screen width,
      so every monitor shows the same composition. Phones and tablets are untouched. */
(() => {
  const root = document.documentElement;
  try {
    if (sessionStorage.getItem("ofLang")) {
      sessionStorage.removeItem("ofLang");
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) root.classList.add("of-arriving");
    }
  } catch (error) {}
  const DESIGN = 1440, FROM = 1200;
  const fit = () => {
    const width = root.clientWidth || innerWidth;
    const zoom = width >= FROM && CSS.supports("zoom", "1") ? width / DESIGN : 1;
    root.style.zoom = zoom === 1 ? "" : zoom.toFixed(4);
    root.style.setProperty("--of-z", zoom.toFixed(4));
  };
  fit();
  let frame = 0;
  addEventListener("resize", () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fit); });
})();
