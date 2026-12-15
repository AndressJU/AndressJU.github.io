(() => {
  const LANG_KEY = "andres_portfolio_lang";
  const THEME_KEY = "andres_portfolio_theme";
  const VIEW_COOLDOWN_KEY = "andres_portfolio_last_view_ts";
  const VIEW_CACHE_KEY = "andres_portfolio_cached_views";
  const EMAIL = "andresjauregui802@gmail.com";

  const COUNTER_NAMESPACE = "andressju-github-io";
  const COUNTER_KEY = "portfolio-visits";

  let currentLang = localStorage.getItem(LANG_KEY) === "en" ? "en" : "es";
  let currentTheme = localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  let redrawMapCallback = null;

  function applyLanguage(lang) {
    currentLang = lang === "en" ? "en" : "es";
    localStorage.setItem(LANG_KEY, currentLang);
    document.documentElement.lang = currentLang;

    const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.es;

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key] !== undefined) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      if (dict[key] !== undefined) {
        el.innerHTML = dict[key];
      }
    });

    document.querySelectorAll(".lang-seg-btn").forEach((btn) => {
      const isMatch = btn.getAttribute("data-lang") === currentLang;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-pressed", String(isMatch));
    });

    updateThemeLabel();
    updateClock();
  }

  function updateThemeLabel() {
    const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.es;
    const labelEl = document.getElementById("themeTextLabel");
    if (labelEl) {
      labelEl.textContent = currentTheme === "dark" ? dict["theme.dark"] : dict["theme.light"];
    }
  }

  function applyTheme(theme) {
    currentTheme = theme === "light" ? "light" : "dark";
    localStorage.setItem(THEME_KEY, currentTheme);

    document.body.classList.toggle("light-theme", currentTheme === "light");
    document.body.classList.toggle("dark-theme", currentTheme === "dark");

    const switchBtn = document.getElementById("themeToggle");
    if (switchBtn) {
      switchBtn.setAttribute("aria-checked", String(currentTheme === "dark"));
    }

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", currentTheme === "light" ? "#f4f7fb" : "#090a0f");
    }

    updateThemeLabel();

    if (typeof redrawMapCallback === "function") {
      redrawMapCallback();
    }
  }

  function updateClock() {
    const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.es;
    const now = new Date();

    const dateEl = document.getElementById("liveDate");
    const timeEl = document.getElementById("liveTime");

    if (dateEl) {
      dateEl.textContent = new Intl.DateTimeFormat(dict.dateLocale, {
        month: "short",
        day: "2-digit",
        year: "numeric"
      }).format(now);
    }

    if (timeEl) {
      timeEl.textContent = new Intl.DateTimeFormat(dict.timeLocale, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      }).format(now);
    }
  }

  function initControls() {
    document.querySelectorAll(".lang-seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const selected = btn.getAttribute("data-lang");
        if (selected && selected !== currentLang) {
          applyLanguage(selected);
        }
      });
    });

    const themeBtn = document.getElementById("themeToggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        applyTheme(currentTheme === "dark" ? "light" : "dark");
      });
    }

    // Botón copiar email en el Hero
    const heroEmailBtn = document.getElementById("heroCopyEmailBtn");
    if (heroEmailBtn) {
      heroEmailBtn.addEventListener("click", () => {
        const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.es;
        const label = document.getElementById("heroEmailLabel");
        navigator.clipboard.writeText(EMAIL).then(() => {
          if (label) {
            label.textContent = dict["hero.ctaCopied"];
          }
          setTimeout(() => {
            const latestDict = TRANSLATIONS[currentLang] || TRANSLATIONS.es;
            if (label) {
              label.textContent = latestDict["hero.ctaContact"];
            }
          }, 2200);
        });
      });
    }

    // Botón copiar email en el Footer
    const emailBtn = document.getElementById("copyEmailFooterBtn");
    if (emailBtn) {
      emailBtn.addEventListener("click", () => {
        const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.es;
        const label = document.getElementById("footerEmailLabel");
        navigator.clipboard.writeText(EMAIL).then(() => {
          if (label) {
            label.textContent = dict["footer.emailCopied"];
            label.style.color = "var(--success)";
          }
          setTimeout(() => {
            const latestDict = TRANSLATIONS[currentLang] || TRANSLATIONS.es;
            if (label) {
              label.textContent = latestDict["footer.email"];
              label.style.color = "";
            }
          }, 2200);
        });
      });
    }
  }

  async function initViewCounter() {
    const countEl = document.getElementById("viewsCount");
    if (!countEl) return;

    const cached = localStorage.getItem(VIEW_CACHE_KEY);
    if (cached) {
      countEl.textContent = cached;
    }

    const COOLDOWN_MS = 12 * 60 * 60 * 1000;
    const now = Date.now();
    const lastVisit = Number(localStorage.getItem(VIEW_COOLDOWN_KEY) || 0);
    const isNewVisit = !lastVisit || (now - lastVisit) > COOLDOWN_MS;

    const primaryHitUrl = `https://api.counterapi.dev/v1/${COUNTER_NAMESPACE}/${COUNTER_KEY}/up`;
    const primaryGetUrl = `https://api.counterapi.dev/v1/${COUNTER_NAMESPACE}/${COUNTER_KEY}/`;
    const backupHitUrl = `https://abacus.jasoncameron.dev/hit/${COUNTER_NAMESPACE}/${COUNTER_KEY}`;
    const backupGetUrl = `https://abacus.jasoncameron.dev/get/${COUNTER_NAMESPACE}/${COUNTER_KEY}`;

    try {
      const targetUrl = isNewVisit ? primaryHitUrl : primaryGetUrl;
      const res = await fetch(targetUrl, { cache: "no-store" });
      if (!res.ok) throw new Error("Primary counter failed");
      const data = await res.json();
      const total = data.count ?? data.value;

      if (typeof total === "number") {
        countEl.textContent = total.toLocaleString();
        localStorage.setItem(VIEW_CACHE_KEY, String(total));
        if (isNewVisit) localStorage.setItem(VIEW_COOLDOWN_KEY, String(now));
        return;
      }
      throw new Error("Invalid payload");
    } catch (_) {
      try {
        const fallbackUrl = isNewVisit ? backupHitUrl : backupGetUrl;
        const res2 = await fetch(fallbackUrl, { cache: "no-store" });
        if (!res2.ok) throw new Error("Backup counter failed");
        const data2 = await res2.json();
        const total2 = data2.value ?? data2.count;

        if (typeof total2 === "number") {
          countEl.textContent = total2.toLocaleString();
          localStorage.setItem(VIEW_CACHE_KEY, String(total2));
          if (isNewVisit) localStorage.setItem(VIEW_COOLDOWN_KEY, String(now));
          return;
        }
      } catch (__) {
        countEl.textContent = String(Number(cached || 1));
      }
    }
  }

  /* =========================================================
     MAPA GEOGRÁFICO INTERACTIVO CENTRADO EN VALENCIA, ESPAÑA
  ========================================================= */
  function initInteractiveLocationMap() {
    const canvas = document.getElementById("locationMapCanvas");
    const stage = document.getElementById("mapStage");
    const tooltip = document.getElementById("locationTooltip");
    if (!canvas || !stage || typeof MAP_DOTS === "undefined") return;

    const ctx = canvas.getContext("2d");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const BASE_WIDTH = 1024.59;
    const BASE_HEIGHT = 482.987;
    const VALENCIA_COORDS = [498.35, 191.34];

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
      pressed: false,
      pressBoost: 0
    };

    const ripples = [];
    let valenciaDot = null;

    const particles = MAP_DOTS.map((point) => {
      const isValencia =
        Math.abs(point[0] - VALENCIA_COORDS[0]) < 0.1 &&
        Math.abs(point[1] - VALENCIA_COORDS[1]) < 0.1;

      const dot = {
        ox: point[0],
        oy: point[1],
        origX: 0,
        origY: 0,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        isValencia
      };

      if (isValencia) valenciaDot = dot;
      return dot;
    });

    function resize() {
      const rect = stage.getBoundingClientRect();
      width = Math.max(rect.width, 200);
      height = Math.max(rect.height, 130);
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const baseScale = Math.min(width / BASE_WIDTH, height / BASE_HEIGHT) * 0.95;
      const zoom = 4.2;
      const scale = baseScale * zoom;

      const offsetX = width / 2 - VALENCIA_COORDS[0] * scale;
      const offsetY = height / 2 - VALENCIA_COORDS[1] * scale;

      for (const p of particles) {
        p.origX = p.ox * scale + offsetX;
        p.origY = p.oy * scale + offsetY;
        if (p.x === 0 && p.y === 0) {
          p.x = p.origX;
          p.y = p.origY;
        }
      }
    }

    function updatePointer(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      pointer.x = clientX - rect.left;
      pointer.y = clientY - rect.top;
      pointer.active = true;
    }

    stage.addEventListener("pointermove", (e) => {
      updatePointer(e.clientX, e.clientY);
    });

    stage.addEventListener("pointerdown", (e) => {
      updatePointer(e.clientX, e.clientY);
      pointer.pressed = true;
      pointer.pressBoost = 1;
      ripples.push({
        x: pointer.x,
        y: pointer.y,
        radius: 6,
        alpha: 0.95
      });
    });

    window.addEventListener("pointerup", () => {
      pointer.pressed = false;
    });

    stage.addEventListener("pointerleave", () => {
      pointer.active = false;
      pointer.pressed = false;
      pointer.x = -9999;
      pointer.y = -9999;
      if (tooltip) tooltip.style.opacity = "0";
    });

    window.addEventListener("resize", resize);
    resize();

    function renderFrame(timeMs) {
      const t = timeMs * 0.002;
      const isDark = currentTheme === "dark";

      ctx.clearRect(0, 0, width, height);

      if (pointer.pressed) {
        pointer.pressBoost = Math.min(1.4, pointer.pressBoost + 0.08);
      } else {
        pointer.pressBoost = Math.max(0, pointer.pressBoost - 0.04);
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 4.2;
        rp.alpha *= 0.94;
        if (rp.alpha < 0.02) ripples.splice(i, 1);
      }

      if (pointer.active) {
        const glowR = 85 + pointer.pressBoost * 34;
        const grad = ctx.createRadialGradient(pointer.x, pointer.y, 4, pointer.x, pointer.y, glowR);
        const alphaCenter = pointer.pressed ? 0.34 : 0.2;
        grad.addColorStop(0, `rgba(56, 189, 248, ${alphaCenter})`);
        grad.addColorStop(0.55, "rgba(56, 189, 248, 0.08)");
        grad.addColorStop(1, "rgba(56, 189, 248, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      const influenceRadius = 68 + pointer.pressBoost * 26;

      for (const p of particles) {
        if (p.origX < -30 || p.origX > width + 30 || p.origY < -30 || p.origY > height + 30) {
          continue;
        }

        let targetX = p.origX;
        let targetY = p.origY;
        let proximity = 0;
        let rippleEnergy = 0;

        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dist = Math.hypot(dx, dy);

          if (dist < influenceRadius && dist > 0.001) {
            proximity = 1 - dist / influenceRadius;
            const force = (pointer.pressed ? 17 : 11) * proximity * proximity;
            targetX += (dx / dist) * force;
            targetY += (dy / dist) * force;
          }
        }

        for (const rp of ripples) {
          const dRp = Math.hypot(p.x - rp.x, p.y - rp.y);
          const band = Math.abs(dRp - rp.radius);
          if (band < 18) {
            rippleEnergy = Math.max(rippleEnergy, (1 - band / 18) * rp.alpha);
          }
        }

        p.vx = (p.vx + (targetX - p.x) * 0.16) * 0.76;
        p.vy = (p.vy + (targetY - p.y) * 0.16) * 0.76;
        p.x += p.vx;
        p.y += p.vy;

        if (p.isValencia) continue;

        const energy = Math.min(1, proximity + rippleEnergy * 1.15);
        const r = 1.85 + energy * 1.3;

        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);

        if (energy > 0.04) {
          const blueAlpha = Math.min(1, 0.38 + energy * 0.62);
          ctx.fillStyle = isDark
            ? `rgba(56, 189, 248, ${blueAlpha.toFixed(3)})`
            : `rgba(2, 132, 199, ${blueAlpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = isDark ? "rgba(148, 163, 184, 0.36)" : "rgba(71, 85, 105, 0.3)";
        }
        ctx.fill();
      }

      for (const rp of ripples) {
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(56, 189, 248, ${(rp.alpha * 0.55).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      if (valenciaDot) {
        const vx = valenciaDot.x;
        const vy = valenciaDot.y;
        const pulseOffset = reducedMotion ? 0 : Math.sin(t * 2.2) * 3.5;

        if (tooltip && pointer.active) {
          const distV = Math.hypot(pointer.x - vx, pointer.y - vy);
          if (distV < 24) {
            tooltip.style.opacity = "1";
            tooltip.style.left = `${vx}px`;
            tooltip.style.top = `${vy - 12}px`;
            tooltip.style.transform = "translate(-50%, -100%) scale(1)";
          } else {
            tooltip.style.opacity = "0";
            tooltip.style.transform = "translate(-50%, -100%) scale(0.92)";
          }
        }

        ctx.beginPath();
        ctx.arc(vx, vy, 18 + pulseOffset, 0, Math.PI * 2);
        ctx.strokeStyle = isDark ? "rgba(56, 189, 248, 0.25)" : "rgba(2, 132, 199, 0.28)";
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(vx, vy, 10 + pulseOffset * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? "rgba(56, 189, 248, 0.18)" : "rgba(2, 132, 199, 0.18)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(vx, vy, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? "#ffffff" : "#0f172a";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(vx, vy, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? "#38bdf8" : "#0284c7";
        ctx.fill();
      }

      if (!reducedMotion) {
        requestAnimationFrame(renderFrame);
      }
    }

    redrawMapCallback = () => renderFrame(performance.now());
    requestAnimationFrame(renderFrame);
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyLanguage(currentLang);
    applyTheme(currentTheme);
    initControls();
    initInteractiveLocationMap();
    initViewCounter();
    setInterval(updateClock, 1000);
  });
})();