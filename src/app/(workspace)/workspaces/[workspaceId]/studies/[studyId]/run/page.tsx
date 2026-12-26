import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/page-header";
import { PageMain } from "@/components/ui/page-main";
import { Panel } from "@/components/ui/panel";
import { getCurrentUser } from "@/features/auth/current-user";
import { DIFFERENCE_CATEGORIES } from "@/features/detection/types";
import { CategoryLegend } from "@/features/differences/category-legend";
import { DifferencesPanel } from "@/features/differences/differences-panel";
import { absentFor, marksFor } from "@/features/differences/marks";
import { listDifferences } from "@/features/differences/queries";
import { numberDifferences } from "@/features/differences/schemas";
import { getPair } from "@/features/pairs/queries";
import { VersionCard } from "@/features/pairs/version-card";
import { AnswerForm } from "@/features/study/answer-form";
import { nextAssignment } from "@/features/study/progress";
import { getStudy, listAnsweredIds, listAssignments } from "@/features/study/queries";
import { getWorkspace } from "@/features/workspaces/queries";
import { workspaceIdSchema } from "@/lib/validation/workspace";

type StudyRunPageProps = {
  params: Promise<{ workspaceId: string; studyId: string }>;
};

// One pair at a time, in the participant's own order. Whether the flags are shown is decided by
// the database: for a pair assigned without flags, no flags are returned at all.
export default async function StudyRunPage({ params }: Readonly<StudyRunPageProps>) {
  const { workspaceId, studyId } = await params;
  if (
    !workspaceIdSchema.safeParse(workspaceId).success ||
    !workspaceIdSchema.safeParse(studyId).success
  ) {
    notFound();
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const [workspace, study] = await Promise.all([getWorkspace(workspaceId), getStudy(studyId)]);
  if (!workspace || !study || study.workspaceId !== workspaceId) {
    notFound();
  }

  const overview = `/workspaces/${workspace.id}/studies/${study.id}`;
  if (workspace.ownerId === user.id || study.status !== "open") {
    redirect(overview);
  }

  const [assignments, answeredIds] = await Promise.all([
    listAssignments(studyId),
    listAnsweredIds(studyId),
  ]);
  const mine = assignments.filter((assignment) => assignment.participantId === user.id);
  const next = nextAssignment(assignments, answeredIds, user.id);
  if (mine.length === 0 || next === null) {
    redirect(overview);
  }

  const pair = await getPair(next.pairId);
  if (!pair) {
    notFound();
  }

  const flagsShown = next.condition === "flags";
  const differences = flagsShown ? numberDifferences(await listDifferences(pair.summary.id)) : [];
  const categoriesPresent = DIFFERENCE_CATEGORIES.filter((category) =>
    differences.some((difference) => difference.category === category),
  );
  const answered = mine.filter((assignment) => answeredIds.has(assignment.id)).length;

  return (
    <PageMain>
      <PageHeader
        breadcrumbs={[
          { label: "All workspaces", href: "/workspaces" },
          { label: workspace.name, href: `/workspaces/${workspace.id}` },
          { label: "Studies", href: `/workspaces/${workspace.id}/studies` },
          { label: study.name, href: overview },
        ]}
        title={`Pair ${answered + 1} of ${mine.length}`}
        description="Read both versions, then say whether the meaning changed. Take the time you need."
      />
      <progress
        value={answered}
        max={mine.length}
        aria-label="Your progress through the pairs"
        className="h-2 w-full max-w-xl accent-accent"
      />

      <section aria-labelledby="compare" className="flex flex-col gap-5">
        <h2 id="compare" className="text-2xl font-semibold tracking-tight">
          The two versions
        </h2>
        {flagsShown ? (
          <>
            <p className="max-w-prose text-sm text-muted">
              Marked passages are suggestions from the tool. They are not verdicts, and a passage
              without a mark may still differ in meaning.
            </p>
            <CategoryLegend categories={categoriesPresent} />
          </>
        ) : null}
        <div className="grid overflow-hidden rounded-xl border border-border bg-surface md:grid-cols-2 md:divide-x md:divide-border">
          <VersionCard
            heading="Version A"
            side="A"
            version={pair.versionA}
            marks={flagsShown ? marksFor("a", differences) : []}
            absent={flagsShown ? absentFor("a", differences) : []}
          />
          <VersionCard
            heading="Version B"
            side="B"
            version={pair.versionB}
            marks={flagsShown ? marksFor("b", differences) : []}
            absent={flagsShown ? absentFor("b", differences) : []}
          />
        </div>
      </section>

      {flagsShown ? (
        <section aria-labelledby="flagged" className="flex flex-col gap-5">
          <h2 id="flagged" className="text-2xl font-semibold tracking-tight">
            Flagged differences
          </h2>
          <DifferencesPanel differences={differences} />
        </section>
      ) : null}

      <Panel title="Your answer" headingId="answer" className="max-w-3xl">
        <AnswerForm key={next.id} assignmentId={next.id} />
      </Panel>
    </PageMain>
  );
}
