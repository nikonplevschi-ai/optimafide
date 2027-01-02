const languageLinks = document.querySelectorAll("[data-lang]");
    const translatable = document.querySelectorAll("[data-i18n]");
    const translatableAlt = document.querySelectorAll("[data-i18n-alt]");
    const translatableAriaLabel = document.querySelectorAll("[data-i18n-aria-label]");
    const navLinks = document.getElementById("navLinks");
    const menuToggle = document.getElementById("menuToggle");
    const lightbox = document.getElementById("lightbox");
    const lightboxImage = document.getElementById("lightboxImage");
    const lightboxClose = document.getElementById("lightboxClose");
    const TELEGRAM_WORKER_URL = "https://optima-fide-telegram-requests.constractoptimafide.workers.dev";


















    let currentLang = document.documentElement.lang;
    let renderQiwiGuideStep = null;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const qiwiGuideSteps = [
      {
        image: "/assets/images/donation-terminal/terminal-step-01.webp",
        alt: { ru: "Шаг 1 — главный экран терминала", ro: "Pasul 1 — ecranul principal al terminalului", en: "Step 1 — terminal home screen" },
        title: { ru: "Перейдите к фондам помощи", ro: "Mergeți la fondurile de ajutor", en: "Go to Aid funds" },
        text: {
          ru: "Продолжите по меню терминала к фондам помощи. Пожертвование для Optima Fide — это добровольная поддержка центра.",
          ro: "Continuați prin meniul terminalului către fondurile de ajutor. Donația pentru Optima Fide este sprijin voluntar pentru centru.",
          en: "Continue through the terminal menu to Aid funds. A donation to Optima Fide is voluntary support for the center."
        }
      },
      {
        image: "/assets/images/donation-terminal/terminal-step-02.webp",
        alt: { ru: "Шаг 2 — следующий экран", ro: "Pasul 2 — următorul ecran", en: "Step 2 — next screen" },
        title: { ru: "Продолжите по меню", ro: "Continuați prin meniu", en: "Continue through the menu" },
        text: {
          ru: "Следуйте подсказкам терминала, пока не появится раздел фондов помощи.",
          ro: "Urmați indicațiile terminalului până apare secțiunea fondurilor de ajutor.",
          en: "Follow the terminal prompts until the Aid funds section appears."
        }
      },
      {
        image: "/assets/images/donation-terminal/terminal-step-03.webp",
        alt: { ru: "Шаг 3 — Фонды помощи", ro: "Pasul 3 — Fonduri de ajutor", en: "Step 3 — Aid funds" },
        title: { ru: "Фонды помощи", ro: "Fonduri de ajutor", en: "Aid funds" },
        text: {
          ru: "Выберите раздел «Фонды помощи».",
          ro: "Alegeți secțiunea „Fonduri de ajutor”.",
          en: "Choose the “Aid funds” section."
        }
      },
      {
        image: "/assets/images/donation-terminal/terminal-step-04.webp",
        alt: { ru: "Шаг 4 — Optima Fide", ro: "Pasul 4 — Optima Fide", en: "Step 4 — Optima Fide" },
        title: { ru: "Optima Fide", ro: "Optima Fide", en: "Optima Fide" },
        text: {
          ru: "Найдите Optima Fide в списке и выберите его.",
          ro: "Găsiți Optima Fide în listă și selectați-l.",
          en: "Find Optima Fide in the list and select it."
        }
      },
      {
        image: "/assets/images/donation-terminal/terminal-step-05.webp",
        alt: { ru: "Шаг 5 — ФИО и телефон", ro: "Pasul 5 — Nume și telefon", en: "Step 5 — Name and phone number" },
        title: { ru: "ФИО и телефон", ro: "Nume și telefon", en: "Name and phone number" },
        text: {
          ru: "Введите ФИО и номер телефона в формате +373.",
          ro: "Introduceți numele și numărul de telefon în format +373.",
          en: "Enter your name and phone number in +373 format."
        }
      },
      {
        image: "/assets/images/donation-terminal/terminal-step-06.webp",
        alt: { ru: "Шаг 6 — Сумма", ro: "Pasul 6 — Suma", en: "Step 6 — Amount" },
        title: { ru: "Сумма", ro: "Suma", en: "Amount" },
        text: {
          ru: "Внесите нужную сумму в купюроприёмник терминала.",
          ro: "Introduceți suma dorită în acceptorul de bancnote al terminalului.",
          en: "Insert the desired amount into the terminal’s bill acceptor."
        }
      },
      {
        image: "/assets/images/donation-terminal/terminal-step-07.webp",
        alt: { ru: "Шаг 7 — подтверждение операции", ro: "Pasul 7 — confirmarea operațiunii", en: "Step 7 — confirm the operation" },
        title: { ru: "Подтвердите пожертвование", ro: "Confirmați donația", en: "Confirm the donation" },
        text: {
          ru: "Проверьте данные, подтвердите операцию и сохраните чек.",
          ro: "Verificați datele, confirmați operațiunea și păstrați bonul.",
          en: "Check the details, confirm the operation and keep the receipt."
        }
      }
    ];









    const directionCards = Array.from(document.querySelectorAll("[data-direction]"));
    const directionDetail = document.getElementById("directionDetail");
    const directionDetailKicker = document.getElementById("directionDetailKicker");
    const directionDetailTitle = document.getElementById("directionDetailTitle");
    const directionDetailText = document.getElementById("directionDetailText");
    let activeDirection = 1;
    let setDirectionCarousel = null;
    function showDirection(direction, animate = true) {
      activeDirection = Number(direction);
      const dictionary = translations[currentLang] || translations.ro;
      const card = directionCards.find((item) => Number(item.dataset.direction) === activeDirection);
      if (!card) return;
      const cardAction = card.querySelector(".activity-button");
      directionCards.forEach((item) => {
        const selected = item === card;
        item.classList.toggle("is-selected", selected);
        item.querySelector(".activity-button").tabIndex = selected ? 0 : -1;
      });
      const status = card.dataset.status;
      const title = dictionary[`area${activeDirection}Title`];
      directionDetailKicker.textContent = `${String(activeDirection).padStart(2, "0")} / ${directionCards.length}`;
      directionDetailTitle.textContent = title;
      directionDetailText.textContent = dictionary[`area${activeDirection}Detail`];
      const badge = document.getElementById("directionDetailStatus");
      badge.textContent = dictionary[`areaStatus_${status}`];
      badge.dataset.status = status;
      document.getElementById("directionDetailFormsTitle").textContent = dictionary[`areaForms_${status}`];
      document.getElementById("directionDetailForms").replaceChildren(...dictionary[`area${activeDirection}Forms`].map(text => {
        const item = document.createElement("li");
        item.textContent = text;
        return item;
      }));
      const action = document.getElementById("directionAction");
      action.href = cardAction.href;
      action.textContent = dictionary[cardAction.dataset.i18n];
      // The second link offers what the first one does not: a partnership, or a donation.
      const partner = document.getElementById("directionPartner");
      const asksPartner = cardAction.dataset.i18n === "areaAction_partner";
      partner.textContent = dictionary[asksPartner ? "areaSupport" : "areaPartner"];
      partner.href = asksPartner ? "#donatii" : `mailto:optimafide.info@gmail.com?subject=${encodeURIComponent("Optima Fide · " + title)}`;
      document.querySelectorAll("[data-area-group]").forEach(tab => {
        const current = tab.dataset.areaGroup === card.dataset.group;
        tab.setAttribute("aria-pressed", String(current));
        // Keep the current section visible in the sideways-scrolling row on phones, without moving the page.
        if (current) tab.parentElement.scrollTo({ left: tab.offsetLeft - (tab.parentElement.clientWidth - tab.offsetWidth) / 2, behavior: animate ? "smooth" : "auto" });
      });
      directionDetail.classList.remove("is-changing");
      if (animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) { void directionDetail.offsetWidth; directionDetail.classList.add("is-changing"); }
    }
    document.querySelectorAll("[data-area-group]").forEach(tab => tab.addEventListener("click", () => {
      const index = directionCards.findIndex(card => card.dataset.group === tab.dataset.areaGroup);
      if (setDirectionCarousel) setDirectionCarousel(index);
      else showDirection(index + 1);
    }));
    directionCards.forEach((card) => {
      const activate = () => {
        const index = Number(card.dataset.direction) - 1;
        if (setDirectionCarousel) setDirectionCarousel(index);
        else showDirection(card.dataset.direction);
      };
      card.addEventListener("click", event => { if (!event.target.closest("a")) activate(); });
      card.addEventListener("keydown", (event) => {
        if (!event.target.closest("a") && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); activate(); }
      });
    });

























    document.getElementById("footerYear").textContent = new Date().getFullYear();
    let languageTurn;



    function setLanguage(lang) {
      const dictionary = translations[lang] || translations.ro;
      const foundationTitles = {
        ro: "Optima Fide — fundație de binefacere în Republica Moldova",
        ru: "Optima Fide — благотворительный фонд в Республике Молдова",
        en: "Optima Fide — charitable foundation in the Republic of Moldova"
      };
      document.title = document.body.classList.contains("center-page") ? dictionary.reachCentre + " · Optima Fide" : foundationTitles[lang];
      const centerDescriptions = {"ro": "Centrul rezidențial Optima Fide din Goianul Nou. Programe de recuperare, sprijin pentru familie și prima consultație.", "ru": "Реабилитационный центр Optima Fide в Гоянул Ноу. Программы восстановления, поддержка семьи и первая консультация.", "en": "Optima Fide residential recovery centre in Goianul Nou. Explore recovery programmes, family support and the first consultation."};
      const description = document.body.classList.contains("center-page") ? centerDescriptions[lang] : dictionary.rh_intro;
      document.querySelector('meta[name="description"]').content = description;
      document.querySelector('meta[property="og:description"]').content = description;
      document.querySelector('meta[property="og:title"]').content = document.title;
      document.querySelector('meta[property="og:locale"]').content = {ro:"ro_MD",ru:"ru_MD",en:"en_US"}[lang];
      if (currentLang !== lang && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        languageTurn?.cancel();
        const sheet = document.querySelector(".language-turn");
        languageTurn = sheet.animate([
          { transform:"perspective(900px) rotateY(-76deg) scaleX(.5)", opacity:0 },
          { opacity:.65, offset:.28 },
          { transform:"perspective(900px) rotateY(0deg) scaleX(1)", opacity:0 }
        ], {duration:480, easing:"cubic-bezier(.22,.75,.25,1)" });
      }
      currentLang = lang;
      document.documentElement.lang = lang;
      translatable.forEach((node) => {
        const key = node.dataset.i18n;
        const value = dictionary[key];
        if (!value) return;
        if (value.includes("<") || value.includes("&")) {
          if (node.innerHTML !== value) node.innerHTML = value;
        } else if (node.textContent !== value) {
          node.textContent = value;
        }
      });
      translatableAlt.forEach((node) => {
        const key = node.dataset.i18nAlt;
        if (dictionary[key]) node.alt = dictionary[key];
      });
      translatableAriaLabel.forEach((node) => {
        const key = node.dataset.i18nAriaLabel;
        if (dictionary[key]) node.setAttribute("aria-label", dictionary[key]);
      });
      languageLinks.forEach((link) => link.classList.toggle("active", link.dataset.lang === lang));
      try { localStorage.setItem("optimaLang", lang); } catch {}
      document.dispatchEvent(new CustomEvent("route-language", {detail:dictionary}));
      showDirection(activeDirection, false);
      if (typeof refreshCarouselLabels === "function") refreshCarouselLabels();
      if (renderQiwiGuideStep) renderQiwiGuideStep();
    }

    languageLinks.forEach(link => {
      link.addEventListener("click", () => {
        const target = new URL(link.href);
        target.hash = location.hash;
        link.href = target.href;
      });
    });

    menuToggle.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      document.body.classList.toggle("menu-open", open);
      menuToggle.setAttribute("aria-expanded", String(open));
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        document.body.classList.remove("menu-open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });

    function refreshCarouselLabels() {
      document.querySelectorAll(".premium-carousel").forEach((carousel) => {
        carousel.querySelectorAll(".carousel-dot").forEach((dot, index) => {
          dot.setAttribute("aria-label", `${translations[currentLang].carouselSlide} ${index + 1}`);
        });
      });
      document.querySelectorAll("[data-gallery-carousel]").forEach((carousel) => {
        carousel.querySelectorAll(".gallery-carousel-dot").forEach((dot, index) => {
          dot.setAttribute("aria-label", `${translations[currentLang].carouselSlide} ${index + 1}`);
        });
      });
    }

    const center = document.getElementById("recovery-center");
    function openCenterAnchor(hash) {
      const target = document.getElementById(hash.slice(1));
      if (target && center.contains(target)) center.open = true;
    }
    document.addEventListener("click", event => {
      const link = event.target.closest("a[href^='#']");
      if (link) openCenterAnchor(link.hash);
    });
    window.addEventListener("hashchange", () => openCenterAnchor(location.hash));
    openCenterAnchor(location.hash);
    (function initActiveNavPill() {
      const navItems = Array.from(navLinks.querySelectorAll("a[href]")).filter((link) => !link.classList.contains("nav-secondary"));
      if (!navItems.length) return;

      const sections = navItems
        .map((link) => {
          const id = link.getAttribute("href");
          if (!id.startsWith("#") || id === "#") return null;
          const section = document.querySelector(id);
          return section ? { link, section } : null;
        })
        .filter(Boolean);

      const centreLink = document.body.classList.contains("center-page") && navLinks.querySelector('[data-i18n="rh_rehab"]');
      if (!sections.length && !centreLink) return;

      const pill = document.createElement("span");
      pill.className = "rh-nav-pill";
      navLinks.prepend(pill);
      function positionPill(link) {
        pill.style.width = link.offsetWidth + "px";
        pill.style.height = link.offsetHeight + "px";
        pill.style.transform = "translate(" + link.offsetLeft + "px," + link.offsetTop + "px)";
      }
      new ResizeObserver(() => positionPill(navLinks.querySelector(".is-active") || navItems[0])).observe(navLinks);
      const setActive = (activeLink) => {
        positionPill(activeLink);
        navItems.forEach((link) => {
          const active = link === activeLink;
          link.classList.toggle("is-active", active);
          if (active) link.setAttribute("aria-current", "page");
          else link.removeAttribute("aria-current");
        });
      };

      // While the page glides to a clicked section, sections passed on the way must not
      // pull the highlight back and forth. The click choice holds until scrolling ends.
      let lockedUntil = 0;
      let settleTimer = 0;
      const unlockSoon = () => {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => { lockedUntil = 0; }, 450);
      };
      navItems.forEach((link) => link.addEventListener("click", () => {
        lockedUntil = performance.now() + 4000;
        setActive(link);
      }));
      window.addEventListener("scroll", () => { if (lockedUntil) unlockSoon(); }, { passive: true });
      setActive(centreLink || sections[0].link);
      if (centreLink) return;

      // Follow the reading line: the section crossing the middle of the screen is
      // the current one. Works for tall and short sections alike, checked once per frame.
      let pendingTimer = 0;
      let frame = 0;
      const ordered = sections.slice().sort((x, y) =>
        x.section.compareDocumentPosition(y.section) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
      const follow = () => {
        frame = 0;
        if (lockedUntil && performance.now() < lockedUntil) return;
        const line = window.innerHeight * .5;
        let current = null;
        for (const item of ordered) {
          const box = item.section.getBoundingClientRect();
          if (box.height && box.top <= line) current = item;
        }
        if (!current) current = ordered[0];
        if (current.link.classList.contains("is-active")) { clearTimeout(pendingTimer); return; }
        clearTimeout(pendingTimer);
        pendingTimer = setTimeout(() => setActive(current.link), 80);
      };
      window.addEventListener("scroll", () => { if (!frame) frame = requestAnimationFrame(follow); }, { passive: true });
      window.addEventListener("resize", () => { if (!frame) frame = requestAnimationFrame(follow); });
    })();

    (function initPremiumCarousels() {
      const carousels = document.querySelectorAll("[data-carousel]");
      if (!carousels.length) return;

      carousels.forEach((carousel) => {
        const cards = Array.from(carousel.querySelectorAll(".carousel-card"));
        const prev = carousel.querySelector(".carousel-arrow--prev");
        const next = carousel.querySelector(".carousel-arrow--next");
        const dotsWrap = carousel.querySelector(".carousel-dots");
        const stage = carousel.querySelector(".carousel-stage");
        if (!cards.length) return;

        const normalize = (index) => (index + cards.length) % cards.length;
        const memberIndex = cards.findIndex(card => carousel.dataset.initialMember && card.dataset.member === carousel.dataset.initialMember);
        let activeIndex = memberIndex >= 0 ? memberIndex : normalize(Number(carousel.dataset.initialSlide) || 0);

        const dots = cards.map((_, index) => {
          const dot = document.createElement("button");
          dot.type = "button";
          dot.className = "carousel-dot";
          dot.setAttribute("aria-label", `${translations[currentLang].carouselSlide} ${index + 1}`);
          dot.addEventListener("click", () => {
            activeIndex = index;
            render();
          });
          dotsWrap?.appendChild(dot);
          return dot;
        });

        const moveBy = (delta) => {
          activeIndex = normalize(activeIndex + delta);
          render();
        };

        function render() {
          cards.forEach((card) => {
            card.classList.remove("is-active", "is-prev", "is-next", "is-far-prev", "is-far-next");
            card.setAttribute("aria-hidden", "true");
            card.inert = true;
          });

          cards[activeIndex]?.classList.add("is-active");
          cards[activeIndex]?.removeAttribute("aria-hidden");
          cards[activeIndex].inert = false;
          cards[normalize(activeIndex - 1)]?.classList.add("is-prev");
          cards[normalize(activeIndex + 1)]?.classList.add("is-next");

          if (cards.length > 3) {
            cards[normalize(activeIndex - 2)]?.classList.add("is-far-prev");
            cards[normalize(activeIndex + 2)]?.classList.add("is-far-next");
          }

          dots.forEach((dot, index) => {
            const active = index === activeIndex;
            dot.classList.toggle("is-active", active);
            dot.setAttribute("aria-current", active ? "true" : "false");
            // Thirty dots are too many: show those of the current section only.
            if (cards[index].dataset.group) dot.hidden = cards[index].dataset.group !== cards[activeIndex].dataset.group;
          });

          if (carousel.dataset.carousel === "directions") showDirection(activeIndex + 1, false);
        }

        if (carousel.dataset.carousel === "directions") {
          setDirectionCarousel = (index) => {
            activeIndex = normalize(index);
            render();
          };

          let pointerStartX = null;
          stage?.setAttribute("tabindex", "0");
          stage?.classList.add("is-live");
          stage?.addEventListener("keydown", (event) => {
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              moveBy(-1);
            }
            if (event.key === "ArrowRight") {
              event.preventDefault();
              moveBy(1);
            }
          });
          stage?.addEventListener("pointerdown", (event) => {
            if (!event.isPrimary) return;
            pointerStartX = event.clientX;
          });
          stage?.addEventListener("pointerup", (event) => {
            if (!event.isPrimary || pointerStartX === null) return;
            const distance = event.clientX - pointerStartX;
            pointerStartX = null;
            if (Math.abs(distance) < 42) return;
            moveBy(distance < 0 ? 1 : -1);
          });
          stage?.addEventListener("pointercancel", () => { pointerStartX = null; });
        }

        prev?.addEventListener("click", () => {
          moveBy(-1);
        });

        next?.addEventListener("click", () => {
          moveBy(1);
        });

        render();
      });
    })();

    function initGalleryCarousel() {
      const carousel = document.querySelector("[data-gallery-carousel]");
      if (!carousel) return;

      const slides = Array.from(carousel.querySelectorAll(".gallery-slide"));
      const prev = carousel.querySelector(".carousel-arrow--prev");
      const next = carousel.querySelector(".carousel-arrow--next");
      const stage = carousel.querySelector(".gallery-carousel-stage");
      const dotsWrap = carousel.querySelector(".gallery-carousel-dots");
      if (!slides.length || !stage) return;

      const normalize = (index) => (index + slides.length) % slides.length;
      let activeIndex = 0;
      let touchStartX = 0;
      let touchStartY = 0;

      const dots = slides.map((_, index) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "gallery-carousel-dot";
        dot.setAttribute("aria-label", `${translations[currentLang].carouselSlide} ${index + 1}`);
        dot.addEventListener("click", () => {
          activeIndex = index;
          render();
        });
        dotsWrap?.appendChild(dot);
        return dot;
      });

      function render() {
        slides.forEach((slide) => {
          slide.classList.remove("is-active", "is-prev", "is-next", "is-far-prev", "is-far-next");
          slide.setAttribute("aria-hidden", "true");
          slide.inert = true;
        });

        slides[activeIndex]?.classList.add("is-active");
        slides[activeIndex]?.removeAttribute("aria-hidden");
        slides[activeIndex].inert = false;
        slides[normalize(activeIndex - 1)]?.classList.add("is-prev");
        slides[normalize(activeIndex + 1)]?.classList.add("is-next");

        if (slides.length > 3) {
          slides[normalize(activeIndex - 2)]?.classList.add("is-far-prev");
          slides[normalize(activeIndex + 2)]?.classList.add("is-far-next");
        }

        dots.forEach((dot, index) => {
          const active = index === activeIndex;
          dot.classList.toggle("is-active", active);
          dot.setAttribute("aria-current", active ? "true" : "false");
        });
      }

      const goPrev = () => {
        activeIndex = normalize(activeIndex - 1);
        render();
      };

      const goNext = () => {
        activeIndex = normalize(activeIndex + 1);
        render();
      };

      prev?.addEventListener("click", goPrev);
      next?.addEventListener("click", goNext);

      stage.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          goPrev();
        }
        if (event.key === "ArrowRight") {
          event.preventDefault();
          goNext();
        }
      });

      stage.addEventListener("touchstart", (event) => {
        const touch = event.changedTouches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
      }, { passive: true });

      stage.addEventListener("touchend", (event) => {
        const touch = event.changedTouches[0];
        const deltaX = touch.clientX - touchStartX;
        const deltaY = touch.clientY - touchStartY;
        if (Math.abs(deltaX) < 42 || Math.abs(deltaX) < Math.abs(deltaY) * 1.15) return;
        if (deltaX < 0) goNext();
        else goPrev();
      }, { passive: true });

      render();
    }


    const galleryRoot = document.querySelector("[data-gallery-carousel]");
    if (galleryRoot) {
      let ready = false;
      const prepareGallery = () => {
        if (ready) return;
        ready = true;
        initGalleryCarousel();
      };
      galleryRoot.addEventListener("focusin", prepareGallery, {once:true});
      if (!("IntersectionObserver" in window) || location.hash) prepareGallery();
      else {
        const observer = new IntersectionObserver(entries => {
          if (entries.some(entry => entry.isIntersecting)) {prepareGallery(); observer.disconnect();}
        }, {rootMargin:"600px"});
        observer.observe(galleryRoot);
      }
    }
    let lightboxTrigger;
    document.querySelectorAll("[data-lightbox]").forEach((button) => {
      button.addEventListener("click", () => {
        lightboxTrigger = button;
        lightboxImage.src = button.dataset.lightbox;
        lightboxImage.alt = button.querySelector("img")?.alt || "";
        lightbox.classList.add("open");
        lightboxClose.focus();
      });
    });
    function closeLightbox() {
      if (!lightbox.classList.contains("open")) return;
      lightbox.classList.remove("open");
      lightboxTrigger?.focus({preventScroll:true});
      lightboxImage.removeAttribute("src");
    }
    lightbox.addEventListener("keydown", event => {
      if (event.key === "Tab") { event.preventDefault(); lightboxClose.focus(); }
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && navLinks.classList.contains("open")) {
        menuToggle.click();
        menuToggle.focus();
      }
    });
    lightboxClose.addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", (event) => { if (event.target === lightbox) closeLightbox(); });
    document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeLightbox(); });

    function enableCurrencyTabs() {
      const panels = [...document.querySelectorAll("#donatii details")];
      if (panels.length !== 3) return;
      const tabs = document.createElement("div");
      tabs.className = "currency-tabs";
      tabs.setAttribute("role","tablist");
      tabs.setAttribute("aria-label", {ru:"Валюта",ro:"Monedă",en:"Currency"}[currentLang]);
      panels[0].before(tabs);
      function select(index) {
        panels.forEach((panel,i) => {
          panel.hidden = i !== index;
          panel.open = i === index;
          tabs.children[i].tabIndex = i === index ? 0 : -1;
          tabs.children[i].setAttribute("aria-selected",String(i === index));
        });
      }
      panels.forEach((panel,i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = ["MDL","EUR","USD"][i];
        button.id = "currency-tab-" + i;
        button.setAttribute("role","tab");
        if (!panel.id) panel.id = "currency-panel-" + i;
        button.setAttribute("aria-controls",panel.id);
        const content = panel.querySelector("[data-bank-copy]").parentElement;
        content.id = panel.id + "-details";
        button.setAttribute("aria-controls",content.id);
        content.setAttribute("role","tabpanel");
        content.setAttribute("aria-labelledby",button.id);
        panel.querySelector("summary").hidden = true;
        button.addEventListener("click",()=>select(i));
        button.addEventListener("keydown",event => {
          const destinations = {Home:0,End:2,ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3};
          if (!(event.key in destinations)) return;
          event.preventDefault();
          const next = destinations[event.key];
          select(next); tabs.children[next].focus();
        });
        tabs.append(button);
      });
      select(0);
    }
    enableCurrencyTabs();
    document.querySelectorAll("[data-bank-copy]").forEach(button => {
      button.addEventListener("click", async () => {
        const panel = button.closest("details");
        const rows = [...panel.querySelectorAll(".bank-row")].map(row =>
          [...row.children].map(cell => cell.textContent.trim()).join(": "));
        const status = panel.querySelector("output");
        try {
          await navigator.clipboard.writeText([panel.querySelector("summary span").textContent, ...rows].join("\n"));
          status.textContent = translations[currentLang].copied;
          status.classList.add("copy-confirmed");
        } catch { status.textContent = translations[currentLang].rhCopyManual; }
      });
    });

    function buildMessage(prefix, form) {
      const data = new FormData(form);
      return `${prefix}%0A${[...data.entries()].map(([k, v]) => `${k}: ${v}`).join("%0A")}`;
    }

    const liveForms = location.hostname === "optimafide.pages.dev";
    const previewNote = {ro:"Previzualizare: formular verificat. Mesajul nu a fost trimis.",ru:"Предпросмотр: форма проверена. Сообщение не отправлено.",en:"Preview: form checked. Your message was not sent."}[currentLang];
    async function sendTelegramRequest(payload) {
      if (document.documentElement.dataset.formsEnabled !== "true") throw new Error("Submissions closed");
      if (!liveForms) return;

      const response = await fetch(TELEGRAM_WORKER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          lang: currentLang,
          page: window.location.pathname,

          createdAt: new Date().toISOString()
        })
      });
      const result = await response.json().catch(() => ({ ok: false }));
      if (!response.ok || !result.ok) throw new Error(result.error || "Request failed");
      return result;
    }

    const contactForm = document.getElementById("contactForm");
    const formNote = document.getElementById("formNote");
    contactForm?.addEventListener("invalid", () => { formNote.textContent = translations[currentLang].reachInvalid; }, true);
    contactForm?.addEventListener("input", () => { formNote.textContent = ""; });
    contactForm?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = contactForm.querySelector('button[type="submit"]');
      if (button.disabled) return;
      const data = new FormData(contactForm);
      button.disabled = true;
      button.textContent = translations[currentLang].telegramFormSending;
      formNote.textContent = "";
      try {
        await sendTelegramRequest({
          consent: data.get("consent") === "on",
          consentVersion: document.documentElement.dataset.consentVersion,
          name: String(data.get("name") || "").trim(),
          contact: String(data.get("phone") || "").trim(),
          message: translations[currentLang][data.get("topic")] + ": " + (String(data.get("message") || "").trim() || translations[currentLang].formDefaultMessage),
          website: ""
        });
        formNote.textContent = liveForms ? translations[currentLang].formSuccess : previewNote;
        contactForm.reset();
      } catch {
        formNote.innerHTML = translations[currentLang].telegramFormError;
      } finally {
        button.disabled = false;
        button.textContent = translations[currentLang].formSubmit;
      }
    });

    document.querySelectorAll("[data-copy-first-message]").forEach((button) => {
      button.addEventListener("click", async () => {
        const dictionary = translations[currentLang] || translations.ro;
        const message = dictionary.contactMessageQuote || translations.ro.contactMessageQuote;
        const copyLabel = dictionary.contactMessageCopyButton || translations.ro.contactMessageCopyButton;
        const copiedLabel = dictionary.contactMessageCopiedButton || translations.ro.contactMessageCopiedButton;

        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(message);
          } else {
            const selection = window.getSelection();
            const quote = button.closest(".contact-help-card")?.querySelector(".contact-message-example");
            if (quote && selection) {
              const range = document.createRange();
              range.selectNodeContents(quote);
              selection.removeAllRanges();
              selection.addRange(range);
            }
          }
          button.textContent = copiedLabel;
          window.setTimeout(() => {
            button.textContent = copyLabel;
          }, 2000);
        } catch {
          button.textContent = copyLabel;
        }
      });
    });

    const contactModal = document.getElementById("contactModal");
    const contactModalClose = document.getElementById("contactModalClose");
    const contactModalCopy = document.getElementById("contactModalCopy");
    const contactModalStatus = document.getElementById("contactModalStatus");
    let contactModalTrigger = null;

    function getContactModalFocusable() {
      return [...contactModal.querySelectorAll('a[href], button:not([disabled])')];
    }

    function openContactModal(trigger) {
      contactModalTrigger = trigger;
      contactModal.classList.add("open");
      contactModal.setAttribute("aria-hidden", "false");
      document.body.classList.add("contact-modal-open");
      contactModalStatus.textContent = "";
      contactModalClose.focus();
    }

    function closeContactModal() {
      if (!contactModal.classList.contains("open")) return;
      contactModal.classList.remove("open");
      contactModal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("contact-modal-open");
      contactModalStatus.textContent = "";
      contactModalTrigger?.focus();
    }

    document.querySelectorAll("[data-contact-modal]").forEach((trigger) => {
      trigger.addEventListener("click", (event) => {
        event.preventDefault();
        openContactModal(trigger);
      });
    });
    contactModalClose.addEventListener("click", closeContactModal);
    contactModal.addEventListener("click", (event) => { if (event.target === contactModal) closeContactModal(); });
    contactModalCopy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText("+37379002064");
        contactModalStatus.textContent = translations[currentLang].contactModalCopied;
      } catch {
        contactModalStatus.textContent = "+37379002064";
      }
    });
    contactModal.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;
      const focusable = getContactModalFocusable();
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeContactModal(); });

    (function initQiwiGuide() {
      const modal = document.getElementById("qiwiGuideModal");
      if (!modal) return;

      const openButtons = document.querySelectorAll("[data-open-qiwi-guide]");
      const closeButtons = modal.querySelectorAll("[data-close-qiwi-guide]");
      const prevButton = modal.querySelector("[data-qiwi-prev]");
      const nextButton = modal.querySelector("[data-qiwi-next]");
      const image = document.getElementById("qiwiGuideImage");
      const number = document.getElementById("qiwiGuideNumber");
      const title = document.getElementById("qiwiGuideStepTitle");
      const text = document.getElementById("qiwiGuideStepText");
      const progress = document.getElementById("qiwiGuideProgress");
      let currentStep = 0;
      let lastFocusedElement = null;
      let renderStepTimer = null;

      function t(key) {
        return (translations[currentLang] && translations[currentLang][key]) || translations.ro[key] || key;
      }

      function renderProgress() {
        progress.innerHTML = "";
        qiwiGuideSteps.forEach((_, index) => {
          const dot = document.createElement("button");
          dot.type = "button";
          dot.className = index === currentStep ? "is-active" : "";
          dot.setAttribute("aria-label", `${t("qiwiGuideStepLabel")} ${index + 1}`);
          dot.addEventListener("click", () => {
            currentStep = index;
            renderStep();
          });
          progress.appendChild(dot);
        });
      }

      function renderStep() {
        const lang = translations[currentLang] ? currentLang : "ro";
        const stepIndex = currentStep;
        const step = qiwiGuideSteps[currentStep];
        const applyStep = () => {
          image.onload = () => {
            image.style.opacity = "1";
            image.style.transform = "scale(1)";
          };
          image.src = step.image;
          image.alt = step.alt[lang] || step.alt.ro;
          number.textContent = String(stepIndex + 1).padStart(2, "0");
          title.textContent = step.title[lang] || step.title.ro;
          text.textContent = step.text[lang] || step.text.ro;
          if (image.complete) {
            window.requestAnimationFrame(() => {
              image.style.opacity = "1";
              image.style.transform = "scale(1)";
            });
          }
        };
        window.clearTimeout(renderStepTimer);
        if (prefersReducedMotion) {
          applyStep();
        } else {
          image.style.opacity = "0";
          image.style.transform = "scale(.985)";
          renderStepTimer = window.setTimeout(applyStep, 120);
        }
        prevButton.disabled = currentStep === 0;
        nextButton.textContent = currentStep === qiwiGuideSteps.length - 1 ? t("qiwiGuideClose") : t("qiwiGuideNext");
        renderProgress();
      }

      renderQiwiGuideStep = renderStep;

      function openModal() {
        lastFocusedElement = document.activeElement;
        currentStep = 0;
        renderStep();
        modal.classList.add("is-open");
        modal.setAttribute("aria-hidden", "false");
        document.body.classList.add("qiwi-guide-open");
        nextButton.focus();
      }

      function closeModal() {
        modal.classList.remove("is-open");
        modal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("qiwi-guide-open");
        if (lastFocusedElement && typeof lastFocusedElement.focus === "function") lastFocusedElement.focus();
      }

      openButtons.forEach((button) => button.addEventListener("click", openModal));
      closeButtons.forEach((button) => button.addEventListener("click", closeModal));
      prevButton.addEventListener("click", () => {
        if (currentStep > 0) {
          currentStep -= 1;
          renderStep();
        }
      });
      nextButton.addEventListener("click", () => {
        if (currentStep < qiwiGuideSteps.length - 1) {
          currentStep += 1;
          renderStep();
        } else {
          closeModal();
        }
      });
      document.addEventListener("keydown", (event) => {
        if (!modal.classList.contains("is-open")) return;
        if (event.key === "Escape") closeModal();
        if (event.key === "ArrowRight" && currentStep < qiwiGuideSteps.length - 1) {
          currentStep += 1;
          renderStep();
        }
        if (event.key === "ArrowLeft" && currentStep > 0) {
          currentStep -= 1;
          renderStep();
        }
      });
    })();

    const revealItems = document.querySelectorAll(
      "[data-reveal], .rh-project-entry, .rh-give-method, .reach-info article, main section[id] h2"
    );
    if (prefersReducedMotion) {
      revealItems.forEach((item) => item.classList.add("visible"));
    } else if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        const siblingOrder = new Map();
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            // Only stagger siblings that actually enter together, including after filtering.
            const parent = entry.target.parentElement;
            const order = siblingOrder.get(parent) || 0;
            siblingOrder.set(parent, Math.min(order + 1, 3));
            entry.target.style.setProperty("--hope-delay", (order * 65) + "ms");
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: .14, rootMargin: "0px 0px -8% 0px" });
      revealItems.forEach((item) => observer.observe(item));
    } else {
      revealItems.forEach((item) => item.classList.add("visible"));
    }

    (function initCountUp() {
      const counters = document.querySelectorAll(".count-up");
      if (!counters.length) return;

      const formatNumber = (value, format) => {
        const rounded = Math.round(value).toString();
        const separator = format === "impact" && document.documentElement.lang === "en" ? "," : " ";
        return format === "space" || format === "impact"
          ? rounded.replace(/\B(?=(\d{3})+(?!\d))/g, separator)
          : rounded;
      };

      const animateCounter = (counter) => {
        if (counter.dataset.counted === "true") return;
        counter.dataset.counted = "true";
        const target = Number(counter.dataset.countTo || 0);
        const suffix = counter.dataset.countSuffix || "";
        const format = counter.dataset.countFormat || "";
        const finalValue = formatNumber(target, format) + suffix;
        if (!target || prefersReducedMotion) {
          counter.textContent = finalValue;
          return;
        }
        const duration = 1200;
        const start = performance.now();

        const tick = (now) => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          counter.textContent = formatNumber(target * eased, format) + suffix;
          if (progress < 1) {
            window.requestAnimationFrame(tick);
          } else {
            counter.textContent = finalValue;
          }
        };

        window.requestAnimationFrame(tick);
      };

      const impactSection = document.querySelector("[data-impact-animation]");
      const impactCounters = impactSection
        ? Array.from(impactSection.querySelectorAll(".count-up"))
        : [];
      const standardCounters = Array.from(counters).filter((counter) => !impactCounters.includes(counter));
      const revealImpact = () => {
        if (!impactSection) return;
        impactSection.classList.add("is-impact-visible");
        impactCounters.forEach(animateCounter);
      };

      if (prefersReducedMotion) {
        revealImpact();
        standardCounters.forEach(animateCounter);
        return;
      }

      if (impactSection && "IntersectionObserver" in window) {
        const impactObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            revealImpact();
            impactObserver.unobserve(entry.target);
          });
        }, { threshold: .25 });
        impactObserver.observe(impactSection);
      } else {
        revealImpact();
      }

      if (!("IntersectionObserver" in window)) {
        standardCounters.forEach(animateCounter);
        return;
      }

      const counterObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          counterObserver.unobserve(entry.target);
        });
      }, { threshold: .5 });

      standardCounters.forEach((counter) => counterObserver.observe(counter));
    })();

    function openActivity() {
      const match = /^#activity-([1-9]|[12]\d|30)$/.exec(location.hash);
      if (!match) return;
      setDirectionCarousel?.(Number(match[1]) - 1);
      document.querySelectorAll("#directions .directions-carousel, #directions .carousel-stage").forEach(box => { box.scrollLeft = 0; });
      document.querySelector(".of-area-tabs").scrollIntoView({block:"start"});
    }
    window.addEventListener("hashchange", openActivity);
    // The server-rendered page already contains the selected language.
    document.dispatchEvent(new CustomEvent("route-language", {detail:translations[currentLang]}));
    showDirection(activeDirection,false);
    refreshCarouselLabels();
    document.querySelectorAll('a[href^="center.html"], .center-page a[href^="./"]').forEach(link => {
      link.addEventListener("click", () => { const url = new URL(link.href); url.searchParams.set("lang", currentLang); link.href = url.href; });
    });
    const signature = document.querySelector(".signature-lock");
    signature.querySelector('[lang="' + currentLang + '"]')?.classList.add("active-intro");
    signature.classList.add("intro");
    setTimeout(() => signature.classList.remove("intro"), 2600);
    openActivity();

const projectFilters = document.getElementById("projectFilters");
const filterNames = ["area", "status", "year"];
function restoreProjectFilters() {
  if (!projectFilters || projectFilters.hidden) return;
  const params = new URLSearchParams(location.search);
  for (const name of filterNames) projectFilters.elements[name].value = params.get(name) || "";
  const entries = document.querySelectorAll(".rh-project-entry");
  let count = 0;
  for (const entry of entries) {
    entry.hidden = filterNames.some(name => projectFilters.elements[name].value &&
      entry.dataset[name] !== projectFilters.elements[name].value);
    if (!entry.hidden) count++;
  }
  document.getElementById("projectCount").textContent = count;
  document.getElementById("emptyProjects").hidden = count > 0;
}
function saveProjectFilters() {
  const url = new URL(location.href);
  for (const name of filterNames) {
    const value = projectFilters.elements[name].value;
    if (value) url.searchParams.set(name, value);
    else url.searchParams.delete(name);
  }
  history.pushState(null, "", url);
  restoreProjectFilters();
}
projectFilters?.addEventListener("change", saveProjectFilters);
projectFilters?.addEventListener("submit", event => event.preventDefault());
projectFilters?.addEventListener("reset", () => setTimeout(saveProjectFilters, 0));
window.addEventListener("popstate", restoreProjectFilters);
restoreProjectFilters();

function openGalleryStory() {
  if (location.hash !== "#education-visit") return;
  const slide = document.getElementById("education-visit");
  const gallery = slide.closest("[data-gallery-carousel]");
  const index = Array.from(gallery.querySelectorAll(".gallery-slide")).indexOf(slide);
  galleryRoot?.dispatchEvent(new Event("focusin"));
  gallery.querySelectorAll(".gallery-carousel-dot")[index]?.click();
  gallery.scrollIntoView({block:"center"});
}
window.addEventListener("hashchange", openGalleryStory);
openGalleryStory();

document.querySelectorAll("[data-start]").forEach(button => {
  button.addEventListener("click", () => {
    const message = document.getElementById("message");
    const template = translations[currentLang][button.dataset.start + "Text"];
    if (!message.value.includes(template)) message.value += (message.value.trim() ? "\n" : "") + template;
    message.focus();
  });
});
document.getElementById("copyCard").addEventListener("click", async event => {
  const status = event.currentTarget.nextElementSibling;
  try {
    const contacts = [...document.querySelectorAll(".reach-directory a[href^='tel:'], .reach-directory a[href^='mailto:']")];
    await navigator.clipboard.writeText(contacts.map(link => link.textContent.trim()).join("\n"));
    status.textContent = translations[currentLang].copied;
  } catch { status.textContent = translations[currentLang].rhCopyManual; }
});
document.querySelectorAll("[data-reading]").forEach(button => {
  const key = "quiet-" + button.dataset.reading;
  try { if (localStorage.getItem(key) === "true") {document.documentElement.classList.add(key); button.setAttribute("aria-pressed","true");} } catch {}
  button.addEventListener("click", () => {
    const active = document.documentElement.classList.toggle(key);
    try { localStorage.setItem(key,String(active)); } catch {}
    button.setAttribute("aria-pressed", String(active));
  });
});
