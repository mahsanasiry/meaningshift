import { getCurrentUser } from "@/features/auth/current-user";
import {
  buildExport,
  exportFilename,
  toDecisionsCsv,
  toPairsCsv,
  type ExportKind,
} from "@/features/export/build";
import { loadExportData } from "@/features/export/queries";
import { getWorkspace } from "@/features/workspaces/queries";
import { workspaceIdSchema } from "@/lib/validation/workspace";

export const dynamic = "force-dynamic";

const FORMATS: Record<string, ExportKind> = {
  json: "export",
  "pairs-csv": "pairs",
  "decisions-csv": "decisions",
};

function problem(status: number, message: string): Response {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(
  request: Request,
  context: { params: Promise<{ workspaceId: string }> },
): Promise<Response> {
  const { workspaceId } = await context.params;
  if (!workspaceIdSchema.safeParse(workspaceId).success) {
    return problem(404, "Workspace not found.");
  }

  const user = await getCurrentUser();
  if (!user) {
    return problem(401, "Sign in to export.");
  }

  const kind = FORMATS[new URL(request.url).searchParams.get("format") ?? ""];
  if (!kind) {
    return problem(400, "Unknown format. Use json, pairs-csv or decisions-csv.");
  }

  const workspace = await getWorkspace(workspaceId);
  if (!workspace) {
    return problem(404, "Workspace not found.");
  }

  const now = new Date();
  const document = buildExport(
    await loadExportData({ id: workspace.id, name: workspace.name }),
    now,
  );
  const body =
    kind === "export"
      ? JSON.stringify(document, null, 2)
      : kind === "pairs"
        ? toPairsCsv(document)
        : toDecisionsCsv(document);

  return new Response(body, {
    headers: {
      "Content-Type":
        kind === "export" ? "application/json; charset=utf-8" : "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${exportFilename(workspace.name, kind, now)}"`,
      "Cache-Control": "no-store",
    },
  });
}
