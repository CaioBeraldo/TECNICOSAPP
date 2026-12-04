import { useState, useRef } from "react";
import { 
  ScanLine, Printer, ChevronRight, ChevronLeft, ArrowLeft,
  Wrench, AlertTriangle, CheckCircle, Info, Zap,
  CircleDot, Search, X, Camera, Upload, ImageIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  printerDatabase,
  findPrinterByQR,
  searchPrinters,
  type PrinterProfile,
  type PrinterComponent,
  type MaintenanceStep,
  type MaintenanceTask,
} from "@/data/printerParts";

const printers = printerDatabase;

// ─── Subcomponents ──────────────────────────────────────────────

function DifficultyBadge({ level }: { level: string }) {
  const colors: Record<string, string> = {
    "fácil": "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    "médio": "bg-amber-500/20 text-amber-400 border-amber-500/30",
    "avançado": "bg-red-500/20 text-red-400 border-red-500/30",
  };
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${colors[level] || colors["fácil"]}`}>
      {level}
    </span>
  );
}

function TaskIcon({ type }: { type: string }) {
  switch (type) {
    case "toner": return <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center"><Zap size={16} className="text-cyan-400" /></div>;
    case "paper": return <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center"><AlertTriangle size={16} className="text-amber-400" /></div>;
    case "fuser": return <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center"><Wrench size={16} className="text-red-400" /></div>;
    case "roller": return <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center"><Wrench size={16} className="text-emerald-400" /></div>;
    default: return <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center"><Wrench size={16} className="text-purple-400" /></div>;
  }
}

// ─── Scanner View ───────────────────────────────────────────────

function ScannerView({ onSelect }: { onSelect: (p: PrinterProfile) => void }) {
  const [qrInput, setQrInput] = useState("");
  const [scanError, setScanError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const handleScan = () => {
    const found = findPrinterByQR(qrInput);
    if (found) {
      onSelect(found);
    } else {
      setScanError("QR Code não reconhecido. Verifique o formato (ex: MODEL:HP4103)");
      setTimeout(() => setScanError(""), 3000);
    }
  };

  const filtered = searchTerm ? searchPrinters(searchTerm) : printers;

  return (
    <div className="space-y-6">
      {/* QR Scanner Simulation */}
      <div className="bg-[#111827] rounded-2xl border border-[#1e293b] overflow-hidden">
        <div className="p-4 border-b border-[#1e293b] flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 flex items-center justify-center">
            <ScanLine size={20} className="text-cyan-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Scanner QR Code</h3>
            <p className="text-xs text-gray-500">Insira o código QR da impressora</p>
          </div>
        </div>
        <div className="p-4 space-y-3">
          <div className="flex gap-2">
            <input
              value={qrInput}
              onChange={e => { setQrInput(e.target.value); setScanError(""); }}
              onKeyDown={e => e.key === "Enter" && handleScan()}
              placeholder="MODEL:HP4103"
              className="flex-1 bg-[#0f172a] border border-[#1e293b] rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 focus:border-cyan-500/50 focus:outline-none font-mono"
            />
            <Button onClick={handleScan} className="bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl px-5 h-auto">
              <ScanLine size={18} />
            </Button>
          </div>
          {scanError && (
            <p className="text-xs text-red-400 flex items-center gap-1.5"><AlertTriangle size={12} />{scanError}</p>
          )}
          <p className="text-[10px] text-gray-600 font-mono">Formato: MODEL:CANONIR1643 | MODEL:HP4103 | MODEL:EPSONL3250</p>
        </div>
      </div>

      {/* Manual selection */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-[#1e293b]" />
          <span className="text-xs text-gray-500 font-medium">ou selecione manualmente</span>
          <div className="flex-1 h-px bg-[#1e293b]" />
        </div>

        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Buscar impressora..."
            className="w-full bg-[#111827] border border-[#1e293b] rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-gray-600 focus:border-cyan-500/50 focus:outline-none"
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">
              <X size={14} />
            </button>
          )}
        </div>

        <div className="grid gap-2">
          {filtered.map(p => (
            <button
              key={p.id}
              onClick={() => onSelect(p)}
              className="w-full flex items-center gap-4 bg-[#111827] hover:bg-[#1a2332] border border-[#1e293b] hover:border-cyan-500/30 rounded-xl p-4 transition-all group text-left"
            >
              <div className="w-12 h-12 rounded-xl bg-[#0f172a] border border-[#1e293b] flex items-center justify-center shrink-0 group-hover:border-cyan-500/30">
                <Printer size={22} className="text-gray-400 group-hover:text-cyan-400 transition-colors" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white">{p.manufacturer} {p.model}</p>
                <p className="text-xs text-gray-500">{p.type} • {p.speed}</p>
              </div>
              <ChevronRight size={18} className="text-gray-600 group-hover:text-cyan-400 transition-colors shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Component Overlay View ─────────────────────────────────────

function ComponentOverlay({ printer, onStartTask }: { printer: PrinterProfile; onStartTask: (task: MaintenanceTask) => void }) {
  const [selectedComp, setSelectedComp] = useState<PrinterComponent | null>(null);

  return (
    <div className="space-y-4">
      <div className="bg-[#111827] rounded-2xl border border-[#1e293b] p-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/15 flex items-center justify-center">
            <Printer size={24} className="text-cyan-400" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">{printer.manufacturer} {printer.model}</h2>
            <p className="text-xs text-gray-500">{printer.type} • {printer.speed} • QR: {printer.qrCode}</p>
          </div>
        </div>
      </div>

      <div className="bg-[#111827] rounded-2xl border border-[#1e293b] overflow-hidden">
        <div className="p-3 border-b border-[#1e293b]">
          <p className="text-xs font-semibold text-gray-400 flex items-center gap-2">
            <CircleDot size={14} className="text-cyan-400" />
            Toque nos pontos para ver detalhes dos componentes
          </p>
        </div>
        <div className="relative bg-[#0a0f1a] aspect-[4/3]">
          <div className="absolute inset-0 flex items-center justify-center">
            <Printer size={120} className="text-[#1a2332]" strokeWidth={0.5} />
          </div>
          {printer.components.map(comp => (
            <button
              key={comp.id}
              onClick={() => setSelectedComp(selectedComp?.id === comp.id ? null : comp)}
              className={`absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full border-2 flex items-center justify-center transition-all z-10
                ${selectedComp?.id === comp.id 
                  ? "bg-cyan-500 border-cyan-300 scale-125 shadow-[0_0_16px_rgba(6,182,212,0.5)]" 
                  : "bg-cyan-500/30 border-cyan-500/60 hover:bg-cyan-500/50 hover:scale-110 animate-pulse"
                }`}
              style={{ left: `${comp.x}%`, top: `${comp.y}%` }}
            >
              <div className="w-2 h-2 rounded-full bg-white" />
            </button>
          ))}
          {selectedComp && (
            <div className="absolute bottom-3 left-3 right-3 bg-[#111827]/95 backdrop-blur border border-cyan-500/30 rounded-xl p-3 z-20">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-cyan-400">{selectedComp.label}</p>
                  {selectedComp.code && <p className="text-[10px] text-gray-400 font-mono mt-0.5">Código: {selectedComp.code}</p>}
                  <p className="text-xs text-gray-300 mt-1">{selectedComp.description}</p>
                  {selectedComp.replacementTime && <p className="text-[10px] text-amber-400 mt-1">⏱ Tempo de troca: {selectedComp.replacementTime}</p>}
                </div>
                <button onClick={() => setSelectedComp(null)} className="text-gray-500 hover:text-white p-1"><X size={14} /></button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-bold text-white px-1">Procedimentos de Manutenção</h3>
        {printer.tasks.map(task => (
          <button
            key={task.id}
            onClick={() => onStartTask(task)}
            className="w-full flex items-center gap-3 bg-[#111827] hover:bg-[#1a2332] border border-[#1e293b] hover:border-cyan-500/30 rounded-xl p-4 transition-all group text-left"
          >
            <TaskIcon type={task.icon} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-bold text-white">{task.title}</p>
                <DifficultyBadge level={task.difficulty} />
              </div>
              <p className="text-xs text-gray-500 mt-0.5">{task.estimatedTime} • {task.steps.length} etapas</p>
            </div>
            <ChevronRight size={18} className="text-gray-600 group-hover:text-cyan-400 transition-colors shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Step-by-Step Maintenance View with Images ──────────────────

function MaintenanceGuide({ task, onBack }: { task: MaintenanceTask; onBack: () => void }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [customImages, setCustomImages] = useState<Record<number, string>>({});
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadingStep, setUploadingStep] = useState<number | null>(null);

  const step = task.steps[currentStep];
  const progress = ((currentStep + 1) / task.steps.length) * 100;
  const stepImage = customImages[currentStep] || step.image;

  const handleUploadPhoto = (stepIndex: number) => {
    setUploadingStep(stepIndex);
    fileRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || uploadingStep === null) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 1200;
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          const scale = maxDim / Math.max(w, h);
          w = Math.floor(w * scale);
          h = Math.floor(h * scale);
        }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
        setCustomImages(prev => ({ ...prev, [uploadingStep!]: canvas.toDataURL("image/jpeg", 0.85) }));
        setUploadingStep(null);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-4">
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />

      {/* Header */}
      <div className="bg-[#111827] rounded-2xl border border-[#1e293b] p-4">
        <div className="flex items-center gap-3">
          <TaskIcon type={task.icon} />
          <div className="flex-1">
            <h2 className="text-base font-bold text-white">{task.title}</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <DifficultyBadge level={task.difficulty} />
              <span className="text-xs text-gray-500">⏱ {task.estimatedTime}</span>
            </div>
          </div>
        </div>
        <div className="mt-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] text-gray-500 font-medium">Etapa {currentStep + 1} de {task.steps.length}</span>
            <span className="text-[10px] text-cyan-400 font-bold">{Math.round(progress)}%</span>
          </div>
          <div className="h-1.5 bg-[#0f172a] rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>

      {/* Step image */}
      {stepImage && (
        <div className="bg-[#111827] rounded-2xl border border-[#1e293b] overflow-hidden">
          <div className="relative">
            <img
              src={stepImage}
              alt={step.imageLabel || step.title}
              className="w-full aspect-[4/3] object-contain bg-white cursor-pointer"
              onClick={() => setZoomedImage(stepImage)}
            />
            {/* AR-style overlay label */}
            <div className="absolute top-3 left-3 bg-[#111827]/90 backdrop-blur border border-cyan-500/40 rounded-lg px-3 py-1.5 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">
                {customImages[currentStep] ? "📷 Foto Real" : "🤖 IA Gerada"}
              </span>
            </div>
            {step.imageLabel && (
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-6">
                <p className="text-xs text-white font-medium">{step.imageLabel}</p>
              </div>
            )}
          </div>
          {/* Upload real photo button */}
          <div className="p-2 border-t border-[#1e293b] flex gap-2">
            <button
              onClick={() => handleUploadPhoto(currentStep)}
              className="flex-1 flex items-center justify-center gap-2 text-[11px] text-gray-400 hover:text-cyan-400 py-2 rounded-lg hover:bg-[#1a2332] transition-colors"
            >
              <Camera size={14} />
              Trocar por foto real
            </button>
            {customImages[currentStep] && (
              <button
                onClick={() => setCustomImages(prev => { const n = { ...prev }; delete n[currentStep]; return n; })}
                className="flex items-center justify-center gap-1 text-[11px] text-gray-500 hover:text-amber-400 px-3 py-2 rounded-lg hover:bg-[#1a2332] transition-colors"
              >
                <X size={12} />
                Restaurar IA
              </button>
            )}
          </div>
        </div>
      )}

      {/* No image — show upload option */}
      {!stepImage && (
        <button
          onClick={() => handleUploadPhoto(currentStep)}
          className="w-full bg-[#111827] border-2 border-dashed border-[#1e293b] hover:border-cyan-500/30 rounded-2xl p-6 flex flex-col items-center gap-2 text-gray-500 hover:text-cyan-400 transition-colors"
        >
          <Upload size={24} />
          <span className="text-xs font-medium">Adicionar foto para esta etapa</span>
          <span className="text-[10px] text-gray-600">Tire uma foto real do procedimento</span>
        </button>
      )}

      {/* Current step text */}
      <div className="bg-[#111827] rounded-2xl border border-[#1e293b] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/15 flex items-center justify-center shrink-0 mt-0.5">
            <span className="text-sm font-bold text-cyan-400">{currentStep + 1}</span>
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{step.title}</h3>
            <p className="text-sm text-gray-300 mt-1 leading-relaxed">{step.description}</p>
          </div>
        </div>

        {step.warning && (
          <div className="flex items-start gap-2.5 bg-red-500/10 border border-red-500/20 rounded-xl p-3">
            <AlertTriangle size={16} className="text-red-400 shrink-0 mt-0.5" />
            <p className="text-xs text-red-300">{step.warning}</p>
          </div>
        )}

        {step.tip && (
          <div className="flex items-start gap-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3">
            <Info size={16} className="text-emerald-400 shrink-0 mt-0.5" />
            <p className="text-xs text-emerald-300">{step.tip}</p>
          </div>
        )}
      </div>

      {/* Step indicators */}
      <div className="flex gap-1.5 justify-center px-2">
        {task.steps.map((s, i) => (
          <button
            key={i}
            onClick={() => setCurrentStep(i)}
            className={`h-1.5 rounded-full transition-all relative ${
              i === currentStep ? "w-8 bg-cyan-400" : i < currentStep ? "w-4 bg-cyan-600" : "w-4 bg-[#1e293b]"
            }`}
          >
            {(s.image || customImages[i]) && (
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-amber-400" />
            )}
          </button>
        ))}
      </div>

      {/* Navigation */}
      <div className="flex gap-3">
        <Button
          onClick={() => currentStep > 0 ? setCurrentStep(s => s - 1) : onBack()}
          variant="outline"
          className="flex-1 h-14 rounded-xl border-[#1e293b] bg-[#111827] text-gray-300 hover:bg-[#1a2332] hover:text-white text-sm font-semibold"
        >
          <ChevronLeft size={18} />
          {currentStep > 0 ? "Anterior" : "Voltar"}
        </Button>
        {currentStep < task.steps.length - 1 ? (
          <Button
            onClick={() => setCurrentStep(s => s + 1)}
            className="flex-1 h-14 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-sm font-semibold"
          >
            Próximo
            <ChevronRight size={18} />
          </Button>
        ) : (
          <Button
            onClick={onBack}
            className="flex-1 h-14 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
          >
            <CheckCircle size={18} />
            Concluir
          </Button>
        )}
      </div>

      {/* Fullscreen image zoom */}
      {zoomedImage && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
          onClick={() => setZoomedImage(null)}
        >
          <button className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white">
            <X size={20} />
          </button>
          <img src={zoomedImage} alt="Zoom" className="max-w-full max-h-full object-contain rounded-lg" />
        </div>
      )}
    </div>
  );
}

// ─── Main Panel ─────────────────────────────────────────────────

type View = "scanner" | "printer" | "maintenance";

export default function TrainingPanel() {
  const [view, setView] = useState<View>("scanner");
  const [selectedPrinter, setSelectedPrinter] = useState<PrinterProfile | null>(null);
  const [selectedTask, setSelectedTask] = useState<MaintenanceTask | null>(null);

  const handleSelectPrinter = (p: PrinterProfile) => {
    setSelectedPrinter(p);
    setView("printer");
  };

  const handleStartTask = (task: MaintenanceTask) => {
    setSelectedTask(task);
    setView("maintenance");
  };

  const handleBack = () => {
    if (view === "maintenance") {
      setSelectedTask(null);
      setView("printer");
    } else {
      setSelectedPrinter(null);
      setView("scanner");
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto pb-8 overflow-x-hidden">
      <div className="flex items-center gap-3 mb-5">
        {view !== "scanner" && (
          <button onClick={handleBack} className="w-10 h-10 rounded-xl bg-[#111827] border border-[#1e293b] flex items-center justify-center text-gray-400 hover:text-white hover:border-cyan-500/30 transition-all">
            <ArrowLeft size={18} />
          </button>
        )}
        <div>
          <h1 className="text-lg font-bold text-foreground">AR Printer Technician</h1>
          <p className="text-xs text-muted-foreground">
            {view === "scanner" ? "Escaneie ou selecione uma impressora" 
              : view === "printer" ? `${selectedPrinter?.manufacturer} ${selectedPrinter?.model}`
              : selectedTask?.title}
          </p>
        </div>
      </div>

      {view === "scanner" && <ScannerView onSelect={handleSelectPrinter} />}
      {view === "printer" && selectedPrinter && <ComponentOverlay printer={selectedPrinter} onStartTask={handleStartTask} />}
      {view === "maintenance" && selectedTask && <MaintenanceGuide task={selectedTask} onBack={handleBack} />}
    </div>
  );
}
