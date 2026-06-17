import { useEffect, useRef } from "react";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  useStudio,
} from "../state/store";
import { pushHistory } from "../lib/history";

export default function DrawingCanvas() {
  const viewRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);

  const frames = useStudio((s) => s.frames);
  const currentIndex = useStudio((s) => s.currentIndex);
  const onionSkin = useStudio((s) => s.onionSkin);
  const isPlaying = useStudio((s) => s.isPlaying);
  const rev = useStudio((s) => s.rev);

  // Render the visible canvas: white background, optional onion skin, current frame.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const ctx = view.getContext("2d")!;
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const frame = frames[currentIndex];
    if (!frame) return;

    if (onionSkin && !isPlaying && currentIndex > 0) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.drawImage(frames[currentIndex - 1].canvas, 0, 0);
      ctx.restore();
    }

    ctx.drawImage(frame.canvas, 0, 0);
  }, [frames, currentIndex, onionSkin, isPlaying, rev]);

  function toCanvasCoords(e: React.PointerEvent): { x: number; y: number } {
    const view = viewRef.current!;
    const rect = view.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT;
    return { x, y };
  }

  function strokeContext(): CanvasRenderingContext2D {
    const { frames, currentIndex, tool, color, brushSize } =
      useStudio.getState();
    const ctx = frames[currentIndex].canvas.getContext("2d")!;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = brushSize;
    if (tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "rgba(0,0,0,1)";
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = color;
    }
    return ctx;
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (useStudio.getState().isPlaying) return;
    e.preventDefault();
    try {
      viewRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // pointer may not be capturable (e.g. synthetic events); ignore
    }
    const frame = useStudio.getState().frames[currentIndex];
    pushHistory(frame);

    drawing.current = true;
    const p = toCanvasCoords(e);
    lastPoint.current = p;

    // dot for a single click
    const ctx = strokeContext();
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.5, ctx.lineWidth / 2), 0, Math.PI * 2);
    ctx.fillStyle = ctx.strokeStyle as string;
    ctx.fill();
    useStudio.getState().bumpRev();
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    e.preventDefault();
    const ctx = strokeContext();
    const prev = lastPoint.current!;
    const p = toCanvasCoords(e);
    // Smooth: line to the midpoint with a quadratic curve through prev.
    const mid = { x: (prev.x + p.x) / 2, y: (prev.y + p.y) / 2 };
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.quadraticCurveTo(prev.x, prev.y, mid.x, mid.y);
    ctx.stroke();
    lastPoint.current = p;
    useStudio.getState().bumpRev();
  }

  function endStroke(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    drawing.current = false;
    lastPoint.current = null;
    try {
      viewRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if not captured
    }
    useStudio.getState().bumpRev();
  }

  return (
    <div className="canvas-stage">
      <canvas
        ref={viewRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="draw-canvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
        onPointerLeave={endStroke}
      />
    </div>
  );
}
