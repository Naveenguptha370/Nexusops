import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import ForgotPasswordPage from "./ForgotPasswordPage";

describe("ForgotPasswordPage", () => {
  it("renders password recovery request form", () => {
    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>
    );
    expect(screen.getByText("Password Recovery")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate Recovery Token" })).toBeInTheDocument();
  });
});
