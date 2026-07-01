export default function InvalidPortalPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="max-w-md text-center">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
          Digital Resource
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-zinc-900">
          We can&apos;t find that portal link
        </h1>
        <p className="mt-3 text-sm text-zinc-600">
          Double-check the URL from your invitation email, or reach out to your
          account manager and we&apos;ll send a fresh one.
        </p>
      </div>
    </main>
  );
}
