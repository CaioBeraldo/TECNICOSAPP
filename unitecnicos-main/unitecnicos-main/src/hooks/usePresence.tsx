import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export function usePresence() {
  const { user } = useAuth();
  const hasLoggedLogin = useRef(false);

  useEffect(() => {
    if (!user) {
      hasLoggedLogin.current = false;
      return;
    }

    const upsertPresence = async () => {
      await supabase.from("user_presence").upsert(
        { user_id: user.id, last_seen_at: new Date().toISOString(), is_online: true },
        { onConflict: "user_id" }
      );
    };

    const incrementStats = async () => {
      // Try to update existing stats (add 0.5 min per heartbeat = 30s)
      const { data } = await supabase
        .from("user_stats")
        .select("id, total_online_minutes")
        .eq("user_id", user.id)
        .maybeSingle();

      if (data) {
        await supabase
          .from("user_stats")
          .update({ total_online_minutes: Number(data.total_online_minutes) + 0.5 })
          .eq("user_id", user.id);
      }
    };

    const logLogin = async () => {
      if (hasLoggedLogin.current) return;
      hasLoggedLogin.current = true;

      const { data } = await supabase
        .from("user_stats")
        .select("id, login_count")
        .eq("user_id", user.id)
        .maybeSingle();

      if (data) {
        await supabase
          .from("user_stats")
          .update({ login_count: data.login_count + 1 })
          .eq("user_id", user.id);
      } else {
        await supabase
          .from("user_stats")
          .insert({ user_id: user.id, login_count: 1, total_online_minutes: 0 });
      }
    };

    upsertPresence();
    logLogin();

    const interval = setInterval(() => {
      upsertPresence();
      incrementStats();
    }, 30000);

    const setOffline = async () => {
      await supabase.from("user_presence").update({ is_online: false }).eq("user_id", user.id);
    };

    window.addEventListener("beforeunload", setOffline);

    return () => {
      clearInterval(interval);
      window.removeEventListener("beforeunload", setOffline);
      setOffline();
    };
  }, [user]);
}
