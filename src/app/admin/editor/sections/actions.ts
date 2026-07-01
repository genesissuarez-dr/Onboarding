"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { slugify } from "@/lib/slug";

function fail(path: string, msg: string): never {
  redirect(`${path}?error=${encodeURIComponent(msg)}`);
}

export async function createSection(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  let slug = String(formData.get("slug") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const sort_order = Number(formData.get("sort_order") ?? 0) || 0;
  const service_id = String(formData.get("service_id") ?? "").trim() || null;
  const is_core = formData.get("is_core") === "on";
  const conditional_on =
    String(formData.get("conditional_on") ?? "").trim() || null;

  const newPath =
    "/admin/editor/sections/new" +
    (service_id ? `?service=${service_id}` : "");

  if (!name) fail(newPath, "Name is required.");
  if (!slug) slug = slugify(name);

  const { data, error } = await supabaseAdmin
    .from("sections")
    .insert({
      service_id,
      name,
      slug,
      description,
      sort_order,
      is_core,
      is_active: true,
      conditional_on,
    })
    .select("id")
    .single();

  if (error || !data) fail(newPath, error?.message ?? "Save failed.");

  revalidatePath("/admin/editor/sections");
  if (service_id) revalidatePath(`/admin/editor/services/${service_id}`);
  redirect(`/admin/editor/sections/${data!.id}`);
}

export async function updateSection(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/editor/sections");

  const name = String(formData.get("name") ?? "").trim();
  let slug = String(formData.get("slug") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const sort_order = Number(formData.get("sort_order") ?? 0) || 0;
  const conditional_on =
    String(formData.get("conditional_on") ?? "").trim() || null;
  const is_core = formData.get("is_core") === "on";

  if (!name) fail(`/admin/editor/sections/${id}`, "Name is required.");
  if (!slug) slug = slugify(name);

  const { error } = await supabaseAdmin
    .from("sections")
    .update({
      name,
      slug,
      description,
      sort_order,
      conditional_on,
      is_core,
    })
    .eq("id", id);

  if (error) fail(`/admin/editor/sections/${id}`, error.message);

  revalidatePath(`/admin/editor/sections/${id}`);
  revalidatePath("/admin/editor/sections");
  redirect(`/admin/editor/sections/${id}?saved=1`);
}

export async function toggleSectionActive(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/editor/sections");

  const { data: cur } = await supabaseAdmin
    .from("sections")
    .select("is_active")
    .eq("id", id)
    .single();
  if (!cur) redirect("/admin/editor/sections");

  await supabaseAdmin
    .from("sections")
    .update({ is_active: !cur!.is_active })
    .eq("id", id);

  revalidatePath(`/admin/editor/sections/${id}`);
  revalidatePath("/admin/editor/sections");
  redirect(`/admin/editor/sections/${id}`);
}

export async function deleteSection(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/editor/sections");

  const { data: sec } = await supabaseAdmin
    .from("sections")
    .select("service_id")
    .eq("id", id)
    .single();

  const { error } = await supabaseAdmin.from("sections").delete().eq("id", id);
  if (error) fail(`/admin/editor/sections/${id}`, error.message);

  if (sec?.service_id) {
    revalidatePath(`/admin/editor/services/${sec.service_id}`);
    redirect(`/admin/editor/services/${sec.service_id}?deleted=section`);
  }
  revalidatePath("/admin/editor/sections");
  redirect("/admin/editor/sections?deleted=1");
}
