import { supabase } from "@/integrations/supabase/client";
import { cacheFile, isFileCached } from "@/lib/offlineFileCache";

export interface SyncProgress {
  total: number;
  done: number;
  current: string;
  status: "idle" | "syncing" | "done" | "error";
}

type ProgressCallback = (progress: SyncProgress) => void;

interface FileRecord {
  bucket: string;
  path: string;
  label: string;
}

const CONCURRENCY = 4;

async function downloadFile(
  file: FileRecord,
  accessToken: string | undefined,
  proxyUrl: string,
  apiKey: string
): Promise<boolean> {
  try {
    // Try signed URL first
    const { data: signedData } = await supabase.storage
      .from(file.bucket)
      .createSignedUrl(file.path, 3600);

    if (signedData?.signedUrl) {
      const res = await fetch(signedData.signedUrl);
      if (res.ok) {
        const blob = await res.blob();
        await cacheFile(file.bucket, file.path, blob);
        return true;
      }
    }

    // Fallback: proxy
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      apikey: apiKey,
    };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    const res = await fetch(proxyUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({ bucket: file.bucket, path: file.path }),
    });

    if (res.ok) {
      const blob = await res.blob();
      await cacheFile(file.bucket, file.path, blob);
      return true;
    }
  } catch (err) {
    console.warn(`Failed to cache ${file.bucket}/${file.path}:`, err);
  }
  return false;
}

/**
 * Collects all file paths and pre-downloads them into the Cache API for offline use.
 * Downloads happen in parallel batches for speed.
 */
export async function syncAllFiles(onProgress?: ProgressCallback): Promise<void> {
  const progress: SyncProgress = { total: 0, done: 0, current: "", status: "syncing" };
  const notify = () => onProgress?.({ ...progress });

  try {
    const [manualsRes, resetsRes, driversRes, testsRes] = await Promise.all([
      supabase.from("manuals").select("name, url"),
      supabase.from("resets").select("model_name, file_url"),
      supabase.from("drivers").select("name, driver_file_path"),
      supabase.from("print_tests").select("name, file_path"),
    ]);

    const files: FileRecord[] = [];

    for (const m of manualsRes.data || []) {
      if (!m.url) continue;
      let path = m.url;
      const prefix = "/storage/v1/object/public/manuals/";
      const idx = path.indexOf(prefix);
      if (idx !== -1) path = path.slice(idx + prefix.length);
      files.push({ bucket: "manuals", path, label: m.name });
    }
    for (const r of resetsRes.data || []) {
      if (!r.file_url) continue;
      let path = r.file_url;
      const prefix = "/storage/v1/object/public/resets/";
      const idx = path.indexOf(prefix);
      if (idx !== -1) path = path.slice(idx + prefix.length);
      files.push({ bucket: "resets", path, label: r.model_name });
    }
    for (const d of driversRes.data || []) {
      if (!d.driver_file_path) continue;
      files.push({ bucket: "drivers", path: d.driver_file_path, label: d.name });
    }
    for (const t of testsRes.data || []) {
      if (!t.file_path) continue;
      files.push({ bucket: "print-tests", path: t.file_path, label: t.name });
    }

    // Filter out already cached files first (in parallel)
    const cacheChecks = await Promise.all(
      files.map(async (f) => ({ file: f, cached: await isFileCached(f.bucket, f.path) }))
    );
    const uncached = cacheChecks.filter((c) => !c.cached).map((c) => c.file);

    progress.total = uncached.length;
    notify();

    if (uncached.length === 0) {
      progress.status = "done";
      notify();
      return;
    }

    const session = await supabase.auth.getSession();
    const accessToken = session.data.session?.access_token;
    const proxyUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/file-proxy`;
    const apiKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

    // Process in parallel batches
    let i = 0;
    while (i < uncached.length) {
      const batch = uncached.slice(i, i + CONCURRENCY);
      progress.current = batch.map((f) => f.label).join(", ");
      notify();

      await Promise.allSettled(
        batch.map((file) => downloadFile(file, accessToken, proxyUrl, apiKey))
      );

      progress.done += batch.length;
      i += CONCURRENCY;
      notify();
    }

    progress.status = "done";
    progress.current = "";
    notify();
  } catch (err) {
    console.error("Sync error:", err);
    progress.status = "error";
    notify();
  }
}
