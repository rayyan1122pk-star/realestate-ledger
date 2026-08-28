export type ExtractedInvoice = {
  vendor: string | null;
  amount: number | null;
  currency: string;
  invoice_date: string | null;
  category: string;
  extraction_method: "heuristic" | "ai";
};

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Materials: ["cement", "steel", "bricks", "tiles", "sand", "gravel", "paint", "wood", "timber", "sanitary", "hardware"],
  Labor: ["labor", "labour", "mason", "wages", "manpower", "contractor charges"],
  Marketing: ["ads", "advertising", "marketing", "campaign", "facebook", "google ads", "boost", "billboard"],
  "Legal & NOC": ["noc", "registration", "legal", "notary", "stamp duty", "government fee"],
  Equipment: ["machinery", "equipment", "rental", "crane", "generator", "scaffolding"],
  Utilities: ["electricity", "water", "internet", "utility", "utilities", "gas bill"],
};

function guessCategory(text: string): string {
  const lower = text.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((k) => lower.includes(k))) return category;
  }
  return "Other";
}

function findAmount(text: string): number | null {
  // Looks for patterns like $1,234.56, USD 1234.56, Total: 199.99
  const matches = text.match(/(?:total|amount due|balance due|grand total)[:\s]*\$?\s?([\d,]+\.\d{2})/i);
  if (matches) return parseFloat(matches[1].replace(/,/g, ""));

  const anyCurrency = text.match(/\$\s?([\d,]+\.\d{2})/);
  if (anyCurrency) return parseFloat(anyCurrency[1].replace(/,/g, ""));

  return null;
}

function findDate(text: string): string | null {
  const iso = text.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (iso) return iso[1];

  const slash = text.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})\b/);
  if (slash) {
    const [, m, d, y] = slash;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  const named = text.match(/\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+(\d{1,2}),?\s+(\d{4})/i);
  if (named) {
    const parsed = new Date(`${named[1]} ${named[2]}, ${named[3]}`);
    if (!isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  }

  return null;
}

function findVendor(text: string): string | null {
  // Heuristic: first non-empty line that looks like a company name (not "Invoice", "Date", etc.)
  const skipWords = ["invoice", "receipt", "bill", "date", "due", "total", "amount", "page", "www."];
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  for (const line of lines.slice(0, 8)) {
    const lower = line.toLowerCase();
    if (line.length > 2 && line.length < 60 && !skipWords.some((w) => lower.startsWith(w))) {
      return line;
    }
  }
  return null;
}

/**
 * Rule-based extraction that works with zero external dependencies or API keys —
 * this is what runs in the public demo by default.
 */
export function extractHeuristic(text: string): ExtractedInvoice {
  return {
    vendor: findVendor(text),
    amount: findAmount(text),
    currency: text.includes("€") ? "EUR" : text.includes("£") ? "GBP" : "USD",
    invoice_date: findDate(text),
    category: guessCategory(text),
    extraction_method: "heuristic",
  };
}

/**
 * AI-based extraction — used automatically when OPENAI_API_KEY is set in the
 * environment. Falls back to the heuristic extractor on any error, so the demo
 * never breaks just because a key isn't configured.
 */
export async function extractWithAI(text: string): Promise<ExtractedInvoice> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return extractHeuristic(text);

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'Extract invoice data from the given text. Return strict JSON: {"vendor": string|null, "amount": number|null, "currency": string, "invoice_date": "YYYY-MM-DD"|null, "category": one of ["Materials","Labor","Marketing","Legal & NOC","Equipment","Utilities","Other"]}',
          },
          { role: "user", content: text.slice(0, 6000) },
        ],
      }),
    });

    if (!res.ok) return extractHeuristic(text);

    const data = await res.json();
    const parsed = JSON.parse(data.choices[0].message.content);
    return { ...parsed, extraction_method: "ai" };
  } catch {
    return extractHeuristic(text);
  }
}
