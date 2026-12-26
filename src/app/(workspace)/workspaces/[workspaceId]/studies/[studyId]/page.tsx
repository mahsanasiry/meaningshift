import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { PageMain } from "@/components/ui/page-main";
import { Panel } from "@/components/ui/panel";
import { getCurrentUser } from "@/features/auth/current-user";
import { listPairs } from "@/features/pairs/queries";
import { progressByParticipant } from "@/features/study/progress";
import { CloseStudyButton } from "@/features/study/close-study-button";
import { listAnsweredIds, listAssignments, listTruths, getStudy } from "@/features/study/queries";
import { StartStudyPanel } from "@/features/study/start-study-panel";
import { StudyStatusBadge } from "@/features/study/status-badge";
import { getWorkspace, listMembers } from "@/features/workspaces/queries";
import { formatDate } from "@/lib/utils/format-date";
import { workspaceIdSchema } from "@/lib/validation/workspace";

type StudyPageProps = {
  params: Promise<{ workspaceId: string; studyId: string }>;
};

export default async function StudyPage({ params }: Readonly<StudyPageProps>) {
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
  const isOwner = workspace.ownerId === user.id;
  const [assignments, answeredIds] = await Promise.all([
    listAssignments(studyId),
    listAnsweredIds(studyId),
  ]);
  const progress = progressByParticipant(assignments, answeredIds);

  const breadcrumbs = [
    { label: "All workspaces", href: "/workspaces" },
    { label: workspace.name, href: `/workspaces/${workspace.id}` },
    { label: "Studies", href: `/workspaces/${workspace.id}/studies` },
    { label: study.name },
  ];
  const meta = (
    <>
      <StudyStatusBadge status={study.status} />
      <span>Created {formatDate(study.createdAt)}</span>
    </>
  );

  if (!isOwner) {
    const mine = progress.find((entry) => entry.participantId === user.id);
    const remaining = mine ? mine.total - mine.answered : 0;

    return (
      <PageMain>
        <PageHeader breadcrumbs={breadcrumbs} title={study.name} meta={meta} />
        <Panel title="Your part" headingId="your-part" className="max-w-2xl">
          {study.status === "draft" ? (
            <p className="text-muted">This study has not started yet.</p>
          ) : !mine ? (
            <p className="text-muted">You are not taking part in this study.</p>
          ) : study.status === "closed" ? (
            <p className="text-muted">This study is closed. Thank you for taking part.</p>
          ) : remaining === 0 ? (
            <p>You have answered every pair. Thank you for taking part.</p>
          ) : (
            <div className="flex flex-col gap-4">
              <p>
                You have answered {mine.answered} of {mine.total} pairs.
              </p>
              <div>
                <Link
                  href={`/workspaces/${workspace.id}/studies/${study.id}/run`}
                  className={buttonClasses()}
                >
                  {mine.answered === 0 ? "Start" : "Continue"}
                </Link>
              </div>
            </div>
          )}
        </Panel>
      </PageMain>
    );
  }

  const [truths, pairs, members] = await Promise.all([
    listTruths(studyId),
    listPairs(workspaceId),
    listMembers(workspaceId),
  ]);
  const titleOf = new Map(pairs.map((pair) => [pair.id, pair.title || "Untitled pair"]));
  const nameOf = new Map(members.map((member) => [member.userId, member.displayName]));
  const reviewers = members.filter((member) => member.role !== "owner");

  return (
    <PageMain>
      <PageHeader breadcrumbs={breadcrumbs} title={study.name} meta={meta} />

      <div className="grid items-start gap-8 lg:grid-cols-2">
        <Panel title="The right answers" headingId="truths">
          <ul className="flex flex-col divide-y divide-border">
            {truths.map((truth) => (
              <li
                key={truth.pairId}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span dir="auto" className="font-medium">
                  {titleOf.get(truth.pairId) ?? "Removed pair"}
                </span>
                <span className="text-sm text-muted">
                  {truth.meaningChanged ? "Meaning changed" : "Meaning unchanged"}
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        {study.status === "draft" ? (
          <Panel title="Start the study" headingId="start">
            <StartStudyPanel
              studyId={study.id}
              pairIds={truths.map((truth) => truth.pairId)}
              reviewers={reviewers.map((reviewer) => ({
                userId: reviewer.userId,
                displayName: reviewer.displayName,
              }))}
            />
          </Panel>
        ) : (
          <Panel title="Progress" headingId="progress">
            <ul className="flex flex-col gap-4">
              {progress.map((entry) => (
                <li key={entry.participantId} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span dir="auto" className="font-medium">
                      {nameOf.get(entry.participantId) ?? "Unknown participant"}
                    </span>
                    <span className="text-muted">
                      {entry.answered} of {entry.total}
                    </span>
                  </div>
                  <progress
                    value={entry.answered}
                    max={entry.total}
                    aria-label={`Progress of ${nameOf.get(entry.participantId) ?? "a participant"}`}
                    className="h-2 w-full accent-accent"
                  />
                </li>
              ))}
            </ul>
            {study.status === "open" ? (
              <div className="mt-6 border-t border-border pt-5">
                <CloseStudyButton studyId={study.id} />
              </div>
            ) : null}
          </Panel>
        )}
      </div>
    </PageMain>
  );
}
