import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "Server configuration is incomplete" }, 500);
  }

  const authorization = req.headers.get("Authorization");
  const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) {
    return jsonResponse({ error: "Authentication required" }, 401);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: authData, error: authError } = await adminClient.auth.getUser(accessToken);
  if (authError || !authData.user) {
    return jsonResponse({ error: "Invalid or expired session" }, 401);
  }

  const { data: callerProfile, error: profileError } = await adminClient
    .from("profiles")
    .select("role, is_active")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError) {
    return jsonResponse({ error: "Could not verify administrator permissions" }, 500);
  }
  if (!callerProfile || callerProfile.role !== "admin" || callerProfile.is_active !== true) {
    return jsonResponse({ error: "Only an active administrator can invite staff" }, 403);
  }

  let body: { full_name?: unknown; email?: unknown; role?: unknown };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const role = body.role;

  if (!fullName || fullName.length > 120) {
    return jsonResponse({ error: "A valid full name is required" }, 400);
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return jsonResponse({ error: "A valid email address is required" }, 400);
  }
  if (role !== "admin" && role !== "teacher" && role !== "accountant") {
    return jsonResponse({ error: "Invalid staff role" }, 400);
  }

  const { data: inviteData, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
    email,
    { data: { full_name: fullName }, redirectTo: "https://markzi-eid-gha.hassanparacha984.workers.dev/login" },
  );

  if (inviteError || !inviteData.user) {
    return jsonResponse({ error: inviteError?.message || "Invitation could not be created" }, 400);
  }

  // The database trigger creates every new profile as a teacher. Only this
  // verified admin-only server function may assign the requested staff role.
  const { error: updateError } = await adminClient
    .from("profiles")
    .update({ full_name: fullName, role, is_active: true })
    .eq("id", inviteData.user.id);

  if (updateError) {
    return jsonResponse({
      error: "Invitation was sent, but the staff role could not be assigned. Ask an administrator to correct the profile.",
    }, 500);
  }

  return jsonResponse({
    message: "Staff invitation sent. The user can set their password from the email link.",
  }, 201);
});
