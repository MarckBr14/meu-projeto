
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

// ============================================
// CONTEXTOS GLOBAIS
// ============================================

import { ThemeProvider } from "./contexts/ThemeContext";

// ============================================
// LAYOUT E AUTENTICAÇÃO
// ============================================

import AppLayout from "./components/layout/AppLayout";
import RequireAuth from "./components/layout/RequireAuth";

// ============================================
// PÁGINAS PRINCIPAIS
// ============================================

import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";

// ============================================
// MOVIMENTAÇÕES
// ============================================

import TransactionsPage from "./pages/TransactionsPage";
import NewTransactionPage from "./pages/NewTransactionPage";
import TransactionDetailsPage from "./pages/TransactionDetailsPage";

// ============================================
// CONTAS A PAGAR
// ============================================

import PayablesPage from "./pages/PayablesPage";
import NewPayablePage from "./pages/NewPayablePage";
import PayableDetailsPage from "./pages/PayableDetailsPage";

// ============================================
// CONTAS A RECEBER
// ============================================

import ReceivablesPage from "./pages/ReceivablesPage";
import NewReceivablePage from "./pages/NewReceivablePage";
import ReceivableDetailsPage from "./pages/ReceivableDetailsPage";

// ============================================
// ADMINISTRAÇÃO
// ============================================

import UsersPage from "./pages/UsersPage";
import CategoriesPage from "./pages/CategoriesPage";
import CostCentersPage from "./pages/CostCentersPage";

// ============================================
// CONFIGURAÇÕES
// ============================================

import SettingsPage from "./pages/SettingsPage";
import ProfilePage from "./pages/ProfilePage";

// ============================================
// ESTILOS GLOBAIS
// ============================================

import "./styles/layout.css";
import "./styles/global.css";
import "./styles/admin-pages.css";

// ============================================
// APLICAÇÃO
// ============================================

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>

          {/* ==================================
              ROTAS PÚBLICAS
          ================================== */}

          <Route
            path="/login"
            element={<LoginPage />}
          />

          {/* ==================================
              ROTAS AUTENTICADAS
          ================================== */}

          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>

              {/* DASHBOARD */}

              <Route
                path="/"
                element={<DashboardPage />}
              />

              {/* MOVIMENTAÇÕES */}

              <Route
                path="/movimentacoes"
                element={<TransactionsPage />}
              />

              <Route
                path="/movimentacoes/nova"
                element={<NewTransactionPage />}
              />

              <Route
                path="/movimentacoes/:id"
                element={<TransactionDetailsPage />}
              />

              {/* CONTAS A PAGAR */}

              <Route
                path="/contas-a-pagar"
                element={<PayablesPage />}
              />

              <Route
                path="/contas-a-pagar/nova"
                element={<NewPayablePage />}
              />

              <Route
                path="/contas-a-pagar/:id"
                element={<PayableDetailsPage />}
              />

              <Route
                path="/contas-a-pagar/:id/editar"
                element={<NewPayablePage />}
              />

              {/* CONTAS A RECEBER */}

              <Route
                path="/contas-a-receber"
                element={<ReceivablesPage />}
              />

              <Route
                path="/contas-a-receber/nova"
                element={<NewReceivablePage />}
              />

              <Route
                path="/contas-a-receber/:id"
                element={<ReceivableDetailsPage />}
              />

              <Route
                path="/contas-a-receber/:id/editar"
                element={<NewReceivablePage />}
              />

              {/* ADMINISTRAÇÃO */}

              <Route
                path="/usuarios"
                element={<UsersPage />}
              />

              <Route
                path="/categorias"
                element={<CategoriesPage />}
              />

              <Route
                path="/centros-de-custo"
                element={<CostCentersPage />}
              />

              {/* CONFIGURAÇÕES */}

              <Route
                path="/configuracoes"
                element={<SettingsPage />}
              />

              <Route
                path="/perfil"
                element={<ProfilePage />}
              />

            </Route>
          </Route>

          {/* ==================================
              ROTA NÃO ENCONTRADA
          ================================== */}

          <Route
            path="*"
            element={
              <Navigate
                to="/login"
                replace
              />
            }
          />

        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
