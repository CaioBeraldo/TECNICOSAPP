import { useState, useRef, useEffect, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import DocumentViewer from "@/components/DocumentViewer";
import { Send, User, Loader2, Image as ImageIcon, FileText, ChevronDown, ChevronUp, X, Eye, Zap, Activity } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Msg = { role: "user" | "assistant"; content: string };

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;

interface Attachment {
  type: "photo" | "pdf";
  url: string;
  label: string;
}

// Animated JARVIS icon
function JarvisIcon({ animate = false }: { animate?: boolean }) {
  return (
    <div className={`relative w-8 h-8 rounded-full flex items-center justify-center ${animate ? "jarvis-pulse" : ""}`}
      style={{
        background: "linear-gradient(135deg, hsl(var(--jarvis-core)) / 0.2, hsl(var(--jarvis-glow)) / 0.1)",
        border: "1px solid hsl(var(--jarvis-core) / 0.4)",
        boxShadow: animate ? "0 0 12px hsl(var(--jarvis-core) / 0.5)" : "0 0 6px hsl(var(--jarvis-core) / 0.2)",
      }}
    >
      <Zap size={14} className="text-[hsl(var(--jarvis-core))]" />
      {animate && (
        <span className="absolute inset-0 rounded-full animate-ping opacity-20"
          style={{ background: "hsl(var(--jarvis-core))" }} />
      )}
    </div>
  );
}

// Status bar component
function StatusBar({ isLoading, messageCount }: { isLoading: boolean; messageCount: number }) {
  return (
    <div className="flex items-center gap-3 px-3 py-1.5 text-[10px] font-mono uppercase tracking-widest"
      style={{
        color: "hsl(var(--jarvis-core))",
        borderBottom: "1px solid hsl(var(--jarvis-core) / 0.15)",
        background: "hsl(var(--jarvis-core) / 0.03)",
      }}
    >
      <Activity size={10} className={isLoading ? "animate-pulse" : "opacity-50"} />
      <span>{isLoading ? "Processando..." : "Online"}</span>
      <span className="ml-auto opacity-50">{messageCount} msg</span>
    </div>
  );
}

export default function AIChatPanel() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [showAttachments, setShowAttachments] = useState(false);
  const [viewerFile, setViewerFile] = useState<{ bucket?: string; path?: string; url?: string } | null>(null);
  const [viewerType, setViewerType] = useState<"photo" | "pdf">("photo");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const loadAttachments = useCallback(async () => {
    const items: Attachment[] = [];
    const { data: records } = await supabase
      .from("service_records")
      .select("manufacturer_name, model_name, photos")
      .not("photos", "is", null)
      .order("date", { ascending: false })
      .limit(50);

    if (records) {
      for (const r of records) {
        const photos = r.photos as string[] | null;
        if (photos?.length) {
          photos.forEach((url, i) => {
            items.push({
              type: "photo", url,
              label: `${r.manufacturer_name} ${r.model_name}${photos.length > 1 ? ` (${i + 1})` : ""}`,
            });
          });
        }
      }
    }

    const { data: manuals } = await supabase.from("manuals").select("name, url").order("name");
    if (manuals) {
      for (const m of manuals) {
        if (m.url) items.push({ type: "pdf", url: m.url, label: m.name });
      }
    }
    setAttachments(items);
  }, []);

  useEffect(() => { loadAttachments(); }, [loadAttachments]);

  const openViewer = (att: Attachment) => {
    setViewerType(att.type);
    const isPath = !att.url.startsWith("http");
    if (att.type === "pdf" && isPath) {
      setViewerFile({ bucket: "manuals", path: att.url });
    } else {
      setViewerFile({ url: att.url });
    }
  };

  const send = async () => {
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    const userMsg: Msg = { role: "user", content: text };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);
    let assistantSoFar = "";

    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: [...messages, userMsg] }),
      });

      if (!resp.ok || !resp.body) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.error || "Erro na comunicação com a IA");
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });
        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              assistantSoFar += content;
              setMessages(prev => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant") {
                  return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantSoFar } : m);
                }
                return [...prev, { role: "assistant", content: assistantSoFar }];
              });
            }
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }
    } catch (e: any) {
      setMessages(prev => [...prev, { role: "assistant", content: `⚠️ Erro no sistema: ${e.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  const photos = attachments.filter(a => a.type === "photo");
  const pdfs = attachments.filter(a => a.type === "pdf");

  return (
    <div className="flex flex-col h-[calc(100vh-180px)] jarvis-container rounded-xl overflow-hidden">
      {/* JARVIS Header */}
      <div className="flex items-center gap-3 px-4 py-3"
        style={{
          background: "linear-gradient(180deg, hsl(var(--jarvis-core) / 0.08), transparent)",
          borderBottom: "1px solid hsl(var(--jarvis-core) / 0.2)",
        }}
      >
        <JarvisIcon animate={isLoading} />
        <div>
          <h3 className="text-sm font-bold font-mono tracking-wider" style={{ color: "hsl(var(--jarvis-core))" }}>
           UNITECH AI
          </h3>
          <p className="text-[10px] font-mono opacity-60 text-muted-foreground">
            Sistema de Diagnóstico Técnico Avançado
          </p>
        </div>
      </div>

      <StatusBar isLoading={isLoading} messageCount={messages.length} />

      {/* Quick access bar */}
      {attachments.length > 0 && (
        <div className="px-3 pt-2">
          <button
            onClick={() => setShowAttachments(!showAttachments)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-mono tracking-wide transition-colors"
            style={{
              background: "hsl(var(--jarvis-core) / 0.05)",
              border: "1px solid hsl(var(--jarvis-core) / 0.15)",
              color: "hsl(var(--jarvis-core))",
            }}
          >
            <span className="flex items-center gap-2">
              <Eye size={12} />
              ARQUIVOS: {photos.length} fotos · {pdfs.length} docs
            </span>
            {showAttachments ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {showAttachments && (
            <div className="mt-1 rounded-lg p-3 space-y-3 max-h-60 overflow-y-auto animate-fade-in"
              style={{
                background: "hsl(var(--jarvis-core) / 0.03)",
                border: "1px solid hsl(var(--jarvis-core) / 0.1)",
              }}
            >
              {photos.length > 0 && (
                <div>
                  <p className="text-[10px] uppercase tracking-widest font-mono font-bold mb-1.5 flex items-center gap-1"
                    style={{ color: "hsl(var(--jarvis-core) / 0.7)" }}>
                    <ImageIcon size={10} /> Registros Visuais
                  </p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {photos.slice(0, 20).map((att, i) => (
                      <button key={i} onClick={() => openViewer(att)}
                        className="aspect-square rounded-md overflow-hidden transition-all hover:scale-105"
                        style={{ border: "1px solid hsl(var(--jarvis-core) / 0.2)" }}
                        title={att.label}>
                        <img src={att.url} alt={att.label} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {pdfs.length > 0 && (
                <div>
                  <p className="text-[10px] uppercase tracking-widest font-mono font-bold mb-1.5 flex items-center gap-1"
                    style={{ color: "hsl(var(--jarvis-core) / 0.7)" }}>
                    <FileText size={10} /> Documentação Técnica
                  </p>
                  <div className="space-y-1">
                    {pdfs.map((att, i) => (
                      <button key={i} onClick={() => openViewer(att)}
                        className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-xs text-left transition-colors hover:bg-[hsl(var(--jarvis-core)/0.08)]">
                        <FileText size={12} style={{ color: "hsl(var(--jarvis-core))" }} className="shrink-0" />
                        <span className="truncate text-card-foreground">{att.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-3 px-3 pb-4 pt-3">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <div className="mx-auto mb-4 w-16 h-16 rounded-full flex items-center justify-center jarvis-idle-glow">
              <Zap size={28} style={{ color: "hsl(var(--jarvis-core))" }} />
            </div>
            <p className="text-sm font-mono tracking-wide" style={{ color: "hsl(var(--jarvis-core))" }}>
              UNITECH AI — À sua disposição.
            </p>
            <p className="text-xs text-muted-foreground mt-1 font-mono">
              Diagnósticos · Soluções · Histórico de Manutenção
            </p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            {msg.role === "assistant" && <JarvisIcon />}
            <div className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm ${
              msg.role === "user"
                ? "jarvis-user-msg text-primary-foreground"
                : "jarvis-assistant-msg"
            }`}>
              {msg.role === "assistant" ? (
                <div className="prose prose-sm prose-invert max-w-none jarvis-prose">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              ) : (
                <span className="whitespace-pre-wrap">{msg.content}</span>
              )}
            </div>
            {msg.role === "user" && (
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                <User size={14} className="text-muted-foreground" />
              </div>
            )}
          </div>
        ))}

        {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
          <div className="flex gap-2">
            <JarvisIcon animate />
            <div className="jarvis-assistant-msg rounded-xl px-3.5 py-2.5 text-sm font-mono flex items-center gap-2">
              <Loader2 size={14} className="animate-spin" style={{ color: "hsl(var(--jarvis-core))" }} />
              <span style={{ color: "hsl(var(--jarvis-core) / 0.8)" }}>Analisando...</span>
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="flex gap-2 px-3 py-3"
        style={{ borderTop: "1px solid hsl(var(--jarvis-core) / 0.15)" }}>
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && !e.shiftKey && send()}
          placeholder="Descreva o problema técnico..."
          className="flex-1 rounded-lg px-4 py-3 text-sm font-mono placeholder:opacity-40 focus:outline-none transition-all jarvis-input"
        />
        <button
          onClick={send}
          disabled={isLoading || !input.trim()}
          className="rounded-lg p-3 disabled:opacity-30 transition-all jarvis-send-btn"
        >
          <Send size={18} />
        </button>
      </div>

      {/* Viewer modal */}
      {viewerFile && (
        <div className="fixed inset-0 z-50 bg-black/90 flex flex-col" onContextMenu={e => e.preventDefault()}>
          <div className="flex items-center justify-between px-4 py-2 bg-card border-b border-border">
            <span className="text-sm font-semibold text-card-foreground font-mono">
              {viewerType === "photo" ? "Registro Visual" : "Documentação Técnica"}
            </span>
            <button onClick={() => setViewerFile(null)} className="text-muted-foreground hover:text-foreground p-1">
              <X size={20} />
            </button>
          </div>
          <DocumentViewer bucket={viewerFile.bucket} path={viewerFile.path} url={viewerFile.url} title={viewerType === "photo" ? "Foto" : "PDF"} />
        </div>
      )}
    </div>
  );
}
