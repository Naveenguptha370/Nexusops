import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import WorkspaceOverviewPage from "./WorkspaceOverviewPage";

describe("WorkspaceOverviewPage", () => {
  it("renders executive overview heading and tagline", () => {
    render(<WorkspaceOverviewPage />);
    expect(screen.getByRole("heading", { name: "Executive Overview" })).toBeInTheDocument();
    expect(
      screen.getByText("Plan Smarter. Execute Faster. Measure Everything.")
    ).toBeInTheDocument();
  });
});
