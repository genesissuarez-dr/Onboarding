import "server-only";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type Role = "admin" | "am" | "client";

export type AppUser = {
  id: string;
  email: string | null;
  role: Role | null;
  fullName: string | null;
  initials: string | null;
};

export async function getCurrentUser(): Promise<AppUser | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: appUser } = await supabase
    .from("app_users")
    .select("role, full_name, initials")
    .eq("id", user.id)
    .maybeSingle();

  return {
    id: user.id,
    email: user.email ?? null,
    role: (appUser?.role as Role | undefined) ?? null,
    fullName: appUser?.full_name ?? null,
    initials: appUser?.initials ?? null,
  };
}

/** Owner-only (admin). Used for the question editor and team management. */
export async function requireAdmin(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "admin") return user;
  if (user.role === "am") redirect("/admin");
  if (user.role === "client") redirect("/welcome");
  redirect("/login"); // unknown/empty role — never loop
}

/** Any staff member — owner or account manager. Used for the dashboard + client work. */
export async function requireStaff(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "admin" || user.role === "am") return user;
  if (user.role === "client") redirect("/welcome");
  redirect("/login"); // unknown/empty role — never loop
}

export async function requireClient(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "client") return user;
  if (user.role === "admin" || user.role === "am") redirect("/admin");
  redirect("/login"); // unknown/empty role — never loop
}
