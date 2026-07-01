"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendEmail, magicLinkEmailHtml } from "@/lib/email";
import { decryptSensitive } from "@/lib/crypto";
import { env } from "@/lib/env";

export async function resendWelcomeEmail(formData: FormData) {
  await requireStaff();
  const clientId = String(formData.get("clientId") ?? "");
  if (!clientId) redirect("/admin");

  const { data: client } = await supabaseAdmin
    .from("clients")
    .select("id, client_email, client_name, portal_token")
    .eq("id", clientId)
    .maybeSingle();

  if (!client) redirect("/admin");

  const portalUrl = `${env.APP_URL}/portal/${client.portal_token}`;

  const result = await sendEmail({
    to: client.client_email,
    subject: `${client.client_name}, here's your Digital Resource portal again`,
    html: magicLinkEmailHtml({
      clientName: client.client_name,
      magicLink: portalUrl,
    }),
  });

  const params = new URLSearchParams({
    resent: "1",
    email_ok: result.ok ? "1" : "0",
    email_msg: result.ok ? "" : (result.error ?? ""),
  });

  redirect(`/admin/clients/${clientId}?${params.toString()}`);
}

export async function updateBasecampUrl(formData: FormData) {
  await requireStaff();
  const clientId = String(formData.get("clientId") ?? "");
  if (!clientId) redirect("/admin");
  const url = String(formData.get("basecamp_project_url") ?? "").trim() || null;

  await supabaseAdmin
    .from("clients")
    .update({ basecamp_project_url: url })
    .eq("id", clientId);

  revalidatePath(`/admin/clients/${clientId}`);
  redirect(`/admin/clients/${clientId}?bc=1`);
}

export async function updateClientDetails(formData: FormData) {
  await requireStaff();
  const clientId = String(formData.get("clientId") ?? "");
  if (!clientId) redirect("/admin");

  const name = String(formData.get("client_name") ?? "").trim();
  const email = String(formData.get("client_email") ?? "").trim().toLowerCase();
  const industry_hint =
    String(formData.get("industry_hint") ?? "").trim() || null;
  const is_stretch_zone = formData.get("is_stretch_zone") === "on";

  if (!name || !email) {
    redirect(
      `/admin/clients/${clientId}?error=` +
        encodeURIComponent("Name and email are required."),
    );
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    redirect(
      `/admin/clients/${clientId}?error=` +
        encodeURIComponent("That email doesn't look right."),
    );
  }

  // Get the current user_id so we can sync auth.users.email too.
  const { data: existing } = await supabaseAdmin
    .from("clients")
    .select("user_id, client_email")
    .eq("id", clientId)
    .single();
  if (!existing) redirect("/admin");

  // Update auth.users.email if it changed (keeps login email in sync)
  if (email !== existing!.client_email) {
    const { error: authErr } = await supabaseAdmin.auth.admin.updateUserById(
      existing!.user_id,
      { email, email_confirm: true },
    );
    if (authErr) {
      redirect(
        `/admin/clients/${clientId}?error=` +
          encodeURIComponent(authErr.message),
      );
    }
  }

  const { error } = await supabaseAdmin
    .from("clients")
    .update({
      client_name: name,
      client_email: email,
      industry_hint,
      is_stretch_zone,
    })
    .eq("id", clientId);

  if (error) {
    redirect(
      `/admin/clients/${clientId}?error=` + encodeURIComponent(error.message),
    );
  }

  revalidatePath(`/admin/clients/${clientId}`);
  revalidatePath("/admin");
  redirect(`/admin/clients/${clientId}?saved=1`);
}

export async function deleteClient(formData: FormData) {
  await requireStaff();
  const clientId = String(formData.get("clientId") ?? "");
  if (!clientId) redirect("/admin");

  const { data: client } = await supabaseAdmin
    .from("clients")
    .select("user_id, client_name")
    .eq("id", clientId)
    .single();
  if (!client) redirect("/admin");

  // 1. Best-effort: wipe any uploaded files from Storage so we don't leave orphans.
  const { data: files } = await supabaseAdmin
    .from("files")
    .select("storage_path")
    .eq("client_id", clientId);
  const paths = (files ?? []).map((f) => f.storage_path).filter(Boolean);
  if (paths.length > 0) {
    await supabaseAdmin.storage.from("client-uploads").remove(paths);
  }

  // 2. Delete the auth.users row — cascades through clients → answers, files,
  // credential_deletions (all have ON DELETE CASCADE).
  const { error } = await supabaseAdmin.auth.admin.deleteUser(client!.user_id);
  if (error) {
    redirect(
      `/admin/clients/${clientId}?error=` + encodeURIComponent(error.message),
    );
  }

  revalidatePath("/admin");
  redirect(
    "/admin?deleted=" + encodeURIComponent(client!.client_name ?? "client"),
  );
}

export async function updateAssignedAm(formData: FormData) {
  await requireStaff();
  const clientId = String(formData.get("clientId") ?? "");
  if (!clientId) redirect("/admin");
  const assigned_am = String(formData.get("assigned_am") ?? "").trim() || null;

  await supabaseAdmin
    .from("clients")
    .update({ assigned_am })
    .eq("id", clientId);

  revalidatePath(`/admin/clients/${clientId}`);
  redirect(`/admin/clients/${clientId}?am=1`);
}

export async function revealCredential(
  answerId: string,
): Promise<
  | { ok: true; data: { url: string; username: string; password: string } }
  | { ok: false; error: string }
> {
  await requireStaff();

  const { data: answer } = await supabaseAdmin
    .from("answers")
    .select("id, value_text, is_encrypted, is_deleted")
    .eq("id", answerId)
    .maybeSingle();

  if (!answer) return { ok: false, error: "Credential not found." };
  if (answer.is_deleted) return { ok: false, error: "Credential was already deleted." };
  if (!answer.is_encrypted || !answer.value_text) {
    return { ok: false, error: "This answer isn't an encrypted credential." };
  }

  try {
    const plain = decryptSensitive(answer.value_text);
    const parsed = JSON.parse(plain) as {
      url?: string;
      username?: string;
      password?: string;
    };
    return {
      ok: true,
      data: {
        url: parsed.url ?? "",
        username: parsed.username ?? "",
        password: parsed.password ?? "",
      },
    };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Decrypt failed.",
    };
  }
}

export async function deleteCredential(
  answerId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const admin = await requireStaff();

  const { data: answer } = await supabaseAdmin
    .from("answers")
    .select("id, client_id, question_id, is_encrypted")
    .eq("id", answerId)
    .maybeSingle();

  if (!answer) return { ok: false, error: "Credential not found." };
  if (!answer.is_encrypted) {
    return {
      ok: false,
      error: "Refusing to delete — this isn't an encrypted credential.",
    };
  }

  // 1. Wipe the encrypted value and mark deleted (audit-friendly soft delete).
  const { error: updErr } = await supabaseAdmin
    .from("answers")
    .update({
      value_text: null,
      value_json: null,
      is_encrypted: false,
      is_deleted: true,
      deleted_at: new Date().toISOString(),
      deleted_by: admin.id,
    })
    .eq("id", answerId);
  if (updErr) return { ok: false, error: updErr.message };

  // 2. Append to the credential_deletions audit log.
  await supabaseAdmin.from("credential_deletions").insert({
    client_id: answer.client_id,
    question_id: answer.question_id,
    deleted_by: admin.id,
  });

  revalidatePath(`/admin/clients/${answer.client_id}`);
  return { ok: true };
}

