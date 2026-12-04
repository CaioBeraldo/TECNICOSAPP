import { useState } from "react";
import { Manufacturer } from "@/data/printers";
import { Plus } from "lucide-react";

interface Props {
  manufacturers: Manufacturer[];
  selectedManufacturer: string | null;
  selectedModel: string | null;
  onSelectManufacturer: (id: string | null) => void;
  onSelectModel: (id: string | null) => void;
  onAddManufacturer: () => void;
  onAddModel: () => void;
}

export default function ManufacturerModelSelector({
  manufacturers,
  selectedManufacturer,
  selectedModel,
  onSelectManufacturer,
  onSelectModel,
  onAddManufacturer,
  onAddModel,
}: Props) {
  const selected = manufacturers.find(m => m.id === selectedManufacturer);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Manufacturer buttons */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
          Fabricante
        </label>
        <div className="grid grid-cols-2 gap-2">
          {manufacturers.map(m => (
            <button
              key={m.id}
              onClick={() => {
                onSelectManufacturer(m.id === selectedManufacturer ? null : m.id);
                onSelectModel(null);
              }}
              className={`touch-target rounded-lg px-3 py-3 text-sm font-semibold transition-all duration-200 border-2 ${
                m.id === selectedManufacturer
                  ? "bg-primary border-primary text-primary-foreground shadow-md scale-[1.02]"
                  : "bg-card border-border text-card-foreground hover:border-primary/40 active:scale-95"
              }`}
            >
              {m.name}
            </button>
          ))}
          <button
            onClick={onAddManufacturer}
            className="touch-target rounded-lg px-3 py-3 text-sm font-medium border-2 border-dashed border-muted-foreground/30 text-muted-foreground hover:border-primary/40 hover:text-primary transition-all flex items-center justify-center gap-1 active:scale-95"
          >
            <Plus size={16} />
            Adicionar
          </button>
        </div>
      </div>

      {/* Model buttons - shown when manufacturer selected */}
      {selected && (
        <div className="animate-slide-up">
          <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
            Modelo — {selected.name}
          </label>
          <div className="grid grid-cols-2 gap-2">
            {selected.models.map(model => (
              <button
                key={model.id}
                onClick={() => onSelectModel(model.id === selectedModel ? null : model.id)}
                className={`touch-target rounded-lg px-3 py-3 text-sm font-medium transition-all duration-200 border-2 ${
                  model.id === selectedModel
                    ? "bg-accent border-accent text-accent-foreground shadow-md scale-[1.02]"
                    : "bg-card border-border text-card-foreground hover:border-accent/40 active:scale-95"
                }`}
              >
                {model.name}
              </button>
            ))}
            <button
              onClick={onAddModel}
              className="touch-target rounded-lg px-3 py-3 text-sm font-medium border-2 border-dashed border-muted-foreground/30 text-muted-foreground hover:border-accent/40 hover:text-accent transition-all flex items-center justify-center gap-1 active:scale-95"
            >
              <Plus size={16} />
              Modelo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
