import { useStudio } from "../state/store";
import FrameThumbnail from "./FrameThumbnail";

export default function Timeline() {
  const frames = useStudio((s) => s.frames);
  const currentIndex = useStudio((s) => s.currentIndex);
  const addFrame = useStudio((s) => s.addFrame);
  const duplicateFrame = useStudio((s) => s.duplicateFrame);
  const deleteFrame = useStudio((s) => s.deleteFrame);

  return (
    <div className="timeline">
      <div className="timeline-actions">
        <span className="timeline-label">
          Timeline - Frame {currentIndex + 1} / {frames.length}
        </span>
        <div className="spacer" />
        <button className="btn" onClick={addFrame} title="Add blank frame">
          + Add
        </button>
        <button
          className="btn"
          onClick={duplicateFrame}
          title="Duplicate current frame"
        >
          Duplicate
        </button>
        <button
          className="btn danger"
          onClick={deleteFrame}
          title="Delete current frame"
        >
          Delete
        </button>
      </div>

      <div className="timeline-track">
        {frames.map((frame, i) => (
          <FrameThumbnail key={frame.id} frame={frame} index={i} />
        ))}
      </div>
    </div>
  );
}
