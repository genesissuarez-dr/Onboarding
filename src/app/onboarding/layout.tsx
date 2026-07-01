import { requireClient } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { BrandBackground } from "@/components/BrandBackground";

export default async function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireClient();
  return (
    <div className="flex min-h-screen flex-col">
      <BrandBackground />
      <header className="sticky top-0 z-10 border-b border-white/60 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Logo width={120} priority />
            <span className="border-l border-zinc-300 pl-3 text-sm font-medium text-zinc-500">
              Onboarding
            </span>
          </div>
          <form action="/admin/logout" method="POST">
            <button
              type="submit"
              className="text-sm font-medium text-zinc-700 underline-offset-2 hover:text-zinc-900 hover:underline"
            >
              Save &amp; sign out
            </button>
          </form>
        </div>
      </header>
      <div className="flex-1">{children}</div>
    </div>
  );
}
