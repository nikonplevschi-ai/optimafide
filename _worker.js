export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const legacy = /^\/(?:(ru|en)\/)?center\.html$/.exec(url.pathname);
    const lang = url.searchParams.get("lang");
    const validLang = ["ro", "ru", "en"].includes(lang);
    if (legacy || (validLang && ["/", "/center", "/center/"].includes(url.pathname))) {
      const target = validLang ? lang : legacy[1] || "ro";
      const center = Boolean(legacy) || url.pathname !== "/";
      url.pathname = "/" + (target === "ro" ? "" : target + "/") + (center ? "center/" : "");
      if (validLang) url.searchParams.delete("lang");
      return Response.redirect(url.href, 301);
    }
    return env.ASSETS.fetch(request);
  }
};
