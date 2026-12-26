import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { PageMain } from "@/components/ui/page-main";
import { getCurrentUser } from "@/features/auth/current-user";
import { StudyStatusBadge } from "@/features/study/status-badge";
import { listStudies } from "@/features/study/queries";
import { getWorkspace } from "@/features/workspaces/queries";
import { formatDate } from "@/lib/utils/format-date";
import { workspaceIdSchema } from "@/lib/validation/workspace";

export const metadata: Metadata = { title: "Studies" };

type StudiesPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export default async function StudiesPage({ params }: Readonly<StudiesPageProps>) {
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
  const studies = await listStudies(workspaceId);
  const isOwner = workspace.ownerId === user.id;

  return (
    <PageMain>
      <PageHeader
        breadcrumbs={[
          { label: "All workspaces", href: "/workspaces" },
          { label: workspace.name, href: `/workspaces/${workspace.id}` },
          { label: "Studies" },
        ]}
        title="Studies"
        description="A study measures whether showing the flags helps reviewers notice a change in meaning. Reviewers answer for each pair with the flags shown or hidden, and their answers are compared with the right answers that only the owner knows."
        actions={
          isOwner ? (
            <Link href={`/workspaces/${workspace.id}/studies/new`} className={buttonClasses()}>
              New study
            </Link>
          ) : null
        }
      />

      {studies.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-muted">
          There are no studies in this workspace yet.
        </p>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {studies.map((study) => (
            <li
              key={study.id}
              className="relative flex flex-wrap items-center justify-between gap-3 px-6 py-5 transition-colors hover:bg-surface-2/60"
            >
              <Link
                href={`/workspaces/${workspace.id}/studies/${study.id}`}
                dir="auto"
                className="text-lg font-semibold tracking-tight after:absolute after:inset-0"
              >
                {study.name}
              </Link>
              <div className="flex items-center gap-3 text-sm text-muted">
                <StudyStatusBadge status={study.status} />
                <span>Created {formatDate(study.createdAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </PageMain>
  );
}
