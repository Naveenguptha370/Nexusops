import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("renders title, description, icon, and action", () => {
    render(
      <EmptyState
        icon={<span data-testid="empty-icon">Icon</span>}
        title="No tasks found"
        description="Create a task to start tracking work."
        action={<button type="button">New Task</button>}
      />
    );

    expect(screen.getByTestId("empty-icon")).toBeInTheDocument();
    expect(screen.getByText("No tasks found")).toBeInTheDocument();
    expect(screen.getByText("Create a task to start tracking work.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New Task" })).toBeInTheDocument();
  });
});
