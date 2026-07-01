import type { Question, Answer, StoredFile } from "@/lib/questions";
import { ScheduleField } from "./ScheduleField";
import { FileField } from "./FileField";
import { RepeatGroupField } from "./RepeatGroupField";

type RecordFileFn = (params: {
  questionId: string;
  storagePath: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
}) => Promise<
  | { ok: true; file: { id: string; original_filename: string; size_bytes: number | null } }
  | { ok: false; error: string }
>;

type DeleteFileFn = (
  fileId: string,
) => Promise<{ ok: true } | { ok: false; error: string }>;

type Props = {
  question: Question;
  answer?: Answer;
  files?: StoredFile[];
  clientId: string;
  recordFile: RecordFileFn;
  deleteFile: DeleteFileFn;
};

const inputCls =
  "block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900";

export function QuestionField({
  question,
  answer,
  files,
  clientId,
  recordFile,
  deleteFile,
}: Props) {
  const name = `q:${question.id}`;
  const t = question.question_type;
  const valText = answer?.value_text ?? "";
  const valJson = answer?.value_json ?? null;

  const labelEl = (
    <div className="mb-2">
      <label
        htmlFor={name}
        className="block text-sm font-medium text-zinc-900"
      >
        {question.label}
        {question.is_required && (
          <span className="ml-1 text-zinc-400">*</span>
        )}
        {question.is_sensitive && (
          <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-800">
            Encrypted
          </span>
        )}
      </label>
      {question.helper_text && (
        <p className="mt-0.5 text-xs text-zinc-500">{question.helper_text}</p>
      )}
    </div>
  );

  let input: React.ReactNode = null;

  switch (t) {
    case "text":
    case "email":
    case "tel":
    case "url":
    case "number":
    case "date":
    case "color":
      input = (
        <input
          id={name}
          name={name}
          type={
            t === "text" ? "text" : t === "number" ? "number" : t
          }
          defaultValue={valText}
          required={question.is_required}
          placeholder={question.placeholder ?? undefined}
          className={inputCls}
        />
      );
      break;

    case "textarea":
      input = (
        <textarea
          id={name}
          name={name}
          defaultValue={valText}
          required={question.is_required}
          placeholder={question.placeholder ?? undefined}
          rows={4}
          className={inputCls}
        />
      );
      break;

    case "select":
      input = (
        <select
          id={name}
          name={name}
          defaultValue={valText}
          required={question.is_required}
          className={inputCls}
        >
          <option value="">— pick one —</option>
          {question.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
      break;

    case "radio": {
      const selected = valText;
      input = (
        <div className="space-y-1.5">
          {question.options.map((o) => (
            <label
              key={o.value}
              className="flex items-center gap-2 rounded-md bg-zinc-50 px-3 py-2 text-sm text-zinc-800 cursor-pointer hover:bg-zinc-100"
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                defaultChecked={selected === o.value}
                required={question.is_required}
                className="h-4 w-4 border-zinc-300 text-zinc-900 focus:ring-zinc-900"
              />
              {o.label}
            </label>
          ))}
        </div>
      );
      break;
    }

    case "multi_select": {
      const selected: string[] = Array.isArray(valJson)
        ? (valJson as string[])
        : [];
      input = (
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {question.options.map((o) => (
            <label
              key={o.value}
              className="flex items-center gap-2 rounded-md bg-zinc-50 px-3 py-2 text-sm text-zinc-800 cursor-pointer hover:bg-zinc-100"
            >
              <input
                type="checkbox"
                name={name}
                value={o.value}
                defaultChecked={selected.includes(o.value)}
                className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
              />
              {o.label}
            </label>
          ))}
        </div>
      );
      break;
    }

    case "checkbox":
      input = (
        <label className="flex items-start gap-3 rounded-md bg-zinc-50 px-3 py-3 text-sm text-zinc-800">
          <input
            type="checkbox"
            name={name}
            value="yes"
            defaultChecked={valText === "yes"}
            className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
          />
          <span>{question.placeholder ?? "Yes"}</span>
        </label>
      );
      break;

    case "address": {
      const a = (valJson as Record<string, string> | null) ?? {};
      input = (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-6">
          <input
            name={`${name}:street`}
            defaultValue={a.street ?? ""}
            placeholder="Street address"
            className={`${inputCls} sm:col-span-6`}
            required={question.is_required}
          />
          <input
            name={`${name}:city`}
            defaultValue={a.city ?? ""}
            placeholder="City"
            className={`${inputCls} sm:col-span-3`}
            required={question.is_required}
          />
          <input
            name={`${name}:state`}
            defaultValue={a.state ?? ""}
            placeholder="State / Region"
            className={`${inputCls} sm:col-span-2`}
            required={question.is_required}
          />
          <input
            name={`${name}:zip`}
            defaultValue={a.zip ?? ""}
            placeholder="ZIP / Postal"
            className={`${inputCls} sm:col-span-1`}
            required={question.is_required}
          />
        </div>
      );
      break;
    }

    case "schedule": {
      const v =
        valJson && typeof valJson === "object"
          ? (valJson as Record<
              string,
              { open: boolean; start: string; end: string }
            >)
          : null;
      input = <ScheduleField name={name} initial={v} />;
      break;
    }

    case "credential_group": {
      const c = (valJson as Record<string, string> | null) ?? {};
      input = (
        <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50/40 p-3">
          <input
            name={`${name}:url`}
            defaultValue={c.url ?? ""}
            placeholder="Login URL"
            className={inputCls}
          />
          <input
            name={`${name}:username`}
            defaultValue={c.username ?? ""}
            placeholder="Username or email"
            className={inputCls}
            autoComplete="off"
          />
          <input
            type="password"
            name={`${name}:password`}
            defaultValue={c.password ?? ""}
            placeholder="Password"
            className={inputCls}
            autoComplete="off"
          />
          <p className="pt-1 text-[11px] text-amber-800">
            We encrypt this before storing, never include it in any email, and
            permanently delete it once our team has imported it. Skip any
            field that doesn&apos;t apply.
          </p>
        </div>
      );
      break;
    }

    case "repeat_group": {
      const cfg = question.config as {
        maxItems?: number;
        fields?: Array<{
          slug: string;
          label: string;
          type: "text" | "email" | "tel" | "url" | "number" | "textarea";
          required?: boolean;
        }>;
      };
      const initial: Array<Record<string, string>> = Array.isArray(valJson)
        ? (valJson as Array<Record<string, string>>)
        : [];
      input = (
        <RepeatGroupField
          name={name}
          fields={cfg.fields ?? []}
          maxItems={cfg.maxItems ?? 4}
          initial={initial}
        />
      );
      break;
    }

    case "file": {
      const cfg = question.config as {
        maxFiles?: number;
        allowedExtensions?: string[];
      };
      input = (
        <FileField
          clientId={clientId}
          questionId={question.id}
          questionSlug={question.slug}
          maxFiles={cfg.maxFiles ?? 1}
          allowedExtensions={cfg.allowedExtensions}
          existing={
            (files ?? []).map((f) => ({
              id: f.id,
              original_filename: f.original_filename,
              size_bytes: f.size_bytes,
            }))
          }
          recordFile={recordFile}
          deleteFile={deleteFile}
        />
      );
      break;
    }

    default:
      input = (
        <p className="rounded-md bg-zinc-100 px-3 py-2 text-sm text-zinc-600">
          (This question type — <code>{t}</code> — isn&apos;t rendered yet.
          Coming in a later step.)
        </p>
      );
  }

  return (
    <div>
      {labelEl}
      {input}
    </div>
  );
}
