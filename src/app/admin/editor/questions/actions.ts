"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { slugify } from "@/lib/slug";

function fail(path: string, msg: string): never {
  redirect(`${path}?error=${encodeURIComponent(msg)}`);
}

const TYPES_WITH_OPTIONS = new Set([
  "select",
  "multi_select",
  "radio",
]);
const TYPES_WITH_CONFIG = new Set(["file", "repeat_group"]);

function parseOptions(raw: string): { value: string; label: string }[] | null {
  if (!raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    for (const o of parsed) {
      if (
        typeof o !== "object" ||
        o == null ||
        typeof (o as { value?: unknown }).value !== "string" ||
        typeof (o as { label?: unknown }).label !== "string"
      ) {
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseConfig(raw: string): Record<string, unknown> | null {
  if (!raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed == null || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function createQuestion(formData: FormData) {
  await requireAdmin();

  const section_id = String(formData.get("section_id") ?? "");
  if (!section_id) redirect("/admin/editor/sections");

  const label = String(formData.get("label") ?? "").trim();
  let slug = String(formData.get("slug") ?? "").trim();
  const helper_text =
    String(formData.get("helper_text") ?? "").trim() || null;
  const placeholder =
    String(formData.get("placeholder") ?? "").trim() || null;
  const question_type = String(formData.get("question_type") ?? "text");
  const is_required = formData.get("is_required") === "on";
  const is_sensitive = formData.get("is_sensitive") === "on";
  const sort_order = Number(formData.get("sort_order") ?? 0) || 0;

  const newPath = `/admin/editor/questions/new?section=${section_id}`;

  if (!label) fail(newPath, "Label is required.");
  if (!slug) slug = slugify(label);

  let options: Array<{ value: string; label: string }> = [];
  if (TYPES_WITH_OPTIONS.has(question_type)) {
    const parsed = parseOptions(String(formData.get("options") ?? "[]"));
    if (parsed === null)
      fail(newPath, "Options must be a JSON array of {value, label} objects.");
    options = parsed!;
  }

  let config: Record<string, unknown> = {};
  if (TYPES_WITH_CONFIG.has(question_type)) {
    const parsed = parseConfig(String(formData.get("config") ?? "{}"));
    if (parsed === null) fail(newPath, "Config must be a JSON object.");
    config = parsed!;
  }

  const { data, error } = await supabaseAdmin
    .from("questions")
    .insert({
      section_id,
      slug,
      label,
      helper_text,
      placeholder,
      question_type,
      options,
      config,
      is_required,
      is_sensitive,
      sort_order,
      is_active: true,
    })
    .select("id")
    .single();

  if (error || !data) fail(newPath, error?.message ?? "Save failed.");

  revalidatePath(`/admin/editor/sections/${section_id}`);
  redirect(`/admin/editor/questions/${data!.id}`);
}

export async function updateQuestion(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/editor/sections");

  const label = String(formData.get("label") ?? "").trim();
  let slug = String(formData.get("slug") ?? "").trim();
  const helper_text =
    String(formData.get("helper_text") ?? "").trim() || null;
  const placeholder =
    String(formData.get("placeholder") ?? "").trim() || null;
  const question_type = String(formData.get("question_type") ?? "text");
  const is_required = formData.get("is_required") === "on";
  const is_sensitive = formData.get("is_sensitive") === "on";
  const sort_order = Number(formData.get("sort_order") ?? 0) || 0;

  if (!label) fail(`/admin/editor/questions/${id}`, "Label is required.");
  if (!slug) slug = slugify(label);

  let options: Array<{ value: string; label: string }> = [];
  if (TYPES_WITH_OPTIONS.has(question_type)) {
    const parsed = parseOptions(String(formData.get("options") ?? "[]"));
    if (parsed === null)
      fail(
        `/admin/editor/questions/${id}`,
        "Options must be a JSON array of {value, label} objects.",
      );
    options = parsed!;
  }

  let config: Record<string, unknown> = {};
  if (TYPES_WITH_CONFIG.has(question_type)) {
    const parsed = parseConfig(String(formData.get("config") ?? "{}"));
    if (parsed === null) fail(`/admin/editor/questions/${id}`, "Config must be a JSON object.");
    config = parsed!;
  }

  const { error, data } = await supabaseAdmin
    .from("questions")
    .update({
      slug,
      label,
      helper_text,
      placeholder,
      question_type,
      options,
      config,
      is_required,
      is_sensitive,
      sort_order,
    })
    .eq("id", id)
    .select("section_id")
    .single();

  if (error) fail(`/admin/editor/questions/${id}`, error.message);

  if (data?.section_id) {
    revalidatePath(`/admin/editor/sections/${data.section_id}`);
  }
  revalidatePath(`/admin/editor/questions/${id}`);
  redirect(`/admin/editor/questions/${id}?saved=1`);
}

export async function toggleQuestionActive(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/editor/sections");

  const { data: cur } = await supabaseAdmin
    .from("questions")
    .select("is_active, section_id")
    .eq("id", id)
    .single();
  if (!cur) redirect("/admin/editor/sections");

  await supabaseAdmin
    .from("questions")
    .update({ is_active: !cur!.is_active })
    .eq("id", id);

  if (cur!.section_id) revalidatePath(`/admin/editor/sections/${cur!.section_id}`);
  revalidatePath(`/admin/editor/questions/${id}`);
  redirect(`/admin/editor/questions/${id}`);
}

export async function deleteQuestion(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/editor/sections");

  const { data: q } = await supabaseAdmin
    .from("questions")
    .select("section_id")
    .eq("id", id)
    .single();

  const { error } = await supabaseAdmin.from("questions").delete().eq("id", id);
  if (error) fail(`/admin/editor/questions/${id}`, error.message);

  if (q?.section_id) {
    revalidatePath(`/admin/editor/sections/${q.section_id}`);
    redirect(`/admin/editor/sections/${q.section_id}?deleted=question`);
  }
  redirect("/admin/editor/sections");
}
