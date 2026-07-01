import Link from "next/link";
import { createService } from "../actions";

export default async function NewServicePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;
  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <Link
        href="/admin/editor/services"
        className="text-sm text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
      >
        ← All services
      </Link>
      <h2 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-900">
        New service
      </h2>

      {sp?.error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}

      <form action={createService} className="mt-8 space-y-5">
        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Service name</span>
          <input
            type="text"
            name="name"
            required
            placeholder="e.g. Podcast Production"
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
            placeholder="podcast-production"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Short description
          </span>
          <input
            type="text"
            name="description"
            placeholder="Shown next to the service in the client's pick screen"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Sort order</span>
          <input
            type="number"
            name="sort_order"
            defaultValue={130}
            className="mt-1 block w-32 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
          <span className="mt-1 block text-xs text-zinc-500">
            Lower numbers appear first. Existing services use 10, 20, 30…
          </span>
        </label>

        <label className="flex items-start gap-3 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-3">
          <input
            type="checkbox"
            name="is_conditional"
            className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
          />
          <span className="text-sm text-zinc-700">
            Conditional service{" "}
            <span className="block text-xs text-zinc-500">
              Only shown when a flag on the client is set (e.g. LoyalSnap →
              <code className="ml-1 rounded bg-white px-1">is_stretch_zone</code>
              ).
            </span>
          </span>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Condition field{" "}
            <span className="font-normal text-zinc-400">
              (only if conditional)
            </span>
          </span>
          <input
            type="text"
            name="condition_field"
            placeholder="e.g. is_stretch_zone"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <div className="pt-2">
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
          >
            Create service
          </button>
        </div>
      </form>
    </main>
  );
}
