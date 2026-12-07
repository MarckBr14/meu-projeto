import {
  Navigate,
  Outlet,
} from "react-router-dom";

import { getSession } from "../services/auth";

import {
  hasPermission,
  PERMISSIONS,
} from "../config/permissions";

// ============================================
// CONTROLE DE PERMISSÕES DAS ROTAS
// ============================================

export default function RequirePermission({
  permission,
  children,
}) {
  const session = getSession();

  // Verifica a existência da sessão.
  if (!session?.token) {
    return <Navigate to="/login" replace />;
  }

  const profileId = session.idPerfil;

  // Verifica a permissão solicitada.
  const allowed = hasPermission(
    profileId,
    permission
  );

  // Redireciona usuários sem permissão.
  if (!allowed) {
    const canAccessDashboard = hasPermission(
      profileId,
      PERMISSIONS.DASHBOARD
    );

    return (
      <Navigate
        to={canAccessDashboard ? "/dashboard" : "/login"}
        replace
      />
    );
  }

  // Renderiza a página autorizada.
  return children ?? <Outlet />;
}