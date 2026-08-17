import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import SupplierForm from "../components/SupplierForm";

// Mock the API module so the form test doesn't make real HTTP calls
vi.mock("../../api/supplierApi", () => ({
  createSupplier: vi.fn(),
}));

describe("SupplierForm", () => {
  test("shows validation errors and does NOT call onSubmit when all fields are empty", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();

    render(<SupplierForm onSubmit={onSubmit} isSubmitting={false} serverError={null} />);

    await user.click(screen.getByRole("button", { name: /create supplier/i }));

    expect(screen.getByText(/company name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/vat id is required/i)).toBeInTheDocument();
    expect(screen.getByText(/country is required/i)).toBeInTheDocument();
    expect(screen.getByText(/contact email is required/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("shows email validation error for invalid email", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();

    render(<SupplierForm onSubmit={onSubmit} isSubmitting={false} serverError={null} />);

    await user.type(screen.getByLabelText(/company name/i), "Test Co");
    await user.type(screen.getByLabelText(/vat id/i), "DE123");
    await user.type(screen.getByLabelText(/country/i), "Germany");
    await user.type(screen.getByLabelText(/contact email/i), "not-an-email");

    await user.click(screen.getByRole("button", { name: /create supplier/i }));

    expect(screen.getByText(/valid email address/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test("calls onSubmit with trimmed values when all fields are valid", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();

    render(<SupplierForm onSubmit={onSubmit} isSubmitting={false} serverError={null} />);

    await user.type(screen.getByLabelText(/company name/i), "  Alpha AG  ");
    await user.type(screen.getByLabelText(/vat id/i), "DE987654321");
    await user.type(screen.getByLabelText(/country/i), "Germany");
    await user.type(screen.getByLabelText(/contact email/i), "contact@alpha.example");

    await user.click(screen.getByRole("button", { name: /create supplier/i }));

    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledWith({
      companyName:  "Alpha AG",
      vatId:        "DE987654321",
      country:      "Germany",
      contactEmail: "contact@alpha.example",
    });
  });

  test("shows server error banner without resetting form (FE-03)", async () => {
    const user = userEvent.setup();
    const serverError = { code: "VAT_ID_ALREADY_EXISTS", message: "Duplicate VAT" };

    render(<SupplierForm onSubmit={vi.fn()} isSubmitting={false} serverError={serverError} />);

    // Fill one field to confirm form state survives
    await user.type(screen.getByLabelText(/company name/i), "Alpha AG");

    expect(screen.getByText(/vat id already exists/i)).toBeInTheDocument();
    // The typed value should still be present (form not reset)
    expect(screen.getByLabelText(/company name/i)).toHaveValue("Alpha AG");
  });
});
