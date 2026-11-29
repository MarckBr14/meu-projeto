
import { Link, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronDown,
} from "lucide-react";

const pageNames = {
  "/": "Dashboard",
  "/movimentacoes": "Movimentações",
  "/movimentacoes/nova": "Nova movimentação",
  "/contas-a-pagar": "Contas a pagar",
  "/contas-a-receber": "Contas a receber",
  "/usuarios": "Usuários",
  "/categorias": "Categorias",
  "/centros-de-custo": "Centro de custos",
  "/configuracoes": "Configurações",
  "/perfil": "Perfil do usuário",
};

export default function DashboardHeader() {
  const { pathname } = useLocation();

  const pageName =
    pathname.startsWith("/movimentacoes/") &&
    pathname !== "/movimentacoes/nova"
      ? "Detalhes"
      : pageNames[pathname] || "Finity";

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="history-buttons" aria-label="Navegação">
          <button type="button" aria-label="Voltar">
            <ArrowLeft size={15} />
          </button>
          <button type="button" aria-label="Avançar">
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="breadcrumb">
          <span>finity</span>
          <span aria-hidden="true">›</span>
          <strong>{pageName}</strong>
        </div>
      </div>

      <div className="topbar-actions">
        <button className="icon-button notification-button" type="button" aria-label="Notificações">
          <Bell size={17} />
        </button>

        <button className="profile-button" type="button" aria-label="Perfil do usuário">
          <span className="profile-avatar">M</span>
          <ChevronDown size={13} />
        </button>

        <button className="period-button" type="button">
          <CalendarDays size={15} />
          <span>Este mês</span>
          <ChevronDown size={13} />
        </button>
      </div>
    </header>
  );
}
