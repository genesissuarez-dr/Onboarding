"use client";
import { useState } from "react";
import { OptionsEditor } from "./OptionsEditor";

type Option = { value: string; label: string };

const TYPES_WITH_OPTIONS = new Set(["select", "multi_select", "radio"]);
const TYPES_WITH_CONFIG = new Set(["file", "repeat_group"]);

const ALL_TYPES: Array<{ value: string; label: string }> = [
  { value: "text", label: "Text (short)" },
  { value: "textarea", label: "Text (long / paragraph)" },
  { value: "email", label: "Email" },
  { value: "tel", label: "Phone" },
  { value: "url", label: "URL" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "color", label: "Color picker" },
  { value: "select", label: "Dropdown (pick one)" },
  { value: "multi_select", label: "Checkboxes (pick many)" },
  { value: "radio", label: "Radio buttons (pick one)" },
  { value: "checkbox", label: "Single checkbox (yes/no)" },
  { value: "address", label: "Address (street/city/state/zip)" },
  { value: "schedule", label: "Weekly schedule grid" },
  { value: "credential_group", label: "Credential (URL + username + password)" },
  { value: "file", label: "File upload" },
  { value: "repeat_group", label: "Repeatable group (advanced)" },
];

const configExamples: Record<string, string> = {
  file: '{\n  "maxFiles": 1,\n  "allowedExtensions": ["png","jpg","pdf"]\n}',
  repeat_group:
    '{\n  "maxItems": 4,\n  "fields": [\n    {"slug":"first-name","label":"First name","type":"text","required":true},\n    {"slug":"email","label":"Email","type":"email","required":true}\n  ]\n}',
};

export function QuestionTypeFields({
  initialType,
  initialOptions,
  initialConfig,
}: {
  initialType: string;
  initialOptions: Option[];
  initialConfig: Record<string, unknown>;
}) {
  const [type, setType] = useState(initialType);

  return (
    <>
      <label className="block">
        <span className="text-sm font-medium text-zinc-700">Question type</span>
        <select
          name="question_type"
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
        >
          {ALL_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </label>

      {TYPES_WITH_OPTIONS.has(type) && (
        <div>
          <p className="text-sm font-medium text-zinc-700">Choices</p>
          <p className="mb-2 text-xs text-zinc-500">
            Labels are what the client reads. Values are the stored answer
            (lowercase, dashes — e.g. <code>yes</code>, <code>not-sure</code>).
          </p>
          <OptionsEditor name="options" initial={initialOptions} />
        </div>
      )}

      {TYPES_WITH_CONFIG.has(type) && (
        <label className="block">
          <span className="text-sm font-medium text-zinc-700">
            Config (JSON)
          </span>
          <textarea
            name="config"
            rows={type === "repeat_group" ? 8 : 4}
            defaultValue={
              Object.keys(initialConfig).length > 0
                ? JSON.stringify(initialConfig, null, 2)
                : (configExamples[type] ?? "{}")
            }
            spellCheck={false}
            className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-xs shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
          />
          <span className="mt-1 block text-xs text-zinc-500">
            {type === "file"
              ? "maxFiles caps how many files. allowedExtensions whitelists file types."
              : "fields[] defines the inputs in each repeatable row. maxItems caps how many rows."}
          </span>
        </label>
      )}
    </>
  );
}
