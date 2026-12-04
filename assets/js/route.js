(() => {
  const toggle = document.querySelector("#routeToggle");
  const canvas = document.querySelector("#routeCanvas");
  const google = document.querySelector("#routeGoogle");
  const status = document.querySelector("#routeStatus");
  let dictionary, map, startMarker, loading;
  function labels() {
    if (!dictionary) return;
    toggle.firstElementChild.textContent = canvas.hidden ? dictionary.routeOpen : dictionary.routeClose;
    startMarker?.setPopupContent(dictionary.routeStart);
    for (const [selector, label] of [["in",dictionary.routeZoomIn],["out",dictionary.routeZoomOut]]) {
      const control = canvas.querySelector(".leaflet-control-zoom-" + selector);
      if (control) { control.title = label; control.setAttribute("aria-label",label); }
    }
  }
  document.addEventListener("route-language", event => { dictionary = event.detail; labels(); });
  async function initialize() {
    if (!window.L) {
      const css = document.createElement("link");
      css.rel = "stylesheet"; css.href = "/assets/vendor/leaflet/leaflet.css"; document.head.append(css);
      await new Promise((resolve,reject) => {
        const script = document.createElement("script");
        script.onload = resolve; script.onerror = reject; script.src = "/assets/vendor/leaflet/leaflet.js"; document.head.append(script);
      });
    }
    const response = await fetch("/assets/js/chisinau-route.json");
    if (!response.ok) throw Error("route");
    const points = await response.json();
    const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    map = L.map(canvas,{scrollWheelZoom:false,zoomAnimation:motion,fadeAnimation:motion,dragging:!matchMedia("(pointer:coarse)").matches});
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
    const line = L.polyline(points,{color:"#087e68",weight:5}).addTo(map);
    startMarker = L.circleMarker(points[0],{radius:6,color:"#142f51",fillOpacity:1}).addTo(map).bindPopup(dictionary.routeStart);
    L.marker([47.1198136,28.8964502],{title:"Optima Fide Fond",icon:L.divIcon({className:"route-marker",html:'<img src="/assets/icons/foundation-logo.webp" alt="">',iconSize:[38,38],iconAnchor:[19,19]})}).addTo(map).bindPopup("Optima Fide Fond");
    map.fitBounds(line.getBounds(),{padding:[24,24]});
    if (motion && line.getElement()?.animate) {
      const path = line.getElement(), length = path.getTotalLength();
      path.animate([{strokeDasharray:length,strokeDashoffset:length},{strokeDasharray:length,strokeDashoffset:0}],{duration:850});
    }
    labels();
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
    if (canvas.hidden) return;
    try { loading ||= initialize(); await loading; map.invalidateSize(); }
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
