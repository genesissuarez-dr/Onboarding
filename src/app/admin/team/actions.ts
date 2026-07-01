"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";

function fail(path: string, msg: string): never {
  redirect(`${path}?error=${encodeURIComponent(msg)}`);
}

function generatePassword(): string {
  // Readable temp password the owner can share, e.g. "DR-7fae3c12"
  return "DR-" + Math.random().toString(16).slice(2, 10);
}

export async function createTeamMember(formData: FormData) {
  await requireAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const initials = String(formData.get("initials") ?? "").trim().toUpperCase();
  const role = String(formData.get("role") ?? "am");
  let password = String(formData.get("password") ?? "").trim();

  const newPath = "/admin/team/new";
  if (!name) fail(newPath, "Name is required.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    fail(newPath, "A valid email is required.");
  if (role !== "admin" && role !== "am")
    fail(newPath, "Role must be Owner or Account Manager.");
  if (!password) password = generatePassword();

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role },
    user_metadata: { full_name: name },
  });

  if (error || !data?.user) {
    if (error?.message?.toLowerCase().includes("already")) {
      fail(newPath, "Someone with that email already exists.");
    }
    fail(newPath, error?.message ?? "Could not create the team member.");
  }

  // The signup trigger created the app_users row from app_metadata.role +
  // user_metadata.full_name. Set initials (and re-assert role/name to be safe).
  await supabaseAdmin
    .from("app_users")
    .update({ initials: initials || null, role, full_name: name })
    .eq("id", data!.user.id);

  const params = new URLSearchParams({
    created: "1",
    email,
    pw: password,
  });
  redirect(`/admin/team?${params.toString()}`);
}

export async function setTeamMemberRole(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!id || (role !== "admin" && role !== "am")) redirect("/admin/team");

  await supabaseAdmin.from("app_users").update({ role }).eq("id", id);
  await supabaseAdmin.auth.admin.updateUserById(id, {
    app_metadata: { role },
  });

  revalidatePath("/admin/team");
  redirect("/admin/team");
}

export async function resetTeamMemberPassword(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const email = String(formData.get("email") ?? "");
  if (!id) redirect("/admin/team");

  const password = generatePassword();
  const { error } = await supabaseAdmin.auth.admin.updateUserById(id, {
    password,
  });
  if (error) fail("/admin/team", error.message);

  const params = new URLSearchParams({ reset: "1", email, pw: password });
  redirect(`/admin/team?${params.toString()}`);
}
