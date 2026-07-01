import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  computeSectionProgress,
  type Answer,
  type Question,
  type Section,
  type StoredFile,
} from "@/lib/questions";
import { SubmitButton } from "./submit-button";

type SectionWithProgress = {
  section: Section;
  progress: ReturnType<typeof computeSectionProgress>;
};

function StatusBadge({
  state,
}: {
  state: "done" | "in_progress" | "not_started";
}) {
  const styles = {
    done: { label: "Done", cls: "bg-emerald-100 text-emerald-800" },
    in_progress: { label: "In progress", cls: "bg-amber-100 text-amber-800" },
    not_started: { label: "Not started", cls: "bg-zinc-100 text-zinc-600" },
  } as const;
  const s = styles[state];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${s.cls}`}
    >
      {s.label}
    </span>
  );
}

function SectionRow({ row }: { row: SectionWithProgress }) {
  const { section, progress } = row;
  const state =
    progress.isComplete
      ? "done"
      : progress.answered > 0
        ? "in_progress"
        : "not_started";
  return (
    <Link
      href={`/onboarding/sections/${section.slug}`}
      className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 bg-white p-4 transition hover:border-zinc-400"
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-zinc-900">
            {section.name}
          </span>
          <StatusBadge state={state} />
        </div>
        {section.description && (
          <p className="mt-1 truncate text-xs text-zinc-500">
            {section.description}
          </p>
        )}
      </div>
      <div className="shrink-0 text-right">
        <div className="text-sm text-zinc-700">
          {progress.answered}/{progress.total}
        </div>
        {progress.requiredTotal > 0 && (
          <div className="text-[10px] uppercase tracking-wide text-zinc-500">
            {progress.requiredAnswered}/{progress.requiredTotal} required
          </div>
        )}
      </div>
    </Link>
  );
}

export default async function OnboardingHome({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const supabase = await createSupabaseServerClient();

  const { data: client } = await supabase
    .from("clients")
    .select("id, client_name, status, selected_service_ids, submitted_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!client) redirect("/welcome");
  if ((client.selected_service_ids?.length ?? 0) === 0) redirect("/welcome");

  // All active sections (CORE + service-attached + conditional)
  const { data: rawSections } = await supabase
    .from("sections")
    .select(
      "id, service_id, slug, name, description, sort_order, is_core, conditional_on",
    )
    .eq("is_active", true)
    .order("sort_order");
  const sections = (rawSections ?? []) as Section[];

  // All questions for all those sections
  const sectionIds = sections.map((s) => s.id);
  const { data: rawQuestions } = await supabase
    .from("questions")
    .select(
      "id, section_id, slug, label, helper_text, placeholder, question_type, options, config, is_required, is_sensitive, sort_order, conditional_on_question_id, conditional_on_value",
    )
    .in(
      "section_id",
      sectionIds.length ? sectionIds : ["00000000-0000-0000-0000-000000000000"],
    )
    .eq("is_active", true)
    .order("sort_order");
  const questions = (rawQuestions ?? []) as Question[];

  const questionsBySection = new Map<string, Question[]>();
  const questionBySlug = new Map<string, Question>();
  for (const q of questions) {
    const list = questionsBySection.get(q.section_id) ?? [];
    list.push(q);
    questionsBySection.set(q.section_id, list);
    questionBySlug.set(q.slug, q);
  }

  // Client's answers and files
  const { data: rawAnswers } = await supabase
    .from("answers")
    .select("id, question_id, value_text, value_json, is_encrypted, is_deleted")
    .eq("client_id", client.id)
    .eq("is_deleted", false);
  const answers = new Map<string, Answer>();
  for (const a of (rawAnswers ?? []) as Answer[]) answers.set(a.question_id, a);

  const { data: rawFiles } = await supabase
    .from("files")
    .select("id, question_id, storage_path, original_filename, size_bytes")
    .eq("client_id", client.id);
  const files = new Map<string, StoredFile[]>();
  for (const f of (rawFiles ?? []) as StoredFile[]) {
    const list = files.get(f.question_id) ?? [];
    list.push(f);
    files.set(f.question_id, list);
  }

  // Evaluate conditional sections — drop them if their trigger doesn't match.
  // Two trigger formats:
  //   "service:slug1,slug2" → fires when any of those services is selected
  //   "question-slug=value" → fires when the answer matches
  function sectionShouldShow(s: Section, selectedSlugs: Set<string>): boolean {
    if (!s.conditional_on) return true;
    if (s.conditional_on.startsWith("service:")) {
      const required = s.conditional_on
        .slice("service:".length)
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      return required.some((slug) => selectedSlugs.has(slug));
    }
    const [triggerSlug, triggerValue] = s.conditional_on.split("=");
    const trigQ = questionBySlug.get(triggerSlug);
    if (!trigQ) return false;
    const trigAns = answers.get(trigQ.id);
    return (trigAns?.value_text ?? "") === triggerValue;
  }

  // Group sections by area
  const selectedServiceIds = new Set<string>(client.selected_service_ids ?? []);

  // Resolve selected services (slugs needed for service-conditional sections + names for headers)
  const { data: services } = await supabase
    .from("services")
    .select("id, slug, name, sort_order")
    .in("id", Array.from(selectedServiceIds))
    .order("sort_order");
  const selectedServiceSlugs = new Set<string>(
    (services ?? []).map((svc) => svc.slug),
  );

  const coreRows: SectionWithProgress[] = [];
  const conditionalRows: SectionWithProgress[] = [];
  const serviceRowsById = new Map<string, SectionWithProgress[]>();

  for (const s of sections) {
    if (!sectionShouldShow(s, selectedServiceSlugs)) continue;
    const qs = questionsBySection.get(s.id) ?? [];
    const progress = computeSectionProgress(qs, answers, files);
    const row = { section: s, progress };
    if (s.service_id) {
      if (!selectedServiceIds.has(s.service_id)) continue;
      const list = serviceRowsById.get(s.service_id) ?? [];
      list.push(row);
      serviceRowsById.set(s.service_id, list);
    } else if (s.is_core) {
      coreRows.push(row);
    } else {
      conditionalRows.push(row);
    }
  }

  // Aggregate progress (counts)
  const allRows: SectionWithProgress[] = [
    ...coreRows,
    ...Array.from(serviceRowsById.values()).flat(),
    ...conditionalRows,
  ];
  const totalSections = allRows.length;
  const doneSections = allRows.filter((r) => r.progress.isComplete).length;

  // Submit gate: CORE needs required answered; service & conditional sections
  // need every question answered.
  const everythingReady =
    totalSections > 0 &&
    allRows.every((r) =>
      r.section.is_core ? r.progress.noBlockers : r.progress.isComplete,
    );
  const everythingDone = totalSections > 0 && doneSections === totalSections;

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <header>
        <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Onboarding overview
        </h2>
        <p className="mt-1 text-sm text-zinc-600">
          {doneSections} of {totalSections} sections complete. Tackle them in
          any order — we save as you go.
        </p>

        {(() => {
          // Progress toward "ready to submit" — CORE counts required questions,
          // service/conditional sections count every question.
          let needed = 0;
          let answered = 0;
          for (const r of allRows) {
            if (r.section.is_core) {
              needed += r.progress.requiredTotal;
              answered += r.progress.requiredAnswered;
            } else {
              needed += r.progress.total;
              answered += r.progress.answered;
            }
          }
          const pct = needed > 0 ? Math.round((answered / needed) * 100) : 0;
          return (
            <div className="mt-5">
              <div className="flex items-end justify-between gap-3">
                <span className="text-xs font-medium uppercase tracking-wide text-zinc-600">
                  {pct}% ready to submit
                </span>
                <span className="text-xs text-zinc-500">
                  {answered} of {needed} answered
                </span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-zinc-200">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-500"
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>
            </div>
          );
        })()}
      </header>

      {sp?.error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}

      {client.status === "complete" && (
        <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-sm font-semibold text-emerald-900">
            You&apos;re submitted — we&apos;ve got everything.
          </p>
          <p className="mt-1 text-xs text-emerald-800">
            Your team is reviewing your answers now and will reach out shortly.
            {client.submitted_at && (
              <>
                {" "}
                Submitted{" "}
                {new Date(client.submitted_at).toLocaleString("en-US", {
                  dateStyle: "long",
                  timeStyle: "short",
                })}
                .
              </>
            )}
          </p>
        </div>
      )}

      <section className="mt-8">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
          Core questions
        </h3>
        <p className="mt-1 text-xs text-zinc-500">
          The stuff every service needs to know about your business.
        </p>
        <div className="mt-3 space-y-2">
          {coreRows.map((r) => (
            <SectionRow key={r.section.id} row={r} />
          ))}
        </div>
      </section>

      {conditionalRows.length > 0 && (
        <section className="mt-10">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
            Additional sections
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            Extra questions based on the services you picked and your industry.
          </p>
          <div className="mt-3 space-y-2">
            {conditionalRows.map((r) => (
              <SectionRow key={r.section.id} row={r} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
          Your services
        </h3>
        <p className="mt-1 text-xs text-zinc-500">
          Questions specific to each service you signed up for.
        </p>
        <div className="mt-4 space-y-6">
          {(services ?? []).map((svc) => {
            const rows = serviceRowsById.get(svc.id) ?? [];
            if (rows.length === 0) return null;
            return (
              <div key={svc.id}>
                <h4 className="text-sm font-medium text-zinc-900">
                  {svc.name}
                </h4>
                <div className="mt-2 space-y-2">
                  {rows.map((r) => (
                    <SectionRow key={r.section.id} row={r} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {client.status !== "complete" && (
        <section className="mt-10 rounded-lg border border-zinc-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-zinc-900">
            {everythingReady ? "All set — ready to submit?" : "Almost there"}
          </h3>
          <p className="mt-1 text-xs text-zinc-600">
            {everythingReady
              ? "When you're ready, hit submit and our team will take it from here."
              : "Finish every section of each service you signed up for. The badges above show what's left."}
          </p>
          <div className="mt-4 flex items-center gap-3">
            <SubmitButton disabled={!everythingReady} />
            <Link
              href="/onboarding/services"
              className="text-xs text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
            >
              Edit selected services
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
