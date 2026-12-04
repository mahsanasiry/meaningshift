import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo";
import { formatDate } from "@/lib/utils/format-date";
import type { Workspace } from "./schemas";

type WorkspaceListProps = {
  workspaces: Workspace[];
  currentUserId: string;
};

export function WorkspaceList({ workspaces, currentUserId }: Readonly<WorkspaceListProps>) {
  if (workspaces.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-border p-8">
        <LogoMark className="size-10" />
        <p className="font-medium">No workspaces yet</p>
        <p className="max-w-prose text-sm text-muted">
          You have no workspaces yet. Create your first one with the form next to this list, then
          add the claim pairs of that project to it.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
      {workspaces.map((workspace) => {
        const isOwner = workspace.ownerId === currentUserId;
        return (
          <li
            key={workspace.id}
            className="relative flex flex-col gap-4 px-6 py-5 transition-colors hover:bg-surface-2/60"
          >
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
              <div className="flex min-w-0 flex-col gap-1">
                <Link
                  href={`/workspaces/${workspace.id}`}
                  dir="auto"
                  className="text-lg font-semibold tracking-tight after:absolute after:inset-0"
                >
                  {workspace.name}
                </Link>
                {workspace.description ? (
                  <p dir="auto" className="line-clamp-2 text-sm text-muted">
                    {workspace.description}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-3 text-sm text-muted">
                <Badge tone={isOwner ? "accent" : "neutral"}>
                  {isOwner ? "Owner" : "Reviewer"}
                </Badge>
                <span>Created {formatDate(workspace.createdAt)}</span>
              </div>
            </div>
            <div className="relative z-10 flex flex-wrap gap-2">
              <Link
                href={`/workspaces/${workspace.id}/pairs`}
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                Claim pairs
              </Link>
              {isOwner ? (
                <Link
                  href={`/workspaces/${workspace.id}/pairs/new`}
                  className={buttonClasses({ size: "sm" })}
                >
                  New claim pair
                </Link>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
