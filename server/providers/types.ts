export type GenerateMode = "next" | "inbetween" | "extend";

export interface GenerateRequest {
  mode: GenerateMode;
  /** User prompt describing what to draw / how the motion continues. */
  prompt: string;
  /**
   * Reference frames as PNG data URLs (data:image/png;base64,...).
   * - next: typically [previousFrame]
   * - inbetween: [beforeFrame, afterFrame]
   * - extend: [currentFrame]
   */
  references: string[];
  /** Optional mask PNG data URL (for extend/inpaint): transparent = edit here. */
  mask?: string;
  /** Output size hint, e.g. "1024x1024". */
  size?: string;
}

export interface GenerateResult {
  /** Generated image as a PNG data URL. */
  image: string;
}

export interface AIProvider {
  readonly name: string;
  generate(req: GenerateRequest): Promise<GenerateResult>;
}
