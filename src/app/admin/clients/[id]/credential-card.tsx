"use client";
import { useState, useTransition } from "react";

type Revealed = { url: string; username: string; password: string };

type Props = {
  answerId: string;
  questionLabel: string;
  reveal: (
    answerId: string,
  ) => Promise<{ ok: true; data: Revealed } | { ok: false; error: string }>;
  deleteIt: (
    answerId: string,
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
};

function CopyInline({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  if (!text) return null;
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {}
      }}
      className="ml-2 text-[10px] font-medium uppercase tracking-wide text-zinc-500 underline-offset-2 hover:text-zinc-900 hover:underline"
      title={`Copy ${label}`}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function CredentialCard({
  answerId,
  questionLabel,
  reveal,
  deleteIt,
}: Props) {
  const [data, setData] = useState<Revealed | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [busy, startTransition] = useTransition();

  if (deleted) {
    return (
      <div className="rounded-md border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-500">
        <span className="font-medium text-zinc-700">{questionLabel}</span> —
        permanently deleted ✓
      </div>
    );
  }

  return (
    <div className="rounded-md border border-amber-200 bg-amber-50/40 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm font-medium text-zinc-900">
          {questionLabel}
          <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-800">
            Encrypted
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!data && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError(null);
                startTransition(async () => {
                  const r = await reveal(answerId);
                  if (r.ok) setData(r.data);
                  else setError(r.error);
                });
              }}
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-zinc-800"
            >
              {busy ? "Revealing…" : "Reveal"}
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (
                !confirm(
                  `Permanently delete this credential? This cannot be undone. Make sure you've imported it into your password manager first.`,
                )
              )
                return;
              setError(null);
              startTransition(async () => {
                const r = await deleteIt(answerId);
                if (r.ok) {
                  setData(null);
                  setDeleted(true);
                } else {
                  setError(r.error);
                }
              });
            }}
            className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 shadow-sm transition hover:bg-red-50"
            title="Mark as imported & permanently delete"
          >
            Mark imported &amp; delete
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-2 text-xs text-red-700">{error}</p>
      )}

      {data && (
        <dl className="mt-3 space-y-2 rounded-md border border-zinc-200 bg-white p-3 text-sm">
          <Row label="URL" value={data.url} />
          <Row label="Username" value={data.username} />
          <Row label="Password" value={data.password} />
        </dl>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-2 last:border-0 last:pb-0">
      <div className="min-w-0 flex-1">
        <div className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">
          {label}
        </div>
        <div className="break-all font-mono text-xs text-zinc-800">
          {value || <span className="text-zinc-400">—</span>}
        </div>
      </div>
      <CopyInline text={value} label={label} />
    </div>
  );
}
