import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { BrandBackground } from "@/components/BrandBackground";
import { login } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getCurrentUser();
  if (user?.role === "admin" || user?.role === "am") redirect("/admin");
  if (user?.role === "client") redirect("/welcome");

  const sp = await searchParams;
  const error = sp?.error;

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <BrandBackground />
      <div className="w-full max-w-sm space-y-7 rounded-3xl border border-white/60 bg-white/70 p-8 shadow-xl backdrop-blur-xl">
        <div>
          <Logo width={180} priority />
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-ink">
            Team sign-in
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Welcome back. Sign in to manage client onboarding.
          </p>
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <form action={login} className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-zinc-700">Email</span>
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-zinc-700">Password</span>
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900"
            />
          </label>
          <button
            type="submit"
            className="w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
          >
            Sign in
          </button>
        </form>

        <p className="text-xs text-zinc-500">
          Clients sign in through the magic link your account manager sends them
          — no password needed on their end.
        </p>
      </div>
    </main>
  );
}
