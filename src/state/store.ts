import { create } from "zustand";

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;

export type Tool = "pen" | "eraser";

export interface Frame {
  id: string;
  /** Transparent offscreen canvas holding only the strokes for this frame. */
  canvas: HTMLCanvasElement;
}

let idCounter = 0;
const nextId = () => `frame_${Date.now()}_${idCounter++}`;

export function createBlankCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  return canvas;
}

function createFrame(): Frame {
  return { id: nextId(), canvas: createBlankCanvas() };
}

function cloneCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = createBlankCanvas();
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(source, 0, 0);
  return canvas;
}

interface StudioState {
  frames: Frame[];
  currentIndex: number;
  fps: number;
  tool: Tool;
  color: string;
  brushSize: number;
  isPlaying: boolean;
  onionSkin: boolean;
  /** Bumped whenever frame pixels change, to refresh thumbnails / viewport. */
  rev: number;

  // selectors
  currentFrame: () => Frame;

  // tool actions
  setTool: (tool: Tool) => void;
  setColor: (color: string) => void;
  setBrushSize: (size: number) => void;
  toggleOnion: () => void;
  setFps: (fps: number) => void;
  setPlaying: (playing: boolean) => void;
  bumpRev: () => void;

  // frame actions
  selectFrame: (index: number) => void;
  addFrame: () => void;
  duplicateFrame: () => void;
  deleteFrame: () => void;
  reorderFrame: (from: number, to: number) => void;
  clearFrame: () => void;

  // ai / programmatic actions
  setFrameImage: (index: number, source: CanvasImageSource) => void;
  insertFrameAfterCurrent: (source: CanvasImageSource) => void;

  // persistence
  replaceProject: (
    canvases: HTMLCanvasElement[],
    fps: number,
    currentIndex: number,
  ) => void;
  resetProject: () => void;
}

export const useStudio = create<StudioState>((set, get) => ({
  frames: [createFrame()],
  currentIndex: 0,
  fps: 24,
  tool: "pen",
  color: "#111111",
  brushSize: 6,
  isPlaying: false,
  onionSkin: true,
  rev: 0,

  currentFrame: () => {
    const { frames, currentIndex } = get();
    return frames[currentIndex];
  },

  setTool: (tool) => set({ tool }),
  setColor: (color) => set({ color }),
  setBrushSize: (brushSize) => set({ brushSize }),
  toggleOnion: () => set((s) => ({ onionSkin: !s.onionSkin })),
  setFps: (fps) => set({ fps: Math.max(1, Math.min(60, Math.round(fps) || 1)) }),
  setPlaying: (isPlaying) => set({ isPlaying }),
  bumpRev: () => set((s) => ({ rev: s.rev + 1 })),

  selectFrame: (index) =>
    set((s) => ({
      currentIndex: Math.max(0, Math.min(s.frames.length - 1, index)),
    })),

  addFrame: () =>
    set((s) => {
      const frames = s.frames.slice();
      const at = s.currentIndex + 1;
      frames.splice(at, 0, createFrame());
      return { frames, currentIndex: at, rev: s.rev + 1 };
    }),

  duplicateFrame: () =>
    set((s) => {
      const frames = s.frames.slice();
      const at = s.currentIndex + 1;
      const copy: Frame = {
        id: nextId(),
        canvas: cloneCanvas(s.frames[s.currentIndex].canvas),
      };
      frames.splice(at, 0, copy);
      return { frames, currentIndex: at, rev: s.rev + 1 };
    }),

  deleteFrame: () =>
    set((s) => {
      if (s.frames.length <= 1) {
        // keep at least one frame; just clear it
        const ctx = s.frames[0].canvas.getContext("2d")!;
        ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        return { currentIndex: 0, rev: s.rev + 1 };
      }
      const frames = s.frames.slice();
      frames.splice(s.currentIndex, 1);
      const currentIndex = Math.min(s.currentIndex, frames.length - 1);
      return { frames, currentIndex, rev: s.rev + 1 };
    }),

  reorderFrame: (from, to) =>
    set((s) => {
      if (from === to || from < 0 || to < 0) return {};
      if (from >= s.frames.length || to >= s.frames.length) return {};
      const frames = s.frames.slice();
      const [moved] = frames.splice(from, 1);
      frames.splice(to, 0, moved);
      return { frames, currentIndex: to, rev: s.rev + 1 };
    }),

  clearFrame: () =>
    set((s) => {
      const ctx = s.frames[s.currentIndex].canvas.getContext("2d")!;
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      return { rev: s.rev + 1 };
    }),

  setFrameImage: (index, source) =>
    set((s) => {
      const frame = s.frames[index];
      if (!frame) return {};
      const ctx = frame.canvas.getContext("2d")!;
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.drawImage(source, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      return { rev: s.rev + 1 };
    }),

  insertFrameAfterCurrent: (source) =>
    set((s) => {
      const frames = s.frames.slice();
      const at = s.currentIndex + 1;
      const frame = createFrame();
      const ctx = frame.canvas.getContext("2d")!;
      ctx.drawImage(source, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      frames.splice(at, 0, frame);
      return { frames, currentIndex: at, rev: s.rev + 1 };
    }),

  replaceProject: (canvases, fps, currentIndex) =>
    set((s) => {
      const frames: Frame[] = canvases.map((canvas) => ({
        id: nextId(),
        canvas,
      }));
      if (frames.length === 0) frames.push(createFrame());
      return {
        frames,
        fps: Math.max(1, Math.min(60, Math.round(fps) || 24)),
        currentIndex: Math.max(0, Math.min(frames.length - 1, currentIndex)),
        isPlaying: false,
        rev: s.rev + 1,
      };
    }),

  resetProject: () =>
    set((s) => ({
      frames: [createFrame()],
      currentIndex: 0,
      isPlaying: false,
      rev: s.rev + 1,
    })),
}));
