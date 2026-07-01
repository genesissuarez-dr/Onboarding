"use server";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendEmail, magicLinkEmailHtml } from "@/lib/email";
import { env } from "@/lib/env";

function err(msg: string): never {
  redirect("/admin/new-client?error=" + encodeURIComponent(msg));
}

export async function createClient(formData: FormData) {
  const admin = await requireStaff();

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  const industry_hint = String(formData.get("industry_hint") ?? "").trim() || null;
  const is_stretch_zone = formData.get("is_stretch_zone") === "on";
  const basecamp_project_url =
    String(formData.get("basecamp_project_url") ?? "").trim() || null;
  const assigned_am = String(formData.get("assigned_am") ?? "").trim() || null;

  if (!email || !name) err("Name and email are required.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) err("That email doesn't look right.");

  // 1. Create the auth user with role=client in app_metadata.
  const { data: createdUser, error: createErr } =
    await supabaseAdmin.auth.admin.createUser({
      email,
      email_confirm: true,
      app_metadata: { role: "client" },
      user_metadata: { full_name: name },
    });

  if (createErr || !createdUser?.user) {
    if (createErr?.message?.toLowerCase().includes("already")) {
      err(
        "A client with that email already exists. Open them from the dashboard instead.",
      );
    }
    err(createErr?.message ?? "Could not create user.");
  }

  const userId = createdUser!.user.id;

  // 2. Insert clients row (auto-generates portal_token)
  const { data: client, error: clientErr } = await supabaseAdmin
    .from("clients")
    .insert({
      user_id: userId,
      client_email: email,
      client_name: name,
      industry_hint,
      is_stretch_zone,
      basecamp_project_url,
      assigned_am,
      created_by: admin.id,
    })
    .select("id, portal_token")
    .single();

  if (clientErr || !client) err(clientErr?.message ?? "Could not save client record.");

  // 3. Build the persistent portal URL — same URL works forever until submit.
  const portalUrl = `${env.APP_URL}/portal/${client!.portal_token}`;

  // 4. Send the welcome email (best effort — admin can still copy the URL from the next page)
  const emailResult = await sendEmail({
    to: email,
    subject: `${name}, your Digital Resource onboarding portal is ready`,
    html: magicLinkEmailHtml({ clientName: name, magicLink: portalUrl }),
  });

  // 5. Redirect to the client detail page.
  const params = new URLSearchParams({
    created: "1",
    email_ok: emailResult.ok ? "1" : "0",
    email_msg: emailResult.ok ? "" : (emailResult.error ?? ""),
  });
  redirect(`/admin/clients/${client!.id}?${params.toString()}`);
}
