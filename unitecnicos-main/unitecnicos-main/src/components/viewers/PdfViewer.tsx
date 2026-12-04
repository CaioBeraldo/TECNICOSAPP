import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Loader2 } from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url
).toString();

interface Props {
  fileUrl: string;
  title: string;
  allowDownload?: boolean;
}

export default function PdfViewer({ fileUrl, title, allowDownload = true }: Props) {
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [error, setError] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(900);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setPageNumber(1);
    setError(null);
  }, [fileUrl]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      const nextWidth = Math.max(320, Math.floor(entry.contentRect.width - 32));
      setContainerWidth(nextWidth);
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const totalPages = numPages || 1;

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-background">
      <div className="flex items-center justify-between gap-3 px-3 py-2 border-b border-border bg-card">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-foreground disabled:opacity-40"
            onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
            disabled={pageNumber <= 1 || !!error}
            aria-label="Página anterior"
          >
            <ChevronLeft size={16} />
          </button>

          <span className="text-xs text-muted-foreground tabular-nums">
            Página {pageNumber} / {totalPages}
          </span>

          <button
            type="button"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background text-foreground disabled:opacity-40"
            onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
            disabled={pageNumber >= totalPages || !!error}
            aria-label="Próxima página"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {allowDownload && (
          <a
            href={fileUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
          >
            <ExternalLink size={14} /> Abrir em nova guia
          </a>
        )}
      </div>

      <div
        ref={containerRef}
        className="flex-1 overflow-auto p-4 bg-muted/30"
        onContextMenu={!allowDownload ? (e) => e.preventDefault() : undefined}
        style={!allowDownload ? { WebkitUserSelect: "none", userSelect: "none" } : undefined}
      >
        {error ? (
          <div className="h-full w-full flex items-center justify-center">
            <p className="text-sm text-destructive text-center">{error}</p>
          </div>
        ) : (
          <div className="flex justify-center">
            <Document
              file={fileUrl}
              loading={
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 size={16} className="animate-spin" /> Carregando PDF...
                </div>
              }
              onLoadSuccess={({ numPages: pages }) => {
                setNumPages(pages);
                setError(null);
              }}
              onLoadError={() => {
                setError("Não foi possível renderizar o PDF aqui. Use 'Abrir em nova guia'.");
              }}
              error={null}
            >
              <Page
                pageNumber={pageNumber}
                width={containerWidth}
                renderTextLayer={false}
                renderAnnotationLayer={false}
                loading={
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 size={16} className="animate-spin" /> Renderizando página...
                  </div>
                }
              />
            </Document>
          </div>
        )}
      </div>

      <div className="px-3 py-2 border-t border-border bg-card">
        <p className="text-[11px] text-muted-foreground truncate" title={title}>
          {title}
        </p>
      </div>
    </div>
  );
}
