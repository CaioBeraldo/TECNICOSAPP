import { useState, useEffect, useCallback, useRef } from "react";
import DocumentViewer from "@/components/DocumentViewer";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { useProfileNames } from "@/hooks/useProfileNames";
import { Plus, ChevronDown, ChevronUp, Trash2, FileCheck, Upload, FileText, Loader2, Eye, X, Printer, Palette, Circle, User } from "lucide-react";
import { downloadAndCache } from "@/lib/offlineFileCache";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface PrintTest {
  id: string;
  category: string;
  name: string;
  file_path: string;
  notes: string;
  created_by: string | null;
  created_at?: string;
}

const CATEGORIES = [
  { id: "color", label: "Color", icon: <Palette size={16} /> },
  { id: "mono", label: "Mono", icon: <Circle size={16} /> },
];

export default function PrintTestsPanel() {
  const { user } = useAuth();
  const isAdmin = useAdmin();
  const [tests, setTests] = useState<PrintTest[]>([]);
  const profileNames = useProfileNames(tests.map(t => t.created_by));
  const [expandedCat, setExpandedCat] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", notes: "" });
  const [uploading, setUploading] = useState(false);
  const [uploadedFilePath, setUploadedFilePath] = useState<string | null>(null);
  const [viewerPath, setViewerPath] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchTests = useCallback(async () => {
    const { data } = await supabase.from("print_tests").select("*").order("name");
    if (data) setTests(data as PrintTest[]);
  }, []);

  useEffect(() => { fetchTests(); }, [fetchTests]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    const maxSize = 100 * 1024 * 1024;
    if (file.size > maxSize) { toast.error("Arquivo muito grande. Máximo: 100MB."); return; }
    setUploading(true);
    const ext = file.name.split(".").pop()?.toLowerCase();
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("print-tests").upload(path, file);
    if (error) { toast.error("Erro ao fazer upload: " + error.message); setUploading(false); return; }
    setUploadedFilePath(path);
    toast.success("Arquivo enviado!");
    setUploading(false);
  };

  const handleAdd = async () => {
    if (!user || !showAdd || !form.name.trim() || !uploadedFilePath) {
      toast.error("Preencha o nome e envie um arquivo.");
      return;
    }
    const { error } = await supabase.from("print_tests").insert({
      category: showAdd,
      name: form.name.trim(),
      file_path: uploadedFilePath,
      notes: form.notes.trim(),
      created_by: user.id,
    } as any);
    if (error) { toast.error("Erro ao adicionar: " + error.message); return; }
    toast.success("Teste de impressão adicionado!");
    setForm({ name: "", notes: "" });
    setUploadedFilePath(null);
    setShowAdd(null);
    fetchTests();
  };

  const handleDelete = async () => {
    if (!deleteId || !user) return;
    const test = tests.find(t => t.id === deleteId);
    if (test?.file_path) {
      await supabase.storage.from("print-tests").remove([test.file_path]);
    }
    const { error } = await supabase.from("print_tests").delete().eq("id", deleteId);
    if (error) { toast.error("Erro ao excluir."); return; }
    toast.success("Teste excluído.");
    setDeleteId(null);
    fetchTests();
  };

  const openViewer = (filePath: string) => {
    setViewerPath(filePath);
  };

  const handlePrint = async () => {
    if (!viewerPath) return;
    try {
      const blob = await downloadAndCache(
        supabase, "print-tests", viewerPath,
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/file-proxy`,
        import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        (await supabase.auth.getSession()).data.session?.access_token || undefined
      );
      const blobUrl = URL.createObjectURL(blob);
      const ext = viewerPath.split(".").pop()?.toLowerCase() || "";
      const imageExts = ["jpg", "jpeg", "png", "gif", "bmp", "webp"];
      if (imageExts.includes(ext)) {
        const w = window.open("", "_blank");
        if (w) {
          w.document.write(`<html><body style="margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh"><img src="${blobUrl}" style="max-width:100%;max-height:100vh" onload="window.print();window.close()"/></body></html>`);
          w.document.close();
        }
      } else {
        window.open(blobUrl, "_blank");
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao gerar link para impressão.");
    }
  };

  return (
    <div className="space-y-3 pb-6 animate-fade-in">
      <p className="text-xs text-muted-foreground">
        {tests.length} teste{tests.length !== 1 ? "s" : ""} cadastrado{tests.length !== 1 ? "s" : ""}
      </p>

      {CATEGORIES.map(cat => {
        const catTests = tests.filter(t => t.category === cat.id);
        const expanded = expandedCat === cat.id;

        return (
          <div key={cat.id} className="rounded-lg border-2 border-border bg-card overflow-hidden">
            <button
              onClick={() => setExpandedCat(expanded ? null : cat.id)}
              className="w-full px-4 py-3 flex items-center gap-3 text-left"
            >
              <span className="text-primary shrink-0">{cat.icon}</span>
              <span className="flex-1 font-semibold text-sm text-card-foreground">{cat.label}</span>
              <span className="text-xs text-muted-foreground mr-2">{catTests.length}</span>
              {expanded ? <ChevronUp size={18} className="text-muted-foreground" /> : <ChevronDown size={18} className="text-muted-foreground" />}
            </button>

            {expanded && (
              <div className="px-4 pb-4 pt-1 space-y-2 border-t border-border animate-slide-up">
                {catTests.length === 0 && (
                  <p className="text-xs text-muted-foreground py-2">Nenhum teste cadastrado.</p>
                )}
                {catTests.map(t => (
                  <div key={t.id} className="flex items-start gap-2 bg-muted/30 rounded-md p-2.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-card-foreground truncate">{t.name}</p>
                      {t.notes && <p className="text-xs text-muted-foreground mt-0.5">{t.notes}</p>}
                      {t.file_path && (
                        <button
                          onClick={() => openViewer(t.file_path)}
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1 bg-transparent border-none cursor-pointer"
                        >
                          <Eye size={12} /> Visualizar / Imprimir
                        </button>
                      )}
                      <p className="flex items-center gap-1 text-[10px] text-muted-foreground mt-1.5">
                        <User size={10} />
                        <span>Técnico: <strong className="text-card-foreground">{(t.created_by && profileNames[t.created_by]) || "—"}</strong></span>
                        {t.created_at && <span>· {new Date(t.created_at).toLocaleDateString("pt-BR")}</span>}
                      </p>
                    </div>
                    {isAdmin && (
                      <button onClick={() => setDeleteId(t.id)} className="text-destructive hover:text-destructive/80 p-1">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}

                {isAdmin && (
                  showAdd === cat.id ? (
                    <div className="space-y-2 pt-2 border-t border-border">
                      <input
                        value={form.name}
                        onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                        placeholder="Nome do teste *"
                        className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
                      />
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.gif,.bmp,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt"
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
                        ) : uploadedFilePath ? (
                          <><FileText size={16} className="text-primary" /> <span className="text-primary font-medium">Arquivo enviado ✓</span></>
                        ) : (
                          <><Upload size={16} /> Enviar arquivo (PDF, Imagem, DOC, etc.) *</>
                        )}
                      </button>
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
                        <button onClick={() => { setShowAdd(null); setForm({ name: "", notes: "" }); setUploadedFilePath(null); }} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors">
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowAdd(cat.id)}
                      className="flex items-center gap-1.5 text-xs text-primary font-semibold hover:text-primary/80 pt-1"
                    >
                      <Plus size={14} /> Adicionar teste
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        );
      })}

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir teste</AlertDialogTitle>
            <AlertDialogDescription>Tem certeza que deseja excluir este teste de impressão permanentemente?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleDelete}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {viewerPath && (
        <div className="fixed inset-0 z-50 bg-black/80 flex flex-col" onContextMenu={e => e.preventDefault()}>
          <div className="flex items-center justify-between px-4 py-2 bg-card border-b border-border">
            <span className="text-sm font-semibold text-card-foreground">Teste de Impressão</span>
            <div className="flex items-center gap-2">
              <button onClick={() => setViewerPath(null)} className="text-muted-foreground hover:text-foreground p-1">
                <X size={20} />
              </button>
            </div>
          </div>
          <DocumentViewer bucket="print-tests" path={viewerPath} title="Teste de impressão" />
        </div>
      )}
    </div>
  );
}
