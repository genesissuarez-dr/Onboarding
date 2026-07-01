"use client";
import { useRef, useState, useTransition } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type ExistingFile = {
  id: string;
  original_filename: string;
  size_bytes: number | null;
};

type Props = {
  clientId: string;
  questionId: string;
  questionSlug: string;
  maxFiles?: number;
  allowedExtensions?: string[];
  existing: ExistingFile[];
  /** Server action to record a new file row after a successful upload */
  recordFile: (params: {
    questionId: string;
    storagePath: string;
    originalFilename: string;
    mimeType: string;
    sizeBytes: number;
  }) => Promise<{ ok: true; file: ExistingFile } | { ok: false; error: string }>;
  /** Server action to delete a file */
  deleteFile: (
    fileId: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
};

function formatBytes(n: number | null): string {
  if (!n) return "";
  const units = ["B", "KB", "MB", "GB"];
  let v = n;
  let u = 0;
  while (v > 1024 && u < units.length - 1) {
    v /= 1024;
    u += 1;
  }
  return `${v.toFixed(v < 10 ? 1 : 0)} ${units[u]}`;
}

export function FileField({
  clientId,
  questionId,
  questionSlug,
  maxFiles = 1,
  allowedExtensions,
  existing,
  recordFile,
  deleteFile,
}: Props) {
  const [files, setFiles] = useState<ExistingFile[]>(existing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [, startTransition] = useTransition();

  async function handlePick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length === 0) return;

    setError(null);
    setBusy(true);

    try {
      const supabase = createSupabaseBrowserClient();

      for (const file of picked) {
        if (files.length >= maxFiles) {
          setError(
            `You can upload at most ${maxFiles} file${maxFiles === 1 ? "" : "s"} here.`,
          );
          break;
        }

        if (allowedExtensions && allowedExtensions.length > 0) {
          const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
          if (!allowedExtensions.includes(ext)) {
            setError(
              `"${file.name}" — file type .${ext} not allowed. Try one of: ${allowedExtensions.join(", ")}.`,
            );
            break;
          }
        }

        // 100 MB hard cap (also enforced at the storage bucket)
        if (file.size > 100 * 1024 * 1024) {
          setError(
            `"${file.name}" is over 100 MB. Compress or split the file and try again.`,
          );
          break;
        }

        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${clientId}/${questionSlug}/${Date.now()}-${safeName}`;

        const { error: upErr } = await supabase.storage
          .from("client-uploads")
          .upload(path, file, { upsert: false, cacheControl: "3600" });

        if (upErr) {
          setError(upErr.message);
          break;
        }

        const result = await recordFile({
          questionId,
          storagePath: path,
          originalFilename: file.name,
          mimeType: file.type || "application/octet-stream",
          sizeBytes: file.size,
        });

        if (!result.ok) {
          setError(result.error);
          // best-effort cleanup
          await supabase.storage.from("client-uploads").remove([path]);
          break;
        }

        setFiles((cur) => [...cur, result.file]);
      }
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleRemove(id: string) {
    setError(null);
    startTransition(async () => {
      const result = await deleteFile(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setFiles((cur) => cur.filter((f) => f.id !== id));
    });
  }

  const atMax = files.length >= maxFiles;

  return (
    <div className="space-y-2">
      {files.length > 0 && (
        <ul className="space-y-1">
          {files.map((f) => (
            <li
              key={f.id}
              className="flex items-center justify-between gap-3 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm"
            >
              <span className="truncate text-zinc-800">
                <span className="font-medium">{f.original_filename}</span>
                {f.size_bytes != null && (
                  <span className="ml-2 text-xs text-zinc-500">
                    ({formatBytes(f.size_bytes)})
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={() => handleRemove(f.id)}
                className="text-xs text-zinc-600 underline-offset-2 hover:text-zinc-900 hover:underline"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {!atMax && (
        <label className="block">
          <input
            ref={inputRef}
            type="file"
            multiple={maxFiles > 1}
            accept={
              allowedExtensions
                ? allowedExtensions.map((e) => `.${e}`).join(",")
                : undefined
            }
            onChange={handlePick}
            disabled={busy}
            className="block w-full cursor-pointer rounded-md border border-dashed border-zinc-300 bg-white px-3 py-3 text-sm text-zinc-600 file:mr-3 file:rounded-md file:border-0 file:bg-zinc-900 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:border-zinc-400"
          />
          {busy && (
            <p className="mt-1 text-xs text-zinc-500">Uploading…</p>
          )}
        </label>
      )}

      {error && (
        <p className="text-xs text-red-600">{error}</p>
      )}

      {maxFiles > 1 && (
        <p className="text-xs text-zinc-500">
          {files.length} of {maxFiles} uploaded
        </p>
      )}
    </div>
  );
}
