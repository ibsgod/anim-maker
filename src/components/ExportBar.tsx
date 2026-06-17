import { useState } from "react";
import { useStudio } from "../state/store";
import { exportFramePng, exportWebM } from "../lib/exportUtils";

export default function ExportBar() {
  const [exporting, setExporting] = useState(false);

  async function handleWebM() {
    const { frames, fps, setPlaying } = useStudio.getState();
    setPlaying(false);
    setExporting(true);
    try {
      await exportWebM(frames, fps);
    } finally {
      setExporting(false);
    }
  }

  function handlePng() {
    const { frames, currentIndex } = useStudio.getState();
    exportFramePng(frames[currentIndex], `frame_${currentIndex + 1}.png`);
  }

  return (
    <div className="export-bar">
      <button className="btn" onClick={handleWebM} disabled={exporting}>
        {exporting ? "Exporting..." : "Export WebM"}
      </button>
      <button className="btn" onClick={handlePng} disabled={exporting}>
        Export PNG
      </button>
    </div>
  );
}
