const CACHE_NAME = "offline-files-v1";

/**
 * Generates a stable cache key for a storage file.
 */
function cacheKey(bucket: string, path: string): string {
  return `offline://${bucket}/${path}`;
}

/**
 * Stores a file blob in the Cache API for offline access.
 */
export async function cacheFile(bucket: string, path: string, blob: Blob): Promise<void> {
  try {
    const cache = await caches.open(CACHE_NAME);
    const key = cacheKey(bucket, path);
    const response = new Response(blob, {
      headers: {
        "Content-Type": blob.type || "application/octet-stream",
        "X-Cached-At": new Date().toISOString(),
      },
    });
    await cache.put(key, response);
  } catch (err) {
    console.warn("Failed to cache file for offline:", err);
  }
}

/**
 * Retrieves a file blob from the offline cache. Returns null if not cached.
 */
export async function getCachedFile(bucket: string, path: string): Promise<Blob | null> {
  try {
    const cache = await caches.open(CACHE_NAME);
    const key = cacheKey(bucket, path);
    const response = await cache.match(key);
    if (!response) return null;
    return await response.blob();
  } catch (err) {
    console.warn("Failed to read cached file:", err);
    return null;
  }
}

/**
 * Checks if a file is available in the offline cache.
 */
export async function isFileCached(bucket: string, path: string): Promise<boolean> {
  try {
    const cache = await caches.open(CACHE_NAME);
    const key = cacheKey(bucket, path);
    const response = await cache.match(key);
    return !!response;
  } catch {
    return false;
  }
}

/**
 * Downloads a file from Supabase Storage and caches it for offline use.
 * Returns the blob (from network or cache).
 */
export async function downloadAndCache(
  supabaseClient: any,
  bucket: string,
  path: string,
  proxyUrl?: string,
  apiKey?: string,
  accessToken?: string
): Promise<Blob> {
  // Try network first
  if (navigator.onLine) {
    try {
      // Try signed URL first (for non-PDF files)
      const { data: signedData, error: signedError } = await supabaseClient.storage
        .from(bucket)
        .createSignedUrl(path, 3600);

      if (!signedError && signedData?.signedUrl) {
        const response = await fetch(signedData.signedUrl);
        if (response.ok) {
          const blob = await response.blob();
          await cacheFile(bucket, path, blob);
          return blob;
        }
      }

      // Fallback: use proxy edge function
      if (proxyUrl && apiKey) {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          apikey: apiKey,
        };
        if (accessToken) {
          headers.Authorization = `Bearer ${accessToken}`;
        }

        const response = await fetch(proxyUrl, {
          method: "POST",
          headers,
          body: JSON.stringify({ bucket, path }),
        });

        if (response.ok) {
          const blob = await response.blob();
          await cacheFile(bucket, path, blob);
          return blob;
        }
      }
    } catch (err) {
      console.warn("Network download failed, trying cache:", err);
    }
  }

  // Offline or network failed: try cache
  const cached = await getCachedFile(bucket, path);
  if (cached) return cached;

  throw new Error("Arquivo não disponível offline. Abra-o pelo menos uma vez com conexão à internet.");
}

/**
 * Extracts bucket and path from a Supabase Storage URL.
 */
export function extractStorageInfo(url: string): { bucket: string; path: string } | null {
  try {
    const parsed = new URL(url);
    const marker = "/storage/v1/object/";
    const markerIndex = parsed.pathname.indexOf(marker);
    if (markerIndex === -1) return null;

    const rest = parsed.pathname.slice(markerIndex + marker.length);
    const parts = rest.split("/").filter(Boolean);
    if (parts.length < 3) return null;

    const accessType = parts[0];
    if (!["public", "authenticated", "sign"].includes(accessType)) return null;

    return {
      bucket: parts[1],
      path: decodeURIComponent(parts.slice(2).join("/")),
    };
  } catch {
    return null;
  }
}
