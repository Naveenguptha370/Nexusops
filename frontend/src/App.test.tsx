import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders NexusOps AppShell and Executive Overview", async () => {
    render(<App />);
    expect(screen.getAllByText("NexusOps").length).toBeGreaterThan(0);
    expect(
      await screen.findByText("Plan Smarter. Execute Faster. Measure Everything.")
    ).toBeInTheDocument();
  });
});
