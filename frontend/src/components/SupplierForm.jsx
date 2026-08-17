import { useState } from "react";
import { validateSupplierForm } from "../validation/supplierFormValidation";

const EMPTY = { companyName: "", vatId: "", country: "", contactEmail: "" };

/**
 * Reusable supplier form.
 * Props:
 *   onSubmit(values) — called with trimmed form values after client validation passes
 *   isSubmitting     — disables submit button while in-flight
 *   serverError      — { code, message } from backend (shown as banner, keeps form intact)
 */
export default function SupplierForm({ onSubmit, isSubmitting, serverError }) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  function handleChange(e) {
    setValues((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    // Clear per-field error on change
    if (errors[e.target.name]) {
      setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const { valid, errors: validationErrors } = validateSupplierForm(values);
    if (!valid) {
      setErrors(validationErrors);
      return;
    }
    onSubmit({
      companyName:  values.companyName.trim(),
      vatId:        values.vatId.trim(),
      country:      values.country.trim(),
      contactEmail: values.contactEmail.trim(),
    });
  }

  const fields = [
    { name: "companyName",  label: "Company Name",   type: "text" },
    { name: "vatId",        label: "VAT ID",          type: "text" },
    { name: "country",      label: "Country",         type: "text" },
    { name: "contactEmail", label: "Contact Email",   type: "email" },
  ];

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Create supplier form">
      {serverError && (
        <div className="banner banner-error" role="alert">
          {serverError.code === "VAT_ID_ALREADY_EXISTS"
            ? "A supplier with this VAT ID already exists."
            : serverError.message || "An error occurred."}
        </div>
      )}

      {fields.map(({ name, label, type }) => {
        const errorId = `${name}-error`;
        const hasError = Boolean(errors[name]);
        return (
          <div className="form-group" key={name}>
            <label htmlFor={name}>{label}</label>
            <input
              id={name}
              name={name}
              type={type}
              value={values[name]}
              onChange={handleChange}
              aria-describedby={hasError ? errorId : undefined}
              aria-invalid={hasError ? "true" : undefined}
              aria-required="true"
              autoComplete="off"
            />
            {hasError && (
              <p id={errorId} className="field-error" role="alert">
                {errors[name]}
              </p>
            )}
          </div>
        );
      })}

      <button
        type="submit"
        className="btn btn-primary"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Creating…" : "Create Supplier"}
      </button>
    </form>
  );
}
