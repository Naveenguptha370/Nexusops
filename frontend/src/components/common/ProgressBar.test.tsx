import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProgressBar } from "./ProgressBar";

describe("ProgressBar", () => {
  it("clamps value and renders percentage label when showLabel is true", () => {
    const { rerender } = render(<ProgressBar value={42.4} showLabel />);
    expect(screen.getByText("42%")).toBeInTheDocument();

    rerender(<ProgressBar value={150} showLabel />);
    expect(screen.getByText("100%")).toBeInTheDocument();

    rerender(<ProgressBar value={-10} showLabel />);
    expect(screen.getByText("0%")).toBeInTheDocument();
  });
});
