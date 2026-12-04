import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Manufacturer } from "@/data/printers";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { useProfileNames } from "@/hooks/useProfileNames";
import { Plus, ChevronDown, ChevronUp, Trash2, RotateCcw, Search, Upload, FileText, Loader2, Download, WifiOff, User } from "lucide-react";
import { downloadAndCache } from "@/lib/offlineFileCache";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Reset {
  id: string;
  manufacturer_id: string;
  model_name: string;
  reset_type: string;
  instructions: string;
  notes: string;
  file_url: string;
  created_by: string | null;
  created_at?: string;
}

interface Props {
  manufacturers: Manufacturer[];
  onAddManufacturer?: () => void;
}

const RESET_TYPES = [
  "Caixa de Manutenção",
  "Contador de Páginas",
  "Almofada de Tinta (Waste Ink Pad)",
  "Fusão / Fusor",
  "Kit de Manutenção",
  "Cilindro / Drum",
  "Outro",
];

export default function ResetsPanel({ manufacturers, onAddManufacturer }: Props) {
  const { user } = useAuth();
  const isAdmin = useAdmin();
  const [resets, setResets] = useState<Reset[]>([]);
  const profileNames = useProfileNames(resets.map(r => r.created_by));
  const [expandedMfr, setExpandedMfr] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ model_name: "", reset_type: RESET_TYPES[0], instructions: "", notes: "" });
  const [uploading, setUploading] = useState(false);
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchResets = useCallback(async () => {
    const { data } = await supabase.from("resets").select("*").order("model_name");
    if (data) setResets(data as Reset[]);
  }, []);

  useEffect(() => {
    fetchResets();
  }, [fetchResets]);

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

    const { error } = await supabase.storage.from("resets").upload(path, file);
    if (error) {
      toast.error("Erro ao fazer upload: " + error.message);
      setUploading(false);
      return;
    }

    setUploadedFileUrl(path);
    toast.success("Arquivo enviado!");
    setUploading(false);
  };

  const handleAdd = async () => {
    if (!user || !showAdd || !form.model_name.trim() || !form.instructions.trim()) {
      toast.error("Preencha o modelo e as instruções do reset.");
      return;
    }
    const { error } = await supabase.from("resets").insert({
      manufacturer_id: showAdd,
      model_name: form.model_name.trim(),
      reset_type: form.reset_type,
      instructions: form.instructions.trim(),
      notes: form.notes.trim(),
      file_url: uploadedFileUrl || "",
      created_by: user.id,
    });
    if (error) {
      toast.error("Erro ao adicionar reset: " + error.message);
      return;
    }
    toast.success("Reset adicionado!");
    setForm({ model_name: "", reset_type: RESET_TYPES[0], instructions: "", notes: "" });
    setUploadedFileUrl(null);
    setShowAdd(null);
    fetchResets();
  };

  const handleDelete = async () => {
    if (!deleteId || !user) return;
    const { error } = await supabase.from("resets").delete().eq("id", deleteId);
    if (error) {
      toast.error("Erro ao excluir reset.");
      return;
    }
    toast.success("Reset excluído.");
    setDeleteId(null);
    fetchResets();
  };

  const ALLOWED_MANUFACTURERS = ["epson", "canon"];

  const filteredManufacturers = manufacturers
    .filter(mfr => ALLOWED_MANUFACTURERS.includes(mfr.name.toLowerCase()))
    .filter(mfr => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      const mfrResets = resets.filter(r => r.manufacturer_id === mfr.id);
      return (
        mfr.name.toLowerCase().includes(q) ||
        mfrResets.some(r => r.model_name.toLowerCase().includes(q) || r.reset_type.toLowerCase().includes(q))
      );
    });

  const resetForm = () => {
    setShowAdd(null);
    setForm({ model_name: "", reset_type: RESET_TYPES[0], instructions: "", notes: "" });
    setUploadedFileUrl(null);
  };

  return (
    <div className="space-y-3 pb-6 animate-fade-in">
      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Buscar por modelo ou tipo de reset..."
          className="w-full rounded-xl border-2 border-border bg-card pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-primary transition-colors"
        />
      </div>

      <p className="text-xs text-muted-foreground">
        {resets.length} reset{resets.length !== 1 ? "s" : ""} cadastrado{resets.length !== 1 ? "s" : ""}
      </p>

      {filteredManufacturers.map(mfr => {
        const mfrResets = resets.filter(r => {
          if (r.manufacturer_id !== mfr.id) return false;
          if (!search.trim()) return true;
          const q = search.toLowerCase();
          return r.model_name.toLowerCase().includes(q) || r.reset_type.toLowerCase().includes(q) || mfr.name.toLowerCase().includes(q);
        });
        const allMfrResets = resets.filter(r => r.manufacturer_id === mfr.id);
        const expanded = expandedMfr === mfr.id;

        return (
          <div key={mfr.id} className="rounded-xl border-2 border-border bg-card overflow-hidden shadow-sm">
            <button
              onClick={() => setExpandedMfr(expanded ? null : mfr.id)}
              className="w-full px-4 py-3.5 flex items-center gap-3 text-left active:bg-muted/50 transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <RotateCcw size={16} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <span className="font-semibold text-sm text-card-foreground block">{mfr.name}</span>
                <span className="text-xs text-muted-foreground">{allMfrResets.length} reset{allMfrResets.length !== 1 ? "s" : ""}</span>
              </div>
              {expanded ? <ChevronUp size={18} className="text-muted-foreground" /> : <ChevronDown size={18} className="text-muted-foreground" />}
            </button>

            {expanded && (
              <div className="px-4 pb-4 pt-1 space-y-2.5 border-t border-border animate-slide-up">
                {(search.trim() ? mfrResets : allMfrResets).length === 0 && (
                  <p className="text-xs text-muted-foreground py-3 text-center">Nenhum reset cadastrado para este fabricante.</p>
                )}

                {(search.trim() ? mfrResets : allMfrResets).map(r => (
                  <div key={r.id} className="bg-muted/30 rounded-lg p-3 space-y-1.5">
                    <div className="flex items-start gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-card-foreground">{r.model_name}</p>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary/10 text-primary">
                          {r.reset_type}
                        </span>
                      </div>
                      {isAdmin && (
                        <button onClick={() => setDeleteId(r.id)} className="text-destructive hover:text-destructive/80 p-1 shrink-0">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <div className="bg-card rounded-md p-2.5 border border-border">
                      <p className="text-xs font-semibold text-muted-foreground mb-1">Instruções:</p>
                      <p className="text-xs text-card-foreground whitespace-pre-wrap leading-relaxed">{r.instructions}</p>
                    </div>
                    {r.file_url && (
                      <button
                        onClick={async () => {
                          try {
                            let storagePath = r.file_url;
                            const publicPrefix = "/storage/v1/object/public/resets/";
                            const idx = r.file_url.indexOf(publicPrefix);
                            if (idx !== -1) {
                              storagePath = r.file_url.slice(idx + publicPrefix.length);
                            }
                            const blob = await downloadAndCache(
                              supabase, "resets", storagePath,
                              `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/file-proxy`,
                              import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
                              (await supabase.auth.getSession()).data.session?.access_token || undefined
                            );
                            const blobUrl = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = blobUrl;
                            a.download = storagePath.split("/").pop() || "arquivo";
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            URL.revokeObjectURL(blobUrl);
                          } catch (err: any) {
                            toast.error(err.message || "Erro ao baixar arquivo");
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline bg-transparent border-none cursor-pointer"
                      >
                        {navigator.onLine ? <Download size={12} /> : <WifiOff size={12} />} Baixar arquivo
                      </button>
                    )}
                    {r.notes && (
                      <p className="text-xs text-muted-foreground italic">📝 {r.notes}</p>
                    )}
                    <p className="flex items-center gap-1 text-[10px] text-muted-foreground pt-1">
                      <User size={10} />
                      <span>Técnico: <strong className="text-card-foreground">{(r.created_by && profileNames[r.created_by]) || "—"}</strong></span>
                      {r.created_at && <span>· {new Date(r.created_at).toLocaleDateString("pt-BR")}</span>}
                    </p>
                  </div>
                ))}

                {showAdd === mfr.id ? (
                  <div className="space-y-2.5 pt-3 border-t border-border">
                    <input
                      value={form.model_name}
                      onChange={e => setForm(f => ({ ...f, model_name: e.target.value }))}
                      placeholder="Modelo da impressora *"
                      className="w-full rounded-lg border-2 border-border bg-card px-3 py-2.5 text-sm focus:outline-none focus:border-primary transition-colors"
                    />
                    <select
                      value={form.reset_type}
                      onChange={e => setForm(f => ({ ...f, reset_type: e.target.value }))}
                      className="w-full rounded-lg border-2 border-border bg-card px-3 py-2.5 text-sm focus:outline-none focus:border-primary transition-colors"
                    >
                      {RESET_TYPES.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    <textarea
                      value={form.instructions}
                      onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))}
                      placeholder="Instruções passo a passo do reset *"
                      rows={4}
                      className="w-full rounded-lg border-2 border-border bg-card px-3 py-2.5 text-sm resize-none focus:outline-none focus:border-primary transition-colors"
                    />
                    {/* File upload */}
                    <div className="space-y-1">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.zip,.rar,.txt,.exe,.img,.iso"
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
                          <><Upload size={16} /> Enviar arquivo (PDF, EXE, etc.)</>
                        )}
                      </button>
                    </div>
                    <textarea
                      value={form.notes}
                      onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                      placeholder="Observações (opcional)"
                      rows={2}
                      className="w-full rounded-lg border-2 border-border bg-card px-3 py-2.5 text-sm resize-none focus:outline-none focus:border-primary transition-colors"
                    />
                    <div className="flex gap-2">
                      <button onClick={handleAdd} className="flex-1 bg-primary text-primary-foreground rounded-lg py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors">
                        Salvar Reset
                      </button>
                      <button
                        onClick={resetForm}
                        className="px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAdd(mfr.id)}
                    className="flex items-center gap-1.5 text-xs text-primary font-semibold hover:text-primary/80 pt-1"
                  >
                    <Plus size={14} /> Adicionar reset
                  </button>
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

      {filteredManufacturers.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <RotateCcw size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">Nenhum resultado encontrado</p>
        </div>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir reset</AlertDialogTitle>
            <AlertDialogDescription>Tem certeza que deseja excluir este reset permanentemente?</AlertDialogDescription>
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
