    document.getElementById("intakeForm")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = form.querySelector('button[type="submit"]');
      const note = document.getElementById("intakeNote");
      if (button.disabled) return;
      const data = new FormData(form);
      const need = String(data.get("need") || "").trim();
      const support = String(data.get("support") || "").trim();
      const contactType = String(data.get("contactType") || "").trim();
      const contact = String(data.get("contact") || "").trim();
      button.disabled = true;
      button.textContent = translations[currentLang].telegramFormSending;
      note.textContent = "";
      try {
        await sendTelegramRequest({
          name: translations[currentLang].formDefaultMessage,
          contact: `${contactType}: ${contact}`,
          message: [
            translations[currentLang].formDefaultMessage,
            `${document.querySelector('[for="need"]').textContent}: ${need}`,
            `${document.querySelector('[for="support"]').textContent}: ${support}`,
            `${document.querySelector('[for="contactType"]').textContent}: ${contactType}`,
            `${document.querySelector('[for="intakeContact"]').textContent}: ${contact}`
          ].join("\n"),
          website: ""
        });
        note.textContent = translations[currentLang].formSuccess;
        form.reset();
      } catch {
        note.innerHTML = translations[currentLang].telegramFormError;
      } finally {
        button.disabled = false;
        button.textContent = translations[currentLang].requestCall;
      }
    });
    const telegramRequestForm = document.getElementById("telegramRequestForm");
    const telegramRequestNote = document.getElementById("telegramRequestNote");
    telegramRequestForm?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = form.querySelector('button[type="submit"]');
      if (button.disabled) return;

      const data = new FormData(form);
      const website = String(data.get("website") || "").trim();
      const message = String(data.get("message") || "").trim();
      if (message.length < 2) {
        form.querySelector('[name="message"]').focus();
        return;
      }
      if (website) {
        telegramRequestNote.textContent = translations[currentLang].telegramFormSuccess;
        form.reset();
        return;
      }

      button.disabled = true;
      button.textContent = translations[currentLang].telegramFormSending;
      telegramRequestNote.textContent = "";
      try {
        await sendTelegramRequest({
          name: String(data.get("name") || "").trim(),
          contact: String(data.get("contact") || "").trim(),
          message,
          website
        });
        telegramRequestNote.textContent = translations[currentLang].telegramFormSuccess;
        form.reset();
      } catch {
        telegramRequestNote.innerHTML = translations[currentLang].telegramFormError;
      } finally {
        button.disabled = false;
        button.textContent = translations[currentLang].telegramFormSubmit;
      }
    });

