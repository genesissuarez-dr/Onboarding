"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { slugify } from "@/lib/slug";

function fail(path: string, msg: string): never {
  redirect(`${path}?error=${encodeURIComponent(msg)}`);
}

export async function createService(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  let slug = String(formData.get("slug") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const sort_order = Number(formData.get("sort_order") ?? 0) || 0;
  const is_conditional = formData.get("is_conditional") === "on";
  const condition_field =
    String(formData.get("condition_field") ?? "").trim() || null;

  if (!name) fail("/admin/editor/services/new", "Name is required.");
  if (!slug) slug = slugify(name);

  const { data, error } = await supabaseAdmin
    .from("services")
    .insert({
      name,
      slug,
      description,
      sort_order,
      is_active: true,
      is_conditional,
      condition_field: is_conditional ? condition_field : null,
    })
    .select("id")
    .single();

  if (error || !data) fail("/admin/editor/services/new", error?.message ?? "Save failed.");

  revalidatePath("/admin/editor/services");
  redirect(`/admin/editor/services/${data!.id}`);
}

export async function updateService(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/editor/services");

  const name = String(formData.get("name") ?? "").trim();
  let slug = String(formData.get("slug") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const sort_order = Number(formData.get("sort_order") ?? 0) || 0;
  const is_conditional = formData.get("is_conditional") === "on";
  const condition_field =
    String(formData.get("condition_field") ?? "").trim() || null;

  if (!name) fail(`/admin/editor/services/${id}`, "Name is required.");
  if (!slug) slug = slugify(name);

  const { error } = await supabaseAdmin
    .from("services")
    .update({
      name,
      slug,
      description,
      sort_order,
      is_conditional,
      condition_field: is_conditional ? condition_field : null,
    })
    .eq("id", id);

  if (error) fail(`/admin/editor/services/${id}`, error.message);

  revalidatePath(`/admin/editor/services`);
  revalidatePath(`/admin/editor/services/${id}`);
  redirect(`/admin/editor/services/${id}?saved=1`);
}

export async function toggleServiceActive(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/editor/services");

  const { data: cur } = await supabaseAdmin
    .from("services")
    .select("is_active")
    .eq("id", id)
    .single();
  if (!cur) redirect("/admin/editor/services");

  await supabaseAdmin
    .from("services")
    .update({ is_active: !cur!.is_active })
    .eq("id", id);

  revalidatePath(`/admin/editor/services`);
  revalidatePath(`/admin/editor/services/${id}`);
  redirect(`/admin/editor/services/${id}`);
}

export async function deleteService(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/editor/services");

  const { error } = await supabaseAdmin.from("services").delete().eq("id", id);
  if (error) fail(`/admin/editor/services/${id}`, error.message);

  revalidatePath(`/admin/editor/services`);
  redirect("/admin/editor/services?deleted=1");
}
