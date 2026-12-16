import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/(workspace)/workspaces/[workspaceId]/export/route";

const WORKSPACE_ID = "3f2b8d54-9c1e-4a67-8b0a-5d2e1f7c9a10";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getWorkspace: vi.fn(),
  loadExportData: vi.fn(),
}));

vi.mock("@/features/auth/current-user", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/features/workspaces/queries", () => ({ getWorkspace: mocks.getWorkspace }));
vi.mock("@/features/export/queries", () => ({ loadExportData: mocks.loadExportData }));

function call(workspaceId: string, format?: string) {
  const query = format === undefined ? "" : `?format=${format}`;
  return GET(new Request(`http://localhost/workspaces/${workspaceId}/export${query}`), {
    params: Promise.resolve({ workspaceId }),
  });
}

describe("GET /workspaces/[workspaceId]/export", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getCurrentUser.mockResolvedValue({ id: "user-1", displayName: "Ann" });
    mocks.getWorkspace.mockResolvedValue({ id: WORKSPACE_ID, name: "Sample workspace" });
    mocks.loadExportData.mockResolvedValue({
      workspace: { id: WORKSPACE_ID, name: "Sample workspace" },
      pairs: [],
      versions: [],
      differences: [],
      decisions: [],
      statusChanges: [],
      names: new Map(),
    });
  });

  it("refuses an address that is not a workspace id, without touching the database", async () => {
    const response = await call("not-an-id", "json");

    expect(response.status).toBe(404);
    expect(mocks.getCurrentUser).not.toHaveBeenCalled();
  });

  it("refuses someone who is not signed in", async () => {
    mocks.getCurrentUser.mockResolvedValue(null);

    const response = await call(WORKSPACE_ID, "json");

    expect(response.status).toBe(401);
    expect(mocks.loadExportData).not.toHaveBeenCalled();
  });

  it("refuses an unknown or missing format", async () => {
    expect((await call(WORKSPACE_ID, "xml")).status).toBe(400);
    expect((await call(WORKSPACE_ID)).status).toBe(400);
  });

  it("says not found when the person cannot see the workspace", async () => {
    mocks.getWorkspace.mockResolvedValue(null);

    const response = await call(WORKSPACE_ID, "json");

    expect(response.status).toBe(404);
    expect(mocks.loadExportData).not.toHaveBeenCalled();
  });

  it("sends the whole export as a JSON download", async () => {
    const response = await call(WORKSPACE_ID, "json");

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/json; charset=utf-8");
    expect(response.headers.get("Content-Disposition")).toMatch(
      /^attachment; filename="meaningshift-sample-workspace-export-\d{4}-\d{2}-\d{2}\.json"$/,
    );
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const body = JSON.parse(await response.text());
    expect(body.workspace).toEqual({ id: WORKSPACE_ID, name: "Sample workspace" });
    expect(body.pairs).toEqual([]);
    expect(mocks.loadExportData).toHaveBeenCalledWith({
      id: WORKSPACE_ID,
      name: "Sample workspace",
    });
  });

  it("sends the pairs as a CSV download that Excel reads as UTF-8", async () => {
    const response = await call(WORKSPACE_ID, "pairs-csv");

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("text/csv; charset=utf-8");
    expect(response.headers.get("Content-Disposition")).toContain("-pairs-");
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes)).toContain(
      "pair_id,title,status",
    );
  });

  it("sends the decisions as a CSV download", async () => {
    const response = await call(WORKSPACE_ID, "decisions-csv");

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Disposition")).toContain("-decisions-");
    expect(await response.text()).toContain("flag_number");
  });
});
