/* ============================================================================
   AI Recipe Importer (Gemini Interactions API — Free Tier Compatible)
   Extracts structured Hebrew recipes from images, URLs/YouTube, or raw text.
   Stores API key ONLY in browser localStorage (never in source or git).
   ============================================================================ */
(function (root) {
  "use strict";

  const STORAGE_GEMINI_KEY = "familyRecipes_geminiKey_v1";
  const GEMINI_MODEL = "gemini-4-hydrogen";
  const INTERACTIONS_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";

  const VALID_CATEGORY_IDS = [
    "cakes",
    "breads",
    "mains",
    "salads",
    "desserts",
    "sides",
    "pesach",
    "fish",
    "dairy",
    "starters",
    "soups",
  ];
  const VALID_KASHRUT = ["פרווה", "חלבי", "בשרי"];

  const RECIPE_EXTRACTION_SCHEMA = {
    type: "object",
    properties: {
      recipes: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            categoryId: {
              type: "string",
              enum: VALID_CATEGORY_IDS,
            },
            kashrut: {
              type: "string",
              enum: VALID_KASHRUT,
            },
            subcategory: { type: "string" },
            prepTime: { type: "string" },
            servings: { type: "string" },
            ingredients: { type: "array", items: { type: "string" } },
            steps: { type: "array", items: { type: "string" } },
            notes: { type: "string" },
          },
          required: ["title", "categoryId", "kashrut", "ingredients", "steps"],
        },
      },
      sourceNote: { type: "string" },
    },
    required: ["recipes"],
  };

  const RECIPE_SYSTEM_PROMPT = [
    "אתה עוזר קולינרי חכם עבור ספר מתכונים משפחתי ישראלי.",
    "המשימה שלך: לחלץ מתכון/ים מדויקים ומסודרים בעברית מתוך הקלט (תמונה, דף אינטרנט, סרטון יוטיוב או טקסט).",
    "כללים חשובים:",
    "1. השב אך ורק בפורמט JSON התואם לסכימה שהוגדרה.",
    "2. כל הטקסט בפלט חייב להיות בעברית תקנית וברורה. אם המקור באנגלית או בשפה אחרת — תרגם לעברית והמר מידות אמריקאיות/לועזיות (כמו cup -> כוס, tbsp -> כף, tsp -> כפית, oz/lb -> גרם/ק\"ג).",
    "3. במצרכים (ingredients): כתוב כל מצרך בשורה נפרדת כשהכמות והיחידה מופיעות בתחילת השורה (למשל: '2 כוסות קמח', '1/2 כוס שמן', 'כפית מלח') כדי שמכפיל הכמויות באתר יזהה אותן בקלות. כותרות משנה (כמו 'למילוי:' או 'לציפוי:') השאר כשורה שמסתיימת בנקודתיים.",
    "4. בשלבי ההכנה (steps): כל שלב ברור ומסודר, ללא מספור ספרות בתחילת השורה.",
    "5. זיהוי כשרות מדויק לפי המצרכים: אם יש בשר/עוף/הודו -> 'בשרי'; אם יש חלב/שמנת/חמאה/גבינה/יוגורט -> 'חלבי'; אחרת -> 'פרווה'.",
    "6. בחר categoryId המתאים ביותר מתוך הרשימה: cakes (עוגות ועוגיות), breads (לחמים ומאפים/שמרים), mains (עיקריות ובשרים/עוף), salads (סלטים, רטבים ומטבלים), desserts (קינוחים, מוסים וגלידות), sides (תוספות), pesach (מתכוני פסח), fish (דגים), dairy (חלבי/פשטידות גבינה/פסטה), starters (מנות ראשונות), soups (מרקים).",
    "7. חשוב מאוד: אם בתמונה או בטקסט מופיעים 2 מתכונים נפרדים או יותר — אל תאחד אותם! החזר כל מתכון כאיבר נפרד במערך recipes.",
    "8. אם לא ניתן לקרוא או שאין מתכון בקלט (או שהדף חסום/דורש התחברות) — החזר מערך recipes ריק והסבר קצר בשדה sourceNote. לעולם אל תמציא מתכון.",
  ].join("\n");

  function getApiKey() {
    try {
      return (localStorage.getItem(STORAGE_GEMINI_KEY) || "").trim();
    } catch (_) {
      return "";
    }
  }

  function setApiKey(key) {
    try {
      const clean = String(key || "").trim();
      if (clean) {
        localStorage.setItem(STORAGE_GEMINI_KEY, clean);
      } else {
        localStorage.removeItem(STORAGE_GEMINI_KEY);
      }
    } catch (_) {}
  }

  function hasApiKey() {
    return Boolean(getApiKey());
  }

  function isYouTubeUrl(url) {
    const clean = String(url || "").trim();
    return /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(clean);
  }

  function normalizeYouTubeUrl(url) {
    const clean = String(url || "").trim();
    try {
      const parsed = new URL(clean);
      const host = parsed.hostname.replace(/^www\.|^m\./i, "").toLowerCase();
      if (host === "youtu.be") {
        const vid = parsed.pathname.replace(/^\/+/, "").split("/")[0];
        if (vid) return `https://www.youtube.com/watch?v=${vid}`;
      }
      if (host === "youtube.com") {
        const vParam = parsed.searchParams.get("v");
        if (vParam) return `https://www.youtube.com/watch?v=${vParam}`;
        const shortsMatch = parsed.pathname.match(/^\/shorts\/([^/?#]+)/i);
        if (shortsMatch && shortsMatch[1]) {
          return `https://www.youtube.com/watch?v=${shortsMatch[1]}`;
        }
        const liveMatch = parsed.pathname.match(/^\/live\/([^/?#]+)/i);
        if (liveMatch && liveMatch[1]) {
          return `https://www.youtube.com/watch?v=${liveMatch[1]}`;
        }
      }
    } catch (_) {}
    return clean;
  }

  function stripMarkdownJsonFences(text) {
    let s = String(text || "").trim();
    if (s.startsWith("```")) {
      s = s.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    }
    return s;
  }

  function extractTextFromInteractionResponse(data) {
    if (!data || typeof data !== "object") {
      throw new Error("תגובה ריקה משרת Gemini");
    }

    const textParts = [];
    if (Array.isArray(data.steps)) {
      for (const step of data.steps) {
        if (step && step.type === "model_output" && Array.isArray(step.content)) {
          for (const block of step.content) {
            if (block && block.type === "text" && typeof block.text === "string") {
              textParts.push(block.text);
            }
          }
        }
      }
    } else if (Array.isArray(data.outputs)) {
      for (const out of data.outputs) {
        if (out && typeof out.text === "string") {
          textParts.push(out.text);
        }
      }
    } else if (typeof data.output_text === "string") {
      textParts.push(data.output_text);
    }

    const rawText = stripMarkdownJsonFences(textParts.join("\n"));
    if (!rawText) {
      throw new Error("לא התקבל תוכן טקסט מ-Gemini");
    }

    try {
      return JSON.parse(rawText);
    } catch (err) {
      // Try finding outer JSON object boundaries if model appended prose
      const firstBrace = rawText.indexOf("{");
      const lastBrace = rawText.lastIndexOf("}");
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        return JSON.parse(rawText.slice(firstBrace, lastBrace + 1));
      }
      throw new Error("לא ניתן לפענח JSON מתשובת ה-AI: " + err.message);
    }
  }

  function normalizeExtractedRecipe(raw, fallbackUrl = "") {
    const r = raw && typeof raw === "object" ? raw : {};
    const title = String(r.title || "").trim() || "מתכון מיובא";
    const categoryId = VALID_CATEGORY_IDS.includes(r.categoryId) ? r.categoryId : "cakes";
    const kashrut = VALID_KASHRUT.includes(r.kashrut) ? r.kashrut : "פרווה";
    const subcategory = String(r.subcategory || "").trim();
    const prepTime = String(r.prepTime || "").trim();
    const servings = String(r.servings || "").trim();

    const ingredients = Array.isArray(r.ingredients)
      ? r.ingredients.map((line) => String(line || "").trim()).filter(Boolean)
      : [];
    const steps = Array.isArray(r.steps)
      ? r.steps
          .map((line) => String(line || "").trim().replace(/^\d+[.)]\s*/, ""))
          .filter(Boolean)
      : [];

    let notes = String(r.notes || "").trim();
    const cleanUrl = String(fallbackUrl || "").trim();
    if (cleanUrl && !notes.includes(cleanUrl)) {
      notes = notes ? `${notes}\nמקור המתכון: ${cleanUrl}` : `מקור המתכון: ${cleanUrl}`;
    }

    return {
      title,
      categoryId,
      kashrut,
      subcategory,
      prepTime,
      servings,
      ingredients,
      steps,
      notes,
    };
  }

  async function callGeminiInteractions({ apiKey, input, tools, useSchema = true, useServerProxy = false }) {
    const key = String(apiKey || getApiKey()).trim();
    const useProxy = Boolean(useServerProxy && !key);
    if (!key && !useProxy) {
      throw new Error("חסר מפתח Gemini API — הזינו מפתח חינמי בהגדרות כדי להשתמש בפענוח חכם.");
    }

    const body = {
      model: GEMINI_MODEL,
      input,
      store: false,
    };

    if (useSchema) {
      body.response_format = {
        type: "text",
        mime_type: "application/json",
        schema: RECIPE_EXTRACTION_SCHEMA,
      };
    }

    if (Array.isArray(tools) && tools.length > 0) {
      body.tools = tools;
    }

    const endpoint = useProxy ? "/api/ai-extract" : INTERACTIONS_ENDPOINT;
    const headers = useProxy
      ? { "Content-Type": "application/json" }
      : {
          "Content-Type": "application/json",
          "x-goog-api-key": key,
        };
    const fetchBody = useProxy ? JSON.stringify({ payload: body }) : JSON.stringify(body);

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: fetchBody,
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const msg =
        (errBody && errBody.error && (typeof errBody.error === "string" ? errBody.error : errBody.error.message)) ||
        `HTTP ${res.status}`;
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        if (/api.?key|permission|unauthorized|invalid/i.test(msg) || res.status !== 400) {
          throw new Error(`מפתח ה-Gemini אינו תקין או ללא הרשאה (${msg})`);
        }
      }
      if (res.status === 429) {
        throw new Error("הגעת למגבלת הבקשות החינמית לדקה ב-Gemini. המתן כדקה ונסה שוב.");
      }
      throw new Error(`שגיאה מ-Gemini (${res.status}): ${msg}`);
    }

    return res.json();
  }

  async function validateApiKey(apiKey) {
    const key = String(apiKey || "").trim();
    if (!key) {
      throw new Error("נא להזין מפתח Gemini API");
    }
    await callGeminiInteractions({
      apiKey: key,
      input: "Reply with OK.",
      useSchema: false,
    });
    return { ok: true };
  }

  async function extractFromImages(imageDataUrlsOrBase64, apiKey, options = {}) {
    const list = Array.isArray(imageDataUrlsOrBase64) ? imageDataUrlsOrBase64 : [];
    if (list.length === 0) {
      throw new Error("לא נבחרו תמונות לפענוח");
    }

    const inputParts = [
      {
        type: "text",
        text: `${RECIPE_SYSTEM_PROMPT}\n\nנתח את התמונות המצורפות וחלץ את כל המתכונים המופיעים בהן בעברית.`,
      },
    ];

    for (const item of list) {
      let b64 = String(item || "");
      let mime = "image/jpeg";
      const match = b64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.*)$/);
      if (match) {
        mime = match[1];
        b64 = match[2];
      }
      inputParts.push({
        type: "image",
        data: b64,
        mime_type: mime,
      });
    }

    const data = await callGeminiInteractions({
      apiKey,
      input: inputParts,
      useSchema: true,
      useServerProxy: Boolean(options && options.useServerProxy),
    });

    const parsed = extractTextFromInteractionResponse(data);
    const recipes = Array.isArray(parsed.recipes)
      ? parsed.recipes.map((r) => normalizeExtractedRecipe(r, ""))
      : [];
    return {
      recipes,
      sourceNote: String(parsed.sourceNote || "").trim(),
    };
  }

  async function extractFromUrl(url, apiKey, options = {}) {
    const cleanUrl = String(url || "").trim();
    if (!cleanUrl) {
      throw new Error("נא להזין קישור תקין למתכון");
    }
    const useServerProxy = Boolean(options && options.useServerProxy);

    if (isYouTubeUrl(cleanUrl)) {
      const ytUrl = normalizeYouTubeUrl(cleanUrl);
      const data = await callGeminiInteractions({
        apiKey,
        input: [
          { type: "video", uri: ytUrl },
          {
            type: "text",
            text: `${RECIPE_SYSTEM_PROMPT}\n\nצפה בסרטון היוטיוב המצורף וחלץ מתוכו את המתכון המלא (מצרכים מדויקים ושלבי הכנה בעברית).`,
          },
        ],
        useSchema: true,
        useServerProxy,
      });
      const parsed = extractTextFromInteractionResponse(data);
      const recipes = Array.isArray(parsed.recipes)
        ? parsed.recipes.map((r) => normalizeExtractedRecipe(r, ytUrl))
        : [];
      return {
        recipes,
        sourceNote: String(parsed.sourceNote || "").trim(),
      };
    }

    // Standard webpage: Free Tier supports url_context tool (do NOT pass google_search on Free Tier)
    const data = await callGeminiInteractions({
      apiKey,
      input: `${RECIPE_SYSTEM_PROMPT}\n\nקרא את דף האינטרנט בקישור הבא וחלץ ממנו את המתכון המלא (התעלם מפרסומות, תגובות וטקסט שיווקי):\n${cleanUrl}`,
      tools: [{ type: "url_context" }],
      useSchema: true,
      useServerProxy,
    });

    const parsed = extractTextFromInteractionResponse(data);
    const recipes = Array.isArray(parsed.recipes)
      ? parsed.recipes.map((r) => normalizeExtractedRecipe(r, cleanUrl))
      : [];
    return {
      recipes,
      sourceNote: String(parsed.sourceNote || "").trim(),
    };
  }

  async function extractFromText(rawText, apiKey, sourceUrl = "", options = {}) {
    const text = String(rawText || "").trim();
    if (!text) {
      throw new Error("נא להדביק טקסט של מתכון");
    }

    const clipped = text.length > 24000 ? text.slice(0, 24000) : text;
    const data = await callGeminiInteractions({
      apiKey,
      input: `${RECIPE_SYSTEM_PROMPT}\n\nסדר ופענח את המתכון מתוך הטקסט הבא:\n\n${clipped}`,
      useSchema: true,
      useServerProxy: Boolean(options && options.useServerProxy),
    });

    const parsed = extractTextFromInteractionResponse(data);
    const recipes = Array.isArray(parsed.recipes)
      ? parsed.recipes.map((r) => normalizeExtractedRecipe(r, sourceUrl))
      : [];
    return {
      recipes,
      sourceNote: String(parsed.sourceNote || "").trim(),
    };
  }

  root.RecipeAiImporter = {
    STORAGE_GEMINI_KEY,
    GEMINI_MODEL,
    RECIPE_EXTRACTION_SCHEMA,
    getApiKey,
    setApiKey,
    hasApiKey,
    isYouTubeUrl,
    normalizeYouTubeUrl,
    extractTextFromInteractionResponse,
    normalizeExtractedRecipe,
    validateApiKey,
    extractFromImages,
    extractFromUrl,
    extractFromText,
  };
})(typeof window !== "undefined" ? window : globalThis);
