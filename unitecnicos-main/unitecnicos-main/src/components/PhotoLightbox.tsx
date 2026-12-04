import { useCallback, useEffect } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";

export interface PhotoLightboxProps {
  /** Lista completa de fotos do grupo atual */
  photos: string[];
  /** Índice da foto exibida; null = fechado */
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

/**
 * Visualizador de fotos em tela cheia com navegação sequencial
 * (setas na tela, teclado e swipe não são necessários para fechar/abrir).
 */
export default function PhotoLightbox({ photos, index, onIndexChange, onClose }: PhotoLightboxProps) {
  const isOpen = index !== null && index >= 0 && index < photos.length;
  const total = photos.length;

  const go = useCallback(
    (delta: number) => {
      if (index === null || total === 0) return;
      onIndexChange((index + delta + total) % total);
    },
    [index, total, onIndexChange],
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, go, onClose]);

  if (!isOpen || index === null) return null;

  const hasNav = total > 1;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex flex-col items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Visualizador de fotos"
    >
      <div className="w-full flex justify-between items-center mb-3 max-w-[90vw]">
        <button
          onClick={onClose}
          className="flex items-center gap-1.5 text-sm font-semibold text-white bg-white/20 hover:bg-white/30 rounded-lg px-4 py-2.5 transition-colors focus-visible:ring-2 focus-visible:ring-white"
        >
          <ChevronDown size={18} className="rotate-90" /> Voltar
        </button>
        {hasNav && (
          <span className="text-xs font-mono text-white/80 tabular-nums">
            {index + 1} / {total}
          </span>
        )}
        <button
          onClick={onClose}
          aria-label="Fechar"
          className="flex items-center justify-center w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors focus-visible:ring-2 focus-visible:ring-white"
        >
          <X size={22} />
        </button>
      </div>

      <div className="relative flex items-center justify-center w-full" onClick={(e) => e.stopPropagation()}>
        {hasNav && (
          <button
            onClick={() => go(-1)}
            aria-label="Foto anterior"
            className="absolute left-0 sm:left-2 z-10 flex items-center justify-center w-12 h-12 rounded-full bg-black/50 hover:bg-black/70 text-white border border-white/20 transition-colors focus-visible:ring-2 focus-visible:ring-white"
          >
            <ChevronLeft size={26} />
          </button>
        )}

        <img
          src={photos[index]}
          alt={`Foto ${index + 1} de ${total}`}
          className="max-w-[90vw] max-h-[78vh] object-contain rounded-xl shadow-2xl select-none"
        />

        {hasNav && (
          <button
            onClick={() => go(1)}
            aria-label="Próxima foto"
            className="absolute right-0 sm:right-2 z-10 flex items-center justify-center w-12 h-12 rounded-full bg-black/50 hover:bg-black/70 text-white border border-white/20 transition-colors focus-visible:ring-2 focus-visible:ring-white"
          >
            <ChevronRight size={26} />
          </button>
        )}
      </div>

      {hasNav && (
        <div className="mt-3 flex gap-2 overflow-x-auto max-w-[90vw] pb-1" onClick={(e) => e.stopPropagation()}>
          {photos.map((p, i) => (
            <button
              key={p + i}
              onClick={() => onIndexChange(i)}
              aria-label={`Ir para foto ${i + 1}`}
              className={`shrink-0 w-14 h-14 rounded-lg overflow-hidden border-2 transition-all ${
                i === index ? "border-primary scale-105" : "border-white/20 opacity-60 hover:opacity-100"
              }`}
            >
              <img src={p} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
