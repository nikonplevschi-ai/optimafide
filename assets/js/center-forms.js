    document.getElementById("intakeForm")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = form.querySelector('button[type="submit"]');
      const note = document.getElementById("intakeNote");
      if (button.disabled) return;
      const data = new FormData(form);
      const contactType = String(data.get("contactType") || "").trim();
      const contact = String(data.get("contact") || "").trim();
      button.disabled = true;
      button.textContent = translations[currentLang].telegramFormSending;
      note.textContent = "";
      try {
        await sendTelegramRequest({
          consent: data.get("consent") === "on",
          consentVersion: document.documentElement.dataset.consentVersion,
          name: translations[currentLang].formDefaultMessage,
          contact: `${contactType}: ${contact}`,
          message: {ro:"Vă rog să mă contactați.",ru:"Прошу связаться со мной.",en:"Please contact me."}[currentLang],
          website: ""
        });
        note.textContent = liveForms ? translations[currentLang].formSuccess : previewNote;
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
      const message = String(data.get("message") || "").trim() || translations[currentLang].formDefaultMessage;
      if (message.length < 2) {
        form.querySelector('[name="message"]').focus();
        return;
      }
      if (website) {
        telegramRequestNote.textContent = liveForms ? translations[currentLang].telegramFormSuccess : previewNote;
        form.reset();
        return;
      }

      button.disabled = true;
      button.textContent = translations[currentLang].telegramFormSending;
      telegramRequestNote.textContent = "";
      try {
        await sendTelegramRequest({
          consent: data.get("consent") === "on",
          consentVersion: document.documentElement.dataset.consentVersion,
          name: String(data.get("name") || "").trim(),
          contact: String(data.get("contact") || "").trim(),
          message,
          website
        });
        telegramRequestNote.textContent = liveForms ? translations[currentLang].telegramFormSuccess : previewNote;
        form.reset();
      } catch {
        telegramRequestNote.innerHTML = translations[currentLang].telegramFormError;
      } finally {
        button.disabled = false;
        button.textContent = translations[currentLang].telegramFormSubmit;
      }
    });

