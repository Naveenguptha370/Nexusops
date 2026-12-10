import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import RegisterPage from "./RegisterPage";

describe("RegisterPage", () => {
  it("validates required registration fields", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("Full name is required")).toBeInTheDocument();
    expect(await screen.findByText("Enter a valid work email")).toBeInTheDocument();
    expect(
      await screen.findByText("Password must be at least 8 characters")
    ).toBeInTheDocument();
  });
});
