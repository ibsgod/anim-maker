import { useEffect, useState } from "react";
import { useStudio } from "../state/store";
import { flattenFrame, loadImage } from "../lib/canvasUtils";
import {
  checkHealth,
  generateFrame,
  type GenerateMode,
} from "../lib/aiClient";

const MODE_LABELS: Record<GenerateMode, string> = {
  next: "Next frame",
  inbetween: "In-between",
  extend: "Extend frame",
};

const MODE_HINTS: Record<GenerateMode, string> = {
  next: "Generates the following frame from the current frame, continuing the motion.",
  inbetween:
    "Generates a frame between the current frame and the next one. Requires a next frame.",
  extend: "Edits/extends the current frame based on your prompt.",
};

export default function AIPanel() {
  const frames = useStudio((s) => s.frames);
  const currentIndex = useStudio((s) => s.currentIndex);
  const insertFrameAfterCurrent = useStudio((s) => s.insertFrameAfterCurrent);
  const setFrameImage = useStudio((s) => s.setFrameImage);

  const [mode, setMode] = useState<GenerateMode>("next");
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [hasKey, setHasKey] = useState<boolean | null>(null);

  useEffect(() => {
    checkHealth().then((h) => setHasKey(h.ok ? h.hasKey : false));
  }, []);

  function buildReferences(): string[] {
    if (mode === "inbetween") {
      const after = frames[currentIndex + 1];
      const refs = [flattenFrame(frames[currentIndex]).toDataURL("image/png")];
      if (after) refs.push(flattenFrame(after).toDataURL("image/png"));
      return refs;
    }
    // next + extend both reference the current frame.
    return [flattenFrame(frames[currentIndex]).toDataURL("image/png")];
  }

  async function handleGenerate() {
    setError(null);
    setPreview(null);
    if (mode === "inbetween" && !frames[currentIndex + 1]) {
      setError("In-between mode needs a frame after the current one.");
      return;
    }
    setLoading(true);
    try {
      const image = await generateFrame({
        mode,
        prompt: prompt.trim(),
        references: buildReferences(),
      });
      setPreview(image);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed.");
    } finally {
      setLoading(false);
    }
  }

  async function insertAsNew() {
    if (!preview) return;
    const img = await loadImage(preview);
    insertFrameAfterCurrent(img);
    setPreview(null);
  }

  async function replaceCurrent() {
    if (!preview) return;
    const img = await loadImage(preview);
    setFrameImage(currentIndex, img);
    setPreview(null);
  }

  return (
    <div className="ai-panel panel">
      <h2 className="panel-title">AI Assist</h2>

      {hasKey === false && (
        <div className="ai-warning">
          No API key detected. Set <code>HF_TOKEN</code> (or{" "}
          <code>GEMINI_API_KEY</code> / <code>OPENAI_API_KEY</code>) in{" "}
          <code>.env</code> and restart the server to enable generation.
        </div>
      )}

      <label className="field-label">Mode</label>
      <div className="mode-row">
        {(Object.keys(MODE_LABELS) as GenerateMode[]).map((m) => (
          <button
            key={m}
            className={`btn ${mode === m ? "active" : ""}`}
            onClick={() => setMode(m)}
          >
            {MODE_LABELS[m]}
          </button>
        ))}
      </div>
      <p className="mode-hint">{MODE_HINTS[mode]}</p>

      <label className="field-label">Prompt</label>
      <textarea
        className="prompt-input"
        rows={3}
        placeholder={
          mode === "next"
            ? "e.g. the stick man lifts his right leg to take a step"
            : mode === "extend"
              ? "e.g. add a hat on his head"
              : "optional guidance for the in-between"
        }
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
      />

      <button
        className="btn primary full"
        onClick={handleGenerate}
        disabled={loading}
      >
        {loading ? "Generating..." : "Generate"}
      </button>

      {error && <div className="ai-error">{error}</div>}

      {preview && (
        <div className="ai-preview">
          <img src={preview} alt="Generated preview" />
          <div className="tool-row">
            <button className="btn primary" onClick={insertAsNew}>
              Add as new frame
            </button>
            <button className="btn" onClick={replaceCurrent}>
              Replace current
            </button>
          </div>
          <button className="btn ghost full" onClick={() => setPreview(null)}>
            Discard
          </button>
        </div>
      )}
    </div>
  );
}
