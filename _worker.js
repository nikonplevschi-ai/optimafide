export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const lang = url.searchParams.get("lang");
    if (["ru", "en", "ro"].includes(lang) && ["/", "/center", "/center/", "/center.html"].includes(url.pathname)) {
      const center = url.pathname !== "/";
      url.pathname = "/" + (lang === "ro" ? "" : lang + "/") + (center ? "center/" : "");
      url.searchParams.delete("lang");
      return Response.redirect(url.href, 301);
    }
    return env.ASSETS.fetch(request);
  }
};
