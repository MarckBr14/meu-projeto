import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import AppLayout from "./components/layout/AppLayout";
import RequireAuth from "./components/layout/RequireAuth";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import TransactionsPage from "./pages/TransactionsPage";
import NewTransactionPage from "./pages/NewTransactionPage";
import TransactionDetailsPage from "./pages/TransactionDetailsPage";
import PayablesPage from "./pages/PayablesPage";
import ReceivablesPage from "./pages/ReceivablesPage";
import UsersPage from "./pages/UsersPage";
import CategoriesPage from "./pages/CategoriesPage";
import CostCentersPage from "./pages/CostCentersPage";
import SettingsPage from "./pages/SettingsPage";
import ProfilePage from "./pages/ProfilePage";
import "./styles/layout.css";
import "./styles/global.css";
import "./styles/admin-pages.css";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/movimentacoes" element={<TransactionsPage />} />
          <Route
            path="/movimentacoes/nova"
            element={<NewTransactionPage />}
          />
          <Route
            path="/movimentacoes/:id"
            element={<TransactionDetailsPage />}
          />
          <Route path="/contas-a-pagar" element={<PayablesPage />} />
          <Route path="/contas-a-receber" element={<ReceivablesPage />} />
          <Route path="/usuarios" element={<UsersPage />} />
          <Route path="/categorias" element={<CategoriesPage />} />
          <Route path="/centros-de-custo" element={<CostCentersPage />} />
          <Route path="/configuracoes" element={<SettingsPage />} />
          <Route path="/perfil" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
