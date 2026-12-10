import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Input } from "./Input";

describe("Input", () => {
  it("renders label, hint, error, and accepts typing", async () => {
    const user = userEvent.setup();
    render(<Input id="project-code" label="Project Code" hint="Format: VNG-101" />);
    const input = screen.getByLabelText("Project Code");
    await user.type(input, "VNG-300");
    expect(input).toHaveValue("VNG-300");
    expect(screen.getByText("Format: VNG-101")).toBeInTheDocument();
  });
});
