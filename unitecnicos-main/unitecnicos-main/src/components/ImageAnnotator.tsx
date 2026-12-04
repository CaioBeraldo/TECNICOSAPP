import { useState, useRef, useEffect, useCallback } from "react";
import {
  Pencil, ArrowUp, Square, Circle, Type, Crop, Undo2, Check, X,
  Minus, Plus, Palette
} from "lucide-react";

type Tool = "draw" | "arrow" | "rect" | "circle" | "text" | "crop";

interface AnnotatorProps {
  imageSrc: string;
  onSave: (dataUrl: string) => void;
  onCancel: () => void;
}

interface DrawAction {
  type: Tool;
  points?: { x: number; y: number }[];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  text?: string;
  color: string;
  lineWidth: number;
}

const COLORS = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ffffff", "#000000"];

export default function ImageAnnotator({ imageSrc, onSave, onCancel }: AnnotatorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [tool, setTool] = useState<Tool>("draw");
  const [color, setColor] = useState("#ef4444");
  const [lineWidth, setLineWidth] = useState(3);
  const [actions, setActions] = useState<DrawAction[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [currentAction, setCurrentAction] = useState<DrawAction | null>(null);
  const [showColors, setShowColors] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [textPos, setTextPos] = useState<{ x: number; y: number } | null>(null);
  const [cropStart, setCropStart] = useState<{ x: number; y: number } | null>(null);
  const [cropEnd, setCropEnd] = useState<{ x: number; y: number } | null>(null);
  const [canvasSize, setCanvasSize] = useState({ w: 0, h: 0 });
  const [draggingText, setDraggingText] = useState<{ index: number; dx: number; dy: number } | null>(null);
  const [selectedText, setSelectedText] = useState<number | null>(null);

  // Load image
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      const container = containerRef.current;
      if (!container) return;
      const maxW = container.clientWidth;
      const maxH = container.clientHeight - 10;
      const scale = Math.min(maxW / img.width, maxH / img.height, 1);
      const w = Math.floor(img.width * scale);
      const h = Math.floor(img.height * scale);
      setCanvasSize({ w, h });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  // Render canvas. `showUi` controls editing helpers (selection box) that must not be exported.
  const render = useCallback((showUi = true) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const img = imgRef.current;
    if (!canvas || !ctx || !img) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const allActions = currentAction ? [...actions, currentAction] : actions;

    for (const action of allActions) {
      ctx.strokeStyle = action.color;
      ctx.fillStyle = action.color;
      ctx.lineWidth = action.lineWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (action.type === "draw" && action.points && action.points.length > 1) {
        ctx.beginPath();
        ctx.moveTo(action.points[0].x, action.points[0].y);
        for (let i = 1; i < action.points.length; i++) {
          ctx.lineTo(action.points[i].x, action.points[i].y);
        }
        ctx.stroke();
      }

      if (action.type === "arrow" && action.start && action.end) {
        const dx = action.end.x - action.start.x;
        const dy = action.end.y - action.start.y;
        const angle = Math.atan2(dy, dx);
        const len = Math.sqrt(dx * dx + dy * dy);
        const headLen = Math.min(20, len * 0.3);

        ctx.beginPath();
        ctx.moveTo(action.start.x, action.start.y);
        ctx.lineTo(action.end.x, action.end.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(action.end.x, action.end.y);
        ctx.lineTo(
          action.end.x - headLen * Math.cos(angle - Math.PI / 6),
          action.end.y - headLen * Math.sin(angle - Math.PI / 6)
        );
        ctx.moveTo(action.end.x, action.end.y);
        ctx.lineTo(
          action.end.x - headLen * Math.cos(angle + Math.PI / 6),
          action.end.y - headLen * Math.sin(angle + Math.PI / 6)
        );
        ctx.stroke();
      }

      if (action.type === "rect" && action.start && action.end) {
        ctx.beginPath();
        ctx.strokeRect(
          action.start.x, action.start.y,
          action.end.x - action.start.x,
          action.end.y - action.start.y
        );
      }

      if (action.type === "circle" && action.start && action.end) {
        const rx = Math.abs(action.end.x - action.start.x) / 2;
        const ry = Math.abs(action.end.y - action.start.y) / 2;
        const cx = action.start.x + (action.end.x - action.start.x) / 2;
        const cy = action.start.y + (action.end.y - action.start.y) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (action.type === "text" && action.start && action.text) {
        const fontSize = action.lineWidth * 6;
        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.textBaseline = "alphabetic";
        ctx.fillText(action.text, action.start.x, action.start.y);

        const idx = actions.indexOf(action);
        if (showUi && tool === "text" && idx !== -1 && idx === selectedText) {
          const w = ctx.measureText(action.text).width;
          ctx.save();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(action.start.x - 6, action.start.y - fontSize - 4, w + 12, fontSize + 12);
          ctx.restore();
        }
      }
    }

    // Crop overlay
    if (tool === "crop" && cropStart && cropEnd) {
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.clearRect(
        Math.min(cropStart.x, cropEnd.x),
        Math.min(cropStart.y, cropEnd.y),
        Math.abs(cropEnd.x - cropStart.x),
        Math.abs(cropEnd.y - cropStart.y)
      );
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      // Re-draw annotations within crop
      ctx.save();
      ctx.beginPath();
      ctx.rect(
        Math.min(cropStart.x, cropEnd.x),
        Math.min(cropStart.y, cropEnd.y),
        Math.abs(cropEnd.x - cropStart.x),
        Math.abs(cropEnd.y - cropStart.y)
      );
      ctx.clip();
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      for (const action of allActions) {
        // redraw actions (simplified - same as above)
        ctx.strokeStyle = action.color;
        ctx.fillStyle = action.color;
        ctx.lineWidth = action.lineWidth;
        ctx.lineCap = "round";
        if (action.type === "draw" && action.points && action.points.length > 1) {
          ctx.beginPath();
          ctx.moveTo(action.points[0].x, action.points[0].y);
          for (let i = 1; i < action.points.length; i++) ctx.lineTo(action.points[i].x, action.points[i].y);
          ctx.stroke();
        }
      }
      ctx.restore();
      // Darken outside
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      const cx1 = Math.min(cropStart.x, cropEnd.x);
      const cy1 = Math.min(cropStart.y, cropEnd.y);
      const cw = Math.abs(cropEnd.x - cropStart.x);
      const ch = Math.abs(cropEnd.y - cropStart.y);
      ctx.fillRect(0, 0, canvas.width, cy1);
      ctx.fillRect(0, cy1, cx1, ch);
      ctx.fillRect(cx1 + cw, cy1, canvas.width - cx1 - cw, ch);
      ctx.fillRect(0, cy1 + ch, canvas.width, canvas.height - cy1 - ch);

      // Border
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(cx1, cy1, cw, ch);
      ctx.setLineDash([]);
    }
  }, [actions, currentAction, tool, cropStart, cropEnd, selectedText]);

  useEffect(() => {
    render();
  }, [render, canvasSize]);

  const getPos = (e: React.TouchEvent | React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0]?.clientX ?? (e as any).changedTouches?.[0]?.clientX ?? 0 : e.clientX;
    const clientY = "touches" in e ? e.touches[0]?.clientY ?? (e as any).changedTouches?.[0]?.clientY ?? 0 : e.clientY;
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  /** Returns the index of the topmost text action whose bounding box contains `pos`, or -1. */
  const findTextAt = (pos: { x: number; y: number }): number => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return -1;
    for (let i = actions.length - 1; i >= 0; i--) {
      const a = actions[i];
      if (a.type !== "text" || !a.start || !a.text) continue;
      const fontSize = a.lineWidth * 6;
      ctx.font = `bold ${fontSize}px sans-serif`;
      const w = ctx.measureText(a.text).width;
      const padding = 10;
      const x1 = a.start.x - padding;
      const y1 = a.start.y - fontSize - padding;
      const x2 = a.start.x + w + padding;
      const y2 = a.start.y + padding;
      if (pos.x >= x1 && pos.x <= x2 && pos.y >= y1 && pos.y <= y2) return i;
    }
    return -1;
  };

  const handleStart = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    const pos = getPos(e);

    if (tool === "text") {
      // Move an existing text freely when the touch/click lands on it.
      const hit = findTextAt(pos);
      if (hit !== -1) {
        const start = actions[hit].start!;
        setSelectedText(hit);
        setDraggingText({ index: hit, dx: pos.x - start.x, dy: pos.y - start.y });
        setDrawing(true);
        return;
      }
      setSelectedText(null);
      setTextPos(pos);
      return;
    }

    if (tool === "crop") {
      setCropStart(pos);
      setCropEnd(pos);
      setDrawing(true);
      return;
    }

    setDrawing(true);

    if (tool === "draw") {
      setCurrentAction({ type: "draw", points: [pos], color, lineWidth });
    } else {
      setCurrentAction({ type: tool, start: pos, end: pos, color, lineWidth });
    }
  };

  const handleMove = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    if (!drawing) return;
    const pos = getPos(e);

    if (draggingText) {
      const { index, dx, dy } = draggingText;
      setActions(prev => prev.map((a, i) =>
        i === index ? { ...a, start: { x: pos.x - dx, y: pos.y - dy } } : a
      ));
      return;
    }

    if (tool === "crop") {
      setCropEnd(pos);
      render();
      return;
    }

    if (tool === "draw" && currentAction) {
      setCurrentAction(prev => prev ? { ...prev, points: [...(prev.points || []), pos] } : null);
    } else if (currentAction) {
      setCurrentAction(prev => prev ? { ...prev, end: pos } : null);
    }
  };

  const handleEnd = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();

    if (draggingText) {
      setDraggingText(null);
      setDrawing(false);
      return;
    }

    if (tool === "crop") {
      setDrawing(false);
      return;
    }

    if (currentAction) {
      setActions(prev => [...prev, currentAction]);
      setCurrentAction(null);
    }
    setDrawing(false);
  };

  const handleTextConfirm = () => {
    if (textPos && textInput.trim()) {
      setActions(prev => {
        const next: DrawAction[] = [...prev, {
          type: "text" as const, start: textPos, text: textInput.trim(), color, lineWidth
        }];
        setSelectedText(next.length - 1);
        return next;
      });
      setTextInput("");
      setTextPos(null);
    }
  };


  const handleCropConfirm = () => {
    if (!cropStart || !cropEnd || !canvasRef.current || !imgRef.current) return;
    const canvas = canvasRef.current;

    // Create a temp canvas with current state
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext("2d")!;
    tempCtx.drawImage(canvas, 0, 0);

    const cx = Math.min(cropStart.x, cropEnd.x);
    const cy = Math.min(cropStart.y, cropEnd.y);
    const cw = Math.abs(cropEnd.x - cropStart.x);
    const ch = Math.abs(cropEnd.y - cropStart.y);

    if (cw < 10 || ch < 10) {
      setCropStart(null);
      setCropEnd(null);
      return;
    }

    // Create cropped image
    const cropCanvas = document.createElement("canvas");
    cropCanvas.width = cw;
    cropCanvas.height = ch;
    const cropCtx = cropCanvas.getContext("2d")!;

    // First render the full annotated image, then crop
    // Re-render without crop overlay
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(imgRef.current, 0, 0, canvas.width, canvas.height);
    for (const action of actions) {
      // Quick redraw
      ctx.strokeStyle = action.color;
      ctx.fillStyle = action.color;
      ctx.lineWidth = action.lineWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (action.type === "draw" && action.points && action.points.length > 1) {
        ctx.beginPath();
        ctx.moveTo(action.points[0].x, action.points[0].y);
        for (let i = 1; i < action.points.length; i++) ctx.lineTo(action.points[i].x, action.points[i].y);
        ctx.stroke();
      }
      if (action.type === "text" && action.start && action.text) {
        ctx.font = `bold ${action.lineWidth * 6}px sans-serif`;
        ctx.fillText(action.text, action.start.x, action.start.y);
      }
    }

    cropCtx.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);

    // Replace image with cropped version
    const croppedImg = new Image();
    croppedImg.onload = () => {
      imgRef.current = croppedImg;
      setCanvasSize({ w: cw, h: ch });
      setActions([]);
      setSelectedText(null);
      setCropStart(null);
      setCropEnd(null);
    };
    croppedImg.src = cropCanvas.toDataURL("image/jpeg", 0.9);
  };

  const undo = () => {
    setSelectedText(null);
    setActions(prev => prev.slice(0, -1));
  };

  const handleSave = () => {
    // Render final image without editing helpers (selection box)
    render(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSave(canvas.toDataURL("image/jpeg", 0.85));
  };

  const tools: { id: Tool; icon: React.ReactNode; label: string }[] = [
    { id: "draw", icon: <Pencil size={18} />, label: "Desenho" },
    { id: "arrow", icon: <ArrowUp size={18} className="rotate-45" />, label: "Seta" },
    { id: "rect", icon: <Square size={18} />, label: "Retângulo" },
    { id: "circle", icon: <Circle size={18} />, label: "Círculo" },
    { id: "text", icon: <Type size={18} />, label: "Texto" },
    { id: "crop", icon: <Crop size={18} />, label: "Recorte" },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-black/80">
        <button onClick={onCancel} className="text-white p-2">
          <X size={22} />
        </button>
        <span className="text-white text-sm font-semibold">Editar Foto</span>
        <button onClick={handleSave} className="text-white p-2 bg-green-600 rounded-lg px-3 flex items-center gap-1">
          <Check size={18} />
          <span className="text-sm">Salvar</span>
        </button>
      </div>

      {/* Canvas area */}
      <div ref={containerRef} className="flex-1 flex items-center justify-center overflow-hidden px-2">
        {canvasSize.w > 0 && (
          <canvas
            ref={canvasRef}
            width={canvasSize.w}
            height={canvasSize.h}
            className="rounded-lg touch-none"
            style={{ maxWidth: "100%", maxHeight: "100%" }}
            onTouchStart={handleStart}
            onTouchMove={handleMove}
            onTouchEnd={handleEnd}
            onMouseDown={handleStart}
            onMouseMove={handleMove}
            onMouseUp={handleEnd}
          />
        )}
      </div>

      {/* Text move hint */}
      {tool === "text" && !textPos && (
        <p className="text-center text-[11px] text-white/60 px-4 pb-1">
          Toque no texto e arraste para posicioná-lo livremente na imagem
        </p>
      )}

      {/* Text input overlay */}
      {textPos && (
        <div className="absolute bottom-32 left-2 right-2 flex gap-2 bg-black/90 rounded-xl p-3">
          <input
            autoFocus
            type="text"
            value={textInput}
            onChange={e => setTextInput(e.target.value)}
            placeholder="Digite o texto..."
            className="flex-1 bg-white/10 text-white rounded-lg px-3 py-2 text-sm outline-none"
            onKeyDown={e => e.key === "Enter" && handleTextConfirm()}
          />
          <button onClick={handleTextConfirm} className="bg-green-600 text-white rounded-lg px-3">
            <Check size={18} />
          </button>
          <button onClick={() => { setTextPos(null); setTextInput(""); }} className="text-white/60 px-2">
            <X size={18} />
          </button>
        </div>
      )}

      {/* Crop confirm */}
      {tool === "crop" && cropStart && cropEnd && !drawing && (
        <div className="absolute bottom-32 left-2 right-2 flex justify-center gap-3">
          <button onClick={() => { setCropStart(null); setCropEnd(null); }} className="bg-white/10 text-white rounded-xl px-5 py-3 text-sm font-semibold">
            Cancelar
          </button>
          <button onClick={handleCropConfirm} className="bg-green-600 text-white rounded-xl px-5 py-3 text-sm font-semibold flex items-center gap-2">
            <Crop size={16} /> Recortar
          </button>
        </div>
      )}

      {/* Tool bar */}
      <div className="bg-black/90 border-t border-white/10 px-2 pb-safe">
        {/* Tools */}
        <div className="flex items-center justify-between py-2 gap-1">
          {tools.map(t => (
            <button
              key={t.id}
              onClick={() => { setTool(t.id); setCropStart(null); setCropEnd(null); setSelectedText(null); }}
              className={`flex flex-col items-center gap-0.5 p-2 rounded-lg min-w-[48px] transition-colors ${
                tool === t.id ? "bg-white/20 text-white" : "text-white/50"
              }`}
            >
              {t.icon}
              <span className="text-[9px]">{t.label}</span>
            </button>
          ))}
        </div>

        {/* Options bar */}
        <div className="flex items-center justify-between py-2 border-t border-white/10">
          {/* Undo */}
          <button
            onClick={undo}
            disabled={actions.length === 0}
            className="text-white/60 disabled:text-white/20 p-2"
          >
            <Undo2 size={20} />
          </button>

          {/* Line width */}
          <div className="flex items-center gap-2">
            <button onClick={() => setLineWidth(w => Math.max(1, w - 1))} className="text-white/60 p-1">
              <Minus size={16} />
            </button>
            <div className="w-6 h-6 flex items-center justify-center">
              <div
                className="rounded-full"
                style={{ width: lineWidth * 2 + 4, height: lineWidth * 2 + 4, backgroundColor: color }}
              />
            </div>
            <button onClick={() => setLineWidth(w => Math.min(10, w + 1))} className="text-white/60 p-1">
              <Plus size={16} />
            </button>
          </div>

          {/* Color picker */}
          <div className="relative">
            <button
              onClick={() => setShowColors(!showColors)}
              className="p-2"
            >
              <div className="w-6 h-6 rounded-full border-2 border-white/40" style={{ backgroundColor: color }} />
            </button>
            {showColors && (
              <div className="absolute bottom-full right-0 mb-2 flex gap-1.5 bg-black/90 rounded-xl p-2">
                {COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => { setColor(c); setShowColors(false); }}
                    className={`w-7 h-7 rounded-full border-2 ${color === c ? "border-white scale-110" : "border-white/20"}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
