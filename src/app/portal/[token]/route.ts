import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { buildMagicLinkUrl } from "@/lib/magic-link";
import { env } from "@/lib/env";

/**
 * Persistent portal URL. The same token can be used until the client submits.
 *
 *   GET /portal/{portal_token}
 *
 * If the client is mid-flow, we mint a fresh Supabase OTP behind the scenes
 * and bounce them through /auth/confirm to set the session cookie.
 *
 * If the client has already submitted, we show a "submitted" thank-you page
 * (no auto sign-in).
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const origin = new URL(request.url).origin;

  if (!token) {
    return NextResponse.redirect(`${origin}/portal/invalid`);
  }

  const { data: client } = await supabaseAdmin
    .from("clients")
    .select("id, client_email, status")
    .eq("portal_token", token)
    .maybeSingle();

  if (!client) {
    return NextResponse.redirect(`${origin}/portal/invalid`);
  }

  if (client.status === "complete") {
    return NextResponse.redirect(`${origin}/portal/submitted`);
  }

  // Mint a fresh Supabase magic-link token tied to the client's email,
  // then redirect through /auth/confirm to set the session cookie.
  const { data: linkData, error } = await supabaseAdmin.auth.admin.generateLink(
    {
      type: "magiclink",
      email: client.client_email,
      options: {
        redirectTo: `${env.APP_URL}/onboarding`,
      },
    },
  );

  if (error || !linkData?.properties?.hashed_token) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(
        "Something went wrong signing you in. Please reach out to your account manager.",
      )}`,
    );
  }

  const confirmUrl = buildMagicLinkUrl(
    linkData.properties.hashed_token,
    "/onboarding",
  );

  return NextResponse.redirect(confirmUrl);
}
