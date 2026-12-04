import { useState, useEffect, useRef } from "react";
import { X } from "lucide-react";

interface Props {
  open: boolean;
  title: string;
  placeholder: string;
  onClose: () => void;
  onConfirm: (value: string) => void;
}

export default function AddDialog({ open, title, placeholder, onClose, onConfirm }: Props) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setValue("");
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  if (!open) return null;

  const handleConfirm = () => {
    if (value.trim()) {
      onConfirm(value.trim());
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-foreground/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-sm mx-4 mb-4 sm:mb-0 bg-card rounded-2xl shadow-2xl border-2 border-border p-5 animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-base text-card-foreground">{title}</h3>
          <button onClick={onClose} className="touch-target flex items-center justify-center text-muted-foreground">
            <X size={20} />
          </button>
        </div>
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => e.key === "Enter" && handleConfirm()}
          placeholder={placeholder}
          className="w-full touch-target rounded-lg border-2 border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors mb-4"
        />
        <button
          onClick={handleConfirm}
          disabled={!value.trim()}
          className="w-full touch-target rounded-lg bg-primary text-primary-foreground font-semibold py-3 text-sm disabled:opacity-40 transition-all active:scale-[0.98]"
        >
          Adicionar
        </button>
      </div>
    </div>
  );
}
