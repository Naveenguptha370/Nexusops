import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Select } from "./Select";

describe("Select", () => {
  it("renders label, options, and error message", async () => {
    const user = userEvent.setup();
    render(
      <Select
        id="priority"
        label="Priority"
        error="Selection required"
        options={[
          { label: "Low", value: "low" },
          { label: "High", value: "high" },
        ]}
      />
    );

    const select = screen.getByLabelText("Priority");
    await user.selectOptions(select, "high");
    expect(select).toHaveValue("high");
    expect(screen.getByText("Selection required")).toBeInTheDocument();
  });
});
