import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireClient } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { QuestionField } from "@/components/question/QuestionField";
import type {
  Answer,
  Question,
  Section,
  StoredFile,
} from "@/lib/questions";
import { saveSection, recordFile, deleteFile } from "./actions";

export default async function SectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const user = await requireClient();
  const supabase = await createSupabaseServerClient();

  const { data: client } = await supabase
    .from("clients")
    .select("id, selected_service_ids")
    .eq("user_id", user.id)
    .single();
  if (!client) notFound();

  const { data: rawSection } = await supabase
    .from("sections")
    .select(
      "id, service_id, slug, name, description, sort_order, is_core, conditional_on",
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (!rawSection) notFound();
  const section = rawSection as Section;

  // Authorization: client must either be looking at a CORE/conditional section,
  // OR a section that belongs to one of their selected services.
  if (
    section.service_id &&
    !(client.selected_service_ids ?? []).includes(section.service_id)
  ) {
    redirect("/onboarding");
  }

  // If this is a conditional section, make sure the trigger condition holds.
  //   "service:slug1,slug2" → client must have at least one of those services selected
  //   "question-slug=value" → that answer must match
  if (section.conditional_on) {
    if (section.conditional_on.startsWith("service:")) {
      const required = section.conditional_on
        .slice("service:".length)
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const { data: selectedServices } = await supabase
        .from("services")
        .select("slug")
        .in("id", client.selected_service_ids ?? []);
      const selectedSlugs = new Set(
        (selectedServices ?? []).map((s) => s.slug),
      );
      if (!required.some((slug) => selectedSlugs.has(slug))) {
        redirect("/onboarding");
      }
    } else {
      const [triggerSlug, triggerValue] = section.conditional_on.split("=");
      const { data: trigQ } = await supabase
        .from("questions")
        .select("id")
        .eq("slug", triggerSlug)
        .maybeSingle();
      if (trigQ) {
        const { data: trigAns } = await supabase
          .from("answers")
          .select("value_text")
          .eq("client_id", client.id)
          .eq("question_id", trigQ.id)
          .maybeSingle();
        if (trigAns?.value_text !== triggerValue) {
          redirect("/onboarding");
        }
      } else {
        redirect("/onboarding");
      }
    }
  }

  const { data: rawQuestions } = await supabase
    .from("questions")
    .select(
      "id, section_id, slug, label, helper_text, placeholder, question_type, options, config, is_required, is_sensitive, sort_order, conditional_on_question_id, conditional_on_value",
    )
    .eq("section_id", section.id)
    .eq("is_active", true)
    .order("sort_order");
  const questions = (rawQuestions ?? []) as Question[];

  const qIds = questions.map((q) => q.id);

  const { data: rawAnswers } = await supabase
    .from("answers")
    .select("id, question_id, value_text, value_json, is_encrypted, is_deleted")
    .eq("client_id", client.id)
    .in(
      "question_id",
      qIds.length ? qIds : ["00000000-0000-0000-0000-000000000000"],
    )
    .eq("is_deleted", false);
  const answers = new Map<string, Answer>();
  for (const a of (rawAnswers ?? []) as Answer[]) answers.set(a.question_id, a);

  const { data: rawFiles } = await supabase
    .from("files")
    .select("id, question_id, storage_path, original_filename, size_bytes")
    .eq("client_id", client.id)
    .in(
      "question_id",
      qIds.length ? qIds : ["00000000-0000-0000-0000-000000000000"],
    );
  const files = new Map<string, StoredFile[]>();
  for (const f of (rawFiles ?? []) as StoredFile[]) {
    const list = files.get(f.question_id) ?? [];
    list.push(f);
    files.set(f.question_id, list);
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <Link
        href="/onboarding"
        className="text-sm text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
      >
        ← All sections
      </Link>

      <h2 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-900">
        {section.name}
      </h2>
      {section.description && (
        <p className="mt-1 text-sm text-zinc-600">{section.description}</p>
      )}

      {sp?.error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}

      <form action={saveSection} className="mt-8 space-y-7">
        <input type="hidden" name="__section_slug" value={section.slug} />

        {questions.map((q) => (
          <QuestionField
            key={q.id}
            question={q}
            answer={answers.get(q.id)}
            files={files.get(q.id)}
            clientId={client.id}
            recordFile={recordFile}
            deleteFile={deleteFile}
          />
        ))}

        <div className="flex items-center justify-between border-t border-zinc-200 pt-6">
          <Link
            href="/onboarding"
            className="text-sm text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
          >
            Save &amp; come back later
          </Link>
          <button
            type="submit"
            className="rounded-md bg-brand px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark"
          >
            Save section
          </button>
        </div>
      </form>
    </main>
  );
}
