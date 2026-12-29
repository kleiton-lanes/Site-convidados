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
  const celebrationCanvas = document.getElementById("celebration-canvas");

  let companionIndex = 0;
  let confirmationTimeout = null;
  let responseType = "present";
  let celebrationContext = null;
  let celebrationParticles = [];
  let celebrationAnimationFrame = null;
  let audioContext = null;
  let audioResumePromise = null;
  let audioDryBus = null;
  let audioReverbNode = null;

  function resizeCelebrationCanvas() {
    if (!celebrationContext) {
      return;
    }

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    celebrationCanvas.width = Math.round(window.innerWidth * pixelRatio);
    celebrationCanvas.height = Math.round(window.innerHeight * pixelRatio);
    celebrationContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  function stopCelebration() {
    if (celebrationAnimationFrame !== null) {
      window.cancelAnimationFrame(celebrationAnimationFrame);
      celebrationAnimationFrame = null;
    }
    window.removeEventListener("resize", resizeCelebrationCanvas);
    celebrationParticles = [];
    if (celebrationContext) {
      celebrationContext.clearRect(
        0,
        0,
        window.innerWidth,
        window.innerHeight,
      );
    }
    celebrationCanvas.style.display = "none";
  }

  function addFireworkBurst(x, y, color) {
    const particleCount = 42;
    const burstParticles = [];
    for (let index = 0; index < particleCount; index += 1) {
      const angle = (Math.PI * 2 * index) / particleCount;
      const speed = 1.5 + Math.random() * 3.5;
      const lifetime = 38 + Math.random() * 22;
      burstParticles.push({
        kind: "spark",
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 0.045,
        color,
        size: 1.5 + Math.random() * 2,
        life: lifetime,
        maxLife: lifetime,
      });
    }
    return burstParticles;
  }

  function startCelebration() {
    stopCelebration();
    if (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    celebrationContext = celebrationCanvas.getContext("2d");
    if (!celebrationContext) {
      console.warn("Não foi possível iniciar a animação de comemoração.");
      return;
    }

    const colors = ["#7dd3fc", "#60a5fa", "#facc15", "#f9a8d4", "#ffffff"];
    celebrationCanvas.style.display = "block";
    resizeCelebrationCanvas();
    window.addEventListener("resize", resizeCelebrationCanvas);
    celebrationParticles = [];

    for (let index = 0; index < 120; index += 1) {
      const lifetime = 125 + Math.random() * 55;
      celebrationParticles.push({
        kind: "confetti",
        x: Math.random() * window.innerWidth,
        y: -Math.random() * window.innerHeight * 0.7,
        vx: (Math.random() - 0.5) * 3.5,
        vy: 1.5 + Math.random() * 4,
        gravity: 0.035,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.12,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 4 + Math.random() * 5,
        life: lifetime,
        maxLife: lifetime,
      });
    }

    const startedAt = performance.now();
    const fireworkOffsets = [150, 950, 1750];
    let nextFirework = 0;
    const launchFirework = () => {
      const color = colors[Math.floor(Math.random() * colors.length)];
      const targetY = window.innerHeight * (0.2 + Math.random() * 0.35);
      const lifetime = 100;
      celebrationParticles.push({
        kind: "rocket",
        x: window.innerWidth * (0.15 + Math.random() * 0.7),
        y: window.innerHeight + 8,
        targetY,
        vx: (Math.random() - 0.5) * 0.7,
        vy: -7 - Math.random() * 2,
        gravity: 0.055,
        color,
        size: 3,
        life: lifetime,
        maxLife: lifetime,
      });
    };

    const animate = (now) => {
      const elapsed = now - startedAt;
      while (
        nextFirework < fireworkOffsets.length &&
        elapsed >= fireworkOffsets[nextFirework]
      ) {
        launchFirework();
        nextFirework += 1;
      }

      celebrationContext.clearRect(
        0,
        0,
        window.innerWidth,
        window.innerHeight,
      );
      const remainingParticles = [];
      celebrationParticles.forEach((particle) => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vy += particle.gravity;
        particle.life -= 1;

        if (particle.kind === "rocket" && particle.y <= particle.targetY) {
          remainingParticles.push(
            ...addFireworkBurst(particle.x, particle.y, particle.color),
          );
          return;
        }
        if (particle.life <= 0 || particle.y > window.innerHeight + 24) {
          return;
        }

        const opacity = Math.max(0, particle.life / particle.maxLife);
        celebrationContext.globalAlpha = opacity;
        celebrationContext.fillStyle = particle.color;
        if (particle.kind === "confetti") {
          particle.rotation += particle.spin;
          celebrationContext.save();
          celebrationContext.translate(particle.x, particle.y);
          celebrationContext.rotate(particle.rotation);
          celebrationContext.fillRect(
            -particle.size / 2,
            -particle.size / 3,
            particle.size,
            particle.size * 0.65,
          );
          celebrationContext.restore();
        } else {
          celebrationContext.beginPath();
          celebrationContext.arc(
            particle.x,
            particle.y,
            particle.size,
            0,
            Math.PI * 2,
          );
          celebrationContext.fill();
        }
        remainingParticles.push(particle);
      });
      celebrationContext.globalAlpha = 1;
      celebrationParticles = remainingParticles;

      if (elapsed < 4800 || celebrationParticles.length > 0) {
        celebrationAnimationFrame = window.requestAnimationFrame(animate);
      } else {
        stopCelebration();
      }
    };

    celebrationAnimationFrame = window.requestAnimationFrame(animate);
  }

  function prepareCelebrationAudio() {
    const AudioContextConstructor =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      console.warn("Este navegador não oferece suporte ao áudio de comemoração.");
      return;
    }

    try {
      if (!audioContext) {
        audioContext = new AudioContextConstructor();
      }
      if (!audioDryBus) {
        setupCelebrationAudio();
      }
      if (audioContext.state !== "running") {
        audioResumePromise = audioContext.resume().catch((error) => {
          console.warn("Não foi possível ativar o áudio de comemoração:", error);
        });
      }
    } catch (error) {
      console.warn("Não foi possível preparar o áudio de comemoração:", error);
    }
  }

  function setupCelebrationAudio() {
    const impulseDuration = 1.6;
    const impulseLength = Math.floor(
      audioContext.sampleRate * impulseDuration,
    );
    const impulse = audioContext.createBuffer(
      2,
      impulseLength,
      audioContext.sampleRate,
    );
    for (
      let channel = 0;
      channel < impulse.numberOfChannels;
      channel += 1
    ) {
      const samples = impulse.getChannelData(channel);
      for (let index = 0; index < samples.length; index += 1) {
        const decay = 1 - index / samples.length;
        samples[index] = (Math.random() * 2 - 1) * decay ** 2.8;
      }
    }

    const dryBus = audioContext.createGain();
    const reverb = audioContext.createConvolver();
    const reverbLevel = audioContext.createGain();
    const master = audioContext.createGain();
    reverb.buffer = impulse;
    reverbLevel.gain.value = 0.24;
    master.gain.value = 0.72;
    dryBus.connect(master);
    reverb.connect(reverbLevel);
    reverbLevel.connect(master);
    master.connect(audioContext.destination);
    audioDryBus = dryBus;
    audioReverbNode = reverb;
  }

  function connectCelebrationAudio(node, pan = 0) {
    let output = node;
    if (typeof audioContext.createStereoPanner === "function") {
      const panner = audioContext.createStereoPanner();
      panner.pan.setValueAtTime(pan, audioContext.currentTime);
      node.connect(panner);
      output = panner;
    }

    output.connect(audioDryBus || audioContext.destination);
    if (audioReverbNode) {
      output.connect(audioReverbNode);
    }
  }

  function playCelebrationTone(
    frequency,
    startAt,
    duration,
    volume,
    type,
    pan = 0,
  ) {
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    envelope.gain.setValueAtTime(0.0001, startAt);
    envelope.gain.exponentialRampToValueAtTime(volume, startAt + 0.025);
    envelope.gain.exponentialRampToValueAtTime(
      0.0001,
      startAt + duration,
    );
    oscillator.connect(envelope);
    connectCelebrationAudio(envelope, pan);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.03);
  }

  function playBellTone(frequency, startAt, volume, pan) {
    const partials = [
      { ratio: 1, strength: 0.62, decay: 0.9 },
      { ratio: 2.76, strength: 0.2, decay: 0.58 },
      { ratio: 5.4, strength: 0.07, decay: 0.32 },
    ];
    partials.forEach((partial) => {
      const oscillator = audioContext.createOscillator();
      const envelope = audioContext.createGain();
      const endAt = startAt + partial.decay;
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(
        frequency * partial.ratio,
        startAt,
      );
      envelope.gain.setValueAtTime(0.0001, startAt);
      envelope.gain.exponentialRampToValueAtTime(
        volume * partial.strength,
        startAt + 0.012,
      );
      envelope.gain.exponentialRampToValueAtTime(0.0001, endAt);
      oscillator.connect(envelope);
      connectCelebrationAudio(envelope, pan);
      oscillator.start(startAt);
      oscillator.stop(endAt + 0.02);
    });
  }

  function createCelebrationNoise(duration, decayRate) {
    const buffer = audioContext.createBuffer(
      1,
      Math.ceil(audioContext.sampleRate * duration),
      audioContext.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      const progress = index / samples.length;
      samples[index] =
        (Math.random() * 2 - 1) * Math.exp(-progress * decayRate);
    }
    return buffer;
  }

  function playFireworkCrackle(startAt, pan) {
    const duration = 0.075 + Math.random() * 0.08;
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const envelope = audioContext.createGain();
    source.buffer = createCelebrationNoise(duration, 2.2);
    filter.type = "highpass";
    filter.frequency.setValueAtTime(2200 + Math.random() * 3000, startAt);
    envelope.gain.setValueAtTime(0.0001, startAt);
    envelope.gain.exponentialRampToValueAtTime(
      0.018 + Math.random() * 0.024,
      startAt + 0.004,
    );
    envelope.gain.exponentialRampToValueAtTime(
      0.0001,
      startAt + duration,
    );
    source.connect(filter);
    filter.connect(envelope);
    connectCelebrationAudio(envelope, pan);
    source.start(startAt);
    source.stop(startAt + duration);
  }

  function playFireworkSound(startAt, pan) {
    const launchTone = audioContext.createOscillator();
    const launchEnvelope = audioContext.createGain();
    launchTone.type = "triangle";
    launchTone.frequency.setValueAtTime(360, startAt);
    launchTone.frequency.exponentialRampToValueAtTime(980, startAt + 0.34);
    launchEnvelope.gain.setValueAtTime(0.0001, startAt);
    launchEnvelope.gain.exponentialRampToValueAtTime(0.027, startAt + 0.06);
    launchEnvelope.gain.exponentialRampToValueAtTime(
      0.0001,
      startAt + 0.38,
    );
    launchTone.connect(launchEnvelope);
    connectCelebrationAudio(launchEnvelope, pan);
    launchTone.start(startAt);
    launchTone.stop(startAt + 0.4);

    const launchNoise = audioContext.createBufferSource();
    const launchFilter = audioContext.createBiquadFilter();
    const launchNoiseEnvelope = audioContext.createGain();
    launchNoise.buffer = createCelebrationNoise(0.42, 0.7);
    launchFilter.type = "bandpass";
    launchFilter.frequency.setValueAtTime(650, startAt);
    launchFilter.frequency.exponentialRampToValueAtTime(
      1900,
      startAt + 0.38,
    );
    launchFilter.Q.setValueAtTime(0.8, startAt);
    launchNoiseEnvelope.gain.setValueAtTime(0.0001, startAt);
    launchNoiseEnvelope.gain.exponentialRampToValueAtTime(
      0.022,
      startAt + 0.08,
    );
    launchNoiseEnvelope.gain.exponentialRampToValueAtTime(
      0.0001,
      startAt + 0.42,
    );
    launchNoise.connect(launchFilter);
    launchFilter.connect(launchNoiseEnvelope);
    connectCelebrationAudio(launchNoiseEnvelope, pan);
    launchNoise.start(startAt);
    launchNoise.stop(startAt + 0.43);

    const explosionAt = startAt + 0.38;
    const noiseDuration = 0.85;
    const noiseSource = audioContext.createBufferSource();
    const boomFilter = audioContext.createBiquadFilter();
    const sparkleFilter = audioContext.createBiquadFilter();
    const boomEnvelope = audioContext.createGain();
    const sparkleEnvelope = audioContext.createGain();
    noiseSource.buffer = createCelebrationNoise(noiseDuration, 1.8);
    boomFilter.type = "lowpass";
    boomFilter.frequency.setValueAtTime(850, explosionAt);
    sparkleFilter.type = "highpass";
    sparkleFilter.frequency.setValueAtTime(1700, explosionAt);
    noiseSource.connect(boomFilter);
    noiseSource.connect(sparkleFilter);
    boomFilter.connect(boomEnvelope);
    sparkleFilter.connect(sparkleEnvelope);
    boomEnvelope.gain.setValueAtTime(0.0001, explosionAt);
    boomEnvelope.gain.exponentialRampToValueAtTime(
      0.075,
      explosionAt + 0.018,
    );
    boomEnvelope.gain.exponentialRampToValueAtTime(
      0.0001,
      explosionAt + 0.58,
    );
    sparkleEnvelope.gain.setValueAtTime(0.0001, explosionAt);
    sparkleEnvelope.gain.exponentialRampToValueAtTime(
      0.065,
      explosionAt + 0.012,
    );
    sparkleEnvelope.gain.exponentialRampToValueAtTime(
      0.0001,
      explosionAt + noiseDuration,
    );
    connectCelebrationAudio(boomEnvelope, pan);
    connectCelebrationAudio(sparkleEnvelope, pan);
    noiseSource.start(explosionAt);
    noiseSource.stop(explosionAt + noiseDuration);

    const subBoom = audioContext.createOscillator();
    const subBoomEnvelope = audioContext.createGain();
    subBoom.type = "sine";
    subBoom.frequency.setValueAtTime(125, explosionAt);
    subBoom.frequency.exponentialRampToValueAtTime(48, explosionAt + 0.48);
    subBoomEnvelope.gain.setValueAtTime(0.0001, explosionAt);
    subBoomEnvelope.gain.exponentialRampToValueAtTime(
      0.075,
      explosionAt + 0.015,
    );
    subBoomEnvelope.gain.exponentialRampToValueAtTime(
      0.0001,
      explosionAt + 0.52,
    );
    subBoom.connect(subBoomEnvelope);
    connectCelebrationAudio(subBoomEnvelope, pan);
    subBoom.start(explosionAt);
    subBoom.stop(explosionAt + 0.55);

    for (let index = 0; index < 9; index += 1) {
      playFireworkCrackle(
        explosionAt + 0.035 + Math.random() * 0.5,
        Math.max(-1, Math.min(1, pan + (Math.random() - 0.5) * 0.55)),
      );
    }
  }

  function playCelebrationSounds() {
    if (!audioContext) {
      return;
    }

    const play = () => {
      try {
        if (audioContext.state !== "running") {
          console.warn(
            "O áudio de comemoração não foi iniciado pelo navegador.",
          );
          return;
        }

        const startAt = audioContext.currentTime + 0.05;
        [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
          playBellTone(
            frequency,
            startAt + index * 0.14,
            0.075,
            index % 2 === 0 ? -0.15 : 0.15,
          );
        });
        [523.25, 659.25, 783.99].forEach((frequency) => {
          playCelebrationTone(
            frequency,
            startAt + 0.58,
            0.82,
            0.018,
            "triangle",
            0,
          );
        });
        [
          { offset: 0.12, pan: -0.55 },
          { offset: 1.02, pan: 0.5 },
          { offset: 1.92, pan: 0 },
        ].forEach(({ offset, pan }) => {
          playFireworkSound(startAt + offset, pan);
        });
      } catch (error) {
        console.warn("Não foi possível reproduzir os sons de comemoração:", error);
      }
    };

    if (audioContext.state === "running") {
      play();
    } else if (audioResumePromise) {
      audioResumePromise.then(play);
    } else {
      console.warn("O áudio de comemoração ainda não foi ativado.");
    }
  }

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
    stopCelebration();
    rsvpModal.classList.add("hidden");
    rsvpModal.classList.remove("flex");
    rsvpModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("overflow-hidden");
    openRsvpButton.focus();
  }

  function resetRsvpForm() {
    clearConfirmationTimeout();
    stopCelebration();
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
      if (responseType === "present") {
        prepareCelebrationAudio();
      }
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
        try {
          startCelebration();
          playCelebrationSounds();
        } catch (error) {
          console.warn("Não foi possível iniciar a comemoração:", error);
        }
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
