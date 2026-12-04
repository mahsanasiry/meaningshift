import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { PageMain } from "@/components/ui/page-main";
import { getCurrentUser } from "@/features/auth/current-user";
import { CreatePairForm } from "@/features/pairs/create-pair-form";
import { getWorkspace } from "@/features/workspaces/queries";
import { workspaceIdSchema } from "@/lib/validation/workspace";

export const metadata: Metadata = { title: "New claim pair" };

type NewPairPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export default async function NewPairPage({ params }: Readonly<NewPairPageProps>) {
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
    redirect(`/workspaces/${workspace.id}/pairs`);
  }

  return (
    <PageMain>
      <PageHeader
        breadcrumbs={[
          { label: "All workspaces", href: "/workspaces" },
          { label: workspace.name, href: `/workspaces/${workspace.id}` },
          { label: "Claim pairs", href: `/workspaces/${workspace.id}/pairs` },
          { label: "New" },
        ]}
        title="New claim pair"
        description="Record the two versions of one claim. MeaningShift suggests where their meaning may differ; a person decides whether it really does."
      />
      <CreatePairForm workspaceId={workspace.id} />
    </PageMain>
  );
}
