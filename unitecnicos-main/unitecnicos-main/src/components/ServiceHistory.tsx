import { useState, useEffect } from "react";
import { ServiceRecord, loadServices, Manufacturer, deactivateService, updateService, deleteService, EquipmentType } from "@/data/printers";
import { Search, ChevronDown, ChevronUp, Printer, PowerOff, Pencil, Save, X, Trash2, Scissors, ScanLine, Monitor, Barcode, Laptop, MonitorSmartphone, Tablet, ScanBarcode, AppWindow } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { useProfileNames } from "@/hooks/useProfileNames";
import { User } from "lucide-react";
import { toast } from "sonner";
import PhotoLightbox from "@/components/PhotoLightbox";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";


interface Props {
  manufacturers: Manufacturer[];
  refreshKey: number;
  onRefresh?: () => void;
  equipmentType?: EquipmentType;
}

const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  impressora: "impressora",
  fragmentadora: "fragmentadora",
  scanner: "scanner",
  isd: "ISD",
  zebra: "Zebra",
  notebook: "Notebook",
  desktop: "Desktop",
  tablet: "Tablet",
  coletor: "Coletor",
  software: "Software",
};

const EQUIPMENT_ICONS: Record<EquipmentType, React.ReactNode> = {
  impressora: <Printer size={40} className="mx-auto mb-3 opacity-30" />,
  fragmentadora: <Scissors size={40} className="mx-auto mb-3 opacity-30" />,
  scanner: <ScanLine size={40} className="mx-auto mb-3 opacity-30" />,
  isd: <Monitor size={40} className="mx-auto mb-3 opacity-30" />,
  zebra: <Barcode size={40} className="mx-auto mb-3 opacity-30" />,
  notebook: <Laptop size={40} className="mx-auto mb-3 opacity-30" />,
  desktop: <MonitorSmartphone size={40} className="mx-auto mb-3 opacity-30" />,
  tablet: <Tablet size={40} className="mx-auto mb-3 opacity-30" />,
  coletor: <ScanBarcode size={40} className="mx-auto mb-3 opacity-30" />,
  software: <AppWindow size={40} className="mx-auto mb-3 opacity-30" />,
};

export default function ServiceHistory({ manufacturers, refreshKey, onRefresh, equipmentType = "impressora" }: Props) {
  const { user } = useAuth();
  const isAdmin = useAdmin();
  const [search, setSearch] = useState("");
  const [filterManufacturer, setFilterManufacturer] = useState<string | null>(null);
  const [showInactive, setShowInactive] = useState(false);
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);
  const [expandedRecordId, setExpandedRecordId] = useState<string | null>(null);
  const [deactivateId, setDeactivateId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<ServiceRecord>>({});
  const [records, setRecords] = useState<ServiceRecord[]>([]);
  const profileNames = useProfileNames(records.map(r => r.user_id));
  const [viewerPhotos, setViewerPhotos] = useState<string[]>([]);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  useEffect(() => {
    loadServices(equipmentType).then(setRecords);
  }, [refreshKey, equipmentType]);

  const filtered = records.filter(r => {
    if (!showInactive && r.active === false) return false;
    if (filterManufacturer && r.manufacturer !== filterManufacturer) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        r.manufacturer.toLowerCase().includes(q) ||
        r.model.toLowerCase().includes(q) ||
        r.problem.toLowerCase().includes(q) ||
        r.solution.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const startEdit = (record: ServiceRecord) => {
    setEditingId(record.id);
    setEditData({
      manufacturer: record.manufacturer,
      model: record.model,
      problem: record.problem,
      solution: record.solution,
      notes: record.notes,
    });
  };

  const saveEdit = async (record: ServiceRecord) => {
    if (!user) return;
    try {
      await updateService(
        { ...record, manufacturer: editData.manufacturer || record.manufacturer, model: editData.model || record.model, problem: editData.problem || "", solution: editData.solution || "", notes: editData.notes || "" },
        user.id
      );
      setEditingId(null);
      onRefresh?.();
      toast.success("Alterações salvas com sucesso.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível salvar as alterações.";
      toast.error(message);
    }
  };

  const isOwner = (record: ServiceRecord) => user?.id === record.user_id;

  return (
    <div className="space-y-4 pb-6 animate-fade-in">
      {/* Search */}
      <div className="relative">
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar atendimentos..."
          className="w-full touch-target rounded-lg border-2 border-border bg-card pl-10 pr-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
        />
      </div>


      {/* Show inactive toggle */}
      <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
        <input
          type="checkbox"
          checked={showInactive}
          onChange={e => setShowInactive(e.target.checked)}
          className="rounded border-border"
        />
        Mostrar desativados
      </label>

      {/* Results count */}
      <p className="text-xs text-muted-foreground">
        {filtered.length} atendimento{filtered.length !== 1 ? "s" : ""} encontrado{filtered.length !== 1 ? "s" : ""}
      </p>

      {/* Records grouped by manufacturer + model */}
      <div className="space-y-3">
        {(() => {
          const groups: Record<string, ServiceRecord[]> = {};
          filtered.forEach(record => {
            const key = `${record.manufacturer}|||${record.model}`;
            if (!groups[key]) groups[key] = [];
            groups[key].push(record);
          });

          const groupEntries = Object.entries(groups);
          if (groupEntries.length === 0) {
            return (
              <div className="text-center py-12 text-muted-foreground">
                {EQUIPMENT_ICONS[equipmentType]}
                <p className="text-sm">Nenhum atendimento encontrado</p>
              </div>
            );
          }

          return groupEntries.map(([key, groupRecords]) => {
            const [manufacturer, model] = key.split("|||");
            const groupId = `group-${key}`;
            const isGroupExpanded = expandedGroupId === groupId;
            return (
              <div key={key} className="rounded-lg border-2 border-border bg-card overflow-hidden">
                {/* Group header */}
                <button
                  onClick={() => {
                    setExpandedGroupId(isGroupExpanded ? null : groupId);
                    setExpandedRecordId(null);
                  }}
                  className="w-full px-4 py-3 flex items-center gap-3 text-left active:bg-muted/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <span className="font-semibold text-sm text-card-foreground truncate block">
                      {manufacturer} {model}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {groupRecords.length} atendimento{groupRecords.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                  {isGroupExpanded ? <ChevronUp size={18} className="text-muted-foreground shrink-0" /> : <ChevronDown size={18} className="text-muted-foreground shrink-0" />}
                </button>

                {/* Expanded: list individual records */}
                {isGroupExpanded && (
                  <div className="border-t border-border">
                    {groupRecords.map((record, idx) => {
                      const isRecordExpanded = expandedRecordId === record.id;
                      const isEditing = editingId === record.id;
                      const inactive = record.active === false;
                      return (
                        <div key={record.id} className={`${idx > 0 ? "border-t border-border/50" : ""} ${inactive ? "opacity-60" : ""}`}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedRecordId(isRecordExpanded ? null : record.id);
                            }}
                            className="w-full px-4 py-2.5 flex items-center gap-3 text-left active:bg-muted/50 transition-colors pl-6"
                          >
                            <div className="flex-1 min-w-0">
                              <span className="text-xs text-card-foreground truncate block">
                                {format(new Date(record.date), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                                {inactive && <span className="ml-2 text-xs text-destructive font-normal">(desativado)</span>}
                              </span>
                              {record.problem && (
                                <span className="text-xs text-muted-foreground truncate block">{record.problem.substring(0, 60)}{record.problem.length > 60 ? "..." : ""}</span>
                              )}
                            </div>
                            {isRecordExpanded ? <ChevronUp size={14} className="text-muted-foreground shrink-0" /> : <ChevronDown size={14} className="text-muted-foreground shrink-0" />}
                          </button>

                          {isRecordExpanded && (
                            <div className="px-4 pb-4 pt-1 space-y-3 border-t border-border/30 animate-slide-up pl-6">
                              {isEditing ? (
                                <>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">Fabricante</p>
                                      <input value={editData.manufacturer || ""} onChange={e => setEditData(d => ({ ...d, manufacturer: e.target.value }))} className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary" />
                                    </div>
                                    <div>
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">Modelo</p>
                                      <input value={editData.model || ""} onChange={e => setEditData(d => ({ ...d, model: e.target.value }))} className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary" />
                                    </div>
                                  </div>
                                  <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">Problema</p>
                                    <textarea value={editData.problem || ""} onChange={e => setEditData(d => ({ ...d, problem: e.target.value }))} rows={2} className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm resize-none focus:outline-none focus:border-primary" />
                                  </div>
                                  <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">Solução</p>
                                    <textarea value={editData.solution || ""} onChange={e => setEditData(d => ({ ...d, solution: e.target.value }))} rows={2} className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm resize-none focus:outline-none focus:border-primary" />
                                  </div>
                                  <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">Observações</p>
                                    <textarea value={editData.notes || ""} onChange={e => setEditData(d => ({ ...d, notes: e.target.value }))} rows={2} className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm resize-none focus:outline-none focus:border-primary" />
                                  </div>
                                  <div className="flex gap-2">
                                    <button onClick={() => saveEdit(record)} className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 px-3 py-1.5 rounded-md hover:bg-primary/10 font-semibold">
                                      <Save size={14} /> Salvar
                                    </button>
                                    <button onClick={() => setEditingId(null)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-md hover:bg-muted">
                                      <X size={14} /> Cancelar
                                    </button>
                                  </div>
                                </>
                              ) : (
                                <>
                                  {record.problem && (
                                    <div>
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">Problema</p>
                                      <p className="text-sm text-card-foreground">{record.problem}</p>
                                    </div>
                                  )}
                                  {record.solution && (
                                    <div>
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">Solução</p>
                                      <p className="text-sm text-card-foreground">{record.solution}</p>
                                    </div>
                                  )}
                                  {record.notes && (
                                    <div>
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-0.5">Observações</p>
                                      <p className="text-sm text-card-foreground">{record.notes}</p>
                                    </div>
                                  )}
                                  {record.photos && record.photos.length > 0 && (
                                    <div>
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">Fotos</p>
                                      <div className="grid grid-cols-3 gap-1.5">
                                        {record.photos.map((photo, i) => (
                                          <img key={i} src={photo} alt={`Evidência ${i + 1}`} className="w-full aspect-square object-cover rounded-md border border-border cursor-pointer" onClick={(e) => { e.stopPropagation(); setViewerPhotos(record.photos ?? []); setViewerIndex(i); }} />
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  <div className="flex items-center justify-between">
                                    <p className="text-[10px] text-muted-foreground flex items-center gap-1 flex-wrap">
                                      <User size={10} />
                                      <span>Técnico: <strong className="text-card-foreground">{(record.user_id && profileNames[record.user_id]) || "—"}</strong></span>
                                      <span>· {format(new Date(record.date), "dd/MM/yyyy HH:mm", { locale: ptBR })}</span>
                                    </p>
                                    <div className="flex gap-1">
                                      {(isOwner(record) || isAdmin) && record.active !== false && (
                                        <>
                                          <button onClick={(e) => { e.stopPropagation(); startEdit(record); }} className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors px-2 py-1 rounded-md hover:bg-primary/10">
                                            <Pencil size={14} /> Editar
                                          </button>
                                          {isOwner(record) && (
                                            <button onClick={(e) => { e.stopPropagation(); setDeactivateId(record.id); }} className="flex items-center gap-1 text-xs text-destructive hover:text-destructive/80 transition-colors px-2 py-1 rounded-md hover:bg-destructive/10">
                                              <PowerOff size={14} /> Desativar
                                            </button>
                                          )}
                                        </>
                                      )}
                                      {isAdmin && (
                                        <>
                                          {!isOwner(record) && record.active !== false && (
                                            <button onClick={(e) => { e.stopPropagation(); setDeactivateId(record.id); }} className="flex items-center gap-1 text-xs text-destructive hover:text-destructive/80 transition-colors px-2 py-1 rounded-md hover:bg-destructive/10">
                                              <PowerOff size={14} /> Desativar
                                            </button>
                                          )}
                                          <button onClick={(e) => { e.stopPropagation(); setDeleteId(record.id); }} className="flex items-center gap-1 text-xs text-destructive hover:text-destructive/80 transition-colors px-2 py-1 rounded-md hover:bg-destructive/10">
                                            <Trash2 size={14} /> Excluir
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          });
        })()}
      </div>

      <AlertDialog open={!!deactivateId} onOpenChange={(open) => !open && setDeactivateId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desativar atendimento</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja desativar este registro? Ele ficará oculto por padrão mas poderá ser consultado.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (deactivateId && user) {
                  await deactivateService(deactivateId, user.id);
                  setDeactivateId(null);
                  setExpandedRecordId(null);
                  onRefresh?.();
                }
              }}
            >
              Desativar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir atendimento</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir permanentemente este registro? Esta ação não pode ser desfeita. O registro será salvo no log de auditoria.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (deleteId && user) {
                  await deleteService(deleteId, user.id);
                  setDeleteId(null);
                  setExpandedRecordId(null);
                  onRefresh?.();
                }
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Photo viewer modal com navegação sequencial */}
      <PhotoLightbox
        photos={viewerPhotos}
        index={viewerIndex}
        onIndexChange={setViewerIndex}
        onClose={() => setViewerIndex(null)}
      />
    </div>
  );
}
