"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireClient } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";
import {
  loadSubmission,
  isReadyToSubmit,
  teamEmailHtml,
  webhookPayload,
  submissionEmailRecipients,
} from "@/lib/submission";
import { fanOutSubmissionWebhooks } from "@/lib/webhook";
import { env } from "@/lib/env";

export async function submitOnboarding() {
  const user = await requireClient();
  const supabase = await createSupabaseServerClient();

  const { data: clientRow } = await supabase
    .from("clients")
    .select("id, status")
    .eq("user_id", user.id)
    .single();

  if (!clientRow) {
    redirect("/onboarding?error=" + encodeURIComponent("Account not found."));
  }
  if (clientRow!.status === "complete") {
    redirect("/onboarding"); // already submitted; the page will show the submitted state
  }

  const submission = await loadSubmission(clientRow!.id);
  if (!submission) {
    redirect("/onboarding?error=" + encodeURIComponent("Couldn't load your submission."));
  }

  if (!isReadyToSubmit(submission!)) {
    redirect(
      "/onboarding?error=" +
        encodeURIComponent(
          "Some required questions still need answers — finish those, then come back.",
        ),
    );
  }

  // 1. Mark complete
  const submittedAt = new Date().toISOString();
  const { error: updateErr } = await supabaseAdmin
    .from("clients")
    .update({
      status: "complete",
      submitted_at: submittedAt,
      last_activity_at: submittedAt,
    })
    .eq("id", clientRow!.id);

  if (updateErr) {
    redirect("/onboarding?error=" + encodeURIComponent(updateErr.message));
  }

  const adminUrl = `${env.APP_URL}/admin/clients/${clientRow!.id}`;

  // 2. Send summary email to the assigned AM + shared team inbox (best effort)
  const recipients = submissionEmailRecipients(
    submission!,
    env.TEAM_NOTIFICATION_EMAIL,
  );
  if (recipients.length > 0) {
    await sendEmail({
      to: recipients,
      subject: `New onboarding: ${submission!.client.client_name}`,
      html: teamEmailHtml(submission!, adminUrl),
    });
  }

  // 3. Fan out the submission payload to all configured webhooks (Zapier +
  // Apps Script) in parallel. Best-effort — failures don't block submission.
  await fanOutSubmissionWebhooks(webhookPayload(submission!, adminUrl));

  revalidatePath("/onboarding");
  revalidatePath("/admin");
  redirect("/onboarding");
}
