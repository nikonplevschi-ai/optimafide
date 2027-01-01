/* Standalone pages (areas of work, Weekend Together): menu button, language memory, year. */
(() => {
  const toggle = document.getElementById("menuToggle");
  const links = document.getElementById("navLinks");
  if (toggle && links) {
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      document.body.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    });
    links.addEventListener("click", event => {
      if (event.target.closest("a")) {
        links.classList.remove("open");
        document.body.classList.remove("menu-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && links.classList.contains("open")) {
        toggle.click();
        toggle.focus();
      }
    });
  }
  try { localStorage.setItem("optimaLang", document.documentElement.lang); } catch {}
  const year = document.getElementById("footerYear");
  if (year) year.textContent = new Date().getFullYear();
})();
