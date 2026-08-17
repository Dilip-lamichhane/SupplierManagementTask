import { useState } from "react";
import { useNavigate } from "react-router-dom";
import SupplierForm from "../components/SupplierForm";
import { createSupplier } from "../api/supplierApi";
import { useUser } from "../context/UserContext";

export default function CreateSupplierPage() {
  const navigate = useNavigate();
  const { activeUser } = useUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState(null);

  async function handleSubmit(values) {
    setIsSubmitting(true);
    setServerError(null);
    try {
      await createSupplier(values, activeUser.id);
      navigate("/");
    } catch (err) {
      // Keep form intact — do NOT reset values (FE-03 requirement)
      setServerError(err);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <a href="/" className="back-link" onClick={(e) => { e.preventDefault(); navigate("/"); }}>
        ← Back to Suppliers
      </a>
      <div className="page-header">
        <h2>Create Supplier</h2>
      </div>
      <SupplierForm
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        serverError={serverError}
      />
    </div>
  );
}
