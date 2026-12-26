import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { PageMain } from "@/components/ui/page-main";
import { getCurrentUser } from "@/features/auth/current-user";
import { listPairs } from "@/features/pairs/queries";
import { CreateStudyForm } from "@/features/study/create-study-form";
import { getWorkspace } from "@/features/workspaces/queries";
import { workspaceIdSchema } from "@/lib/validation/workspace";

export const metadata: Metadata = { title: "New study" };

type NewStudyPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export default async function NewStudyPage({ params }: Readonly<NewStudyPageProps>) {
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
  if (workspace.ownerId !== user.id) {
    redirect(`/workspaces/${workspace.id}/studies`);
  }
  const pairs = await listPairs(workspaceId);

  return (
    <PageMain>
      <PageHeader
        breadcrumbs={[
          { label: "All workspaces", href: "/workspaces" },
          { label: workspace.name, href: `/workspaces/${workspace.id}` },
          { label: "Studies", href: `/workspaces/${workspace.id}/studies` },
          { label: "New" },
        ]}
        title="New study"
        description="Choose the pairs and record, for each, whether the meaning really changed. Use pairs nobody has reviewed yet, because participants can see the review activity of the pairs in this workspace."
      />
      {pairs.length < 2 ? (
        <p className="rounded-xl border border-dashed border-border p-8 text-muted">
          A study needs at least two claim pairs. Add pairs to this workspace first.
        </p>
      ) : (
        <CreateStudyForm workspaceId={workspace.id} pairs={pairs} />
      )}
    </PageMain>
  );
}
