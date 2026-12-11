import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/services/api";
import { taskService } from "./taskService";

vi.mock("@/services/api", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("taskService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists, gets, and fetches labels for tasks", async () => {
    const task = { id: "t1", title: "Setup CI", status: "todo" };
    vi.mocked(api.get).mockResolvedValueOnce({ data: [task] });

    const list = await taskService.list({ project_id: "p1", status: "todo" });
    expect(api.get).toHaveBeenCalledWith("/tasks", {
      params: { project_id: "p1", status: "todo" },
    });
    expect(list).toEqual([task]);

    const labels = [{ id: "l1", name: "Backend", color: "#3b82f6" }];
    vi.mocked(api.get).mockResolvedValueOnce({ data: labels });
    expect(await taskService.listLabels()).toEqual(labels);
    expect(api.get).toHaveBeenCalledWith("/tasks/labels");

    vi.mocked(api.get).mockResolvedValueOnce({ data: task });
    expect(await taskService.get("t1")).toEqual(task);
    expect(api.get).toHaveBeenCalledWith("/tasks/t1");
  });

  it("creates, moves, updates, and removes tasks", async () => {
    const task = { id: "t1", title: "Add tests", status: "in_progress" };
    vi.mocked(api.post).mockResolvedValueOnce({ data: task });

    const created = await taskService.create({ project_id: "p1", title: "Add tests" });
    expect(api.post).toHaveBeenCalledWith("/tasks", { project_id: "p1", title: "Add tests" });
    expect(created).toEqual(task);

    vi.mocked(api.patch).mockResolvedValueOnce({ data: task });
    const moved = await taskService.move("t1", "in_review", 2);
    expect(api.patch).toHaveBeenCalledWith("/tasks/t1/move", { status: "in_review", position: 2 });
    expect(moved).toEqual(task);

    vi.mocked(api.patch).mockResolvedValueOnce({ data: task });
    const updated = await taskService.update("t1", { title: "Add unit tests" });
    expect(api.patch).toHaveBeenCalledWith("/tasks/t1", { title: "Add unit tests" });
    expect(updated).toEqual(task);

    vi.mocked(api.delete).mockResolvedValueOnce({ data: undefined });
    await taskService.remove("t1");
    expect(api.delete).toHaveBeenCalledWith("/tasks/t1");
  });

  it("adds comments and manages task attachments", async () => {
    const comment = { id: "c1", content: "Looks good" };
    vi.mocked(api.post).mockResolvedValueOnce({ data: comment });

    expect(await taskService.addComment("t1", "Looks good")).toEqual(comment);
    expect(api.post).toHaveBeenCalledWith("/tasks/t1/comments", { content: "Looks good" });

    const attachment = { id: "a1", file_name: "spec.txt" };
    const file = new File(["hello"], "spec.txt", { type: "text/plain" });
    vi.mocked(api.post).mockResolvedValueOnce({ data: attachment });

    expect(await taskService.uploadAttachment("t1", file)).toEqual(attachment);
    expect(api.post).toHaveBeenCalledWith(
      "/tasks/t1/attachments",
      expect.any(FormData),
      { headers: { "Content-Type": "multipart/form-data" } },
    );

    vi.mocked(api.delete).mockResolvedValueOnce({ data: undefined });
    await taskService.deleteAttachment("a1");
    expect(api.delete).toHaveBeenCalledWith("/tasks/attachments/a1");
  });
});
