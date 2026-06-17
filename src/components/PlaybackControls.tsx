import { useEffect } from "react";
import { useStudio } from "../state/store";

export default function PlaybackControls() {
  const isPlaying = useStudio((s) => s.isPlaying);
  const fps = useStudio((s) => s.fps);
  const onionSkin = useStudio((s) => s.onionSkin);
  const setPlaying = useStudio((s) => s.setPlaying);
  const setFps = useStudio((s) => s.setFps);
  const toggleOnion = useStudio((s) => s.toggleOnion);
  const selectFrame = useStudio((s) => s.selectFrame);
  const currentIndex = useStudio((s) => s.currentIndex);
  const frameCount = useStudio((s) => s.frames.length);

  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const state = useStudio.getState();
      const interval = 1000 / state.fps;
      if (now - last >= interval) {
        last = now - ((now - last) % interval);
        const next = (state.currentIndex + 1) % state.frames.length;
        state.selectFrame(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying]);

  return (
    <div className="playback">
      <button
        className="btn primary"
        onClick={() => setPlaying(!isPlaying)}
        title={isPlaying ? "Pause" : "Play"}
      >
        {isPlaying ? "Pause" : "Play"}
      </button>
      <button
        className="btn"
        onClick={() => {
          setPlaying(false);
          selectFrame(0);
        }}
        title="Stop and go to first frame"
      >
        Stop
      </button>

      <button
        className="btn"
        disabled={isPlaying}
        onClick={() => selectFrame(currentIndex - 1)}
        title="Previous frame"
      >
        Prev
      </button>
      <button
        className="btn"
        disabled={isPlaying}
        onClick={() => selectFrame(currentIndex + 1)}
        title="Next frame"
      >
        Next
      </button>

      <div className="divider" />

      <label className="inline-field">
        FPS
        <input
          type="number"
          min={1}
          max={60}
          value={fps}
          onChange={(e) => setFps(Number(e.target.value))}
        />
      </label>

      <label className="inline-field checkbox">
        <input type="checkbox" checked={onionSkin} onChange={toggleOnion} />
        Onion skin
      </label>

      <span className="frame-counter">
        {currentIndex + 1} / {frameCount}
      </span>
    </div>
  );
}
