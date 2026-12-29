// Esta configuração precisa vir depois do script do Tailwind no index.html.
// Ela adiciona fontes e cores que são usadas pelas classes utilitárias da página.
tailwind.config = {
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        serif: ["Playfair Display", "Georgia", "serif"],
        script: ["Great Vibes", "cursive"],
      },
      colors: {
        obsidian: "#0f1217",
        graphite: "#161b22",
        azure: "#3b82f6",
        "azure-light": "#93c5fd",
        "azure-dark": "#1d4ed8",
      },
    },
  },
};

// O arquivo é carregado no <head>; aguarde o HTML para buscar elementos e registrar eventos.
document.addEventListener("DOMContentLoaded", () => {
  // Cole aqui a URL do Web App publicado no Google Apps Script.
  // Use a URL do Web App publicado, não o link de compartilhamento da planilha.
  const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbw6S60Hjmy8nn_LXRxc1ARXAK8SqDVe9JgPfN2mTPpsi76RXrs2vTvUOk7uGCPh5PeAww/exec";
  const EXPECTED_WEB_APP_VERSION = "rsvp-status-tabs-v1";

  const form = document.getElementById("rsvp-form");
  const rsvpModal = document.getElementById("rsvp-modal");
  const openRsvpButton = document.getElementById("open-rsvp-btn");
  const openAbsenceButton = document.getElementById("open-absence-btn");
  const closeRsvpButton = document.getElementById("close-rsvp-btn");
  const rsvpHeading = document.getElementById("rsvp-heading");
  const rsvpInstructions = document.getElementById("rsvp-instructions");
  const mainNameInput = document.getElementById("main-name");
  const mainNameError = document.getElementById("main-name-error");
  const companionsContainer = document.getElementById("companions-container");
  const addCompanionButton = document.getElementById("add-companion-btn");
  const totalCount = document.getElementById("total-count");
  const feedback = document.getElementById("form-feedback");
  const submitButton = document.getElementById("submit-btn");
  const confirmationCard = document.getElementById("confirmation-card");
  const confirmationHeading = document.getElementById("confirmation-heading");
  const confirmationGreeting = document.getElementById("confirmation-greeting");
  const confirmationSummary = document.getElementById("confirmation-summary");
  const newRsvpButton = document.getElementById("new-rsvp-btn");

  let companionIndex = 0;
  let confirmationTimeout = null;
  let responseType = "present";

  function clearConfirmationTimeout() {
    if (confirmationTimeout !== null) {
      window.clearTimeout(confirmationTimeout);
      confirmationTimeout = null;
    }
  }

  function scheduleConfirmationClose() {
    clearConfirmationTimeout();
    confirmationTimeout = window.setTimeout(() => {
      confirmationTimeout = null;
      if (!rsvpModal.classList.contains("hidden")) {
        closeRsvpModal();
      }
      resetRsvpForm();
    }, 7000);
  }

  function openRsvpModal(type) {
    if (
      !confirmationCard.classList.contains("hidden") &&
      responseType !== type
    ) {
      resetRsvpForm();
    }

    responseType = type;
    const isAbsence = responseType === "absent";
    rsvpHeading.textContent = isAbsence
      ? "Avisar ausência"
      : "Confirmar presença";
    rsvpInstructions.textContent = isAbsence
      ? "Informe seu nome e adicione as demais pessoas que também não poderão comparecer."
      : "Informe seu nome completo e, se desejar, adicione os acompanhantes que irão com você.";
    submitButton.textContent = isAbsence
      ? "Registrar ausência"
      : "Confirmar presença";
    newRsvpButton.textContent = "Registrar outra resposta";

    rsvpModal.classList.remove("hidden");
    rsvpModal.classList.add("flex");
    rsvpModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("overflow-hidden");
    if (!confirmationCard.classList.contains("hidden")) {
      scheduleConfirmationClose();
    }

    const focusTarget = form.classList.contains("hidden")
      ? closeRsvpButton
      : mainNameInput;
    focusTarget.focus();
  }

  function closeRsvpModal() {
    rsvpModal.classList.add("hidden");
    rsvpModal.classList.remove("flex");
    rsvpModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("overflow-hidden");
    openRsvpButton.focus();
  }

  function resetRsvpForm() {
    clearConfirmationTimeout();
    form.reset();
    companionsContainer.innerHTML = "";
    companionIndex = 0;
    updateTotalCount();
    hideFeedback();
    mainNameError.classList.add("hidden");
    mainNameInput.classList.remove("border-rose-400");
    confirmationCard.classList.add("hidden");
    form.classList.remove("hidden");
  }

  /**
   * Atualiza o contador com o nome principal e todos os campos de acompanhante.
   * Campos vazios ainda contam no contador; nomes vazios são ignorados no envio.
   */
  function updateTotalCount() {
    const companionFields = companionsContainer.querySelectorAll(
      'input[name="companionName"]',
    );
    const total = companionFields.length + 1;

    totalCount.textContent = total === 1 ? "1 pessoa" : `${total} pessoas`;
  }

  /**
   * Cria um campo de acompanhante, adiciona o botão para removê-lo
   * e atualiza o total exibido no formulário.
   */
  function addCompanionField() {
    companionIndex += 1;

    const row = document.createElement("div");
    row.className = "flex items-center gap-2.5";

    const input = document.createElement("input");
    input.type = "text";
    input.name = "companionName";
    input.placeholder = `Nome completo do acompanhante ${companionIndex}`;
    input.className =
      "flex-1 px-4 py-3 rounded-xl bg-obsidian border border-slate-700 focus:border-sky-400 focus:ring-2 focus:ring-sky-400/25 text-white placeholder-zinc-500 outline-none transition";

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.setAttribute(
      "aria-label",
      `Remover acompanhante ${companionIndex}`,
    );
    removeButton.className =
      "px-3.5 py-3 rounded-xl border border-rose-400/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 text-sm font-medium transition cursor-pointer shrink-0";
    removeButton.textContent = "Remover";

    removeButton.addEventListener("click", () => {
      row.remove();
      updateTotalCount();
    });

    row.append(input, removeButton);
    companionsContainer.appendChild(row);
    input.focus();
    updateTotalCount();
  }

  /**
   * Mostra uma mensagem de erro geral abaixo do formulário.
   * O alerta é ocultado novamente quando o usuário inicia outro envio.
   */
  function showFeedback(message) {
    feedback.textContent = message;
    feedback.className =
      "rounded-2xl px-4 py-3 text-sm border border-rose-400/40 bg-rose-500/15 text-rose-200";
    feedback.classList.remove("hidden");
  }

  function hideFeedback() {
    feedback.classList.add("hidden");
    feedback.textContent = "";
  }

  /**
   * Retorna somente os nomes preenchidos para evitar enviar acompanhantes vazios.
   */
  function getCompanionNames() {
    const companionFields = companionsContainer.querySelectorAll(
      'input[name="companionName"]',
    );

    return Array.from(companionFields)
      .map((input) => input.value.trim())
      .filter(Boolean);
  }

  /**
   * Monta o resumo exibido após a confirmação, incluindo a quantidade de pessoas.
   */
  function createConfirmationMessage(mainName, companions, totalPeople) {
    const companionDescription =
      companions.length > 0
        ? ` com ${companions.length} acompanhante(s) (${companions.join(", ")})`
        : " sem acompanhantes";
    const peopleLabel = totalPeople === 1 ? "pessoa" : "pessoas";

    const responseDescription =
      responseType === "absent"
        ? "ausência registrada"
        : "presença confirmada";

    return `${mainName}${companionDescription} — ${responseDescription} para ${totalPeople} ${peopleLabel}.`;
  }

  /**
   * Aceita somente o endereço de implantação Web App do Apps Script.
   * O link de compartilhamento da planilha não recebe requisições POST.
   */
  function isValidAppsScriptUrl(value) {
    try {
      const url = new URL(value);
      return (
        url.origin === "https://script.google.com" &&
        /^\/macros\/s\/[^/]+\/exec$/.test(url.pathname)
      );
    } catch {
      return false;
    }
  }

  function submitRsvp(payload) {
    return new Promise((resolve, reject) => {
      const responseFrame = document.createElement("iframe");
      responseFrame.name = `rsvp-response-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}`;
      const requestId = responseFrame.name;
      responseFrame.title = "Resposta da confirmação de presença";
      responseFrame.classList.add("hidden");

      const requestForm = document.createElement("form");
      requestForm.method = "POST";
      requestForm.action = APPS_SCRIPT_URL;
      requestForm.target = responseFrame.name;
      requestForm.acceptCharset = "UTF-8";
      requestForm.hidden = true;

      const payloadInput = document.createElement("input");
      payloadInput.type = "hidden";
      payloadInput.name = "payload";
      payloadInput.value = JSON.stringify({ ...payload, requestId });
      requestForm.appendChild(payloadInput);

      let timeoutId;
      const cleanup = () => {
        window.clearTimeout(timeoutId);
        window.removeEventListener("message", handleMessage);
        requestForm.remove();
        responseFrame.remove();
      };

      const handleMessage = (event) => {
        const isAppsScriptOrigin =
          event.origin === "https://script.google.com" ||
          (event.origin.startsWith("https://") &&
            event.origin.endsWith(".googleusercontent.com"));

        if (
          !isAppsScriptOrigin ||
          !event.data ||
          typeof event.data !== "object" ||
          event.data.requestId !== requestId
        ) {
          return;
        }

        const response = event.data;
        cleanup();
        if (
          !response ||
          typeof response !== "object" ||
          !["ok", "duplicate", "error"].includes(response.status)
        ) {
          reject(new Error("O servidor retornou uma resposta inválida."));
          return;
        }
        if (response.appVersion !== EXPECTED_WEB_APP_VERSION) {
          reject(new Error("WEB_APP_VERSION_MISMATCH"));
          return;
        }

        resolve(response);
      };

      window.addEventListener("message", handleMessage);
      timeoutId = window.setTimeout(() => {
        cleanup();
        reject(new Error("O servidor não respondeu dentro do prazo."));
      }, 30000);
      document.body.append(responseFrame, requestForm);

      try {
        requestForm.submit();
      } catch (error) {
        cleanup();
        reject(error);
      }
    });
  }

  addCompanionButton.addEventListener("click", addCompanionField);
  openRsvpButton.addEventListener("click", () => openRsvpModal("present"));
  openAbsenceButton.addEventListener("click", () => openRsvpModal("absent"));
  closeRsvpButton.addEventListener("click", closeRsvpModal);
  rsvpModal.addEventListener("click", (event) => {
    if (
      event.target === rsvpModal ||
      event.target === rsvpModal.firstElementChild
    ) {
      closeRsvpModal();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (rsvpModal.classList.contains("hidden")) {
      return;
    }

    if (event.key === "Escape") {
      closeRsvpModal();
      return;
    }

    if (event.key === "Tab") {
      const focusableElements = Array.from(
        rsvpModal.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (
        event.shiftKey &&
        document.activeElement === firstElement
      ) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === lastElement
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    }
  });

  // Remove o aviso de campo obrigatório assim que o usuário digita o nome.
  mainNameInput.addEventListener("input", () => {
    if (!mainNameInput.value.trim()) {
      return;
    }

    mainNameError.classList.add("hidden");
    mainNameInput.classList.remove("border-rose-400");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideFeedback();

    const mainName = mainNameInput.value.trim();
    if (!mainName) {
      mainNameError.classList.remove("hidden");
      mainNameInput.classList.add("border-rose-400");
      mainNameInput.focus();
      return;
    }

    if (!isValidAppsScriptUrl(APPS_SCRIPT_URL)) {
      showFeedback(
        "O endereço do Web App do Apps Script não está configurado. Cole a URL de implantação terminada em /exec no arquivo script.js.",
      );
      return;
    }

    const companions = getCompanionNames();
    const totalPeople = companions.length + 1;
    const payload = {
      dataEnvio: new Date().toISOString(),
      nomePrincipal: mainName,
      acompanhantes: companions,
      totalPessoas: totalPeople,
      responseType,
    };

    // Evita envios duplicados e informa visualmente que a requisição está em andamento.
    submitButton.disabled = true;
    const originalButtonText = submitButton.textContent;
    submitButton.textContent = "Enviando...";

    try {
      const response = await submitRsvp(payload);
      if (response.status === "duplicate") {
        const duplicateNames = Array.isArray(response.duplicates)
          ? response.duplicates.join(", ")
          : "";
        showFeedback(
          duplicateNames
            ? `Estes nomes aparecem mais de uma vez nesta resposta: ${duplicateNames}. Remova as repetições e tente novamente.`
            : "O mesmo nome aparece mais de uma vez nesta resposta. Confira os nomes e tente novamente ou fale com o KLEITON no Whatsapp.",
        );
        return;
      }

      if (response.status === "error") {
        console.error("Falha ao registrar a confirmação:", response.message);
        showFeedback(
          "Não foi possível registrar sua confirmação agora. Tente novamente em instantes ou fale com o KLEITON no Whatsapp.",
        );
        return;
      }

      confirmationSummary.textContent = createConfirmationMessage(
        mainName,
        companions,
        totalPeople,
      );
      if (responseType === "absent") {
        confirmationHeading.textContent = "Resposta registrada 💙";
        confirmationGreeting.textContent =
          totalPeople === 1
            ? "Obrigado por avisar. Sentiremos sua falta na festa!"
            : "Obrigado por avisar. Sentiremos a falta de vocês na festa!";
      } else {
        confirmationHeading.textContent =
          "Oba! Sua presença está confirmada! 🎉";
        confirmationGreeting.textContent =
          totalPeople === 1
            ? "Nos vemos na festa! Vai ser incrível comemorar esse momento com você!"
            : "Nos vemos na festa! Vai ser incrível comemorar esse momento com vocês!";
      }
      form.classList.add("hidden");
      confirmationCard.classList.remove("hidden");
      scheduleConfirmationClose();
    } catch (error) {
      console.error("Falha ao enviar a confirmação:", error);
      const message =
        error instanceof Error &&
        error.message === "O servidor não respondeu dentro do prazo."
          ? "Não recebemos resposta do Apps Script. Confira a conexão e se a versão atual do Web App foi publicada."
          : error instanceof Error &&
              error.message === "WEB_APP_VERSION_MISMATCH"
            ? "O Web App conectado está desatualizado. Publique a versão mais recente do Apps Script e confirme se a URL em script.js aponta para essa implantação."
          : "Não foi possível enviar sua confirmação agora. Tente novamente em instantes.";
      showFeedback(message);
    } finally {
      // O botão é reativado tanto após sucesso quanto após erro.
      submitButton.disabled = false;
      submitButton.textContent = originalButtonText;
    }
  });

  // Limpa os dados e retorna ao formulário para registrar outra confirmação.
  newRsvpButton.addEventListener("click", () => {
    resetRsvpForm();
    mainNameInput.focus();
  });

  // O envio começa sempre com uma pessoa (o convidado principal).
  updateTotalCount();
});
