(function () {
  function initRecoveryTree() {
    const section = document.querySelector(".recovery-tree-section");
    if (!section) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const showTree = () => {
      section.classList.add("is-visible");
    };

    if (reduceMotion || !("IntersectionObserver" in window)) {
      showTree();
      return;
    }

    section.classList.add("is-ready");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        showTree();
        observer.unobserve(section);
      });
    }, {
      threshold: 0.08,
      rootMargin: "0px 0px -10% 0px"
    });

    observer.observe(section);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initRecoveryTree, { once: true });
  } else {
    initRecoveryTree();
  }
})();
