import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type {
  Answer,
  Question,
  Section,
  StoredFile,
} from "@/lib/questions";
import { computeSectionProgress } from "@/lib/questions";
import { parseBasecampUrl } from "@/lib/basecamp";

export type LoadedSubmission = {
  client: {
    id: string;
    client_name: string;
    client_email: string;
    industry_hint: string | null;
    is_stretch_zone: boolean;
    status: "not_started" | "in_progress" | "complete";
    selected_service_ids: string[];
    submitted_at: string | null;
    basecamp_project_url: string | null;
    assigned_am: string | null;
  };
  assignedAm: {
    id: string;
    name: string | null;
    initials: string | null;
    email: string | null;
  } | null;
  services: Array<{ id: string; slug: string; name: string }>;
  sections: Section[];
  questions: Question[];
  answers: Map<string, Answer>;
  files: Map<string, StoredFile[]>;
  questionBySlug: Map<string, Question>;
  questionsBySection: Map<string, Question[]>;
};

/**
 * Load every piece of the client's submission in one shot.
 * Uses the admin client so we can read across answers/files without RLS dance.
 */
export async function loadSubmission(
  clientId: string,
): Promise<LoadedSubmission | null> {
  const { data: client } = await supabaseAdmin
    .from("clients")
    .select(
      "id, client_name, client_email, industry_hint, is_stretch_zone, status, selected_service_ids, submitted_at, basecamp_project_url, assigned_am",
    )
    .eq("id", clientId)
    .maybeSingle();

  if (!client) return null;

  // Resolve the assigned AM's name/initials/email (for routing).
  let assignedAm: LoadedSubmission["assignedAm"] = null;
  if (client.assigned_am) {
    const { data: amUser } = await supabaseAdmin
      .from("app_users")
      .select("full_name, initials")
      .eq("id", client.assigned_am)
      .maybeSingle();
    const { data: amAuth } = await supabaseAdmin.auth.admin.getUserById(
      client.assigned_am,
    );
    assignedAm = {
      id: client.assigned_am,
      name: amUser?.full_name ?? null,
      initials: amUser?.initials ?? null,
      email: amAuth?.user?.email ?? null,
    };
  }

  const { data: rawServices } = await supabaseAdmin
    .from("services")
    .select("id, slug, name, sort_order")
    .in("id", client.selected_service_ids ?? [])
    .order("sort_order");

  const { data: rawSections } = await supabaseAdmin
    .from("sections")
    .select(
      "id, service_id, slug, name, description, sort_order, is_core, conditional_on",
    )
    .eq("is_active", true)
    .order("sort_order");
  const sections = (rawSections ?? []) as Section[];

  const sectionIds = sections.map((s) => s.id);
  const { data: rawQuestions } = await supabaseAdmin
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

  const { data: rawAnswers } = await supabaseAdmin
    .from("answers")
    .select("id, question_id, value_text, value_json, is_encrypted, is_deleted")
    .eq("client_id", clientId)
    .eq("is_deleted", false);
  const answers = new Map<string, Answer>();
  for (const a of (rawAnswers ?? []) as Answer[]) answers.set(a.question_id, a);

  const { data: rawFiles } = await supabaseAdmin
    .from("files")
    .select("id, question_id, storage_path, original_filename, size_bytes")
    .eq("client_id", clientId);
  const files = new Map<string, StoredFile[]>();
  for (const f of (rawFiles ?? []) as StoredFile[]) {
    const list = files.get(f.question_id) ?? [];
    list.push(f);
    files.set(f.question_id, list);
  }

  const questionBySlug = new Map<string, Question>();
  const questionsBySection = new Map<string, Question[]>();
  for (const q of questions) {
    questionBySlug.set(q.slug, q);
    const list = questionsBySection.get(q.section_id) ?? [];
    list.push(q);
    questionsBySection.set(q.section_id, list);
  }

  return {
    client: {
      ...client,
      selected_service_ids: client.selected_service_ids ?? [],
    } as LoadedSubmission["client"],
    assignedAm,
    services: rawServices ?? [],
    sections,
    questions,
    answers,
    files,
    questionBySlug,
    questionsBySection,
  };
}

/** Sections that actually apply to this client (CORE + selected services + conditionals that fire) */
export function applicableSections(s: LoadedSubmission): Section[] {
  const selected = new Set(s.client.selected_service_ids);
  const selectedServiceSlugs = new Set(s.services.map((svc) => svc.slug));
  return s.sections.filter((sec) => {
    // Conditional gate — two flavours supported:
    //   "service:slug1,slug2"  → show if any of those services is selected
    //   "question-slug=value"  → show if the answer to that question matches
    if (sec.conditional_on) {
      if (sec.conditional_on.startsWith("service:")) {
        const required = sec.conditional_on
          .slice("service:".length)
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
        if (!required.some((slug) => selectedServiceSlugs.has(slug))) return false;
      } else {
        const [triggerSlug, triggerValue] = sec.conditional_on.split("=");
        const trigQ = s.questionBySlug.get(triggerSlug);
        if (!trigQ) return false;
        const trigAns = s.answers.get(trigQ.id);
        if ((trigAns?.value_text ?? "") !== triggerValue) return false;
      }
    }
    if (sec.service_id) return selected.has(sec.service_id);
    return true; // CORE or a conditional section that passed
  });
}

/**
 * Submit gate.
 * - CORE sections: all required questions must be answered (optional can stay empty).
 * - Service & conditional sections: every question must be answered (we treat
 *   the whole service section as needing to be filled, since the client signed
 *   up for the service).
 */
export function isReadyToSubmit(s: LoadedSubmission): boolean {
  const sections = applicableSections(s);
  if (sections.length === 0) return false;
  for (const sec of sections) {
    const qs = s.questionsBySection.get(sec.id) ?? [];
    const progress = computeSectionProgress(qs, s.answers, s.files);
    if (sec.is_core) {
      if (!progress.noBlockers) return false;
    } else {
      if (!progress.isComplete) return false;
    }
  }
  return true;
}

/** Format a single answer as a human-readable string. Returns null if no answer. */
export function formatAnswer(q: Question, s: LoadedSubmission): string | null {
  if (q.is_sensitive) return "🔒 Available in the admin dashboard";
  if (q.question_type === "file") {
    const list = s.files.get(q.id) ?? [];
    if (list.length === 0) return null;
    return list.map((f) => f.original_filename).join(", ");
  }
  const a = s.answers.get(q.id);
  if (!a) return null;

  switch (q.question_type) {
    case "checkbox":
      return a.value_text === "yes" ? "Yes" : "No";
    case "multi_select": {
      const arr = Array.isArray(a.value_json) ? (a.value_json as string[]) : [];
      if (arr.length === 0) return null;
      const labels = arr.map((v) => {
        const opt = q.options.find((o) => o.value === v);
        return opt?.label ?? v;
      });
      return labels.join(", ");
    }
    case "select":
    case "radio": {
      const opt = q.options.find((o) => o.value === a.value_text);
      return opt?.label ?? a.value_text;
    }
    case "address": {
      const addr = a.value_json as
        | { street?: string; city?: string; state?: string; zip?: string }
        | null;
      if (!addr) return null;
      return [addr.street, addr.city, addr.state, addr.zip]
        .filter(Boolean)
        .join(", ");
    }
    case "schedule": {
      const sched = a.value_json as Record<
        string,
        { open: boolean; start: string; end: string }
      > | null;
      if (!sched) return null;
      const order = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
      const labels: Record<string, string> = {
        mon: "Mon",
        tue: "Tue",
        wed: "Wed",
        thu: "Thu",
        fri: "Fri",
        sat: "Sat",
        sun: "Sun",
      };
      const open = order
        .filter((d) => sched[d]?.open)
        .map((d) => `${labels[d]} ${sched[d].start}–${sched[d].end}`);
      const closed = order.filter((d) => !sched[d]?.open).map((d) => labels[d]);
      return [
        open.length ? open.join(", ") : "—",
        closed.length ? `Closed: ${closed.join(", ")}` : "",
      ]
        .filter(Boolean)
        .join(" · ");
    }
    case "repeat_group": {
      const items = Array.isArray(a.value_json)
        ? (a.value_json as Array<Record<string, string>>)
        : [];
      if (items.length === 0) return null;
      return items
        .map(
          (it, i) =>
            `#${i + 1}: ` +
            Object.entries(it)
              .filter(([, v]) => v && v.length > 0)
              .map(([k, v]) => `${k}=${v}`)
              .join(", "),
        )
        .join(" | ");
    }
    default:
      return a.value_text ?? null;
  }
}

/** Build the team email summary HTML. Sensitive answers are masked. */
export function teamEmailHtml(s: LoadedSubmission, adminUrl: string): string {
  const applicable = applicableSections(s);
  const sectionHtml = applicable
    .map((sec) => {
      const qs = s.questionsBySection.get(sec.id) ?? [];
      const rows = qs
        .map((q) => {
          const val = formatAnswer(q, s);
          if (val === null) return null;
          const safeLabel = escape(q.label);
          const safeVal = escape(val);
          return `<tr><td style="padding:6px 12px;color:#52525b;font-size:13px;vertical-align:top;width:38%;">${safeLabel}</td><td style="padding:6px 12px;color:#18181b;font-size:13px;vertical-align:top;">${safeVal}</td></tr>`;
        })
        .filter(Boolean)
        .join("\n");
      if (!rows) return "";
      return `
        <h3 style="margin:24px 0 8px;font-size:14px;color:#3f3f46;text-transform:uppercase;letter-spacing:0.06em;">${escape(sec.name)}</h3>
        <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;background:#fafafa;border-radius:8px;overflow:hidden;">
          ${rows}
        </table>`;
    })
    .filter(Boolean)
    .join("\n");

  const servicesList = s.services
    .map((svc) => `<li style="margin-bottom:4px;">${escape(svc.name)}</li>`)
    .join("");

  return `
<!doctype html>
<html><body style="margin:0;padding:0;background:#fafafa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:40px 0;background:#fafafa;">
    <tr><td align="center">
      <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;padding:32px;border:1px solid #e4e4e7;text-align:left;">
        <tr><td>
          <p style="margin:0 0 4px;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#71717a;">New onboarding submission</p>
          <h1 style="margin:0 0 8px;font-size:22px;color:#18181b;">${escape(s.client.client_name)}</h1>
          <p style="margin:0;color:#52525b;font-size:14px;">${escape(s.client.client_email)}${s.client.industry_hint ? ` · ${escape(s.client.industry_hint)}` : ""}${s.client.is_stretch_zone ? " · Stretch Zone" : ""}</p>
          <p style="margin:12px 0 0;font-size:13px;color:#71717a;">Submitted ${new Date().toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" })}</p>

          <p style="margin:24px 0 8px;font-size:14px;color:#3f3f46;text-transform:uppercase;letter-spacing:0.06em;">Services signed up for</p>
          <ul style="margin:0;padding-left:18px;font-size:14px;color:#18181b;">${servicesList}</ul>

          ${sectionHtml}

          <p style="margin:32px 0 0;padding:12px;background:#fef3c7;border-radius:8px;font-size:13px;color:#854d0e;">
            🔒 Sensitive credentials (logins, passwords, API access) are <strong>not</strong> included here. They're available in the admin dashboard.
          </p>

          <p style="margin:24px 0 0;">
            <a href="${adminUrl}" style="display:inline-block;background:#f09018;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:13px;font-weight:600;">Open in admin dashboard</a>
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`.trim();
}

/** Build the Zapier webhook JSON payload. Excludes sensitive answers. */
export function webhookPayload(
  s: LoadedSubmission,
  adminUrl: string,
): Record<string, unknown> {
  const applicable = applicableSections(s);
  const sectionPayloads = applicable.map((sec) => {
    const qs = s.questionsBySection.get(sec.id) ?? [];
    const answers = qs
      .filter((q) => !q.is_sensitive)
      .map((q) => ({
        question_slug: q.slug,
        question_label: q.label,
        question_type: q.question_type,
        value: formatAnswer(q, s),
      }))
      .filter((row) => row.value !== null);
    return {
      section_slug: sec.slug,
      section_name: sec.name,
      is_core: sec.is_core,
      service_id: sec.service_id,
      answers,
    };
  });

  const sensitiveCount = applicable.reduce((acc, sec) => {
    const qs = s.questionsBySection.get(sec.id) ?? [];
    for (const q of qs) {
      if (q.is_sensitive && s.answers.has(q.id)) acc += 1;
    }
    return acc;
  }, 0);

  const fileSummary: Array<{ section: string; question: string; filename: string }> =
    [];
  // Flat slug→value map of every (non-sensitive) answer — handy for document
  // templating downstream (e.g., Google Docs population in a follow-on Zap).
  const answersFlat: Record<string, string | null> = {};
  for (const sec of applicable) {
    const qs = s.questionsBySection.get(sec.id) ?? [];
    for (const q of qs) {
      const list = s.files.get(q.id) ?? [];
      for (const f of list) {
        fileSummary.push({
          section: sec.name,
          question: q.label,
          filename: f.original_filename,
        });
      }
      // Sensitive credentials are intentionally excluded from the flat payload.
      if (q.is_sensitive) continue;
      answersFlat[q.slug] = formatAnswer(q, s);
    }
  }

  const bc = parseBasecampUrl(s.client.basecamp_project_url);

  // A ready-to-use plain-text to-do body for Basecamp.
  const todoTitle = `New onboarding submitted: ${s.client.client_name}`;
  const todoLines: string[] = [
    `Client: ${s.client.client_name} (${s.client.client_email})`,
    s.client.industry_hint ? `Industry: ${s.client.industry_hint}` : "",
    `Services: ${s.services.map((svc) => svc.name).join(", ")}`,
    sensitiveCount > 0
      ? `Sensitive credentials: ${sensitiveCount} — in the admin dashboard`
      : "",
    fileSummary.length > 0 ? `Files uploaded: ${fileSummary.length}` : "",
    `Full submission: ${adminUrl}`,
  ].filter(Boolean);

  const now = new Date();
  return {
    submitted_at: now.toISOString(),
    submitted_date: now.toISOString().slice(0, 10), // YYYY-MM-DD for Basecamp due date
    todo_title: todoTitle,
    todo_body: todoLines.join("\n"),
    // Flat top-level fields — easiest to map in Zapier.
    basecamp_project_id: bc.projectId,
    basecamp_todolist_id: bc.todolistId,
    basecamp_account_id: bc.accountId,
    basecamp_project_url: s.client.basecamp_project_url,
    assigned_am_name: s.assignedAm?.name ?? null,
    assigned_am_email: s.assignedAm?.email ?? null,
    assigned_am_initials: s.assignedAm?.initials ?? null,
    // Also nested, for anyone who prefers the grouped shape.
    basecamp: {
      project_url: s.client.basecamp_project_url,
      account_id: bc.accountId,
      project_id: bc.projectId,
      todolist_id: bc.todolistId,
    },
    client: {
      id: s.client.id,
      name: s.client.client_name,
      email: s.client.client_email,
      industry: s.client.industry_hint,
      is_stretch_zone: s.client.is_stretch_zone,
      admin_url: adminUrl,
    },
    assigned_am: s.assignedAm
      ? {
          name: s.assignedAm.name,
          email: s.assignedAm.email,
          initials: s.assignedAm.initials,
        }
      : null,
    services: s.services.map((svc) => ({ slug: svc.slug, name: svc.name })),
    sections: sectionPayloads,
    files: fileSummary,
    answers_flat: answersFlat,
    sensitive_credentials_in_dashboard: sensitiveCount,
  };
}

/**
 * Who gets the submission summary email: the assigned AM (if any) plus the
 * shared team inbox. De-duplicated, nulls removed.
 */
export function submissionEmailRecipients(
  s: LoadedSubmission,
  teamInbox: string | undefined,
): string[] {
  const set = new Set<string>();
  if (s.assignedAm?.email) set.add(s.assignedAm.email.toLowerCase());
  if (teamInbox) set.add(teamInbox.toLowerCase());
  return Array.from(set);
}

function escape(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
