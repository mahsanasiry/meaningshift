import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { PageMain } from "@/components/ui/page-main";
import { getCurrentUser } from "@/features/auth/current-user";
import { ExportLinks } from "@/features/export/export-links";
import {
  applyPairQuery,
  describeResult,
  hasActiveFilters,
  parseListParams,
} from "@/features/pairs/list-params";
import { PairFilters } from "@/features/pairs/pair-filters";
import { PairList } from "@/features/pairs/pair-list";
import { PairPagination } from "@/features/pairs/pair-pagination";
import { listPairs } from "@/features/pairs/queries";
import { LoadSamplesButton } from "@/features/samples/load-samples-button";
import { getWorkspace } from "@/features/workspaces/queries";
import { workspaceIdSchema } from "@/lib/validation/workspace";

export const metadata: Metadata = { title: "Claim pairs" };

type PairsPageProps = {
  params: Promise<{ workspaceId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function PairsPage({ params, searchParams }: Readonly<PairsPageProps>) {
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

  const [pairs, rawParams] = await Promise.all([listPairs(workspaceId), searchParams]);
  const query = parseListParams(rawParams);
  const filtered = hasActiveFilters(query);
  const result = applyPairQuery(pairs, query, user.id);
  const isOwner = workspace.ownerId === user.id;
  const pathname = `/workspaces/${workspace.id}/pairs`;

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
          <>
            {pairs.length > 0 ? <ExportLinks workspaceId={workspace.id} /> : null}
            {isOwner ? (
              <Link href={`${pathname}/new`} className={buttonClasses()}>
                New claim pair
              </Link>
            ) : null}
          </>
        }
      />

      {pairs.length > 0 ? (
        <PairFilters params={query} resultSummary={describeResult(result, filtered)} />
      ) : null}
      <PairList
        pairs={result.items}
        filtered={filtered && pairs.length > 0}
        clearHref={pathname}
        emptyAction={isOwner ? <LoadSamplesButton workspaceId={workspace.id} /> : null}
      />
      <PairPagination
        pathname={pathname}
        params={query}
        page={result.page}
        pageCount={result.pageCount}
      />
    </PageMain>
  );
}
