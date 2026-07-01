import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createTeamMember } from "../actions";

export default async function NewTeamMemberPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <Link
        href="/admin/team"
        className="text-sm text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
      >
        ← Back to team
      </Link>
      <h2 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-900">
        Add a team member
      </h2>
      <p className="mt-1 text-sm text-zinc-600">
        We&apos;ll create their login. You&apos;ll get a temporary password on
        the next screen to share with them.
      </p>

      {sp?.error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}

      <form action={createTeamMember} className="mt-8 space-y-5">
        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Full name</span>
          <input
            type="text"
            name="name"
            required
            placeholder="Jane Smith"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Email</span>
          <input
            type="email"
            name="email"
            required
            placeholder="jsmith@yourdigitalresource.com"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Initials{" "}
            <span className="font-normal text-zinc-400">
              (for Basecamp naming)
            </span>
          </span>
          <input
            type="text"
            name="initials"
            placeholder="JS"
            maxLength={5}
            className="mt-1 block w-32 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm uppercase shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <fieldset>
          <legend className="text-sm font-medium text-zinc-700">Role</legend>
          <div className="mt-2 space-y-2">
            <label className="flex items-start gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2">
              <input
                type="radio"
                name="role"
                value="am"
                defaultChecked
                className="mt-0.5 h-4 w-4 border-zinc-300 text-zinc-900 focus:ring-zinc-900"
              />
              <span className="text-sm text-zinc-700">
                Account Manager
                <span className="block text-xs text-zinc-500">
                  Manage clients + submissions. Cannot edit the question library
                  or team.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2">
              <input
                type="radio"
                name="role"
                value="admin"
                className="mt-0.5 h-4 w-4 border-zinc-300 text-zinc-900 focus:ring-zinc-900"
              />
              <span className="text-sm text-zinc-700">
                Owner
                <span className="block text-xs text-zinc-500">
                  Full access — including the question editor and team
                  management.
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Temporary password{" "}
            <span className="font-normal text-zinc-400">
              (auto-generated if blank)
            </span>
          </span>
          <input
            type="text"
            name="password"
            placeholder="Leave blank and we'll make one"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <div className="pt-2">
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
          >
            Create team member
          </button>
        </div>
      </form>
    </main>
  );
}
