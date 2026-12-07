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
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return jsonResponse({ error: "Server configuration is incomplete" }, 500);

  let body: { token?: unknown; full_name?: unknown; email?: unknown; password?: unknown };
  try { body = await req.json(); } catch { return jsonResponse({ error: "Invalid JSON body" }, 400); }

  const token = typeof body.token === "string" ? body.token.trim() : "";
  const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (token.length < 60 || token.length > 200) return jsonResponse({ error: "Setup code is invalid" }, 400);
  if (!fullName || fullName.length > 120) return jsonResponse({ error: "A valid full name is required" }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return jsonResponse({ error: "A valid email address is required" }, 400);
  }

  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: validToken, error: validationError } = await admin.rpc("is_valid_initial_admin_setup_token", {
    p_token: token,
  });
  if (validationError || validToken !== true) {
    return jsonResponse({ error: "Setup code invalid, expired, or already used." }, 403);
  }

  if (password.length < 10 || password.length > 128) {
    return jsonResponse({ error: "Password kam az kam 10 characters ka hona chahiye" }, 400);
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (createError || !created.user) {
    return jsonResponse({ error: createError?.message || "Admin account create nahi ho saka" }, 400);
  }

  const { data: consumed, error: tokenError } = await admin.rpc("consume_initial_admin_setup_token", {
    p_token: token,
  });
  if (tokenError || consumed !== true) {
    await admin.auth.admin.deleteUser(created.user.id);
    return jsonResponse({ error: "Setup code invalid, expired, or already used. No admin account was created." }, 403);
  }

  const { error: roleError } = await admin
    .from("profiles")
    .update({ full_name: fullName, role: "admin", is_active: true })
    .eq("id", created.user.id);

  if (roleError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return jsonResponse({ error: "Could not finish administrator setup. Please contact support." }, 500);
  }

  return jsonResponse({ message: "Initial administrator account create ho gaya. Ab isi email aur password se login karein." }, 201);
});
