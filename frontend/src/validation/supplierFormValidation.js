/**
 * Client-side form validation for the Create Supplier form.
 * Returns { valid: boolean, errors: { field: message } }
 */
export function validateSupplierForm(values) {
  const errors = {};

  const companyName = values.companyName?.trim() ?? "";
  if (!companyName) errors.companyName = "Company name is required.";

  const vatId = values.vatId?.trim() ?? "";
  if (!vatId) errors.vatId = "VAT ID is required.";

  const country = values.country?.trim() ?? "";
  if (!country) errors.country = "Country is required.";

  const contactEmail = values.contactEmail?.trim() ?? "";
  if (!contactEmail) {
    errors.contactEmail = "Contact email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    errors.contactEmail = "Contact email must be a valid email address.";
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
