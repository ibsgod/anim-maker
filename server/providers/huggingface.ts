import { InferenceClient } from "@huggingface/inference";
import type { AIProvider, GenerateRequest, GenerateResult } from "./types";
import { dataUrlToBase64, modeInstruction } from "./prompts";

/**
 * Hugging Face Inference Providers image-to-image.
 *
 * Default model is FLUX.1-Kontext-dev, an instruction-based image editor that
 * preserves the source image's style/identity while applying the prompt - a
 * good fit for "continue the motion" / "add a hat" edits.
 *
 * Note: image-to-image takes a single source image, so "inbetween" mode uses
 * the current frame as the base rather than truly interpolating two frames.
 */
export class HuggingFaceProvider implements AIProvider {
  readonly name = "huggingface";
  private client: InferenceClient;
  private model: string;
  private hfProvider: string;

  constructor(
    token: string,
    model = "black-forest-labs/FLUX.1-Kontext-dev",
    hfProvider = "auto",
  ) {
    this.client = new InferenceClient(token);
    this.model = model;
    this.hfProvider = hfProvider;
  }

  async generate(req: GenerateRequest): Promise<GenerateResult> {
    const { mode, prompt, references } = req;
    if (!references || references.length === 0) {
      throw new Error("At least one reference image is required.");
    }

    const buffer = Buffer.from(dataUrlToBase64(references[0]), "base64");
    const inputBlob = new Blob([buffer], { type: "image/png" });

    const result = await this.client.imageToImage({
      provider: this.hfProvider as never,
      model: this.model,
      inputs: inputBlob,
      parameters: { prompt: modeInstruction(mode, prompt) },
    });

    const outBuffer = Buffer.from(await result.arrayBuffer());
    const mime = result.type || "image/png";
    return { image: `data:${mime};base64,${outBuffer.toString("base64")}` };
  }
}
