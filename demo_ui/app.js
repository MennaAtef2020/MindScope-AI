/**
 * MindScope AI — Modular Bilingual (AR/EN, RTL/LTR) & Light/Dark Application
 */
(function () {
  "use strict";

  const API_BASE = "/api/v1";
  const LETTERS = ["ALL", "A", "B", "C", "D", "E", "F", "G", "H", "I", "K", "M", "O", "P", "R", "S", "T", "V"];
  const ROUTES = ["catalog", "analyzer", "rag", "screening", "system"];
  const STORAGE_KEYS = {
    lang: "mindscope_lang",
    theme: "mindscope_theme"
  };

  const i18n = window.MINDSCOPE_I18N;

  const state = {
    lang: "ar",
    theme: "light",
    route: "catalog",
    currentLetter: "ALL",
    currentCategory: "",
    searchQuery: "",
    allDisorders: [],
    disordersByCode: {},
    activeDetailCode: null,
    activeDetailData: null,
    lastAnalysisPayload: null,
    lastAnalysisResult: null,
    lastRagQuestion: null,
    lastRagResult: null,
    screeningToolsData: null,
    activeToolId: "PHQ-9",
    screeningAnswers: {},
    lastScreeningResult: null,
    systemData: null
  };

  /* ========================================================================
     Utilities
     ======================================================================== */

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function t(key, vars) {
    return i18n.t(state.lang, key, vars);
  }

  function debounce(fn, delay) {
    let timer = null;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  function showToast(message, type = "info") {
    const container = document.getElementById("toastContainer");
    if (!container || !message) return;

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.setAttribute("role", "status");

    const textSpan = document.createElement("span");
    textSpan.textContent = message;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "toast-close";
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => toast.remove());

    toast.appendChild(textSpan);
    toast.appendChild(closeBtn);
    container.appendChild(toast);

    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 3600);
  }

  function getInitialLang() {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get("lang");
    if (urlLang === "en" || urlLang === "ar") return urlLang;
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.lang);
      if (saved === "en" || saved === "ar") return saved;
    } catch (_) {}
    return "ar"; // Arabic default
  }

  function getInitialTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.theme);
      if (saved === "dark" || saved === "light") return saved;
    } catch (_) {}
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function getRouteFromHash() {
    const raw = (window.location.hash || "").replace(/^#\/?/, "").trim().toLowerCase();
    return ROUTES.includes(raw) ? raw : "catalog";
  }

  /* ========================================================================
     Theme & Language Management
     ======================================================================== */

  function applyTheme(theme, notify = false) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, state.theme);
    } catch (_) {}

    const btn = document.getElementById("themeToggleBtn");
    if (btn) {
      const label = state.theme === "dark" ? t("themeToggleToLight") : t("themeToggleToDark");
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
    }

    if (notify) {
      showToast(state.theme === "dark" ? t("toastThemeDark") : t("toastThemeLight"), "info");
    }
  }

  function applyStaticI18n() {
    const isEn = state.lang === "en";
    document.documentElement.lang = state.lang;
    document.documentElement.dir = isEn ? "ltr" : "rtl";
    document.body.dir = isEn ? "ltr" : "rtl";
    document.title = t("pageTitle");

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });

    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      if (key) el.setAttribute("aria-label", t(key));
    });

    const placeholders = {
      searchInput: "searchPlaceholder",
      symptomText: "symptomPlaceholder",
      durationInput: "durationPlaceholder",
      ragQuestion: "ragPlaceholder"
    };
    Object.entries(placeholders).forEach(([id, key]) => {
      const el = document.getElementById(id);
      if (el) el.placeholder = t(key);
    });

    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      const active = btn.getAttribute("data-lang-btn") === state.lang;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    const themeBtn = document.getElementById("themeToggleBtn");
    if (themeBtn) {
      const label = state.theme === "dark" ? t("themeToggleToLight") : t("themeToggleToDark");
      themeBtn.setAttribute("aria-label", label);
      themeBtn.setAttribute("title", label);
    }

    const menuBtn = document.getElementById("mobileMenuBtn");
    if (menuBtn) {
      const expanded = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-label", expanded ? t("menuCloseAria") : t("menuOpenAria"));
    }
  }

  async function setLanguage(lang, notify = false) {
    const nextLang = lang === "en" ? "en" : "ar";
    if (nextLang === state.lang && notify) return;
    state.lang = nextLang;
    try {
      localStorage.setItem(STORAGE_KEYS.lang, nextLang);
    } catch (_) {}

    applyStaticI18n();
    renderLetterBar();
    populateCategoryFilter();
    renderDisordersList();

    if (state.activeDetailCode) {
      await openDisorderByCode(state.activeDetailCode, false);
    }

    if (state.lastAnalysisPayload) {
      await runSymptomAnalysis(state.lastAnalysisPayload, false);
    }

    if (state.lastRagQuestion) {
      await runRagQuery(state.lastRagQuestion, false);
    }

    if (state.screeningToolsData) {
      renderScreeningQuestions();
      if (state.lastScreeningResult) {
        await submitScreening(false);
      }
    }

    if (state.systemData) {
      renderSystemOverview();
    }

    if (notify) {
      showToast(t("toastLangSwitched"), "success");
    }
  }

  /* ========================================================================
     Navigation & Routing (Preserves Language & Theme)
     ======================================================================== */

  function toggleMobileDrawer(forceState) {
    const drawer = document.getElementById("mobileDrawer");
    const menuBtn = document.getElementById("mobileMenuBtn");
    if (!drawer || !menuBtn) return;

    const isOpen = typeof forceState === "boolean" ? forceState : drawer.hidden;
    drawer.hidden = !isOpen;
    menuBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    menuBtn.setAttribute("aria-label", isOpen ? t("menuCloseAria") : t("menuOpenAria"));
  }

  function navigateTo(route, updateHash = true) {
    const targetRoute = ROUTES.includes(route) ? route : "catalog";
    state.route = targetRoute;

    document.querySelectorAll(".page-section").forEach((sec) => {
      const isMatch = sec.getAttribute("data-page") === targetRoute;
      sec.hidden = !isMatch;
      sec.classList.toggle("active", isMatch);
    });

    document.querySelectorAll(".nav-link[data-route]").forEach((link) => {
      link.classList.toggle("active", link.getAttribute("data-route") === targetRoute);
    });

    toggleMobileDrawer(false);

    if (updateHash && window.location.hash !== `#${targetRoute}`) {
      window.location.hash = `#${targetRoute}`;
    }

    if (targetRoute === "screening" && !state.screeningToolsData) {
      loadScreeningTool(false);
    }

    if (targetRoute === "system") {
      fetchSystemStatus(false);
    }
  }

  /* ========================================================================
     Page 1: ICD-11 A–Z Catalog
     ======================================================================== */

  function renderLetterBar() {
    const bar = document.getElementById("letterBar");
    if (!bar) return;
    bar.innerHTML = LETTERS.map((L) => {
      const label = L === "ALL" ? t("letterAll") : L;
      const active = state.currentLetter === L ? " active" : "";
      return `<button type="button" class="letter-btn${active}" data-letter="${L}">${escapeHtml(label)}</button>`;
    }).join("");

    bar.querySelectorAll(".letter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.currentLetter = btn.getAttribute("data-letter") || "ALL";
        renderLetterBar();
        renderDisordersList();
      });
    });
  }

  function populateCategoryFilter() {
    const select = document.getElementById("categoryFilter");
    if (!select) return;
    const prev = state.currentCategory;
    const categories = Array.from(
      new Set(state.allDisorders.map((d) => d.category).filter(Boolean))
    ).sort();

    select.innerHTML =
      `<option value="">${escapeHtml(t("allCategories"))}</option>` +
      categories
        .map((cat) => {
          const localized = i18n.localizeCategory(cat, state.lang);
          const selected = cat === prev ? " selected" : "";
          return `<option value="${escapeHtml(cat)}"${selected}>${escapeHtml(localized)}</option>`;
        })
        .join("");
  }

  async function loadAllDisorders() {
    const container = document.getElementById("disordersList");
    try {
      const res = await fetch(`${API_BASE}/disorders?_t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      state.allDisorders = Array.isArray(data.disorders) ? data.disorders : [];
      state.disordersByCode = {};
      state.allDisorders.forEach((d) => {
        state.disordersByCode[d.icd11_code] = d;
      });
      populateCategoryFilter();
      renderDisordersList();
    } catch (_) {
      if (container) {
        container.innerHTML = `<div class="card static-card"><p>${escapeHtml(t("toastServerError"))}</p></div>`;
      }
      showToast(t("toastServerError"), "error");
    }
  }

  function getFilteredDisorders() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.allDisorders.filter((d) => {
      if (state.currentLetter !== "ALL" && (d.alphabet_group || "").toUpperCase() !== state.currentLetter) {
        return false;
      }
      if (state.currentCategory && d.category !== state.currentCategory) {
        return false;
      }
      if (q) {
        const hay = [
          d.icd11_code,
          d.name_en,
          d.name_ar,
          d.category,
          i18n.localizeCategory(d.category, "ar"),
          d.definition_en,
          d.definition_ar
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderDisordersList() {
    const container = document.getElementById("disordersList");
    const meta = document.getElementById("catalogMeta");
    if (!container) return;

    const filtered = getFilteredDisorders();
    if (meta) {
      meta.textContent = t("resultsCount", { count: filtered.length, total: state.allDisorders.length });
    }

    if (!filtered.length) {
      container.innerHTML = `<div class="card static-card"><p class="muted">${escapeHtml(t("emptyDisorders"))}</p></div>`;
      return;
    }

    container.innerHTML = filtered
      .map((d) => {
        const title = state.lang === "en"
          ? i18n.localizeText(d.name_en || d.name_ar, "en")
          : i18n.localizeText(d.name_ar || d.name_en, "ar");
        const sub = state.lang === "en"
          ? i18n.localizeText(d.name_ar || "", "ar")
          : i18n.localizeText(d.name_en || "", "en");
        const category = i18n.localizeCategory(d.category || "", state.lang);

        return `
          <article class="item-card" tabindex="0" role="button" data-code="${escapeHtml(d.icd11_code)}">
            <span class="code-tag">${escapeHtml(d.icd11_code)}</span>
            <h3>${escapeHtml(title)}</h3>
            ${sub ? `<p class="muted"><strong>${escapeHtml(sub)}</strong></p>` : ""}
            <div class="card-cat-badge">${escapeHtml(category)}</div>
          </article>
        `;
      })
      .join("");

    container.querySelectorAll(".item-card[data-code]").forEach((card) => {
      const code = card.getAttribute("data-code");
      card.addEventListener("click", () => openDisorderByCode(code, true));
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openDisorderByCode(code, true);
        }
      });
    });
  }

  async function openDisorderByCode(code, scrollIntoView = true) {
    const panel = document.getElementById("disorderDetail");
    if (!panel || !code) return;

    state.activeDetailCode = code;
    panel.classList.remove("hidden");
    panel.innerHTML = `<p class="muted">${escapeHtml(t("detailLoading"))}</p>`;

    let d = state.disordersByCode[code] || null;
    try {
      const res = await fetch(`${API_BASE}/disorders/${encodeURIComponent(code)}?lang=${state.lang}&_t=${Date.now()}`, {
        cache: "no-store"
      });
      if (res.ok) {
        d = await res.json();
      }
    } catch (_) {}

    if (!d) {
      panel.innerHTML = `<p>${escapeHtml(t("detailNotFound", { code }))}</p>`;
      return;
    }

    state.activeDetailData = d;
    renderDisorderDetail(d);
    if (scrollIntoView) {
      panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  function renderDisorderDetail(d) {
    const panel = document.getElementById("disorderDetail");
    if (!panel) return;
    const lang = state.lang;
    const isEn = lang === "en";

    const title = isEn
      ? i18n.localizeText(d.name_en || d.name_ar, "en")
      : i18n.localizeText(d.name_ar || d.name_en, "ar");
    const altName = isEn
      ? i18n.localizeText(d.name_ar || "", "ar")
      : i18n.localizeText(d.name_en || "", "en");

    const defText = i18n.localizeField(d, "definition", lang);
    const coreList = i18n.localizeField(d, "core_symptoms", lang);
    const diffList = i18n.localizeField(d, "differential_diagnosis", lang);
    const assocList = i18n.localizeField(d, "associated_symptoms", lang);
    const treatText = i18n.localizeField(d, "treatment_overview", lang);
    const warnList = i18n.localizeField(d, "risk_and_warning_signs", lang);
    const screeningTools = (d.screening_tools || d.recommended_screening || [])
      .map((s) => i18n.localizeScreeningTool(s, lang))
      .filter(Boolean);

    const renderList = (arr, emptyKey) => {
      if (!Array.isArray(arr) || !arr.length) {
        return `<p class="muted">${escapeHtml(t(emptyKey))}</p>`;
      }
      return `<ul class="detail-list">${arr.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
    };

    const assocBlock = Array.isArray(assocList) && assocList.length
      ? `<div class="detail-block"><h3>${escapeHtml(t("detailAssoc"))}</h3>${renderList(assocList, "detailNoAssoc")}</div>`
      : "";

    const screeningBlock = screeningTools.length
      ? `<div class="detail-block"><h3>${escapeHtml(t("detailScreening"))}</h3><p>${escapeHtml(screeningTools.join(" • "))}</p></div>`
      : "";

    panel.innerHTML = `
      <div class="detail-header">
        <div>
          <span class="code-tag">${escapeHtml(d.icd11_code || "")}</span>
          <h2>
            ${escapeHtml(title)}
            ${altName ? `<span class="detail-alt-name">(${escapeHtml(altName)})</span>` : ""}
          </h2>
          <p class="detail-cat">
            <strong>${escapeHtml(t("detailCategory"))}</strong>
            ${escapeHtml(i18n.localizeCategory(d.category || "", lang) || t("detailUnspecified"))}
          </p>
        </div>
        <div class="detail-header-actions">
          <button type="button" id="askRagFromDetailBtn" class="btn btn-primary">${escapeHtml(t("detailAskRagBtn"))}</button>
          <button type="button" id="closeDetailBtn" class="btn btn-secondary">${escapeHtml(t("detailClose"))} ✕</button>
        </div>
      </div>

      <div class="detail-block">
        <h3>${escapeHtml(t("detailDef"))}</h3>
        <p>${escapeHtml(defText || t("detailNoDef"))}</p>
      </div>

      <div class="detail-grid">
        <div class="detail-block">
          <h3>${escapeHtml(t("detailCore"))}</h3>
          ${renderList(coreList, "detailNoCore")}
        </div>
        <div class="detail-block">
          <h3>${escapeHtml(t("detailDiff"))}</h3>
          ${renderList(diffList, "detailNoDiff")}
        </div>
      </div>

      ${assocBlock}

      <div class="detail-block">
        <h3>${escapeHtml(t("detailTreat"))}</h3>
        <p>${escapeHtml(treatText || t("detailNoTreat"))}</p>
      </div>

      <div class="detail-block warning-box">
        <h3>${escapeHtml(t("detailWarn"))}</h3>
        ${renderList(warnList, "detailNoWarn")}
      </div>

      ${screeningBlock}

      <p class="detail-ref"><small>${escapeHtml(t("detailRef"))} ${escapeHtml(d.source_ref || "WHO ICD-11")}</small></p>
    `;

    document.getElementById("closeDetailBtn")?.addEventListener("click", closeDetail);
    document.getElementById("askRagFromDetailBtn")?.addEventListener("click", () => {
      const q = isEn
        ? `What are the symptoms and management of ${d.name_en || title}?`
        : `ما هي أعراض ${title} وطرق التعامل معه؟`;
      const input = document.getElementById("ragQuestion");
      if (input) input.value = q;
      navigateTo("rag");
      runRagQuery(q, true);
    });
  }

  function closeDetail() {
    state.activeDetailCode = null;
    state.activeDetailData = null;
    const panel = document.getElementById("disorderDetail");
    if (panel) {
      panel.classList.add("hidden");
      panel.innerHTML = "";
    }
  }

  /* ========================================================================
     Page 2: Symptom Analyzer
     ======================================================================== */

  async function runSymptomAnalysis(payload, showFeedback = true) {
    const btn = document.getElementById("analyzeBtn");
    const btnText = btn?.querySelector("span");
    if (btn) btn.disabled = true;
    if (btnText) btnText.textContent = t("analyzingBtn");

    try {
      const reqBody = { ...payload, language: state.lang };
      const res = await fetch(`${API_BASE}/analyze-symptoms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reqBody)
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      state.lastAnalysisPayload = payload;
      state.lastAnalysisResult = data;
      renderAnalysisResult(data);
      if (showFeedback) {
        showToast(t("toastAnalysisDone"), "success");
      }
    } catch (_) {
      showToast(t("toastServerError"), "error");
    } finally {
      if (btn) btn.disabled = false;
      if (btnText) btnText.textContent = t("analyzeBtn");
    }
  }

  function getLocalizedSeverityLabel(sevKey) {
    const map = {
      mild: t("severityMild"),
      moderate: t("severityModerate"),
      severe: t("severitySevere")
    };
    return map[sevKey] || sevKey || (state.lang === "en" ? "Not specified" : "غير محدد");
  }

  function getLocalizedModelLabel(modelKey) {
    const map = {
      hybrid: t("modelHybrid"),
      transformer: t("modelTransformer"),
      lstm: t("modelLstm"),
      ml: t("modelMl")
    };
    return map[modelKey] || modelKey;
  }

  function renderAnalysisResult(data) {
    const lang = state.lang;
    const isEn = lang === "en";
    const banner = document.getElementById("safetyBanner");
    const out = document.getElementById("analysisOutput");
    if (!banner || !out) return;

    const isCrisis = Boolean(data.safety?.crisis_detected);
    const guidanceText = isEn
      ? (data.safety?.guidance_en || (isCrisis ? t("safetyCrisisFallback") : t("safetyNormalFallback")))
      : (data.safety?.guidance_ar || (isCrisis ? t("safetyCrisisFallback") : t("safetyNormalFallback")));

    banner.className = isCrisis ? "card safety-banner crisis-alert" : "card safety-banner";
    banner.innerHTML = `<strong>${escapeHtml(t("safetyTitle"))}</strong><p>${escapeHtml(guidanceText)}</p>`;

    const symItems = (data.extracted_symptoms || [])
      .map((s) => {
        const label = isEn ? s.label_en : i18n.localizeText(s.label_ar || s.label_en, "ar");
        return `<li>${escapeHtml(label)} — <strong>${escapeHtml(t("presentStatus"))}</strong></li>`;
      })
      .join("");

    const sevVal = getLocalizedSeverityLabel(state.lastAnalysisPayload?.severity);
    const modelVal = getLocalizedModelLabel(data.model_used || state.lastAnalysisPayload?.model_choice || "hybrid");

    const symCard = `
      <article class="item-card static-card">
        <h3>${escapeHtml(t("extractedTitle"))}</h3>
        ${symItems ? `<ul class="detail-list">${symItems}</ul>` : `<p class="muted">${escapeHtml(t("extractedEmpty"))}</p>`}
        <p><strong>${escapeHtml(t("durationSummary"))}</strong> ${escapeHtml(data.context_summary?.duration || "")}</p>
        <p><strong>${escapeHtml(t("severitySummary"))}</strong> ${escapeHtml(sevVal)}</p>
        <p><strong>${escapeHtml(t("modelUsedSummary"))}</strong> ${escapeHtml(modelVal)}</p>
      </article>
    `;

    const candCards = (data.overlapping_categories || [])
      .map((c) => {
        const name = isEn
          ? i18n.localizeText(c.name_en || c.name_ar, "en")
          : i18n.localizeText(c.name_ar || c.name_en, "ar");
        const subName = isEn
          ? i18n.localizeText(c.name_ar || "", "ar")
          : i18n.localizeText(c.name_en || "", "en");
        const notes = isEn
          ? (c.differential_notes_en || c.differential_notes || "")
          : i18n.localizeText(c.differential_notes || "", "ar");
        const pct = Math.max(0, Math.min(100, Math.round((Number(c.relevance_score) || 0) * 100)));
        const tools = (c.screening_tools || [])
          .map((tool) => i18n.localizeScreeningTool(tool, lang))
          .filter(Boolean)
          .join(" • ");

        return `
          <article class="item-card" data-open-code="${escapeHtml(c.icd11_code)}">
            <span class="code-tag">${escapeHtml(c.icd11_code)} • ${escapeHtml(t("relevanceLabel"))}: ${pct}%</span>
            <div class="relevance-bar-track"><div class="relevance-bar-fill" style="width: ${pct}%"></div></div>
            <h3>${escapeHtml(name)}</h3>
            ${subName ? `<p class="muted"><strong>${escapeHtml(subName)}</strong></p>` : ""}
            ${notes ? `<p>${escapeHtml(notes)}</p>` : ""}
            ${tools ? `<p class="muted"><small><strong>${escapeHtml(t("screeningToolsLabel"))}</strong> ${escapeHtml(tools)}</small></p>` : ""}
            <div class="card-cat-badge">${escapeHtml(t("openInCatalog"))} →</div>
          </article>
        `;
      })
      .join("");

    out.innerHTML = symCard + candCards;
    out.querySelectorAll("[data-open-code]").forEach((el) => {
      el.addEventListener("click", () => {
        const code = el.getAttribute("data-open-code");
        navigateTo("catalog");
        openDisorderByCode(code, true);
      });
    });
  }

  /* ========================================================================
     Page 3: Reference Q&A (RAG)
     ======================================================================== */

  async function runRagQuery(question, showFeedback = true) {
    const btn = document.getElementById("ragAskBtn");
    const btnText = btn?.querySelector("span");
    if (btn) btn.disabled = true;
    if (btnText) btnText.textContent = t("ragAskingBtn");

    try {
      const res = await fetch(`${API_BASE}/rag/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, top_k: 3, language: state.lang })
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      state.lastRagQuestion = question;
      state.lastRagResult = data;
      renderRagAnswer(data);
      if (showFeedback) {
        showToast(t("toastRagDone"), "success");
      }
    } catch (_) {
      showToast(t("toastServerError"), "error");
    } finally {
      if (btn) btn.disabled = false;
      if (btnText) btnText.textContent = t("ragAskBtn");
    }
  }

  function renderRagAnswer(data) {
    const panel = document.getElementById("ragAnswer");
    if (!panel) return;
    const isEn = state.lang === "en";
    panel.classList.remove("hidden");

    const modeMap = {
      llm_rag: t("ragModeLlm"),
      extractive_rag_local: t("ragModeLocal"),
      rag_fallback: t("ragModeFallback")
    };
    const modeLabel = modeMap[data.mode] || data.mode || "";

    const citationsHtml = (data.citations || [])
      .map((c) => {
        const primary = isEn ? (c.name_en || c.name_ar) : (c.name_ar || c.name_en);
        const secondary = isEn ? c.name_ar : c.name_en;
        return `
          <li class="citation-item">
            <div>
              <span class="code-tag">${escapeHtml(c.icd11_code)}</span>
              <strong>${escapeHtml(primary)}</strong>
              ${secondary ? `<span class="muted">(${escapeHtml(secondary)})</span>` : ""}
              <div class="muted"><small>${escapeHtml(c.source_ref || "WHO ICD-11")}</small></div>
            </div>
            <button type="button" class="btn btn-secondary" data-rag-code="${escapeHtml(c.icd11_code)}">${escapeHtml(t("openInCatalog"))}</button>
          </li>
        `;
      })
      .join("");

    panel.innerHTML = `
      <div class="rag-answer-header">
        <h3>${escapeHtml(t("ragSummaryTitle"))}</h3>
        ${modeLabel ? `<span class="code-tag">${escapeHtml(t("ragModeLabel"))} ${escapeHtml(modeLabel)}</span>` : ""}
      </div>
      <p class="rag-answer-text">${escapeHtml(data.answer_summary || "")}</p>
      <h4>${escapeHtml(t("ragSourcesTitle"))}</h4>
      <ul class="citation-list">${citationsHtml}</ul>
      <p class="muted"><small>${escapeHtml(data.disclaimer || "")}</small></p>
    `;

    panel.querySelectorAll("[data-rag-code]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.getAttribute("data-rag-code");
        navigateTo("catalog");
        openDisorderByCode(code, true);
      });
    });
  }

  /* ========================================================================
     Page 4: Screening Scales (PHQ-9 / GAD-7)
     ======================================================================== */

  async function loadScreeningTool(showFeedback = true) {
    const toolSelect = document.getElementById("toolSelect");
    const loadBtn = document.getElementById("loadToolBtn");
    const toolId = toolSelect?.value || "PHQ-9";

    if (loadBtn) {
      loadBtn.disabled = true;
      loadBtn.textContent = t("loadingToolBtn");
    }

    try {
      const res = await fetch(`${API_BASE}/screening/tools?_t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      state.screeningToolsData = data.tools || {};
      state.activeToolId = toolId;
      state.screeningAnswers = {};
      state.lastScreeningResult = null;
      document.getElementById("screeningResult")?.classList.add("hidden");
      renderScreeningQuestions();
      if (showFeedback) {
        showToast(t("toastToolLoaded"), "info");
      }
    } catch (_) {
      showToast(t("toastServerError"), "error");
    } finally {
      if (loadBtn) {
        loadBtn.disabled = false;
        loadBtn.textContent = t("loadToolBtn");
      }
    }
  }

  function updateScreeningProgress() {
    const tool = state.screeningToolsData?.[state.activeToolId];
    const wrap = document.getElementById("screeningProgressWrap");
    const textEl = document.getElementById("screeningProgressText");
    const barEl = document.getElementById("screeningProgressBar");
    if (!tool || !wrap || !textEl || !barEl) return;

    const total = tool.questions.length;
    const answered = tool.questions.filter((q) => state.screeningAnswers[q.id] !== undefined).length;
    const pct = total ? Math.round((answered / total) * 100) : 0;

    wrap.classList.remove("hidden");
    textEl.textContent = t("screeningProgress", { answered, total });
    barEl.style.width = `${pct}%`;
  }

  function renderScreeningQuestions() {
    const tool = state.screeningToolsData?.[state.activeToolId];
    const qDiv = document.getElementById("screeningQuestions");
    const actions = document.getElementById("screeningActions");
    if (!tool || !qDiv || !actions) return;

    const isEn = state.lang === "en";
    const tName = isEn ? (tool.name_en || tool.name) : i18n.localizeText(tool.name_ar || tool.name, "ar");
    const tDesc = isEn ? (tool.description_en || tool.description) : i18n.localizeText(tool.description_ar || tool.description, "ar");

    const questionsHtml = tool.questions
      .map((q) => {
        const qText = isEn ? q.text_en : i18n.localizeText(q.text_ar, "ar");
        const selectedVal = state.screeningAnswers[q.id];
        const answeredClass = selectedVal !== undefined ? " answered" : "";

        const optionsHtml = tool.scale
          .map((opt) => {
            const label = isEn ? (opt.label_en || opt.label_ar) : i18n.localizeText(opt.label_ar, "ar");
            const isChecked = selectedVal === opt.value;
            return `
              <label class="q-option-label${isChecked ? " selected" : ""}">
                <input type="radio" name="screening_${escapeHtml(q.id)}" value="${opt.value}" ${isChecked ? "checked" : ""} />
                <span>${escapeHtml(label)} (${opt.value})</span>
              </label>
            `;
          })
          .join("");

        return `
          <div class="q-box${answeredClass}" data-qid="${escapeHtml(q.id)}">
            <p class="q-title">${escapeHtml(qText)}</p>
            <div class="q-options">${optionsHtml}</div>
          </div>
        `;
      })
      .join("");

    qDiv.innerHTML = `
      <div class="screening-intro">
        <h3>${escapeHtml(tName)}</h3>
        <p>${escapeHtml(tDesc)}</p>
      </div>
      ${questionsHtml}
    `;

    qDiv.querySelectorAll(".q-box").forEach((box) => {
      const qid = box.getAttribute("data-qid");
      box.querySelectorAll('input[type="radio"]').forEach((radio) => {
        radio.addEventListener("change", () => {
          state.screeningAnswers[qid] = Number(radio.value);
          box.classList.add("answered");
          box.querySelectorAll(".q-option-label").forEach((lbl) => lbl.classList.remove("selected"));
          radio.closest(".q-option-label")?.classList.add("selected");
          updateScreeningProgress();
        });
      });
    });

    actions.classList.remove("hidden");
    updateScreeningProgress();
  }

  async function submitScreening(showFeedback = true) {
    const tool = state.screeningToolsData?.[state.activeToolId];
    if (!tool) return;

    const missing = tool.questions.filter((q) => state.screeningAnswers[q.id] === undefined).length;
    if (missing > 0) {
      showToast(t("toastIncompleteScreening", { remaining: missing }), "warning");
      return;
    }

    const btn = document.getElementById("submitScreeningBtn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = t("submittingScreeningBtn");
    }

    try {
      const payloadAnswers = { ...state.screeningAnswers, _lang: state.lang };
      const res = await fetch(`${API_BASE}/screening/evaluate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tool_id: state.activeToolId,
          answers: payloadAnswers,
          language: state.lang
        })
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const out = await res.json();
      state.lastScreeningResult = out;
      renderScreeningResult(out);
      if (showFeedback) {
        showToast(t("toastScreeningDone"), "success");
      }
    } catch (_) {
      showToast(t("toastServerError"), "error");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = t("submitScreeningBtn");
      }
    }
  }

  function renderScreeningResult(out) {
    const rDiv = document.getElementById("screeningResult");
    if (!rDiv) return;

    const bandKey = out.band_key || "moderate";
    const maxScore = out.max_score || (state.activeToolId === "GAD-7" ? 21 : 27);
    rDiv.className = `card screening-result severity-${bandKey}`;
    rDiv.innerHTML = `
      <div class="score-summary-row">
        <div class="score-badge-big">${escapeHtml(out.total_score)} / ${escapeHtml(maxScore)}</div>
        <div>
          <div class="muted"><small>${escapeHtml(t("screeningBandLabel"))}</small></div>
          <h3 style="margin: 2px 0 0;">${escapeHtml(out.band_level)}</h3>
        </div>
      </div>
      <p>${escapeHtml(out.guidance)}</p>
      <p class="muted"><small>${escapeHtml(out.disclaimer)}</small></p>
    `;
    rDiv.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  /* ========================================================================
     Page 5: System & Models Telemetry
     ======================================================================== */

  async function fetchSystemStatus(showFeedback = false) {
    const grid = document.getElementById("systemOverviewGrid");
    if (grid && !state.systemData) {
      grid.innerHTML = `<div class="stat-card"><p class="muted">${escapeHtml(t("loadingSystem"))}</p></div>`;
    }
    try {
      const [healthRes, microRes, modelsRes] = await Promise.all([
        fetch(`${API_BASE}/health?_t=${Date.now()}`, { cache: "no-store" }),
        fetch(`${API_BASE}/microservices/status?_t=${Date.now()}`, { cache: "no-store" }),
        fetch(`${API_BASE}/models?_t=${Date.now()}`, { cache: "no-store" })
      ]);
      const health = healthRes.ok ? await healthRes.json() : {};
      const micro = microRes.ok ? await microRes.json() : {};
      const models = modelsRes.ok ? await modelsRes.json() : {};
      state.systemData = { health, micro, models };
      renderSystemOverview();
      if (showFeedback) {
        showToast(t("toastSystemRefreshed"), "success");
      }
    } catch (_) {
      showToast(t("toastServerError"), "error");
    }
  }

  function renderSystemOverview() {
    const grid = document.getElementById("systemOverviewGrid");
    const modelsCard = document.getElementById("modelsComparisonCard");
    if (!grid || !modelsCard || !state.systemData) return;

    const { health, micro, models } = state.systemData;
    const isMongo = Boolean(health.mongo?.connected);
    const services = micro.flask_services || {};

    const svcRows = [
      { key: "data_handling_api", label: t("svcDataName") },
      { key: "preprocessing_api", label: t("svcPreprocessName") },
      { key: "model_api", label: t("svcModelName") }
    ]
      .map((s) => {
        const online = Boolean(services[s.key]?.online);
        const pillClass = online ? "ok" : "standby";
        const pillLabel = online ? t("statusOnline") : t("statusOffline");
        return `
          <div class="svc-row">
            <span>${escapeHtml(s.label)}</span>
            <span class="status-pill ${pillClass}">${escapeHtml(pillLabel)}</span>
          </div>
        `;
      })
      .join("");

    grid.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">${escapeHtml(t("cardGatewayTitle"))}</div>
        <div class="stat-value"><span class="status-pill ok">${escapeHtml(t("statusOnline"))}</span></div>
        <p class="muted" style="margin: 8px 0 0;"><small>${escapeHtml(health.version || "v11")}</small></p>
      </div>
      <div class="stat-card">
        <div class="stat-label">${escapeHtml(t("cardDbTitle"))}</div>
        <div class="stat-value">
          <span class="status-pill ${isMongo ? "ok" : "standby"}">
            ${escapeHtml(isMongo ? t("statusConnected") : t("statusJsonFallback"))}
          </span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-label">${escapeHtml(t("cardDisordersTitle"))}</div>
        <div class="stat-value">${escapeHtml(health.disorders_loaded ?? state.allDisorders.length)}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">${escapeHtml(t("cardServicesTitle"))}</div>
        <div class="svc-list">${svcRows}</div>
      </div>
    `;

    const comparison = models.comparison?.models || {};
    const modelEntries = Object.entries(comparison);
    const modelLabels = {
      tfidf_logistic_regression: t("modelMl"),
      bilstm_rnn_pytorch: t("modelLstm"),
      transformer_biobert_hybrid: t("modelTransformer"),
      hybrid_ensemble: t("modelHybrid")
    };

    if (!modelEntries.length) {
      modelsCard.innerHTML = `<h3>${escapeHtml(t("modelsComparisonTitle"))}</h3><p class="muted">—</p>`;
      return;
    }

    const metricCards = modelEntries
      .map(([key, m]) => {
        const title = modelLabels[key] || key;
        if (m.status && m.status !== "trained") {
          return `
            <div class="model-metric-card">
              <h4>${escapeHtml(title)}</h4>
              <span class="status-pill standby">${escapeHtml(t("modelUnavailable"))}</span>
            </div>
          `;
        }
        const top1 = Math.round((Number(m.top_1_accuracy) || 0) * 100);
        const top3 = Math.round((Number(m.top_3_accuracy) || 0) * 100);
        const f1 = Math.round((Number(m.f1_macro) || 0) * 100);

        return `
          <div class="model-metric-card">
            <h4>${escapeHtml(title)}</h4>
            <div class="metric-row"><span>${escapeHtml(t("metricTop1"))}</span><strong>${top1}%</strong></div>
            <div class="relevance-bar-track"><div class="relevance-bar-fill" style="width:${top1}%"></div></div>
            <div class="metric-row"><span>${escapeHtml(t("metricTop3"))}</span><strong>${top3}%</strong></div>
            <div class="relevance-bar-track"><div class="relevance-bar-fill" style="width:${top3}%"></div></div>
            <div class="metric-row"><span>${escapeHtml(t("metricF1"))}</span><strong>${f1}%</strong></div>
            <div class="relevance-bar-track"><div class="relevance-bar-fill" style="width:${f1}%"></div></div>
          </div>
        `;
      })
      .join("");

    modelsCard.innerHTML = `
      <h3>${escapeHtml(t("modelsComparisonTitle"))}</h3>
      <div class="models-grid">${metricCards}</div>
    `;
  }

  /* ========================================================================
     Event Binding & Initialization
     ======================================================================== */

  function bindEvents() {
    // Language Switcher Buttons
    document.querySelectorAll("[data-lang-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = btn.getAttribute("data-lang-btn");
        setLanguage(next, true);
      });
    });

    // Theme Toggle Button
    document.getElementById("themeToggleBtn")?.addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark", true);
    });

    // Mobile Menu Toggle
    document.getElementById("mobileMenuBtn")?.addEventListener("click", () => {
      toggleMobileDrawer();
    });

    // Route Links (Navbar, Brand, Footer)
    document.querySelectorAll("[data-route]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const route = link.getAttribute("data-route");
        navigateTo(route, true);
      });
    });

    window.addEventListener("hashchange", () => {
      navigateTo(getRouteFromHash(), false);
    });

    // Catalog Search & Filters
    const searchInput = document.getElementById("searchInput");
    searchInput?.addEventListener(
      "input",
      debounce(() => {
        state.searchQuery = searchInput.value;
        renderDisordersList();
      }, 150)
    );

    const categoryFilter = document.getElementById("categoryFilter");
    categoryFilter?.addEventListener("change", () => {
      state.currentCategory = categoryFilter.value;
      renderDisordersList();
    });

    document.getElementById("clearFiltersBtn")?.addEventListener("click", () => {
      state.currentLetter = "ALL";
      state.currentCategory = "";
      state.searchQuery = "";
      if (searchInput) searchInput.value = "";
      if (categoryFilter) categoryFilter.value = "";
      renderLetterBar();
      renderDisordersList();
    });

    // Analyzer Quick Examples & Form Submit
    document.querySelectorAll("[data-symptom-example]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const idx = chip.getAttribute("data-symptom-example");
        const box = document.getElementById("symptomText");
        if (box) box.value = t(`example${idx}Text`);
      });
    });

    document.getElementById("analyzerForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = document.getElementById("symptomText")?.value.trim() || "";
      if (!text) {
        showToast(t("toastEmptySymptom"), "warning");
        document.getElementById("symptomText")?.focus();
        return;
      }
      const duration = document.getElementById("durationInput")?.value.trim() || null;
      const severity = document.getElementById("severityInput")?.value.trim() || null;
      const model_choice = document.getElementById("modelChoiceSelect")?.value || "hybrid";
      runSymptomAnalysis({ text, duration, severity, model_choice }, true);
    });

    // RAG Quick Examples & Form Submit
    document.querySelectorAll("[data-rag-example]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const idx = chip.getAttribute("data-rag-example");
        const box = document.getElementById("ragQuestion");
        if (box) box.value = t(`ragEx${idx}Text`);
      });
    });

    document.getElementById("ragForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const question = document.getElementById("ragQuestion")?.value.trim() || "";
      if (!question) {
        showToast(t("toastEmptyRag"), "warning");
        document.getElementById("ragQuestion")?.focus();
        return;
      }
      runRagQuery(question, true);
    });

    // Screening Controls
    document.getElementById("loadToolBtn")?.addEventListener("click", () => loadScreeningTool(true));
    document.getElementById("toolSelect")?.addEventListener("change", () => loadScreeningTool(false));
    document.getElementById("submitScreeningBtn")?.addEventListener("click", () => submitScreening(true));
    document.getElementById("resetScreeningBtn")?.addEventListener("click", () => {
      state.screeningAnswers = {};
      state.lastScreeningResult = null;
      document.getElementById("screeningResult")?.classList.add("hidden");
      renderScreeningQuestions();
    });

    // System Refresh
    document.getElementById("refreshSystemBtn")?.addEventListener("click", () => fetchSystemStatus(true));
  }

  function init() {
    state.lang = getInitialLang();
    state.theme = getInitialTheme();
    state.route = getRouteFromHash();

    applyTheme(state.theme, false);
    applyStaticI18n();
    renderLetterBar();
    bindEvents();
    navigateTo(state.route, false);
    loadAllDisorders();
  }

  init();
})();
