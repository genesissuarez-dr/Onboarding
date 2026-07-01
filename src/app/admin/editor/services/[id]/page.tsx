import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  updateService,
  toggleServiceActive,
  deleteService,
} from "../actions";
import { ConfirmDeleteButton } from "@/components/editor/ConfirmDeleteButton";

export default async function ServiceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createSupabaseServerClient();

  const { data: service } = await supabase
    .from("services")
    .select(
      "id, slug, name, description, sort_order, is_active, is_conditional, condition_field",
    )
    .eq("id", id)
    .maybeSingle();

  if (!service) notFound();

  const { data: sections } = await supabase
    .from("sections")
    .select("id, slug, name, description, sort_order, is_active")
    .eq("service_id", id)
    .order("sort_order");

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/admin/editor/services"
        className="text-sm text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
      >
        ← All services
      </Link>

      <header className="mt-4 flex items-start justify-between gap-4">
        <h2 className="text-2xl font-semibold tracking-tight text-zinc-900">
          {service.name}
          {!service.is_active && (
            <span className="ml-3 inline-flex items-center rounded-full bg-zinc-200 px-2 py-0.5 text-xs font-medium text-zinc-700">
              Disabled
            </span>
          )}
        </h2>
        <form action={toggleServiceActive}>
          <input type="hidden" name="id" value={service.id} />
          <button
            type="submit"
            className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-sm transition hover:bg-zinc-50"
          >
            {service.is_active ? "Disable" : "Re-enable"}
          </button>
        </form>
      </header>

      {sp?.saved && (
        <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Saved.
        </div>
      )}
      {sp?.error && (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {sp.error}
        </div>
      )}

      <form action={updateService} className="mt-8 space-y-5 rounded-lg border border-zinc-200 bg-white p-5">
        <input type="hidden" name="id" value={service.id} />

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Service name</span>
          <input
            type="text"
            name="name"
            defaultValue={service.name}
            required
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Slug</span>
          <input
            type="text"
            name="slug"
            defaultValue={service.slug}
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Description</span>
          <input
            type="text"
            name="description"
            defaultValue={service.description ?? ""}
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">Sort order</span>
          <input
            type="number"
            name="sort_order"
            defaultValue={service.sort_order}
            className="mt-1 block w-32 rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <label className="flex items-start gap-3 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-3">
          <input
            type="checkbox"
            name="is_conditional"
            defaultChecked={service.is_conditional}
            className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
          />
          <span className="text-sm text-zinc-700">Conditional service</span>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Condition field
          </span>
          <input
            type="text"
            name="condition_field"
            defaultValue={service.condition_field ?? ""}
            placeholder="e.g. is_stretch_zone"
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
        </label>

        <div className="flex items-center justify-between border-t border-zinc-200 pt-4">
          <button
            type="submit"
            className="rounded-md bg-zinc-900 px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
          >
            Save changes
          </button>
        </div>
      </form>

      {/* Sections */}
      <section className="mt-10">
        <div className="flex items-end justify-between gap-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-700">
            Sections in this service ({sections?.length ?? 0})
          </h3>
          <Link
            href={`/admin/editor/sections/new?service=${service.id}`}
            className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 shadow-sm transition hover:bg-zinc-50"
          >
            + Add section
          </Link>
        </div>
        <ul className="mt-3 divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
          {(sections ?? []).length === 0 ? (
            <li className="p-4 text-sm text-zinc-500">No sections yet.</li>
          ) : (
            (sections ?? []).map((sec) => (
              <li
                key={sec.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/editor/sections/${sec.id}`}
                      className="text-sm font-medium text-zinc-900 underline-offset-2 hover:underline"
                    >
                      {sec.name}
                    </Link>
                    {!sec.is_active && (
                      <span className="inline-flex items-center rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-700">
                        Disabled
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] uppercase tracking-wide text-zinc-400">
                    slug: {sec.slug} · sort {sec.sort_order}
                  </p>
                </div>
                <Link
                  href={`/admin/editor/sections/${sec.id}`}
                  className="text-xs font-medium text-zinc-700 underline-offset-2 hover:underline"
                >
                  Edit
                </Link>
              </li>
            ))
          )}
        </ul>
      </section>

      {/* Danger zone */}
      <section className="mt-10 rounded-lg border border-red-200 bg-red-50/40 p-5">
        <h3 className="text-sm font-semibold text-red-800">Danger zone</h3>
        <p className="mt-1 text-xs text-red-700">
          Deleting permanently removes this service, its sections, its
          questions, AND every client&apos;s answers to them. Use Disable
          (above) for almost every case.
        </p>
        <form action={deleteService} className="mt-3">
          <input type="hidden" name="id" value={service.id} />
          <ConfirmDeleteButton
            message={`Permanently delete "${service.name}" and ALL of its sections, questions, and client answers? This cannot be undone.`}
          >
            Permanently delete service
          </ConfirmDeleteButton>
        </form>
      </section>
    </main>
  );
}
