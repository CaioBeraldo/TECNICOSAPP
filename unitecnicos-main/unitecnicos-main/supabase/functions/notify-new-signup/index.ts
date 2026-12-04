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
    const { email, full_name, company_name, document_type, document_number } = await req.json();
    if (!email) {
      return new Response(JSON.stringify({ error: "Missing email" }), { status: 400, headers: corsHeaders });
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Get admin user emails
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

      // Log the new signup
      await supabaseAdmin.from("audit_logs").insert({
        action: "new_signup_pending_approval",
        table_name: "profiles",
        user_id: adminIds[0], // attribute to first admin for logging
        new_data: {
          email,
          full_name: full_name || "",
          company_name: company_name || "",
          document_type: document_type || "",
          document_number: document_number || "",
          registered_at: new Date().toISOString(),
          admin_notified: (adminProfiles || []).map(p => p.email),
        },
      });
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
