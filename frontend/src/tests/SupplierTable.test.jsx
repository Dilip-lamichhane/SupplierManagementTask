import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import SupplierTable from "../components/SupplierTable";

const MOCK_SUPPLIERS = [
  {
    id: "1",
    companyName: "Alpha AG",
    vatId: "DE987654321",
    country: "Germany",
    status: "APPROVED",
    createdBy: "user-anna",
    contactEmail: "alpha@example.com",
  },
  {
    id: "2",
    companyName: "Beta Ltd",
    vatId: "GB123456789",
    country: "United Kingdom",
    status: "PENDING_APPROVAL",
    createdBy: "user-anna",
    contactEmail: "beta@example.com",
  },
];

describe("SupplierTable", () => {
  test("renders all suppliers with correct company names and statuses", () => {
    render(
      <MemoryRouter>
        <SupplierTable suppliers={MOCK_SUPPLIERS} />
      </MemoryRouter>
    );

    expect(screen.getByText("Alpha AG")).toBeInTheDocument();
    expect(screen.getByText("Beta Ltd")).toBeInTheDocument();
    expect(screen.getByText("DE987654321")).toBeInTheDocument();
    expect(screen.getByText("GB123456789")).toBeInTheDocument();
  });

  test("renders status badges with correct text", () => {
    render(
      <MemoryRouter>
        <SupplierTable suppliers={MOCK_SUPPLIERS} />
      </MemoryRouter>
    );

    // badges contain text "● APPROVED" and "● PENDING"
    expect(screen.getByText(/APPROVED/)).toBeInTheDocument();
    expect(screen.getByText(/PENDING/)).toBeInTheDocument();
  });

  test("renders empty tbody when no suppliers passed", () => {
    render(
      <MemoryRouter>
        <SupplierTable suppliers={[]} />
      </MemoryRouter>
    );

    // Table renders but no data rows
    expect(screen.queryByRole("row", { name: /Alpha/i })).not.toBeInTheDocument();
  });
});
