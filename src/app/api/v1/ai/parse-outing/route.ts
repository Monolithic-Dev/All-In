import { z } from "zod";
import { assertSameOrigin } from "@/server/http/auth";
import {
  errorResponse,
  getRequestId,
  jsonResponse,
} from "@/server/http/response";
import { parseJsonBody } from "@/server/http/validation";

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

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  try {
    assertSameOrigin(request);
    const body = await parseJsonBody(request, parseSchema);
    const parsed = deterministicParse(body.prompt);
    return jsonResponse(parsed, 200, requestId);
  } catch (err) {
    return errorResponse(err, requestId);
  }
}
