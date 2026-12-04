import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Logo } from "@/components/ui/logo";
import { getCurrentUser } from "@/features/auth/current-user";
import { SignOutButton } from "@/features/auth/sign-out-button";

// Every page in this area depends on the signed-in user, so none of it can be prerendered.
export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({ children }: Readonly<{ children: ReactNode }>) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only rounded-lg bg-accent px-4 py-2 text-accent-foreground focus:not-sr-only focus:absolute focus:start-3 focus:top-3 focus:z-30"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-6">
            <Link href="/workspaces" aria-label="MeaningShift, all workspaces">
              <Logo />
            </Link>
            <nav aria-label="Main">
              <Link
                href="/workspaces"
                className="rounded-md px-2.5 py-1.5 text-sm font-medium text-muted transition-colors hover:text-foreground"
              >
                Workspaces
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <Avatar name={user.displayName} />
            <span dir="auto" className="hidden max-w-40 truncate text-sm font-medium sm:inline">
              {user.displayName}
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
