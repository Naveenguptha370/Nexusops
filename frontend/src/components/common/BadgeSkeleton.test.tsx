import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge } from "./Badge";
import { Skeleton } from "./Skeleton";

describe("Badge & Skeleton", () => {
  it("renders Badge variants and Skeleton placeholder", () => {
    const { container } = render(
      <div>
        <Badge variant="success">On Track</Badge>
        <Badge variant="danger">Overdue</Badge>
        <Skeleton className="h-4 w-20" />
      </div>
    );
    expect(screen.getByText("On Track")).toBeInTheDocument();
    expect(screen.getByText("Overdue")).toBeInTheDocument();
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
  });
});
