import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/services/api";
import { projectService } from "./projectService";

vi.mock("@/services/api", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("projectService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists and creates projects via API", async () => {
    const project = { id: "p1", name: "NexusOps", code: "NX-1" };
    vi.mocked(api.get).mockResolvedValueOnce({ data: [project] });

    const list = await projectService.list({ status: "active" });
    expect(api.get).toHaveBeenCalledWith("/projects", { params: { status: "active" } });
    expect(list).toEqual([project]);

    vi.mocked(api.post).mockResolvedValueOnce({ data: project });
    const created = await projectService.create({ name: "NexusOps", code: "NX-1" });
    expect(api.post).toHaveBeenCalledWith("/projects", { name: "NexusOps", code: "NX-1" });
    expect(created).toEqual(project);
  });
});
