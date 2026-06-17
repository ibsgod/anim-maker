import { CANVAS_HEIGHT, CANVAS_WIDTH, type Frame } from "../state/store";

/**
 * Composite a frame's transparent strokes onto a solid white background.
 * Used for playback rendering, export, and AI references.
 */
export function flattenFrame(
  frame: Frame,
  width = CANVAS_WIDTH,
  height = CANVAS_HEIGHT,
): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(frame.canvas, 0, 0, width, height);
  return out;
}

/** PNG data URL of a frame flattened onto white. */
export function frameToPngDataUrl(frame: Frame): string {
  return flattenFrame(frame).toDataURL("image/png");
}

/** Small white-background thumbnail data URL for the timeline. */
export function frameToThumbnail(frame: Frame, width = 128): string {
  const height = Math.round((width * CANVAS_HEIGHT) / CANVAS_WIDTH);
  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(frame.canvas, 0, 0, width, height);
  return out.toDataURL("image/png");
}

/** Load a data URL / object URL into an HTMLImageElement. */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
