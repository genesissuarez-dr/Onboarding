"use client";
import { useState } from "react";

type DaySchedule = {
  open: boolean;
  start: string; // HH:MM
  end: string;
};

type ScheduleValue = Record<string, DaySchedule>;

const DAYS = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
];

const DEFAULT: ScheduleValue = Object.fromEntries(
  DAYS.map((d) => [d.key, { open: false, start: "09:00", end: "17:00" }]),
);

export function ScheduleField({
  name,
  initial,
}: {
  name: string;
  initial: ScheduleValue | null;
}) {
  const [val, setVal] = useState<ScheduleValue>({
    ...DEFAULT,
    ...(initial ?? {}),
  });

  function update(day: string, patch: Partial<DaySchedule>) {
    setVal((cur) => ({ ...cur, [day]: { ...cur[day], ...patch } }));
  }

  return (
    <div className="space-y-1.5">
      <input type="hidden" name={name} value={JSON.stringify(val)} />
      {DAYS.map((d) => {
        const day = val[d.key];
        return (
          <div
            key={d.key}
            className="grid grid-cols-[100px_80px_1fr_1fr] items-center gap-2 rounded-md bg-zinc-50 px-3 py-2"
          >
            <span className="text-sm text-zinc-800">{d.label}</span>
            <label className="flex items-center gap-1.5 text-xs text-zinc-600">
              <input
                type="checkbox"
                checked={day.open}
                onChange={(e) => update(d.key, { open: e.target.checked })}
                className="h-3.5 w-3.5 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
              />
              Open
            </label>
            <input
              type="time"
              value={day.start}
              disabled={!day.open}
              onChange={(e) => update(d.key, { start: e.target.value })}
              className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm disabled:bg-zinc-100 disabled:text-zinc-400"
            />
            <input
              type="time"
              value={day.end}
              disabled={!day.open}
              onChange={(e) => update(d.key, { end: e.target.value })}
              className="w-full rounded-md border border-zinc-300 bg-white px-2 py-1 text-sm disabled:bg-zinc-100 disabled:text-zinc-400"
            />
          </div>
        );
      })}
    </div>
  );
}
