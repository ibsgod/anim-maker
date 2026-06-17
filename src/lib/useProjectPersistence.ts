import { useEffect, useRef, useState } from "react";
import { createBlankCanvas, useStudio } from "../state/store";
import { loadImage } from "./canvasUtils";
import {
  clearProject,
  loadProject,
  saveProject,
  type ProjectData,
} from "./persistence";

const SAVE_DEBOUNCE_MS = 800;

async function serialize(): Promise<ProjectData> {
  const { frames, fps, currentIndex } = useStudio.getState();
  return {
    version: 1,
    fps,
    currentIndex,
    frames: frames.map((f) => f.canvas.toDataURL("image/png")),
    savedAt: Date.now(),
  };
}

/**
 * Loads any saved project on mount, then auto-saves (debounced) whenever the
 * animation changes. Returns whether hydration has completed.
 */
export function useProjectPersistence(): boolean {
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<number | null>(null);

  // Load saved project once on mount.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const proj = await loadProject();
        if (!cancelled && proj && proj.frames.length > 0) {
          const canvases = await Promise.all(
            proj.frames.map(async (url) => {
              const img = await loadImage(url);
              const canvas = createBlankCanvas();
              canvas.getContext("2d")!.drawImage(img, 0, 0);
              return canvas;
            }),
          );
          if (!cancelled) {
            useStudio
              .getState()
              .replaceProject(canvases, proj.fps, proj.currentIndex);
          }
        }
      } catch (err) {
        console.warn("Failed to load saved project:", err);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-save on changes once hydrated.
  useEffect(() => {
    if (!ready) return;

    const scheduleSave = () => {
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(async () => {
        try {
          await saveProject(await serialize());
        } catch (err) {
          console.warn("Failed to save project:", err);
        }
      }, SAVE_DEBOUNCE_MS);
    };

    // Persist whenever frame pixels, frame list, fps, or selection change.
    let prev = pickWatched();
    const unsub = useStudio.subscribe((state) => {
      const next = pickWatched(state);
      if (next !== prev) {
        prev = next;
        scheduleSave();
      }
    });

    return () => {
      unsub();
      if (saveTimer.current !== null) window.clearTimeout(saveTimer.current);
    };
  }, [ready]);

  return ready;
}

function pickWatched(state = useStudio.getState()): string {
  return `${state.rev}|${state.frames.length}|${state.fps}|${state.currentIndex}`;
}

/** Clear the saved project and reset to a single blank frame. */
export async function startNewProject(): Promise<void> {
  await clearProject();
  useStudio.getState().resetProject();
}
