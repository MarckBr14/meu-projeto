
// ============================================
// PERFIS DE ACESSO DO FINITY
// ============================================

export const ROLES = Object.freeze({
  OPERATIONAL: 1,
  ADMIN: 2,
});

// ============================================
// PERMISSÕES DISPONÍVEIS
// ============================================

export const PERMISSIONS = Object.freeze({
  DASHBOARD: "dashboard",
  TRANSACTIONS: "transactions",
  PAYABLES: "payables",
  RECEIVABLES: "receivables",
  USERS: "users",
  CATEGORIES: "categories",
  COST_CENTERS: "cost_centers",
  SETTINGS: "settings",
  PROFILE: "profile",
});

// ============================================
// PERMISSÕES POR PERFIL
// ============================================

const ROLE_PERMISSIONS = Object.freeze({
  [ROLES.ADMIN]: Object.freeze(
    Object.values(PERMISSIONS)
  ),

  [ROLES.OPERATIONAL]: Object.freeze([
    PERMISSIONS.DASHBOARD,
    PERMISSIONS.TRANSACTIONS,
    PERMISSIONS.PAYABLES,
    PERMISSIONS.RECEIVABLES,
    PERMISSIONS.SETTINGS,
    PERMISSIONS.PROFILE,
  ]),
});

// ============================================
// VERIFICAÇÃO DE PERFIL
// ============================================

export function isAdmin(profileId) {
  return Number(profileId) === ROLES.ADMIN;
}

export function isOperational(profileId) {
  return Number(profileId) === ROLES.OPERATIONAL;
}

// ============================================
// CONSULTA DE PERMISSÕES
// ============================================

export function getPermissions(profileId) {
  const roleId = Number(profileId);

  return ROLE_PERMISSIONS[roleId] || [];
}

export function hasPermission(profileId, permission) {
  return getPermissions(profileId).includes(permission);
}

// ============================================
// IDENTIFICAÇÃO DO PERFIL
// ============================================

export function getRoleName(profileId) {
  switch (Number(profileId)) {
    case ROLES.ADMIN:
      return "Administrador";

    case ROLES.OPERATIONAL:
      return "Operacional";

    default:
      return "Perfil não identificado";
  }
}
