import { notFound, redirect } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/ui/page-header";
import { PageMain } from "@/components/ui/page-main";
import { Panel } from "@/components/ui/panel";
import { getCurrentUser } from "@/features/auth/current-user";
import { DIFFERENCE_CATEGORIES } from "@/features/detection/types";
import { CategoryLegend } from "@/features/differences/category-legend";
import { DifferencesPanel } from "@/features/differences/differences-panel";
import { absentFor, marksFor } from "@/features/differences/marks";
import { listDifferences } from "@/features/differences/queries";
import { RunDetectionButton } from "@/features/differences/run-detection-button";
import { numberDifferences } from "@/features/differences/schemas";
import { getPair } from "@/features/pairs/queries";
import { StatusBadge } from "@/features/pairs/status-badge";
import { VersionCard } from "@/features/pairs/version-card";
import { DecisionBox } from "@/features/review/decision-box";
import { groupByDifference, type DecisionView } from "@/features/review/logic";
import { PairHistory } from "@/features/review/pair-history";
import { listDecisions, listHistory, listNames } from "@/features/review/queries";
import { StatusForm } from "@/features/review/status-form";
import { getWorkspace } from "@/features/workspaces/queries";
import { formatDate } from "@/lib/utils/format-date";
import { workspaceIdSchema } from "@/lib/validation/workspace";

type PairPageProps = {
  params: Promise<{ workspaceId: string; pairId: string }>;
  searchParams: Promise<{ analysis?: string }>;
};

export default async function PairPage({ params, searchParams }: Readonly<PairPageProps>) {
  const { workspaceId, pairId } = await params;
  const { analysis } = await searchParams;
  if (!workspaceIdSchema.safeParse(workspaceId).success) {
    notFound();
  }
  if (!workspaceIdSchema.safeParse(pairId).success) {
    notFound();
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  const pair = await getPair(pairId);
  if (!pair || pair.summary.workspaceId !== workspaceId) {
    notFound();
  }

  const [workspace, stored, decisions, history] = await Promise.all([
    getWorkspace(workspaceId),
    listDifferences(pairId),
    listDecisions(pairId),
    listHistory(pairId),
  ]);
  const differences = numberDifferences(stored);
  const names = await listNames([
    ...decisions.map((decision) => decision.reviewerId),
    ...history.map((event) => event.actorId),
  ]);
  const decisionViews: DecisionView[] = decisions.map((decision) => ({
    ...decision,
    reviewerName: names.get(decision.reviewerId) ?? "Unknown reviewer",
  }));
  const decisionsByDifference = groupByDifference(decisionViews);
  const flagNumbers = new Map(differences.map((difference) => [difference.id, difference.number]));
  const lastStatusChange = history.find((event) => event.kind === "status_changed");
  const categoriesPresent = DIFFERENCE_CATEGORIES.filter((category) =>
    differences.some((difference) => difference.category === category),
  );
  const canRunAgain =
    workspace?.ownerId === user.id &&
    pair.summary.status === "unreviewed" &&
    pair.summary.reviewerIds.length === 0;

  return (
    <PageMain>
      <PageHeader
        breadcrumbs={[
          { label: "All workspaces", href: "/workspaces" },
          { label: workspace?.name ?? "Workspace", href: `/workspaces/${workspaceId}` },
          { label: "Claim pairs", href: `/workspaces/${workspaceId}/pairs` },
        ]}
        title={pair.summary.title || "Untitled pair"}
        meta={
          <>
            <StatusBadge status={pair.summary.status} />
            <span>Added {formatDate(pair.summary.createdAt)}</span>
          </>
        }
      />

      {analysis === "failed" ? (
        <Alert tone="error">
          The pair was saved, but the possible differences could not be saved. Use Run detection
          again below.
        </Alert>
      ) : null}

      <section aria-labelledby="compare" className="flex flex-col gap-5">
        <div>
          <h2 id="compare" className="text-2xl font-semibold tracking-tight">
            Compare the two versions
          </h2>
          <p className="mt-1 max-w-prose text-sm text-muted">
            Marked passages are suggestions for you to review. They are not verdicts, and a passage
            without a mark may still differ in meaning.
          </p>
        </div>
        <CategoryLegend categories={categoriesPresent} />
        <div className="grid overflow-hidden rounded-xl border border-border bg-surface md:grid-cols-2 md:divide-x md:divide-border">
          <VersionCard
            heading="Version A"
            side="A"
            version={pair.versionA}
            marks={marksFor("a", differences)}
            absent={absentFor("a", differences)}
          />
          <VersionCard
            heading="Version B"
            side="B"
            version={pair.versionB}
            marks={marksFor("b", differences)}
            absent={absentFor("b", differences)}
          />
        </div>
      </section>

      <Panel title="Overall review" headingId="overall" className="max-w-3xl">
        <div className="mb-5 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
            <span>Current status</span>
            <StatusBadge status={pair.summary.status} />
          </div>
          {lastStatusChange?.reason ? (
            <p dir="auto" className="whitespace-pre-wrap text-sm leading-relaxed">
              {lastStatusChange.reason}
            </p>
          ) : (
            <p className="text-sm text-muted">No overall status has been set yet.</p>
          )}
        </div>
        <StatusForm pairId={pairId} currentStatus={pair.summary.status} />
      </Panel>

      <section aria-labelledby="flagged" className="flex flex-col gap-5">
        <h2 id="flagged" className="text-2xl font-semibold tracking-tight">
          Flagged differences
        </h2>
        <DifferencesPanel
          differences={differences}
          renderReview={(difference) => (
            <DecisionBox
              pairId={pairId}
              differenceId={difference.id}
              currentUserId={user.id}
              decisions={decisionsByDifference.get(difference.id) ?? []}
            />
          )}
        />
      </section>

      <section aria-labelledby="history" className="flex max-w-3xl flex-col gap-5">
        <h2 id="history" className="text-2xl font-semibold tracking-tight">
          Review history
        </h2>
        <PairHistory events={history} names={names} flagNumbers={flagNumbers} />
      </section>

      {canRunAgain ? (
        <Panel title="Run detection" headingId="rerun" className="max-w-xl">
          <p className="mb-4 text-sm text-muted">
            Replaces the flags above with a fresh result. This is possible only until someone has
            reviewed the pair.
          </p>
          <RunDetectionButton
            pairId={pairId}
            versionA={{ body: pair.versionA.body, language: pair.versionA.language }}
            versionB={{ body: pair.versionB.body, language: pair.versionB.language }}
          />
        </Panel>
      ) : null}
    </PageMain>
  );
}
