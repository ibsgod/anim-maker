import OpenAI, { toFile } from "openai";
import type { AIProvider, GenerateRequest, GenerateResult } from "./types";
import { dataUrlToBase64, modeInstruction } from "./prompts";

function dataUrlToBuffer(dataUrl: string): Buffer {
  return Buffer.from(dataUrlToBase64(dataUrl), "base64");
}

export class OpenAIProvider implements AIProvider {
  readonly name = "openai";
  private client: OpenAI;
  private model: string;

  constructor(apiKey: string, model = "gpt-image-1") {
    this.client = new OpenAI({ apiKey });
    this.model = model;
  }

  async generate(req: GenerateRequest): Promise<GenerateResult> {
    const { mode, prompt, references, mask, size } = req;
    if (!references || references.length === 0) {
      throw new Error("At least one reference image is required.");
    }

    const images = await Promise.all(
      references.map((ref, i) =>
        toFile(dataUrlToBuffer(ref), `ref_${i}.png`, { type: "image/png" }),
      ),
    );

    const params: Record<string, unknown> = {
      model: this.model,
      image: images.length === 1 ? images[0] : images,
      prompt: modeInstruction(mode, prompt),
      size: size ?? "1536x1024",
    };

    if (mask) {
      params.mask = await toFile(dataUrlToBuffer(mask), "mask.png", {
        type: "image/png",
      });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const res = await this.client.images.edit(params as any);
    const b64 = res.data?.[0]?.b64_json;
    if (!b64) throw new Error("Provider returned no image data.");
    return { image: `data:image/png;base64,${b64}` };
  }
}
