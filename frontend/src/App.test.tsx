import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders NexusOps brand and tagline", () => {
    render(<App />);
    expect(screen.getByText("NexusOps")).toBeInTheDocument();
    expect(
      screen.getByText("Plan Smarter. Execute Faster. Measure Everything.")
    ).toBeInTheDocument();
  });
});
