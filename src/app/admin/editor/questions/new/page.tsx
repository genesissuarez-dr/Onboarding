import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { QuestionTypeFields } from "@/components/editor/QuestionTypeFields";
import { createQuestion } from "../actions";

export default async function NewQuestionPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const sectionId = sp?.section;
  if (!sectionId) notFound();

  const supabase = await createSupabaseServerClient();
  const { data: section } = await supabase
    .from("sections")
    .select("id, name")
    .eq("id", sectionId)
    .maybeSingle();
  if (!section) notFound();

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <Link
        href={`/admin/editor/sections/${section.id}`}
        className="text-sm text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
      >
        ← Back to {section.name}
      </Link>
      <h2 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-900">
        New question
      </h2>
      <p className="mt-1 text-sm text-zinc-600">
        Adding to <strong>{section.name}</strong>.
      </p>

      {sp?.error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}

      <form action={createQuestion} className="mt-8 space-y-5">
        <input type="hidden" name="section_id" value={section.id} />

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Label (the question shown to the client)
          </span>
          <input
            type="text"
            name="label"
            required
            placeholder="e.g. What's your dream episode topic?"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Slug{" "}
            <span className="font-normal text-zinc-400">(auto if blank)</span>
          </span>
          <input
            type="text"
            name="slug"
            placeholder="dream-episode-topic"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Helper text</span>
          <textarea
            name="helper_text"
            rows={2}
            placeholder="Optional. Shown under the label as a hint."
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Placeholder</span>
          <input
            type="text"
            name="placeholder"
            placeholder="Optional. Shown inside the empty input."
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <QuestionTypeFields
          initialType="text"
          initialOptions={[]}
          initialConfig={{}}
        />

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Sort order</span>
          <input
            type="number"
            name="sort_order"
            defaultValue={10}
            className="mt-1 block w-32 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <div className="flex gap-6">
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              name="is_required"
              className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
            />
            Required
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              name="is_sensitive"
              className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
            />
            Sensitive (encrypt + hide from emails)
          </label>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
          >
            Create question
          </button>
        </div>
      </form>
    </main>
  );
}
