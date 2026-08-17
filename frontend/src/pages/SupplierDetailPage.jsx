import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getSupplier, submitSupplier, approveSupplier, rejectSupplier } from "../api/supplierApi";
import { useUser } from "../context/UserContext";
import SupplierStatusBadge from "../components/SupplierStatusBadge";
import ApprovalActions from "../components/ApprovalActions";
import LoadingState from "../components/LoadingState";
import ErrorState from "../components/ErrorState";

export default function SupplierDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeUser } = useUser();

  const [supplier, setSupplier] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [isActing, setIsActing] = useState(false);

  const fetchSupplier = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getSupplier(id);
      setSupplier(data);
    } catch (err) {
      setError(err);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchSupplier();
  }, [fetchSupplier]);

  async function performAction(actionFn) {
    setIsActing(true);
    setActionError(null);
    try {
      const updated = await actionFn();
      setSupplier(updated);
    } catch (err) {
      setActionError(err);
    } finally {
      setIsActing(false);
    }
  }

  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState message={error.message} onRetry={fetchSupplier} />;
  if (!supplier) return null;

  return (
    <div>
      <a href="/" className="back-link" onClick={(e) => { e.preventDefault(); navigate("/"); }}>
        ← Back to Suppliers
      </a>

      <div className="page-header">
        <h2>{supplier.companyName}</h2>
        <SupplierStatusBadge status={supplier.status} />
      </div>

      {actionError && (
        <div className="banner banner-error" role="alert">
          {actionError.message || "Action failed. Please try again."}
        </div>
      )}

      <div className="detail-card">
        <dl>
          <dt>Company Name</dt>
          <dd>{supplier.companyName}</dd>

          <dt>VAT ID</dt>
          <dd>{supplier.vatId}</dd>

          <dt>Country</dt>
          <dd>{supplier.country}</dd>

          <dt>Contact Email</dt>
          <dd>{supplier.contactEmail}</dd>

          <dt>Status</dt>
          <dd><SupplierStatusBadge status={supplier.status} /></dd>

          <dt>Created By</dt>
          <dd>{supplier.createdBy}</dd>

          <dt>Created At</dt>
          <dd>{new Date(supplier.createdAt).toLocaleString()}</dd>

          {supplier.approvedBy && (
            <>
              <dt>Approved By</dt>
              <dd>{supplier.approvedBy}</dd>
            </>
          )}

          {supplier.rejectedBy && (
            <>
              <dt>Rejected By</dt>
              <dd>{supplier.rejectedBy}</dd>
            </>
          )}

          {supplier.rejectionReason && (
            <>
              <dt>Rejection Reason</dt>
              <dd>{supplier.rejectionReason}</dd>
            </>
          )}
        </dl>
      </div>

      <ApprovalActions
        supplier={supplier}
        activeUser={activeUser}
        isLoading={isActing}
        onSubmit={() => performAction(() => submitSupplier(id, activeUser.id))}
        onApprove={() => performAction(() => approveSupplier(id, activeUser.id))}
        onReject={(reason) => performAction(() => rejectSupplier(id, reason, activeUser.id))}
      />
    </div>
  );
}
