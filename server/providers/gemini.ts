import { GoogleGenAI } from "@google/genai";
import type { AIProvider, GenerateRequest, GenerateResult } from "./types";
import { dataUrlToBase64, modeInstruction } from "./prompts";

/**
 * Google Gemini provider using the Developer API (AI Studio key, free tier).
 * Image editing is done via generateContent: send the reference frame(s) as
 * inline image data plus a text instruction, and read the image back out of
 * the response parts.
 */
export class GeminiProvider implements AIProvider {
  readonly name = "gemini";
  private client: GoogleGenAI;
  private model: string;

  constructor(apiKey: string, model = "gemini-2.5-flash-image") {
    this.client = new GoogleGenAI({ apiKey });
    this.model = model;
  }

  async generate(req: GenerateRequest): Promise<GenerateResult> {
    const { mode, prompt, references } = req;
    if (!references || references.length === 0) {
      throw new Error("At least one reference image is required.");
    }

    const contents: Array<
      { text: string } | { inlineData: { mimeType: string; data: string } }
    > = [{ text: modeInstruction(mode, prompt) }];

    for (const ref of references) {
      contents.push({
        inlineData: { mimeType: "image/png", data: dataUrlToBase64(ref) },
      });
    }

    const response = await this.client.models.generateContent({
      model: this.model,
      contents,
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    for (const part of parts) {
      const inline = part.inlineData;
      if (inline?.data) {
        const mime = inline.mimeType || "image/png";
        return { image: `data:${mime};base64,${inline.data}` };
      }
    }

    // No image came back; surface any text the model returned for debugging.
    const text = parts.map((p) => p.text).filter(Boolean).join(" ");
    throw new Error(
      text
        ? `Model returned text instead of an image: ${text}`
        : "Provider returned no image data.",
    );
  }
}
