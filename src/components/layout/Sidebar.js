
import {
  Link,
  NavLink,
  useNavigate,
} from "react-router-dom";

import {
  LayoutDashboard,
  ArrowLeftRight,
  ArrowUpRight,
  ArrowDownLeft,
  UsersRound,
  Layers,
  Network,
  Settings,
  LogOut,
  UserRound,
} from "lucide-react";

import BrandLogo from "../ui/BrandLogo";

import {
  getSession,
  signOut,
} from "../../services/auth";

import {
  PERMISSIONS,
  hasPermission,
  getRoleName,
} from "../../config/permissions";

// ============================================
// CONFIGURAÇÃO DO MENU
// ============================================

const MENU_GROUPS = [
  {
    label: "Financeiro",
    items: [
      {
        label: "Visão geral",
        to: "/dashboard",
        icon: LayoutDashboard,
        permission: PERMISSIONS.DASHBOARD,
        end: true,
      },
      {
        label: "Movimentações",
        to: "/movimentacoes",
        icon: ArrowLeftRight,
        permission: PERMISSIONS.TRANSACTIONS,
      },
      {
        label: "Contas a pagar",
        to: "/contas-a-pagar",
        icon: ArrowUpRight,
        permission: PERMISSIONS.PAYABLES,
      },
      {
        label: "Contas a receber",
        to: "/contas-a-receber",
        icon: ArrowDownLeft,
        permission: PERMISSIONS.RECEIVABLES,
      },
    ],
  },
  {
    label: "Administração",
    items: [
      {
        label: "Usuários",
        to: "/usuarios",
        icon: UsersRound,
        permission: PERMISSIONS.USERS,
      },
      {
        label: "Categorias",
        to: "/categorias",
        icon: Layers,
        permission: PERMISSIONS.CATEGORIES,
      },
      {
        label: "Centros de custo",
        to: "/centros-de-custo",
        icon: Network,
        permission: PERMISSIONS.COST_CENTERS,
      },
    ],
  },
  {
    label: "Preferências",
    items: [
      {
        label: "Configurações",
        to: "/configuracoes",
        icon: Settings,
        permission: PERMISSIONS.SETTINGS,
      },
      {
        label: "Meu perfil",
        to: "/perfil",
        icon: UserRound,
        permission: PERMISSIONS.PROFILE,
      },
    ],
  },
];

// ============================================
// DADOS DO USUÁRIO
// ============================================

function getUserInformation(session) {
  const name =
    String(session?.nome ?? "").trim() || "Usuário";

  const initial = Array.from(name)[0].toLocaleUpperCase(
    "pt-BR"
  );

  const profileId = Number(session?.idPerfil);

  return {
    name,
    initial,
    profileId,
    profile: getRoleName(profileId),
  };
}

// ============================================
// IDENTIDADE VISUAL
// ============================================

function SidebarBrand() {
  return (
    <Link
      className="sidebar-brand"
      to="/dashboard"
      aria-label="Finity, visão geral"
    >
      <BrandLogo
        size="medium"
        showSubtitle
      />
    </Link>
  );
}

// ============================================
// ITEM DE NAVEGAÇÃO
// ============================================

function SidebarNavItem({ item }) {
  const {
    label,
    to,
    icon: Icon,
    end,
  } = item;

  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `sidebar-link${isActive ? " active" : ""}`
      }
    >
      <Icon
        className="sidebar-link-icon"
        size={19}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <span className="sidebar-link-label">
        {label}
      </span>

      <span
        className="sidebar-active-indicator"
        aria-hidden="true"
      />
    </NavLink>
  );
}

// ============================================
// GRUPO DE NAVEGAÇÃO
// ============================================

function SidebarNavGroup({ group, profileId }) {
  const visibleItems = group.items.filter(
    (item) =>
      hasPermission(profileId, item.permission)
  );

  if (visibleItems.length === 0) {
    return null;
  }

  return (
    <section className="sidebar-group">
      <h2 className="sidebar-group-title">
        {group.label}
      </h2>

      <div className="sidebar-group-items">
        {visibleItems.map((item) => (
          <SidebarNavItem
            key={item.to}
            item={item}
          />
        ))}
      </div>
    </section>
  );
}

// ============================================
// NAVEGAÇÃO PRINCIPAL
// ============================================

function SidebarNavigation({ profileId }) {
  return (
    <nav
      className="sidebar-nav"
      aria-label="Menu principal"
    >
      {MENU_GROUPS.map((group) => (
        <SidebarNavGroup
          key={group.label}
          group={group}
          profileId={profileId}
        />
      ))}
    </nav>
  );
}

// ============================================
// USUÁRIO E ENCERRAMENTO DE SESSÃO
// ============================================

function SidebarFooter({ user, onLogout }) {
  const canAccessProfile = hasPermission(
    user.profileId,
    PERMISSIONS.PROFILE
  );

  const ProfileElement = canAccessProfile
    ? Link
    : "div";

  const profileProps = canAccessProfile
    ? {
        to: "/perfil",
        "aria-label": `Acessar perfil de ${user.name}`,
      }
    : {};

  return (
    <footer className="sidebar-footer">
      <div className="sidebar-user">
        <ProfileElement
          className="sidebar-user-profile"
          {...profileProps}
        >
          <div
            className="sidebar-user-avatar"
            aria-hidden="true"
          >
            {user.initial}
          </div>

          <div className="sidebar-user-information">
            <span
              className="sidebar-user-name"
              title={user.name}
            >
              {user.name}
            </span>

            <span className="sidebar-user-role">
              {user.profile}
            </span>
          </div>
        </ProfileElement>

        <button
          type="button"
          className="sidebar-logout"
          onClick={onLogout}
          title="Sair da conta"
          aria-label="Sair da conta"
        >
          <LogOut
            size={19}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </button>
      </div>
    </footer>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function Sidebar() {
  const navigate = useNavigate();

  const session = getSession();
  const user = getUserInformation(session);

  function handleLogout() {
    signOut();

    navigate("/login", {
      replace: true,
    });
  }

  return (
    <aside className="sidebar">
      <header className="sidebar-header">
        <SidebarBrand />
      </header>

      <SidebarNavigation
        profileId={user.profileId}
      />

      <SidebarFooter
        user={user}
        onLogout={handleLogout}
      />
    </aside>
  );
}
