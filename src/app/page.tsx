import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { BrandBackground } from "@/components/BrandBackground";

export default async function Home() {
  const user = await getCurrentUser();
  if (user?.role === "admin" || user?.role === "am") redirect("/admin");
  if (user?.role === "client") redirect("/welcome");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-4 py-12">
      <BrandBackground />
      <div className="text-center">
        <Logo width={240} priority className="mx-auto" />
        <h1 className="mt-8 text-4xl font-semibold tracking-tight text-ink">
          Client Onboarding Portal
        </h1>
        <p className="mx-auto mt-4 max-w-md text-zinc-600">
          A premium, branded space to onboard new clients — no Google Doc
          back-and-forth.
        </p>
        <div className="mx-auto mt-5 flex justify-center gap-1.5">
          <span className="h-1.5 w-8 rounded-full bg-brand" />
          <span className="h-1.5 w-8 rounded-full bg-dr-blue" />
          <span className="h-1.5 w-8 rounded-full bg-dr-lime" />
          <span className="h-1.5 w-8 rounded-full bg-dr-gray" />
        </div>
      </div>
      <div className="flex flex-col items-center gap-3">
        <Link
          href="/login"
          className="rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:opacity-90"
        >
          Team sign-in
        </Link>
        <p className="text-xs text-zinc-500">
          Clients: check your inbox for the magic-link email from your account
          manager.
        </p>
      </div>
    </main>
  );
}
