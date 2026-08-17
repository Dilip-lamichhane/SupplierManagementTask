/**
 * @param {{ status: string }} props
 */
export default function SupplierStatusBadge({ status }) {
  const labels = {
    DRAFT:            "● DRAFT",
    PENDING_APPROVAL: "● PENDING",
    APPROVED:         "● APPROVED",
    REJECTED:         "● REJECTED",
  };
  return (
    <span className={`badge badge-${status}`} aria-label={`Status: ${status}`}>
      {labels[status] ?? status}
    </span>
  );
}
