// School student management — create/update/reset/delete student accounts.
// Only school owners (created_by on schools row) or admins may call this.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? Deno.env.get("SUPABASE_ANON_KEY")!;

function generatePassword(): string {
  // 12-char password: easy-ish to read, mix of letters/digits.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization") ?? "";
  const accessToken = authHeader.replace(/^Bearer\s+/i, "");
  if (!accessToken) return json({ error: "Não autenticado." }, 401);

  // 1) Validate the caller's identity using anon key + their bearer token.
  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
  const { data: callerData, error: callerErr } = await userClient.auth.getUser();
  if (callerErr || !callerData.user) return json({ error: "Sessão inválida." }, 401);
  const callerId = callerData.user.id;

  // 2) Service-role client for privileged operations.
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    return json({ error: "Body inválido." }, 400);
  }
  const op = String(body.op ?? "");
  const schoolId = body.schoolId ? String(body.schoolId) : null;
  if (!schoolId) return json({ error: "schoolId obrigatório." }, 400);

  // Authorization: caller is admin OR owns the school OR is professor in the same school.
  const { data: school } = await admin
    .from("schools").select("id, created_by").eq("id", schoolId).maybeSingle();
  if (!school) return json({ error: "Escola não encontrada." }, 404);

  const { data: callerRoles } = await admin
    .from("user_roles").select("role").eq("user_id", callerId);
  const isAdmin = (callerRoles ?? []).some((r) => r.role === "admin");
  const isOwner = school.created_by === callerId;
  if (!isAdmin && !isOwner) return json({ error: "Sem permissão." }, 403);

  // Helper: ensure the target user, if any, actually belongs to this school.
  const ensureTargetInSchool = async (userId: string) => {
    const { data: prof } = await admin
      .from("profiles").select("id, school_id").eq("id", userId).maybeSingle();
    if (!prof || prof.school_id !== schoolId) {
      return "Aluno não pertence à escola.";
    }
    return null;
  };

  try {
    if (op === "create") {
      const displayName = String(body.displayName ?? "").trim();
      const username = String(body.username ?? "").trim().toLowerCase();
      const email = body.email ? String(body.email).trim().toLowerCase() : null;
      let password = body.password ? String(body.password) : "";
      if (!displayName || !username) return json({ error: "Nome e usuário obrigatórios." }, 400);
      if (password && password.length < 6) return json({ error: "Senha precisa ter 6+ caracteres." }, 400);
      if (!password) password = generatePassword();

      const authEmail = email ?? `${username}@aluno.olimpia.local`;
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email: authEmail,
        password,
        email_confirm: true,
        user_metadata: {
          user_type: "aluno",
          school_id: schoolId,
          display_name: displayName,
          username,
          email_real: email,
        },
      });
      if (createErr) return json({ error: createErr.message }, 400);
      const userId = created.user?.id;
      if (!userId) return json({ error: "Falha ao criar usuário." }, 500);

      // Profile/role are normally created by handle_new_auth_user trigger.
      // Force-sync just in case.
      await admin.from("profiles").upsert({
        id: userId,
        username,
        display_name: displayName,
        email,
        user_type: "aluno",
        school_id: schoolId,
      }, { onConflict: "id" });
      await admin.from("user_roles").upsert({ user_id: userId, role: "aluno" }, { onConflict: "user_id,role" });

      return json({ ok: true, userId, password });
    }

    if (op === "update") {
      const userId = String(body.userId ?? "");
      if (!userId) return json({ error: "userId obrigatório." }, 400);
      const err = await ensureTargetInSchool(userId);
      if (err) return json({ error: err }, 403);
      const patch: Record<string, unknown> = {};
      if (typeof body.displayName === "string") patch.display_name = (body.displayName as string).trim() || null;
      if (typeof body.username === "string") patch.username = (body.username as string).trim().toLowerCase();
      if (typeof body.email === "string" || body.email === null) patch.email = body.email ? String(body.email).trim().toLowerCase() : null;
      if (Object.keys(patch).length > 0) {
        const { error: upErr } = await admin.from("profiles").update(patch).eq("id", userId);
        if (upErr) return json({ error: upErr.message }, 400);
      }
      return json({ ok: true });
    }

    if (op === "reset") {
      const userId = String(body.userId ?? "");
      if (!userId) return json({ error: "userId obrigatório." }, 400);
      const err = await ensureTargetInSchool(userId);
      if (err) return json({ error: err }, 403);
      let password = body.password ? String(body.password) : "";
      if (password && password.length < 6) return json({ error: "Senha precisa ter 6+ caracteres." }, 400);
      if (!password) password = generatePassword();
      const { error: updErr } = await admin.auth.admin.updateUserById(userId, { password });
      if (updErr) return json({ error: updErr.message }, 400);
      return json({ ok: true, password });
    }

    if (op === "delete") {
      const userId = String(body.userId ?? "");
      if (!userId) return json({ error: "userId obrigatório." }, 400);
      const err = await ensureTargetInSchool(userId);
      if (err) return json({ error: err }, 403);
      const { error: delErr } = await admin.auth.admin.deleteUser(userId);
      if (delErr) return json({ error: delErr.message }, 400);
      return json({ ok: true });
    }

    return json({ error: "Operação desconhecida." }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
