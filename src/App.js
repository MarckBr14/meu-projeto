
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
// LAYOUT E CONTROLE DE ACESSO
// ============================================

import AppLayout from "./components/layout/AppLayout";
import RequireAuth from "./components/layout/RequireAuth";
import RequirePermission from "./components/RequirePermission";

import { PERMISSIONS } from "./config/permissions";

// ============================================
// PÁGINAS PÚBLICAS
// ============================================

import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";

// ============================================
// PÁGINAS PRINCIPAIS
// ============================================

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
// CONFIGURAÇÕES E PERFIL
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
            path="/"
            element={<LandingPage />}
          />

          <Route
            path="/login"
            element={<LoginPage />}
          />

          {/* ==================================
              ROTAS AUTENTICADAS
          ================================== */}

          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>

              {/* ==================================
                  DASHBOARD
              ================================== */}

              <Route
                element={
                  <RequirePermission
                    permission={PERMISSIONS.DASHBOARD}
                  />
                }
              >
                <Route
                  path="/dashboard"
                  element={<DashboardPage />}
                />
              </Route>

              {/* ==================================
                  MOVIMENTAÇÕES
              ================================== */}

              <Route
                element={
                  <RequirePermission
                    permission={PERMISSIONS.TRANSACTIONS}
                  />
                }
              >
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
              </Route>

              {/* ==================================
                  CONTAS A PAGAR
              ================================== */}

              <Route
                element={
                  <RequirePermission
                    permission={PERMISSIONS.PAYABLES}
                  />
                }
              >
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
              </Route>

              {/* ==================================
                  CONTAS A RECEBER
              ================================== */}

              <Route
                element={
                  <RequirePermission
                    permission={PERMISSIONS.RECEIVABLES}
                  />
                }
              >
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
              </Route>

              {/* ==================================
                  ADMINISTRAÇÃO — USUÁRIOS
              ================================== */}

              <Route
                path="/usuarios"
                element={
                  <RequirePermission
                    permission={PERMISSIONS.USERS}
                  >
                    <UsersPage />
                  </RequirePermission>
                }
              />

              {/* ==================================
                  ADMINISTRAÇÃO — CATEGORIAS
              ================================== */}

              <Route
                path="/categorias"
                element={
                  <RequirePermission
                    permission={PERMISSIONS.CATEGORIES}
                  >
                    <CategoriesPage />
                  </RequirePermission>
                }
              />

              {/* ==================================
                  ADMINISTRAÇÃO — CENTROS DE CUSTO
              ================================== */}

              <Route
                path="/centros-de-custo"
                element={
                  <RequirePermission
                    permission={PERMISSIONS.COST_CENTERS}
                  >
                    <CostCentersPage />
                  </RequirePermission>
                }
              />

              {/* ==================================
                  CONFIGURAÇÕES
              ================================== */}

              <Route
                path="/configuracoes"
                element={
                  <RequirePermission
                    permission={PERMISSIONS.SETTINGS}
                  >
                    <SettingsPage />
                  </RequirePermission>
                }
              />

              {/* ==================================
                  MEU PERFIL
              ================================== */}

              <Route
                path="/perfil"
                element={
                  <RequirePermission
                    permission={PERMISSIONS.PROFILE}
                  >
                    <ProfilePage />
                  </RequirePermission>
                }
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
                to="/"
                replace
              />
            }
          />

        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
