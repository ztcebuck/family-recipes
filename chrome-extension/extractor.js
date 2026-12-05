/* ============================================================================
   Recipe Page Extractor (Injected into active tab via chrome.scripting)
   Extracts structured schema.org Recipe JSON-LD data with zero external deps.
   ============================================================================ */
(function (root) {
  "use strict";

  const CATEGORY_NAME_BY_ID = {
    cakes: "עוגות ועוגיות",
    breads: "לחמים ומאפים",
    mains: "עיקריות ובשרים",
    salads: "סלטים, רטבים ומטבלים",
    desserts: "קינוחים, מוסים וגלידות",
    sides: "תוספות",
    pesach: "מתכוני פסח",
    fish: "דגים",
    dairy: "חלבי",
    starters: "מנות ראשונות",
    soups: "מרקים",
  };

  function decodeHtmlEntities(str) {
    return String(str || "")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  }

  function containsHebrew(text) {
    return /[\u0590-\u05FF]/.test(String(text || ""));
  }

  function isRecipeLdType(typeVal) {
    if (typeof typeVal === "string") {
      const lower = typeVal.trim().toLowerCase();
      return lower === "recipe" || lower.endsWith("/recipe") || lower.endsWith(":recipe");
    }
    if (Array.isArray(typeVal)) {
      return typeVal.some(isRecipeLdType);
    }
    return false;
  }

  function findRecipeJsonLd(node) {
    if (!node || typeof node !== "object") return null;
    if (Array.isArray(node)) {
      for (const item of node) {
        const found = findRecipeJsonLd(item);
        if (found) return found;
      }
      return null;
    }
    if (isRecipeLdType(node["@type"])) {
      return node;
    }
    if (node["@graph"]) {
      const found = findRecipeJsonLd(node["@graph"]);
      if (found) return found;
    }
    for (const val of Object.values(node)) {
      if (val && typeof val === "object") {
        const found = findRecipeJsonLd(val);
        if (found) return found;
      }
    }
    return null;
  }

  function parseIsoDurationHe(isoStr) {
    const s = String(isoStr || "").trim();
    if (!s) return "";
    if (!/^P/i.test(s)) return decodeHtmlEntities(s);
    const m = s.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i);
    if (!m) return s;
    const days = parseInt(m[1] || "0", 10);
    const hours = parseInt(m[2] || "0", 10) + days * 24;
    const mins = parseInt(m[3] || "0", 10);
    const parts = [];
    if (hours === 1) parts.push("שעה");
    else if (hours === 2) parts.push("שעתיים");
    else if (hours > 2) parts.push(`${hours} שעות`);
    if (mins === 1) parts.push("דקה");
    else if (mins > 1) parts.push(`${mins} דקות`);
    if (parts.length === 2) return `${parts[0]} ו-${parts[1]}`;
    return parts[0] || "";
  }

  function flattenInstructions(instr) {
    const steps = [];
    if (!instr) return steps;
    if (typeof instr === "string") {
      for (const ln of decodeHtmlEntities(instr).split(/\r?\n/)) {
        const clean = ln.trim().replace(/^\d+[.)]\s*/, "");
        if (clean) steps.push(clean);
      }
      return steps;
    }
    if (Array.isArray(instr)) {
      for (const item of instr) {
        if (typeof item === "string") {
          steps.push(...flattenInstructions(item));
        } else if (item && typeof item === "object") {
          const itype = String(item["@type"] || "").toLowerCase();
          if (itype.includes("howtosection")) {
            const secName = decodeHtmlEntities(String(item.name || "").trim());
            if (secName) steps.push(`${secName.replace(/:+$/, "")}:`);
            steps.push(...flattenInstructions(item.itemListElement));
          } else {
            const txt = item.text || item.name || "";
            steps.push(...flattenInstructions(String(txt)));
          }
        }
      }
      return steps;
    }
    if (typeof instr === "object") {
      return flattenInstructions(instr.itemListElement || instr.text || "");
    }
    return steps;
  }

  function guessCategoryAndKashrut(title, ingredients, categoryHints) {
    const blob = [title || "", categoryHints || "", ...(ingredients || [])].join(" ").toLowerCase();

    let kashrut = "פרווה";
    if (/בשר|בקר|עוף|פרגית|חזה עוף|שניצל|קציצות|כבש|הודו|אנטריקוט|כבד|נקניק|meat|chicken|beef|lamb|turkey/.test(blob)) {
      kashrut = "בשרי";
    } else if (/חלב|שמנת|חמאה|גבינ|פרמז|מוצרלה|ריקוטה|קוטג|יוגורט|לבנה|מסקרפונה|milk|butter|cream|cheese|yogurt/.test(blob)) {
      kashrut = "חלבי";
    }

    let categoryId = "cakes";
    if (/פסח|מצה|מצות|קמח מצה|pesach|passover/.test(blob)) {
      categoryId = "pesach";
    } else if (/דג|סלמון|דניס|מוסר|טונה|אמנון|בורי|לוקוס|fish|salmon/.test(blob)) {
      categoryId = "fish";
    } else if (/מרק|soup/.test(blob)) {
      categoryId = "soups";
    } else if (/סלט|רוטב|מטבל|טחינה|חומוס|ויניגרט|salad|dressing|dip/.test(blob)) {
      categoryId = "salads";
    } else if (/לחם|חלה|פוקאצ|פיתה|פיצה|בורקס|בצק שמרים|מאפה|סמבוסק|bread|focaccia|pizza|buns|challah/.test(blob)) {
      categoryId = "breads";
    } else if (/מוס|גלידה|פנקוטה|סופלה|טירמיסו|קינוח|מלבי|קרם ברולה|mousse|ice cream|dessert/.test(blob)) {
      categoryId = "desserts";
    } else if (/תפוחי אדמה|אורז|קוסקוס|פירה|אנטיפסטי|תוספת|rice|potatoes|side dish/.test(blob)) {
      categoryId = "sides";
    } else if (/לזניה|פסטה|קיש|פשטידה|שקשוקה|בלינצ|רביולי|pasta|quiche|lasagna/.test(blob) && kashrut === "חלבי") {
      categoryId = "dairy";
    } else if (kashrut === "בשרי" || /תבשיל|צלי|קדר|main course/.test(blob)) {
      categoryId = "mains";
    } else if (/מנה ראשונה|מתאבן|סיגר|פסטל|קרפצ|appetizer|starter/.test(blob)) {
      categoryId = "starters";
    }

    return { categoryId, kashrut };
  }

  function extractRecipeFromDocument(doc, pageUrl) {
    const url = String(pageUrl || "").trim();
    const pageTitle = doc && doc.title ? decodeHtmlEntities(doc.title).trim() : "";
    if (!doc || !doc.querySelectorAll) {
      return { found: false, isHebrew: false, recipe: null, pageUrl: url, pageTitle };
    }

    const scripts = Array.from(doc.querySelectorAll('script[type*="ld+json"]'));
    let recipeLd = null;
    for (const sc of scripts) {
      const raw = (sc.textContent || "").trim();
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        const found = findRecipeJsonLd(parsed);
        if (found) {
          recipeLd = found;
          break;
        }
      } catch (_) {}
    }

    if (!recipeLd) {
      return { found: false, isHebrew: false, recipe: null, pageUrl: url, pageTitle };
    }

    const title = decodeHtmlEntities(String(recipeLd.name || pageTitle || "")).trim();
    let rawIng = recipeLd.recipeIngredient || [];
    if (typeof rawIng === "string") rawIng = rawIng.split(/\r?\n/);
    const ingredients = Array.isArray(rawIng)
      ? rawIng.map((x) => decodeHtmlEntities(String(x || "")).trim()).filter(Boolean)
      : [];
    const steps = flattenInstructions(recipeLd.recipeInstructions);

    if (!title || (ingredients.length === 0 && steps.length === 0)) {
      return { found: false, isHebrew: false, recipe: null, pageUrl: url, pageTitle };
    }

    let rawYield = recipeLd.recipeYield;
    if (Array.isArray(rawYield)) rawYield = rawYield[0] || "";
    const servings = decodeHtmlEntities(String(rawYield || "")).trim();
    const prepTime = parseIsoDurationHe(
      recipeLd.totalTime || recipeLd.cookTime || recipeLd.prepTime || ""
    );

    let catHint = recipeLd.recipeCategory || "";
    if (Array.isArray(catHint)) catHint = catHint.join(" ");
    const { categoryId, kashrut } = guessCategoryAndKashrut(title, ingredients, String(catHint));
    const isHebrew = containsHebrew([title, ...ingredients, ...steps].join("\n"));

    return {
      found: true,
      isHebrew,
      pageUrl: url,
      pageTitle,
      recipe: {
        title,
        categoryId,
        category: CATEGORY_NAME_BY_ID[categoryId] || "עוגות ועוגיות",
        kashrut,
        subcategory: "",
        prepTime,
        servings,
        ingredients,
        steps,
        notes: url ? `מקור המתכון: ${url}` : "",
      },
    };
  }

  if (typeof window !== "undefined" && typeof document !== "undefined") {
    root.__familyRecipeExtract = function () {
      return extractRecipeFromDocument(document, window.location.href);
    };
  }

  root.__familyRecipeExtractorLib = {
    extractRecipeFromDocument,
    parseIsoDurationHe,
    flattenInstructions,
    guessCategoryAndKashrut,
    containsHebrew,
  };
})(typeof window !== "undefined" ? window : globalThis);
