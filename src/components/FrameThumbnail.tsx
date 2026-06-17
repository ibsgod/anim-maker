import { useMemo } from "react";
import { useStudio, type Frame } from "../state/store";
import { frameToThumbnail } from "../lib/canvasUtils";

interface Props {
  frame: Frame;
  index: number;
}

export default function FrameThumbnail({ frame, index }: Props) {
  const currentIndex = useStudio((s) => s.currentIndex);
  const selectFrame = useStudio((s) => s.selectFrame);
  const reorderFrame = useStudio((s) => s.reorderFrame);
  // rev forces the thumbnail to regenerate when pixels change.
  const rev = useStudio((s) => s.rev);

  const src = useMemo(
    () => frameToThumbnail(frame),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [frame, rev],
  );

  const isActive = index === currentIndex;

  return (
    <div
      className={`thumb ${isActive ? "active" : ""}`}
      onClick={() => selectFrame(index)}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", String(index));
        e.dataTransfer.effectAllowed = "move";
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const from = Number(e.dataTransfer.getData("text/plain"));
        if (!Number.isNaN(from)) reorderFrame(from, index);
      }}
      title={`Frame ${index + 1}`}
    >
      <img src={src} alt={`Frame ${index + 1}`} draggable={false} />
      <span className="thumb-index">{index + 1}</span>
    </div>
  );
}
