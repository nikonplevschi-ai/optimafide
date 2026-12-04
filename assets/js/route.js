(() => {
  const toggle = document.querySelector("#routeToggle");
  const canvas = document.querySelector("#routeCanvas");
  const google = document.querySelector("#routeGoogle");
  const status = document.querySelector("#routeStatus");
  let dictionary, map, loading;
  document.addEventListener("route-language", event => { dictionary = event.detail; });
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
  function ready() {
    loading ||= initialize().catch(error => {
      loading=null;
      status.textContent="Google Maps · Waze";
      throw error;
    });
    return loading;
  }
  toggle.addEventListener("click", async () => {
    try { await ready(); map.togglePlayback(); } catch {}
  });
  if ("IntersectionObserver" in window) {
    const observer=new IntersectionObserver(entries=>{
      if (entries.some(entry=>entry.isIntersecting)) {
        observer.disconnect();
        ready().catch(()=>{});
      }
    }, {rootMargin:"150px"});
    observer.observe(canvas);
  } else ready().catch(()=>{});
  document.querySelector("#routeLocate").addEventListener("click",() => {
    const failed = () => { status.textContent = dictionary.routeDenied; };
    if (!navigator.geolocation) return failed();
    navigator.geolocation.getCurrentPosition(({coords}) => {
      const url = new URL(google.href); url.searchParams.set("origin",coords.latitude+","+coords.longitude);
      location.assign(url.href);
    },failed,{timeout:10000});
  });
})();
