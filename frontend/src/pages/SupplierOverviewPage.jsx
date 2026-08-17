import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSuppliers } from "../hooks/useSuppliers";
import SupplierTable from "../components/SupplierTable";
import LoadingState from "../components/LoadingState";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";

export default function SupplierOverviewPage() {
  const { suppliers, isLoading, error, refetch } = useSuppliers();
  const navigate = useNavigate();

  useEffect(() => {
    refetch();
  }, [refetch]);

  return (
    <div>
      <div className="page-header">
        <h2>Suppliers</h2>
        <button className="btn btn-primary" onClick={() => navigate("/suppliers/new")}>
          + Create Supplier
        </button>
      </div>

      {isLoading && <LoadingState />}
      {!isLoading && error && (
        <ErrorState message={error.message} onRetry={refetch} />
      )}
      {!isLoading && !error && suppliers.length === 0 && <EmptyState />}
      {!isLoading && !error && suppliers.length > 0 && (
        <SupplierTable suppliers={suppliers} />
      )}
    </div>
  );
}
