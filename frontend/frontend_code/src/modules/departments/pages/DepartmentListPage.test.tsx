import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { DepartmentListPage } from "./DepartmentListPage";

describe("DepartmentListPage", () => {
  it("renders the department management overview", () => {
    render(
      <MemoryRouter>
        <DepartmentListPage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Department management/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /(add|create) department/i }),
    ).toBeInTheDocument();
  });
});
