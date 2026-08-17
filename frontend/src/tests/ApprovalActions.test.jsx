import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import ApprovalActions from "../components/ApprovalActions";

const ANNA = { id: "user-anna", name: "Anna Requester", role: "REQUESTER" };
const MAX  = { id: "user-max",  name: "Max Approver",   role: "APPROVER" };

function makeSupplier(overrides = {}) {
  return {
    id:        "sup-1",
    status:    "PENDING_APPROVAL",
    createdBy: "user-anna",
    ...overrides,
  };
}

describe("ApprovalActions — self-approval gating (PENDING_APPROVAL)", () => {
  test("shows explanatory note and hides approve/reject buttons when active user is creator", () => {
    render(
      <ApprovalActions
        supplier={makeSupplier()}
        activeUser={ANNA}
        onSubmit={vi.fn()}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        isLoading={false}
      />
    );

    expect(screen.getByRole("note")).toHaveTextContent(/cannot approve or reject/i);
    expect(screen.queryByRole("button", { name: /approve/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /reject/i })).not.toBeInTheDocument();
  });

  test("renders Approve and Reject buttons for a different active user", () => {
    render(
      <ApprovalActions
        supplier={makeSupplier()}
        activeUser={MAX}
        onSubmit={vi.fn()}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        isLoading={false}
      />
    );

    expect(screen.getByRole("button", { name: /approve/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /reject/i })).toBeInTheDocument();
  });

  test("Reject button is disabled while reason textarea is empty", () => {
    render(
      <ApprovalActions
        supplier={makeSupplier()}
        activeUser={MAX}
        onSubmit={vi.fn()}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        isLoading={false}
      />
    );

    expect(screen.getByRole("button", { name: /reject/i })).toBeDisabled();
  });
});

describe("ApprovalActions — DRAFT status", () => {
  test("shows Submit button for creator in DRAFT status", () => {
    render(
      <ApprovalActions
        supplier={makeSupplier({ status: "DRAFT" })}
        activeUser={ANNA}
        onSubmit={vi.fn()}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        isLoading={false}
      />
    );

    expect(screen.getByRole("button", { name: /submit for approval/i })).toBeInTheDocument();
  });

  test("renders nothing for non-creator in DRAFT status", () => {
    const { container } = render(
      <ApprovalActions
        supplier={makeSupplier({ status: "DRAFT" })}
        activeUser={MAX}
        onSubmit={vi.fn()}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        isLoading={false}
      />
    );

    expect(container.firstChild).toBeNull();
  });
});

describe("ApprovalActions — terminal states", () => {
  test("renders nothing for APPROVED status", () => {
    const { container } = render(
      <ApprovalActions
        supplier={makeSupplier({ status: "APPROVED" })}
        activeUser={MAX}
        onSubmit={vi.fn()}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        isLoading={false}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  test("renders nothing for REJECTED status", () => {
    const { container } = render(
      <ApprovalActions
        supplier={makeSupplier({ status: "REJECTED" })}
        activeUser={MAX}
        onSubmit={vi.fn()}
        onApprove={vi.fn()}
        onReject={vi.fn()}
        isLoading={false}
      />
    );
    expect(container.firstChild).toBeNull();
  });
});
