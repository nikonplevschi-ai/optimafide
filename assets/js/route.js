(() => {
  const toggle = document.querySelector("#routeToggle");
  const canvas = document.querySelector("#routeCanvas");
  const google = document.querySelector("#routeGoogle");
  const status = document.querySelector("#routeStatus");
  let dictionary, map, loading;
  function labels() {
    if (!dictionary) return;
    toggle.firstElementChild.textContent = canvas.hidden ? dictionary.routeOpen : dictionary.routeClose;

  }
  document.addEventListener("route-language", event => { dictionary = event.detail; labels(); });
  async function initialize() {
    if (!window.mountRoute) {
      await new Promise((resolve,reject) => {
        const script=document.createElement("script");
        script.onload=resolve; script.onerror=reject;
        script.src="/assets/js/route-navigation.js"; document.head.append(script);
      });
    }
    map=await mountRoute(canvas,google,toggle);
  }
  document.querySelector("#routeCopy").addEventListener("click", async () => {
    const address = document.querySelector('[data-i18n="addressText"]').textContent;
    try {
      await navigator.clipboard.writeText(address);
      status.textContent = dictionary.copied;
    } catch { status.textContent = address; }
  });
  toggle.addEventListener("click",async () => {
    canvas.hidden = !canvas.hidden;
    toggle.setAttribute("aria-expanded",String(!canvas.hidden)); labels();
    if (canvas.hidden) { map?.hide(); return; }
    try { loading ||= initialize(); await loading; if (canvas.hidden) map.hide(); else map.show(); }
    catch { loading = null; canvas.hidden = true; toggle.setAttribute("aria-expanded","false"); labels(); status.textContent = "Google Maps · Waze"; }
  });
  document.querySelector("#routeLocate").addEventListener("click",() => {
    const failed = () => { status.textContent = dictionary.routeDenied; };
    if (!navigator.geolocation) return failed();
    navigator.geolocation.getCurrentPosition(({coords}) => {
      const url = new URL(google.href); url.searchParams.set("origin",coords.latitude+","+coords.longitude);
      location.assign(url.href);
    },failed,{timeout:10000});
  });
})();
