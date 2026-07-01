import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { setTeamMemberRole, resetTeamMemberPassword } from "./actions";

export default async function TeamPage({
  searchParams,
}: {
  searchParams: Promise<{
    created?: string;
    reset?: string;
    email?: string;
    pw?: string;
    error?: string;
  }>;
}) {
  await requireAdmin();
  const sp = await searchParams;

  const { data: members } = await supabaseAdmin
    .from("app_users")
    .select("id, role, full_name, initials")
    .in("role", ["admin", "am"])
    .order("full_name");

  const { data: authData } = await supabaseAdmin.auth.admin.listUsers();
  const emailById = new Map(
    (authData?.users ?? []).map((u) => [u.id, u.email ?? ""]),
  );

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Team
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Owners have full access. Account Managers can manage clients and
            submissions, but can&apos;t edit the question library.
          </p>
        </div>
        <Link
          href="/admin/team/new"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
        >
          + Add team member
        </Link>
      </div>

      {(sp?.created || sp?.reset) && sp?.pw && (
        <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {sp.created ? "Team member created. " : "Password reset. "}
          Share these credentials with <strong>{sp.email}</strong> — they sign
          in at <code>/login</code>:
          <div className="mt-2 rounded bg-white px-3 py-2 font-mono text-xs text-zinc-800">
            Email: {sp.email}
            <br />
            Temp password: {sp.pw}
          </div>
          <p className="mt-2 text-xs text-emerald-800">
            This password is shown once. Ask them to change it after first
            login (or use Reset password here to issue a new one).
          </p>
        </div>
      )}
      {sp?.error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}

      <ul className="mt-8 divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
        {(members ?? []).map((m) => (
          <li
            key={m.id}
            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-zinc-900">
                  {m.full_name ?? "(no name)"}
                </span>
                {m.initials && (
                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-600">
                    {m.initials}
                  </span>
                )}
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                    m.role === "admin"
                      ? "bg-indigo-100 text-indigo-800"
                      : "bg-zinc-100 text-zinc-700"
                  }`}
                >
                  {m.role === "admin" ? "Owner" : "Account Manager"}
                </span>
              </div>
              <p className="text-xs text-zinc-500">{emailById.get(m.id)}</p>
            </div>
            <div className="flex items-center gap-2">
              <form action={setTeamMemberRole}>
                <input type="hidden" name="id" value={m.id} />
                <input
                  type="hidden"
                  name="role"
                  value={m.role === "admin" ? "am" : "admin"}
                />
                <button
                  type="submit"
                  className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-sm transition hover:bg-zinc-50"
                >
                  Make {m.role === "admin" ? "AM" : "Owner"}
                </button>
              </form>
              <form action={resetTeamMemberPassword}>
                <input type="hidden" name="id" value={m.id} />
                <input
                  type="hidden"
                  name="email"
                  value={emailById.get(m.id) ?? ""}
                />
                <button
                  type="submit"
                  className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-sm transition hover:bg-zinc-50"
                >
                  Reset password
                </button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
