/**
 * ספר המתכונים המשפחתי — אפליקציית צד-לקוח מלאה
 * Family Recipe Book Frontend Application
 */

(function () {
  "use strict";

  const DEFAULT_CATEGORIES = [
    { id: "cakes", name: "עוגות ועוגיות", icon: "🎂" },
    { id: "breads", name: "לחמים ומאפים", icon: "🥖" },
    { id: "mains", name: "עיקריות ובשרים", icon: "🥩" },
    { id: "salads", name: "סלטים, רטבים ומטבלים", icon: "🥗" },
    { id: "desserts", name: "קינוחים, מוסים וגלידות", icon: "🍨" },
    { id: "sides", name: "תוספות", icon: "🥔" },
    { id: "pesach", name: "מתכוני פסח", icon: "🍷" },
    { id: "fish", name: "דגים", icon: "🐟" },
    { id: "dairy", name: "חלבי", icon: "🧀" },
    { id: "starters", name: "מנות ראשונות", icon: "🥟" },
    { id: "soups", name: "מרקים", icon: "🍲" },
  ];

  // Application State
  const STORAGE_FAVS_KEY = "familyRecipes_favorites_v1";
  const STORAGE_RECENT_KEY = "familyRecipes_recent_v1";
  const STORAGE_VIEW_KEY = "familyRecipes_viewMode";
  const STORAGE_EDITS_KEY = "familyRecipes_edits_v1";
  const STORAGE_ADDED_KEY = "familyRecipes_added_v1";
  const STORAGE_ROTATIONS_KEY = "familyRecipes_rotations_v1";
  const STORAGE_GH_TOKEN_KEY = "familyRecipes_ghToken_v1";
  const GH_REPO_OWNER = "ztcebuck";
  const GH_REPO_NAME = "family-recipes";

  const state = {
    categories: [...DEFAULT_CATEGORIES],
    recipes: [],
    courseGallery: [],
    imageRotations: {}, // cleanPath -> 0 | 90 | 180 | 270
    isLocalServer: true,
    hasServerGeminiKey: false,
    viewScreen: "home", // 'home' | 'browse'
    viewMode: localStorage.getItem(STORAGE_VIEW_KEY) === "list" ? "list" : "grid",
    activeCategoryId: "all", // 'all' | 'favorites' | 'course-gallery' | category.id
    searchQuery: "",
    kashrutFilter: "all", // 'all' | 'פרווה' | 'חלבי' | 'בשרי' | 'פסח'
    sourceFilter: "all", // 'all' | 'with-image' | 'typed' | 'pdf'
    sortBy: "alpha", // 'alpha' | 'favorites' | 'category' | 'with-images'

    // Currently open recipe in Detail Modal
    currentRecipeId: null,
    currentMultiplier: 1,
    checkedIngredients: new Set(),
    activeStepIndex: null,
    currentImageIndex: 0,
    mediaCollapsed: false,
    mobileActivePane: "ingredients",
    imageCacheBusters: {}, // rawPath -> cacheBustedUrl
    kitchenMode: false,
    wakeLockSentinel: null,

    // Lightbox State
    lightboxImages: [], // array of { rawPath, title }
    lightboxIndex: 0,
    lightboxZoom: 1,

    // Form Modal State
    editingRecipeId: null,
    formUploadedImages: [],

    // AI Import State
    aiSelectedImages: [], // array of { name, dataUrl }
    aiExtractedRecipes: [],
    aiActiveRecipeIdx: 0,
    aiActiveTab: "image",
    aiBusy: false,
  };

  // DOM Elements
  const els = {};

  function cacheElements() {
    els.brandHomeBtn = document.getElementById("brandHomeBtn");
    els.statTotalCount = document.getElementById("statTotalCount");
    els.statFavCount = document.getElementById("statFavCount");
    els.statImageCount = document.getElementById("statImageCount");

    els.headerFavsBtn = document.getElementById("headerFavsBtn");
    els.randomRecipeBtn = document.getElementById("randomRecipeBtn");
    els.refreshDataBtn = document.getElementById("refreshDataBtn");
    els.cloudSyncBtn = document.getElementById("cloudSyncBtn");
    els.cloudSyncBtnLabel = document.getElementById("cloudSyncBtnLabel");
    els.addNewRecipeBtn = document.getElementById("addNewRecipeBtn");

    els.homeLandingView = document.getElementById("homeLandingView");
    els.homeSearchInput = document.getElementById("homeSearchInput");
    els.homeKashrutGroup = document.getElementById("homeKashrutGroup");
    els.homeRecentlyViewedBar = document.getElementById("homeRecentlyViewedBar");
    els.homeRecentlyViewedList = document.getElementById("homeRecentlyViewedList");
    els.homeCategoriesGrid = document.getElementById("homeCategoriesGrid");
    els.homeBrowseAllBtn = document.getElementById("homeBrowseAllBtn");
    els.homeTotalRecipesNum = document.getElementById("homeTotalRecipesNum");

    els.browseWorkspaceView = document.getElementById("browseWorkspaceView");
    els.backToHomeBtn = document.getElementById("backToHomeBtn");

    els.cloudSyncModal = document.getElementById("cloudSyncModal");
    els.closeCloudSyncModalBtn = document.getElementById("closeCloudSyncModalBtn");
    els.cloudSyncStatusBox = document.getElementById("cloudSyncStatusBox");
    els.ghTokenInput = document.getElementById("ghTokenInput");
    els.saveGhTokenBtn = document.getElementById("saveGhTokenBtn");
    els.syncNowBtn = document.getElementById("syncNowBtn");
    els.clearGhTokenBtn = document.getElementById("clearGhTokenBtn");
    els.exportRecipesJsonBtn = document.getElementById("exportRecipesJsonBtn");

    els.searchInput = document.getElementById("searchInput");
    els.clearSearchBtn = document.getElementById("clearSearchBtn");
    els.quickSearchTags = document.getElementById("quickSearchTags");
    els.kashrutFilterGroup = document.getElementById("kashrutFilterGroup");
    els.sourceFilterGroup = document.getElementById("sourceFilterGroup");
    els.sortSelect = document.getElementById("sortSelect");

    els.categoryNav = document.getElementById("categoryNav");
    els.recentlyViewedBar = document.getElementById("recentlyViewedBar");
    els.recentlyViewedList = document.getElementById("recentlyViewedList");
    els.activeCategoryTitle = document.getElementById("activeCategoryTitle");
    els.resultsCountBadge = document.getElementById("resultsCountBadge");
    els.resetFiltersBtn = document.getElementById("resetFiltersBtn");
    els.viewGridBtn = document.getElementById("viewGridBtn");
    els.viewListBtn = document.getElementById("viewListBtn");
    els.scrollTopBtn = document.getElementById("scrollTopBtn");

    els.recipesGrid = document.getElementById("recipesGrid");
    els.courseGallerySection = document.getElementById("courseGallerySection");
    els.courseGalleryGrid = document.getElementById("courseGalleryGrid");
    els.emptyState = document.getElementById("emptyState");
    els.emptyResetBtn = document.getElementById("emptyResetBtn");

    // Detail Modal
    els.recipeDetailModal = document.getElementById("recipeDetailModal");
    els.recipeModalCard = document.getElementById("recipeModalCard");
    els.closeDetailModalBtn = document.getElementById("closeDetailModalBtn");
    els.toggleKitchenModeBtn = document.getElementById("toggleKitchenModeBtn");
    els.kitchenModeBtnLabel = document.getElementById("kitchenModeBtnLabel");
    els.toggleMediaPaneBtn = document.getElementById("toggleMediaPaneBtn");
    els.toggleMediaPaneLabel = document.getElementById("toggleMediaPaneLabel");
    els.kitchenActiveBanner = document.getElementById("kitchenActiveBanner");
    els.wakeLockStatusText = document.getElementById("wakeLockStatusText");
    els.exitKitchenModeBtn = document.getElementById("exitKitchenModeBtn");

    els.detailFavBtn = document.getElementById("detailFavBtn");
    els.detailFavIcon = document.getElementById("detailFavIcon");
    els.editCurrentRecipeBtn = document.getElementById("editCurrentRecipeBtn");
    els.detailCloudSyncBtn = document.getElementById("detailCloudSyncBtn");
    els.detailCloudSyncLabel = document.getElementById("detailCloudSyncLabel");
    els.shareWhatsappBtn = document.getElementById("shareWhatsappBtn");
    els.printRecipeBtn = document.getElementById("printRecipeBtn");

    els.detailBadges = document.getElementById("detailBadges");
    els.detailRecipeTitle = document.getElementById("detailRecipeTitle");
    els.detailMetaRow = document.getElementById("detailMetaRow");
    els.detailMobileTabs = document.getElementById("detailMobileTabs");
    els.mobileMediaTabBtn = document.getElementById("mobileMediaTabBtn");
    els.detailHybridGrid = document.getElementById("detailHybridGrid");
    els.detailIngredientsPane = document.getElementById("detailIngredientsPane");
    els.detailStepsPane = document.getElementById("detailStepsPane");

    els.detailIngredientsSection = document.getElementById("detailIngredientsSection");
    els.detailIngredientsList = document.getElementById("detailIngredientsList");
    els.resetCheckedIngredientsBtn = document.getElementById("resetCheckedIngredientsBtn");
    els.detailStepsSection = document.getElementById("detailStepsSection");
    els.detailStepsList = document.getElementById("detailStepsList");
    els.detailRawTextSection = document.getElementById("detailRawTextSection");
    els.detailRawTextBox = document.getElementById("detailRawTextBox");
    els.detailNotesSection = document.getElementById("detailNotesSection");
    els.detailNotesContent = document.getElementById("detailNotesContent");

    els.detailMediaCol = document.getElementById("detailMediaCol");
    els.detailImagePageBadge = document.getElementById("detailImagePageBadge");
    els.detailImagePageSwitcher = document.getElementById("detailImagePageSwitcher");
    els.detailImageStage = document.getElementById("detailImageStage");
    els.detailMainImage = document.getElementById("detailMainImage");
    els.detailImageControlsBar = document.getElementById("detailImageControlsBar");
    els.openLightboxBtn = document.getElementById("openLightboxBtn");
    els.rotateRightBtn = document.getElementById("rotateRightBtn");
    els.rotateLeftBtn = document.getElementById("rotateLeftBtn");
    els.detailThumbsStrip = document.getElementById("detailThumbsStrip");

    els.detailPdfBox = document.getElementById("detailPdfBox");
    els.detailPdfLink = document.getElementById("detailPdfLink");
    els.toggleEmbeddedPdfBtn = document.getElementById("toggleEmbeddedPdfBtn");
    els.detailPdfIframe = document.getElementById("detailPdfIframe");
    els.detailSourceProvenance = document.getElementById("detailSourceProvenance");

    // Lightbox
    els.lightboxModal = document.getElementById("lightboxModal");
    els.lightboxTitle = document.getElementById("lightboxTitle");
    els.lightboxCounter = document.getElementById("lightboxCounter");
    els.lightboxImgWrapper = document.getElementById("lightboxImgWrapper");
    els.lightboxImg = document.getElementById("lightboxImg");
    els.lbZoomInBtn = document.getElementById("lbZoomInBtn");
    els.lbZoomOutBtn = document.getElementById("lbZoomOutBtn");
    els.lbZoomResetBtn = document.getElementById("lbZoomResetBtn");
    els.lbRotateRightBtn = document.getElementById("lbRotateRightBtn");
    els.lbRotateLeftBtn = document.getElementById("lbRotateLeftBtn");
    els.lbCloseBtn = document.getElementById("lbCloseBtn");
    els.lbPrevBtn = document.getElementById("lbPrevBtn");
    els.lbNextBtn = document.getElementById("lbNextBtn");

    // Form Modal
    els.recipeFormModal = document.getElementById("recipeFormModal");
    els.formModalTitle = document.getElementById("formModalTitle");
    els.closeFormModalBtn = document.getElementById("closeFormModalBtn");
    els.cancelFormModalBtn = document.getElementById("cancelFormModalBtn");
    els.recipeForm = document.getElementById("recipeForm");
    els.formRecipeId = document.getElementById("formRecipeId");
    els.formTitle = document.getElementById("formTitle");
    els.formCategory = document.getElementById("formCategory");
    els.formKashrut = document.getElementById("formKashrut");
    els.formSubcategory = document.getElementById("formSubcategory");
    els.formPrepTime = document.getElementById("formPrepTime");
    els.formServings = document.getElementById("formServings");
    els.formIngredients = document.getElementById("formIngredients");
    els.formSteps = document.getElementById("formSteps");
    els.formNotes = document.getElementById("formNotes");
    els.formImageUpload = document.getElementById("formImageUpload");
    els.uploadStatusText = document.getElementById("uploadStatusText");
    els.formUploadedImagesList = document.getElementById("formUploadedImagesList");

    // AI Smart Import Panel inside Form Modal
    els.aiImportPanel = document.getElementById("aiImportPanel");
    els.aiKeyToggleBtn = document.getElementById("aiKeyToggleBtn");
    els.aiKeyToggleLabel = document.getElementById("aiKeyToggleLabel");
    els.aiKeyConfigBox = document.getElementById("aiKeyConfigBox");
    els.geminiApiKeyInput = document.getElementById("geminiApiKeyInput");
    els.saveGeminiKeyBtn = document.getElementById("saveGeminiKeyBtn");
    els.clearGeminiKeyBtn = document.getElementById("clearGeminiKeyBtn");
    els.aiTabImage = document.getElementById("aiTabImage");
    els.aiTabUrl = document.getElementById("aiTabUrl");
    els.aiTabText = document.getElementById("aiTabText");
    els.aiDropzone = document.getElementById("aiDropzone");
    els.aiImageInput = document.getElementById("aiImageInput");
    els.aiSelectedImagesList = document.getElementById("aiSelectedImagesList");
    els.runAiImageImportBtn = document.getElementById("runAiImageImportBtn");
    els.aiUrlInput = document.getElementById("aiUrlInput");
    els.runAiUrlImportBtn = document.getElementById("runAiUrlImportBtn");
    els.aiRawTextInput = document.getElementById("aiRawTextInput");
    els.runAiTextImportBtn = document.getElementById("runAiTextImportBtn");
    els.aiImportStatus = document.getElementById("aiImportStatus");
    els.aiMultiRecipePicker = document.getElementById("aiMultiRecipePicker");

    els.toastContainer = document.getElementById("toastContainer");
  }

  // =========================================================================
  // HELPERS & ASSET URL ENCODING
  // =========================================================================

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function stripQuery(url) {
    return String(url || "").split("?")[0];
  }

  /**
   * Safely encodes Hebrew characters and spaces in asset URLs without double-encoding.
   * Respects any cache-buster recorded in state.imageCacheBusters.
   */
  function resolveAssetUrl(rawUrl) {
    if (!rawUrl) return "";
    if (String(rawUrl).startsWith("data:") || /^https?:\/\//i.test(String(rawUrl))) {
      return String(rawUrl);
    }
    const cleanBase = stripQuery(rawUrl);
    const activeUrl = state.imageCacheBusters[cleanBase] || rawUrl;
    const [pathPart, queryPart] = String(activeUrl).split("?");
    // Remove leading slash so assets resolve relative to current repository/subpath
    const trimmedPath = pathPart.replace(/^\/+/, "");
    const encodedPath = trimmedPath
      .split("/")
      .map((seg) => {
        if (!seg) return "";
        try {
          return encodeURIComponent(decodeURIComponent(seg));
        } catch (_) {
          return encodeURIComponent(seg);
        }
      })
      .join("/");
    return queryPart ? `${encodedPath}?${queryPart}` : encodedPath;
  }

  function showToast(message, options = {}) {
    if (!els.toastContainer) return;
    const toast = document.createElement("div");
    toast.className = "toast";

    const msgSpan = document.createElement("span");
    msgSpan.textContent = message;
    toast.appendChild(msgSpan);

    if (options && options.actionLabel && typeof options.onAction === "function") {
      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = "toast-action-btn";
      actionBtn.textContent = options.actionLabel;
      actionBtn.addEventListener("click", () => {
        options.onAction();
        toast.remove();
      });
      toast.appendChild(actionBtn);
    }

    els.toastContainer.appendChild(toast);
    const duration = options.duration || (options && options.actionLabel ? 8000 : 3200);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, duration);
  }

  function getCategoryMeta(categoryId, categoryName) {
    const found =
      state.categories.find((c) => c.id === categoryId) ||
      state.categories.find((c) => c.name === categoryName);
    return found || { id: categoryId || "cakes", name: categoryName || "מתכונים", icon: "🍲" };
  }

  function isPesachRecipe(r) {
    if (!r) return false;
    return (
      r.categoryId === "pesach" ||
      (r.category && r.category.includes("פסח")) ||
      (r.kashrut && r.kashrut.includes("פסח")) ||
      (r.subcategory && r.subcategory.includes("פסח")) ||
      (r.sourceFolder && r.sourceFolder.includes("פסח"))
    );
  }

  function hasOriginalImages(r) {
    return Array.isArray(r.originalImages) && r.originalImages.length > 0;
  }

  function hasOriginalPdf(r) {
    return Boolean(r.originalPdf && String(r.originalPdf).trim());
  }

  function isTypedRecipe(r) {
    const hasStructured =
      (Array.isArray(r.ingredients) && r.ingredients.length > 0) ||
      (Array.isArray(r.steps) && r.steps.length > 0);
    return r.sourceType === "docx" || r.sourceType === "txt" || hasStructured;
  }

  // =========================================================================
  // QUANTITY MULTIPLIER & FRACTION SCALING ENGINE
  // =========================================================================

  const UNICODE_FRACTIONS = {
    "½": 0.5,
    "⅓": 1 / 3,
    "⅔": 2 / 3,
    "¼": 0.25,
    "¾": 0.75,
    "⅕": 0.2,
    "⅖": 0.4,
    "⅗": 0.6,
    "⅘": 0.8,
    "⅙": 1 / 6,
    "⅚": 5 / 6,
    "⅛": 0.125,
    "⅜": 0.375,
    "⅝": 0.625,
    "⅞": 0.875,
  };

  function formatCulinaryNumber(val) {
    if (!Number.isFinite(val) || val <= 0) return String(val);
    const rounded = Math.round(val * 100) / 100;
    const whole = Math.floor(rounded + 1e-6);
    const frac = rounded - whole;

    const fracCandidates = [
      { v: 0, s: "" },
      { v: 0.125, s: "1/8" },
      { v: 0.25, s: "1/4" },
      { v: 1 / 3, s: "1/3" },
      { v: 0.375, s: "3/8" },
      { v: 0.5, s: "1/2" },
      { v: 0.625, s: "5/8" },
      { v: 2 / 3, s: "2/3" },
      { v: 0.75, s: "3/4" },
      { v: 0.875, s: "7/8" },
      { v: 1, s: "" },
    ];

    let best = null;
    let minDiff = 0.045;
    for (const c of fracCandidates) {
      const d = Math.abs(frac - c.v);
      if (d < minDiff) {
        minDiff = d;
        best = c;
      }
    }

    if (best) {
      if (best.v === 1) return String(whole + 1);
      if (best.v === 0) return String(whole);
      if (whole === 0) return best.s;
      return `${whole} ו-${best.s}`;
    }

    return Number(rounded.toFixed(2)).toString();
  }

  /**
   * Identifies whether an ingredient line is a section header (e.g. "לבצק:", "למילוי:", "לרוטב:")
   */
  function isIngredientSectionHeader(line) {
    if (!line) return false;
    const clean = String(line).trim();
    if (!clean || clean.length > 50) return false;

    // Must NOT contain digits or fractions (headers never specify quantity)
    if (/[0-9½⅓⅔¼¾]/.test(clean)) return false;

    // Must NOT contain measurement units
    if (/(כוס|כפות|כף|כפיות|כפית|גרם|ג'|ק"ג|קילו|חבילה|חבילות|חב'|קופסה|קופסאות|טיפות|מ"ל|ליטר)/.test(clean)) {
      return false;
    }

    // Explicit ends with colon or full-width colon
    if (clean.endsWith(":") || clean.endsWith("：")) {
      return true;
    }

    // Common section header prefixes or exact titles (even without colon)
    const headerPrefixes = [
      "לבצק", "למילוי", "לרוטב", "לציפוי", "לקרם", "להרכבה", "לפיזור", "להברשה",
      "להגשה", "לקישוט", "לטבילה", "לסירופ", "לבסיס", "לתחתית", "לשכבה", "למוס",
      "למרנג", "לקראמבל", "לקונפי", "לחומרים", "חומרים ל", "מצרכים ל", "מרכיבים ל",
      "שכבה א", "שכבה ב", "שכבה ג", "שכבה ראשונה", "שכבה שנייה", "שכבה שלישית",
      "בצק", "מילוי", "רוטב", "ציפוי", "קרם", "סירופ", "בסיס", "תחתית"
    ];

    for (const prefix of headerPrefixes) {
      if (clean === prefix || clean.startsWith(prefix + " ") || clean.startsWith(prefix + ":")) {
        return true;
      }
    }

    return false;
  }

  function getIngredientHeaderIcon(headerText) {
    const text = String(headerText || "").toLowerCase();
    if (text.includes("בצק") || text.includes("בסיס") || text.includes("תחתית")) return "🥣";
    if (text.includes("מילוי") || text.includes("קרם") || text.includes("מוס") || text.includes("מרנג")) return "🍯";
    if (text.includes("רוטב") || text.includes("סירופ") || text.includes("מרינדה")) return "🫗";
    if (text.includes("ציפוי") || text.includes("גלזורה")) return "✨";
    if (text.includes("הברשה") || text.includes("פיזור") || text.includes("קישוט") || text.includes("הגשה")) return "🌿";
    if (text.includes("שכבה")) return "🥞";
    return "📌";
  }

  const HEBREW_NUM_WORDS = {
    "אחד": 1, "אחת": 1,
    "שני": 2, "שתי": 2, "שניים": 2, "שתיים": 2, "זוג": 2,
    "שלוש": 3, "שלושה": 3,
    "ארבע": 4, "ארבעה": 4,
    "חמש": 5, "חמישה": 5,
    "שש": 6, "שישה": 6,
    "שבע": 7, "שבעה": 7,
    "שמונה": 8,
    "תשע": 9, "תשעה": 9,
    "עשר": 10, "עשרה": 10,
  };

  const HEBREW_FRAC_WORDS = {
    "חצי": 0.5,
    "רבע": 0.25,
    "שליש": 1 / 3,
    "שלושת רבעי": 0.75,
    "שלושה רבעים": 0.75,
    "שני שלישים": 2 / 3,
    "שני שליש": 2 / 3,
  };

  // Maps singular/construct/plural unit forms -> { sg, pl }
  const UNIT_INFLECTIONS = {
    'כוס': { sg: 'כוס', pl: 'כוסות' },
    'כוסות': { sg: 'כוס', pl: 'כוסות' },
    'כוסית': { sg: 'כוסית', pl: 'כוסיות' },
    'כוסיות': { sg: 'כוסית', pl: 'כוסיות' },
    'כף': { sg: 'כף', pl: 'כפות' },
    'כפות': { sg: 'כף', pl: 'כפות' },
    'כפית': { sg: 'כפית', pl: 'כפיות' },
    'כפיות': { sg: 'כפית', pl: 'כפיות' },
    'חבילה': { sg: 'חבילה', pl: 'חבילות' },
    'חבילת': { sg: 'חבילת', pl: 'חבילות' },
    'חבילות': { sg: 'חבילת', pl: 'חבילות' },
    "חב'": { sg: "חב'", pl: 'חבילות' },
    'שקית': { sg: 'שקית', pl: 'שקיות' },
    'שקיות': { sg: 'שקית', pl: 'שקיות' },
    'קופסה': { sg: 'קופסה', pl: 'קופסאות' },
    'קופסת': { sg: 'קופסת', pl: 'קופסאות' },
    'קופסאות': { sg: 'קופסת', pl: 'קופסאות' },
    'פחית': { sg: 'פחית', pl: 'פחיות' },
    'פחיות': { sg: 'פחית', pl: 'פחיות' },
    'גביע': { sg: 'גביע', pl: 'גביעי' },
    'גביעי': { sg: 'גביע', pl: 'גביעי' },
    'מיכל': { sg: 'מיכל', pl: 'מיכלי' },
    'מיכלי': { sg: 'מיכל', pl: 'מיכלי' },
    'מכל': { sg: 'מכל', pl: 'מיכלי' },
    'מכלי': { sg: 'מכל', pl: 'מיכלי' },
    'צרור': { sg: 'צרור', pl: 'צרורות' },
    'צרורות': { sg: 'צרור', pl: 'צרורות' },
    'ראש': { sg: 'ראש', pl: 'ראשי' },
    'ראשי': { sg: 'ראש', pl: 'ראשי' },
    'שן': { sg: 'שן', pl: 'שיני' },
    'שיני': { sg: 'שן', pl: 'שיני' },
    'חפיסה': { sg: 'חפיסה', pl: 'חפיסות' },
    'חפיסת': { sg: 'חפיסת', pl: 'חפיסות' },
    'חפיסות': { sg: 'חפיסת', pl: 'חפיסות' },
    'פרוסה': { sg: 'פרוסה', pl: 'פרוסות' },
    'פרוסת': { sg: 'פרוסת', pl: 'פרוסות' },
    'פרוסות': { sg: 'פרוסת', pl: 'פרוסות' },
    'צנצנת': { sg: 'צנצנת', pl: 'צנצנות' },
    'צנצנות': { sg: 'צנצנת', pl: 'צנצנות' },
    'מקל': { sg: 'מקל', pl: 'מקלות' },
    'מקלות': { sg: 'מקל', pl: 'מקלות' },
    'נתח': { sg: 'נתח', pl: 'נתחי' },
    'נתחי': { sg: 'נתח', pl: 'נתחי' },
    'קובייה': { sg: 'קובייה', pl: 'קוביות' },
    'קוביית': { sg: 'קוביית', pl: 'קוביות' },
    'קוביות': { sg: 'קוביית', pl: 'קוביות' },
    'קילו': { sg: 'קילו', pl: 'קילו' },
    'ק"ג': { sg: 'ק"ג', pl: 'ק"ג' },
    'ליטר': { sg: 'ליטר', pl: 'ליטר' },
    'גרם': { sg: 'גרם', pl: 'גרם' },
    "ג'": { sg: "ג'", pl: "ג'" },
    'מ"ל': { sg: 'מ"ל', pl: 'מ"ל' },
  };

  // Countable nouns that imply "1" when standing alone at the start of an ingredient clause
  const COUNTABLE_INFLECTIONS = {
    'ביצה': { sg: 'ביצה', pl: 'ביצים' },
    'ביצים': { sg: 'ביצה', pl: 'ביצים' },
    'חלמון': { sg: 'חלמון', pl: 'חלמונים' },
    'חלמונים': { sg: 'חלמון', pl: 'חלמונים' },
    'חלבון': { sg: 'חלבון', pl: 'חלבונים' },
    'חלבונים': { sg: 'חלבון', pl: 'חלבונים' },
    'בצל': { sg: 'בצל', pl: 'בצלים' },
    'בצלים': { sg: 'בצל', pl: 'בצלים' },
    'בטטה': { sg: 'בטטה', pl: 'בטטות' },
    'בטטות': { sg: 'בטטה', pl: 'בטטות' },
    'גזר': { sg: 'גזר', pl: 'גזרים' },
    'גזרים': { sg: 'גזר', pl: 'גזרים' },
    'תפוח אדמה': { sg: 'תפוח אדמה', pl: 'תפוחי אדמה' },
    'תפוחי אדמה': { sg: 'תפוח אדמה', pl: 'תפוחי אדמה' },
    'תפוח': { sg: 'תפוח', pl: 'תפוחים' },
    'תפוחים': { sg: 'תפוח', pl: 'תפוחים' },
    'לימון': { sg: 'לימון', pl: 'לימונים' },
    'לימונים': { sg: 'לימון', pl: 'לימונים' },
    'תפוז': { sg: 'תפוז', pl: 'תפוזים' },
    'תפוזים': { sg: 'תפוז', pl: 'תפוזים' },
    'עגבנייה': { sg: 'עגבנייה', pl: 'עגבניות' },
    'עגבניה': { sg: 'עגבניה', pl: 'עגבניות' },
    'עגבניות': { sg: 'עגבנייה', pl: 'עגבניות' },
    'מלפפון': { sg: 'מלפפון', pl: 'מלפפונים' },
    'מלפפונים': { sg: 'מלפפון', pl: 'מלפפונים' },
    'קישוא': { sg: 'קישוא', pl: 'קישואים' },
    'קישואים': { sg: 'קישוא', pl: 'קישואים' },
    'חציל': { sg: 'חציל', pl: 'חצילים' },
    'חצילים': { sg: 'חציל', pl: 'חצילים' },
    'חזה עוף': { sg: 'חזה עוף', pl: 'חזות עוף' },
    'חזות עוף': { sg: 'חזה עוף', pl: 'חזות עוף' },
    'מרגרינה': { sg: 'מרגרינה', pl: 'מרגרינות' },
    'שמנת מתוקה': { sg: 'שמנת מתוקה', pl: 'שמנת מתוקה' },
    'שמנת חמוצה': { sg: 'שמנת חמוצה', pl: 'שמנת חמוצה' },
    "ריצ'": { sg: "ריצ'", pl: "ריצ'" },
    'אבקת אפייה': { sg: 'אבקת אפייה', pl: 'אבקת אפייה' },
    'אבקת אפיה': { sg: 'אבקת אפיה', pl: 'אבקת אפיה' },
    'סוכר וניל': { sg: 'סוכר וניל', pl: 'סוכר וניל' },
  };

  function inflectUnitOrNoun(word, scaledVal) {
    const info = UNIT_INFLECTIONS[word] || COUNTABLE_INFLECTIONS[word];
    if (!info) return word;
    return scaledVal > 1.001 ? info.pl : info.sg;
  }

  function normalizeIngredientForScaling(raw) {
    let s = String(raw || "")
      .replace(/[\u00a0\u200e\u200f\u202a-\u202e]/g, " ")
      .replace(/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, (m) => {
        const map = {
          "½": " 1/2 ",
          "⅓": " 1/3 ",
          "⅔": " 2/3 ",
          "¼": " 1/4 ",
          "¾": " 3/4 ",
          "⅕": " 1/5 ",
          "⅖": " 2/5 ",
          "⅗": " 3/5 ",
          "⅘": " 4/5 ",
          "⅙": " 1/6 ",
          "⅚": " 5/6 ",
          "⅛": " 1/8 ",
          "⅜": " 3/8 ",
          "⅝": " 5/8 ",
          "⅞": " 7/8 ",
        };
        return map[m] || m;
      })
      .replace(/(\d+\/\d+|\d+(?:\.\d+)?)([\u0590-\u05ff])/g, "$1 $2")
      .replace(/\s+/g, " ")
      .trim();
    return s;
  }

  function parseNumericTokenValue(txt) {
    const t = txt.trim();
    const mixedWord = t.match(/^(\d+(?:\.\d+)?)\s*ו-?\s*(חצי|רבע|שליש|שלושת\s+רבעי|שלושה\s+רבעים|שני\s+שלישים|שני\s+שליש)$/);
    if (mixedWord) {
      const fKey = mixedWord[2].replace(/\s+/g, " ");
      return parseFloat(mixedWord[1]) + (HEBREW_FRAC_WORDS[fKey] || 0);
    }
    const mixedVeSlash = t.match(/^(\d+)\s*ו-?\s*(\d+)\s*\/\s*(\d+)$/);
    if (mixedVeSlash) {
      const d = parseFloat(mixedVeSlash[3]);
      return d ? parseFloat(mixedVeSlash[1]) + parseFloat(mixedVeSlash[2]) / d : NaN;
    }
    const rtlMixed = t.match(/^(\d+)\s*\/\s*(\d+)\s+(\d+)$/);
    if (rtlMixed) {
      const d = parseFloat(rtlMixed[2]);
      return d ? parseFloat(rtlMixed[3]) + parseFloat(rtlMixed[1]) / d : NaN;
    }
    const ltrMixed = t.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (ltrMixed) {
      const d = parseFloat(ltrMixed[3]);
      return d ? parseFloat(ltrMixed[1]) + parseFloat(ltrMixed[2]) / d : NaN;
    }
    const frac = t.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (frac) {
      const d = parseFloat(frac[2]);
      return d ? parseFloat(frac[1]) / d : NaN;
    }
    return parseFloat(t);
  }

  const IMPLICIT_UNIT_KEYS = Object.keys(UNIT_INFLECTIONS)
    .filter((k) => !['כוסות', 'כוסיות', 'כפות', 'כפיות', 'חבילות', 'שקיות', 'קופסאות', 'פחיות', 'גביעי', 'מיכלי', 'מכלי', 'צרורות', 'ראשי', 'שיני', 'חפיסות', 'פרוסות', 'צנצנות', 'מקלות', 'נתחי', 'קוביות', 'גרם', "ג'", 'מ"ל'].includes(k))
    .sort((a, b) => b.length - a.length);
  const ALL_INFLECTABLE_KEYS = [...new Set([...Object.keys(UNIT_INFLECTIONS), ...Object.keys(COUNTABLE_INFLECTIONS)])]
    .sort((a, b) => b.length - a.length);
  const IMPLICIT_COUNTABLE_KEYS = Object.keys(COUNTABLE_INFLECTIONS)
    .filter((k) => ['ביצה', 'חלמון', 'חלבון', 'בצל', 'בטטה', 'גזר', 'תפוח אדמה', 'תפוח', 'לימון', 'תפוז', 'עגבנייה', 'עגבניה', 'מלפפון', 'קישוא', 'חציל', 'חזה עוף', 'מרגרינה', 'שמנת מתוקה', 'שמנת חמוצה', "ריצ'", 'אבקת אפייה', 'אבקת אפיה', 'סוכר וניל'].includes(k))
    .sort((a, b) => b.length - a.length);

  function escapeRegexLiteral(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  const FOLLOW_INFLECT_RE = new RegExp(`^\\s+(${ALL_INFLECTABLE_KEYS.map(escapeRegexLiteral).join("|")})(?=$|[\\s,.)+\\-:])`);
  const FOLLOW_HEB_ONE_RE = /^\s+(?:אחד|אחת)(?=$|[\s,.)+\-:])/;
  const SCAN_IMPLICIT_LIST = [...IMPLICIT_UNIT_KEYS, ...IMPLICIT_COUNTABLE_KEYS]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegexLiteral)
    .join("|");
  const SCAN_FRAC_LIST = Object.keys(HEBREW_FRAC_WORDS)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegexLiteral)
    .join("|");
  const SCAN_NUM_WORDS_LIST = Object.keys(HEBREW_NUM_WORDS)
    .sort((a, b) => b.length - a.length)
    .map(escapeRegexLiteral)
    .join("|");

  const QUANTITY_SCANNER_RE = new RegExp(
    [
      // 1) Number + Hebrew fraction ("1 וחצי", "2 ושני שליש")
      `(\\d+(?:\\.\\d+)?\\s*ו-?\\s*(?:${SCAN_FRAC_LIST}))`,
      // 2) Numeric mixed / slash / decimal ("2 ו-1/2", "1/2 2", "2 1/2", "3/4", "2.5", "200")
      `(\\d+\\s*ו-?\\s*\\d+\\s*\\/\\s*\\d+|\\d+\\s*\\/\\s*\\d+\\s+\\d+|\\d+\\s+\\d+\\s*\\/\\s*\\d+|\\d+\\s*\\/\\s*\\d+|\\d+(?:\\.\\d+)?)`,
      // 3) Unit/countable at start of clause with optional "וחצי"/"ורבע"/etc.
      `((?:${SCAN_IMPLICIT_LIST})(?:\\s*ו-?\\s*(?:${SCAN_FRAC_LIST}))?)`,
      // 4) Standalone Hebrew fraction ("חצי", "רבע", "שלושת רבעי")
      `(${SCAN_FRAC_LIST})`,
      // 5) Hebrew number word ("שתי", "שלוש", ...)
      `(${SCAN_NUM_WORDS_LIST})`,
    ].join("|"),
    "g"
  );

  /**
   * Scales ingredient line quantities cleanly (including implicit-1 units,
   * Hebrew number/fraction words, and plural agreement) and highlights modified amounts.
   */
  function scaleIngredientLineHtml(line, mult) {
    const raw = String(line || "").trim();
    if (!raw) return "";
    if (mult === 1) return escapeHtml(raw);

    const normalized = normalizeIngredientForScaling(raw);
    let resultHtml = "";
    let lastIndex = 0;
    let match;

    QUANTITY_SCANNER_RE.lastIndex = 0;
    while ((match = QUANTITY_SCANNER_RE.exec(normalized)) !== null) {
      const fullMatch = match[0];
      const idx = match.index;
      if (idx < lastIndex) continue;

      const beforeAll = normalized.slice(0, idx);
      const beforeChunk = normalized.slice(lastIndex, idx);
      const afterAll = normalized.slice(idx + fullMatch.length);

      // Verify clean token boundaries for Hebrew-word matches (prevent partial word matches like חצי inside חציל)
      const startsHebrew = /^[\u0590-\u05ff]/.test(fullMatch);
      const endsHebrew = /[\u0590-\u05ff]$/.test(fullMatch);
      const prevChar = idx > 0 ? normalized[idx - 1] : "";
      const nextChar = afterAll.length > 0 ? afterAll[0] : "";
      if (startsHebrew && /[\u0590-\u05ff]/.test(prevChar)) continue;
      if (endsHebrew && /[\u0590-\u05ff]/.test(nextChar)) continue;

      resultHtml += escapeHtml(beforeChunk);

      // Guard: temperatures, percentages, durations, dimensions, pan sizes
      const isNonIngredientNum =
        /^\s*(?:מעלות|°|%|דקות|דק'|שעות|שעה|ס"מ|מ"מ|סמ|ממ)(?=$|[\s,.)])/.test(afterAll) ||
        /(?:תבנית|קוטר|מס'|גודל|דרגת)\s*$/.test(beforeAll);

      if (isNonIngredientNum) {
        resultHtml += escapeHtml(fullMatch);
        lastIndex = idx + fullMatch.length;
        continue;
      }

      // Case A: Numeric / mixed numeric match (groups 1 or 2)
      if (match[1] || match[2]) {
        const numericValue = parseNumericTokenValue(fullMatch);
        if (Number.isFinite(numericValue) && numericValue > 0) {
          const scaledNum = numericValue * mult;
          const scaledText = formatCulinaryNumber(scaledNum);
          resultHtml += `<span class="scaled-num">${escapeHtml(scaledText)}</span>`;

          // Adjust following unit/countable inflection if present (e.g. 1 כוס -> 2 כוסות)
          const unitMatch = afterAll.match(FOLLOW_INFLECT_RE);
          if (unitMatch) {
            const matchedUnit = unitMatch[1];
            const inflected = inflectUnitOrNoun(matchedUnit, scaledNum);
            const leadingSpace = unitMatch[0].slice(0, unitMatch[0].length - matchedUnit.length);
            resultHtml += escapeHtml(leadingSpace + inflected);
            lastIndex = idx + fullMatch.length + unitMatch[0].length;
            QUANTITY_SCANNER_RE.lastIndex = lastIndex;
            continue;
          }
          lastIndex = idx + fullMatch.length;
          continue;
        }
      }

      // Case B: Implicit 1 unit or countable item (group 3), e.g., "כוס קקאו", "כף שמן", "ביצה", "כוס וחצי קמח"
      if (match[3]) {
        const isAtClauseStart =
          beforeAll.trim() === "" ||
          /(?:[,+:]|(?:^|\s)(?:או|וגם|עם|ועוד))\s*$/.test(beforeAll);
        const precededByUnmeasured =
          /(?:^|\s)(?:מעט|קצת|קורט|חופן|טיפה|טיפת|לפי|כמות|בערך|מלא|חצי|רבע|שליש|כל)\s*$/.test(beforeAll);
        const isHeaderOrPhrase =
          /^\s*:/.test(afterAll) ||
          /^\s+(?:לפי הטעם|להגשה|לעיטור|למריחה|להברשה|גס|טחון|גדולים|קטנים)\b/.test(afterAll);

        if (isAtClauseStart && !precededByUnmeasured && !isHeaderOrPhrase) {
          // Check optional "וחצי"/"ורבע" suffix inside fullMatch
          const veMatch = fullMatch.match(new RegExp(`^(.+?)\\s*ו-?\\s*(${SCAN_FRAC_LIST})$`));
          let baseUnit = fullMatch;
          let baseVal = 1;
          if (veMatch) {
            baseUnit = veMatch[1].trim();
            baseVal = 1 + (HEBREW_FRAC_WORDS[veMatch[2].replace(/\s+/g, " ")] || 0);
          }

          const scaledNum = baseVal * mult;
          const scaledText = formatCulinaryNumber(scaledNum);
          const inflected = inflectUnitOrNoun(baseUnit, scaledNum);

          // Consume trailing "אחד"/"אחת" (e.g. "ביצה אחת שלמה" -> "2 ביצים שלמה")
          let consumedExtra = 0;
          const oneMatch = afterAll.match(FOLLOW_HEB_ONE_RE);
          if (oneMatch && !veMatch) {
            consumedExtra = oneMatch[0].length;
          }

          resultHtml += `<span class="scaled-num">${escapeHtml(scaledText)}</span> ${escapeHtml(inflected)}`;
          lastIndex = idx + fullMatch.length + consumedExtra;
          QUANTITY_SCANNER_RE.lastIndex = lastIndex;
          continue;
        }
      }

      // Case C: Standalone Hebrew fraction ("חצי כוס סוכר", "רבע בצל", "שלושת רבעי כוס")
      if (match[4]) {
        const fracKey = fullMatch.replace(/\s+/g, " ");
        const fracVal = HEBREW_FRAC_WORDS[fracKey];
        const unitMatch = afterAll.match(FOLLOW_INFLECT_RE);
        const isAdjectiveLike = /^\s+(?:יבש|מתוק|מריר|חלב|גס|טחון|אפוי|כמות|שעה|שעות|דקה|דקות)/.test(afterAll);
        if (fracVal && unitMatch && !isAdjectiveLike) {
          const scaledNum = fracVal * mult;
          const scaledText = formatCulinaryNumber(scaledNum);
          const matchedUnit = unitMatch[1];
          const inflected = inflectUnitOrNoun(matchedUnit, scaledNum);
          const leadingSpace = unitMatch[0].slice(0, unitMatch[0].length - matchedUnit.length);
          resultHtml += `<span class="scaled-num">${escapeHtml(scaledText)}</span>${escapeHtml(leadingSpace + inflected)}`;
          lastIndex = idx + fullMatch.length + unitMatch[0].length;
          QUANTITY_SCANNER_RE.lastIndex = lastIndex;
          continue;
        }
      }

      // Case D: Standalone Hebrew number word before unit/countable ("שתי ביצים", "שלוש כפות")
      if (match[5]) {
        const numVal = HEBREW_NUM_WORDS[fullMatch];
        const unitMatch = afterAll.match(FOLLOW_INFLECT_RE);
        if (numVal && unitMatch) {
          const scaledNum = numVal * mult;
          const scaledText = formatCulinaryNumber(scaledNum);
          const matchedUnit = unitMatch[1];
          const inflected = inflectUnitOrNoun(matchedUnit, scaledNum);
          const leadingSpace = unitMatch[0].slice(0, unitMatch[0].length - matchedUnit.length);
          resultHtml += `<span class="scaled-num">${escapeHtml(scaledText)}</span>${escapeHtml(leadingSpace + inflected)}`;
          lastIndex = idx + fullMatch.length + unitMatch[0].length;
          QUANTITY_SCANNER_RE.lastIndex = lastIndex;
          continue;
        }
      }

      // Fallback: leave unchanged
      resultHtml += escapeHtml(fullMatch);
      lastIndex = idx + fullMatch.length;
    }

    resultHtml += escapeHtml(normalized.slice(lastIndex));
    return resultHtml;
  }

  // =========================================================================
  // LOCAL STORAGE PREFERENCES (FAVORITES, RECENTLY VIEWED, VIEW MODE)
  // =========================================================================

  function getGhToken() {
    try {
      return (localStorage.getItem(STORAGE_GH_TOKEN_KEY) || "").trim();
    } catch (_) {
      return "";
    }
  }

  function setGhToken(token) {
    try {
      if (token) {
        localStorage.setItem(STORAGE_GH_TOKEN_KEY, token.trim());
      } else {
        localStorage.removeItem(STORAGE_GH_TOKEN_KEY);
      }
    } catch (_) {}
    updateCloudSyncBadge();
  }

  function countPendingLocalChanges() {
    const edits = loadJsonStorage(STORAGE_EDITS_KEY, {});
    const added = loadJsonStorage(STORAGE_ADDED_KEY, []);
    const rots = loadJsonStorage(STORAGE_ROTATIONS_KEY, {});
    const editCount = edits && typeof edits === "object" ? Object.keys(edits).length : 0;
    const addedCount = Array.isArray(added) ? added.length : 0;
    const rotCount =
      rots && typeof rots === "object"
        ? Object.values(rots).filter((v) => Number(v) && Number(v) % 360 !== 0).length
        : 0;
    return editCount + addedCount + rotCount;
  }

  function openCloudSyncModal() {
    if (!els.cloudSyncModal) return;
    updateCloudSyncBadge();
    if (els.ghTokenInput) {
      els.ghTokenInput.value = getGhToken();
    }
    els.cloudSyncModal.classList.remove("hidden");
    document.body.classList.add("modal-open");
  }

  function updateCloudSyncBadge() {
    const hasToken = Boolean(getGhToken());
    const pending = countPendingLocalChanges();

    if (els.cloudSyncBtn) {
      els.cloudSyncBtn.classList.toggle("cloud-connected", hasToken);
    }
    if (els.cloudSyncBtnLabel) {
      els.cloudSyncBtnLabel.textContent = hasToken ? "מחובר לענן ✓" : "שמירה בענן";
    }
    if (els.detailCloudSyncBtn) {
      els.detailCloudSyncBtn.classList.toggle("cloud-connected", hasToken);
    }
    if (els.detailCloudSyncLabel) {
      els.detailCloudSyncLabel.textContent = hasToken ? "מחובר לענן ✓" : "שמירה בענן";
    }
    if (els.syncNowBtn) {
      els.syncNowBtn.classList.toggle("hidden", !hasToken);
    }
    if (els.cloudSyncStatusBox) {
      els.cloudSyncStatusBox.classList.toggle("connected", hasToken);
      if (hasToken) {
        els.cloudSyncStatusBox.textContent =
          "✓ מפתח גישה מחובר — כל עריכה, הוספת מתכון או סיבוב תמונה יישמרו אוטומטית לכל המשפחה ב-GitHub.";
      } else if (pending > 0) {
        els.cloudSyncStatusBox.textContent =
          `מצב שמירה מקומית בדפדפן: יש ${pending} שינויים שמורים במכשיר שמוכנים לסנכרון. לחיבור ענן קבוע הזינו מפתח גישה למטה.`;
      } else {
        els.cloudSyncStatusBox.textContent =
          "מצב שמירה מקומית בדפדפן: כל עריכה וסיבוב נשמרים מיד במכשיר זה. לחיבור ענן קבוע הזינו מפתח גישה למטה.";
      }
    }
  }

  function encodeUtf8Base64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function decodeUtf8Base64Url(b64Url) {
    let b64 = String(b64Url || "").trim().replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4 !== 0) b64 += "=";
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8").decode(bytes);
  }

  async function githubPutFile(repoPath, base64Content, commitMessage) {
    const token = getGhToken();
    if (!token) throw new Error("No GitHub token configured");
    const apiBase = `https://api.github.com/repos/${GH_REPO_OWNER}/${GH_REPO_NAME}/contents/${repoPath}`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    };

    let sha = undefined;
    const getRes = await fetch(apiBase, { headers });
    if (getRes.ok) {
      const meta = await getRes.json();
      sha = meta.sha;
    }

    const putBody = { message: commitMessage, content: base64Content, branch: "main" };
    if (sha) putBody.sha = sha;

    const putRes = await fetch(apiBase, {
      method: "PUT",
      headers,
      body: JSON.stringify(putBody),
    });
    if (!putRes.ok) {
      const errData = await putRes.json().catch(() => ({}));
      throw new Error(errData.message || `GitHub HTTP ${putRes.status}`);
    }
    return putRes.json();
  }

  async function syncRecipesJsonToGitHub(commitMessage) {
    const payload = {
      updatedAt: new Date().toISOString().slice(0, 10),
      categories: state.categories,
      recipes: state.recipes,
      courseGallery: state.courseGallery,
      imageRotations: state.imageRotations,
    };
    const jsonStr = JSON.stringify(payload, null, 2);
    return githubPutFile("public/data/recipes.json", encodeUtf8Base64(jsonStr), commitMessage);
  }

  function loadJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function saveJsonStorage(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function getImageRotation(rawPath) {
    if (!rawPath || String(rawPath).startsWith("data:")) return 0;
    const deg = state.imageRotations[stripQuery(rawPath)] || 0;
    return ((deg % 360) + 360) % 360;
  }

  function loadLocalFavoritesMap() {
    return loadJsonStorage(STORAGE_FAVS_KEY, {});
  }

  function saveLocalFavoriteOverride(recipeId, isFav) {
    const map = loadLocalFavoritesMap();
    map[String(recipeId)] = Boolean(isFav);
    saveJsonStorage(STORAGE_FAVS_KEY, map);
  }

  function loadRecentlyViewedIds() {
    const arr = loadJsonStorage(STORAGE_RECENT_KEY, []);
    return Array.isArray(arr) ? arr : [];
  }

  function recordRecentlyViewed(recipeId) {
    const idStr = String(recipeId);
    const prev = loadRecentlyViewedIds().filter((x) => String(x) !== idStr);
    prev.unshift(idStr);
    saveJsonStorage(STORAGE_RECENT_KEY, prev.slice(0, 6));
    renderRecentlyViewed();
  }

  function renderRecentlyViewed() {
    const recentIds = loadRecentlyViewedIds();
    const recentRecipes = recentIds
      .map((id) => state.recipes.find((r) => String(r.id) === String(id)))
      .filter(Boolean);

    const chipsHtml = recentRecipes
      .map((r) => {
        const catMeta = getCategoryMeta(r.categoryId, r.category);
        return `<button type="button" class="recent-chip" data-recent-id="${escapeHtml(r.id)}"><span>${escapeHtml(catMeta.icon)}</span><span>${escapeHtml(r.title)}</span></button>`;
      })
      .join("");

    // Home recently viewed bar
    if (els.homeRecentlyViewedBar && els.homeRecentlyViewedList) {
      if (recentRecipes.length === 0) {
        els.homeRecentlyViewedBar.classList.add("hidden");
      } else {
        els.homeRecentlyViewedBar.classList.remove("hidden");
        els.homeRecentlyViewedList.innerHTML = chipsHtml;
      }
    }

    // Browse recently viewed bar
    if (!els.recentlyViewedBar || !els.recentlyViewedList) return;
    const isFiltering =
      state.activeCategoryId !== "all" ||
      state.searchQuery.trim() !== "" ||
      state.kashrutFilter !== "all" ||
      state.sourceFilter !== "all";
    if (isFiltering || recentRecipes.length === 0) {
      els.recentlyViewedBar.classList.add("hidden");
      return;
    }

    els.recentlyViewedBar.classList.remove("hidden");
    els.recentlyViewedList.innerHTML = chipsHtml;
  }

  function applyViewMode(mode) {
    state.viewMode = mode === "list" ? "list" : "grid";
    try {
      localStorage.setItem(STORAGE_VIEW_KEY, state.viewMode);
    } catch (_) {}
    if (els.recipesGrid) {
      els.recipesGrid.classList.toggle("list-view", state.viewMode === "list");
    }
    if (els.viewGridBtn) els.viewGridBtn.classList.toggle("active", state.viewMode === "grid");
    if (els.viewListBtn) els.viewListBtn.classList.toggle("active", state.viewMode === "list");
  }

  function highlightSearchHtml(text, query) {
    const clean = String(text || "");
    const q = String(query || "").trim();
    if (!q) return escapeHtml(clean);
    const terms = q
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);
    if (terms.length === 0) return escapeHtml(clean);

    const pattern = terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
    const re = new RegExp(`(${pattern})`, "gi");
    let out = "";
    let last = 0;
    let m;
    while ((m = re.exec(clean)) !== null) {
      out += escapeHtml(clean.slice(last, m.index));
      out += `<mark class="search-highlight">${escapeHtml(m[0])}</mark>`;
      last = m.index + m[0].length;
    }
    out += escapeHtml(clean.slice(last));
    return out;
  }

  function renderNotesHtmlWithLinks(rawNotes) {
    const str = String(rawNotes || "").trim();
    const urlRe = /(https?:\/\/[^\s<>"']+)/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = urlRe.exec(str)) !== null) {
      out += escapeHtml(str.slice(last, m.index));
      const url = m[0];
      out += `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent-terracotta);font-weight:700;text-decoration:underline;">${escapeHtml(url)}</a>`;
      last = m.index + url.length;
    }
    out += escapeHtml(str.slice(last));
    return out.replace(/\n/g, "<br>");
  }

  // =========================================================================
  // DATA LOADING & API CALLS
  // =========================================================================

  async function fetchRecipesData(showToastOnComplete = false) {
    try {
      let apiRes = await fetch("/api/recipes", { cache: "no-store" }).catch(() => null);
      state.isLocalServer = Boolean(apiRes && apiRes.ok);
      document.body.classList.toggle("static-cloud-mode", !state.isLocalServer);
      updateCloudSyncBadge();
      if (state.isLocalServer) {
        fetch("/api/health", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((h) => {
            state.hasServerGeminiKey = Boolean(h && h.hasServerGeminiKey);
            updateGeminiKeyUi();
          })
          .catch(() => {});
      } else {
        state.hasServerGeminiKey = false;
      }

      let res = state.isLocalServer ? apiRes : null;
      if (!res) {
        // Fallback for static hosting (e.g. GitHub Pages)
        res = await fetch("data/recipes.json", { cache: "no-store" }).catch(() => null);
      }
      if (!res || !res.ok) throw new Error(`HTTP ${res ? res.status : "network error"}`);
      const data = await res.json();

      if (Array.isArray(data.categories) && data.categories.length > 0) {
        state.categories = data.categories;
      }

      const cloudRotations = data.imageRotations && typeof data.imageRotations === "object" ? data.imageRotations : {};
      const localRotations = !state.isLocalServer ? loadJsonStorage(STORAGE_ROTATIONS_KEY, {}) : {};
      state.imageRotations = { ...cloudRotations, ...localRotations };

      let loadedRecipes = Array.isArray(data.recipes) ? data.recipes : [];
      if (!state.isLocalServer) {
        const localAdded = loadJsonStorage(STORAGE_ADDED_KEY, []);
        const localEdits = loadJsonStorage(STORAGE_EDITS_KEY, {});
        const existingIds = new Set(loadedRecipes.map((r) => String(r.id)));
        const extraAdded = Array.isArray(localAdded)
          ? localAdded.filter((r) => r && !existingIds.has(String(r.id)))
          : [];
        loadedRecipes = [...extraAdded, ...loadedRecipes].map((r) => {
          const override = localEdits[String(r.id)];
          return override ? { ...r, ...override } : r;
        });
      }

      const localFavs = loadLocalFavoritesMap();
      state.recipes = loadedRecipes.map((r) => {
        const key = String(r.id);
        if (Object.prototype.hasOwnProperty.call(localFavs, key)) {
          return { ...r, favorite: Boolean(localFavs[key]) };
        }
        return r;
      });
      state.courseGallery = Array.isArray(data.courseGallery) ? data.courseGallery : [];

      applyViewMode(state.viewMode);
      setViewScreen(state.viewScreen);
      renderAll();

      // Check URL hash for direct recipe link
      handleHashNavigation();

      if (showToastOnComplete) {
        showToast(`נטענו ${state.recipes.length} מתכונים בהצלחה!`);
      }
    } catch (err) {
      console.error("Failed loading recipes:", err);
      showToast("שגיאה בטעינת המתכונים מהשרת");
    }
  }

  async function toggleRecipeFavorite(recipeId, event) {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    const recipe = state.recipes.find((r) => String(r.id) === String(recipeId));
    if (!recipe) return;

    const newFav = !recipe.favorite;
    recipe.favorite = newFav;
    saveLocalFavoriteOverride(recipeId, newFav);
    renderHeaderStats();
    renderCategoryNav();
    renderMainContent();
    if (state.currentRecipeId === recipeId) {
      updateDetailFavButton(newFav);
    }

    if (state.isLocalServer) {
      try {
        await fetch(`/api/recipes/${encodeURIComponent(recipeId)}/favorite`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ favorite: newFav }),
        });
      } catch (err) {
        console.error("Failed toggling favorite on local server:", err);
      }
    }
    showToast(newFav ? "נוסף למועדפים ⭐" : "הוסר מהמועדפים");
  }

  async function rotateImageOnServer(rawImagePath, degrees) {
    if (!rawImagePath) return;
    const cleanPath = stripQuery(rawImagePath);

    if (!state.isLocalServer) {
      const nextDeg = (((state.imageRotations[cleanPath] || 0) + degrees) % 360 + 360) % 360;
      state.imageRotations[cleanPath] = nextDeg;
      saveJsonStorage(STORAGE_ROTATIONS_KEY, state.imageRotations);

      if (state.currentRecipeId) {
        const currentRecipe = getCurrentRecipe();
        if (currentRecipe) renderDetailMediaColumn(currentRecipe);
      }
      if (!els.lightboxModal.classList.contains("hidden")) {
        renderLightboxSlide();
      }
      renderMainContent();

      if (getGhToken()) {
        try {
          showToast("שומר סיבוב תמונה בענן לכל המשפחה...");
          await syncRecipesJsonToGitHub(`סיבוב תמונה (${nextDeg}°)`);
          showToast("התמונה סובבה ונשמרה בענן ✓ (האתר יתעדכן תוך כדקה)");
        } catch (err) {
          console.error("Cloud rotate sync error:", err);
          showToast("התמונה סובבה במכשיר, אך השמירה בענן נכשלה: " + err.message);
        }
      } else {
        showToast("התמונה סובבה ונשמרה במכשיר זה ✓", {
          actionLabel: "☁️ שמירה בענן",
          onAction: openCloudSyncModal,
          duration: 8000,
        });
      }
      return;
    }

    try {
      showToast("מסובב ושומר תמונה...");
      const res = await fetch("/api/rotate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imagePath: cleanPath, degrees }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "שגיאה בסיבוב התמונה");
      }

      // Reset CSS rotation override since physical file on disk was rotated
      delete state.imageRotations[cleanPath];
      // Store cache-busted URL so all views immediately reload the rotated image
      state.imageCacheBusters[cleanPath] = data.imageUrl;

      // Refresh current detail modal image if open
      if (state.currentRecipeId) {
        const currentRecipe = getCurrentRecipe();
        if (currentRecipe) {
          renderDetailMediaColumn(currentRecipe);
        }
      }

      // Refresh lightbox image if open
      if (!els.lightboxModal.classList.contains("hidden")) {
        renderLightboxSlide();
      }

      // Refresh grid thumbnails
      renderMainContent();
      showToast("התמונה סובבה ונשמרה לצמיתות ✓");
    } catch (err) {
      console.error("Rotate error:", err);
      showToast("שגיאה בסיבוב התמונה: " + err.message);
    }
  }

  // =========================================================================
  // FILTERING & SORTING
  // =========================================================================

  function matchesActiveFilters(r, ignoreCategory = false) {
    // 1. Category Filter
    if (!ignoreCategory) {
      if (state.activeCategoryId === "favorites") {
        if (!r.favorite) return false;
      } else if (
        state.activeCategoryId !== "all" &&
        state.activeCategoryId !== "course-gallery"
      ) {
        const catMeta = getCategoryMeta(state.activeCategoryId, "");
        const matchCat =
          r.categoryId === state.activeCategoryId || r.category === catMeta.name;
        if (!matchCat) return false;
      }
    }

    // 2. Kashrut Filter
    if (state.kashrutFilter !== "all") {
      if (state.kashrutFilter === "פסח") {
        if (!isPesachRecipe(r)) return false;
      } else {
        if ((r.kashrut || "פרווה") !== state.kashrutFilter) return false;
      }
    }

    // 3. Source Type Filter
    if (state.sourceFilter !== "all") {
      if (state.sourceFilter === "with-image" && !hasOriginalImages(r)) return false;
      if (state.sourceFilter === "typed" && !isTypedRecipe(r)) return false;
      if (state.sourceFilter === "pdf" && !hasOriginalPdf(r) && r.sourceType !== "pdf") {
        return false;
      }
    }

    // 4. Search Query
    if (state.searchQuery.trim()) {
      const terms = state.searchQuery
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean);

      const haystack = [
        r.title || "",
        r.category || "",
        r.subcategory || "",
        r.kashrut || "",
        (r.ingredients || []).join(" "),
        (r.steps || []).join(" "),
        r.notes || "",
        r.rawText || "",
      ]
        .join(" ")
        .toLowerCase();

      for (const term of terms) {
        if (!haystack.includes(term)) return false;
      }
    }

    return true;
  }

  function getFilteredAndSortedRecipes() {
    const filtered = state.recipes.filter((r) => matchesActiveFilters(r, false));

    filtered.sort((a, b) => {
      if (state.sortBy === "favorites") {
        if (Boolean(a.favorite) !== Boolean(b.favorite)) {
          return a.favorite ? -1 : 1;
        }
      } else if (state.sortBy === "category") {
        const catCmp = String(a.category || "").localeCompare(String(b.category || ""), "he");
        if (catCmp !== 0) return catCmp;
      } else if (state.sortBy === "with-images") {
        const aImg = hasOriginalImages(a);
        const bImg = hasOriginalImages(b);
        if (aImg !== bImg) return aImg ? -1 : 1;
      }
      return String(a.title || "").localeCompare(String(b.title || ""), "he");
    });

    return filtered;
  }

  // =========================================================================
  // RENDERING: CONCEPT 3 HOME, HEADER STATS, SIDEBAR & MAIN GRID
  // =========================================================================

  function setViewScreen(screen) {
    state.viewScreen = screen === "browse" ? "browse" : "home";
    if (els.homeLandingView) {
      els.homeLandingView.classList.toggle("hidden", state.viewScreen !== "home");
    }
    if (els.browseWorkspaceView) {
      els.browseWorkspaceView.classList.toggle("hidden", state.viewScreen !== "browse");
    }
  }

  function renderHomeCategoriesGrid() {
    if (!els.homeCategoriesGrid) return;
    const totalCount = state.recipes.length;
    if (els.homeTotalRecipesNum) {
      els.homeTotalRecipesNum.textContent = totalCount.toLocaleString("he-IL");
    }

    const countsByCatId = {};
    for (const c of state.categories) countsByCatId[c.id] = 0;
    for (const r of state.recipes) {
      // Respect active kashrut filter on home if selected
      if (state.kashrutFilter !== "all") {
        if (state.kashrutFilter === "פסח") {
          if (!isPesachRecipe(r)) continue;
        } else if ((r.kashrut || "פרווה") !== state.kashrutFilter) {
          continue;
        }
      }
      const cid = r.categoryId || getCategoryMeta("", r.category).id;
      countsByCatId[cid] = (countsByCatId[cid] || 0) + 1;
    }

    let html = state.categories
      .map((cat) => {
        const count = countsByCatId[cat.id] || 0;
        return `
          <button type="button" class="home-cat-tile cat-theme-${escapeHtml(cat.id)}" data-home-cat="${escapeHtml(cat.id)}">
            <span class="home-cat-icon">${escapeHtml(cat.icon || "🍲")}</span>
            <span class="home-cat-name">${escapeHtml(cat.name)}</span>
            <span class="home-cat-count">${count} מתכונים</span>
          </button>
        `;
      })
      .join("");

    if (state.courseGallery && state.courseGallery.length > 0 && state.kashrutFilter === "all") {
      html += `
        <button type="button" class="home-cat-tile cat-theme-gallery" data-home-cat="course-gallery">
          <span class="home-cat-icon">📸</span>
          <span class="home-cat-name">גלריית קורס תמי</span>
          <span class="home-cat-count">${state.courseGallery.length} תמונות</span>
        </button>
      `;
    }

    els.homeCategoriesGrid.innerHTML = html;
  }

  function renderAll() {
    renderHeaderStats();
    renderHomeCategoriesGrid();
    renderCategoryNav();
    renderMainContent();
  }

  function renderHeaderStats() {
    const total = state.recipes.length;
    const favs = state.recipes.filter((r) => r.favorite).length;
    const withImages = state.recipes.filter((r) => hasOriginalImages(r)).length;

    els.statTotalCount.textContent = total.toLocaleString("he-IL");
    els.statFavCount.textContent = favs.toLocaleString("he-IL");
    els.statImageCount.textContent = withImages.toLocaleString("he-IL");
  }

  function renderCategoryNav() {
    const totalCount = state.recipes.length;
    const favCount = state.recipes.filter((r) => r.favorite).length;

    // Count per category
    const countsByCatId = {};
    for (const c of state.categories) countsByCatId[c.id] = 0;
    for (const r of state.recipes) {
      const cid = r.categoryId || getCategoryMeta("", r.category).id;
      countsByCatId[cid] = (countsByCatId[cid] || 0) + 1;
    }

    let html = `
      <button type="button" class="cat-nav-btn ${state.activeCategoryId === "all" ? "active" : ""}" data-cat="all">
        <span class="cat-nav-left">
          <span class="cat-nav-icon">📖</span>
          <span class="cat-nav-name">כל המתכונים</span>
        </span>
        <span class="cat-nav-count">${totalCount}</span>
      </button>

      <button type="button" class="cat-nav-btn ${state.activeCategoryId === "favorites" ? "active" : ""}" data-cat="favorites">
        <span class="cat-nav-left">
          <span class="cat-nav-icon">⭐</span>
          <span class="cat-nav-name">מועדפים</span>
        </span>
        <span class="cat-nav-count">${favCount}</span>
      </button>

      <div class="cat-nav-divider"></div>
    `;

    for (const cat of state.categories) {
      const count = countsByCatId[cat.id] || 0;
      const isActive = state.activeCategoryId === cat.id;
      html += `
        <button type="button" class="cat-nav-btn ${isActive ? "active" : ""}" data-cat="${escapeHtml(cat.id)}">
          <span class="cat-nav-left">
            <span class="cat-nav-icon">${escapeHtml(cat.icon || "🍲")}</span>
            <span class="cat-nav-name">${escapeHtml(cat.name)}</span>
          </span>
          <span class="cat-nav-count">${count}</span>
        </button>
      `;
    }

    if (state.courseGallery && state.courseGallery.length > 0) {
      const isGallery = state.activeCategoryId === "course-gallery";
      html += `
        <div class="cat-nav-divider"></div>
        <button type="button" class="cat-nav-btn ${isGallery ? "active" : ""}" data-cat="course-gallery">
          <span class="cat-nav-left">
            <span class="cat-nav-icon">📸</span>
            <span class="cat-nav-name">גלריית קורס תמי פיליפ</span>
          </span>
          <span class="cat-nav-count">${state.courseGallery.length}</span>
        </button>
      `;
    }

    els.categoryNav.innerHTML = html;
  }

  function buildRecipePreviewSnippet(r) {
    if (Array.isArray(r.ingredients) && r.ingredients.length > 0) {
      const pureIngs = r.ingredients.filter((line) => !isIngredientSectionHeader(line));
      const preview = (pureIngs.length > 0 ? pureIngs : r.ingredients).slice(0, 4).join(" • ");
      return "מצרכים: " + preview;
    }
    if (Array.isArray(r.steps) && r.steps.length > 0) {
      return r.steps.slice(0, 2).join(" ");
    }
    if (r.rawText) {
      const cleaned = r.rawText
        .replace(r.title || "", "")
        .replace(/\s+/g, " ")
        .trim();
      if (cleaned) return cleaned.slice(0, 120);
    }
    if (hasOriginalImages(r)) {
      return "מתכון מצולם מקורי — לחצו לצפייה בצילום המלא ובהגדלה";
    }
    return "לחצו לצפייה במתכון המלא";
  }

  function buildCardFooterMeta(r) {
    if (r.prepTime) return `⏱️ ${escapeHtml(r.prepTime)}`;
    const ingCount = (r.ingredients || []).filter((line) => !isIngredientSectionHeader(line)).length;
    const stepCount = (r.steps || []).length;
    if (ingCount > 0 && stepCount > 0) {
      return `🧺 ${ingCount} מצרכים • ${stepCount} שלבים`;
    }
    if (ingCount > 0) return `🧺 ${ingCount} מצרכים`;
    if (r.subcategory) return escapeHtml(r.subcategory);
    return "מתכון ביתי";
  }

  function getSourceLabelBadge(r) {
    const imgCount = Array.isArray(r.originalImages) ? r.originalImages.length : 0;
    if (imgCount > 1) return `📷 ${imgCount} עמודים`;
    if (imgCount === 1 && r.sourceType === "image") return "📷 צילום מקורי";
    if (hasOriginalPdf(r) || r.sourceType === "pdf") return "📄 קובץ PDF";
    if (imgCount === 1) return "📝 מתכון + תמונה";
    return "📝 מתכון מוקלד";
  }

  function renderMainContent() {
    renderRecentlyViewed();

    const hasNonDefaultFilters =
      state.activeCategoryId !== "all" ||
      state.searchQuery.trim() !== "" ||
      state.kashrutFilter !== "all" ||
      state.sourceFilter !== "all";
    els.resetFiltersBtn.classList.toggle("hidden", !hasNonDefaultFilters);

    // Handle Course Tami Philip Gallery tab
    if (state.activeCategoryId === "course-gallery") {
      els.activeCategoryTitle.textContent = "📸 גלריית קורס תמי פיליפ";
      const q = state.searchQuery.trim().toLowerCase();
      const items = state.courseGallery.filter(
        (g) => !q || String(g.title || "").toLowerCase().includes(q)
      );
      els.resultsCountBadge.textContent = `${items.length} תמונות`;
      els.recipesGrid.classList.add("hidden");
      els.emptyState.classList.add("hidden");
      els.courseGallerySection.classList.remove("hidden");

      els.courseGalleryGrid.innerHTML = items
        .map((item, idx) => {
          const imgUrl = resolveAssetUrl(item.imageUrl);
          return `
            <div class="gallery-photo-card" data-gallery-idx="${idx}">
              <img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(item.title)}" loading="lazy" />
              <div class="gallery-photo-caption">
                <span>${escapeHtml(item.title)}</span>
                <span>🔍</span>
              </div>
            </div>
          `;
        })
        .join("");
      return;
    }

    els.courseGallerySection.classList.add("hidden");

    // Set Category Heading
    if (state.activeCategoryId === "all") {
      els.activeCategoryTitle.textContent = "כל המתכונים";
    } else if (state.activeCategoryId === "favorites") {
      els.activeCategoryTitle.textContent = "⭐ מתכונים מועדפים";
    } else {
      const catMeta = getCategoryMeta(state.activeCategoryId, "");
      els.activeCategoryTitle.textContent = `${catMeta.icon} ${catMeta.name}`;
    }

    const filtered = getFilteredAndSortedRecipes();
    els.resultsCountBadge.textContent = `${filtered.length} מתכונים`;

    if (filtered.length === 0) {
      els.recipesGrid.classList.add("hidden");
      els.emptyState.classList.remove("hidden");
      return;
    }

    els.emptyState.classList.add("hidden");
    els.recipesGrid.classList.remove("hidden");

    els.recipesGrid.innerHTML = filtered
      .map((r) => {
        const catMeta = getCategoryMeta(r.categoryId, r.category);
        const kashrut = r.kashrut || "פרווה";
        const hasImg = hasOriginalImages(r);
        const thumbUrl = hasImg ? resolveAssetUrl(r.originalImages[0]) : "";
        const sourceBadge = getSourceLabelBadge(r);
        const snippet = buildRecipePreviewSnippet(r);
        const pesachBadge =
          isPesachRecipe(r) && kashrut !== "פסח"
            ? `<span class="badge badge-kashrut-פסח">🍷 פסח</span>`
            : "";

        const thumbRot = hasImg ? getImageRotation(r.originalImages[0]) : 0;
        const thumbRotStyle = thumbRot ? ` style="transform: rotate(${thumbRot}deg);"` : "";
        const mediaContent = hasImg
          ? `<img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(r.title)}" loading="lazy"${thumbRotStyle} onerror="this.style.display='none'; this.nextElementSibling.classList.remove('hidden');" />
             <div class="card-media-placeholder hidden">
               <span class="placeholder-icon">${escapeHtml(catMeta.icon)}</span>
               <span class="placeholder-cat-label">${escapeHtml(catMeta.name)}</span>
             </div>`
          : `<div class="card-media-placeholder">
               <span class="placeholder-icon">${escapeHtml(catMeta.icon)}</span>
               <span class="placeholder-cat-label">${escapeHtml(catMeta.name)}</span>
             </div>`;

        const cardFooterMeta = buildCardFooterMeta(r);
        const titleHtml = highlightSearchHtml(r.title, state.searchQuery);
        const snippetHtml = highlightSearchHtml(snippet, state.searchQuery);

        return `
          <article class="recipe-card cat-theme-${escapeHtml(catMeta.id)}" data-recipe-id="${escapeHtml(r.id)}" tabindex="0" role="button" aria-label="${escapeHtml(r.title)}">
            <div class="card-media">
              ${mediaContent}
              <div class="card-top-overlay">
                <button
                  type="button"
                  class="card-fav-btn ${r.favorite ? "is-fav" : ""}"
                  data-fav-id="${escapeHtml(r.id)}"
                  title="${r.favorite ? "הסר ממועדפים" : "הוסף למועדפים"}"
                  aria-label="מועדף"
                >
                  ${r.favorite ? "★" : "☆"}
                </button>
                <span class="card-source-pill">${escapeHtml(sourceBadge)}</span>
              </div>
            </div>

            <div class="card-body">
              <div class="card-badges-row">
                <span class="badge badge-cat">${escapeHtml(catMeta.icon)} ${escapeHtml(catMeta.name)}</span>
                <span class="badge badge-kashrut-${escapeHtml(kashrut)}">${escapeHtml(kashrut)}</span>
                ${pesachBadge}
              </div>

              <h3 class="card-title">${titleHtml}</h3>
              <p class="card-preview-text">${snippetHtml}</p>

              <div class="card-footer">
                <span>${cardFooterMeta}</span>
                <span class="card-open-cta">פתיחת מתכון ←</span>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  // =========================================================================
  // HYBRID RECIPE DETAIL VIEW
  // =========================================================================

  function getCurrentRecipe() {
    if (!state.currentRecipeId) return null;
    return state.recipes.find((r) => String(r.id) === String(state.currentRecipeId)) || null;
  }

  function setMobileActivePane(pane) {
    state.mobileActivePane = pane || "ingredients";
    if (els.detailMobileTabs) {
      els.detailMobileTabs.querySelectorAll(".mobile-tab-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.pane === state.mobileActivePane);
      });
    }
    if (els.detailIngredientsPane) {
      els.detailIngredientsPane.classList.toggle("mobile-active", state.mobileActivePane === "ingredients");
    }
    if (els.detailStepsPane) {
      els.detailStepsPane.classList.toggle("mobile-active", state.mobileActivePane === "steps");
    }
    if (els.detailMediaCol) {
      els.detailMediaCol.classList.toggle("mobile-active", state.mobileActivePane === "media");
    }
  }

  function openRecipeDetail(recipeId) {
    const recipe = state.recipes.find((r) => String(r.id) === String(recipeId));
    if (!recipe) return;

    state.currentRecipeId = recipe.id;
    state.currentMultiplier = 1;
    state.checkedIngredients = new Set();
    state.activeStepIndex = null;
    state.currentImageIndex = 0;
    state.mediaCollapsed = false;

    // Reset multiplier buttons UI
    document.querySelectorAll(".mult-btn").forEach((btn) => {
      btn.classList.toggle("active", parseFloat(btn.dataset.mult) === 1);
    });

    // Update URL hash quietly
    if (window.location.hash !== `#recipe=${encodeURIComponent(recipe.id)}`) {
      history.replaceState(null, "", `#recipe=${encodeURIComponent(recipe.id)}`);
    }

    recordRecentlyViewed(recipe.id);
    renderRecipeDetailModal(recipe);
    els.recipeDetailModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeRecipeDetail() {
    state.currentRecipeId = null;
    if (state.kitchenMode) {
      setKitchenMode(false);
    }
    els.detailPdfIframe.classList.add("hidden");
    els.detailPdfIframe.src = "";
    els.recipeDetailModal.classList.add("hidden");
    document.body.style.overflow = "";
    if (window.location.hash.startsWith("#recipe=")) {
      history.replaceState(null, "", window.location.pathname);
    }
  }

  function updateDetailFavButton(isFav) {
    els.detailFavBtn.classList.toggle("is-fav", Boolean(isFav));
    els.detailFavIcon.textContent = isFav ? "★" : "☆";
  }

  function renderRecipeDetailModal(recipe) {
    const catMeta = getCategoryMeta(recipe.categoryId, recipe.category);
    const kashrut = recipe.kashrut || "פרווה";

    updateDetailFavButton(recipe.favorite);

    // Badges
    let badgesHtml = `
      <span class="badge badge-cat">${escapeHtml(catMeta.icon)} ${escapeHtml(catMeta.name)}</span>
      <span class="badge badge-kashrut-${escapeHtml(kashrut)}">${escapeHtml(kashrut)}</span>
    `;
    if (isPesachRecipe(recipe) && kashrut !== "פסח") {
      badgesHtml += `<span class="badge badge-kashrut-פסח">🍷 כשר לפסח</span>`;
    }
    if (recipe.subcategory) {
      badgesHtml += `<span class="badge badge-cat">${escapeHtml(recipe.subcategory)}</span>`;
    }
    els.detailBadges.innerHTML = badgesHtml;

    els.detailRecipeTitle.textContent = recipe.title;

    // Meta row (prepTime, servings, difficulty)
    const metaItems = [];
    if (recipe.prepTime) metaItems.push(`<span class="meta-item">⏱️ זמן הכנה: <strong>${escapeHtml(recipe.prepTime)}</strong></span>`);
    if (recipe.servings) metaItems.push(`<span class="meta-item">🍽️ כמות: <strong>${escapeHtml(recipe.servings)}</strong></span>`);
    if (recipe.difficulty) metaItems.push(`<span class="meta-item">📊 קושי: <strong>${escapeHtml(recipe.difficulty)}</strong></span>`);
    els.detailMetaRow.innerHTML = metaItems.join("");

    // Render Ingredients, Steps, RawText fallback, Notes
    renderDetailIngredients(recipe);
    renderDetailSteps(recipe);
    renderDetailRawTextAndNotes(recipe);

    // Pane visibility (avoid empty columns if a recipe has only steps or only ingredients)
    const hasIngredientsPane = Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0;
    const hasStepsPane =
      (Array.isArray(recipe.steps) && recipe.steps.length > 0) ||
      !els.detailRawTextSection.classList.contains("hidden") ||
      !els.detailNotesSection.classList.contains("hidden");

    if (els.detailIngredientsPane) {
      els.detailIngredientsPane.classList.toggle("hidden", !hasIngredientsPane);
    }
    if (els.detailStepsPane) {
      els.detailStepsPane.classList.toggle("hidden", !hasStepsPane);
    }

    const textPaneCount = (hasIngredientsPane ? 1 : 0) + (hasStepsPane ? 1 : 0);

    // Render Media Column (Original Images & PDF)
    const hasMedia = hasOriginalImages(recipe) || hasOriginalPdf(recipe);
    els.detailMediaCol.classList.toggle("hidden", !hasMedia);
    els.detailHybridGrid.classList.toggle("has-media", hasMedia);
    els.detailHybridGrid.classList.toggle("no-media", !hasMedia);
    els.detailHybridGrid.classList.toggle("single-pane-only", !hasMedia && textPaneCount === 1);
    els.detailHybridGrid.classList.toggle("media-collapsed", Boolean(hasMedia && state.mediaCollapsed));

    if (els.toggleMediaPaneBtn) {
      els.toggleMediaPaneBtn.classList.toggle("hidden", !hasMedia);
      els.toggleMediaPaneBtn.classList.toggle("active", Boolean(hasMedia && !state.mediaCollapsed));
      if (els.toggleMediaPaneLabel) {
        els.toggleMediaPaneLabel.textContent = state.mediaCollapsed ? "הצג צילום מקורי" : "הסתר צילום מקורי";
      }
    }
    if (els.mobileMediaTabBtn) {
      els.mobileMediaTabBtn.classList.toggle("hidden", !hasMedia);
    }

    if (hasMedia) {
      renderDetailMediaColumn(recipe);
    }

    // Default mobile active tab to the first non-empty pane
    setMobileActivePane(hasIngredientsPane ? "ingredients" : hasStepsPane ? "steps" : "media");
  }

  function renderDetailIngredients(recipe) {
    const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
    if (ingredients.length === 0) {
      els.detailIngredientsSection.classList.add("hidden");
      return;
    }

    els.detailIngredientsSection.classList.remove("hidden");
    els.resetCheckedIngredientsBtn.classList.toggle(
      "hidden",
      state.checkedIngredients.size === 0
    );

    els.detailIngredientsList.innerHTML = ingredients
      .map((line, idx) => {
        if (isIngredientSectionHeader(line)) {
          const icon = getIngredientHeaderIcon(line);
          const cleanText = String(line || "").trim();
          return `
            <li class="ingredient-section-header">
              <span class="ingredient-section-icon">${icon}</span>
              <span class="ingredient-section-title">${escapeHtml(cleanText)}</span>
            </li>
          `;
        }

        const isChecked = state.checkedIngredients.has(idx);
        const scaledHtml = scaleIngredientLineHtml(line, state.currentMultiplier);
        return `
          <li class="ingredient-item ${isChecked ? "checked" : ""}" data-ing-idx="${idx}">
            <span class="ingredient-checkbox">✓</span>
            <span class="ingredient-text">${scaledHtml}</span>
          </li>
        `;
      })
      .join("");
  }

  function renderDetailSteps(recipe) {
    const steps = Array.isArray(recipe.steps) ? recipe.steps : [];
    if (steps.length === 0) {
      els.detailStepsSection.classList.add("hidden");
      return;
    }

    els.detailStepsSection.classList.remove("hidden");
    els.detailStepsList.innerHTML = steps
      .map((stepText, idx) => {
        let cls = "step-item";
        if (state.activeStepIndex === idx) cls += " active-step";
        else if (state.activeStepIndex !== null && idx < state.activeStepIndex) {
          cls += " completed-step";
        }
        return `
          <li class="${cls}" data-step-idx="${idx}">
            <span class="step-num">${idx + 1}</span>
            <div class="step-text">${escapeHtml(stepText)}</div>
          </li>
        `;
      })
      .join("");
  }

  function renderDetailRawTextAndNotes(recipe) {
    const hasIngredients = Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0;
    const hasSteps = Array.isArray(recipe.steps) && recipe.steps.length > 0;
    const raw = String(recipe.rawText || "").trim();

    // Show rawText section if ingredients or steps are missing, or if neither exists
    if ((!hasIngredients || !hasSteps) && raw) {
      els.detailRawTextSection.classList.remove("hidden");
      els.detailRawTextBox.textContent = raw;
    } else if (!hasIngredients && !hasSteps && !raw) {
      els.detailRawTextSection.classList.remove("hidden");
      els.detailRawTextBox.textContent =
        "מתכון זה שמור כצילום מקורי — ניתן לצפות בצילום הברור בצד שמאל, להגדיל למסך מלא או לערוך ולהוסיף טקסט.";
    } else {
      els.detailRawTextSection.classList.add("hidden");
    }

    if (recipe.notes && String(recipe.notes).trim()) {
      els.detailNotesSection.classList.remove("hidden");
      els.detailNotesContent.innerHTML = renderNotesHtmlWithLinks(recipe.notes);
    } else {
      els.detailNotesSection.classList.add("hidden");
    }
  }

  function renderDetailMediaColumn(recipe) {
    const images = Array.isArray(recipe.originalImages) ? recipe.originalImages : [];
    const hasImg = images.length > 0;

    if (hasImg) {
      if (state.currentImageIndex >= images.length) {
        state.currentImageIndex = 0;
      }
      const currentRaw = images[state.currentImageIndex];
      const resolvedUrl = resolveAssetUrl(currentRaw);
      const deg = getImageRotation(currentRaw);

      els.detailImageStage.classList.remove("hidden");
      els.detailImageControlsBar.classList.remove("hidden");
      els.detailMainImage.classList.remove("rot-90", "rot-180", "rot-270");
      if (deg === 90 || deg === 180 || deg === 270) {
        els.detailMainImage.classList.add(`rot-${deg}`);
      }
      els.detailMainImage.src = resolvedUrl;
      els.detailMainImage.alt = `${recipe.title} - עמוד ${state.currentImageIndex + 1}`;

      if (images.length > 1) {
        els.detailImagePageBadge.classList.remove("hidden");
        els.detailImagePageBadge.textContent = `עמוד ${state.currentImageIndex + 1} מתוך ${images.length}`;

        els.detailImagePageSwitcher.classList.remove("hidden");
        els.detailImagePageSwitcher.innerHTML = images
          .map((_, idx) => {
            return `<button type="button" class="page-tab-btn ${idx === state.currentImageIndex ? "active" : ""}" data-page-idx="${idx}">עמוד ${idx + 1}</button>`;
          })
          .join("");

        els.detailThumbsStrip.classList.remove("hidden");
        els.detailThumbsStrip.innerHTML = images
          .map((imgPath, idx) => {
            const thumbDeg = getImageRotation(imgPath);
            const thumbStyle = thumbDeg ? ` style="transform: rotate(${thumbDeg}deg);"` : "";
            return `
              <div class="detail-thumb-item ${idx === state.currentImageIndex ? "active" : ""}" data-page-idx="${idx}">
                <img src="${escapeHtml(resolveAssetUrl(imgPath))}" alt="עמוד ${idx + 1}"${thumbStyle} />
              </div>
            `;
          })
          .join("");
      } else {
        els.detailImagePageBadge.classList.add("hidden");
        els.detailImagePageSwitcher.classList.add("hidden");
        els.detailThumbsStrip.classList.add("hidden");
      }
    } else {
      els.detailImagePageBadge.classList.add("hidden");
      els.detailImagePageSwitcher.classList.add("hidden");
      els.detailImageStage.classList.add("hidden");
      els.detailImageControlsBar.classList.add("hidden");
      els.detailThumbsStrip.classList.add("hidden");
    }

    // PDF Box
    if (hasOriginalPdf(recipe)) {
      const pdfUrl = resolveAssetUrl(recipe.originalPdf);
      els.detailPdfBox.classList.remove("hidden");
      els.detailPdfLink.href = pdfUrl;
      els.detailPdfIframe.dataset.pdfSrc = pdfUrl;
    } else {
      els.detailPdfBox.classList.add("hidden");
    }

    // Source provenance
    const sourceFiles = Array.isArray(recipe.sourceFiles) ? recipe.sourceFiles : [];
    if (sourceFiles.length > 0) {
      els.detailSourceProvenance.textContent = `מקור הקובץ: ${sourceFiles.join(" , ")}`;
    } else {
      els.detailSourceProvenance.textContent = `קטגוריה: ${recipe.category || ""}`;
    }
  }

  // =========================================================================
  // KITCHEN MODE & WAKELOCK
  // =========================================================================

  async function setKitchenMode(enabled) {
    state.kitchenMode = Boolean(enabled);
    els.recipeModalCard.classList.toggle("kitchen-mode-active", state.kitchenMode);
    els.toggleKitchenModeBtn.classList.toggle("active", state.kitchenMode);
    els.kitchenActiveBanner.classList.toggle("hidden", !state.kitchenMode);
    els.kitchenModeBtnLabel.textContent = state.kitchenMode ? "מצב מטבח פעיל" : "מצב מטבח";

    if (state.kitchenMode) {
      if ("wakeLock" in navigator) {
        try {
          state.wakeLockSentinel = await navigator.wakeLock.request("screen");
          els.wakeLockStatusText.textContent = "המסך יישאר דלוק בזמן הבישול";
        } catch (_) {
          els.wakeLockStatusText.textContent = "תצוגה מוגדלת פעילה";
        }
      } else {
        els.wakeLockStatusText.textContent = "תצוגה מוגדלת פעילה";
      }
      showToast("מצב מטבח הופעל 👨‍🍳");
    } else {
      if (state.wakeLockSentinel) {
        try {
          await state.wakeLockSentinel.release();
        } catch (_) {}
        state.wakeLockSentinel = null;
      }
    }
  }

  // =========================================================================
  // WHATSAPP / CLIPBOARD SHARE
  // =========================================================================

  async function copyRecipeForWhatsapp() {
    const recipe = getCurrentRecipe();
    if (!recipe) return;

    const lines = [];
    lines.push(`🍲 *${recipe.title}*`);
    lines.push(`קטגוריה: ${recipe.category || ""} | כשרות: ${recipe.kashrut || "פרווה"}`);
    if (state.currentMultiplier !== 1) {
      lines.push(`_(כמויות מוכפלות ב-×${state.currentMultiplier})_`);
    }
    lines.push("");

    if (Array.isArray(recipe.ingredients) && recipe.ingredients.length > 0) {
      lines.push("*🧺 מצרכים:*");
      for (const ing of recipe.ingredients) {
        if (isIngredientSectionHeader(ing)) {
          const icon = getIngredientHeaderIcon(ing);
          lines.push(`\n${icon} *${ing.trim()}*`);
        } else {
          const tmp = document.createElement("div");
          tmp.innerHTML = scaleIngredientLineHtml(ing, state.currentMultiplier);
          lines.push(`• ${tmp.textContent}`);
        }
      }
      lines.push("");
    }

    if (Array.isArray(recipe.steps) && recipe.steps.length > 0) {
      lines.push("*👩‍🍳 אופן ההכנה:*");
      recipe.steps.forEach((s, i) => {
        lines.push(`${i + 1}. ${s}`);
      });
      lines.push("");
    } else if (recipe.rawText) {
      lines.push(recipe.rawText);
      lines.push("");
    }

    if (recipe.notes) {
      lines.push(`💡 *טיפ:* ${recipe.notes}`);
    }

    const formattedText = lines.join("\n").trim();
    try {
      await navigator.clipboard.writeText(formattedText);
      showToast("המתכון הועתק ללוח! ניתן להדביק בוואטסאפ 💬");
    } catch (_) {
      showToast("הועתק!");
    }
  }

  // =========================================================================
  // FULLSCREEN LIGHTBOX (ZOOM, PAN, ROTATE)
  // =========================================================================

  function openLightbox(imagesList, startIndex = 0) {
    if (!Array.isArray(imagesList) || imagesList.length === 0) return;
    state.lightboxImages = imagesList;
    state.lightboxIndex = Math.max(0, Math.min(startIndex, imagesList.length - 1));
    state.lightboxZoom = 1;

    renderLightboxSlide();
    els.lightboxModal.classList.remove("hidden");
  }

  function closeLightbox() {
    els.lightboxModal.classList.add("hidden");
    state.lightboxZoom = 1;
  }

  function renderLightboxSlide() {
    const item = state.lightboxImages[state.lightboxIndex];
    if (!item) return;

    els.lightboxTitle.textContent = item.title || "צילום מתכון";
    els.lightboxCounter.textContent =
      state.lightboxImages.length > 1
        ? `(${state.lightboxIndex + 1} מתוך ${state.lightboxImages.length})`
        : "";

    els.lightboxImg.src = resolveAssetUrl(item.rawPath);
    applyLightboxZoom();

    els.lbPrevBtn.classList.toggle("hidden", state.lightboxImages.length <= 1);
    els.lbNextBtn.classList.toggle("hidden", state.lightboxImages.length <= 1);
  }

  function applyLightboxZoom() {
    const item = state.lightboxImages[state.lightboxIndex];
    const deg = item ? getImageRotation(item.rawPath) : 0;
    els.lightboxImg.style.transform = deg
      ? `scale(${state.lightboxZoom}) rotate(${deg}deg)`
      : `scale(${state.lightboxZoom})`;
    els.lbZoomResetBtn.textContent = `${Math.round(state.lightboxZoom * 100)}%`;
  }

  // =========================================================================
  // ADD / EDIT RECIPE MODAL
  // =========================================================================

  // =========================================================================
  // AI SMART RECIPE IMPORTER (Image / URL / Text)
  // =========================================================================

  function updateGeminiKeyUi() {
    const importer = window.RecipeAiImporter;
    const hasPersonalKey = Boolean(importer && importer.hasApiKey());
    const isConnected = hasPersonalKey || Boolean(state.isLocalServer && state.hasServerGeminiKey);
    if (els.aiKeyToggleBtn) {
      els.aiKeyToggleBtn.classList.toggle("connected", isConnected);
    }
    if (els.aiKeyToggleLabel) {
      if (hasPersonalKey) {
        els.aiKeyToggleLabel.textContent = "Gemini מחובר ✓";
      } else if (state.isLocalServer && state.hasServerGeminiKey) {
        els.aiKeyToggleLabel.textContent = "Gemini מחובר בשרת ✓";
      } else {
        els.aiKeyToggleLabel.textContent = "הגדר מפתח AI";
      }
    }
    if (els.geminiApiKeyInput && importer) {
      els.geminiApiKeyInput.value = importer.getApiKey();
    }
  }

  function setAiImportTab(tab) {
    state.aiActiveTab = tab;
    document.querySelectorAll(".ai-tab-btn").forEach((btn) => {
      const isMatch = btn.dataset.aiTab === tab;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", isMatch ? "true" : "false");
    });
    if (els.aiTabImage) els.aiTabImage.classList.toggle("hidden", tab !== "image");
    if (els.aiTabUrl) els.aiTabUrl.classList.toggle("hidden", tab !== "url");
    if (els.aiTabText) els.aiTabText.classList.toggle("hidden", tab !== "text");
  }

  function setAiImportStatus(kind, message, switchToTab = null, switchBtnLabel = "") {
    if (!els.aiImportStatus) return;
    els.aiImportStatus.classList.remove("hidden", "loading", "success", "error");
    els.aiImportStatus.innerHTML = "";
    if (!kind || kind === "idle" || !message) {
      els.aiImportStatus.classList.add("hidden");
      return;
    }

    els.aiImportStatus.classList.add(kind);
    const span = document.createElement("span");
    span.textContent = message;
    els.aiImportStatus.appendChild(span);

    if (switchToTab && switchBtnLabel) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-secondary btn-sm";
      btn.textContent = switchBtnLabel;
      btn.addEventListener("click", () => {
        setAiImportTab(switchToTab);
        setAiImportStatus("idle", "");
      });
      els.aiImportStatus.appendChild(btn);
    }
  }

  function renderAiSelectedImagesPreview() {
    if (!els.aiSelectedImagesList) return;
    if (!state.aiSelectedImages.length) {
      els.aiSelectedImagesList.classList.add("hidden");
      els.aiSelectedImagesList.innerHTML = "";
      return;
    }
    els.aiSelectedImagesList.classList.remove("hidden");
    els.aiSelectedImagesList.innerHTML = state.aiSelectedImages
      .map(
        (img, idx) => `
          <div class="ai-preview-thumb" title="${escapeHtml(img.name)}">
            <img src="${escapeHtml(img.dataUrl)}" alt="${escapeHtml(img.name)}" />
            <button type="button" class="ai-preview-remove" data-ai-remove-img="${idx}" aria-label="הסר תמונה">✕</button>
          </div>
        `
      )
      .join("");
  }

  async function addAiImageFiles(fileList) {
    const files = Array.from(fileList || []).filter((f) => f && f.type && f.type.startsWith("image/"));
    if (files.length === 0) return;

    const remaining = Math.max(0, 4 - state.aiSelectedImages.length);
    if (remaining === 0) {
      showToast("ניתן להעלות עד 4 תמונות לפענוח בבת אחת");
      return;
    }

    for (const file of files.slice(0, remaining)) {
      try {
        const dataUrl = await compressImageToJpegDataUrl(file, 1400, 0.85);
        state.aiSelectedImages.push({
          name: file.name || `צילום ${state.aiSelectedImages.length + 1}`,
          dataUrl,
        });
      } catch (err) {
        console.error("Image compress failed:", err);
        showToast("שגיאה בקריאת התמונה: " + err.message);
      }
    }
    renderAiSelectedImagesPreview();
    setAiImportStatus("idle", "");
  }

  function applyExtractedRecipeToForm(recipeObj) {
    if (!recipeObj) return;
    els.formTitle.value = recipeObj.title || "";
    if (recipeObj.categoryId) els.formCategory.value = recipeObj.categoryId;
    if (recipeObj.kashrut) els.formKashrut.value = recipeObj.kashrut;
    els.formSubcategory.value = recipeObj.subcategory || "";
    els.formPrepTime.value = recipeObj.prepTime || "";
    els.formServings.value = recipeObj.servings || "";
    els.formIngredients.value = Array.isArray(recipeObj.ingredients)
      ? recipeObj.ingredients.join("\n")
      : "";
    els.formSteps.value = Array.isArray(recipeObj.steps)
      ? recipeObj.steps.join("\n")
      : "";
    els.formNotes.value = recipeObj.notes || "";
    // NOTE: Intentionally do NOT add extracted images to state.formUploadedImages
  }

  function renderAiMultiRecipePicker() {
    if (!els.aiMultiRecipePicker) return;
    if (state.aiExtractedRecipes.length <= 1) {
      els.aiMultiRecipePicker.classList.add("hidden");
      els.aiMultiRecipePicker.innerHTML = "";
      return;
    }

    els.aiMultiRecipePicker.classList.remove("hidden");
    const cardsHtml = state.aiExtractedRecipes
      .map(
        (rec, idx) => `
          <button
            type="button"
            class="ai-multi-card ${idx === state.aiActiveRecipeIdx ? "active" : ""}"
            data-ai-pick-idx="${idx}"
          >
            ${idx + 1}. ${escapeHtml(rec.title)} (${escapeHtml(rec.kashrut)})
          </button>
        `
      )
      .join("");

    els.aiMultiRecipePicker.innerHTML = `
      <div class="ai-multi-title">זוהו ${state.aiExtractedRecipes.length} מתכונים — לחץ על מתכון לטעינה בטופס (שמור כל אחד בנפרד):</div>
      <div class="ai-multi-cards">${cardsHtml}</div>
    `;
  }

  function handleExtractedRecipesResult(recipes, customSuccessMsg = "", sourceNote = "") {
    const list = Array.isArray(recipes) ? recipes : [];
    state.aiExtractedRecipes = list;
    state.aiActiveRecipeIdx = 0;

    if (list.length === 0) {
      renderAiMultiRecipePicker();
      const reason = sourceNote
        ? `לא נמצא מתכון ברור (${sourceNote}).`
        : "לא הצלחנו לחלץ מתכון מהקלט.";
      setAiImportStatus(
        "error",
        `${reason} נסו להדביק טקסט ישירות או להעלות צילום מסך חד יותר.`,
        state.aiActiveTab === "url" ? "text" : null,
        state.aiActiveTab === "url" ? "עבור להדבקת טקסט" : ""
      );
      return;
    }

    applyExtractedRecipeToForm(list[0]);
    renderAiMultiRecipePicker();

    if (list.length === 1) {
      setAiImportStatus(
        "success",
        customSuccessMsg || "המתכון מולא אוטומטית למטה ✓ בדקו את השדות ולחצו '💾 שמור מתכון'."
      );
    } else {
      setAiImportStatus(
        "success",
        `זוהו ${list.length} מתכונים! המתכון הראשון כבר מולא למטה — לאחר שתשמור אותו תוכל לפתוח ולשמור גם את הבאים.`
      );
    }

    if (els.formTitle) {
      els.formTitle.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function setAiButtonsBusy(busy) {
    state.aiBusy = busy;
    [els.runAiImageImportBtn, els.runAiUrlImportBtn, els.runAiTextImportBtn].forEach((btn) => {
      if (btn) btn.disabled = busy;
    });
  }

  function getAiAuthConfig() {
    const importer = window.RecipeAiImporter;
    const apiKey = importer ? importer.getApiKey() : "";
    if (apiKey) {
      return { apiKey, useServerProxy: false };
    }
    if (state.isLocalServer && state.hasServerGeminiKey) {
      return { apiKey: "", useServerProxy: true };
    }
    return null;
  }

  function requireGeminiKeyOrPrompt() {
    const auth = getAiAuthConfig();
    if (!auth) {
      if (els.aiKeyConfigBox) els.aiKeyConfigBox.classList.remove("hidden");
      if (els.geminiApiKeyInput) els.geminiApiKeyInput.focus();
      setAiImportStatus(
        "error",
        "כדי להשתמש בפענוח AI, הדביקו למעלה מפתח חינמי של Gemini API מ-Google AI Studio."
      );
      return null;
    }
    return auth;
  }

  async function runAiExtractionTask(loadingText, asyncFn) {
    if (state.aiBusy) return;
    setAiButtonsBusy(true);
    setAiImportStatus("loading", loadingText);
    try {
      await asyncFn();
    } catch (err) {
      console.error("AI Import failed:", err);
      const suggestAlt = state.aiActiveTab === "url" ? "text" : null;
      setAiImportStatus(
        "error",
        err.message || "שגיאה בפענוח המתכון",
        suggestAlt,
        suggestAlt ? "נסה הדבקת טקסט / צילום מסך" : ""
      );
    } finally {
      setAiButtonsBusy(false);
    }
  }

  async function handleAiImageImport() {
    if (state.aiSelectedImages.length === 0) {
      setAiImportStatus("error", "נא לבחור או להדביק (Ctrl+V) לפחות תמונה אחת.");
      return;
    }
    const auth = requireGeminiKeyOrPrompt();
    if (!auth) return;

    await runAiExtractionTask("⏳ Gemini מפענח את התמונה ומארגן מצרכים ושלבי הכנה...", async () => {
      const res = await window.RecipeAiImporter.extractFromImages(
        state.aiSelectedImages.map((img) => img.dataUrl),
        auth.apiKey,
        { useServerProxy: auth.useServerProxy }
      );
      handleExtractedRecipesResult(res.recipes, "", res.sourceNote);
    });
  }

  async function handleAiUrlImport() {
    let url = (els.aiUrlInput ? els.aiUrlInput.value : "").trim();
    if (!url) {
      setAiImportStatus("error", "נא להדביק קישור למתכון או לסרטון יוטיוב.");
      return;
    }
    if (!/^https?:\/\//i.test(url)) {
      url = "https://" + url;
      if (els.aiUrlInput) els.aiUrlInput.value = url;
    }

    const importer = window.RecipeAiImporter;
    const isYt = importer && importer.isYouTubeUrl(url);

    await runAiExtractionTask("⏳ מושך את המתכון מהקישור...", async () => {
      if (state.isLocalServer && !isYt) {
        const localRes = await fetch("/api/import-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
        const localData = await localRes.json().catch(() => ({}));

        if (localRes.ok && localData.ok && localData.method === "json-ld" && localData.recipe && localData.isHebrew) {
          handleExtractedRecipesResult(
            [localData.recipe],
            "המתכון נמשך ישירות מהאתר (בחינם וללא צורך בשימוש במכסת ה-AI) ✓"
          );
          return;
        }

        const auth = getAiAuthConfig();
        if (localRes.ok && localData.ok && localData.pageTextFallback) {
          if (!auth) {
            if (els.aiKeyConfigBox) els.aiKeyConfigBox.classList.remove("hidden");
            throw new Error(
              localData.recipe && !localData.isHebrew
                ? "המתכון באנגלית — הזינו מפתח Gemini חינמי כדי לתרגם ולמלא אוטומטית."
                : "באתר זה אין תגית מתכון תקנית — הזינו מפתח Gemini חינמי כדי לחלץ אוטומטית מהטקסט."
            );
          }
          setAiImportStatus("loading", "⏳ מתרגם ומארגן את המתכון מתוך הדף בעזרת Gemini...");
          const textRes = await importer.extractFromText(
            localData.pageTextFallback,
            auth.apiKey,
            localData.url || url,
            { useServerProxy: auth.useServerProxy }
          );
          handleExtractedRecipesResult(textRes.recipes, "", textRes.sourceNote);
          return;
        }
      }

      const auth = requireGeminiKeyOrPrompt();
      if (!auth) return;
      setAiImportStatus(
        "loading",
        isYt ? "⏳ צופה בסרטון היוטיוב ומחלץ מתכון בעברית..." : "⏳ Gemini קורא את דף המתכון מהקישור..."
      );
      const res = await importer.extractFromUrl(url, auth.apiKey, {
        useServerProxy: auth.useServerProxy,
      });
      handleExtractedRecipesResult(res.recipes, "", res.sourceNote);
    });
  }

  async function handleAiTextImport() {
    const rawText = (els.aiRawTextInput ? els.aiRawTextInput.value : "").trim();
    if (!rawText) {
      setAiImportStatus("error", "נא להדביק טקסט של מתכון בתיבה.");
      return;
    }
    const auth = requireGeminiKeyOrPrompt();
    if (!auth) return;

    await runAiExtractionTask("⏳ Gemini מסדר את הטקסט למצרכים ושלבי הכנה...", async () => {
      const res = await window.RecipeAiImporter.extractFromText(rawText, auth.apiKey, "", {
        useServerProxy: auth.useServerProxy,
      });
      handleExtractedRecipesResult(res.recipes, "", res.sourceNote);
    });
  }

  function resetAiImportPanel() {
    state.aiSelectedImages = [];
    state.aiExtractedRecipes = [];
    state.aiActiveRecipeIdx = 0;
    if (els.aiImageInput) els.aiImageInput.value = "";
    if (els.aiUrlInput) els.aiUrlInput.value = "";
    if (els.aiRawTextInput) els.aiRawTextInput.value = "";
    renderAiSelectedImagesPreview();
    renderAiMultiRecipePicker();
    setAiImportStatus("idle", "");
    setAiImportTab("image");
    updateGeminiKeyUi();
  }

  function openRecipeFormModal(recipeToEdit = null) {
    state.editingRecipeId = recipeToEdit ? recipeToEdit.id : null;
    els.uploadStatusText.textContent = "";
    els.formImageUpload.value = "";

    if (els.aiImportPanel) {
      els.aiImportPanel.classList.toggle("hidden", Boolean(recipeToEdit));
      if (!recipeToEdit) {
        resetAiImportPanel();
      }
    }

    if (recipeToEdit) {
      els.formModalTitle.textContent = `עריכת מתכון: ${recipeToEdit.title}`;
      els.formRecipeId.value = recipeToEdit.id;
      els.formTitle.value = recipeToEdit.title || "";
      els.formCategory.value = recipeToEdit.categoryId || "cakes";
      els.formKashrut.value = recipeToEdit.kashrut || "פרווה";
      els.formSubcategory.value = recipeToEdit.subcategory || "";
      els.formPrepTime.value = recipeToEdit.prepTime || "";
      els.formServings.value = recipeToEdit.servings || "";
      els.formIngredients.value = (recipeToEdit.ingredients || []).join("\n");
      els.formSteps.value = (recipeToEdit.steps || []).join("\n");
      els.formNotes.value = recipeToEdit.notes || "";
      state.formUploadedImages = Array.isArray(recipeToEdit.originalImages)
        ? [...recipeToEdit.originalImages]
        : [];
    } else {
      els.formModalTitle.textContent = "הוספת מתכון חדש לספר המשפחתי";
      els.formRecipeId.value = "";
      els.formTitle.value = "";
      els.formCategory.value =
        state.activeCategoryId !== "all" &&
        state.activeCategoryId !== "favorites" &&
        state.activeCategoryId !== "course-gallery"
          ? state.activeCategoryId
          : "cakes";
      els.formKashrut.value = "פרווה";
      els.formSubcategory.value = "";
      els.formPrepTime.value = "";
      els.formServings.value = "";
      els.formIngredients.value = "";
      els.formSteps.value = "";
      els.formNotes.value = "";
      state.formUploadedImages = [];
    }

    renderFormUploadedImagesPills();
    els.recipeFormModal.classList.remove("hidden");
    els.recipeFormModal.scrollTop = 0;
  }

  function closeRecipeFormModal() {
    els.recipeFormModal.classList.add("hidden");
    state.editingRecipeId = null;
  }

  function renderFormUploadedImagesPills() {
    els.formUploadedImagesList.innerHTML = state.formUploadedImages
      .map((imgPath, idx) => {
        const name = String(imgPath).startsWith("data:")
          ? `תמונה שהועלתה (${idx + 1})`
          : imgPath.split("/").pop();
        return `
          <span class="uploaded-pill">
            <span>📷 ${escapeHtml(name)}</span>
            <button type="button" data-remove-img="${idx}" title="הסר תמונה">✕</button>
          </span>
        `;
      })
      .join("");
  }

  function compressImageToJpegDataUrl(file, maxDim = 1200, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("שגיאה בקריאת הקובץ"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("קובץ תמונה לא תקין"));
        img.onload = () => {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleFileUploadChange(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (!state.isLocalServer) {
      els.uploadStatusText.textContent = "מעבד תמונה...";
      try {
        const compressedDataUrl = await compressImageToJpegDataUrl(file, 1200, 0.82);
        const token = getGhToken();
        if (token) {
          els.uploadStatusText.textContent = "מעלה תמונה ל-GitHub...";
          const base64Body = compressedDataUrl.split(",")[1];
          const safeBase =
            (file.name || "recipe").replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40) ||
            "recipe";
          const fileName = `${Date.now()}_${safeBase}.jpg`;
          const repoPath = `public/recipe-images/uploads/${fileName}`;
          await githubPutFile(repoPath, base64Body, `העלאת תמונת מתכון: ${fileName}`);
          state.formUploadedImages.push(`/recipe-images/uploads/${fileName}`);
          renderFormUploadedImagesPills();
          els.uploadStatusText.textContent = "התמונה הועלתה לענן ✓";
        } else {
          state.formUploadedImages.push(compressedDataUrl);
          renderFormUploadedImagesPills();
          els.uploadStatusText.textContent = "התמונה נשמרה בדפדפן ✓";
        }
      } catch (err) {
        console.error("Cloud/offline upload failed:", err);
        els.uploadStatusText.textContent = "שגיאה בהעלאת התמונה: " + err.message;
      } finally {
        e.target.value = "";
      }
      return;
    }

    els.uploadStatusText.textContent = "מעלה תמונה לשרת...";
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, dataUrl }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "שגיאה בהעלאת הקובץ");
      }

      state.formUploadedImages.push(data.imageUrl);
      renderFormUploadedImagesPills();
      els.uploadStatusText.textContent = "התמונה הועלתה בהצלחה ✓";
    } catch (err) {
      console.error("Upload failed:", err);
      els.uploadStatusText.textContent = "שגיאה בהעלאת התמונה";
    } finally {
      e.target.value = "";
    }
  }

  async function handleSaveRecipeForm(e) {
    e.preventDefault();
    const title = els.formTitle.value.trim();
    if (!title) {
      showToast("נא להזין שם מתכון");
      return;
    }

    const catId = els.formCategory.value;
    const catMeta = getCategoryMeta(catId, "");
    const payload = {
      title,
      categoryId: catId,
      category: catMeta.name,
      kashrut: els.formKashrut.value,
      subcategory: els.formSubcategory.value.trim(),
      prepTime: els.formPrepTime.value.trim(),
      servings: els.formServings.value.trim(),
      ingredients: els.formIngredients.value
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      steps: els.formSteps.value
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      notes: els.formNotes.value.trim(),
      originalImages: state.formUploadedImages,
    };

    const isEdit = Boolean(state.editingRecipeId);

    if (!state.isLocalServer) {
      try {
        let savedRecipe;
        if (isEdit) {
          const existing = state.recipes.find((r) => String(r.id) === String(state.editingRecipeId));
          savedRecipe = {
            ...(existing || {}),
            ...payload,
            id: String(state.editingRecipeId),
            updatedAt: new Date().toISOString(),
          };
          const idx = state.recipes.findIndex((r) => String(r.id) === String(savedRecipe.id));
          if (idx !== -1) state.recipes[idx] = savedRecipe;

          const localEdits = loadJsonStorage(STORAGE_EDITS_KEY, {});
          localEdits[savedRecipe.id] = savedRecipe;
          saveJsonStorage(STORAGE_EDITS_KEY, localEdits);

          const localAdded = loadJsonStorage(STORAGE_ADDED_KEY, []);
          const addedIdx = localAdded.findIndex((r) => String(r.id) === String(savedRecipe.id));
          if (addedIdx !== -1) {
            localAdded[addedIdx] = savedRecipe;
            saveJsonStorage(STORAGE_ADDED_KEY, localAdded);
          }
        } else {
          savedRecipe = {
            id: `web-${Date.now()}`,
            ...payload,
            sourceType: "manual",
            courseFolder: "",
            isPdf: false,
            originalPdf: null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          state.recipes.unshift(savedRecipe);
          const localAdded = loadJsonStorage(STORAGE_ADDED_KEY, []);
          localAdded.unshift(savedRecipe);
          saveJsonStorage(STORAGE_ADDED_KEY, localAdded);
        }

        closeRecipeFormModal();
        renderAll();
        openRecipeDetail(savedRecipe.id);

        if (getGhToken()) {
          showToast("שומר מתכון לענן (GitHub)...");
          await syncRecipesJsonToGitHub(
            isEdit ? `עדכון מתכון: ${savedRecipe.title}` : `הוספת מתכון חדש: ${savedRecipe.title}`
          );
          showToast(
            isEdit
              ? "המתכון עודכן ונשמר גם ב-GitHub לכל המשפחה ✓"
              : "המתכון נוסף ונשמר גם ב-GitHub לכל המשפחה ✓"
          );
        } else {
          showToast(
            isEdit
              ? "המתכון עודכן ונשמר בדפדפן ✓"
              : "המתכון החדש נשמר בדפדפן ✓",
            {
              actionLabel: "☁️ שמירה בענן",
              onAction: openCloudSyncModal,
              duration: 8000,
            }
          );
        }
      } catch (err) {
        console.error("Static save/sync error:", err);
        showToast("שמירה מקומית בוצעה, אך הסנכרון ל-GitHub נכשל: " + err.message);
      }
      return;
    }

    try {
      const url = isEdit
        ? `/api/recipes/${encodeURIComponent(state.editingRecipeId)}`
        : "/api/recipes";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "שגיאה בשמירת המתכון");
      }

      const savedRecipe = data.recipe;
      if (isEdit) {
        const idx = state.recipes.findIndex((r) => String(r.id) === String(savedRecipe.id));
        if (idx !== -1) state.recipes[idx] = savedRecipe;
      } else {
        state.recipes.unshift(savedRecipe);
      }

      closeRecipeFormModal();
      renderAll();
      openRecipeDetail(savedRecipe.id);
      showToast(isEdit ? "המתכון עודכן ונשמר בהצלחה ✓" : "המתכון החדש נוסף לספר המתכונים ✓");
    } catch (err) {
      console.error("Save error:", err);
      showToast("שגיאה בשמירה: " + err.message);
    }
  }

  // =========================================================================
  // EVENT LISTENERS & INITIALIZATION
  // =========================================================================

  function handleHashNavigation() {
    const hash = window.location.hash || "";
    if (hash.startsWith("#recipe=")) {
      const id = decodeURIComponent(hash.slice("#recipe=".length));
      const found = state.recipes.find((r) => String(r.id) === id);
      if (found) {
        openRecipeDetail(found.id);
      }
      return;
    }

    if (hash.startsWith("#import-recipe=")) {
      const encoded = hash.slice("#import-recipe=".length);
      try {
        const jsonStr = decodeUtf8Base64Url(encoded);
        const raw = JSON.parse(jsonStr);
        history.replaceState(null, "", window.location.pathname + window.location.search);
        openRecipeFormModal(null);
        const normalized = window.RecipeAiImporter
          ? window.RecipeAiImporter.normalizeExtractedRecipe(raw, "")
          : raw;
        applyExtractedRecipeToForm(normalized);
        setAiImportStatus(
          "success",
          "המתכון יובא מתוסף הכרום ✓ בדקו את השדות ולחצו '💾 שמור מתכון'."
        );
      } catch (err) {
        console.error("Failed parsing #import-recipe payload:", err);
        showToast("לא ניתן היה לקרוא את המתכון מהקישור");
      }
      return;
    }

    if (hash.startsWith("#import-url=")) {
      const rawUrl = decodeURIComponent(hash.slice("#import-url=".length));
      history.replaceState(null, "", window.location.pathname + window.location.search);
      openRecipeFormModal(null);
      setAiImportTab("url");
      if (els.aiUrlInput) {
        els.aiUrlInput.value = rawUrl;
      }
      if (rawUrl) {
        handleAiUrlImport();
      }
    }
  }

  function resetAllFilters(targetScreen = null) {
    state.activeCategoryId = "all";
    state.searchQuery = "";
    state.kashrutFilter = "all";
    state.sourceFilter = "all";
    els.searchInput.value = "";
    els.clearSearchBtn.classList.add("hidden");
    if (els.homeSearchInput) {
      els.homeSearchInput.value = "";
    }

    document.querySelectorAll("#kashrutFilterGroup .filter-pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.kashrut === "all");
    });
    if (els.homeKashrutGroup) {
      els.homeKashrutGroup.querySelectorAll(".filter-pill").forEach((b) => {
        b.classList.toggle("active", b.dataset.kashrut === "all");
      });
    }
    document.querySelectorAll("#sourceFilterGroup .filter-pill").forEach((b) => {
      b.classList.toggle("active", b.dataset.source === "all");
    });
    document.querySelectorAll(".quick-tag").forEach((b) => b.classList.remove("active"));

    if (targetScreen === "home" || targetScreen === "browse") {
      setViewScreen(targetScreen);
    }
    renderCategoryNav();
    renderHomeCategoriesGrid();
    renderMainContent();
  }

  function bindEvents() {
    // Brand Home & Back to Home clicks
    els.brandHomeBtn.addEventListener("click", () => resetAllFilters("home"));
    if (els.backToHomeBtn) {
      els.backToHomeBtn.addEventListener("click", () => resetAllFilters("home"));
    }

    // Header Favorites Shortcut
    if (els.headerFavsBtn) {
      els.headerFavsBtn.addEventListener("click", () => {
        state.activeCategoryId = "favorites";
        setViewScreen("browse");
        renderCategoryNav();
        renderMainContent();
      });
    }

    // Concept 3 Home Landing Interactions
    if (els.homeBrowseAllBtn) {
      els.homeBrowseAllBtn.addEventListener("click", () => {
        state.activeCategoryId = "all";
        setViewScreen("browse");
        renderCategoryNav();
        renderMainContent();
      });
    }

    if (els.homeCategoriesGrid) {
      els.homeCategoriesGrid.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-home-cat]");
        if (!btn) return;
        state.activeCategoryId = btn.dataset.homeCat;
        setViewScreen("browse");
        renderCategoryNav();
        renderMainContent();
      });
    }

    if (els.homeRecentlyViewedList) {
      els.homeRecentlyViewedList.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-recent-id]");
        if (!chip) return;
        openRecipeDetail(chip.dataset.recentId);
      });
    }

    if (els.homeKashrutGroup) {
      els.homeKashrutGroup.addEventListener("click", (e) => {
        const btn = e.target.closest(".filter-pill");
        if (!btn) return;
        state.kashrutFilter = btn.dataset.kashrut;
        els.homeKashrutGroup.querySelectorAll(".filter-pill").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        if (els.kashrutFilterGroup) {
          els.kashrutFilterGroup.querySelectorAll(".filter-pill").forEach((b) => {
            b.classList.toggle("active", b.dataset.kashrut === state.kashrutFilter);
          });
        }
        renderHomeCategoriesGrid();
        renderMainContent();
      });
    }

    if (els.homeSearchInput) {
      const handleHomeSearchTrigger = (focusBrowseInput) => {
        const q = els.homeSearchInput.value;
        state.searchQuery = q;
        els.searchInput.value = q;
        els.clearSearchBtn.classList.toggle("hidden", !q);
        if (q.trim().length > 0 || focusBrowseInput) {
          state.activeCategoryId = "all";
          setViewScreen("browse");
          renderCategoryNav();
          renderMainContent();
          if (focusBrowseInput && els.searchInput) {
            els.searchInput.focus();
            const len = els.searchInput.value.length;
            els.searchInput.setSelectionRange(len, len);
          }
        }
      };

      els.homeSearchInput.addEventListener("input", () => {
        if (els.homeSearchInput.value.trim().length > 0) {
          handleHomeSearchTrigger(true);
        }
      });

      els.homeSearchInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handleHomeSearchTrigger(true);
        }
      });
    }

    // Cloud Sync Modal Controls
    const closeCloudSyncModal = () => {
      if (!els.cloudSyncModal) return;
      els.cloudSyncModal.classList.add("hidden");
      if (
        els.recipeDetailModal.classList.contains("hidden") &&
        els.recipeFormModal.classList.contains("hidden")
      ) {
        document.body.classList.remove("modal-open");
      }
    };

    if (els.cloudSyncBtn && els.cloudSyncModal) {
      els.cloudSyncBtn.addEventListener("click", openCloudSyncModal);
      els.cloudSyncModal.addEventListener("click", (e) => {
        if (e.target === els.cloudSyncModal) closeCloudSyncModal();
      });
    }

    if (els.detailCloudSyncBtn) {
      els.detailCloudSyncBtn.addEventListener("click", openCloudSyncModal);
    }

    if (els.closeCloudSyncModalBtn) {
      els.closeCloudSyncModalBtn.addEventListener("click", closeCloudSyncModal);
    }

    if (els.saveGhTokenBtn) {
      els.saveGhTokenBtn.addEventListener("click", async () => {
        const token = (els.ghTokenInput ? els.ghTokenInput.value : "").trim();
        if (!token) {
          showToast("נא להדביק מפתח גישה (GitHub Token)");
          return;
        }
        els.saveGhTokenBtn.disabled = true;
        els.saveGhTokenBtn.textContent = "בודק חיבור...";
        try {
          const res = await fetch(`https://api.github.com/repos/${GH_REPO_OWNER}/${GH_REPO_NAME}`, {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/vnd.github+json",
            },
          });
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          const repoData = await res.json();
          if (repoData.permissions && repoData.permissions.push === false) {
            throw new Error("למפתח אין הרשאת כתיבה לריפוזיטורי");
          }
          setGhToken(token);
          updateCloudSyncBadge();
          if (countPendingLocalChanges() > 0) {
            els.saveGhTokenBtn.textContent = "מסנכרן שינויים...";
            await syncRecipesJsonToGitHub("סנכרון שינויים מקומיים לענן");
            showToast("החיבור אומת וכל השינויים המקומיים סונכרנו לענן ✓ (האתר יתעדכן תוך כדקה)", {
              duration: 6000,
            });
          } else {
            showToast("החיבור ל-GitHub אומת ונשמר ✓ מעכשיו שינויים יעלו לענן");
          }
        } catch (err) {
          showToast("אימות המפתח נכשל: " + err.message);
        } finally {
          els.saveGhTokenBtn.disabled = false;
          els.saveGhTokenBtn.textContent = "💾 שמור ובדוק חיבור";
        }
      });
    }

    if (els.syncNowBtn) {
      els.syncNowBtn.addEventListener("click", async () => {
        if (!getGhToken()) {
          showToast("נא להזין ולשמור מפתח גישה קודם");
          return;
        }
        els.syncNowBtn.disabled = true;
        els.syncNowBtn.textContent = "מסנכרן לענן...";
        try {
          await syncRecipesJsonToGitHub("סנכרון שינויים לענן");
          showToast("כל השינויים סונכרנו ל-GitHub ✓ (האתר יתעדכן תוך כדקה)", { duration: 6000 });
        } catch (err) {
          showToast("שגיאה בסנכרון: " + err.message);
        } finally {
          els.syncNowBtn.disabled = false;
          els.syncNowBtn.textContent = "☁️ סנכרן שינויים לענן עכשיו";
        }
      });
    }

    if (els.clearGhTokenBtn) {
      els.clearGhTokenBtn.addEventListener("click", () => {
        setGhToken("");
        if (els.ghTokenInput) els.ghTokenInput.value = "";
        updateCloudSyncBadge();
        showToast("החיבור לענן נותק מהדפדפן");
      });
    }

    if (els.exportRecipesJsonBtn) {
      els.exportRecipesJsonBtn.addEventListener("click", () => {
        try {
          const payload = {
            recipes: state.recipes,
            courseGallery: state.courseGallery,
            exportedAt: new Date().toISOString(),
          };
          const blob = new Blob([JSON.stringify(payload, null, 2)], {
            type: "application/json;charset=utf-8",
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "recipes.json";
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          showToast("קובץ recipes.json הורד בהצלחה ✓");
        } catch (err) {
          showToast("שגיאה בייצוא הקובץ");
        }
      });
    }

    // View Mode Toggle (Grid / List)
    if (els.viewGridBtn) {
      els.viewGridBtn.addEventListener("click", () => applyViewMode("grid"));
    }
    if (els.viewListBtn) {
      els.viewListBtn.addEventListener("click", () => applyViewMode("list"));
    }

    // Recently Viewed Bar clicks
    if (els.recentlyViewedList) {
      els.recentlyViewedList.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-recent-id]");
        if (chip) openRecipeDetail(chip.dataset.recentId);
      });
    }

    // Mobile Tabs & Media Pane Toggle inside Detail Page
    if (els.detailMobileTabs) {
      els.detailMobileTabs.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-pane]");
        if (btn) setMobileActivePane(btn.dataset.pane);
      });
    }
    if (els.toggleMediaPaneBtn) {
      els.toggleMediaPaneBtn.addEventListener("click", () => {
        state.mediaCollapsed = !state.mediaCollapsed;
        els.detailHybridGrid.classList.toggle("media-collapsed", state.mediaCollapsed);
        els.toggleMediaPaneBtn.classList.toggle("active", !state.mediaCollapsed);
        if (els.toggleMediaPaneLabel) {
          els.toggleMediaPaneLabel.textContent = state.mediaCollapsed ? "הצג צילום מקורי" : "הסתר צילום מקורי";
        }
      });
    }

    // Floating Scroll-to-Top button
    if (els.scrollTopBtn) {
      window.addEventListener("scroll", () => {
        els.scrollTopBtn.classList.toggle("hidden", window.scrollY < 420);
      });
      els.scrollTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    // Random Recipe button
    els.randomRecipeBtn.addEventListener("click", () => {
      const pool = getFilteredAndSortedRecipes();
      const list = pool.length > 0 ? pool : state.recipes;
      if (list.length === 0) return;
      const pick = list[Math.floor(Math.random() * list.length)];
      openRecipeDetail(pick.id);
      showToast(`🎲 מתכון בהפתעה: ${pick.title}`);
    });

    // Refresh button
    els.refreshDataBtn.addEventListener("click", () => fetchRecipesData(true));

    // Add New Recipe button
    els.addNewRecipeBtn.addEventListener("click", () => openRecipeFormModal(null));

    // Search Input
    els.searchInput.addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      els.clearSearchBtn.classList.toggle("hidden", !state.searchQuery);
      renderMainContent();
    });

    els.clearSearchBtn.addEventListener("click", () => {
      state.searchQuery = "";
      els.searchInput.value = "";
      els.clearSearchBtn.classList.add("hidden");
      document.querySelectorAll(".quick-tag").forEach((b) => b.classList.remove("active"));
      renderMainContent();
      els.searchInput.focus();
    });

    // Quick Search Ingredient Tags
    els.quickSearchTags.addEventListener("click", (e) => {
      const btn = e.target.closest(".quick-tag");
      if (!btn) return;
      const q = btn.dataset.query;
      if (state.searchQuery === q) {
        state.searchQuery = "";
        els.searchInput.value = "";
        btn.classList.remove("active");
      } else {
        state.searchQuery = q;
        els.searchInput.value = q;
        document.querySelectorAll(".quick-tag").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
      }
      els.clearSearchBtn.classList.toggle("hidden", !state.searchQuery);
      renderMainContent();
    });

    // Kashrut Filter Pills
    els.kashrutFilterGroup.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (!btn) return;
      state.kashrutFilter = btn.dataset.kashrut;
      els.kashrutFilterGroup.querySelectorAll(".filter-pill").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      if (els.homeKashrutGroup) {
        els.homeKashrutGroup.querySelectorAll(".filter-pill").forEach((b) => {
          b.classList.toggle("active", b.dataset.kashrut === state.kashrutFilter);
        });
      }
      renderHomeCategoriesGrid();
      renderMainContent();
    });

    // Source Filter Pills
    els.sourceFilterGroup.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (!btn) return;
      state.sourceFilter = btn.dataset.source;
      els.sourceFilterGroup.querySelectorAll(".filter-pill").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });
      renderMainContent();
    });

    // Sort Select
    els.sortSelect.addEventListener("change", (e) => {
      state.sortBy = e.target.value;
      renderMainContent();
    });

    // Category Sidebar Navigation
    els.categoryNav.addEventListener("click", (e) => {
      const btn = e.target.closest(".cat-nav-btn");
      if (!btn) return;
      state.activeCategoryId = btn.dataset.cat;
      renderCategoryNav();
      renderMainContent();
    });

    // Reset Filters
    els.resetFiltersBtn.addEventListener("click", () => resetAllFilters("browse"));
    els.emptyResetBtn.addEventListener("click", () => resetAllFilters("browse"));

    // Recipe Cards Grid Click (delegated)
    els.recipesGrid.addEventListener("click", (e) => {
      const favBtn = e.target.closest("[data-fav-id]");
      if (favBtn) {
        toggleRecipeFavorite(favBtn.dataset.favId, e);
        return;
      }
      const card = e.target.closest(".recipe-card");
      if (card) {
        openRecipeDetail(card.dataset.recipeId);
      }
    });

    els.recipesGrid.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const card = e.target.closest(".recipe-card");
        if (card) {
          e.preventDefault();
          openRecipeDetail(card.dataset.recipeId);
        }
      }
    });

    // Course Gallery Grid Click
    els.courseGalleryGrid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-gallery-idx]");
      if (!card) return;
      const idx = parseInt(card.dataset.galleryIdx, 10) || 0;
      const q = state.searchQuery.trim().toLowerCase();
      const filteredGallery = state.courseGallery.filter(
        (g) => !q || String(g.title || "").toLowerCase().includes(q)
      );
      const lbList = filteredGallery.map((g) => ({
        rawPath: g.imageUrl,
        title: g.title,
      }));
      openLightbox(lbList, idx);
    });

    // Detail Modal Events
    els.closeDetailModalBtn.addEventListener("click", closeRecipeDetail);
    els.recipeDetailModal.addEventListener("click", (e) => {
      if (e.target === els.recipeDetailModal) closeRecipeDetail();
    });

    els.toggleKitchenModeBtn.addEventListener("click", () => setKitchenMode(!state.kitchenMode));
    els.exitKitchenModeBtn.addEventListener("click", () => setKitchenMode(false));

    els.detailFavBtn.addEventListener("click", () => {
      if (state.currentRecipeId) toggleRecipeFavorite(state.currentRecipeId);
    });

    els.editCurrentRecipeBtn.addEventListener("click", () => {
      const r = getCurrentRecipe();
      if (r) openRecipeFormModal(r);
    });

    els.shareWhatsappBtn.addEventListener("click", copyRecipeForWhatsapp);
    els.printRecipeBtn.addEventListener("click", () => window.print());

    // Multiplier Buttons
    document.querySelectorAll(".mult-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mult = parseFloat(btn.dataset.mult) || 1;
        state.currentMultiplier = mult;
        document.querySelectorAll(".mult-btn").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        const r = getCurrentRecipe();
        if (r) renderDetailIngredients(r);
      });
    });

    // Ingredients Checklist Toggle
    els.detailIngredientsList.addEventListener("click", (e) => {
      const item = e.target.closest(".ingredient-item");
      if (!item) return;
      const idx = parseInt(item.dataset.ingIdx, 10);
      if (state.checkedIngredients.has(idx)) {
        state.checkedIngredients.delete(idx);
      } else {
        state.checkedIngredients.add(idx);
      }
      const r = getCurrentRecipe();
      if (r) renderDetailIngredients(r);
    });

    els.resetCheckedIngredientsBtn.addEventListener("click", () => {
      state.checkedIngredients.clear();
      const r = getCurrentRecipe();
      if (r) renderDetailIngredients(r);
    });

    // Steps Active Highlight Toggle
    els.detailStepsList.addEventListener("click", (e) => {
      const item = e.target.closest(".step-item");
      if (!item) return;
      const idx = parseInt(item.dataset.stepIdx, 10);
      state.activeStepIndex = state.activeStepIndex === idx ? null : idx;
      const r = getCurrentRecipe();
      if (r) renderDetailSteps(r);
    });

    // Multi-Page Image Switcher
    const handlePageSwitch = (e) => {
      const target = e.target.closest("[data-page-idx]");
      if (!target) return;
      state.currentImageIndex = parseInt(target.dataset.pageIdx, 10) || 0;
      const r = getCurrentRecipe();
      if (r) renderDetailMediaColumn(r);
    };
    els.detailImagePageSwitcher.addEventListener("click", handlePageSwitch);
    els.detailThumbsStrip.addEventListener("click", handlePageSwitch);

    // Open Lightbox from Detail Image
    const openCurrentRecipeLightbox = () => {
      const r = getCurrentRecipe();
      if (!r || !hasOriginalImages(r)) return;
      const lbList = r.originalImages.map((imgPath, idx) => ({
        rawPath: imgPath,
        title: `${r.title} — עמוד ${idx + 1}`,
      }));
      openLightbox(lbList, state.currentImageIndex);
    };
    els.detailImageStage.addEventListener("click", openCurrentRecipeLightbox);
    els.openLightboxBtn.addEventListener("click", openCurrentRecipeLightbox);

    // Rotate Image in Detail View
    els.rotateRightBtn.addEventListener("click", () => {
      const r = getCurrentRecipe();
      if (!r || !hasOriginalImages(r)) return;
      rotateImageOnServer(r.originalImages[state.currentImageIndex], 90);
    });

    els.rotateLeftBtn.addEventListener("click", () => {
      const r = getCurrentRecipe();
      if (!r || !hasOriginalImages(r)) return;
      rotateImageOnServer(r.originalImages[state.currentImageIndex], 270);
    });

    // Toggle Embedded PDF Preview
    els.toggleEmbeddedPdfBtn.addEventListener("click", () => {
      const isHidden = els.detailPdfIframe.classList.contains("hidden");
      if (isHidden) {
        els.detailPdfIframe.src = els.detailPdfIframe.dataset.pdfSrc || "";
        els.detailPdfIframe.classList.remove("hidden");
        els.toggleEmbeddedPdfBtn.textContent = "הסתר תצוגה מקדימה";
      } else {
        els.detailPdfIframe.classList.add("hidden");
        els.toggleEmbeddedPdfBtn.textContent = "הצג תצוגה מקדימה כאן";
      }
    });

    // Lightbox Controls
    els.lbCloseBtn.addEventListener("click", closeLightbox);
    els.lbZoomInBtn.addEventListener("click", () => {
      state.lightboxZoom = Math.min(4, +(state.lightboxZoom + 0.35).toFixed(2));
      applyLightboxZoom();
    });
    els.lbZoomOutBtn.addEventListener("click", () => {
      state.lightboxZoom = Math.max(0.5, +(state.lightboxZoom - 0.35).toFixed(2));
      applyLightboxZoom();
    });
    els.lbZoomResetBtn.addEventListener("click", () => {
      state.lightboxZoom = 1;
      applyLightboxZoom();
    });

    els.lbRotateRightBtn.addEventListener("click", () => {
      const item = state.lightboxImages[state.lightboxIndex];
      if (item) rotateImageOnServer(item.rawPath, 90);
    });
    els.lbRotateLeftBtn.addEventListener("click", () => {
      const item = state.lightboxImages[state.lightboxIndex];
      if (item) rotateImageOnServer(item.rawPath, 270);
    });

    els.lbPrevBtn.addEventListener("click", () => {
      if (state.lightboxImages.length <= 1) return;
      state.lightboxIndex =
        (state.lightboxIndex - 1 + state.lightboxImages.length) % state.lightboxImages.length;
      state.lightboxZoom = 1;
      renderLightboxSlide();
    });
    els.lbNextBtn.addEventListener("click", () => {
      if (state.lightboxImages.length <= 1) return;
      state.lightboxIndex = (state.lightboxIndex + 1) % state.lightboxImages.length;
      state.lightboxZoom = 1;
      renderLightboxSlide();
    });

    els.lightboxImgWrapper.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.2 : -0.2;
        state.lightboxZoom = Math.max(0.5, Math.min(4, +(state.lightboxZoom + delta).toFixed(2)));
        applyLightboxZoom();
      },
      { passive: false }
    );

    // Form Modal Events
    els.closeFormModalBtn.addEventListener("click", closeRecipeFormModal);
    els.cancelFormModalBtn.addEventListener("click", closeRecipeFormModal);
    els.formImageUpload.addEventListener("change", handleFileUploadChange);
    els.formUploadedImagesList.addEventListener("click", (e) => {
      const rmBtn = e.target.closest("[data-remove-img]");
      if (!rmBtn) return;
      const idx = parseInt(rmBtn.dataset.removeImg, 10);
      state.formUploadedImages.splice(idx, 1);
      renderFormUploadedImagesPills();
    });
    els.recipeForm.addEventListener("submit", handleSaveRecipeForm);

    // AI Smart Import Events
    if (els.aiImportPanel) {
      els.aiImportPanel.addEventListener("click", (e) => {
        const tabBtn = e.target.closest("[data-ai-tab]");
        if (tabBtn) {
          setAiImportTab(tabBtn.dataset.aiTab);
          return;
        }
        const rmImgBtn = e.target.closest("[data-ai-remove-img]");
        if (rmImgBtn) {
          const idx = parseInt(rmImgBtn.dataset.aiRemoveImg, 10);
          state.aiSelectedImages.splice(idx, 1);
          renderAiSelectedImagesPreview();
          return;
        }
        const pickCard = e.target.closest("[data-ai-pick-idx]");
        if (pickCard) {
          const idx = parseInt(pickCard.dataset.aiPickIdx, 10);
          if (state.aiExtractedRecipes[idx]) {
            state.aiActiveRecipeIdx = idx;
            applyExtractedRecipeToForm(state.aiExtractedRecipes[idx]);
            renderAiMultiRecipePicker();
            showToast(`המתכון "${state.aiExtractedRecipes[idx].title}" נטען לטופס ✓`);
          }
        }
      });
    }

    if (els.aiKeyToggleBtn && els.aiKeyConfigBox) {
      els.aiKeyToggleBtn.addEventListener("click", () => {
        els.aiKeyConfigBox.classList.toggle("hidden");
        if (!els.aiKeyConfigBox.classList.contains("hidden") && els.geminiApiKeyInput) {
          els.geminiApiKeyInput.focus();
        }
      });
    }

    if (els.saveGeminiKeyBtn) {
      els.saveGeminiKeyBtn.addEventListener("click", async () => {
        const importer = window.RecipeAiImporter;
        if (!importer) return;
        const key = (els.geminiApiKeyInput ? els.geminiApiKeyInput.value : "").trim();
        if (!key) {
          showToast("נא להדביק מפתח Gemini API");
          return;
        }
        els.saveGeminiKeyBtn.disabled = true;
        els.saveGeminiKeyBtn.textContent = "בודק...";
        try {
          await importer.validateApiKey(key);
          importer.setApiKey(key);
          updateGeminiKeyUi();
          if (els.aiKeyConfigBox) els.aiKeyConfigBox.classList.add("hidden");
          setAiImportStatus("idle", "");
          showToast("מפתח Gemini אומת ונשמר במכשיר ✓");
        } catch (err) {
          showToast("אימות מפתח Gemini נכשל: " + err.message);
        } finally {
          els.saveGeminiKeyBtn.disabled = false;
          els.saveGeminiKeyBtn.textContent = "💾 שמור ובדוק";
        }
      });
    }

    if (els.clearGeminiKeyBtn) {
      els.clearGeminiKeyBtn.addEventListener("click", () => {
        if (window.RecipeAiImporter) {
          window.RecipeAiImporter.setApiKey("");
        }
        if (els.geminiApiKeyInput) els.geminiApiKeyInput.value = "";
        updateGeminiKeyUi();
        showToast("מפתח Gemini הוסר מהמכשיר");
      });
    }

    if (els.aiImageInput) {
      els.aiImageInput.addEventListener("change", async (e) => {
        if (e.target.files && e.target.files.length > 0) {
          await addAiImageFiles(e.target.files);
          e.target.value = "";
        }
      });
    }

    if (els.aiDropzone) {
      els.aiDropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        els.aiDropzone.classList.add("drag-over");
      });
      els.aiDropzone.addEventListener("dragleave", () => {
        els.aiDropzone.classList.remove("drag-over");
      });
      els.aiDropzone.addEventListener("drop", async (e) => {
        e.preventDefault();
        els.aiDropzone.classList.remove("drag-over");
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
          await addAiImageFiles(e.dataTransfer.files);
        }
      });
    }

    if (els.runAiImageImportBtn) {
      els.runAiImageImportBtn.addEventListener("click", handleAiImageImport);
    }

    if (els.runAiUrlImportBtn) {
      els.runAiUrlImportBtn.addEventListener("click", handleAiUrlImport);
    }

    if (els.aiUrlInput) {
      els.aiUrlInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handleAiUrlImport();
        }
      });
    }

    if (els.runAiTextImportBtn) {
      els.runAiTextImportBtn.addEventListener("click", handleAiTextImport);
    }

    document.addEventListener("paste", async (e) => {
      if (
        !els.recipeFormModal ||
        els.recipeFormModal.classList.contains("hidden") ||
        state.editingRecipeId
      ) {
        return;
      }
      const items = e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
      const imageFiles = items
        .filter((it) => it.kind === "file" && it.type.startsWith("image/"))
        .map((it) => it.getAsFile())
        .filter(Boolean);
      if (imageFiles.length > 0) {
        e.preventDefault();
        setAiImportTab("image");
        await addAiImageFiles(imageFiles);
        showToast("צילום המסך הודבק מהלוח ✓ לחץ '✨ פענח מתכון מהתמונה'");
      }
    });

    window.addEventListener("hashchange", handleHashNavigation);

    // Global Keyboard Shortcuts
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!els.lightboxModal.classList.contains("hidden")) {
          closeLightbox();
        } else if (els.cloudSyncModal && !els.cloudSyncModal.classList.contains("hidden")) {
          els.cloudSyncModal.classList.add("hidden");
          if (
            els.recipeDetailModal.classList.contains("hidden") &&
            els.recipeFormModal.classList.contains("hidden")
          ) {
            document.body.classList.remove("modal-open");
          }
        } else if (!els.recipeFormModal.classList.contains("hidden")) {
          closeRecipeFormModal();
        } else if (!els.recipeDetailModal.classList.contains("hidden")) {
          closeRecipeDetail();
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    cacheElements();
    updateCloudSyncBadge();
    bindEvents();
    fetchRecipesData(false);
  });
})();
