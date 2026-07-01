import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export default async function EditorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin(); // owners only — AMs get bounced to /admin
  return (
    <div>
      <div className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3 text-sm">
          <Link
            href="/admin"
            className="text-zinc-500 hover:text-zinc-900"
          >
            ← Dashboard
          </Link>
          <span className="text-zinc-300">|</span>
          <Link href="/admin/editor" className="font-medium text-zinc-900">
            Editor
          </Link>
          <Link
            href="/admin/editor/services"
            className="text-zinc-600 hover:text-zinc-900"
          >
            Services
          </Link>
          <Link
            href="/admin/editor/sections"
            className="text-zinc-600 hover:text-zinc-900"
          >
            Standalone sections
          </Link>
        </div>
      </div>
      {children}
    </div>
  );
}
