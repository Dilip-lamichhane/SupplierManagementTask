import { useNavigate } from "react-router-dom";
import SupplierStatusBadge from "./SupplierStatusBadge";

export default function SupplierTable({ suppliers }) {
  const navigate = useNavigate();

  return (
    <table className="supplier-table" aria-label="Suppliers list">
      <thead>
        <tr>
          <th scope="col">Company</th>
          <th scope="col">VAT ID</th>
          <th scope="col">Country</th>
          <th scope="col">Status</th>
          <th scope="col">Created By</th>
        </tr>
      </thead>
      <tbody>
        {suppliers.map((s) => (
          <tr
            key={s.id}
            onClick={() => navigate(`/suppliers/${s.id}`)}
            style={{ cursor: "pointer" }}
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && navigate(`/suppliers/${s.id}`)}
            aria-label={`View ${s.companyName}`}
          >
            <td>{s.companyName}</td>
            <td>{s.vatId}</td>
            <td>{s.country}</td>
            <td><SupplierStatusBadge status={s.status} /></td>
            <td>{s.createdBy}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
