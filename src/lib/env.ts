import "server-only";
import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(1).optional(),
  TEAM_NOTIFICATION_EMAIL: z.string().email().optional(),
  ZAPIER_WEBHOOK_URL: z.string().url().optional().or(z.literal("")),
  APPS_SCRIPT_WEBHOOK_URL: z.string().url().optional().or(z.literal("")),
  CREDENTIAL_ENCRYPTION_KEY: z.string().length(64).optional(),
  APP_URL: z.string().url().default("http://localhost:3000"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
    .join("\n");
  throw new Error(
    `Invalid environment variables. Check your .env.local file:\n${issues}`,
  );
}

export const env = parsed.data;
