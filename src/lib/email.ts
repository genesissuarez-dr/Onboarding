import "server-only";
import { Resend } from "resend";
import { env } from "@/lib/env";

let resendInstance: Resend | null = null;
function getResend(): Resend | null {
  if (!env.RESEND_API_KEY) return null;
  if (!resendInstance) resendInstance = new Resend(env.RESEND_API_KEY);
  return resendInstance;
}

const FROM =
  env.EMAIL_FROM ?? "Digital Resource <onboarding@resend.dev>";

type SendArgs = {
  to: string | string[];
  subject: string;
  html: string;
};

export async function sendEmail({ to, subject, html }: SendArgs): Promise<
  | { ok: true; id: string }
  | { ok: false; error: string; skipped?: boolean }
> {
  const resend = getResend();
  if (!resend) {
    return { ok: false, error: "RESEND_API_KEY not set", skipped: true };
  }
  const { data, error } = await resend.emails.send({
    from: FROM,
    to,
    subject,
    html,
  });
  if (error) {
    return { ok: false, error: error.message ?? String(error) };
  }
  return { ok: true, id: data?.id ?? "" };
}

export function magicLinkEmailHtml({
  clientName,
  magicLink,
}: {
  clientName: string;
  magicLink: string;
}): string {
  return `
<!doctype html>
<html>
<body style="margin:0;padding:0;background:#fafafa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;background:#fafafa;">
    <tr>
      <td align="center">
        <table role="presentation" width="520" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;padding:40px;border:1px solid #e4e4e7;">
          <tr><td>
            <p style="margin:0 0 4px;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#71717a;">Digital Resource</p>
            <h1 style="margin:0 0 16px;font-size:22px;letter-spacing:-0.01em;color:#18181b;">Welcome, ${escapeHtml(clientName)}.</h1>
            <p style="margin:0 0 24px;font-size:15px;line-height:1.55;color:#3f3f46;">
              Hey there — we're so glad to have you on board. Your onboarding portal is ready when you are.
              Tap the button below to jump in. It'll remember where you left off if you need to come back.
            </p>
            <p style="margin:0 0 24px;">
              <a href="${magicLink}" style="display:inline-block;background:#f09018;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-size:14px;font-weight:600;">
                Open the portal
              </a>
            </p>
            <p style="margin:0 0 8px;font-size:13px;color:#71717a;">
              This link signs you in automatically — no password needed.
            </p>
            <p style="margin:0;font-size:13px;color:#71717a;">
              Anything weird? Just reply to this email.
            </p>
          </td></tr>
        </table>
        <p style="margin:20px 0 0;font-size:11px;color:#a1a1aa;">Sent by Digital Resource · yourdigitalresource.com</p>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
