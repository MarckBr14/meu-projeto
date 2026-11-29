
import { NavLink } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { signOut } from "../../services/auth";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  CalendarDays,
  UsersRound,
  SlidersHorizontal,
  Network,
  Settings,
  LogOut,
  UserRound,
} from "lucide-react";

const menuGroups = [
  {
    label: "MAIN MENU",
    items: [
      { label: "Dashboard", to: "/", icon: LayoutDashboard, end: true },
      { label: "Movimentações", to: "/movimentacoes", icon: ChartNoAxesCombined },
      { label: "Contas a pagar", to: "/contas-a-pagar", icon: CalendarDays },
      { label: "Contas a receber", to: "/contas-a-receber", icon: CalendarDays },
    ],
  },
  {
    label: "FEATURES",
    items: [
      { label: "Usuários", to: "/usuarios", icon: UsersRound },
      { label: "Categorias", to: "/categorias", icon: SlidersHorizontal },
      { label: "Centro de custos", to: "/centros-de-custo", icon: Network },
    ],
  },
  {
    label: "GENERAL",
    items: [
      { label: "Configurações", to: "/configuracoes", icon: Settings },
      { label: "Perfil", to: "/perfil", icon: UserRound },
    ],
  },
];

export default function Sidebar() {
  const navigate = useNavigate();

  function handleLogout() {
    signOut();
    navigate("/login", { replace: true });
  }

  return (
    <aside className="sidebar">
      <a className="sidebar-brand" href="/" aria-label="Finity, página inicial">
        <span className="brand-mark">F</span>
        <span className="brand-name">finity</span>
      </a>

      <label className="sidebar-search">
        <span aria-hidden="true">⌕</span>
        <input type="search" placeholder="Search" />
      </label>

      <nav className="sidebar-nav" aria-label="Menu principal">
        {menuGroups.map((group) => (
          <section className="sidebar-group" key={group.label}>
            <h2>{group.label}</h2>

            {group.items.map(({ label, to, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `sidebar-link${isActive ? " active" : ""}`
                }
              >
                <Icon size={16} strokeWidth={1.8} />
                <span>{label}</span>
              </NavLink>
            ))}
          </section>
        ))}
      </nav>

      <button type="button" onClick={handleLogout} className="sidebar-link sidebar-logout">
        <LogOut size={16} strokeWidth={1.8} />
        <span>Sair</span>
      </button>
    </aside>
  );
}
