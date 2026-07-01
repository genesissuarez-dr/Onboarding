import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function EditorHome() {
  const supabase = await createSupabaseServerClient();
  const [{ count: serviceCount }, { count: sectionCount }, { count: questionCount }] =
    await Promise.all([
      supabase.from("services").select("*", { count: "exact", head: true }),
      supabase.from("sections").select("*", { count: "exact", head: true }),
      supabase.from("questions").select("*", { count: "exact", head: true }),
    ]);

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
        Question editor
      </h2>
      <p className="mt-1 text-sm text-zinc-600">
        Add, rename, disable, or reorder anything the client sees. Changes
        apply immediately — no deploy needed.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/admin/editor/services"
          className="rounded-lg border border-zinc-200 bg-white p-5 transition hover:border-zinc-400"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Services
          </p>
          <p className="mt-2 text-3xl font-semibold text-zinc-900">
            {serviceCount ?? 0}
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            The 12 starter services live here. Add new ones, rename, disable,
            or reorder.
          </p>
        </Link>

        <Link
          href="/admin/editor/sections"
          className="rounded-lg border border-zinc-200 bg-white p-5 transition hover:border-zinc-400"
        >
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Standalone sections
          </p>
          <p className="mt-2 text-3xl font-semibold text-zinc-900">
            CORE + conditional
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            CORE business questions and the conditional dental block.
          </p>
        </Link>

        <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
            Totals
          </p>
          <p className="mt-2 text-sm text-zinc-900">
            <strong>{sectionCount ?? 0}</strong> sections ·{" "}
            <strong>{questionCount ?? 0}</strong> questions
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            Drill into a service or standalone section to manage its
            questions.
          </p>
        </div>
      </div>
    </main>
  );
}
