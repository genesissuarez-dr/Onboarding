import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  updateSection,
  toggleSectionActive,
  deleteSection,
} from "../actions";
import { ConfirmDeleteButton } from "@/components/editor/ConfirmDeleteButton";

export default async function SectionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createSupabaseServerClient();

  const { data: section } = await supabase
    .from("sections")
    .select(
      "id, service_id, slug, name, description, sort_order, is_active, is_core, conditional_on",
    )
    .eq("id", id)
    .maybeSingle();

  if (!section) notFound();

  const { data: parentService } = section.service_id
    ? await supabase
        .from("services")
        .select("id, name")
        .eq("id", section.service_id)
        .maybeSingle()
    : { data: null };

  const { data: questions } = await supabase
    .from("questions")
    .select(
      "id, slug, label, question_type, is_required, is_sensitive, sort_order, is_active",
    )
    .eq("section_id", id)
    .order("sort_order");

  const backHref = parentService
    ? `/admin/editor/services/${parentService.id}`
    : "/admin/editor/sections";

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href={backHref}
        className="text-sm text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
      >
        ← Back to {parentService ? parentService.name : "standalone sections"}
      </Link>

      <header className="mt-4 flex items-start justify-between gap-4">
        <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
          {section.name}
          {!section.is_active && (
            <span className="ml-3 inline-flex items-center rounded-full bg-zinc-200 px-2 py-0.5 text-xs font-medium text-zinc-700">
              Disabled
            </span>
          )}
        </h2>
        <form action={toggleSectionActive}>
          <input type="hidden" name="id" value={section.id} />
          <button
            type="submit"
            className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-sm transition hover:bg-zinc-50"
          >
            {section.is_active ? "Disable" : "Re-enable"}
          </button>
        </form>
      </header>

      {sp?.saved && (
        <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Saved.
        </div>
      )}
      {sp?.error && (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}

      <form
        action={updateSection}
        className="mt-8 space-y-5 rounded-lg border border-zinc-200 bg-white p-5"
      >
        <input type="hidden" name="id" value={section.id} />

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Section name</span>
          <input
            type="text"
            name="name"
            defaultValue={section.name}
            required
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Slug</span>
          <input
            type="text"
            name="slug"
            defaultValue={section.slug}
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Description</span>
          <textarea
            name="description"
            rows={2}
            defaultValue={section.description ?? ""}
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Sort order</span>
          <input
            type="number"
            name="sort_order"
            defaultValue={section.sort_order}
            className="mt-1 block w-32 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        {!parentService && (
          <>
            <label className="flex items-start gap-3 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-3">
              <input
                type="checkbox"
                name="is_core"
                defaultChecked={section.is_core}
                className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
              />
              <span className="text-sm text-zinc-700">CORE section</span>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-zinc-700">
                Conditional rule
              </span>
              <input
                type="text"
                name="conditional_on"
                defaultValue={section.conditional_on ?? ""}
                placeholder="e.g. is-dental=yes"
                className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
              />
            </label>
          </>
        )}

        <div className="border-t border-zinc-200 pt-4">
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
          >
            Save changes
          </button>
        </div>
      </form>

      {/* Questions */}
      <section className="mt-10">
        <div className="flex items-end justify-between gap-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
            Questions in this section ({questions?.length ?? 0})
          </h3>
          <Link
            href={`/admin/editor/questions/new?section=${section.id}`}
            className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-sm transition hover:bg-zinc-50"
          >
            + Add question
          </Link>
        </div>
        <ul className="mt-3 divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
          {(questions ?? []).length === 0 ? (
            <li className="p-4 text-sm text-zinc-500">No questions yet.</li>
          ) : (
            (questions ?? []).map((q) => (
              <li
                key={q.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/editor/questions/${q.id}`}
                      className="text-sm font-medium text-zinc-900 underline-offset-2 hover:underline"
                    >
                      {q.label}
                    </Link>
                    {q.is_required && (
                      <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-700">
                        Required
                      </span>
                    )}
                    {q.is_sensitive && (
                      <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-800">
                        Sensitive
                      </span>
                    )}
                    {!q.is_active && (
                      <span className="inline-flex items-center rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-700">
                        Disabled
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] uppercase tracking-wide text-zinc-400">
                    {q.question_type} · slug: {q.slug} · sort {q.sort_order}
                  </p>
                </div>
                <Link
                  href={`/admin/editor/questions/${q.id}`}
                  className="text-xs font-medium text-zinc-700 underline-offset-2 hover:underline"
                >
                  Edit
                </Link>
              </li>
            ))
          )}
        </ul>
      </section>

      {/* Danger zone */}
      <section className="mt-10 rounded-lg border border-red-200 bg-red-50/40 p-5">
        <h3 className="text-sm font-semibold text-red-800">Danger zone</h3>
        <p className="mt-1 text-xs text-red-700">
          Deleting permanently removes this section, its questions, and every
          client&apos;s answers to them.
        </p>
        <form action={deleteSection} className="mt-3">
          <input type="hidden" name="id" value={section.id} />
          <ConfirmDeleteButton
            message={`Permanently delete section "${section.name}" and ALL of its questions and client answers?`}
          >
            Permanently delete section
          </ConfirmDeleteButton>
        </form>
      </section>
    </main>
  );
}
