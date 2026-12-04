import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { email } = await req.json();
    if (!email) {
      return new Response(JSON.stringify({ error: "Missing email" }), { status: 400, headers: corsHeaders });
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Log the blocked access attempt in audit_logs
    // Find the blocked user's id
    const { data: userData } = await supabaseAdmin.auth.admin.listUsers();
    const blockedUser = userData?.users?.find(u => u.email === email);
    
    if (blockedUser) {
      // Get admin users to notify
      const { data: adminRoles } = await supabaseAdmin
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin");

      const adminIds = (adminRoles || []).map(r => r.user_id);

      if (adminIds.length > 0) {
        const { data: adminProfiles } = await supabaseAdmin
          .from("profiles")
          .select("email")
          .in("id", adminIds);

        // Log the attempt
        await supabaseAdmin.from("audit_logs").insert({
          action: "blocked_access_attempt",
          table_name: "auth",
          user_id: blockedUser.id,
          new_data: {
            email,
            attempted_at: new Date().toISOString(),
            admin_notified: (adminProfiles || []).map(p => p.email),
          },
        });
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
