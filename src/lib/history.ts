import { CANVAS_HEIGHT, CANVAS_WIDTH, type Frame } from "../state/store";

const LIMIT = 40;
const stacks = new Map<string, ImageData[]>();

/** Snapshot the frame's current pixels before a mutating action (e.g. a stroke). */
export function pushHistory(frame: Frame): void {
  const ctx = frame.canvas.getContext("2d")!;
  const snapshot = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const stack = stacks.get(frame.id) ?? [];
  stack.push(snapshot);
  if (stack.length > LIMIT) stack.shift();
  stacks.set(frame.id, stack);
}

/** Restore the most recent snapshot. Returns true if something was undone. */
export function undo(frame: Frame): boolean {
  const stack = stacks.get(frame.id);
  if (!stack || stack.length === 0) return false;
  const snapshot = stack.pop()!;
  const ctx = frame.canvas.getContext("2d")!;
  ctx.putImageData(snapshot, 0, 0);
  return true;
}

export function clearHistory(frameId: string): void {
  stacks.delete(frameId);
}
