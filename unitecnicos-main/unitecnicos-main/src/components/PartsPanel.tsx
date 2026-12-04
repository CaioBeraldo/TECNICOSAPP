import { useState, useEffect, useRef, useMemo } from "react";
import { printerDatabase } from "@/data/printerParts";
import { Plus, Search, ExternalLink, Camera, X, ChevronDown, ChevronUp, Package, Pencil, Trash2, Square, CheckSquare } from "lucide-react";
import { useAdmin } from "@/hooks/useAdmin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import PhotoLightbox from "@/components/PhotoLightbox";
import {
  buildBuiltinPartStorageKey,
  loadBuiltinDeletions,
  loadBuiltinOverrides,
  mapBuiltinPartToEditablePart,
  mergeBuiltinCatalog,
  parseBuiltinPartId,
  saveBuiltinDeletions,
  saveBuiltinOverrides,
  type BuiltinEditablePart,
} from "@/lib/partsCatalog";

interface CustomPart {
  id: string;
  manufacturer: string;
  model: string;
  partName: string;
  partCode: string;
  observation: string;
  photos: string[];
  supplierLinks: { name: string; url: string }[];
}

const STORAGE_KEY = "custom-parts-v1";

function loadCustomParts(): CustomPart[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch { return []; }
}

function saveCustomParts(parts: CustomPart[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(parts));
}

export default function PartsPanel() {
  const isAdmin = useAdmin();
  const [search, setSearch] = useState("");
  const [customParts, setCustomParts] = useState<CustomPart[]>(loadCustomParts);
  const [builtInOverrides, setBuiltInOverrides] = useState(loadBuiltinOverrides);
  const [deletedBuiltInKeys, setDeletedBuiltInKeys] = useState<string[]>(loadBuiltinDeletions);
  const [showForm, setShowForm] = useState(false);
  const [expandedPrinter, setExpandedPrinter] = useState<string | null>(null);
  const [expandedCustom, setExpandedCustom] = useState<string | null>(null);
  const [lightboxPhotos, setLightboxPhotos] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteMode, setDeleteMode] = useState(false);
  const [selectedPartIds, setSelectedPartIds] = useState<Set<string>>(new Set());

  // Form state
  const [formManufacturer, setFormManufacturer] = useState("");
  const [formModel, setFormModel] = useState("");
  const [formPartName, setFormPartName] = useState("");
  const [formPartCode, setFormPartCode] = useState("");
  const [formObs, setFormObs] = useState("");
  const [formPhotos, setFormPhotos] = useState<string[]>([]);
  const [formLinks, setFormLinks] = useState<{ name: string; url: string }[]>([{ name: "", url: "" }]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { saveCustomParts(customParts); }, [customParts]);
  useEffect(() => { saveBuiltinOverrides(builtInOverrides); }, [builtInOverrides]);
  useEffect(() => { saveBuiltinDeletions(deletedBuiltInKeys); }, [deletedBuiltInKeys]);

  const editingBuiltinTarget = editingId ? parseBuiltinPartId(editingId) : null;

  const mergedPrinters = useMemo(
    () => mergeBuiltinCatalog(printerDatabase, builtInOverrides, deletedBuiltInKeys),
    [builtInOverrides, deletedBuiltInKeys],
  );

  const resetForm = () => {
    setFormManufacturer(""); setFormModel(""); setFormPartName(""); setFormPartCode("");
    setFormObs(""); setFormPhotos([]); setFormLinks([{ name: "", url: "" }]);
    setShowForm(false); setEditingId(null);
  };

  const handleEdit = (part: CustomPart | BuiltinEditablePart) => {
    setDeleteMode(false);
    setSelectedPartIds(new Set());
    setFormManufacturer(part.manufacturer);
    setFormModel(part.model);
    setFormPartName(part.partName);
    setFormPartCode(part.partCode);
    setFormObs(part.observation);
    setFormPhotos(part.photos);
    setFormLinks(part.supplierLinks.length > 0 ? part.supplierLinks : [{ name: "", url: "" }]);
    setEditingId(part.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAddPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxW = 800;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setFormPhotos(prev => [...prev, canvas.toDataURL("image/jpeg", 0.8)]);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSave = () => {
    if (!formManufacturer.trim() || !formModel.trim() || !formPartName.trim()) {
      toast.error("Preencha fabricante, modelo e nome da peça.");
      return;
    }
    const partData: CustomPart = {
      id: editingId || crypto.randomUUID(),
      manufacturer: formManufacturer.trim(),
      model: formModel.trim(),
      partName: formPartName.trim(),
      partCode: formPartCode.trim(),
      observation: formObs.trim(),
      photos: formPhotos,
      supplierLinks: formLinks.filter(l => l.name.trim() && l.url.trim()),
    };

    if (editingBuiltinTarget) {
      const builtinKey = buildBuiltinPartStorageKey(editingBuiltinTarget);
      setBuiltInOverrides(prev => ({
        ...prev,
        [builtinKey]: {
          partName: partData.partName,
          partCode: partData.partCode,
          observation: partData.observation,
        },
      }));
      toast.success("Peça pré-cadastrada atualizada com sucesso!");
    } else if (editingId) {
      setCustomParts(prev => prev.map(p => p.id === editingId ? partData : p));
      toast.success("Peça atualizada com sucesso!");
    } else {
      setCustomParts(prev => [partData, ...prev]);
      toast.success("Peça cadastrada com sucesso!");
    }
    resetForm();
  };

  const handleSelectPart = (id: string) => {
    if (!deleteMode) return;
    setSelectedPartIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDeletePart = (id: string) => {
    if (editingId === id) resetForm();

    const builtinTarget = parseBuiltinPartId(id);
    if (builtinTarget) {
      const builtinKey = buildBuiltinPartStorageKey(builtinTarget);
      setDeletedBuiltInKeys(prev => prev.includes(builtinKey) ? prev : [...prev, builtinKey]);
      return true;
    }

    setCustomParts(prev => prev.filter(p => p.id !== id));
    return true;
  };

  const handleHeaderDeleteClick = () => {
    if (!deleteMode) {
      setDeleteMode(true);
      setSelectedPartIds(new Set());
      toast.info("Marque as peças que deseja excluir e clique em 'Excluir selecionados'.");
      return;
    }

    if (selectedPartIds.size === 0) {
      setDeleteMode(false);
      toast.info("Modo de exclusão cancelado.");
      return;
    }

    if (!window.confirm(`Tem certeza que deseja excluir ${selectedPartIds.size} peça(s)?`)) return;

    selectedPartIds.forEach(id => handleDeletePart(id));
    toast.success(`${selectedPartIds.size} peça(s) removida(s).`);
    setSelectedPartIds(new Set());
    setDeleteMode(false);
  };

  const filteredPrinters = mergedPrinters.filter(p =>
    !search || `${p.manufacturer} ${p.model}`.toLowerCase().includes(search.toLowerCase())
  );

  const filteredCustom = customParts.filter(p =>
    !search || `${p.manufacturer} ${p.model} ${p.partName} ${p.partCode}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4 pb-8">
      <div className="flex items-center gap-2">
        <Package size={20} className="text-primary" />
        <h2 className="text-lg font-bold text-foreground">Catálogo de Peças</h2>
      </div>

      {/* Search + Add */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar peça, modelo ou fabricante..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button onClick={() => setShowForm(!showForm)} size="sm" className="gap-1">
          <Plus size={16} /> Cadastrar
        </Button>
        {isAdmin && (
          <Button onClick={handleHeaderDeleteClick} size="sm" variant={deleteMode ? "destructive" : "outline"} className="gap-1">
            <Trash2 size={16} /> {deleteMode ? (selectedPartIds.size > 0 ? `Excluir selecionados (${selectedPartIds.size})` : "Cancelar exclusão") : "Excluir"}
          </Button>
        )}
      </div>

      {/* Registration Form */}
      {showForm && (
        <div className="bg-card border-2 border-primary/30 rounded-xl p-4 space-y-3 animate-slide-up">
          <h3 className="font-bold text-sm text-card-foreground">{editingBuiltinTarget ? "Editar Peça Pré-cadastrada" : editingId ? "Editar Peça" : "Nova Peça"}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Input placeholder="Fabricante *" value={formManufacturer} onChange={e => setFormManufacturer(e.target.value)} disabled={!!editingBuiltinTarget} />
            <Input placeholder="Modelo *" value={formModel} onChange={e => setFormModel(e.target.value)} disabled={!!editingBuiltinTarget} />
          </div>
          {editingBuiltinTarget && (
            <p className="text-xs text-muted-foreground">Fabricante e modelo são fixos para peças pré-cadastradas.</p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Input placeholder="Nome da peça *" value={formPartName} onChange={e => setFormPartName(e.target.value)} />
            <Input placeholder="Código da peça" value={formPartCode} onChange={e => setFormPartCode(e.target.value)} />
          </div>
          <textarea
            placeholder="Observação (informações pertinentes à peça)"
            value={formObs}
            onChange={e => setFormObs(e.target.value)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm min-h-[60px] focus:outline-none focus:ring-2 focus:ring-ring"
          />

          {editingBuiltinTarget ? (
            <p className="text-xs text-muted-foreground">Para peças pré-cadastradas, a edição libera nome, código e observação.</p>
          ) : (
            <>
              {/* Photos */}
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Fotos da peça</label>
                <div className="flex gap-2 flex-wrap">
                  {formPhotos.map((ph, i) => (
                    <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-border">
                      <img src={ph} alt="" className="w-full h-full object-cover cursor-pointer" onClick={() => { setLightboxPhotos(formPhotos); setLightboxIndex(i); }} />
                      <button onClick={() => setFormPhotos(prev => prev.filter((_, idx) => idx !== i))} className="absolute top-0 right-0 bg-destructive text-destructive-foreground rounded-bl p-0.5">
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  <button onClick={() => fileRef.current?.click()} className="w-16 h-16 rounded-lg border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center text-muted-foreground hover:border-primary transition-colors">
                    <Camera size={16} />
                    <span className="text-[9px]">Foto</span>
                  </button>
                </div>
                <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleAddPhoto} />
              </div>

              {/* Supplier Links */}
              <div>
                <label className="text-xs font-semibold text-muted-foreground mb-1 block">Links de Fornecedores</label>
                {formLinks.map((link, i) => (
                  <div key={i} className="flex flex-col sm:flex-row gap-2 mb-2">
                    <Input placeholder="Fornecedor" value={link.name} onChange={e => { const n = [...formLinks]; n[i].name = e.target.value; setFormLinks(n); }} className="flex-1" />
                    <div className="flex gap-2">
                      <Input placeholder="https://..." value={link.url} onChange={e => { const n = [...formLinks]; n[i].url = e.target.value; setFormLinks(n); }} className="flex-1" />
                      {formLinks.length > 1 && (
                        <button onClick={() => setFormLinks(prev => prev.filter((_, idx) => idx !== i))} className="text-destructive p-1"><X size={14} /></button>
                      )}
                    </div>
                  </div>
                ))}
                <button onClick={() => setFormLinks(prev => [...prev, { name: "", url: "" }])} className="text-xs text-primary font-semibold mt-1">+ Adicionar fornecedor</button>
              </div>
            </>
          )}

          <div className="flex gap-2">
            <Button onClick={handleSave} size="sm" className="flex-1">{editingId ? "Atualizar Peça" : "Salvar Peça"}</Button>
            <Button onClick={resetForm} variant="outline" size="sm">Cancelar</Button>
          </div>
        </div>
      )}

      {/* Pre-registered printer parts */}
      <div>
        <h3 className="text-sm font-bold text-muted-foreground mb-2">Peças Pré-cadastradas</h3>
        <div className="space-y-2">
          {filteredPrinters.map(printer => {
            const allCompIds = printer.components.map(c => `builtin:${printer.id}:${c.id}`);
            const allSelected = allCompIds.length > 0 && allCompIds.every(id => selectedPartIds.has(id));
            const someSelected = allCompIds.some(id => selectedPartIds.has(id));

            const handleSelectPrinter = () => {
              if (!deleteMode || allCompIds.length === 0) return;

              setSelectedPartIds(prev => {
                const next = new Set(prev);
                if (allSelected) {
                  allCompIds.forEach(id => next.delete(id));
                } else {
                  allCompIds.forEach(id => next.add(id));
                }
                return next;
              });
            };

            return (
            <div key={printer.id} className={`bg-card rounded-xl border overflow-hidden ${deleteMode && someSelected ? "border-destructive bg-destructive/5" : "border-border"}`}>
              <button
                onClick={() => {
                  if (deleteMode) {
                    handleSelectPrinter();
                    return;
                  }

                  setExpandedPrinter(expandedPrinter === printer.id ? null : printer.id);
                }}
                className="w-full flex items-center justify-between p-3 text-left hover:bg-accent/50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  {deleteMode && (
                    <div className="shrink-0">
                      {allSelected ? <CheckSquare size={18} className="text-destructive" /> : someSelected ? <CheckSquare size={18} className="text-primary" /> : <Square size={18} className="text-muted-foreground" />}
                    </div>
                  )}
                  <div>
                    <span className="font-bold text-sm text-card-foreground">{printer.manufacturer} {printer.model}</span>
                    <span className="text-xs text-muted-foreground ml-2">{printer.type} • {printer.components.length} peças</span>
                  </div>
                </div>
                {expandedPrinter === printer.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {expandedPrinter === printer.id && (
                <div className="border-t border-border">
                  {printer.components.map(comp => (
                    <div
                      key={comp.id}
                      onClick={() => handleSelectPart(`builtin:${printer.id}:${comp.id}`)}
                      className={`px-4 py-3 border-b border-border/50 last:border-0 ${deleteMode ? "cursor-pointer transition-colors hover:bg-accent/50" : ""} ${selectedPartIds.has(`builtin:${printer.id}:${comp.id}`) ? "bg-destructive/10" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        {deleteMode && (
                          <div className="flex items-center pt-1 shrink-0">
                            {selectedPartIds.has(`builtin:${printer.id}:${comp.id}`) ? <CheckSquare size={18} className="text-destructive" /> : <Square size={18} className="text-muted-foreground" />}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sm text-card-foreground">{comp.label}</p>
                          <p className="text-xs text-primary font-mono">{comp.code}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{comp.description}</p>
                          {comp.replacementTime && (
                            <p className="text-xs text-muted-foreground">⏱ Tempo de troca: {comp.replacementTime}</p>
                          )}
                        </div>
                        {isAdmin && (
                          <div className="flex shrink-0 gap-2">
                            <Button onClick={(e) => { e.stopPropagation(); handleEdit(mapBuiltinPartToEditablePart(printer, comp)); }} variant="outline" size="sm" className="gap-1">
                              <Pencil size={14} /> Editar
                            </Button>
                            <Button onClick={(e) => { e.stopPropagation(); handleDeletePart(`builtin:${printer.id}:${comp.id}`); }} variant="destructive" size="sm" className="gap-1">
                              <Trash2 size={14} /> Excluir
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {printer.components.length === 0 && (
                    <p className="px-4 py-3 text-sm text-muted-foreground">Nenhuma peça cadastrada para este modelo.</p>
                  )}
                </div>
              )}
            </div>
            );
          })}
          {filteredPrinters.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">Nenhuma impressora encontrada.</p>
          )}
        </div>
      </div>

      {/* Custom registered parts */}
      {filteredCustom.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-muted-foreground mb-2">Peças Cadastradas Manualmente</h3>
          <div className="space-y-2">
            {filteredCustom.map(part => (
              <div key={part.id} className={`bg-card rounded-xl border overflow-hidden ${selectedPartIds.has(part.id) ? "border-destructive bg-destructive/10" : "border-border"}`}>
                <button
                  onClick={() => {
                    if (deleteMode) {
                      handleSelectPart(part.id);
                      return;
                    }

                    setExpandedCustom(expandedCustom === part.id ? null : part.id);
                  }}
                  className="w-full flex items-center gap-2 p-3 text-left hover:bg-accent/50 transition-colors"
                >
                  {deleteMode && (
                    <div className="shrink-0">
                      {selectedPartIds.has(part.id) ? <CheckSquare size={18} className="text-destructive" /> : <Square size={18} className="text-muted-foreground" />}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-sm text-card-foreground">{part.partName}</span>
                    {part.partCode && <span className="text-xs text-primary font-mono ml-2">{part.partCode}</span>}
                    <p className="text-xs text-muted-foreground">{part.manufacturer} • {part.model}</p>
                  </div>
                  {expandedCustom === part.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {expandedCustom === part.id && (
                  <div className="border-t border-border p-4 space-y-3">
                    {part.observation && <p className="text-sm text-card-foreground">{part.observation}</p>}
                    {part.photos.length > 0 && (
                      <div className="flex gap-2 flex-wrap">
                        {part.photos.map((ph, i) => (
                          <img key={i} src={ph} alt="" className="w-20 h-20 rounded-lg object-cover border border-border cursor-pointer hover:opacity-80" onClick={() => { setLightboxPhotos(part.photos); setLightboxIndex(i); }} />
                        ))}
                      </div>
                    )}
                    {part.supplierLinks.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground mb-1">Fornecedores:</p>
                        {part.supplierLinks.map((link, i) => (
                          <a key={i} href={link.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-sm text-primary hover:underline">
                            <ExternalLink size={12} /> {link.name}
                          </a>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-2 mt-2">
                      <Button onClick={(e) => { e.stopPropagation(); handleEdit(part); }} variant="outline" size="sm" className="gap-1">
                        <Pencil size={14} /> Editar
                      </Button>
                      <Button onClick={(e) => { e.stopPropagation(); handleDeletePart(part.id); }} variant="destructive" size="sm" className="gap-1">
                        <Trash2 size={14} /> Excluir
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lightbox com navegação sequencial */}
      <PhotoLightbox
        photos={lightboxPhotos}
        index={lightboxIndex}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </div>
  );
}
