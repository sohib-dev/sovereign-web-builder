import { GoogleGenerativeAI } from "@google/generative-ai";

export interface GenerateWebsiteInput {
  prompt: string;
  category?: string;
  customApiKey?: string;
  tier?: "demo" | "pro";
}

export interface GeneratedWebsiteOutput {
  slug: string;
  title: string;
  html_content: string;
}

function buildSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "site"}-${suffix}`;
}

function extractTitleFromHtml(html: string, fallbackPrompt: string): string {
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  if (titleMatch?.[1]?.trim()) {
    return titleMatch[1].trim().slice(0, 80);
  }
  const h1Match = html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
  if (h1Match?.[1]?.trim()) {
    return h1Match[1].trim().slice(0, 80);
  }
  return fallbackPrompt.slice(0, 60).trim() || "Generated Website";
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:html)?\s*\n([\s\S]*?)\n```$/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  return trimmed.replace(/^```(?:html)?/i, "").replace(/```$/i, "").trim();
}

export async function generateWebsiteWithGemini(
  input: GenerateWebsiteInput
): Promise<GeneratedWebsiteOutput> {
  const apiKey = (
    input.customApiKey ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    ""
  ).trim();

  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to .env.local or provide a custom Gemini API key in the studio."
    );
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  // Always use gemini-3.8-flash with thinking disabled & maxOutputTokens capped for lightning-fast 12-20s speed
  const model = genAI.getGenerativeModel({
    model: "gemini-3.8-flash",
    generationConfig: {
      maxOutputTokens: 8192,
      // Disable thinking overhead to start code generation immediately
      thinkingConfig: { thinkingBudget: 0 },
    } as any,
  });

  const systemInstruction = [
    "You are an elite 3D frontend engineer.",
    "Output a clean, single-file self-contained HTML website under 250 lines.",
    "Include Three.js r128 CDN and Tailwind CDN in the head.",
    "Create a stunning interactive 3D WebGL canvas background or interactive 3D objects using Three.js.",
    "Use Tailwind CSS for all typography, layouts, cards, and buttons.",
    "CRITICAL CONSTRAINTS:",
    "1. SINGLE-CALL ARCHITECTURE: Return the complete ready-to-render HTML document in one single response.",
    "2. NO COMMENTS OR FILLER TEXT: Output ZERO code comments, ZERO explanation, and ZERO markdown wrapper.",
    "3. Self-contained valid HTML5 starting with <!DOCTYPE html> and ending with </html>.",
  ].join(" ");

  const fullPrompt = `${systemInstruction}\n\nCategory: ${input.category || "general"}\nUser Request: ${input.prompt}`;

  const result = await model.generateContent(fullPrompt);
  const rawText = result.response.text();
  const htmlContent = stripMarkdownFences(rawText);

  if (!htmlContent || !htmlContent.includes("<")) {
    throw new Error("Gemini returned an empty or invalid HTML response.");
  }

  const title = extractTitleFromHtml(htmlContent, input.prompt);
  const slug = buildSlug(title);

  return {
    slug,
    title,
    html_content: htmlContent,
  };
}

