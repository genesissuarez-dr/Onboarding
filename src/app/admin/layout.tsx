import { requireStaff } from "@/lib/auth";
import { Logo } from "@/components/Logo";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireStaff();
  const isOwner = user.role === "admin";

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Logo width={120} priority />
            <span className="border-l border-zinc-300 pl-3 text-sm font-medium text-zinc-500">
              Admin
            </span>
          </div>
          <div className="flex items-center gap-5">
            <a
              href="/admin"
              className="text-sm font-medium text-zinc-700 underline-offset-2 hover:text-zinc-900 hover:underline"
            >
              Dashboard
            </a>
            {isOwner && (
              <>
                <a
                  href="/admin/editor"
                  className="text-sm font-medium text-zinc-700 underline-offset-2 hover:text-zinc-900 hover:underline"
                >
                  Editor
                </a>
                <a
                  href="/admin/team"
                  className="text-sm font-medium text-zinc-700 underline-offset-2 hover:text-zinc-900 hover:underline"
                >
                  Team
                </a>
              </>
            )}
            <span className="hidden text-sm text-zinc-600 sm:inline">
              {user.email}
              {user.initials ? ` (${user.initials})` : ""}
            </span>
            <form action="/admin/logout" method="POST">
              <button
                type="submit"
                className="text-sm font-medium text-zinc-700 underline-offset-2 hover:text-zinc-900 hover:underline"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <div className="flex-1">{children}</div>
    </div>
  );
}
