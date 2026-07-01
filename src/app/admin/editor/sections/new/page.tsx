import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSection } from "../actions";

export default async function NewSectionPage({
  searchParams,
}: {
  searchParams: Promise<{ service?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const serviceId = sp?.service;

  const supabase = await createSupabaseServerClient();
  const service = serviceId
    ? (
        await supabase
          .from("services")
          .select("id, name")
          .eq("id", serviceId)
          .maybeSingle()
      ).data
    : null;

  const backHref = serviceId
    ? `/admin/editor/services/${serviceId}`
    : "/admin/editor/sections";

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <Link
        href={backHref}
        className="text-sm text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
      >
        ← Back
      </Link>
      <h2 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-900">
        New section
      </h2>
      {service && (
        <p className="mt-1 text-sm text-zinc-600">
          Adding to <strong>{service.name}</strong>.
        </p>
      )}

      {sp?.error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}

      <form action={createSection} className="mt-8 space-y-5">
        {serviceId && (
          <input type="hidden" name="service_id" value={serviceId} />
        )}

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Section name</span>
          <input
            type="text"
            name="name"
            required
            placeholder="e.g. Episode preferences"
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
            placeholder="episode-preferences"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Description (intro text shown to the client)
          </span>
          <textarea
            name="description"
            rows={2}
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Sort order</span>
          <input
            type="number"
            name="sort_order"
            defaultValue={10}
            className="mt-1 block w-32 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        {!serviceId && (
          <>
            <label className="flex items-start gap-3 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-3">
              <input
                type="checkbox"
                name="is_core"
                defaultChecked
                className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
              />
              <span className="text-sm text-zinc-700">
                Mark as CORE
                <span className="block text-xs text-zinc-500">
                  CORE sections are asked of every client.
                </span>
              </span>
            </label>

            <label className="block">
              <span className="text-sm font-medium text-zinc-700">
                Conditional rule (optional)
              </span>
              <input
                type="text"
                name="conditional_on"
                placeholder="e.g. is-dental=yes"
                className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
              />
              <span className="mt-1 block text-xs text-zinc-500">
                Format: <code>question-slug=value</code>. Section only shows
                when that answer matches.
              </span>
            </label>
          </>
        )}

        <div className="pt-2">
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
          >
            Create section
          </button>
        </div>
      </form>
    </main>
  );
}
