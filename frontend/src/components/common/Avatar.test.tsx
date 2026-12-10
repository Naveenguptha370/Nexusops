import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Avatar } from "./Avatar";

describe("Avatar", () => {
  it("renders initials when no src is provided", () => {
    render(<Avatar name="Naveen Guptha" />);
    expect(screen.getByText("NG")).toBeInTheDocument();
  });

  it("renders single-word initials and image when src is provided", () => {
    const { rerender } = render(<Avatar name="Nexus" size="sm" />);
    expect(screen.getByText("NE")).toBeInTheDocument();

    rerender(<Avatar name="Naveen Guptha" src="https://example.com/avatar.png" />);
    const img = screen.getByAltText("Naveen Guptha");
    expect(img).toHaveAttribute("src", "https://example.com/avatar.png");
  });
});
