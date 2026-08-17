import { useState } from "react";

/**
 * ApprovalActions — gating component for all state-transition actions.
 *
 * Props:
 *   supplier   — current supplier object
 *   activeUser — from UserContext
 *   onSubmit   — fn() → called for DRAFT→submit
 *   onApprove  — fn() → called for approve
 *   onReject   — fn(reason) → called for reject
 *   isLoading  — disables buttons during in-flight requests
 */
export default function ApprovalActions({ supplier, activeUser, onSubmit, onApprove, onReject, isLoading }) {
  const [reason, setReason] = useState("");
  const [reasonTouched, setReasonTouched] = useState(false);
  const isCreator = supplier.createdBy === activeUser.id;
  const reasonErrorId = "rejection-reason-error";
  const reasonEmpty = !reason.trim();

  // DRAFT — only the creator can submit
  if (supplier.status === "DRAFT") {
    if (isCreator) {
      return (
        <div className="approval-actions">
          <button
            className="btn btn-primary"
            onClick={onSubmit}
            disabled={isLoading}
          >
            Submit for Approval
          </button>
        </div>
      );
    }
    return null; // Non-creator viewing a DRAFT — no action
  }

  // PENDING_APPROVAL
  if (supplier.status === "PENDING_APPROVAL") {
    if (isCreator) {
      return (
        <div className="approval-actions">
          <p className="creator-note" role="note">
            You created this supplier and cannot approve or reject it.
          </p>
        </div>
      );
    }

    return (
      <div className="approval-actions">
        <h3>Review</h3>

        {/* Rejection reason — always visible when action is possible */}
        <div className="form-group rejection-reason-field">
          <label htmlFor="rejection-reason">Rejection reason</label>
          <textarea
            id="rejection-reason"
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            onBlur={() => setReasonTouched(true)}
            aria-required="true"
            aria-describedby={reasonTouched && reasonEmpty ? reasonErrorId : undefined}
            aria-invalid={reasonTouched && reasonEmpty ? "true" : undefined}
            placeholder="Required to reject…"
          />
          {reasonTouched && reasonEmpty ? (
            <p id={reasonErrorId} className="field-error" role="alert">
              A reason is required to reject.
            </p>
          ) : (
            <p className="rejection-helper">A reason is required to reject.</p>
          )}
        </div>

        <div className="actions-row">
          <button
            className="btn btn-danger"
            onClick={() => {
              setReasonTouched(true);
              if (!reasonEmpty) onReject(reason);
            }}
            disabled={isLoading || reasonEmpty}
            aria-disabled={reasonEmpty ? "true" : undefined}
          >
            Reject
          </button>
          <button
            className="btn btn-success"
            onClick={onApprove}
            disabled={isLoading}
          >
            Approve
          </button>
        </div>
      </div>
    );
  }

  // APPROVED / REJECTED — terminal states, no actions
  return null;
}
