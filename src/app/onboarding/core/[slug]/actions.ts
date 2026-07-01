"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireClient } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { encryptSensitive } from "@/lib/crypto";
import type { Question } from "@/lib/questions";

async function getClientId() {
  const user = await requireClient();
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("clients")
    .select("id")
    .eq("user_id", user.id)
    .single();
  if (!data) throw new Error("Client row not found.");
  return { clientId: data.id, supabase };
}

export async function saveCoreSection(formData: FormData) {
  const sectionSlug = String(formData.get("__section_slug") ?? "");
  if (!sectionSlug) redirect("/onboarding/core");

  const { clientId, supabase } = await getClientId();

  // Load the section and its questions
  const { data: section } = await supabase
    .from("sections")
    .select("id, slug")
    .eq("slug", sectionSlug)
    .eq("is_core", true)
    .single();

  if (!section) redirect("/onboarding/core");

  const { data: rawQuestions } = await supabase
    .from("questions")
    .select(
      "id, slug, label, question_type, is_required, is_sensitive, options, config",
    )
    .eq("section_id", section!.id)
    .eq("is_active", true);

  const questions = (rawQuestions ?? []) as unknown as Question[];

  const upserts: Array<{
    client_id: string;
    question_id: string;
    value_text: string | null;
    value_json: unknown;
    is_encrypted: boolean;
    is_deleted: boolean;
    updated_at: string;
  }> = [];

  for (const q of questions) {
    const name = `q:${q.id}`;
    const t = q.question_type;

    let valueText: string | null = null;
    let valueJson: unknown = null;
    let encrypted = false;

    switch (t) {
      case "text":
      case "textarea":
      case "email":
      case "tel":
      case "url":
      case "number":
      case "date":
      case "color":
      case "select":
      case "radio": {
        const raw = formData.get(name);
        valueText = raw == null || raw === "" ? null : String(raw);
        break;
      }

      case "checkbox": {
        valueText = formData.get(name) === "yes" ? "yes" : "no";
        break;
      }

      case "multi_select": {
        const all = formData.getAll(name).map(String).filter(Boolean);
        valueJson = all;
        break;
      }

      case "address": {
        const street = String(formData.get(`${name}:street`) ?? "").trim();
        const city = String(formData.get(`${name}:city`) ?? "").trim();
        const state = String(formData.get(`${name}:state`) ?? "").trim();
        const zip = String(formData.get(`${name}:zip`) ?? "").trim();
        if (street || city || state || zip) {
          valueJson = { street, city, state, zip };
        }
        break;
      }

      case "schedule": {
        const raw = String(formData.get(name) ?? "");
        if (raw) {
          try {
            valueJson = JSON.parse(raw);
          } catch {
            valueJson = null;
          }
        }
        break;
      }

      case "credential_group": {
        const url = String(formData.get(`${name}:url`) ?? "").trim();
        const username = String(formData.get(`${name}:username`) ?? "").trim();
        const password = String(formData.get(`${name}:password`) ?? "");
        if (url || username || password) {
          const json = JSON.stringify({ url, username, password });
          // Encrypt with app-layer key. Stored as value_text.
          valueText = encryptSensitive(json);
          encrypted = true;
        }
        break;
      }

      case "file":
        // Files are handled separately via direct storage upload — skip here.
        continue;

      default:
        continue;
    }

    upserts.push({
      client_id: clientId,
      question_id: q.id,
      value_text: valueText,
      value_json: valueJson,
      is_encrypted: encrypted,
      is_deleted: false,
      updated_at: new Date().toISOString(),
    });
  }

  if (upserts.length > 0) {
    // Use admin client so credential encryption doesn't run into RLS edge cases
    // for upsert-via-anon; the user_id check is enforced by us above.
    const { error } = await supabaseAdmin
      .from("answers")
      .upsert(upserts, { onConflict: "client_id,question_id" });

    if (error) {
      redirect(
        `/onboarding/core/${sectionSlug}?error=` +
          encodeURIComponent(error.message),
      );
    }
  }

  // Make sure the client's last_activity / status reflects the save.
  await supabaseAdmin
    .from("clients")
    .update({
      last_activity_at: new Date().toISOString(),
      status: "in_progress",
    })
    .eq("id", clientId)
    .neq("status", "complete");

  revalidatePath("/onboarding/core");
  redirect("/onboarding/core");
}

export async function recordFile(params: {
  questionId: string;
  storagePath: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
}): Promise<
  | { ok: true; file: { id: string; original_filename: string; size_bytes: number | null } }
  | { ok: false; error: string }
> {
  const { clientId } = await getClientId();
  const { data, error } = await supabaseAdmin
    .from("files")
    .insert({
      client_id: clientId,
      question_id: params.questionId,
      storage_path: params.storagePath,
      original_filename: params.originalFilename,
      mime_type: params.mimeType,
      size_bytes: params.sizeBytes,
    })
    .select("id, original_filename, size_bytes")
    .single();
  if (error || !data) return { ok: false, error: error?.message ?? "Failed to save file." };
  return { ok: true, file: data };
}

export async function deleteFile(
  fileId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { clientId } = await getClientId();
  // Load to verify ownership + get path
  const { data: file } = await supabaseAdmin
    .from("files")
    .select("id, storage_path, client_id")
    .eq("id", fileId)
    .single();
  if (!file || file.client_id !== clientId) {
    return { ok: false, error: "File not found." };
  }
  // Remove from storage (best effort)
  await supabaseAdmin.storage.from("client-uploads").remove([file.storage_path]);
  const { error } = await supabaseAdmin.from("files").delete().eq("id", fileId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
