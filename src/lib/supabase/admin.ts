import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Admin Supabase client using the service_role key.
 * Bypasses RLS. Use ONLY in server-side code that needs elevated privileges
 * (issuing magic links, sending team emails, admin dashboard reads).
 * NEVER expose to the browser.
 */
export const supabaseAdmin = createClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);
