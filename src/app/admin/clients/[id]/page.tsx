import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { loadSubmission, applicableSections, formatAnswer } from "@/lib/submission";
import { env } from "@/lib/env";
import {
  resendWelcomeEmail,
  revealCredential,
  deleteCredential,
  updateBasecampUrl,
  updateAssignedAm,
  updateClientDetails,
  deleteClient,
} from "./actions";
import { CopyButton } from "./copy-button";
import { CredentialCard } from "./credential-card";
import { ConfirmDeleteButton } from "@/components/editor/ConfirmDeleteButton";

const HOUR = 60 * 60;

export default async function ClientDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    created?: string;
    email_ok?: string;
    email_msg?: string;
    resent?: string;
    saved?: string;
    error?: string;
  }>;
}) {
  const { id } = await params;
  const sp = await searchParams;

  const submission = await loadSubmission(id);
  if (!submission) notFound();

  const { client } = submission;
  const sections = applicableSections(submission);

  const { data: team } = await supabaseAdmin
    .from("app_users")
    .select("id, full_name, initials, role")
    .in("role", ["admin", "am"])
    .order("full_name");

  const portalUrl = `${env.APP_URL}/portal/${(
    await supabaseAdmin
      .from("clients")
      .select("portal_token")
      .eq("id", id)
      .single()
  ).data?.portal_token}`;

  // Pre-sign every file URL once (1 hour). Admin can re-load to refresh.
  const signedFileUrls = new Map<string, string>();
  const allFiles = Array.from(submission.files.values()).flat();
  if (allFiles.length > 0) {
    const paths = allFiles.map((f) => f.storage_path);
    const { data: signed } = await supabaseAdmin.storage
      .from("client-uploads")
      .createSignedUrls(paths, HOUR);
    if (signed) {
      for (let i = 0; i < signed.length; i++) {
        const item = signed[i];
        if (item.signedUrl) {
          signedFileUrls.set(allFiles[i].id, item.signedUrl);
        }
      }
    }
  }

  const justCreated = sp?.created === "1";
  const resent = sp?.resent === "1";
  const emailOk = sp?.email_ok === "1";
  const emailMsg = sp?.email_msg;

  const statusBadge = {
    not_started: { label: "Not started", bg: "bg-zinc-100", fg: "text-zinc-700" },
    in_progress: { label: "In progress", bg: "bg-amber-100", fg: "text-amber-800" },
    complete: { label: "Complete", bg: "bg-emerald-100", fg: "text-emerald-800" },
  }[client.status as "not_started" | "in_progress" | "complete"];

  // Count credentials still on file (not deleted)
  let activeCredentials = 0;
  for (const sec of sections) {
    const qs = submission.questionsBySection.get(sec.id) ?? [];
    for (const q of qs) {
      if (q.is_sensitive) {
        const a = submission.answers.get(q.id);
        if (a && a.is_encrypted) activeCredentials += 1;
      }
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <Link
        href="/admin"
        className="text-sm text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
      >
        ← Back to dashboard
      </Link>

      <header className="mt-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
            {client.client_name}
          </h2>
          <p className="mt-1 text-sm text-zinc-600">{client.client_email}</p>
          <p className="mt-2 text-xs text-zinc-500">
            {client.industry_hint ? `${client.industry_hint} · ` : ""}
            {client.is_stretch_zone ? "Stretch Zone · " : ""}
            {client.submitted_at
              ? `Submitted ${new Date(client.submitted_at).toLocaleString()}`
              : "Not yet submitted"}
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${statusBadge.bg} ${statusBadge.fg}`}
        >
          {statusBadge.label}
        </span>
      </header>

      {(justCreated || resent) && (
        <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {justCreated && "Client created. "}
          {resent && "Welcome email re-sent. "}
          {emailOk
            ? "Email delivered."
            : `Email skipped or failed (${emailMsg || "Resend may be in dev-only mode"}). You can still share the portal link below.`}
        </div>
      )}

      {sp?.saved === "1" && (
        <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Saved.
        </div>
      )}
      {sp?.error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}

      {/* Portal link */}
      <section className="mt-6 rounded-lg border border-zinc-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900">
              Persistent portal link
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              Same URL works forever — until the client submits.
            </p>
          </div>
          {client.status === "complete" && (
            <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
              Submitted — link shows thank-you page
            </span>
          )}
        </div>
        <div className="mt-3 flex items-stretch gap-2">
          <input
            type="text"
            readOnly
            defaultValue={portalUrl}
            className="flex-1 rounded-md border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs text-zinc-700"
          />
          <CopyButton text={portalUrl} />
        </div>
        <div className="mt-3 flex items-center gap-3">
          <form action={resendWelcomeEmail}>
            <input type="hidden" name="clientId" value={client.id} />
            <button
              type="submit"
              className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-sm transition hover:bg-zinc-50"
            >
              Resend welcome email
            </button>
          </form>
        </div>
      </section>

      {/* Assigned AM */}
      <section className="mt-6 rounded-lg border border-zinc-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">
          Assigned account manager
        </h3>
        <p className="mt-1 text-xs text-zinc-500">
          Submission email + Basecamp to-do route to this person.
        </p>
        <form
          action={updateAssignedAm}
          className="mt-3 flex items-stretch gap-2"
        >
          <input type="hidden" name="clientId" value={client.id} />
          <select
            name="assigned_am"
            defaultValue={client.assigned_am ?? ""}
            className="flex-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          >
            <option value="">— unassigned —</option>
            {(team ?? []).map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name}
                {m.initials ? ` (${m.initials})` : ""}
                {m.role === "admin" ? " — Owner" : ""}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-3 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-zinc-800"
          >
            Save
          </button>
        </form>
      </section>

      {/* Basecamp project */}
      <section className="mt-6 rounded-lg border border-zinc-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">
          Basecamp project
        </h3>
        <p className="mt-1 text-xs text-zinc-500">
          Paste the URL of the client&apos;s <strong>Admin to-do list</strong>{" "}
          in Basecamp (open the list and copy the browser URL). The submission
          creates a to-do right in that list.
        </p>
        <form action={updateBasecampUrl} className="mt-3 flex items-stretch gap-2">
          <input type="hidden" name="clientId" value={client.id} />
          <input
            type="url"
            name="basecamp_project_url"
            defaultValue={client.basecamp_project_url ?? ""}
            placeholder="https://3.basecamp.com/1234567/buckets/89012345/todolists/55667788"
            className="flex-1 rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-700 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-3 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-zinc-800"
          >
            Save
          </button>
        </form>
      </section>

      {/* Selected services */}
      <section className="mt-6 rounded-lg border border-zinc-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">
          Selected services ({submission.services.length})
        </h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {submission.services.map((s) => (
            <li
              key={s.id}
              className="rounded-full bg-zinc-100 px-3 py-1 text-xs text-zinc-800"
            >
              {s.name}
            </li>
          ))}
        </ul>
      </section>

      {/* Edit client details */}
      <section className="mt-6 rounded-lg border border-zinc-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-zinc-900">Client details</h3>
        <p className="mt-1 text-xs text-zinc-500">
          Fix typos, update the contact, or change industry/Stretch Zone here.
          Changing the email also updates the client&apos;s login email.
        </p>
        <form action={updateClientDetails} className="mt-4 space-y-3">
          <input type="hidden" name="clientId" value={client.id} />
          <label className="block">
            <span className="text-xs font-medium text-zinc-700">Name</span>
            <input
              type="text"
              name="client_name"
              defaultValue={client.client_name}
              required
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-zinc-700">Email</span>
            <input
              type="email"
              name="client_email"
              defaultValue={client.client_email}
              required
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-zinc-700">
              Industry hint
            </span>
            <input
              type="text"
              name="industry_hint"
              defaultValue={client.industry_hint ?? ""}
              placeholder="dental, fitness, roofing…"
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
          </label>
          <label className="flex items-start gap-3 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2.5">
            <input
              type="checkbox"
              name="is_stretch_zone"
              defaultChecked={client.is_stretch_zone}
              className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
            />
            <span className="text-xs text-zinc-700">
              Stretch Zone franchise (unlocks LoyalSnap)
            </span>
          </label>
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-zinc-800"
          >
            Save changes
          </button>
        </form>
      </section>

      {/* Sensitive credentials panel */}
      {activeCredentials > 0 && (
        <section className="mt-8">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
            Sensitive credentials ({activeCredentials})
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            Reveal one at a time and import into your password manager, then
            delete it from here.
          </p>
          <div className="mt-3 space-y-3">
            {sections.flatMap((sec) => {
              const qs = submission.questionsBySection.get(sec.id) ?? [];
              return qs
                .filter((q) => q.is_sensitive)
                .map((q) => {
                  const a = submission.answers.get(q.id);
                  if (!a || !a.is_encrypted) return null;
                  return (
                    <CredentialCard
                      key={a.id}
                      answerId={a.id}
                      questionLabel={`${sec.name} — ${q.label}`}
                      reveal={revealCredential}
                      deleteIt={deleteCredential}
                    />
                  );
                })
                .filter(Boolean);
            })}
          </div>
        </section>
      )}

      {/* Files */}
      {allFiles.length > 0 && (
        <section className="mt-8">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
            Uploaded files ({allFiles.length})
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            Download links are signed and expire in 1 hour. Refresh this page
            to re-sign them.
          </p>
          <ul className="mt-3 divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
            {sections.flatMap((sec) =>
              (submission.questionsBySection.get(sec.id) ?? []).flatMap((q) => {
                const list = submission.files.get(q.id) ?? [];
                return list.map((f) => (
                  <li
                    key={f.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-zinc-900">
                        {f.original_filename}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {sec.name} — {q.label}
                      </div>
                    </div>
                    {signedFileUrls.get(f.id) ? (
                      <a
                        href={signedFileUrls.get(f.id)}
                        download={f.original_filename}
                        className="shrink-0 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-zinc-800"
                      >
                        Download
                      </a>
                    ) : (
                      <span className="text-xs text-red-600">
                        URL unavailable
                      </span>
                    )}
                  </li>
                ));
              }),
            )}
          </ul>
        </section>
      )}

      {/* Answers by section */}
      <section className="mt-8">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
          Answers
        </h3>
        <div className="mt-3 space-y-6">
          {sections.map((sec) => {
            const qs = submission.questionsBySection.get(sec.id) ?? [];
            const rows = qs
              .filter((q) => !q.is_sensitive && q.question_type !== "file")
              .map((q) => {
                const val = formatAnswer(q, submission);
                return { q, val };
              })
              .filter((r) => r.val !== null);
            if (rows.length === 0) return null;
            return (
              <div
                key={sec.id}
                className="overflow-hidden rounded-lg border border-zinc-200 bg-white"
              >
                <h4 className="border-b border-zinc-200 bg-zinc-50 px-4 py-2 text-sm font-medium text-zinc-900">
                  {sec.name}
                </h4>
                <dl className="divide-y divide-zinc-100">
                  {rows.map(({ q, val }) => (
                    <div
                      key={q.id}
                      className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[200px_1fr] sm:gap-4"
                    >
                      <dt className="text-xs font-medium text-zinc-600">
                        {q.label}
                      </dt>
                      <dd className="whitespace-pre-wrap text-sm text-zinc-900">
                        {val}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      </section>

      {/* Danger zone */}
      <section className="mt-10 rounded-lg border border-red-200 bg-red-50/40 p-5">
        <h3 className="text-sm font-semibold text-red-800">Danger zone</h3>
        <p className="mt-1 text-xs text-red-700">
          Deleting permanently removes this client&apos;s login, every answer,
          every uploaded file, and any saved credentials. There is no undo.
          Use this for test clients or accidental duplicates.
        </p>
        <form action={deleteClient} className="mt-3">
          <input type="hidden" name="clientId" value={client.id} />
          <ConfirmDeleteButton
            message={`Permanently delete client "${client.client_name}" and ALL of their data (answers, files, credentials)? This cannot be undone.`}
          >
            Permanently delete client
          </ConfirmDeleteButton>
        </form>
      </section>
    </main>
  );
}
