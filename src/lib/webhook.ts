import "server-only";
import { env } from "@/lib/env";

/**
 * POST a JSON payload to a webhook URL. Skipped silently if the URL isn't
 * configured. Best-effort — caller should not block submission on failures.
 */
async function postJsonWebhook(
  url: string | undefined,
  payload: Record<string, unknown>,
  label: string,
): Promise<{ ok: true } | { ok: false; error: string; skipped?: boolean }> {
  if (!url) {
    return { ok: false, error: `${label} URL not set`, skipped: true };
  }
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      redirect: "follow",
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return { ok: false, error: `${res.status} ${res.statusText} — ${text}` };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export function postToZapier(payload: Record<string, unknown>) {
  return postJsonWebhook(env.ZAPIER_WEBHOOK_URL, payload, "ZAPIER_WEBHOOK_URL");
}

export function postToAppsScript(payload: Record<string, unknown>) {
  return postJsonWebhook(
    env.APPS_SCRIPT_WEBHOOK_URL,
    payload,
    "APPS_SCRIPT_WEBHOOK_URL",
  );
}

/** Fire every configured submission webhook in parallel, returning their statuses. */
export async function fanOutSubmissionWebhooks(
  payload: Record<string, unknown>,
) {
  const [zapier, appsScript] = await Promise.all([
    postToZapier(payload),
    postToAppsScript(payload),
  ]);
  return { zapier, appsScript };
}
