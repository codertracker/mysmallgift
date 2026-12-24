(() => {
  "use strict";

  const ORDER = ["screen-start", "screen-quest", "screen-moment", "screen-finale"];
  const STORAGE_KEY = "xmas_cart_gift_v1";

  function loadConfig() {
    const el = document.getElementById("gift-config-data");
    try {
      return JSON.parse(el.textContent);
    } catch {
      return {};
    }
  }

  function safeStorageGet() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function safeStorageSet(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {}
  }

  const config = loadConfig();
  const saved = safeStorageGet();

  const state = {
    screen: ORDER.includes(saved && saved.screen) ? saved.screen : "screen-start",
    history: Array.isArray(saved && saved.history) ? saved.history.slice(-12) : [],
    hugs: Number.isFinite(saved && saved.hugs) ? saved.hugs : 0,
    kisses: Number.isFinite(saved && saved.kisses) ? saved.kisses : 0,
    pickedLoot: saved && typeof saved.pickedLoot === "string" ? saved.pickedLoot : ""
  };

  let audioEnabled = false;
  let audioCtx = null;

  function playBeep(freq = 520, duration = 0.08) {
    if (!audioEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "square";
      osc.frequency.value = freq;
      gain.gain.value = 0.03;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {}
  }

  function hydrateSlots() {
    document.querySelectorAll("[data-slot]").forEach((node) => {
      const key = node.getAttribute("data-slot");
      if (Object.prototype.hasOwnProperty.call(config, key)) {
        node.textContent = config[key];
      }
    });
    const questDialogue = document.getElementById("quest-dialogue");
    if (questDialogue) questDialogue.textContent = config.questIntro || "";
    const teaseText = document.getElementById("tease-text");
    if (teaseText) teaseText.textContent = config.teaseJoke || "";
  }

  const LOOT_ITEMS = {
    patch: { title: config.patchTitle || "PATCH RICORDO", body: config.patchBody || "" },
    easter: { title: config.easterTitle || "// TODO: DA RIFARE DAL VIVO", body: config.easterBody || "" },
    potion: { title: config.potionTitle || "POZIONE CIOCCOLATA CALDA", body: config.potionBody || "" }
  };

  function showLoot(key) {
    const item = LOOT_ITEMS[key];
    const box = document.getElementById("quest-loot");
    const title = document.getElementById("loot-title");
    const body = document.getElementById("loot-body");
    if (!item || !box || !title || !body) return;
    state.pickedLoot = key;
    box.hidden = false;
    title.textContent = item.title;
    body.textContent = item.body;
    document.querySelectorAll(".choice-btn").forEach((btn) => {
      btn.classList.toggle("is-picked", btn.getAttribute("data-choice") === key);
    });
    persist();
  }

  function updateCounters() {
    const hugEl = document.getElementById("hug-counter");
    const kissEl = document.getElementById("kiss-counter");
    const summaryEl = document.getElementById("session-summary");
    if (hugEl) hugEl.textContent = `${state.hugs} inviati`;
    if (kissEl) kissEl.textContent = `${state.kisses} inviati`;
    if (summaryEl) summaryEl.textContent = `${state.hugs} abbracci · ${state.kisses} baci`;
  }

  function goTo(targetId, pushHistory = true) {
    if (!ORDER.includes(targetId)) return;
    if (pushHistory && state.screen !== targetId) state.history.push(state.screen);
    state.screen = targetId;
    document.querySelectorAll(".screen").forEach((sec) => sec.classList.toggle("is-active", sec.id === targetId));
    document.querySelectorAll(".step-dot").forEach((dot) => dot.classList.toggle("is-current", dot.getAttribute("data-target") === targetId));
    const backBtn = document.getElementById("back-btn");
    if (backBtn) backBtn.disabled = state.history.length === 0;
    const statusText = document.getElementById("status-text");
    const idx = ORDER.indexOf(targetId) + 1;
    if (statusText) statusText.textContent = `LVL 0${idx}/04`;
    updateCounters();
    persist();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function persist() {
    safeStorageSet({
      screen: state.screen,
      history: state.history.slice(-12),
      hugs: state.hugs,
      kisses: state.kisses,
      pickedLoot: state.pickedLoot
    });
  }

  hydrateSlots();
  if (state.pickedLoot) showLoot(state.pickedLoot);
  goTo(state.screen, false);

  document.getElementById("start-btn")?.addEventListener("click", () => { playBeep(660, 0.09); goTo("screen-quest"); });
  document.getElementById("back-btn")?.addEventListener("click", () => {
    if (state.history.length === 0) return;
    playBeep(420, 0.07);
    goTo(state.history.pop(), false);
  });
  document.querySelectorAll("[data-go]").forEach((btn) => btn.addEventListener("click", () => { playBeep(580, 0.07); goTo(btn.getAttribute("data-go")); }));
  document.querySelectorAll(".step-dot").forEach((dot) => dot.addEventListener("click", () => { playBeep(540, 0.06); goTo(dot.getAttribute("data-target")); }));
  document.querySelectorAll(".choice-btn").forEach((btn) => btn.addEventListener("click", () => { playBeep(740, 0.08); showLoot(btn.getAttribute("data-choice")); }));

  const hugList = Array.isArray(config.hugReplies) && config.hugReplies.length ? config.hugReplies : [config.hugReply || "Un abbraccio virtuale per te."];
  const kissList = Array.isArray(config.kissReplies) && config.kissReplies.length ? config.kissReplies : [config.kissReply || "Un bacio per te."];

  const output = document.getElementById("moment-output");
  document.getElementById("hug-btn")?.addEventListener("click", () => {
    const reply = hugList[state.hugs % hugList.length];
    state.hugs += 1;
    playBeep(523, 0.1);
    updateCounters();
    persist();
    if (output) output.textContent = reply;
  });
  document.getElementById("kiss-btn")?.addEventListener("click", () => {
    const reply = kissList[state.kisses % kissList.length];
    state.kisses += 1;
    playBeep(784, 0.1);
    updateCounters();
    persist();
    if (output) output.textContent = reply;
  });

  const teaseBtn = document.getElementById("tease-toggle");
  const teaseText = document.getElementById("tease-text");
  teaseBtn?.addEventListener("click", () => {
    if (!teaseText || !teaseBtn) return;
    const nextOpen = teaseText.hidden;
    teaseText.hidden = !nextOpen;
    teaseBtn.setAttribute("aria-expanded", String(nextOpen));
    teaseBtn.textContent = nextOpen ? "Nascondi" : "Sblocca battuta";
    playBeep(nextOpen ? 690 : 440, 0.07);
  });

  const audioBtn = document.getElementById("audio-toggle");
  audioBtn?.addEventListener("click", () => {
    audioEnabled = !audioEnabled;
    audioBtn.setAttribute("aria-pressed", String(audioEnabled));
    audioBtn.textContent = audioEnabled ? "SFX: ON" : "SFX: OFF";
    if (audioEnabled) playBeep(660, 0.08);
  });

  document.getElementById("replay-btn")?.addEventListener("click", () => {
    state.history = [];
    playBeep(600, 0.09);
    goTo("screen-start", false);
  });
// Tormenta periodica di fiocchi di neve veri (Canvas 2D, zero dipendenze)
  (() => {
    const canvas = document.getElementById("blizzard-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      canvas.style.display = "none";
      return;
    }

    let width = 0;
    let height = 0;
    let dpr = 1;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    // Ciclo: ~8s neve fitta, ~11s tormenta molto intensa
    const CYCLE_MS = 19000;
    const STORM_START_MS = 8000;
    const startTime = performance.now();

    function getStormIntensity(now) {
      const phase = (now - startTime) % CYCLE_MS;
      if (phase < STORM_START_MS) return 0;
      const t = (phase - STORM_START_MS) / (CYCLE_MS - STORM_START_MS);
      // Rampa morbida su e giù
      return Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
    }

    const FLAKE_COUNT = 190;
    const flakes = Array.from({ length: FLAKE_COUNT }, (_, i) => ({
      x: Math.random() * (width || 400),
      y: Math.random() * (height || 800),
      r: i % 4 === 0 ? 1.5 + Math.random() * 1.6 : 2.6 + Math.random() * 5.2,
      speedY: 0.85 + Math.random() * 1.5,
      drift: (Math.random() - 0.5) * 0.8,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.04,
      arms: i % 3 === 0 ? 6 : 4,
      alpha: 0.6 + Math.random() * 0.38,
      detailed: i % 4 !== 0
    }));

    function drawFlake(f, intensity) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      ctx.strokeStyle = `rgba(247, 249, 252, ${Math.min(0.95, f.alpha + intensity * 0.25)})`;
      ctx.lineWidth = f.r > 4.5 ? 1.4 : 1.0;
      ctx.lineCap = "round";

      if (!f.detailed) {
        ctx.beginPath();
        ctx.arc(0, 0, f.r * 0.7, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(247, 251, 255, ${Math.min(0.95, f.alpha + intensity * 0.25)})`;
        ctx.fill();
        ctx.restore();
        return;
      }
      for (let a = 0; a < f.arms; a++) {
        const rot = (Math.PI * 2 * a) / f.arms;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(rot) * f.r, Math.sin(rot) * f.r);
        const branchPos = f.r * 0.58;
        const bx = Math.cos(rot) * branchPos;
        const by = Math.sin(rot) * branchPos;
        const bLen = f.r * 0.36;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(rot + 0.65) * bLen, by + Math.sin(rot + 0.65) * bLen);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(rot - 0.65) * bLen, by + Math.sin(rot - 0.65) * bLen);
        ctx.stroke();
      }
      ctx.restore();
    }

    const statusEl = document.getElementById("status-text");
    let lastStormState = false;

    function tick(now) {
      const intensity = getStormIntensity(now);
      const isStorm = intensity > 0.28;
      if (isStorm !== lastStormState) {
        lastStormState = isStorm;
        document.body.classList.toggle("is-blizzard", isStorm);
        if (statusEl && state.screen === "screen-start") {
          statusEl.textContent = isStorm ? "WX: BLIZZARD" : "SYS.READY";
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Raffiche extra durante la tormenta
      const windX = 0.55 + intensity * 7.8;
      const fallBoost = 1.25 + intensity * 3.6;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const gust = Math.sin(now * 0.002 + i) * (0.4 + intensity * 1.8);
        f.x += windX * (0.55 + f.r * 0.14) + gust + f.drift;
        f.y += f.speedY * fallBoost;
        f.angle += f.spin * (1 + intensity * 3.5);

        if (f.y > height + 14) {
          f.y = -14;
          f.x = Math.random() * (width + 120) - 80;
        }
        if (f.x > width + 16) {
          f.x = -16;
        }
        drawFlake(f, intensity);
      }

      // Strisce di vento e neve fitta durante la tormenta
      if (intensity > 0.12) {
        ctx.strokeStyle = `rgba(232, 247, 255, ${(intensity * 0.34).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        for (let s = 0; s < 26; s++) {
          const sx = ((now * 0.72 + s * 130) % (width + 200)) - 100;
          const sy = ((s * 73 + now * 0.16 + Math.sin(now * 0.004 + s) * 28) % height);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + 36 + intensity * 56, sy + 10 + intensity * 18);
          ctx.stroke();
        }
      }

      window.requestAnimationFrame(tick);
    }

    window.requestAnimationFrame(tick);
  })();
})();
