let language;
try { language = localStorage.getItem("optimaLang"); } catch {}
if (!["ro","ru","en"].includes(language)) language = navigator.language.split("-")[0];
location.replace(["en","ru"].includes(language) ? "/" + language + "/" : "/");
