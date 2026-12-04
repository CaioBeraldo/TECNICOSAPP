import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/**
 * Fetches display names (full_name || email) for a list of user IDs.
 * Returns a map { userId: displayName }.
 */
export function useProfileNames(ids: (string | null | undefined)[]) {
  const [names, setNames] = useState<Record<string, string>>({});

  const key = Array.from(new Set(ids.filter(Boolean) as string[])).sort().join(",");

  useEffect(() => {
    const list = key ? key.split(",") : [];
    if (list.length === 0) {
      setNames({});
      return;
    }
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", list);
      if (cancelled || !data) return;
      const map: Record<string, string> = {};
      data.forEach((p: any) => {
        map[p.id] = p.full_name || p.email || "Técnico";
      });
      setNames(map);
    })();
    return () => {
      cancelled = true;
    };
  }, [key]);

  return names;
}
