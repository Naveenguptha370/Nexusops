import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DataTable } from "./DataTable";

interface Row {
  id: string;
  name: string;
  score: number;
}

describe("DataTable", () => {
  it("renders rows and sorts by column", async () => {
    const user = userEvent.setup();
    const rows: Row[] = [
      { id: "1", name: "Beta", score: 20 },
      { id: "2", name: "Alpha", score: 10 },
    ];

    render(
      <DataTable
        rows={rows}
        rowKey={(r) => r.id}
        columns={[
          { key: "name", header: "Name", sortValue: (r) => r.name, render: (r) => r.name },
          { key: "score", header: "Score", sortValue: (r) => r.score, render: (r) => r.score },
        ]}
      />
    );

    await user.click(screen.getByRole("button", { name: /Name/i }));
    const cells = screen.getAllByRole("cell");
    expect(cells[0]).toHaveTextContent("Alpha");
  });
});
