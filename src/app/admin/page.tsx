import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  const sp = await searchParams;
  const deletedName = sp?.deleted;
  const supabase = await createSupabaseServerClient();
  const { data: clients } = await supabase
    .from("clients")
    .select(
      "id, client_name, client_email, status, last_activity_at, industry_hint, assigned_am",
    )
    .order("last_activity_at", { ascending: false });

  // Map assigned AM ids → name/initials for the table.
  const amIds = Array.from(
    new Set((clients ?? []).map((c) => c.assigned_am).filter(Boolean)),
  ) as string[];
  const { data: ams } = amIds.length
    ? await supabase
        .from("app_users")
        .select("id, full_name, initials")
        .in("id", amIds)
    : { data: [] };
  const amById = new Map(
    (ams ?? []).map((a) => [
      a.id,
      a.initials || a.full_name || "—",
    ]),
  );

  const statusStyles: Record<string, { label: string; cls: string }> = {
    not_started: { label: "Not started", cls: "bg-zinc-100 text-zinc-700" },
    in_progress: { label: "In progress", cls: "bg-amber-100 text-amber-800" },
    complete: { label: "Complete", cls: "bg-emerald-100 text-emerald-800" },
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Dashboard
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            All client submissions, newest activity first.
          </p>
        </div>
        <Link
          href="/admin/new-client"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
        >
          + New client
        </Link>
      </div>

      {deletedName && (
        <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Permanently deleted <strong>{deletedName}</strong>.
        </div>
      )}

      <section className="mt-8 overflow-hidden rounded-lg border border-zinc-200 bg-white">
        {!clients || clients.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-zinc-600">
              No clients yet. Click <strong>+ New client</strong> to send your
              first magic-link invitation.
            </p>
          </div>
        ) : (
          <table className="w-full divide-y divide-zinc-200 text-sm">
            <thead className="bg-zinc-50 text-left">
              <tr>
                <th className="px-4 py-3 font-medium text-zinc-700">Client</th>
                <th className="px-4 py-3 font-medium text-zinc-700">AM</th>
                <th className="px-4 py-3 font-medium text-zinc-700">Industry</th>
                <th className="px-4 py-3 font-medium text-zinc-700">Status</th>
                <th className="px-4 py-3 font-medium text-zinc-700">Last activity</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {clients.map((c) => {
                const s = statusStyles[c.status] ?? statusStyles.not_started;
                return (
                  <tr key={c.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-zinc-900">{c.client_name}</div>
                      <div className="text-xs text-zinc-500">{c.client_email}</div>
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      {c.assigned_am ? (
                        amById.get(c.assigned_am) ?? "—"
                      ) : (
                        <span className="text-zinc-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-zinc-700">
                      {c.industry_hint ?? <span className="text-zinc-400">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${s.cls}`}>
                        {s.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-600">
                      {new Date(c.last_activity_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/clients/${c.id}`}
                        className="text-sm font-medium text-zinc-900 underline-offset-2 hover:underline"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
