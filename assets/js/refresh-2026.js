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
      const currency = (name.match(/\((MDL|EUR|USD)\)/i) || [])[1];
      const iban = raw.replace(/\s+/g, "").replace(/(MDL|EUR|USD)$/i, "");
      value.textContent = iban.replace(/(.{4})(?=.)/g, "$1 ");
      if (currency) {
        const tag = document.createElement("span");
        tag.className = "of-iban-cur";
        tag.textContent = currency.toUpperCase();
        value.append(" ", tag);
      }
      value.dataset.raw = currency ? iban + " " + currency.toUpperCase() : iban;
    } else if (/^SWIFT/i.test(name)) {
      row.classList.add("is-code");
    }
    if (!value.dataset.raw) value.dataset.raw = raw.replace(/\s+/g, " ");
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
      .filter(el => !el.closest(skip) && !el.closest(".partner-card, .team-card, .directions-card, .tourism-card, .route-arrival, #routeCanvas, .reach-map-heading, button, .rh-method-symbol, .reach, #contacte") && el.getBoundingClientRect().width > 160);
    const items = [...unique.map(el => [el, "of-rv-head"]), ...media.map(el => [el, "of-rv-media"])]
      .filter(([el]) => el.getBoundingClientRect().top > innerHeight * .9);
    items.forEach(([el, kind]) => el.classList.add("of-rv", kind));
    /* A hidden photo is never fetched by lazy loading, so photos are watched through
       their frame: when the frame comes near, the photo is loaded, then uncovered. */
    const watched = new Map();
    const finish = el => setTimeout(() => { el.classList.remove("of-rv", "of-rv-in", "of-rv-head", "of-rv-media"); el.style.removeProperty("--of-d"); }, 1900);
    const reveal = (el, delay) => {
      el.style.setProperty("--of-d", delay + "ms");
      requestAnimationFrame(() => el.classList.add("of-rv-in"));
      finish(el);
    };
    const io = new IntersectionObserver(entries => {
      let order = 0;
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = watched.get(entry.target) || entry.target;
        io.unobserve(entry.target);
        const delay = Math.min(order++, 4) * 80;
        if (el.tagName === "IMG") {
          el.loading = "eager";
          const go = () => reveal(el, delay);
          if (el.complete && el.naturalWidth) go();
          else {
            el.addEventListener("load", go, { once: true });
            el.addEventListener("error", go, { once: true });
            setTimeout(go, 2500);
          }
        } else reveal(el, delay);
      });
    }, { threshold: .15, rootMargin: "0px 0px -6% 0px" });
    items.forEach(([el, kind]) => {
      const target = kind === "of-rv-media" && el.parentElement ? el.parentElement : el;
      watched.set(target, el);
      io.observe(target);
    });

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

/* 5. Reading progress, hero figures, arrows on buttons, impact lines. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bar = document.createElement("div");
  bar.className = "of-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.append(bar);
  let pending = false;
  const progress = () => {
    pending = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty("--of-progress", max > 0 ? Math.min(scrollY / max, 1).toFixed(4) : 0);
  };
  addEventListener("scroll", () => { if (!pending) { pending = true; requestAnimationFrame(progress); } }, { passive: true });
  addEventListener("resize", progress);
  progress();

  const format = (value, lang) => value >= 1000 ? value.toLocaleString(lang === "en" ? "en-US" : "fr-FR").replace(/[\u202f\u00a0,]/g, " ") : String(value);
  const lang = document.documentElement.lang || "ro";
  document.querySelectorAll("[data-of-count]").forEach(node => {
    const target = Number(node.dataset.ofCount);
    if (reduce || !target) { node.textContent = format(target, lang); return; }
    const start = performance.now() + 450, duration = 1500;
    node.textContent = "0";
    const tick = now => {
      const t = Math.min(Math.max((now - start) / duration, 0), 1);
      const eased = 1 - Math.pow(1 - t, 4);
      node.textContent = format(Math.round(target * eased), lang);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  /* Wrap a trailing arrow so it can glide on hover. */
  const arrowRe = /\s*([↗→])\s*$/;
  document.querySelectorAll("a, button").forEach(el => {
    if (el.querySelector(".of-arrow")) return;
    const last = [...el.childNodes].reverse().find(n => n.nodeType === 3 ? n.textContent.trim() : true);
    if (!last) return;
    if (last.nodeType === 3 && arrowRe.test(last.textContent)) {
      const symbol = last.textContent.match(arrowRe)[1];
      last.textContent = last.textContent.replace(arrowRe, " ");
      const span = document.createElement("span");
      span.className = "of-arrow" + (symbol === "↗" ? " is-diagonal" : "");
      span.setAttribute("aria-hidden", "true");
      span.textContent = symbol;
      el.append(span);
    } else if (last.nodeType === 1 && last.getAttribute("aria-hidden") === "true" && /^[↗→]$/.test(last.textContent.trim())) {
      last.classList.add("of-arrow");
      if (last.textContent.trim() === "↗") last.classList.add("is-diagonal");
    }
  });

  /* A gold line grows under each figure when "in numbers" comes into view. */
  const cards = document.querySelectorAll(".impact-card");
  cards.forEach(card => {
    const number = card.querySelector("[data-count-to]");
    if (!number || card.querySelector(".of-impact-line")) return;
    const line = document.createElement("span");
    line.className = "of-impact-line";
    line.setAttribute("aria-hidden", "true");
    number.after(line);
  });
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("of-impact-on"); io.unobserve(entry.target); }
    }), { threshold: .3 });
    cards.forEach(card => io.observe(card));
  } else cards.forEach(card => card.classList.add("of-impact-on"));
})();

/* 6. Direction detail panel: action and "more" link side by side, kept in sync with the selected card. */
(() => {
  const panel = document.getElementById("directionDetail");
  const action = document.getElementById("directionAction");
  const title = document.getElementById("directionDetailTitle");
  if (!panel || !action || !title) return;
  const box = document.createElement("div");
  box.className = "of-detail-actions";
  action.before(box);
  box.append(action);
  const more = document.createElement("a");
  more.className = "of-more";
  box.append(more);
  const sync = () => {
    const card = document.querySelector(".directions-card.is-selected") || document.querySelector(".directions-card");
    const source = card && card.querySelector(".of-more");
    more.hidden = !source;
    if (source) { more.href = source.href; more.innerHTML = source.innerHTML; }
  };
  sync();
  new MutationObserver(sync).observe(title, { childList: true, characterData: true, subtree: true });
})();

/* 7. Living letters in the projects block (and any element marked the same way). */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const section = document.querySelector("#projects.of-projects");
  if (!section) return;
  const over = section.querySelector(".of-projects-intro .rh-over");
  const script = section.querySelector(".of-projects-intro .rh-script");
  if (over && !reduce) {
    const text = over.textContent;
    over.setAttribute("aria-label", text);
    over.textContent = "";
    [...text].forEach((ch, i) => {
      const s = document.createElement("span");
      s.className = "of-letter"; s.textContent = ch; s.style.setProperty("--i", i);
      s.setAttribute("aria-hidden", "true");
      over.append(s);
    });
    over.classList.add("of-type");
  }
  script && script.classList.add("of-write");
  const items = [over, script].filter(Boolean);
  const on = () => items.forEach(el => el.classList.add("is-on"));
  if (reduce || !("IntersectionObserver" in window)) return on();
  const io = new IntersectionObserver(entries => {
    if (entries.some(e => e.isIntersecting)) { on(); io.disconnect(); }
  }, { threshold: .35 });
  io.observe(section.querySelector(".of-projects-intro"));
})();

/* 8. Invitation panels: buttons open a short guide with contact options in place. */
(() => {
  document.querySelectorAll(".of-ask").forEach(button => {
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    if (!panel) return;
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      if (open) {
        panel.hidden = false;
        requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add("is-open")));
      } else {
        panel.classList.remove("is-open");
        setTimeout(() => { if (button.getAttribute("aria-expanded") !== "true") panel.hidden = true; }, 500);
      }
    });
  });
  const done = { ro: "Copiat", ru: "Скопировано", en: "Copied" }[document.documentElement.lang] || "Copied";
  document.querySelectorAll(".of-ask-copy").forEach(button => {
    button.addEventListener("click", async () => {
      const label = button.textContent;
      try { await navigator.clipboard.writeText(button.dataset.copy); } catch { return; }
      button.classList.add("is-done"); button.textContent = done;
      setTimeout(() => { button.classList.remove("is-done"); button.textContent = label; }, 1800);
    });
  });
})();

/* 9. A golden ray crosses the letters of each heading when it comes into view, then
      again after a calm pause while it stays there. Off for reduced motion and high contrast. */
(() => {
  const PAUSE = 9000, STAGGER = 140;
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  if (!("IntersectionObserver" in window) || !Element.prototype.animate) return;
  if (!CSS.supports("(-webkit-background-clip: text) or (background-clip: text)")) return;

  const hasText = el => [...el.childNodes].some(node => node.nodeType === 3 && node.data.trim());
  /* The ray goes on the element that holds the words: a heading may keep each line in its own span. */
  const parts = heading => {
    if (hasText(heading) || heading.querySelector(":scope > of-ray")) return [heading];
    const found = [...heading.querySelectorAll(":not(of-ray)")].filter(el => hasText(el) || el.querySelector(":scope > of-ray"));
    return found.filter(el => !found.some(other => other !== el && other.contains(el)));
  };

  /* The words are wrapped in an inline <of-ray>: its box covers the whole letter, tails
     included, and its padding does not move the lines. */
  const wrap = part => {
    const ready = part.querySelector(":scope > of-ray");
    if (ready) return ready;
    if (/flex|grid/.test(getComputedStyle(part).display)) return part;
    const box = document.createElement("of-ray");
    box.append(...part.childNodes);
    part.append(box);
    return box;
  };

  const sweep = async (part, delay) => {
    const el = wrap(part);
    const style = getComputedStyle(el);
    if (style.backgroundImage !== "none") return;
    const [r, g, b] = (style.color.match(/[\d.]+/g) || [0, 0, 0]).map(Number);
    const light = (r * .299 + g * .587 + b * .114) / 255;
    /* The letters are see-through during the ray, so their shadow is drawn by a filter instead. */
    const shadow = style.textShadow === "none" || style.filter !== "none" ? ""
      : style.textShadow.split(/,(?![^(]*\))/).map(one => `drop-shadow(${one.trim()})`).join(" ");
    const oneLine = el !== part && el.getClientRects().length === 1;
    const classes = ["of-ray", ...(oneLine ? ["is-line"] : []), ...(light > .8 ? ["is-light"] : light > .42 ? ["is-gold"] : [])];
    el.classList.add(...classes);
    if (shadow) el.style.filter = shadow;
    try {
      await el.animate({ backgroundPosition: ["100% 0", "0 0"] }, {
        duration: Math.min(1300 + el.offsetWidth * .9, 2300), delay, fill: "both", easing: "cubic-bezier(.4,0,.3,1)"
      }).finished;
    } catch {} finally {
      el.classList.remove(...classes);
      if (shadow) el.style.removeProperty("filter");
    }
  };

  const timers = new Map(), visible = new Set(), busy = new Set(), last = new WeakMap();
  const plan = (heading, wait) => {
    clearTimeout(timers.get(heading));
    timers.set(heading, setTimeout(() => run(heading), wait));
  };
  const run = async heading => {
    if (!visible.has(heading) || busy.has(heading)) return;
    /* Wait until the heading has started to rise into place. */
    if (heading.closest(".of-rv:not(.of-rv-in), .of-pre:not(.of-in)")) return plan(heading, 400);
    if (!document.hidden && !reduce.matches && !root.classList.contains("quiet-contrast")) {
      busy.add(heading);
      await Promise.all(parts(heading).map((el, line) => sweep(el, line * 350)));
      busy.delete(heading);
      last.set(heading, performance.now());
    }
    if (visible.has(heading)) plan(heading, PAUSE);
  };
  const io = new IntersectionObserver(entries => {
    let order = 0;
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) { visible.delete(target); clearTimeout(timers.get(target)); return; }
      visible.add(target);
      /* Scrolling back and forth does not make the ray flicker. */
      const rest = last.has(target) ? Math.max(4000 - (performance.now() - last.get(target)), 0) : 0;
      plan(target, 700 + rest + order++ * STAGGER);
    });
  }, { threshold: .5 });
  document.querySelectorAll("h1, h2, h3, h4").forEach(heading => io.observe(heading));
})();
