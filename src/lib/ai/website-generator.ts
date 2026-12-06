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
  const modelName = input.tier === "pro" ? "gemini-3.8-flash" : "gemini-3.5-flash-lite";
  const model = genAI.getGenerativeModel({ model: modelName });

  const systemInstruction = [
    "You are an expert web designer and frontend engineer.",
    "Generate a complete, self-contained, single-file HTML5 document (<!DOCTYPE html> ... </html>) with embedded <style> and <script>.",
    "Make it visually polished, responsive on mobile/tablet/desktop, accessible, and interactive.",
    "Use clean modern CSS (flexbox/grid, custom properties, smooth transitions) and realistic copy matching the user's prompt.",
    "Return ONLY raw HTML without markdown code fences or commentary.",
  ].join(" ");

  const fullPrompt = `${systemInstruction}\n\nCategory/Template: ${input.category || "general"}\nUser Request: ${input.prompt}`;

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
