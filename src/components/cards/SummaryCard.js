import { Link } from "react-router-dom";

import {
  Wallet,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
} from "lucide-react";

import Skeleton from "../ui/Skeleton";

// ============================================
// CONFIGURAÇÃO DOS INDICADORES
// ============================================

const CARD_CONFIG = {
  balance: {
    icon: Wallet,
    link: "/movimentacoes",
    linkText: "Consultar movimentações",
    animationClass: "",
  },

  income: {
    icon: TrendingUp,
    link: "/movimentacoes?tipo=entrada",
    linkText: "Consultar receitas",
    animationClass: "animation-delay-1",
  },

  expense: {
    icon: TrendingDown,
    link: "/movimentacoes?tipo=saida",
    linkText: "Consultar despesas",
    animationClass: "animation-delay-2",
  },
};

// ============================================
// CABEÇALHO DO CARD
// ============================================

function SummaryCardHeader({ config }) {
  const Icon = config.icon;

  return (
    <div className="summary-card-header">
      <div className="summary-card-icon">
        <Icon
          size={22}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>

      <Link
        to={config.link}
        className="summary-card-action"
        title={config.linkText}
        aria-label={config.linkText}
      >
        <ArrowUpRight
          size={19}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </Link>
    </div>
  );
}

// ============================================
// CONTEÚDO FINANCEIRO
// ============================================

function SummaryCardContent({
  title,
  description,
  value,
}) {
  return (
    <div className="summary-card-content">
      <h2 className="summary-card-title">
        {title}
      </h2>

      <strong className="summary-card-value">
        {value ?? "—"}
      </strong>

      {description && (
        <p className="summary-card-description">
          {description}
        </p>
      )}
    </div>
  );
}

// ============================================
// ESTADO DE CARREGAMENTO
// ============================================

function SummaryCardSkeleton() {
  return (
    <>
      <div className="summary-card-header">
        <Skeleton
          variant="rounded"
          width={44}
          height={44}
        />

        <Skeleton
          variant="rounded"
          width={32}
          height={32}
        />
      </div>

      <div className="summary-card-content">
        <Skeleton
          width="45%"
          height={13}
        />

        <Skeleton
          width="75%"
          height={32}
        />

        <Skeleton
          width="60%"
          height={12}
        />
      </div>
    </>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function SummaryCard({
  title,
  description,
  value,
  type = "balance",
  loading = false,
}) {
  const variant = Object.prototype.hasOwnProperty.call(
    CARD_CONFIG,
    type
  )
    ? type
    : "balance";

  const config = CARD_CONFIG[variant];

  const cardClasses = [
    "summary-card",
    variant,
    loading ? "is-loading" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const animationClasses = [
    "summary-card-inner",
    !loading ? "animate-slide-up" : "",
    !loading ? config.animationClass : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article
      className={cardClasses}
      aria-label={title}
      aria-busy={loading}
    >
      <div
        key={loading ? "loading" : "loaded"}
        className={animationClasses}
      >
        {loading ? (
          <SummaryCardSkeleton />
        ) : (
          <>
            <SummaryCardHeader config={config} />

            <SummaryCardContent
              title={title}
              description={description}
              value={value}
            />
          </>
        )}
      </div>
    </article>
  );
}