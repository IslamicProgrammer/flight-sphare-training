// Edge function: set or reset a user's auth password (admin)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { email, password, full_name, position, auth_user_id } = await req.json();

    if (!email || !password) {
      return new Response(JSON.stringify({ error: "email и password обязательны" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (password.length < 6) {
      return new Response(JSON.stringify({ error: "Пароль должен быть не короче 6 символов" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    let userId: string | null = auth_user_id || null;

    // Try to find existing user by email if no id passed
    if (!userId) {
      const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const found = list?.users?.find((u) => (u.email || "").toLowerCase() === email.toLowerCase());
      if (found) userId = found.id;
    }

    const translate = (msg: string) => {
      const m = msg.toLowerCase();
      if (m.includes("weak") || m.includes("pwned") || m.includes("known to be")) {
        return "Пароль слишком простой и встречается в утечках. Выберите более сложный (минимум 8 символов, добавьте цифры и символы).";
      }
      if (m.includes("already registered") || m.includes("already been registered")) {
        return "Пользователь с таким email уже существует.";
      }
      if (m.includes("invalid email")) return "Некорректный email.";
      return msg;
    };

    if (userId) {
      const { data, error } = await admin.auth.admin.updateUserById(userId, {
        password,
        email,
        email_confirm: true,
        user_metadata: {
          ...(full_name ? { full_name } : {}),
          ...(position ? { position } : {}),
          role: "cadet",
          module_access: ["personal-file"],
        },
      });
      if (error) {
        return new Response(JSON.stringify({ error: translate(error.message) }), {
          status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ user_id: data.user?.id, created: false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } else {
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: full_name || "",
          position: position || "",
          role: "cadet",
          module_access: ["personal-file"],
        },
      });
      if (error) {
        return new Response(JSON.stringify({ error: translate(error.message) }), {
          status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ user_id: data.user?.id, created: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
