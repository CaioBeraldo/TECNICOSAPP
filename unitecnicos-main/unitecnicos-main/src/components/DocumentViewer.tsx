import { useState, useEffect, useMemo } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import PdfViewer from "@/components/viewers/PdfViewer";
import { cacheFile, getCachedFile } from "@/lib/offlineFileCache";

interface Props {
  url?: string;
  bucket?: string;
  path?: string;
  title?: string;
  protected?: boolean;
}

const extractStorageRefFromUrl = (rawUrl: string): { bucket: string; path: string } | null => {
  try {
    const parsed = new URL(rawUrl);
    const marker = "/storage/v1/object/";
    const markerIndex = parsed.pathname.indexOf(marker);

    if (markerIndex === -1) return null;

    const rest = parsed.pathname.slice(markerIndex + marker.length);
    const parts = rest.split("/").filter(Boolean);

    if (parts.length < 3) return null;

    const accessType = parts[0];
    if (!["public", "authenticated", "sign"].includes(accessType)) return null;

    const bucket = parts[1];
    const path = decodeURIComponent(parts.slice(2).join("/"));

    if (!bucket || !path) return null;

    return { bucket, path };
  } catch {
    return null;
  }
};

/**
 * Universal document viewer using blob URLs via edge function proxy.
 * Supports: PDF (native browser viewer), images, Office docs (MS viewer fallback).
 * 
 * Usage:
 *  - For storage files: <DocumentViewer bucket="manuals" path="user/file.pdf" />
 *  - For direct URLs: <DocumentViewer url="https://..." />
 */
export default function DocumentViewer({ url, bucket, path, title = "Documento", protected: isProtected = false }: Props) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const storageRef = useMemo(() => {
    if (bucket && path) return { bucket, path };
    if (!url) return null;
    return extractStorageRefFromUrl(url);
  }, [bucket, path, url]);

  const storageBucket = storageRef?.bucket;
  const storagePath = storageRef?.path;
  const directUrl = storageRef ? undefined : url;

  const ext = (storagePath || directUrl || "").split("?")[0].split(".").pop()?.toLowerCase() || "";
  const imageExts = ["jpg", "jpeg", "png", "gif", "bmp", "webp"];
  const isImage = imageExts.includes(ext);
  const isPdf = ext === "pdf";
  const isOffice = ["doc", "docx", "xls", "xlsx", "ppt", "pptx"].includes(ext);

  useEffect(() => {
    let revoke: string | null = null;

    const loadFile = async () => {
      setLoading(true);
      setError(null);

      try {
        if (storageBucket && storagePath) {
          // Try network first
          let blob: Blob | null = null;
          
          if (navigator.onLine) {
            const shouldTrySignedUrl = !isPdf;

            if (shouldTrySignedUrl) {
              const { data: signedData, error: signedError } = await supabase.storage
                .from(storageBucket)
                .createSignedUrl(storagePath, 60 * 60);

              if (!signedError && signedData?.signedUrl) {
                try {
                  const res = await fetch(signedData.signedUrl);
                  if (res.ok) {
                    blob = await res.blob();
                    await cacheFile(storageBucket, storagePath, blob);
                    if (isProtected) {
                      // Protected: use blob URL to prevent direct download via signed URL
                      const objectUrl = URL.createObjectURL(blob);
                      revoke = objectUrl;
                      setBlobUrl(objectUrl);
                    } else {
                      setBlobUrl(signedData.signedUrl);
                    }
                    return;
                  }
                } catch { /* fall through to proxy */ }
              }
            }

            // Proxy edge function
            const session = await supabase.auth.getSession();
            const accessToken = session.data.session?.access_token;

            const response = await fetch(
              `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/file-proxy`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "apikey": import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
                  ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
                },
                body: JSON.stringify({ bucket: storageBucket, path: storagePath }),
              }
            );

            if (response.ok) {
              const rawBlob = await response.blob();
              const responseType = response.headers.get("content-type") || "";
              const forcedType = responseType || (isPdf ? "application/pdf" : rawBlob.type || "application/octet-stream");
              blob = rawBlob.type === forcedType ? rawBlob : new Blob([rawBlob], { type: forcedType });

              if (blob.size > 0) {
                await cacheFile(storageBucket, storagePath, blob);
                const objectUrl = URL.createObjectURL(blob);
                revoke = objectUrl;
                setBlobUrl(objectUrl);
                return;
              }
            }
          }

          // Offline or network failed: try cache
          const cached = await getCachedFile(storageBucket, storagePath);
          if (cached) {
            const objectUrl = URL.createObjectURL(cached);
            revoke = objectUrl;
            setBlobUrl(objectUrl);
            return;
          }

          throw new Error("Arquivo não disponível offline. Abra-o pelo menos uma vez com conexão à internet.");
        } else if (directUrl) {
          setBlobUrl(directUrl);
        }
      } catch (err: any) {
        console.error("DocumentViewer error:", err);
        setError(err.message || "Erro ao carregar arquivo");
      } finally {
        setLoading(false);
      }
    };

    loadFile();

    return () => {
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [storageBucket, storagePath, directUrl, ext, isPdf]);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background/80">
        <div className="flex flex-col items-center gap-2">
          <Loader2 size={32} className="animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Carregando documento...</span>
        </div>
      </div>
    );
  }

  if (error || !blobUrl) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background/80">
        <div className="flex flex-col items-center gap-2 text-center px-4">
          <AlertCircle size={32} className="text-destructive" />
          <span className="text-sm text-destructive">{error || "Erro ao carregar"}</span>
        </div>
      </div>
    );
  }

  if (isImage) {
    return (
      <div
        className="flex-1 flex items-center justify-center p-4 overflow-auto select-none"
        style={{ WebkitUserSelect: "none", userSelect: "none" }}
      >
        <img
          src={blobUrl}
          alt={title}
          className="max-w-full max-h-full object-contain pointer-events-none"
          draggable={false}
          onContextMenu={e => e.preventDefault()}
        />
      </div>
    );
  }

  if (isPdf) {
    return <PdfViewer fileUrl={blobUrl} title={title} allowDownload={!isProtected} />;
  }

  if (isOffice && directUrl) {
    const officeViewerUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(directUrl)}`;
    return (
      <div className="flex-1">
        <iframe
          src={officeViewerUrl}
          className="w-full h-full border-none"
          title={title}
        />
      </div>
    );
  }

  // Fallback
  return (
    <div className="flex-1">
      <iframe
        src={blobUrl}
        className="w-full h-full border-none"
        title={title}
      />
    </div>
  );
}
