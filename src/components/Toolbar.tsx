import { useEffect } from "react";
import { useStudio } from "../state/store";
import { undo as undoFrame } from "../lib/history";

const SWATCHES = [
  "#111111",
  "#e53935",
  "#fb8c00",
  "#fdd835",
  "#43a047",
  "#1e88e5",
  "#8e24aa",
  "#ffffff",
];

export default function Toolbar() {
  const tool = useStudio((s) => s.tool);
  const color = useStudio((s) => s.color);
  const brushSize = useStudio((s) => s.brushSize);
  const setTool = useStudio((s) => s.setTool);
  const setColor = useStudio((s) => s.setColor);
  const setBrushSize = useStudio((s) => s.setBrushSize);
  const clearFrame = useStudio((s) => s.clearFrame);
  const bumpRev = useStudio((s) => s.bumpRev);

  function handleUndo() {
    const frame = useStudio.getState().currentFrame();
    if (undoFrame(frame)) bumpRev();
  }

  // Ctrl/Cmd+Z keyboard shortcut for undo.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA"))
        return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="toolbar panel">
      <h2 className="panel-title">Tools</h2>

      <div className="tool-row">
        <button
          className={`btn ${tool === "pen" ? "active" : ""}`}
          onClick={() => setTool("pen")}
          title="Pen"
        >
          Pen
        </button>
        <button
          className={`btn ${tool === "eraser" ? "active" : ""}`}
          onClick={() => setTool("eraser")}
          title="Eraser"
        >
          Eraser
        </button>
      </div>

      <label className="field-label">Color</label>
      <div className="swatches">
        {SWATCHES.map((c) => (
          <button
            key={c}
            className={`swatch ${color === c ? "active" : ""}`}
            style={{ background: c }}
            onClick={() => setColor(c)}
            title={c}
          />
        ))}
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="color-input"
          title="Custom color"
        />
      </div>

      <label className="field-label">
        Brush size: {brushSize}px
      </label>
      <input
        type="range"
        min={1}
        max={48}
        value={brushSize}
        onChange={(e) => setBrushSize(Number(e.target.value))}
      />

      <div className="tool-row">
        <button className="btn" onClick={handleUndo} title="Undo (Ctrl+Z)">
          Undo
        </button>
        <button className="btn danger" onClick={clearFrame} title="Clear frame">
          Clear
        </button>
      </div>
    </div>
  );
}
