import SummaryCard from "../components/cards/SummaryCard";

import ExpenseCategoryChart from "../components/charts/ExpenseCategoryChart";
import MonthlyChart from "../components/charts/MonthlyChart";

import TransactionsList from "../components/TransactionsList";
import ApiFeedback from "../components/api/ApiFeedback";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { formatCurrency } from "../utils/finance";

import "../styles/dashboard.css";

// ============================================
// CONFIGURAÇÃO DOS INDICADORES
// ============================================

const SUMMARY_INDICATORS = [
  {
    type: "balance",
    title: "Saldo total",
    description: "Resultado financeiro",
    field: "saldo",
  },
  {
    type: "income",
    title: "Total de receitas",
    description: "Entradas registradas",
    field: "totalReceitas",
  },
  {
    type: "expense",
    title: "Total de despesas",
    description: "Saídas registradas",
    field: "totalDespesas",
  },
];

// ============================================
// FORMATAÇÃO DOS VALORES
// ============================================

function formatSummaryValue(value) {
  if (value === null || value === undefined) {
    return "—";
  }

  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) {
    return "—";
  }

  if (
    typeof value === "string" &&
    value.trim() === ""
  ) {
    return "—";
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return "—";
  }

  return formatCurrency(amount);
}

// ============================================
// CABEÇALHO DA PÁGINA
// ============================================

function DashboardHeading() {
  return (
    <header className="page-heading dashboard-heading">
      <h1>Visão geral</h1>

      <p>
        Acompanhe os principais indicadores da sua
        gestão financeira.
      </p>
    </header>
  );
}

// ============================================
// INDICADORES FINANCEIROS
// ============================================

function DashboardSummary({
  data,
  loading,
  error,
  onRetry,
}) {
  const isInitialLoading = loading && !data;

  return (
    <section
      className="dashboard-summary"
      aria-label="Indicadores financeiros"
      aria-busy={loading}
    >
      {isInitialLoading && (
        <span
          className="dashboard-sr-only"
          role="status"
        >
          Carregando indicadores financeiros...
        </span>
      )}

      {error && !loading && (
        <ApiFeedback
          loading={false}
          error={error}
          onRetry={onRetry}
        />
      )}

      <div className="summary-grid">
        {SUMMARY_INDICATORS.map((indicator) => (
          <SummaryCard
            key={indicator.type}
            type={indicator.type}
            title={indicator.title}
            description={indicator.description}
            value={formatSummaryValue(
              data?.[indicator.field]
            )}
            loading={isInitialLoading}
          />
        ))}
      </div>
    </section>
  );
}

// ============================================
// GRÁFICOS E MOVIMENTAÇÕES
// ============================================

function DashboardSections() {
  return (
    <div className="dashboard-sections">
      <MonthlyChart />

      <ExpenseCategoryChart />

      <TransactionsList />
    </div>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function DashboardPage() {
  const {
    data,
    loading,
    error,
    reload,
  } = useApiResource(finityApi.dashboard);

  return (
    <section className="dashboard-content">
      <DashboardHeading />

      <DashboardSummary
        data={data}
        loading={loading}
        error={error}
        onRetry={reload}
      />

      <DashboardSections />
    </section>
  );
}