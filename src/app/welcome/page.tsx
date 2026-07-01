import Link from "next/link";
import { requireClient } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { BrandBackground } from "@/components/BrandBackground";

export default async function WelcomePage() {
  const user = await requireClient();

  const supabase = await createSupabaseServerClient();
  const { data: client } = await supabase
    .from("clients")
    .select("id, client_name, status, selected_service_ids")
    .eq("user_id", user.id)
    .maybeSingle();

  // If they've already picked services, jump them ahead.
  if (client && (client.selected_service_ids?.length ?? 0) > 0) {
    redirect("/onboarding");
  }

  const firstName = (client?.client_name ?? "there").split(" ")[0];

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <BrandBackground />
      <div className="max-w-lg rounded-3xl border border-white/60 bg-white/70 p-10 text-center shadow-xl backdrop-blur-xl">
        <Logo width={220} priority className="mx-auto" />
        <p className="mt-8 text-xs font-medium uppercase tracking-[0.18em] text-brand">
          Welcome aboard
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-ink">
          Hey {firstName} — we&apos;re glad you&apos;re here.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-zinc-600">
          A few quick questions so we can show up sharp on day one. Roughly
          15&nbsp;minutes — we&apos;ll save your progress as you go, so feel free
          to step away and come back any time.
        </p>
        <div className="mt-8">
          <Link
            href="/onboarding/services"
            className="inline-block rounded-md bg-brand px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark"
          >
            Let&apos;s get started
          </Link>
        </div>
        <p className="mt-6 text-xs text-zinc-500">
          Signed in as{" "}
          <span className="font-medium text-zinc-700">{user.email}</span>
        </p>
      </div>
    </main>
  );
}
