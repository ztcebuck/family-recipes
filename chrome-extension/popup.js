/* ============================================================================
   Chrome Extension Popup Controller
   Connects active recipe tab -> Localhost (8090) or GitHub Pages
   ============================================================================ */
(function () {
  "use strict";

  const LOCAL_BASE_URL = "http://localhost:8090/";
  const CLOUD_BASE_URL = "https://ztcebuck.github.io/family-recipes/";
  const STORAGE_TARGET_KEY = "familyRecipesExt_targetMode";

  let targetMode = "local"; // 'local' | 'cloud'
  let activeTabUrl = "";
  let extractedPayload = null;
  let lastSavedRecipeId = null;

  const $ = (id) => document.getElementById(id);

  function getTargetBaseUrl() {
    return targetMode === "cloud" ? CLOUD_BASE_URL : LOCAL_BASE_URL;
  }

  function encodeUtf8Base64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function showOnlySection(sectionId) {
    ["stateLoading", "stateUnsupported", "stateNoRecipe", "stateFound", "stateSaved"].forEach((id) => {
      const el = $(id);
      if (el) el.classList.toggle("hidden", id !== sectionId);
    });
  }

  function updateTargetButtons() {
    const localBtn = $("targetLocalBtn");
    const cloudBtn = $("targetCloudBtn");
    if (localBtn) localBtn.classList.toggle("active", targetMode === "local");
    if (cloudBtn) cloudBtn.classList.toggle("active", targetMode === "cloud");

    const saveLocalBtn = $("saveDirectLocalBtn");
    const openCloudBtn = $("openCloudPrefilledBtn");
    const openEditBtn = $("openEditInSiteBtn");
    if (saveLocalBtn) saveLocalBtn.classList.toggle("hidden", targetMode !== "local");
    if (openCloudBtn) openCloudBtn.classList.toggle("hidden", targetMode !== "cloud");
    if (openEditBtn) openEditBtn.classList.toggle("hidden", targetMode !== "local");
  }

  function saveTargetMode(mode) {
    targetMode = mode === "cloud" ? "cloud" : "local";
    updateTargetButtons();
    try {
      chrome.storage.local.set({ [STORAGE_TARGET_KEY]: targetMode });
    } catch (_) {}
  }

  function loadTargetMode() {
    return new Promise((resolve) => {
      try {
        chrome.storage.local.get([STORAGE_TARGET_KEY], (res) => {
          if (res && (res[STORAGE_TARGET_KEY] === "cloud" || res[STORAGE_TARGET_KEY] === "local")) {
            targetMode = res[STORAGE_TARGET_KEY];
          }
          resolve();
        });
      } catch (_) {
        resolve();
      }
    });
  }

  function buildEditedRecipeObject() {
    if (!extractedPayload || !extractedPayload.recipe) return null;
    const catSelect = $("extCategorySelect");
    const catOption = catSelect.options[catSelect.selectedIndex];
    const cleanCatText = catOption ? catOption.textContent.replace(/^[^\u0590-\u05FF]+/, "").trim() : "";
    return {
      ...extractedPayload.recipe,
      title: ($("extTitleInput").value || "").trim() || extractedPayload.recipe.title,
      categoryId: catSelect.value,
      category: cleanCatText || extractedPayload.recipe.category,
      kashrut: $("extKashrutSelect").value,
    };
  }

  function openSiteWithRecipe(recipeObj, forceCloud = false) {
    const base = forceCloud ? CLOUD_BASE_URL : getTargetBaseUrl();
    const jsonStr = JSON.stringify(recipeObj);
    const encoded = encodeUtf8Base64Url(jsonStr);
    const targetUrl =
      encoded.length <= 14000
        ? `${base}#import-recipe=${encoded}`
        : `${base}#import-url=${encodeURIComponent(activeTabUrl)}`;
    chrome.tabs.create({ url: targetUrl });
    window.close();
  }

  function openSiteWithUrl(forceCloud = false) {
    const base = forceCloud ? CLOUD_BASE_URL : getTargetBaseUrl();
    const targetUrl = `${base}#import-url=${encodeURIComponent(activeTabUrl)}`;
    chrome.tabs.create({ url: targetUrl });
    window.close();
  }

  function renderFoundRecipe(result) {
    extractedPayload = result;
    const rec = result.recipe;
    $("extTitleInput").value = rec.title || "";
    $("extCategorySelect").value = rec.categoryId || "cakes";
    $("extKashrutSelect").value = rec.kashrut || "פרווה";

    const parts = [
      `${rec.ingredients.length} מצרכים`,
      `${rec.steps.length} שלבים`,
    ];
    if (rec.prepTime) parts.push(rec.prepTime);
    $("foundStatsBadge").textContent = `זוהה: ${parts.join(" • ")}`;

    $("nonHebrewBadge").classList.toggle("hidden", Boolean(result.isHebrew));
    $("translateViaAiBtn").classList.toggle("hidden", Boolean(result.isHebrew));

    $("extIngredientsPreview").innerHTML = rec.ingredients
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join("");
    $("extStepsPreview").innerHTML = rec.steps
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join("");

    $("popupStatusMsg").classList.add("hidden");
    updateTargetButtons();
    showOnlySection("stateFound");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function saveDirectToLocalServer() {
    const recipeObj = buildEditedRecipeObject();
    if (!recipeObj) return;

    const saveBtn = $("saveDirectLocalBtn");
    const statusBox = $("popupStatusMsg");
    saveBtn.disabled = true;
    saveBtn.textContent = "שומר באתר המקומי...";
    statusBox.classList.add("hidden");

    try {
      const res = await fetch(`${LOCAL_BASE_URL}api/recipes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...recipeObj,
          sourceType: "web",
          originalImages: [],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      lastSavedRecipeId = data.recipe && data.recipe.id ? String(data.recipe.id) : null;
      $("savedRecipeName").textContent = `"${recipeObj.title}" נוסף בהצלחה.`;
      showOnlySection("stateSaved");
    } catch (err) {
      statusBox.classList.remove("hidden");
      statusBox.innerHTML = "";
      const msg = document.createElement("span");
      msg.textContent =
        "לא הצלחנו להתחבר לשרת המקומי ב-localhost:8090 (ודאו ש-server.py פתוח).";
      const fallbackBtn = document.createElement("button");
      fallbackBtn.type = "button";
      fallbackBtn.className = "btn btn-secondary";
      fallbackBtn.textContent = "🌐 פתח לשמירה ב-GitHub במקום";
      fallbackBtn.addEventListener("click", () => openSiteWithRecipe(recipeObj, true));
      statusBox.appendChild(msg);
      statusBox.appendChild(fallbackBtn);
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = "💾 שמור מיד באתר המקומי";
    }
  }

  async function initPopup() {
    await loadTargetMode();
    updateTargetButtons();

    $("targetLocalBtn").addEventListener("click", () => saveTargetMode("local"));
    $("targetCloudBtn").addEventListener("click", () => saveTargetMode("cloud"));
    $("openBookDirectBtn").addEventListener("click", () => {
      chrome.tabs.create({ url: getTargetBaseUrl() });
      window.close();
    });
    $("importUrlViaAiBtn").addEventListener("click", () => openSiteWithUrl(false));
    $("saveDirectLocalBtn").addEventListener("click", saveDirectToLocalServer);
    $("openCloudPrefilledBtn").addEventListener("click", () => {
      const rec = buildEditedRecipeObject();
      if (rec) openSiteWithRecipe(rec, true);
    });
    $("openEditInSiteBtn").addEventListener("click", () => {
      const rec = buildEditedRecipeObject();
      if (rec) openSiteWithRecipe(rec, false);
    });
    $("translateViaAiBtn").addEventListener("click", () => openSiteWithUrl(false));
    $("openSavedRecipeBtn").addEventListener("click", () => {
      const url = lastSavedRecipeId
        ? `${LOCAL_BASE_URL}#recipe=${encodeURIComponent(lastSavedRecipeId)}`
        : LOCAL_BASE_URL;
      chrome.tabs.create({ url });
      window.close();
    });
    $("closePopupBtn").addEventListener("click", () => window.close());

    showOnlySection("stateLoading");

    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab || !tab.id || !tab.url || !/^https?:\/\//i.test(tab.url)) {
        showOnlySection("stateUnsupported");
        return;
      }

      activeTabUrl = tab.url;
      const isYouTube = /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(activeTabUrl);

      if (isYouTube) {
        $("noRecipeTitle").textContent = "סרטון מתכון מיוטיוב 🎬";
        $("noRecipeDesc").textContent =
          "לחצו למטה כדי לשלוח את הסרטון לפענוח אוטומטי בעזרת Gemini בספר המתכונים.";
        $("noRecipeUrlPill").textContent = activeTabUrl;
        showOnlySection("stateNoRecipe");
        return;
      }

      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["extractor.js"],
      });

      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => (window.__familyRecipeExtract ? window.__familyRecipeExtract() : { found: false }),
      });

      if (result && result.found && result.recipe) {
        renderFoundRecipe(result);
      } else {
        $("noRecipeTitle").textContent = "לא נמצאה תגית מתכון מובנית";
        $("noRecipeDesc").textContent =
          "אפשר לשלוח את הקישור לפענוח החכם באתר (Gemini / JSON-LD) ולשמור בקלות:";
        $("noRecipeUrlPill").textContent = activeTabUrl;
        showOnlySection("stateNoRecipe");
      }
    } catch (err) {
      console.error("Extension scan error:", err);
      if (activeTabUrl) {
        $("noRecipeUrlPill").textContent = activeTabUrl;
        showOnlySection("stateNoRecipe");
      } else {
        showOnlySection("stateUnsupported");
      }
    }
  }

  document.addEventListener("DOMContentLoaded", initPopup);
})();
