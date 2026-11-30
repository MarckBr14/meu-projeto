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

// ============================================
// CONFIGURAÇÕES DE ACESSO
// ============================================

const ADMIN_PROFILE_ID = 1;

// ============================================
// CONFIGURAÇÃO DO MENU
// ============================================

const MENU_GROUPS = [
  {
    label: "Financeiro",
    items: [
      {
        label: "Visão geral",
        to: "/",
        icon: LayoutDashboard,
        end: true,
      },
      {
        label: "Movimentações",
        to: "/movimentacoes",
        icon: ArrowLeftRight,
      },
      {
        label: "Contas a pagar",
        to: "/contas-a-pagar",
        icon: ArrowUpRight,
      },
      {
        label: "Contas a receber",
        to: "/contas-a-receber",
        icon: ArrowDownLeft,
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
        adminOnly: true,
      },
      {
        label: "Categorias",
        to: "/categorias",
        icon: Layers,
      },
      {
        label: "Centros de custo",
        to: "/centros-de-custo",
        icon: Network,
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
      },
      {
        label: "Meu perfil",
        to: "/perfil",
        icon: UserRound,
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

  const isAdmin =
    Number(session?.idPerfil) === ADMIN_PROFILE_ID;

  const profile = isAdmin
    ? "Administrador"
    : "Usuário";

  return {
    name,
    initial,
    profile,
    isAdmin,
  };
}

// ============================================
// IDENTIDADE VISUAL
// ============================================

function SidebarBrand() {
  return (
    <Link
      className="sidebar-brand"
      to="/"
      aria-label="Finity, página inicial"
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

function SidebarNavGroup({ group, isAdmin }) {
  const visibleItems = group.items.filter(
    (item) => !item.adminOnly || isAdmin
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

function SidebarNavigation({ isAdmin }) {
  return (
    <nav
      className="sidebar-nav"
      aria-label="Menu principal"
    >
      {MENU_GROUPS.map((group) => (
        <SidebarNavGroup
          key={group.label}
          group={group}
          isAdmin={isAdmin}
        />
      ))}
    </nav>
  );
}

// ============================================
// USUÁRIO E ENCERRAMENTO DE SESSÃO
// ============================================

function SidebarFooter({ user, onLogout }) {
  return (
    <footer className="sidebar-footer">
      <div className="sidebar-user">
        <Link
          to="/perfil"
          className="sidebar-user-profile"
          aria-label={`Acessar perfil de ${user.name}`}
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
        </Link>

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
        isAdmin={user.isAdmin}
      />

      <SidebarFooter
        user={user}
        onLogout={handleLogout}
      />
    </aside>
  );
}