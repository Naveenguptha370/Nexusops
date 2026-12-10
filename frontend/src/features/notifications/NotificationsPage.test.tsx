import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { notificationService } from "@/services/automationService";
import NotificationsPage from "./NotificationsPage";

describe("NotificationsPage", () => {
  it("renders notifications and category filter pills", async () => {
    vi.spyOn(notificationService, "list").mockResolvedValue({
      unread_count: 1,
      items: [
        {
          id: "n1",
          category: "overdue",
          title: "Task overdue",
          message: "Penetration test checklist sign-off",
          link: "/tasks",
          is_read: false,
          created_at: new Date().toISOString(),
        },
      ],
    });
    vi.spyOn(notificationService, "listActivity").mockResolvedValue([]);

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <NotificationsPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText("Task overdue")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "assignment" })).toBeInTheDocument();
  });
});
