import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { automationService } from "@/services/automationService";
import AutomationPage from "./AutomationPage";

describe("AutomationPage", () => {
  it("renders workflow automation rules from API", async () => {
    vi.spyOn(automationService, "listRules").mockResolvedValue([
      {
        id: "r1",
        name: "Notify assignee on task assignment",
        description: "Sends an in-app notification.",
        trigger_event: "task_assigned",
        condition_json: {},
        action_type: "create_notification",
        action_config_json: {},
        is_enabled: true,
        created_at: new Date().toISOString(),
      },
    ]);
    vi.spyOn(automationService, "listExecutions").mockResolvedValue([]);

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <AutomationPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Notify assignee on task assignment")).toBeInTheDocument();
    expect(screen.getByText("Enabled")).toBeInTheDocument();
  });
});
