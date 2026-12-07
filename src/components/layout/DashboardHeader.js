import {
  Link,
  useLocation,
  matchPath,
} from "react-router-dom";

import {
  ArrowLeft,
  House,
  ChevronRight,
  CalendarDays,
} from "lucide-react";

// ============================================
// CONFIGURAÇÃO DAS PÁGINAS
// ============================================

const PAGE_ROUTES = [
  {
    path: "/dashboard",
    label: "Visão geral",
  },
  {
    path: "/movimentacoes",
    label: "Movimentações",
  },
  {
    path: "/movimentacoes/nova",
    label: "Nova movimentação",
    parent: "/movimentacoes",
  },
  {
    path: "/movimentacoes/:id",
    label: "Detalhes",
    parent: "/movimentacoes",
  },
  {
    path: "/contas-a-pagar",
    label: "Contas a pagar",
  },
  {
    path: "/contas-a-pagar/nova",
    label: "Nova conta",
    parent: "/contas-a-pagar",
  },
  {
    path: "/contas-a-pagar/:id/editar",
    label: "Editar conta",
    parent: "/contas-a-pagar",
  },
  {
    path: "/contas-a-pagar/:id",
    label: "Detalhes",
    parent: "/contas-a-pagar",
  },
  {
    path: "/contas-a-receber",
    label: "Contas a receber",
  },
  {
    path: "/contas-a-receber/nova",
    label: "Nova conta",
    parent: "/contas-a-receber",
  },
  {
    path: "/contas-a-receber/:id/editar",
    label: "Editar conta",
    parent: "/contas-a-receber",
  },
  {
    path: "/contas-a-receber/:id",
    label: "Detalhes",
    parent: "/contas-a-receber",
  },
  {
    path: "/usuarios",
    label: "Usuários",
  },
  {
    path: "/categorias",
    label: "Categorias",
  },
  {
    path: "/centros-de-custo",
    label: "Centros de custo",
  },
  {
    path: "/configuracoes",
    label: "Configurações",
  },
  {
    path: "/perfil",
    label: "Meu perfil",
  },
];

// ============================================
// IDENTIFICAÇÃO DA PÁGINA ATUAL
// ============================================

function getCurrentPage(pathname) {
  return (
    PAGE_ROUTES.find((route) =>
      matchPath(
        {
          path: route.path,
          end: true,
        },
        pathname
      )
    ) ?? {
      label: "Finity",
      path: pathname,
    }
  );
}

// ============================================
// FORMATAÇÃO DA DATA
// ============================================

const dateFormatter = new Intl.DateTimeFormat(
  "pt-BR",
  {
    day: "numeric",
    month: "long",
    year: "numeric",
  }
);

// ============================================
// BOTÃO DE RETORNO
// ============================================

function BackButton({ to }) {
  if (!to) {
    return null;
  }

  return (
    <Link
      to={to}
      className="topbar-back-button"
      title="Voltar ao módulo"
      aria-label="Voltar ao módulo"
    >
      <ArrowLeft
        size={19}
        strokeWidth={1.8}
        aria-hidden="true"
      />
    </Link>
  );
}

// ============================================
// SEPARADOR DO BREADCRUMB
// ============================================

function BreadcrumbSeparator() {
  return (
    <ChevronRight
      className="breadcrumb-separator"
      size={15}
      strokeWidth={1.8}
      aria-hidden="true"
    />
  );
}

// ============================================
// NAVEGAÇÃO CONTEXTUAL
// ============================================

function Breadcrumb({ page }) {
  const parentPage = page.parent
    ? PAGE_ROUTES.find(
        (route) => route.path === page.parent
      )
    : null;

  return (
    <nav
      className="breadcrumb"
      aria-label="Localização da página"
    >
      <ol className="breadcrumb-list">
        <li className="breadcrumb-item">
          <Link
            to="/dashboard"
            className="breadcrumb-home"
            title="Visão geral"
            aria-label="Visão geral"
          >
            <House
              size={18}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </Link>
        </li>

        {parentPage && (
          <li className="breadcrumb-item">
            <BreadcrumbSeparator />

            <Link
              to={parentPage.path}
              className="breadcrumb-link"
            >
              {parentPage.label}
            </Link>
          </li>
        )}

        <li className="breadcrumb-item">
          <BreadcrumbSeparator />

          <span
            className="breadcrumb-current"
            aria-current="page"
          >
            {page.label}
          </span>
        </li>
      </ol>
    </nav>
  );
}

// ============================================
// DATA ATUAL
// ============================================

function HeaderDate() {
  const today = new Date();

  const dateTime = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  return (
    <div className="topbar-date">
      <CalendarDays
        size={18}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <time dateTime={dateTime}>
        {dateFormatter.format(today)}
      </time>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function DashboardHeader() {
  const { pathname } = useLocation();

  const currentPage = getCurrentPage(pathname);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <BackButton to={currentPage.parent} />

        <Breadcrumb page={currentPage} />
      </div>

      <div className="topbar-actions">
        <HeaderDate />
      </div>
    </header>
  );
}