// Personal account page. The password never leaves the browser: only a key stretched from it is sent.
(() => {
  const root = document.getElementById("account");
  if (!root) return;
  const lang = document.documentElement.lang;
  const text = {
    ru: {
      hello: "Здравствуйте", wrong: "Код или пароль не подходят. Проверьте их и попробуйте ещё раз.",
      wrongKey: "Код или ключ восстановления не подходят. Проверьте их по карточке.", wrongPassword: "Пароль не подходит.",
      later: "Слишком много попыток. Подождите немного и попробуйте снова.", failed: "Не получилось связаться с кабинетом. Попробуйте ещё раз.",
      short: "Пароль должен быть не короче 10 символов.", agree: "Отметьте, что вам есть 16 лет и вы прочитали о хранении данных.",
      code: "Личный код выглядит так: OF-XXXX-XXXX.", key: "В ключе восстановления 20 букв и цифр.", password: "Введите пароль.",
      signedOut: "Вход закончился. Войдите ещё раз.", saved: "Сохранено.", copied: "Код скопирован.", notCopied: "Не удалось скопировать. Выделите код и скопируйте его вручную.",
      cardCode: "Личный код", cardKey: "Ключ восстановления", cardNote: "Никому не передавайте эту карточку. Пароль на ней не записан.", card: "optima-fide-kod", data: "optima-fide-moi-dannye"
    },
    ro: {
      hello: "Bună ziua", wrong: "Codul sau parola nu se potrivesc. Verificați-le și încercați din nou.",
      wrongKey: "Codul sau cheia de recuperare nu se potrivesc. Verificați-le pe card.", wrongPassword: "Parola nu se potrivește.",
      later: "Prea multe încercări. Așteptați puțin și încercați din nou.", failed: "Nu am putut deschide contul. Încercați din nou.",
      short: "Parola trebuie să aibă cel puțin 10 caractere.", agree: "Bifați că aveți 16 ani împliniți și că ați citit cum sunt păstrate datele.",
      code: "Codul personal arată așa: OF-XXXX-XXXX.", key: "Cheia de recuperare are 20 de litere și cifre.", password: "Introduceți parola.",
      signedOut: "Sesiunea s-a încheiat. Intrați din nou.", saved: "Salvat.", copied: "Codul a fost copiat.", notCopied: "Nu am putut copia. Selectați codul și copiați-l manual.",
      cardCode: "Cod personal", cardKey: "Cheie de recuperare", cardNote: "Nu dați nimănui acest card. Parola nu este scrisă pe el.", card: "optima-fide-cod", data: "optima-fide-datele-mele"
    },
    en: {
      hello: "Hello", wrong: "The code or password does not match. Please check them and try again.",
      wrongKey: "The code or recovery key does not match. Please check them against your card.", wrongPassword: "The password does not match.",
      later: "Too many tries. Please wait a little and try again.", failed: "We could not reach your account. Please try again.",
      short: "The password needs at least 10 characters.", agree: "Please confirm that you are 16 or older and have read how data is kept.",
      code: "A personal code looks like this: OF-XXXX-XXXX.", key: "The recovery key has 20 letters and digits.", password: "Enter your password.",
      signedOut: "You have been signed out. Please sign in again.", saved: "Saved.", copied: "Code copied.", notCopied: "Copying did not work. Please select the code and copy it by hand.",
      cardCode: "Personal code", cardKey: "Recovery key", cardNote: "Do not give this card to anyone. Your password is not on it.", card: "optima-fide-code", data: "optima-fide-my-data"
    }
  }[lang];

  const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  const CYRILLIC = {А:"A",В:"B",Е:"E",К:"K",М:"M",Н:"H",О:"O",Р:"P",С:"C",Т:"T",У:"Y",Х:"X"};
  const views = [...root.querySelectorAll("[data-view]")];
  let account = null, recovery = "", busy = false;

  const make = length => Array.from(crypto.getRandomValues(new Uint8Array(length)), byte => ALPHABET[byte & 31]).join("");
  const group = value => value.match(/.{1,4}/g).join("-");
  const printed = code => "OF-" + group(code);

  // Accepts what people really type: small letters, spaces, Cyrillic look-alikes, O for 0 and I or L for 1.
  function plain(value, length) {
    let clean = value.toUpperCase().replace(/ОФ(?=[\s-])/, "OF").replace(/[АВЕКМНОРСТУХ]/g, letter => CYRILLIC[letter]).replace(/[^0-9A-Z]/g, "");
    if (clean.length === length + 2 && /^[O0]F/.test(clean)) clean = clean.slice(2);
    clean = clean.replaceAll("O", "0").replace(/[IL]/g, "1");
    return clean.length === length && [...clean].every(letter => ALPHABET.includes(letter)) ? clean : null;
  }

  async function stretch(password, code) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", encoder.encode(password.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",iterations:600000,salt:encoder.encode("optima-fide-account-1:" + code)}, key, 256);
    return btoa(String.fromCharCode(...new Uint8Array(bits))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  }

  async function ask(action, data) {
    let response, answer;
    try {
      response = await fetch("/api/account/" + action, data === undefined ? {cache:"no-store"} :
        {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
      answer = await response.json();
    } catch { throw new Error("failed"); }
    if (!response.ok) throw new Error(answer.error || "failed");
    account = answer.account;
  }

  function show(name, focus = true) {
    for (const view of views) view.hidden = view.dataset.view !== name;
    for (const tab of root.querySelectorAll(".ac-tabs [data-go]")) tab.setAttribute("aria-pressed", String(tab.dataset.go === name));
    for (const message of root.querySelectorAll(".ac-message")) message.hidden = true;
    if (account) {
      for (const out of root.querySelectorAll("[data-out=code]")) out.textContent = printed(account.code);
      root.querySelector("[data-out=hello]").textContent = text.hello + (account.name ? ", " + account.name : "") + "!";
      root.querySelector("[data-out=created]").textContent = new Date(account.created * 1000).toLocaleDateString(lang, {day:"numeric",month:"long",year:"numeric"});
      root.querySelector("#set-name").value = account.name;
    }
    root.querySelector("[data-out=recovery]").textContent = recovery && group(recovery);
    root.classList.toggle("ac--in", name === "home" || name === "saved");
    if (focus) {
      const view = views.find(item => item.dataset.view === name);
      view.scrollIntoView({block:"start"});
      view.querySelector("h2")?.focus({preventScroll:true});
    }
  }

  function say(place, message, good) {
    const line = place.querySelector(".ac-message");
    line.textContent = message;
    line.classList.toggle("is-good", Boolean(good));
    line.hidden = false;
  }

  function saveFile(name, type, content) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([content], {type}));
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }

  class Hint extends Error { constructor(message, field) { super(message); this.field = field; } }
  function need(form, name, message, test = value => value) {
    const field = form.elements[name], value = test(field.value);
    if (!value) throw new Hint(message, field);
    return value;
  }
  const newPassword = (form, name) => need(form, name, text.short, value => value.length >= 10 && value);
  const codeOf = form => need(form, "code", text.code, value => plain(value, 8));

  const forms = {
    async register(form) {
      const password = newPassword(form, "password");
      if (!form.elements.agreed.checked) throw new Hint(text.agree, form.elements.agreed);
      const key = make(20);
      for (let tries = 0; ; tries++) {
        const code = make(8);
        try {
          await ask("register", {code, secret:await stretch(password, code), recovery:key, name:form.elements.name.value, agreed:true});
          break;
        } catch (error) { if (error.message !== "taken" || tries > 2) throw error; }
      }
      recovery = key;
      show("saved");
    },
    async login(form) {
      const code = codeOf(form), password = need(form, "password", text.password);
      await ask("login", {code, secret:await stretch(password, code)});
      show("home");
    },
    async recover(form) {
      const code = codeOf(form), old = need(form, "recovery", text.key, value => plain(value, 20));
      const password = newPassword(form, "password"), key = make(20);
      await ask("recover", {code, recovery:old, nextRecovery:key, secret:await stretch(password, code)});
      recovery = key;
      show("saved");
    },
    async saved(form) {
      recovery = "";
      show("home");
    },
    async name(form) {
      await ask("name", {name:form.elements.name.value});
      show("home", false);
      say(form, text.saved, true);
    },
    async password(form) {
      const old = need(form, "password", text.password), next = newPassword(form, "next"), code = account.code;
      await ask("password", {secret:await stretch(old, code), nextSecret:await stretch(next, code)});
      say(form, text.saved, true);
    },
    async delete(form) {
      const password = need(form, "password", text.password);
      await ask("delete", {secret:await stretch(password, account.code)});
      show("register");
    }
  };
  const wrong = {login:text.wrong, recover:text.wrongKey};

  root.addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.target, name = form.dataset.form, button = form.querySelector("[type=submit]");
    if (busy) return;
    busy = true;
    button.setAttribute("aria-busy", "true");
    for (const field of form.querySelectorAll("[aria-invalid]")) field.removeAttribute("aria-invalid");
    form.querySelector(".ac-message")?.setAttribute("hidden", "");
    try {
      await forms[name](form);
      form.reset();
      if (account) root.querySelector("#set-name").value = account.name;
    } catch (error) {
      if (error instanceof Hint) {
        error.field.setAttribute("aria-invalid", "true");
        error.field.focus();
        say(form, error.message);
      } else if (error.message === "closed") show("closed");
      else if (error.message === "signedOut") {
        account = null;
        show("login");
        say(views.find(view => view.dataset.view === "login"), text.signedOut);
      } else say(form, error.message === "wrong" ? wrong[name] || text.wrongPassword : error.message === "later" ? text.later : text.failed);
    } finally {
      busy = false;
      button.removeAttribute("aria-busy");
    }
  });

  const deeds = {
    async copy(place) {
      try { await navigator.clipboard.writeText(printed(account.code)); say(place, text.copied, true); }
      catch { say(place, text.notCopied); }
    },
    card() {
      saveFile(text.card + ".txt", "text/plain;charset=utf-8", "\ufeff" + ["Optima Fide", location.origin + location.pathname, "", text.cardCode + ": " + printed(account.code), text.cardKey + ": " + group(recovery), "", text.cardNote, ""].join("\r\n"));
    },
    data() {
      saveFile(text.data + ".json", "application/json", JSON.stringify({code:printed(account.code), name:account.name, created:new Date(account.created * 1000).toISOString()}, null, 2));
    },
    async logout(place) {
      try { await ask("logout", {}); show("login"); }
      catch { say(place, text.failed); }
    }
  };

  root.addEventListener("click", event => {
    const button = event.target.closest("[data-go],[data-do],[data-peek],a[href='#account-privacy']");
    if (!button) return;
    if (button.dataset.go) show(button.dataset.go);
    else if (button.dataset.do) deeds[button.dataset.do](button.closest("section,[data-view]"));
    else if (button.dataset.peek) {
      const field = document.getElementById(button.dataset.peek), open = field.type === "password";
      field.type = open ? "text" : "password";
      button.textContent = open ? button.dataset.hide : button.dataset.show;
      button.setAttribute("aria-pressed", String(open));
    } else document.getElementById("account-privacy").open = true;
  });

  // Language links reload the page, so the one-time recovery key must not be lost by accident.
  addEventListener("beforeunload", event => { if (recovery) event.preventDefault(); });

  if (location.hash === "#account-privacy") document.getElementById("account-privacy").open = true;
  show("loading", false);
  ask("me").then(() => show(account ? "home" : "register", false), () => show("closed", false));
})();
