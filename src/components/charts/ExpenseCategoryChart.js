import { useMemo } from "react";

import { ChartPie } from "lucide-react";

import Skeleton from "../ui/Skeleton";
import ApiFeedback from "../api/ApiFeedback";

import useApiResource from "../../hooks/useApiResource";

import { finityApi } from "../../services/finityApi";
import { formatCurrency } from "../../utils/finance";

// ============================================
// CONFIGURAÇÕES
// ============================================

const MAX_CATEGORIES = 5;

const SKELETON_CATEGORY_COUNT = 3;

const CHART_COLORS = [
  "#4930C8",
  "#9479E3",
  "#B39BEF",
  "#D0BFF4",
  "#E5DDF8",
];

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function formatPercentage(value) {
  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

function getAmountInCents(value) {
  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) {
    return null;
  }

  if (
    typeof value === "string" &&
    value.trim() === ""
  ) {
    return null;
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return null;
  }

  const cents = Math.round(amount * 100);

  return Number.isSafeInteger(cents)
    ? cents
    : null;
}

// ============================================
// AGRUPAMENTO DAS CATEGORIAS
// ============================================

function groupSmallCategories(categories) {
  if (categories.length <= MAX_CATEGORIES) {
    return categories;
  }

  const mainCategories = categories.slice(
    0,
    MAX_CATEGORIES - 1
  );

  const otherCategories = categories.slice(
    MAX_CATEGORIES - 1
  );

  const otherAmount = otherCategories.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  return [
    ...mainCategories,
    {
      id: "others",
      name: "Outras categorias",
      amount: otherAmount,
    },
  ];
}

// ============================================
// GRADIENTE DO GRÁFICO
// ============================================

function createDonutGradient(items) {
  let currentPercentage = 0;

  const segments = items.map((item, index) => {
    const start = currentPercentage;

    const end =
      index === items.length - 1
        ? 100
        : Math.min(100, start + item.percent);

    currentPercentage = end;

    return `${item.color} ${start}% ${end}%`;
  });

  return `conic-gradient(${segments.join(", ")})`;
}

// ============================================
// PROCESSAMENTO FINANCEIRO
// ============================================

function buildChartData(data) {
  const emptyResult = {
    items: [],
    total: 0,
    gradient: "",
    error: null,
  };

  function invalidResult(message) {
    return {
      ...emptyResult,
      error: message,
    };
  }

  if (data === null || data === undefined) {
    return emptyResult;
  }

  if (!Array.isArray(data)) {
    return invalidResult(
      "Não foi possível interpretar os dados das categorias."
    );
  }

  const categories = new Map();

  for (const item of data) {
    if (!item || typeof item !== "object") {
      return invalidResult(
        "A API retornou dados de categorias inválidos."
      );
    }

    const amount = getAmountInCents(item.total);

    const id = Number(item.idCategoria);

    if (
      amount === null ||
      !Number.isSafeInteger(id) ||
      id <= 0
    ) {
      return invalidResult(
        "A API retornou dados de categorias inválidos."
      );
    }

    const name =
      String(item.categoria ?? "").trim() ||
      "Categoria sem nome";

    const existing = categories.get(id);

    const accumulatedAmount =
      (existing?.amount ?? 0) + amount;

    if (!Number.isSafeInteger(accumulatedAmount)) {
      return invalidResult(
        "Não foi possível calcular o total da categoria."
      );
    }

    categories.set(id, {
      id,
      name,
      amount: accumulatedAmount,
    });
  }

  const categoryList = [...categories.values()];

  // O gráfico de rosca não representa
  // corretamente categorias com total negativo.

  if (categoryList.some((item) => item.amount < 0)) {
    return invalidResult(
      "Existem valores de despesas incompatíveis com este gráfico."
    );
  }

  const sortedCategories = categoryList
    .filter((item) => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const totalInCents = sortedCategories.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  if (!Number.isSafeInteger(totalInCents)) {
    return invalidResult(
      "Não foi possível calcular o total das despesas."
    );
  }

  if (totalInCents === 0) {
    return emptyResult;
  }

  const visibleCategories =
    groupSmallCategories(sortedCategories);

  const items = visibleCategories.map(
    (item, index) => ({
      id: item.id,
      name: item.name,
      amount: item.amount / 100,

      percent:
        (item.amount / totalInCents) * 100,

      color:
        CHART_COLORS[index % CHART_COLORS.length],
    })
  );

  return {
    items,
    total: totalInCents / 100,
    gradient: createDonutGradient(items),
    error: null,
  };
}

// ============================================
// CABEÇALHO
// ============================================

function ExpenseChartHeading() {
  return (
    <header className="expense-chart-heading">
      <div>
        <h2 className="chart-title">
          Despesas por categoria
        </h2>

        <p className="expense-chart-subtitle">
          Distribuição das despesas da empresa
        </p>
      </div>

      <div className="expense-chart-heading-icon">
        <ChartPie
          size={20}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>
    </header>
  );
}

// ============================================
// GRÁFICO DE ROSCA
// ============================================

function ExpenseDonut({ chart }) {
  return (
    <div className="expense-donut-container">
      <div
        className="expense-donut animate-scale-in"
        style={{
          background: chart.gradient,
        }}
        role="img"
        aria-label={
          `Distribuição das despesas. ` +
          `Total de ${formatCurrency(chart.total)}. ` +
          `Consulte os valores por categoria abaixo.`
        }
      >
        <div
          className="expense-donut-center"
          aria-hidden="true"
        >
          <span className="expense-donut-label">
            Total de despesas
          </span>

          <strong className="expense-donut-total">
            {formatCurrency(chart.total)}
          </strong>
        </div>
      </div>
    </div>
  );
}

// ============================================
// BARRA DE PORCENTAGEM
// ============================================

function ExpenseProgressBar({ item, index }) {
  return (
    <div className="expense-legend-progress">
      <div
        className="expense-progress-track"
        aria-hidden="true"
      >
        <span
          className="
            expense-progress-fill
            animate-grow-x
          "
          style={{
            width: `${item.percent}%`,
            backgroundColor: item.color,
            "--animation-delay": `${index * 70}ms`,
          }}
        />
      </div>

      <span className="expense-legend-percent">
        {formatPercentage(item.percent)}%
      </span>
    </div>
  );
}

// ============================================
// ITEM DA LEGENDA
// ============================================

function ExpenseLegendItem({ item, index }) {
  return (
    <li className="expense-legend-item">
      <div className="expense-legend-row">
        <div className="expense-legend-info">
          <span
            className="expense-legend-color"
            style={{
              backgroundColor: item.color,
            }}
            aria-hidden="true"
          />

          <span
            className="expense-legend-name"
            title={item.name}
          >
            {item.name}
          </span>
        </div>

        <strong className="expense-legend-value">
          {formatCurrency(item.amount)}
        </strong>
      </div>

      <ExpenseProgressBar
        item={item}
        index={index}
      />
    </li>
  );
}

// ============================================
// LEGENDA
// ============================================

function ExpenseLegendHeading() {
  return (
    <div className="expense-legend-heading">
      <span>Categoria</span>
      <span>Valor total</span>
    </div>
  );
}

function ExpenseLegend({ items }) {
  return (
    <div className="expense-legend">
      <ExpenseLegendHeading />

      <ul className="expense-legend-list">
        {items.map((item, index) => (
          <ExpenseLegendItem
            key={item.id}
            item={item}
            index={index}
          />
        ))}
      </ul>
    </div>
  );
}

// ============================================
// SKELETON — GRÁFICO CIRCULAR
// ============================================

function ExpenseDonutSkeleton() {
  return (
    <div className="expense-donut-container">
      <div className="expense-donut-skeleton">
        <Skeleton
          variant="circular"
          width="100%"
          className="expense-donut-skeleton-ring"
        />

        <div className="expense-donut-skeleton-center">
          <Skeleton
            width="60%"
            height={11}
          />

          <Skeleton
            width="80%"
            height={26}
          />
        </div>
      </div>
    </div>
  );
}

// ============================================
// SKELETON — CATEGORIAS
// ============================================

function ExpenseLegendSkeleton() {
  return (
    <div className="expense-legend">
      <ExpenseLegendHeading />

      <div className="expense-legend-list">
        {Array.from(
          { length: SKELETON_CATEGORY_COUNT },
          (_, index) => (
            <div
              key={index}
              className="expense-legend-item"
            >
              <div className="expense-legend-row">
                <div className="expense-legend-info">
                  <Skeleton
                    variant="circular"
                    width={10}
                  />

                  <Skeleton
                    width={`${70 - index * 10}%`}
                    height={12}
                  />
                </div>

                <Skeleton
                  width={75}
                  height={13}
                />
              </div>

              <div className="expense-legend-progress">
                <Skeleton
                  className="expense-progress-skeleton"
                  variant="rounded"
                  height={6}
                />

                <Skeleton
                  width={32}
                  height={10}
                />
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}

// ============================================
// SKELETON COMPLETO
// ============================================

function ExpenseChartSkeleton() {
  return (
    <div
      className="
        expense-chart-content
        expense-chart-skeleton
      "
      aria-hidden="true"
    >
      <ExpenseDonutSkeleton />

      <ExpenseLegendSkeleton />
    </div>
  );
}

// ============================================
// ESTADO VAZIO
// ============================================

function ExpenseEmptyState() {
  return (
    <div className="expense-chart-empty animate-fade-in">
      <div className="expense-chart-empty-icon">
        <ChartPie
          size={28}
          strokeWidth={1.6}
          aria-hidden="true"
        />
      </div>

      <h3>Nenhuma despesa encontrada</h3>

      <p>
        As despesas serão apresentadas aqui
        conforme as movimentações financeiras
        forem registradas.
      </p>
    </div>
  );
}

// ============================================
// ESTADO DE ERRO
// ============================================

function ExpenseChartError({ message, onRetry }) {
  return (
    <div
      className="expense-chart-error"
      role="alert"
    >
      <p>{message}</p>

      <button
        type="button"
        className="finity-btn finity-btn-secondary"
        onClick={onRetry}
      >
        Tentar novamente
      </button>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function ExpenseCategoryChart() {
  const {
    data,
    loading,
    error,
    reload,
  } = useApiResource(
    finityApi.dashboardExpenseCategories
  );

  const chart = useMemo(
    () => buildChartData(data),
    [data]
  );

  return (
    <section
      className="
        dashboard-panel
        expense-category-panel
      "
      aria-label="Despesas por categoria"
      aria-busy={loading}
    >
      <ExpenseChartHeading />

      {loading ? (
        <>
          <span
            className="dashboard-sr-only"
            role="status"
          >
            Carregando despesas por categoria...
          </span>

          <ExpenseChartSkeleton />
        </>
      ) : error ? (
        <ApiFeedback
          loading={false}
          error={error}
          onRetry={reload}
        />
      ) : chart.error ? (
        <ExpenseChartError
          message={chart.error}
          onRetry={reload}
        />
      ) : chart.items.length === 0 ? (
        <ExpenseEmptyState />
      ) : (
        <div className="expense-chart-content animate-fade-in">
          <ExpenseDonut chart={chart} />

          <ExpenseLegend items={chart.items} />
        </div>
      )}
    </section>
  );
}