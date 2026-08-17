import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { UserProvider } from "./context/UserContext";
import UserSwitcher from "./components/UserSwitcher";
import SupplierOverviewPage from "./pages/SupplierOverviewPage";
import CreateSupplierPage from "./pages/CreateSupplierPage";
import SupplierDetailPage from "./pages/SupplierDetailPage";
import "./styles/index.css";

function Layout({ children }) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Supplier Management</h1>
        <UserSwitcher />
      </header>
      <main className="app-main">{children}</main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <UserProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<SupplierOverviewPage />} />
            <Route path="/suppliers/new" element={<CreateSupplierPage />} />
            <Route path="/suppliers/:id" element={<SupplierDetailPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </UserProvider>
    </BrowserRouter>
  );
}
