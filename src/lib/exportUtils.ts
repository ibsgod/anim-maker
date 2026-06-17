import { CANVAS_HEIGHT, CANVAS_WIDTH, type Frame } from "../state/store";
import { frameToPngDataUrl } from "./canvasUtils";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function triggerDownload(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

function pickMimeType(): string {
  const candidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "video/webm";
}

/**
 * Record the frames as a WebM video, timed to fps, by drawing each frame onto
 * an offscreen canvas and capturing it via MediaRecorder.
 */
export async function exportWebM(
  frames: Frame[],
  fps: number,
  filename = "animation.webm",
): Promise<void> {
  if (frames.length === 0) return;

  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext("2d")!;

  const stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack;
  const recorder = new MediaRecorder(stream, {
    mimeType: pickMimeType(),
    videoBitsPerSecond: 8_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start();

  const interval = 1000 / fps;
  const drawFrame = (frame: Frame) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.drawImage(frame.canvas, 0, 0);
  };

  for (const frame of frames) {
    drawFrame(frame);
    track.requestFrame();
    await delay(interval);
  }
  // Hold the last frame briefly so it isn't dropped.
  await delay(interval);

  recorder.stop();
  await stopped;

  downloadBlob(new Blob(chunks, { type: "video/webm" }), filename);
}

/** Download a single frame as a PNG (flattened on white). */
export function exportFramePng(frame: Frame, filename = "frame.png"): void {
  triggerDownload(frameToPngDataUrl(frame), filename);
}
