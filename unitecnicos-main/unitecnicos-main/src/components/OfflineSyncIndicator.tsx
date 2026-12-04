import { useState, useEffect, useRef } from "react";
import { CheckCircle2, WifiOff } from "lucide-react";
import { syncAllFiles, SyncProgress } from "@/lib/offlineSync";

export default function OfflineSyncIndicator() {
  const [progress, setProgress] = useState<SyncProgress>({
    total: 0, done: 0, current: "", status: "idle",
  });
  const [online, setOnline] = useState(navigator.onLine);
  const syncedRef = useRef(false);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Auto-sync silently in background
  useEffect(() => {
    if (!online || syncedRef.current) return;
    syncedRef.current = true;

    // Use requestIdleCallback or fallback to setTimeout for non-blocking start
    const start = () => syncAllFiles(setProgress);
    if ("requestIdleCallback" in window) {
      (window as any).requestIdleCallback(start, { timeout: 10000 });
    } else {
      setTimeout(start, 8000);
    }
  }, [online]);

  // Offline badge
  if (!online) {
    return (
      <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 bg-destructive text-destructive-foreground px-3 py-2 rounded-lg shadow-lg text-xs font-medium">
        <WifiOff size={14} />
        Modo Offline
      </div>
    );
  }

  // Done toast - brief confirmation
  if (progress.status === "done" && progress.total > 0) {
    return <DoneToast total={progress.total} />;
  }

  // No visible UI during sync or idle — completely silent
  return null;
}

function DoneToast({ total }: { total: number }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 bg-card border border-border text-card-foreground px-3 py-2 rounded-lg shadow-lg text-xs font-medium animate-fade-in">
      <CheckCircle2 size={14} className="text-green-500" />
      {total} arquivos disponíveis offline
    </div>
  );
}
