import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { PageMain } from "@/components/ui/page-main";
import { getCurrentUser } from "@/features/auth/current-user";
import { PairList } from "@/features/pairs/pair-list";
import { listPairs } from "@/features/pairs/queries";
import { getWorkspace } from "@/features/workspaces/queries";
import { workspaceIdSchema } from "@/lib/validation/workspace";

export const metadata: Metadata = { title: "Claim pairs" };

type PairsPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export default async function PairsPage({ params }: Readonly<PairsPageProps>) {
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
  const pairs = await listPairs(workspaceId);
  const isOwner = workspace.ownerId === user.id;

  return (
    <PageMain>
      <PageHeader
        breadcrumbs={[
          { label: "All workspaces", href: "/workspaces" },
          { label: workspace.name, href: `/workspaces/${workspace.id}` },
          { label: "Claim pairs" },
        ]}
        title="Claim pairs"
        description="Each pair holds two versions of one claim, with their sources, languages and dates."
        actions={
          isOwner ? (
            <Link href={`/workspaces/${workspace.id}/pairs/new`} className={buttonClasses()}>
              New claim pair
            </Link>
          ) : null
        }
      />
      <PairList pairs={pairs} />
    </PageMain>
  );
}
