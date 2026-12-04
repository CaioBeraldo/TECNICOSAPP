import { useState, useEffect, useCallback, useRef } from "react";
import DocumentViewer from "@/components/DocumentViewer";
import { supabase } from "@/integrations/supabase/client";
import { Manufacturer } from "@/data/printers";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { useProfileNames } from "@/hooks/useProfileNames";
import { Plus, ChevronDown, ChevronUp, Trash2, BookOpen, Upload, FileText, Loader2, Eye, X, Pencil, Check, User } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Manual {
  id: string;
  manufacturer_id: string;
  name: string;
  version: string;
  url: string;
  notes: string;
  created_by: string | null;
  created_at?: string;
}

interface Props {
  manufacturers: Manufacturer[];
  onAddManufacturer?: () => void;
}

export default function ManualsPanel({ manufacturers, onAddManufacturer }: Props) {
  const { user } = useAuth();
  const isAdmin = useAdmin();
  const [manuals, setManuals] = useState<Manual[]>([]);
  const profileNames = useProfileNames(manuals.map(m => m.created_by));
  const [expandedMfr, setExpandedMfr] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", version: "", url: "", notes: "" });
  const [uploading, setUploading] = useState(false);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string | null>(null);
  const [viewManual, setViewManual] = useState<Manual | null>(null);
  const [editingMfr, setEditingMfr] = useState<string | null>(null);
  const [editMfrName, setEditMfrName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchManuals = useCallback(async () => {
    const { data } = await supabase.from("manuals").select("*").order("name");
    if (data) setManuals(data as Manual[]);
  }, []);

  useEffect(() => {
    fetchManuals();
  }, [fetchManuals]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    
    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
      toast.error("Arquivo muito grande. Máximo: 100MB.");
      return;
    }

    setUploading(true);
    const ext = file.name.split(".").pop();
    const path = `${user.id}/${Date.now()}.${ext}`;
    
    const { error } = await supabase.storage.from("manuals").upload(path, file);
    if (error) {
      toast.error("Erro ao fazer upload: " + error.message);
      setUploading(false);
      return;
    }

    setUploadedFileUrl(path);
    setForm(f => ({ ...f, url: path }));
    toast.success("Arquivo enviado!");
    setUploading(false);
  };

  const handleAdd = async () => {
    if (!user || !showAdd || !form.name.trim()) {
      toast.error("Preencha ao menos o nome do manual.");
      return;
    }
    const { error } = await supabase.from("manuals").insert({
      manufacturer_id: showAdd,
      name: form.name.trim(),
      version: form.version.trim(),
      url: form.url.trim(),
      notes: form.notes.trim(),
      created_by: user.id,
    });
    if (error) {
      toast.error("Erro ao adicionar manual: " + error.message);
      return;
    }
    toast.success("Manual adicionado!");
    setForm({ name: "", version: "", url: "", notes: "" });
    setUploadedFileUrl(null);
    setShowAdd(null);
    fetchManuals();
  };

  const handleDelete = async () => {
    if (!deleteId || !user) return;
    const { error } = await supabase.from("manuals").delete().eq("id", deleteId);
    if (error) {
      toast.error("Erro ao excluir manual.");
      return;
    }
    toast.success("Manual excluído.");
    setDeleteId(null);
    fetchManuals();
  };

  const handleEditManufacturer = async () => {
    if (!editingMfr || !editMfrName.trim()) {
      toast.error("Nome do fabricante não pode ser vazio.");
      return;
    }
    const { error } = await supabase.from("manufacturers").update({ name: editMfrName.trim() }).eq("id", editingMfr);
    if (error) {
      toast.error("Erro ao editar fabricante: " + error.message);
      return;
    }
    toast.success("Fabricante atualizado!");
    setEditingMfr(null);
    setEditMfrName("");
    if (onAddManufacturer) {
      // Trigger parent refresh
      window.dispatchEvent(new Event("manufacturers-updated"));
    }
  };

  if (viewManual) {
    // Determine storage path
    let storagePath = viewManual.url;
    const publicPrefix = "/storage/v1/object/public/manuals/";
    const idx = viewManual.url.indexOf(publicPrefix);
    if (idx !== -1) {
      storagePath = viewManual.url.slice(idx + publicPrefix.length);
    }

    return (
      <div className="flex flex-col h-full animate-fade-in">
        <div className="flex items-center gap-2 px-3 py-2 border-b border-border bg-card">
          <button
            onClick={() => setViewManual(null)}
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
          >
            <X size={14} /> Voltar
          </button>
          <span className="text-sm font-medium text-card-foreground truncate">{viewManual.name}</span>
        </div>
        <div className="flex-1 min-h-0">
          <DocumentViewer bucket="manuals" path={storagePath} title={viewManual.name} protected />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-6 animate-fade-in">
      <p className="text-xs text-muted-foreground">
        {manuals.length} manual{manuals.length !== 1 ? "is" : ""} cadastrado{manuals.length !== 1 ? "s" : ""}
      </p>

      {manufacturers.map(mfr => {
        const mfrManuals = manuals.filter(m => m.manufacturer_id === mfr.id);
        const expanded = expandedMfr === mfr.id;

        return (
          <div key={mfr.id} className="rounded-lg border-2 border-border bg-card overflow-hidden">
            <div className="w-full px-4 py-3 flex items-center gap-3">
              {editingMfr === mfr.id ? (
                <>
                  <BookOpen size={16} className="text-primary shrink-0" />
                  <input
                    value={editMfrName}
                    onChange={e => setEditMfrName(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleEditManufacturer()}
                    className="flex-1 rounded-md border-2 border-primary bg-card px-2 py-1 text-sm font-semibold focus:outline-none"
                    autoFocus
                  />
                  <button onClick={handleEditManufacturer} className="text-primary hover:text-primary/80 p-1">
                    <Check size={16} />
                  </button>
                  <button onClick={() => setEditingMfr(null)} className="text-muted-foreground hover:text-foreground p-1">
                    <X size={16} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setExpandedMfr(expanded ? null : mfr.id)}
                    className="flex-1 flex items-center gap-3 text-left"
                  >
                    <BookOpen size={16} className="text-primary shrink-0" />
                    <span className="flex-1 font-semibold text-sm text-card-foreground">{mfr.name}</span>
                    <span className="text-xs text-muted-foreground mr-2">{mfrManuals.length}</span>
                    {expanded ? <ChevronUp size={18} className="text-muted-foreground" /> : <ChevronDown size={18} className="text-muted-foreground" />}
                  </button>
                  {isAdmin && (
                    <button
                      onClick={(e) => { e.stopPropagation(); setEditingMfr(mfr.id); setEditMfrName(mfr.name); }}
                      className="text-muted-foreground hover:text-primary p-1 transition-colors"
                      title="Editar fabricante"
                    >
                      <Pencil size={14} />
                    </button>
                  )}
                </>
              )}
            </div>

            {expanded && (
              <div className="px-4 pb-4 pt-1 space-y-2 border-t border-border animate-slide-up">
                {mfrManuals.length === 0 && (
                  <p className="text-xs text-muted-foreground py-2">Nenhum manual cadastrado para este fabricante.</p>
                )}
                {mfrManuals.map(m => (
                  <div key={m.id} className="flex items-start gap-2 bg-muted/30 rounded-md p-2.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-card-foreground truncate">{m.name}</p>
                      {m.version && <p className="text-xs text-muted-foreground">v{m.version}</p>}
                      {m.notes && <p className="text-xs text-muted-foreground mt-0.5">{m.notes}</p>}
                      {m.url && (
                        <button
                          onClick={() => setViewManual(m)}
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1 bg-transparent border-none cursor-pointer"
                        >
                          <Eye size={12} /> Abrir manual
                        </button>
                      )}
                      <p className="flex items-center gap-1 text-[10px] text-muted-foreground mt-1.5">
                        <User size={10} />
                        <span>Técnico: <strong className="text-card-foreground">{(m.created_by && profileNames[m.created_by]) || "—"}</strong></span>
                        {m.created_at && <span>· {new Date(m.created_at).toLocaleDateString("pt-BR")}</span>}
                      </p>
                    </div>
                    {isAdmin && (
                      <button onClick={() => setDeleteId(m.id)} className="text-destructive hover:text-destructive/80 p-1">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}

                {isAdmin && (
                  showAdd === mfr.id ? (
                    <div className="space-y-2 pt-2 border-t border-border">
                      <input
                        value={form.name}
                        onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                        placeholder="Nome do manual *"
                        className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
                      />
                      <input
                        value={form.version}
                        onChange={e => setForm(f => ({ ...f, version: e.target.value }))}
                        placeholder="Versão (ex: 2.0)"
                        className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
                      />
                      <input
                        value={form.url}
                        onChange={e => setForm(f => ({ ...f, url: e.target.value }))}
                        placeholder="URL de download (opcional)"
                        className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
                      />
                      {/* File upload */}
                      <div className="space-y-1">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.txt"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={uploading}
                          className="w-full flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/30 px-3 py-3 text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
                        >
                          {uploading ? (
                            <><Loader2 size={16} className="animate-spin" /> Enviando...</>
                          ) : uploadedFileUrl ? (
                            <><FileText size={16} className="text-primary" /> <span className="text-primary font-medium">Arquivo enviado ✓</span></>
                          ) : (
                            <><Upload size={16} /> Enviar arquivo (PDF, DOC, etc.)</>
                          )}
                        </button>
                      </div>
                      <textarea
                        value={form.notes}
                        onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                        placeholder="Observações (opcional)"
                        rows={2}
                        className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm resize-none focus:outline-none focus:border-primary"
                      />
                      <div className="flex gap-2">
                        <button onClick={handleAdd} className="flex-1 bg-primary text-primary-foreground rounded-lg py-2 text-sm font-semibold hover:bg-primary/90 transition-colors">
                          Salvar
                        </button>
                        <button onClick={() => { setShowAdd(null); setForm({ name: "", version: "", url: "", notes: "" }); setUploadedFileUrl(null); }} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors">
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowAdd(mfr.id)}
                      className="flex items-center gap-1.5 text-xs text-primary font-semibold hover:text-primary/80 pt-1"
                    >
                      <Plus size={14} /> Adicionar manual
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        );
      })}

      {isAdmin && onAddManufacturer && (
        <button
          onClick={onAddManufacturer}
          className="flex items-center gap-1.5 text-xs text-primary font-semibold hover:text-primary/80"
        >
          <Plus size={14} /> Adicionar fabricante
        </button>
      )}

      {manufacturers.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <BookOpen size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">Nenhum fabricante cadastrado</p>
        </div>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir manual</AlertDialogTitle>
            <AlertDialogDescription>Tem certeza que deseja excluir este manual permanentemente?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleDelete}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </div>
  );
}
