import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "./actions";

export default async function NewClientPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;
  const error = sp?.error;

  const me = await getCurrentUser();
  const { data: team } = await supabaseAdmin
    .from("app_users")
    .select("id, full_name, initials, role")
    .in("role", ["admin", "am"])
    .order("full_name");

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <Link
        href="/admin"
        className="text-sm text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
      >
        ← Back to dashboard
      </Link>

      <h2 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-900">
        Onboard a new client
      </h2>
      <p className="mt-1 text-sm text-zinc-600">
        We&apos;ll create their account and send them a magic-link email. You&apos;ll
        also be able to copy the link directly on the next screen.
      </p>

      {error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <form action={createClient} className="mt-8 space-y-5">
        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Client&apos;s name
          </span>
          <input
            type="text"
            name="name"
            required
            placeholder="Jane Doe"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Client&apos;s email
          </span>
          <input
            type="email"
            name="email"
            required
            placeholder="jane@theirbusiness.com"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Assigned account manager
          </span>
          <select
            name="assigned_am"
            defaultValue={me?.id ?? ""}
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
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
          <span className="mt-1 block text-xs text-zinc-500">
            Their submission email + Basecamp to-do will route to this person.
          </span>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Industry hint{" "}
            <span className="font-normal text-zinc-400">
              (optional but helpful)
            </span>
          </span>
          <input
            type="text"
            name="industry_hint"
            placeholder="dental, fitness, roofing, restaurant…"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
          <span className="mt-1 block text-xs text-zinc-500">
            Drives industry-specific question banks (e.g. dental → dental
            campaign block).
          </span>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Basecamp project URL{" "}
            <span className="font-normal text-zinc-400">
              (optional — can add later)
            </span>
          </span>
          <input
            type="url"
            name="basecamp_project_url"
            placeholder="https://3.basecamp.com/1234567/buckets/89012345/todolists/55667788"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
          <span className="mt-1 block text-xs text-zinc-500">
            Paste the URL of the client&apos;s Admin to-do list in Basecamp so
            their submission creates a to-do right in that list.
          </span>
        </label>

        <label className="flex items-start gap-3 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-3">
          <input
            type="checkbox"
            name="is_stretch_zone"
            className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
          />
          <span className="text-sm text-zinc-700">
            This client is a <strong>Stretch Zone</strong> franchise
            <span className="block text-xs text-zinc-500">
              Unlocks the LoyalSnap service in their service-selection screen.
            </span>
          </span>
        </label>

        <div className="pt-2">
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
          >
            Create client &amp; generate magic link
          </button>
        </div>
      </form>
    </main>
  );
}
