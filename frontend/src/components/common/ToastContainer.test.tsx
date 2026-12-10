import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { useUIStore } from "@/stores/uiStore";
import { ToastContainer } from "./ToastContainer";

describe("ToastContainer", () => {
  beforeEach(() => {
    useUIStore.setState({ toasts: [] });
  });

  it("renders toast items and dismisses on click", async () => {
    const user = userEvent.setup();
    useUIStore.getState().addToast({
      title: "Project created",
      description: "VNG-101 is active",
      variant: "success",
    });

    render(<ToastContainer />);
    expect(screen.getByText("Project created")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Dismiss notification"));
    expect(screen.queryByText("Project created")).not.toBeInTheDocument();
  });
});
