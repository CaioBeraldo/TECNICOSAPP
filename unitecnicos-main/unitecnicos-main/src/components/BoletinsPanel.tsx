import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { useProfileNames } from "@/hooks/useProfileNames";
import { Plus, Trash2, Upload, FileText, Loader2, ExternalLink, FileBarChart2, X, User } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Boletim {
  id: string;
  manufacturer: string;
  model: string;
  title: string;
  notes: string | null;
  file_url: string;
  file_name: string | null;
  created_by: string | null;
  created_by_name: string | null;
  created_at: string;
}

export default function BoletinsPanel() {
  const { user } = useAuth();
  const isAdmin = useAdmin();
  const [boletins, setBoletins] = useState<Boletim[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ manufacturer: "", model: "", title: "", notes: "" });
  const [uploading, setUploading] = useState(false);
  const [uploadedPath, setUploadedPath] = useState<string | null>(null);
  const [uploadedName, setUploadedName] = useState<string | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileNames = useProfileNames(boletins.map(b => b.created_by));

  const fetchBoletins = useCallback(async () => {
    const { data } = await supabase.from("boletins").select("*").order("created_at", { ascending: false });
    if (data) setBoletins(data as Boletim[]);
  }, []);

  useEffect(() => { fetchBoletins(); }, [fetchBoletins]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 100 * 1024 * 1024) {
      toast.error("Arquivo muito grande. Máximo: 100MB.");
      return;
    }
    setUploading(true);
    const ext = file.name.split(".").pop();
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("boletins").upload(path, file);
    if (error) {
      toast.error("Erro ao enviar: " + error.message);
      setUploading(false);
      return;
    }
    setUploadedPath(path);
    setUploadedName(file.name);
    toast.success("Arquivo enviado!");
    setUploading(false);
  };

  const resetForm = () => {
    setForm({ manufacturer: "", model: "", title: "", notes: "" });
    setUploadedPath(null);
    setUploadedName(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleAdd = async () => {
    if (!user || !form.manufacturer.trim() || !form.model.trim() || !form.title.trim() || !uploadedPath) {
      toast.error("Preencha fabricante, modelo, título e envie o arquivo.");
      return;
    }
    const { data: profile } = await supabase.from("profiles").select("full_name, email").eq("id", user.id).maybeSingle();
    const techName = profile?.full_name || profile?.email || user.email || "Técnico";

    const { error } = await supabase.from("boletins").insert({
      manufacturer: form.manufacturer.trim(),
      model: form.model.trim(),
      title: form.title.trim(),
      notes: form.notes.trim() || null,
      file_url: uploadedPath,
      file_name: uploadedName,
      created_by: user.id,
      created_by_name: techName,
    });
    if (error) {
      toast.error("Erro ao salvar: " + error.message);
      return;
    }
    toast.success("Boletim adicionado!");
    resetForm();
    setShowAdd(false);
    fetchBoletins();
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const b = boletins.find(x => x.id === deleteId);
    const { error } = await supabase.from("boletins").delete().eq("id", deleteId);
    if (error) {
      toast.error("Erro ao excluir.");
      return;
    }
    if (b?.file_url) await supabase.storage.from("boletins").remove([b.file_url]);
    toast.success("Boletim excluído.");
    setDeleteId(null);
    fetchBoletins();
  };

  const openBoletim = async (b: Boletim) => {
    setOpening(b.id);
    const { data, error } = await supabase.storage.from("boletins").createSignedUrl(b.file_url, 60 * 60);
    setOpening(null);
    if (error || !data?.signedUrl) {
      toast.error("Erro ao abrir arquivo.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  const fmtDate = (s: string) => new Date(s).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

  return (
    <div className="space-y-3 pb-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {boletins.length} boletim{boletins.length !== 1 ? "s" : ""}
        </p>
        {!showAdd && (
          <button
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-1.5 text-xs text-primary font-semibold hover:text-primary/80"
          >
            <Plus size={14} /> Novo boletim
          </button>
        )}
      </div>

      {showAdd && (
        <div className="rounded-lg border-2 border-border bg-card p-3 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Novo Boletim</h3>
            <button onClick={() => { setShowAdd(false); resetForm(); }} className="text-muted-foreground hover:text-foreground">
              <X size={16} />
            </button>
          </div>
          <input
            value={form.manufacturer}
            onChange={e => setForm(f => ({ ...f, manufacturer: e.target.value }))}
            placeholder="Fabricante *"
            className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
          />
          <input
            value={form.model}
            onChange={e => setForm(f => ({ ...f, model: e.target.value }))}
            placeholder="Modelo *"
            className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
          />
          <input
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            placeholder="Título do Boletim *"
            className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
          />
          <textarea
            value={form.notes}
            onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
            placeholder="Observação"
            rows={3}
            className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm resize-none focus:outline-none focus:border-primary"
          />
          <input
            ref={fileInputRef}
            type="file"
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
            ) : uploadedPath ? (
              <><FileText size={16} className="text-primary" /> <span className="text-primary font-medium truncate">{uploadedName} ✓</span></>
            ) : (
              <><Upload size={16} /> Enviar arquivo *</>
            )}
          </button>
          <div className="flex gap-2">
            <button onClick={handleAdd} className="flex-1 bg-primary text-primary-foreground rounded-lg py-2 text-sm font-semibold hover:bg-primary/90">
              Salvar
            </button>
            <button onClick={() => { setShowAdd(false); resetForm(); }} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted">
              Cancelar
            </button>
          </div>
        </div>
      )}

      {boletins.length === 0 && !showAdd && (
        <div className="text-center py-12 text-muted-foreground">
          <FileBarChart2 size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">Nenhum boletim cadastrado</p>
        </div>
      )}

      {boletins.map(b => (
        <div key={b.id} className="rounded-lg border-2 border-border bg-card p-3">
          <div className="flex items-start gap-2">
            <FileBarChart2 size={18} className="text-primary shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-card-foreground">{b.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {b.manufacturer} • {b.model}
              </p>
              {b.notes && <p className="text-xs text-card-foreground mt-1.5 whitespace-pre-wrap">{b.notes}</p>}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <User size={10} />
                  Técnico: <strong className="text-card-foreground">{(b.created_by && profileNames[b.created_by]) || b.created_by_name || "—"}</strong>
                </span>
                <span>Registro: <strong className="text-card-foreground">{fmtDate(b.created_at)}</strong></span>
              </div>
              <button
                onClick={() => openBoletim(b)}
                disabled={opening === b.id}
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-2 disabled:opacity-50"
              >
                {opening === b.id ? <Loader2 size={12} className="animate-spin" /> : <ExternalLink size={12} />}
                Abrir boletim em nova aba
              </button>
            </div>
            {(isAdmin || b.created_by === user?.id) && (
              <button onClick={() => setDeleteId(b.id)} className="text-destructive hover:text-destructive/80 p-1">
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>
      ))}

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir boletim</AlertDialogTitle>
            <AlertDialogDescription>Tem certeza que deseja excluir este boletim permanentemente?</AlertDialogDescription>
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
