/* Optima Fide refresh, December 2026: card entrance, calm language change,
   copyable bank details. Runs after site.js (both are deferred). */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lang = () => document.documentElement.lang || "ro";
  const words = {
    ro: { copy: "Copiază", done: "Copiat", fail: "Selectați și copiați manual" },
    ru: { copy: "Копировать", done: "Скопировано", fail: "Выделите и скопируйте вручную" },
    en: { copy: "Copy", done: "Copied", fail: "Select and copy manually" }
  };
  const t = key => (words[lang()] || words.ro)[key];

  /* 1. Cards rise softly the first time they enter the view. Cards that already
        use the site's own reveal, and carousel slides, are left alone. */
  const cardSelector = [
    ".impact-card", ".partner-card", ".accreditation-card", ".contact-help-card", ".rh-give-method", ".rh-tile",
    ".trust-card", ".included-card", ".voice-card", ".service-card", ".situation-card", ".admission-card",
    ".program-step", ".comparison-panel", ".recovery-shot", ".gallery-tile"
  ].join(",");
  if (!reduce && "IntersectionObserver" in window) {
    const cards = [...document.querySelectorAll(cardSelector)].filter(card =>
      !card.hasAttribute("data-reveal") && !card.closest(".carousel-stage, [data-carousel], [data-impact-animation]"));
    const below = cards.filter(card => card.getBoundingClientRect().top > innerHeight * .92);
    below.forEach(card => card.classList.add("of-pre"));
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting);
      visible.forEach((entry, index) => {
        const card = entry.target;
        observer.unobserve(card);
        card.style.setProperty("--of-d", Math.min(index, 5) * 90 + "ms");
        requestAnimationFrame(() => card.classList.add("of-in"));
        const finish = () => {
          card.classList.remove("of-pre", "of-in");
          card.style.removeProperty("--of-d");
        };
        card.addEventListener("transitionend", finish, { once: true });
        setTimeout(finish, 1600);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: .12 });
    below.forEach(card => observer.observe(card));
  }

  /* 2. Calm language change: fade the page out, remember it, fade the next in. */
  const root = document.documentElement;
  if (root.classList.contains("of-arriving")) {
    const done = () => root.classList.remove("of-arriving");
    document.body.addEventListener("animationend", done, { once: true });
    setTimeout(done, 1200);
  }
  document.querySelectorAll(".lang-switch [data-lang]").forEach(link => {
    link.addEventListener("click", event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
      if (link.classList.contains("active")) return;
      try { sessionStorage.setItem("ofLang", "1"); } catch {}
      if (reduce) return;
      event.preventDefault();
      const target = new URL(link.href);
      target.hash = location.hash;
      root.classList.add("of-leaving");
      setTimeout(() => { location.href = target.href; }, 300);
    });
  });
  addEventListener("pageshow", () => root.classList.remove("of-leaving"));

  /* 3. Bank details: every value gets its own copy button; the IBAN is shown in
        groups of four for reading, and copied without spaces. */
  const icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
  const check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.2 4.2L19 7"/></svg>';

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const area = document.createElement("textarea");
      area.value = text; area.setAttribute("readonly", ""); area.style.position = "fixed"; area.style.opacity = "0";
      document.body.append(area); area.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch {}
      area.remove();
      return ok;
    }
  }

  document.querySelectorAll(".rh-give .bank-row").forEach(row => {
    const label = row.querySelector("span");
    const value = row.querySelector("strong");
    if (!label || !value || row.querySelector(".of-copy")) return;
    const raw = value.textContent.trim();
    const name = label.textContent.trim();
    if (/^IBAN/i.test(name)) {
      row.classList.add("is-code", "is-iban");
      value.textContent = raw.replace(/\s+/g, "").replace(/(.{4})(?=.)/g, "$1 ");
    } else if (/^SWIFT/i.test(name)) {
      row.classList.add("is-code");
    }
    value.dataset.raw = raw.replace(/\s+/g, /^IBAN/i.test(name) ? "" : " ");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "of-copy";
    const paint = (done) => {
      button.innerHTML = (done ? check : icon) + '<span class="of-copy-label"></span>';
      button.querySelector(".of-copy-label").textContent = done ? t("done") : t("copy");
      button.setAttribute("aria-label", (done ? t("done") : t("copy")) + ": " + label.textContent.trim());
    };
    paint(false);
    button.addEventListener("click", async () => {
      const ok = await copyText(value.dataset.raw);
      if (!ok) { button.setAttribute("title", t("fail")); return; }
      button.classList.add("is-done");
      paint(true);
      clearTimeout(button._reset);
      button._reset = setTimeout(() => { button.classList.remove("is-done"); paint(false); }, 1800);
    });
    row.append(button);
  });

  /* The "copy all" button keeps working, but copies the IBAN without spaces. */
  document.querySelectorAll(".rh-give [data-bank-copy]").forEach(button => {
    button.addEventListener("click", () => {
      const panel = button.closest("details");
      const currency = panel?.querySelector("summary span")?.textContent.trim() || "";
      const lines = [...panel.querySelectorAll(".bank-row")].map(row =>
        row.querySelector("span").textContent.trim() + ": " + (row.querySelector("strong").dataset.raw || row.querySelector("strong").textContent.trim()));
      setTimeout(() => copyText([currency, ...lines].filter(Boolean).join("\n")), 30);
    });
  });
  /* 4. Apple-style motion: glass header, headlines and photos rising into place,
        slow parallax on the first screen. */
  const html = document.documentElement;
  const onScrollHeader = () => html.classList.toggle("of-scrolled", scrollY > 24);
  onScrollHeader();
  addEventListener("scroll", onScrollHeader, { passive: true });

  if (!reduce && "IntersectionObserver" in window) {
    const skip = ".carousel-stage, [data-carousel], #home, .site-header, .site-footer, .lightbox, .contact-modal, .qiwi-guide-modal, .of-pre";
    const heads = [...document.querySelectorAll("main section h2, main .section-head, main .eyebrow, main .rh-over, main .section-head > p, main .rh-script, main .rh-give-script")]
      .filter(el => !el.closest(skip) && !el.closest(".section-head .section-head"));
    const unique = heads.filter(el => !heads.some(other => other !== el && other.contains(el)));
    const media = [...document.querySelectorAll("main section img, main section video")]
      .filter(el => !el.closest(skip) && !el.closest(".partner-card, .team-card, .directions-card, .tourism-card, .route-arrival, #routeCanvas, .reach-map-heading, button, .rh-method-symbol") && el.getBoundingClientRect().width > 160);
    const items = [...unique.map(el => [el, "of-rv-head"]), ...media.map(el => [el, "of-rv-media"])]
      .filter(([el]) => el.getBoundingClientRect().top > innerHeight * .9);
    items.forEach(([el, kind]) => el.classList.add("of-rv", kind));
    const io = new IntersectionObserver(entries => {
      let order = 0;
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        io.unobserve(el);
        el.style.setProperty("--of-d", Math.min(order++, 4) * 80 + "ms");
        requestAnimationFrame(() => el.classList.add("of-rv-in"));
        setTimeout(() => { el.classList.remove("of-rv", "of-rv-in", "of-rv-head", "of-rv-media"); el.style.removeProperty("--of-d"); }, 1900);
      });
    }, { threshold: .15, rootMargin: "0px 0px -6% 0px" });
    items.forEach(([el]) => io.observe(el));

    const hero = document.querySelector(".foundation #home");
    if (hero && matchMedia("(min-width: 861px)").matches) {
      let ticking = false;
      const paint = () => {
        ticking = false;
        const h = hero.offsetHeight || 1;
        const p = Math.min(Math.max(scrollY / h, 0), 1);
        hero.style.setProperty("--of-par", (p * h * .18).toFixed(1) + "px");
        hero.style.setProperty("--of-zoom", (1 + p * .05).toFixed(4));
        hero.style.setProperty("--of-lift", (-p * 60).toFixed(1) + "px");
        hero.style.setProperty("--of-fade", (1 - p * .9).toFixed(3));
      };
      addEventListener("scroll", () => { if (!ticking && scrollY < innerHeight * 1.6) { ticking = true; requestAnimationFrame(paint); } }, { passive: true });
      paint();
    }
  }
})();
