"use server";
import { redirect } from "next/navigation";
import { requireClient } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function saveServices(formData: FormData) {
  const user = await requireClient();
  const selected = formData.getAll("service").map(String).filter(Boolean);

  if (selected.length === 0) {
    redirect(
      "/onboarding/services?error=" +
        encodeURIComponent("Pick at least one service so we know what to set up."),
    );
  }

  const supabase = await createSupabaseServerClient();

  // Read current status so we don't downgrade a 'complete' client back to 'in_progress'.
  const { data: existing } = await supabase
    .from("clients")
    .select("status")
    .eq("user_id", user.id)
    .single();

  const nextStatus =
    existing?.status === "complete" ? "complete" : "in_progress";

  const { error } = await supabase
    .from("clients")
    .update({
      selected_service_ids: selected,
      last_activity_at: new Date().toISOString(),
      status: nextStatus,
    })
    .eq("user_id", user.id);

  if (error) {
    redirect(
      "/onboarding/services?error=" + encodeURIComponent(error.message),
    );
  }

  redirect("/onboarding");
}
