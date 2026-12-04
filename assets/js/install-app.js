(() => {
  if (!("serviceWorker" in navigator)) return;
  const lang = document.documentElement.lang;
  const words = {
    ro: ["Instalează aplicația", "În Safari, deschideți meniul Partajare și alegeți Adăugați la ecranul principal.", "În meniul browserului, căutați opțiunea de instalare sau de adăugare la ecranul principal ori în Dock."],
    ru: ["Установить приложение", "В Safari откройте меню «Поделиться» и выберите «На экран Домой».", "В меню браузера найдите команду установки, добавления на главный экран или в Dock."],
    en: ["Install app", "In Safari, open Share and choose Add to Home Screen.", "Look in your browser menu for Install, Add to Home Screen or Add to Dock."]
  }[lang];
  const standalone = matchMedia("(display-mode: standalone)");
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let offer, installed = false;
  const items = [];
  function refresh() {
    for (const item of items) item.hidden = installed || standalone.matches || navigator.standalone === true;
  }
  for (const host of document.querySelectorAll(".quiet-footer, #navLinks")) {
    const item = document.createElement("div");
    item.className = "app-install";
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = words[0];
    const hint = document.createElement("p");
    hint.setAttribute("role","status");
    button.onclick = async () => {
      if (offer) {
        const current = offer;
        offer = null;
        try { await current.prompt(); await current.userChoice; return; } catch {}
      }
      hint.textContent = words[ios ? 1 : 2];
    };
    item.append(button,hint);
    host.append(item);
    items.push(item);
  }
  refresh();
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); offer = e; });
  window.addEventListener("appinstalled", () => { installed = true; refresh(); });
  standalone.addEventListener("change", refresh);
  navigator.serviceWorker.register("/sw.js", {updateViaCache:"none"}).catch(() => {
    for (const item of items) item.hidden = true;
  });
})();
