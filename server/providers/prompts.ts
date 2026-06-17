import type { GenerateMode } from "./types";

export const STYLE_GUARD =
  "Keep the exact same simple hand-drawn line-art style, line weight, and color palette as the reference image(s). Plain solid white background. No shading, no gradients, no text, no watermark, no extra elements.";

export function modeInstruction(mode: GenerateMode, prompt: string): string {
  switch (mode) {
    case "next":
      return `This is a frame-by-frame animation. The reference image is the previous frame. Draw the NEXT frame that continues the motion. Motion description: ${prompt}. Keep the character/scene identity, position, and proportions consistent, changing only what the motion requires. ${STYLE_GUARD}`;
    case "inbetween":
      return `This is a frame-by-frame animation. The references are two keyframes (before and after). Draw a single in-between frame that smoothly interpolates the motion between them. ${prompt ? `Guidance: ${prompt}. ` : ""}${STYLE_GUARD}`;
    case "extend":
      return `Edit/extend the reference drawing. ${prompt}. ${STYLE_GUARD}`;
    default:
      return `${prompt}. ${STYLE_GUARD}`;
  }
}

/** Strip a data URL prefix and return the raw base64 string. */
export function dataUrlToBase64(dataUrl: string): string {
  const comma = dataUrl.indexOf(",");
  return comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
}
