import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { PageMain } from "@/components/ui/page-main";
import { Panel } from "@/components/ui/panel";
import { getCurrentUser } from "@/features/auth/current-user";
import { AddReviewerForm } from "@/features/workspaces/add-reviewer-form";
import { getWorkspace, listMembers } from "@/features/workspaces/queries";
import { formatDate } from "@/lib/utils/format-date";
import { workspaceIdSchema } from "@/lib/validation/workspace";

type WorkspacePageProps = {
  params: Promise<{ workspaceId: string }>;
};

export default async function WorkspacePage({ params }: Readonly<WorkspacePageProps>) {
  const { workspaceId } = await params;
  if (!workspaceIdSchema.safeParse(workspaceId).success) {
    notFound();
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const workspace = await getWorkspace(workspaceId);
  if (!workspace) {
    notFound();
  }
  const members = await listMembers(workspaceId);
  const isOwner = workspace.ownerId === user.id;

  return (
    <PageMain>
      <PageHeader
        breadcrumbs={[{ label: "All workspaces", href: "/workspaces" }, { label: workspace.name }]}
        title={workspace.name}
        meta={
          <>
            <Badge tone={isOwner ? "accent" : "neutral"}>{isOwner ? "Owner" : "Reviewer"}</Badge>
            <span>Created {formatDate(workspace.createdAt)}</span>
          </>
        }
        description={workspace.description || undefined}
        actions={
          <>
            <Link
              href={`/workspaces/${workspace.id}/studies`}
              className={buttonClasses({ variant: "secondary" })}
            >
              Studies
            </Link>
            <Link href={`/workspaces/${workspace.id}/pairs`} className={buttonClasses()}>
              Open claim pairs
            </Link>
          </>
        }
      />

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Members" headingId="members">
          <ul className="flex flex-col divide-y divide-border">
            {members.map((member) => (
              <li
                key={member.userId}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={member.displayName} />
                  <span dir="auto" className="truncate font-medium">
                    {member.displayName}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm text-muted">
                  <Badge tone={member.role === "owner" ? "accent" : "neutral"}>
                    {member.role === "owner" ? "Owner" : "Reviewer"}
                  </Badge>
                  <span>Added {formatDate(member.addedAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Add a reviewer" headingId="add-reviewer">
          {isOwner ? (
            <AddReviewerForm workspaceId={workspace.id} />
          ) : (
            <p className="text-muted">Only the owner of a workspace can add reviewers.</p>
          )}
        </Panel>
      </div>
    </PageMain>
  );
}
