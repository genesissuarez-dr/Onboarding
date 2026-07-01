import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { QuestionTypeFields } from "@/components/editor/QuestionTypeFields";
import {
  updateQuestion,
  toggleQuestionActive,
  deleteQuestion,
} from "../actions";
import { ConfirmDeleteButton } from "@/components/editor/ConfirmDeleteButton";

export default async function QuestionEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createSupabaseServerClient();

  const { data: q } = await supabase
    .from("questions")
    .select(
      "id, section_id, slug, label, helper_text, placeholder, question_type, options, config, is_required, is_sensitive, sort_order, is_active",
    )
    .eq("id", id)
    .maybeSingle();

  if (!q) notFound();

  const { data: section } = await supabase
    .from("sections")
    .select("id, name")
    .eq("id", q.section_id)
    .maybeSingle();

  const options = (Array.isArray(q.options)
    ? q.options
    : []) as { value: string; label: string }[];
  const config = (q.config && typeof q.config === "object"
    ? q.config
    : {}) as Record<string, unknown>;

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <Link
        href={
          section
            ? `/admin/editor/sections/${section.id}`
            : "/admin/editor/sections"
        }
        className="text-sm text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
      >
        ← Back to {section?.name ?? "sections"}
      </Link>

      <header className="mt-4 flex items-start justify-between gap-4">
        <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
          {q.label}
          {!q.is_active && (
            <span className="ml-3 inline-flex items-center rounded-full bg-zinc-200 px-2 py-0.5 text-xs font-medium text-zinc-700">
              Disabled
            </span>
          )}
        </h2>
        <form action={toggleQuestionActive}>
          <input type="hidden" name="id" value={q.id} />
          <button
            type="submit"
            className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-sm transition hover:bg-zinc-50"
          >
            {q.is_active ? "Disable" : "Re-enable"}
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

      <form action={updateQuestion} className="mt-8 space-y-5 rounded-lg border border-zinc-200 bg-white p-5">
        <input type="hidden" name="id" value={q.id} />

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Label</span>
          <input
            type="text"
            name="label"
            defaultValue={q.label}
            required
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Slug</span>
          <input
            type="text"
            name="slug"
            defaultValue={q.slug}
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Helper text</span>
          <textarea
            name="helper_text"
            rows={2}
            defaultValue={q.helper_text ?? ""}
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Placeholder</span>
          <input
            type="text"
            name="placeholder"
            defaultValue={q.placeholder ?? ""}
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <QuestionTypeFields
          initialType={q.question_type}
          initialOptions={options}
          initialConfig={config}
        />

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Sort order</span>
          <input
            type="number"
            name="sort_order"
            defaultValue={q.sort_order}
            className="mt-1 block w-32 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <div className="flex gap-6">
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              name="is_required"
              defaultChecked={q.is_required}
              className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
            />
            Required
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              name="is_sensitive"
              defaultChecked={q.is_sensitive}
              className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
            />
            Sensitive (encrypt + hide from emails)
          </label>
        </div>

        <div className="border-t border-zinc-200 pt-4">
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
          >
            Save changes
          </button>
        </div>
      </form>

      <section className="mt-10 rounded-lg border border-red-200 bg-red-50/40 p-5">
        <h3 className="text-sm font-semibold text-red-800">Danger zone</h3>
        <p className="mt-1 text-xs text-red-700">
          Deleting permanently removes this question and every client&apos;s
          answer to it.
        </p>
        <form action={deleteQuestion} className="mt-3">
          <input type="hidden" name="id" value={q.id} />
          <ConfirmDeleteButton
            message={`Permanently delete question "${q.label}" and all answers?`}
          >
            Permanently delete question
          </ConfirmDeleteButton>
        </form>
      </section>
    </main>
  );
}
