import { useState } from "react";
import { saveService, EquipmentType } from "@/data/printers";
import PhotoAttachment from "./PhotoAttachment";
import { toast } from "sonner";
import { Send, Printer, Scissors, ScanLine, Monitor, Barcode, Laptop, MonitorSmartphone, Tablet, ScanBarcode, AppWindow } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface Props {
  onSaved: () => void;
}

export default function ServiceForm({ onSaved }: Props) {
  const { user } = useAuth();
  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentType>("impressora");
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");
  const [problem, setProblem] = useState("");
  const [solution, setSolution] = useState("");
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const EQUIPMENT_OPTIONS: { id: EquipmentType; label: string; icon: React.ReactNode }[] = [
    { id: "impressora", label: "Impressora", icon: <Printer size={16} /> },
    { id: "fragmentadora", label: "Fragmentadora", icon: <Scissors size={16} /> },
    { id: "scanner", label: "Scanner", icon: <ScanLine size={16} /> },
    { id: "isd", label: "ISD", icon: <Monitor size={16} /> },
    { id: "zebra", label: "Zebra", icon: <Barcode size={16} /> },
    { id: "notebook", label: "Notebook", icon: <Laptop size={16} /> },
    { id: "desktop", label: "Desktop", icon: <MonitorSmartphone size={16} /> },
    { id: "tablet", label: "Tablet", icon: <Tablet size={16} /> },
    { id: "coletor", label: "Coletor", icon: <ScanBarcode size={16} /> },
    { id: "software", label: "Software", icon: <AppWindow size={16} /> },
  ];

  const handleSubmit = async () => {
    if (!manufacturer.trim() || !model.trim()) {
      toast.error("Preencha fabricante e modelo");
      return;
    }
    if (!user) {
      toast.error("Você precisa estar logado");
      return;
    }

    setSaving(true);
    try {
      await saveService({
        date: new Date().toISOString(),
        manufacturer: manufacturer.trim(),
        model: model.trim(),
        problem: problem.trim(),
        solution: solution.trim(),
        notes: notes.trim(),
        photos: photos.length > 0 ? photos : undefined,
        equipment_type: selectedEquipment,
      }, user.id);
      toast.success("Atendimento registrado!");

      setManufacturer("");
      setModel("");
      setProblem("");
      setSolution("");
      setNotes("");
      setPhotos([]);
      onSaved();
    } catch (e) {
      toast.error("Erro ao salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 pb-6">
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Tipo de Equipamento</label>
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin -mx-1 px-1">
          {EQUIPMENT_OPTIONS.map(opt => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedEquipment(opt.id)}
              className={`flex-shrink-0 flex items-center justify-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all border-2 whitespace-nowrap ${
                selectedEquipment === opt.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-card-foreground hover:border-primary/50"
              }`}
            >
              {opt.icon}
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Fabricante</label>
        <input
          type="text"
          value={manufacturer}
          onChange={e => setManufacturer(e.target.value)}
          placeholder="Digite o nome do fabricante"
          className="w-full rounded-lg border-2 border-border bg-card px-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
        />
      </div>

      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Modelo</label>
        <input
          type="text"
          value={model}
          onChange={e => setModel(e.target.value)}
          placeholder="Digite o nome do modelo"
          className="w-full rounded-lg border-2 border-border bg-card px-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
        />
      </div>

      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Problema</label>
        <textarea value={problem} onChange={e => setProblem(e.target.value)} placeholder="Descreva o problema encontrado" rows={3} className="w-full rounded-lg border-2 border-border bg-card px-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors resize-none" />
      </div>

      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Solução</label>
        <textarea value={solution} onChange={e => setSolution(e.target.value)} placeholder="Descreva a solução aplicada" rows={3} className="w-full rounded-lg border-2 border-border bg-card px-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors resize-none" />
      </div>

      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Observações</label>
        <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Observações adicionais (opcional)" rows={2} className="w-full rounded-lg border-2 border-border bg-card px-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors resize-none" />
      </div>

      <PhotoAttachment photos={photos} onChange={setPhotos} />

      <button
        onClick={handleSubmit}
        disabled={saving}
        className="w-full touch-target rounded-lg bg-primary text-primary-foreground font-semibold py-4 text-base shadow-lg hover:shadow-xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
      >
        <Send size={18} />
        {saving ? "Salvando..." : "Registrar Atendimento"}
      </button>
    </div>
  );
}
