import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function StandaloneSectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createSupabaseServerClient();

  const { data: sections } = await supabase
    .from("sections")
    .select(
      "id, slug, name, description, sort_order, is_active, is_core, conditional_on, service_id",
    )
    .is("service_id", null)
    .order("sort_order");

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Standalone sections
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            CORE business questions (asked of every client) and conditional
            blocks like Dental campaigns.
          </p>
        </div>
        <Link
          href="/admin/editor/sections/new"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
        >
          + New section
        </Link>
      </div>

      {sp?.deleted && (
        <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Section deleted.
        </div>
      )}

      <ul className="mt-8 divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
        {(sections ?? []).map((s) => (
          <li
            key={s.id}
            className="flex items-center justify-between gap-4 px-4 py-3"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Link
                  href={`/admin/editor/sections/${s.id}`}
                  className="font-medium text-zinc-900 underline-offset-2 hover:underline"
                >
                  {s.name}
                </Link>
                {s.is_core && (
                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-emerald-800">
                    CORE
                  </span>
                )}
                {s.conditional_on && (
                  <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-blue-800">
                    Conditional
                  </span>
                )}
                {!s.is_active && (
                  <span className="inline-flex items-center rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-700">
                    Disabled
                  </span>
                )}
              </div>
              {s.description && (
                <p className="text-xs text-zinc-500">{s.description}</p>
              )}
              <p className="mt-0.5 text-[10px] uppercase tracking-wide text-zinc-400">
                slug: {s.slug} · sort {s.sort_order}
                {s.conditional_on ? ` · when ${s.conditional_on}` : ""}
              </p>
            </div>
            <Link
              href={`/admin/editor/sections/${s.id}`}
              className="text-sm font-medium text-zinc-700 underline-offset-2 hover:underline"
            >
              Edit
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
