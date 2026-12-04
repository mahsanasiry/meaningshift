import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Panel } from "@/components/ui/panel";
import { PageHeader } from "@/components/ui/page-header";
import { PageMain } from "@/components/ui/page-main";
import { getCurrentUser } from "@/features/auth/current-user";
import { CreateWorkspaceForm } from "@/features/workspaces/create-workspace-form";
import { listWorkspaces } from "@/features/workspaces/queries";
import { WorkspaceList } from "@/features/workspaces/workspace-list";

export const metadata: Metadata = { title: "Workspaces" };

export default async function WorkspacesPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  const workspaces = await listWorkspaces();

  return (
    <PageMain>
      <PageHeader
        title="Workspaces"
        description="A workspace holds the claim pairs and reviews of one research project."
      />
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="your-workspaces" className="flex flex-col gap-4">
          <h2 id="your-workspaces" className="text-lg font-semibold tracking-tight">
            Your workspaces
          </h2>
          <WorkspaceList workspaces={workspaces} currentUserId={user.id} />
        </section>
        <Panel title="New workspace" headingId="new-workspace" className="lg:sticky lg:top-24">
          <CreateWorkspaceForm />
        </Panel>
      </div>
    </PageMain>
  );
}
