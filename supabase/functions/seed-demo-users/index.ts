// Edge function: idempotently provision the four demo accounts that previously lived
// in DEMO_CREDENTIALS in mockData. Safe to invoke multiple times.
//
// For each demo account: if a user with that email already exists, we leave it alone.
// Otherwise we create the auth user with email_confirm=true and the matching role in
// user_metadata. The handle_new_user trigger fills in profiles + user_roles.
//
// DB enum uses 'methodologist' for the role surfaced as 'training_manager' in the UI;
// we send the DB value here.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type DemoUser = {
  email: string;
  password: string;
  role: "admin" | "methodologist" | "instructor" | "cadet";
  first_name: string;
  last_name: string;
  full_name: string;
  position: string;
  department: string;
  module_access: string[];
};

const DEMO_USERS: DemoUser[] = [
  {
    email: "admin@competence.local",
    password: "Admin123!",
    role: "admin",
    first_name: "Алексей",
    last_name: "Петров",
    full_name: "Петров Алексей Сергеевич",
    position: "Начальник УТЦ",
    department: "УТЦ",
    module_access: [
      "dashboard", "qualification-control", "competencies", "training", "documents",
      "assessment", "analytics", "reports", "automation", "onboarding",
      "crew-planning", "e-market", "references", "users",
    ],
  },
  {
    email: "training@competence.local",
    password: "Training123!",
    role: "methodologist",
    first_name: "Мария",
    last_name: "Иванова",
    full_name: "Иванова Мария Дмитриевна",
    position: "Методист",
    department: "УТЦ",
    module_access: [
      "dashboard", "qualification-control", "competencies", "training", "documents",
      "assessment", "analytics", "reports", "automation", "onboarding",
      "references", "crew-planning",
    ],
  },
  {
    email: "instructor@competence.local",
    password: "Instructor123!",
    role: "instructor",
    first_name: "Ирина",
    last_name: "Козлова",
    full_name: "Козлова Ирина Андреевна",
    position: "Старший инструктор",
    department: "УТЦ",
    module_access: [
      "dashboard", "competencies", "training", "documents", "assessment",
      "qualification-control", "analytics", "reports",
    ],
  },
  {
    email: "cadet@competence.local",
    password: "Cadet123!",
    role: "cadet",
    first_name: "Дмитрий",
    last_name: "Волков",
    full_name: "Волков Дмитрий Игоревич",
    position: "Второй пилот",
    department: "Летная служба",
    module_access: ["dashboard", "e-market"],
  },
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Cache an email -> user_id map so we don't hit listUsers per demo account.
    const { data: list, error: listErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listErr) {
      return new Response(JSON.stringify({ error: listErr.message }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const existingByEmail = new Map<string, string>();
    for (const u of list?.users || []) {
      if (u.email) existingByEmail.set(u.email.toLowerCase(), u.id);
    }

    const results: Array<{ email: string; status: "created" | "exists" | "error"; error?: string }> = [];

    for (const d of DEMO_USERS) {
      const lower = d.email.toLowerCase();
      if (existingByEmail.has(lower)) {
        results.push({ email: d.email, status: "exists" });
        continue;
      }
      const { error } = await admin.auth.admin.createUser({
        email: d.email,
        password: d.password,
        email_confirm: true,
        user_metadata: {
          first_name: d.first_name,
          last_name: d.last_name,
          full_name: d.full_name,
          position: d.position,
          department: d.department,
          role: d.role,
          module_access: d.module_access,
        },
      });
      if (error) {
        results.push({ email: d.email, status: "error", error: error.message });
      } else {
        results.push({ email: d.email, status: "created" });
      }
    }

    const created = results.filter((r) => r.status === "created").length;
    const exists = results.filter((r) => r.status === "exists").length;
    const errors = results.filter((r) => r.status === "error").length;

    return new Response(JSON.stringify({ created, exists, errors, results }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
