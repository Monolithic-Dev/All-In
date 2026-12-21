import { z } from "zod";
import { assertSameOrigin } from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  jsonResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";
import { enforceRateLimit, requestRateLimitKey } from "@/server/security/rateLimit";

const parseSchema = z.object({
  prompt: z.string().trim().min(3).max(400),
});

function deterministicParse(prompt: string) {
  const lower = prompt.toLowerCase();
  const sizeMatch = lower.match(/\b(\d{1,2})\s*(people|persons|friends|guests|folks|members)?\b/);
  const targetSize = sizeMatch
    ? Math.min(12, Math.max(2, Number(sizeMatch[1])))
    : 4;

  const budgetMatch = lower.match(/(?:under|max|budget|rs\.?|₹)\s*(\d{2,5})/i);
  const budgetRupees = budgetMatch ? Number(budgetMatch[1]) : 600;

  const areas = [
    "Indiranagar",
    "Koramangala",
    "HSR Layout",
    "Whitefield",
    "Jayanagar",
    "MG Road",
  ];
  const matchedArea =
    areas.find((a) => lower.includes(a.toLowerCase())) ??
    "Indiranagar, Bengaluru";

  const dietaryTags: string[] = [];
  if (/\bveg(etarian)?\b/.test(lower)) dietaryTags.push("veg");
  if (/\bvegan\b/.test(lower)) dietaryTags.push("vegan");
  if (/\bjain\b/.test(lower)) dietaryTags.push("jain");

  const title =
    prompt.length > 48 ? `${prompt.slice(0, 45).trim()}...` : prompt;

  return {
    title,
    areaLabel: matchedArea,
    targetSize,
    budgetRupees,
    dietaryTags,
    engine: "deterministic-nlp-v1",
  };
}

type Draft = ReturnType<typeof deterministicParse>;

function validateProviderDraft(value: unknown, fallback: Draft): Draft | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.title !== "string" || typeof candidate.areaLabel !== "string") return null;
  const targetSize = Number(candidate.targetSize);
  const budgetRupees = Number(candidate.budgetRupees);
  if (!Number.isInteger(targetSize) || targetSize < 2 || targetSize > 12) return null;
  if (!Number.isFinite(budgetRupees) || budgetRupees < 0 || budgetRupees > 100_000) return null;
  return {
    ...fallback,
    title: candidate.title.trim().slice(0, 80) || fallback.title,
    areaLabel: candidate.areaLabel.trim().slice(0, 80) || fallback.areaLabel,
    targetSize,
    budgetRupees,
    dietaryTags: Array.isArray(candidate.dietaryTags)
      ? candidate.dietaryTags.filter((tag): tag is string => typeof tag === "string").slice(0, 5)
      : fallback.dietaryTags,
    engine: "provider-assisted-v1",
  };
}

async function providerParse(prompt: string, fallback: Draft): Promise<Draft | null> {
  const provider = process.env.AI_PROVIDER?.toLowerCase();
  const key = provider === "gemini" ? process.env.GEMINI_API_KEY : process.env.GROQ_API_KEY;
  if (!key || (provider !== "gemini" && provider !== "groq")) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5_000);
  try {
    const instruction =
      'Return JSON only with title, areaLabel, targetSize (2-12), budgetRupees, and dietaryTags. Do not invent details.';
    const response = provider === "gemini"
      ? await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`, {
          method: "POST", signal: controller.signal, headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: `${instruction}\nUser: ${prompt}` }] }], generationConfig: { responseMimeType: "application/json" } }),
        })
      : await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST", signal: controller.signal, headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
          body: JSON.stringify({ model: process.env.GROQ_MODEL ?? "llama-3.1-8b-instant", temperature: 0, response_format: { type: "json_object" }, messages: [{ role: "system", content: instruction }, { role: "user", content: prompt }] }),
        });
    if (!response.ok) return null;
    const payload = await response.json() as Record<string, unknown>;
    const text = provider === "gemini"
      ? (((payload.candidates as Array<{ content?: { parts?: Array<{ text?: string }> } }> | undefined)?.[0]?.content?.parts?.[0]?.text) ?? "")
      : ((((payload.choices as Array<{ message?: { content?: string } }> | undefined)?.[0]?.message?.content) ?? ""));
    return validateProviderDraft(JSON.parse(text), fallback);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    enforceRateLimit(requestRateLimitKey(request, "ai-parse"), 20, 60_000);
    const body = await parseJsonBody(request, parseSchema);
    const fallback = deterministicParse(body.prompt);
    const parsed = (await providerParse(body.prompt, fallback)) ?? fallback;
    return jsonResponse(parsed, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
