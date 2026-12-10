import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { TopBar } from "./TopBar";

describe("TopBar", () => {
  it("renders breadcrumb and global search input", () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/projects"]}>
          <TopBar />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByText("Projects")).toBeInTheDocument();
    expect(screen.getByLabelText("Global search")).toBeInTheDocument();
  });
});
