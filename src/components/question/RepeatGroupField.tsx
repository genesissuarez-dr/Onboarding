"use client";
import { useState } from "react";

type FieldDef = {
  slug: string;
  label: string;
  type: "text" | "email" | "tel" | "url" | "number" | "textarea";
  required?: boolean;
};

type Item = Record<string, string>;

const inputCls =
  "block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900";

export function RepeatGroupField({
  name,
  fields,
  maxItems,
  initial,
}: {
  name: string;
  fields: FieldDef[];
  maxItems: number;
  initial: Item[];
}) {
  const empty: Item = Object.fromEntries(fields.map((f) => [f.slug, ""]));
  const [items, setItems] = useState<Item[]>(
    initial.length > 0 ? initial : [empty],
  );

  function update(i: number, slug: string, value: string) {
    setItems((cur) =>
      cur.map((it, idx) => (idx === i ? { ...it, [slug]: value } : it)),
    );
  }

  function addItem() {
    if (items.length >= maxItems) return;
    setItems((cur) => [...cur, empty]);
  }

  function removeItem(i: number) {
    setItems((cur) => (cur.length <= 1 ? cur : cur.filter((_, idx) => idx !== i)));
  }

  // Serialize so the server action gets a single JSON payload under `name`.
  const serialized = JSON.stringify(
    items
      .filter((it) => Object.values(it).some((v) => v && v.length > 0))
      .map((it) => {
        const cleaned: Item = {};
        for (const f of fields) cleaned[f.slug] = (it[f.slug] ?? "").trim();
        return cleaned;
      }),
  );

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={serialized} />

      {items.map((item, i) => (
        <div
          key={i}
          className="rounded-lg border border-zinc-200 bg-white p-4"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              #{i + 1}
            </span>
            {items.length > 1 && (
              <button
                type="button"
                onClick={() => removeItem(i)}
                className="text-xs text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
              >
                Remove
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <label key={f.slug} className="block">
                <span className="block text-xs font-medium text-zinc-700">
                  {f.label}
                  {f.required && <span className="ml-1 text-zinc-400">*</span>}
                </span>
                {f.type === "textarea" ? (
                  <textarea
                    rows={2}
                    value={item[f.slug] ?? ""}
                    onChange={(e) => update(i, f.slug, e.target.value)}
                    className={`mt-1 ${inputCls}`}
                  />
                ) : (
                  <input
                    type={f.type}
                    value={item[f.slug] ?? ""}
                    onChange={(e) => update(i, f.slug, e.target.value)}
                    className={`mt-1 ${inputCls}`}
                  />
                )}
              </label>
            ))}
          </div>
        </div>
      ))}

      {items.length < maxItems && (
        <button
          type="button"
          onClick={addItem}
          className="rounded-md border border-dashed border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-50"
        >
          + Add another
        </button>
      )}
    </div>
  );
}
