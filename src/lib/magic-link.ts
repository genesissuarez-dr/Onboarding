import "server-only";
import { env } from "@/lib/env";

export function buildMagicLinkUrl(
  hashedToken: string,
  next = "/onboarding",
): string {
  const params = new URLSearchParams({
    token_hash: hashedToken,
    type: "magiclink",
    next,
  });
  return `${env.APP_URL}/auth/confirm?${params.toString()}`;
}
