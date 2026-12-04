try { localStorage.setItem("optimaLang", document.documentElement.lang); } catch {}
window.addEventListener("online", () => location.reload(), {once:true});
