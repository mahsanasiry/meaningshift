import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { PageMain } from "@/components/ui/page-main";

export default function WorkspaceNotFound() {
  return (
    <PageMain>
      <div className="flex max-w-xl flex-col items-start gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Workspace not found</h1>
        <p className="text-muted">It may not exist, or you may not have access to it.</p>
        <Link href="/workspaces" className={buttonClasses({ variant: "secondary" })}>
          Back to your workspaces
        </Link>
      </div>
    </PageMain>
  );
}
