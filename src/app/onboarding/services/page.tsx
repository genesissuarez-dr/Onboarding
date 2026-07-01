import { requireClient } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { saveServices } from "./actions";

export default async function SelectServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireClient();
  const sp = await searchParams;
  const error = sp?.error;

  const supabase = await createSupabaseServerClient();

  const { data: client } = await supabase
    .from("clients")
    .select("id, is_stretch_zone, selected_service_ids")
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: services } = await supabase
    .from("services")
    .select("id, slug, name, description, is_conditional, condition_field")
    .eq("is_active", true)
    .order("sort_order");

  // Filter conditional services (e.g., LoyalSnap shows only when is_stretch_zone)
  const visibleServices = (services ?? []).filter((s) => {
    if (!s.is_conditional) return true;
    if (s.condition_field === "is_stretch_zone")
      return Boolean(client?.is_stretch_zone);
    return false;
  });

  const selected = new Set(client?.selected_service_ids ?? []);

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
        Step 1 of a few
      </p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900">
        Which services did you sign up for?
      </h2>
      <p className="mt-1 text-sm text-zinc-600">
        Pick everything that applies. We&apos;ll only ask you the questions that
        match what you chose — no fluff.
      </p>

      {error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <form action={saveServices} className="mt-8 space-y-3">
        {visibleServices.map((s) => (
          <label
            key={s.id}
            className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-200 bg-white p-4 transition hover:border-zinc-400 has-[input:checked]:border-zinc-900 has-[input:checked]:bg-zinc-50"
          >
            <input
              type="checkbox"
              name="service"
              value={s.id}
              defaultChecked={selected.has(s.id)}
              className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
            />
            <div>
              <div className="text-sm font-medium text-zinc-900">{s.name}</div>
              {s.description && (
                <p className="mt-0.5 text-xs text-zinc-600">{s.description}</p>
              )}
            </div>
          </label>
        ))}

        <div className="pt-4">
          <button
            type="submit"
            className="rounded-md bg-brand px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark"
          >
            Save &amp; continue
          </button>
        </div>
      </form>
    </main>
  );
}
