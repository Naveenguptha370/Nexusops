import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Tabs } from "./Tabs";

describe("Tabs", () => {
  it("renders tabs with counts and calls onChange when clicked", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Tabs
        activeTab="overview"
        onChange={onChange}
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "tasks", label: "Tasks", count: 12 },
        ]}
      />
    );

    const overviewTab = screen.getByRole("tab", { name: "Overview" });
    const tasksTab = screen.getByRole("tab", { name: /Tasks/ });

    expect(overviewTab).toHaveAttribute("aria-selected", "true");
    expect(tasksTab).toHaveAttribute("aria-selected", "false");
    expect(screen.getByText("12")).toBeInTheDocument();

    await user.click(tasksTab);
    expect(onChange).toHaveBeenCalledWith("tasks");
  });
});
