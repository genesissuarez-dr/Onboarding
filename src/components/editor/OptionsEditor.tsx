"use client";
import { useState } from "react";
import { slugify } from "@/lib/slug";

type Option = { value: string; label: string };

const inputCls =
  "block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900";

export function OptionsEditor({
  name,
  initial,
}: {
  name: string;
  initial: Option[];
}) {
  const [items, setItems] = useState<Option[]>(initial);

  function update(i: number, patch: Partial<Option>) {
    setItems((cur) => cur.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  }
  function remove(i: number) {
    setItems((cur) => cur.filter((_, idx) => idx !== i));
  }
  function add() {
    setItems((cur) => [...cur, { value: "", label: "" }]);
  }
  function autoSlug(i: number) {
    setItems((cur) =>
      cur.map((it, idx) =>
        idx === i && !it.value ? { ...it, value: slugify(it.label) } : it,
      ),
    );
  }

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      {items.length === 0 && (
        <p className="text-xs text-zinc-500">
          No options yet. Add the choices the client picks from.
        </p>
      )}
      {items.map((opt, i) => (
        <div
          key={i}
          className="grid grid-cols-[1fr_1fr_auto] gap-2 rounded-md bg-zinc-50 p-2"
        >
          <input
            value={opt.label}
            onChange={(e) => update(i, { label: e.target.value })}
            onBlur={() => autoSlug(i)}
            placeholder="Label shown to client"
            className={inputCls}
          />
          <input
            value={opt.value}
            onChange={(e) => update(i, { value: e.target.value })}
            placeholder="Stored value (e.g. yes, no)"
            className={`${inputCls} font-mono text-xs`}
          />
          <button
            type="button"
            onClick={() => remove(i)}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="rounded-md border border-dashed border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:bg-zinc-50"
      >
        + Add option
      </button>
    </div>
  );
}
