import { useNavigate } from "react-router-dom";

export default function EmptyState() {
  const navigate = useNavigate();
  return (
    <div className="empty-state">
      <p>No suppliers yet — create one to get started.</p>
      <button className="btn btn-primary" onClick={() => navigate("/suppliers/new")}>
        Create Supplier
      </button>
    </div>
  );
}
