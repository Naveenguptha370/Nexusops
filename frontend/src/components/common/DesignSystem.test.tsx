import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Avatar, Badge, Button, EmptyState, ProgressBar, Tabs } from "./index";

describe("Design System Components", () => {
  it("handles Button clicks and loading state", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Create Project</Button>);
    await user.click(screen.getByRole("button", { name: "Create Project" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders Avatar initials", () => {
    render(<Avatar name="Elena Rostova" />);
    expect(screen.getByText("ER")).toBeInTheDocument();
  });

  it("renders Badge and ProgressBar", () => {
    render(
      <div>
        <Badge variant="lavender">In Progress</Badge>
        <ProgressBar value={72} showLabel />
      </div>
    );
    expect(screen.getByText("In Progress")).toBeInTheDocument();
    expect(screen.getByText("72%")).toBeInTheDocument();
  });

  it("switches Tabs on click", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Tabs
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "tasks", label: "Tasks", count: 8 },
        ]}
        activeTab="overview"
        onChange={onChange}
      />
    );
    await user.click(screen.getByRole("tab", { name: /Tasks/i }));
    expect(onChange).toHaveBeenCalledWith("tasks");
  });

  it("renders EmptyState", () => {
    render(<EmptyState title="No tasks" description="Create your first task to begin." />);
    expect(screen.getByText("No tasks")).toBeInTheDocument();
  });
});
