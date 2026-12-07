import { useMemo, useState } from "react";

import { ChartNoAxesCombined } from "lucide-react";

import Skeleton from "../ui/Skeleton";
import ApiFeedback from "../api/ApiFeedback";

import useApiResource from "../../hooks/useApiResource";

import { finityApi } from "../../services/finityApi";
import { formatCurrency } from "../../utils/finance";

// ============================================
// CONFIGURAÇÕES
// ============================================

const MONTH_COUNT = 6;
const AXIS_INTERVALS = 5;

const SKELETON_HEIGHTS = [
  [45, 25],
  [70, 40],
  [55, 30],
  [85, 50],
  [65, 35],
  [95, 60],
];

const SERIES = [
  {
    key: "income",
    label: "Receitas",
  },
  {
    key: "expense",
    label: "Despesas",
  },
];

const DETAIL_FIELDS = [
  {
    key: "income",
    label: "Receitas",
    className: "positive",
  },
  {
    key: "expense",
    label: "Despesas",
    className: "negative",
  },
  {
    key: "balance",
    label: "Resultado",
  },
];

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function getMonthKey(date) {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  return `${year}-${month}`;
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function isValidDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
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

function getBalanceClass(value) {
  if (value < 0) return "negative";
  if (value > 0) return "positive";

  return "neutral";
}

function formatAxisValue(value) {
  const options = {
    maximumFractionDigits: 1,
  };

  if (value >= 1000000) {
    return (
      (value / 1000000).toLocaleString(
        "pt-BR",
        options
      ) + " mi"
    );
  }

  if (value >= 1000) {
    return (
      (value / 1000).toLocaleString(
        "pt-BR",
        options
      ) + " mil"
    );
  }

  return value.toLocaleString("pt-BR", {
    maximumFractionDigits: 2,
  });
}

// ============================================
// CRIAÇÃO DO PERÍODO
// ============================================

function createMonthBuckets() {
  const today = new Date();

  return Array.from(
    { length: MONTH_COUNT },
    (_, index) => {
      const offset = MONTH_COUNT - 1 - index;

      const date = new Date(
        today.getFullYear(),
        today.getMonth() - offset,
        1
      );

      const label = date
        .toLocaleDateString("pt-BR", {
          month: "short",
        })
        .replace(".", "");

      const fullLabel = date.toLocaleDateString(
        "pt-BR",
        {
          month: "long",
          year: "numeric",
        }
      );

      return {
        key: getMonthKey(date),
        label: capitalize(label),
        fullLabel,
        income: 0,
        expense: 0,
        balance: 0,
        records: 0,
      };
    }
  );
}

// ============================================
// ESCALA DINÂMICA
// ============================================

function createChartScale(maxValue) {
  if (
    !Number.isFinite(maxValue) ||
    maxValue <= 0
  ) {
    return {
      max: 1,
      ticks: [1, 0.8, 0.6, 0.4, 0.2, 0],
    };
  }

  const rawStep = maxValue / AXIS_INTERVALS;

  const magnitude = Math.pow(
    10,
    Math.floor(Math.log10(rawStep))
  );

  const normalizedStep = rawStep / magnitude;

  const selectedStep =
    [1, 2, 2.5, 5, 10].find(
      (step) => step >= normalizedStep
    ) ?? 10;

  const step = Math.max(
    0.01,
    selectedStep * magnitude
  );

  const max = step * AXIS_INTERVALS;

  const ticks = Array.from(
    { length: AXIS_INTERVALS + 1 },
    (_, index) =>
      Number((max - index * step).toFixed(2))
  );

  return { max, ticks };
}

// ============================================
// PROCESSAMENTO FINANCEIRO
// ============================================

function buildCashFlowData(data) {
  const months = createMonthBuckets();

  const emptyResult = {
    months,
    totalIncome: 0,
    totalExpense: 0,
    totalBalance: 0,
    hasData: false,
    scale: createChartScale(0),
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
      "Não foi possível interpretar os dados financeiros."
    );
  }

  const monthMap = new Map(
    months.map((month) => [month.key, month])
  );

  for (const item of data) {
    if (!item || !isValidDate(item.data)) {
      return invalidResult(
        "A API retornou uma data financeira inválida."
      );
    }

    const month = monthMap.get(
      item.data.slice(0, 7)
    );

    // Ignora registros fora do período exibido.
    if (!month) continue;

    const income = getAmountInCents(
      item.receitas
    );

    const expense = getAmountInCents(
      item.despesas
    );

    const balance = getAmountInCents(
      item.saldo
    );

    if (
      income === null ||
      expense === null ||
      balance === null ||
      income < 0 ||
      expense < 0
    ) {
      return invalidResult(
        "A API retornou valores incompatíveis com o gráfico financeiro."
      );
    }

    // Confere a consistência do resultado diário.
    if (
      !Number.isSafeInteger(income - expense) ||
      income - expense !== balance
    ) {
      return invalidResult(
        "Foi identificada uma divergência nos valores financeiros."
      );
    }

    month.income += income;
    month.expense += expense;
    month.balance += balance;
    month.records += 1;

    if (
      !Number.isSafeInteger(month.income) ||
      !Number.isSafeInteger(month.expense) ||
      !Number.isSafeInteger(month.balance)
    ) {
      return invalidResult(
        "Não foi possível calcular os totais financeiros."
      );
    }
  }

  const totals = months.reduce(
    (result, month) => ({
      income: result.income + month.income,
      expense: result.expense + month.expense,
      balance: result.balance + month.balance,
    }),
    {
      income: 0,
      expense: 0,
      balance: 0,
    }
  );

  if (
    !Object.values(totals).every(
      Number.isSafeInteger
    )
  ) {
    return invalidResult(
      "Não foi possível calcular os totais financeiros."
    );
  }

  // Converte os valores de centavos para reais.
  const formattedMonths = months.map(
    (month) => ({
      ...month,
      income: month.income / 100,
      expense: month.expense / 100,
      balance: month.balance / 100,
    })
  );

  const maxValue = Math.max(
    0,
    ...formattedMonths.flatMap(
      (month) => [
        month.income,
        month.expense,
      ]
    )
  );

  return {
    months: formattedMonths,

    totalIncome: totals.income / 100,
    totalExpense: totals.expense / 100,
    totalBalance: totals.balance / 100,

    hasData: months.some(
      (month) => month.records > 0
    ),

    scale: createChartScale(maxValue),

    error: null,
  };
}

// ============================================
// CABEÇALHO
// ============================================

function CashFlowHeading() {
  return (
    <header className="cashflow-panel-heading">
      <h2 className="chart-title">
        Fluxo de caixa
      </h2>

      <span className="cashflow-period">
        Últimos {MONTH_COUNT} meses
      </span>
    </header>
  );
}

// ============================================
// RESULTADO FINANCEIRO
// ============================================

function CashFlowSummary({ balance }) {
  return (
    <div className="cashflow-summary">
      <div className="cashflow-result">
        <strong
          className={
            `cashflow-result-value ${
              balance < 0 ? "negative" : "neutral"
            }`
          }
        >
          {formatCurrency(balance)}
        </strong>

        <span className="cashflow-result-label">
          Resultado do período
        </span>
      </div>
    </div>
  );
}

// ============================================
// LEGENDA
// ============================================

function CashFlowLegend() {
  return (
    <div className="cashflow-legend">
      {SERIES.map((series) => (
        <div
          key={series.key}
          className="cashflow-legend-item"
        >
          <span
            className={
              `cashflow-legend-color ${series.key}`
            }
            aria-hidden="true"
          />

          {series.label}
        </div>
      ))}
    </div>
  );
}

// ============================================
// BARRAS FINANCEIRAS
// ============================================

function CashFlowBar({
  type,
  label,
  value,
  maxValue,
  index,
}) {
  const height = Math.min(
    100,
    Math.max(0, (value / maxValue) * 100)
  );

  return (
    <span
      className={
        `cashflow-data-bar ${type} animate-grow-y`
      }
      style={{
        height: `${height}%`,
        "--animation-delay": `${index * 60}ms`,
      }}
      title={`${label}: ${formatCurrency(value)}`}
      aria-hidden="true"
    />
  );
}

// ============================================
// MÊS DO GRÁFICO
// ============================================

function CashFlowMonth({
  month,
  index,
  maxValue,
  selected,
  onSelect,
}) {
  const classes = [
    "cashflow-month-button",
    selected ? "selected" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const accessibleLabel = [
    month.fullLabel,
    `Receitas: ${formatCurrency(month.income)}`,
    `Despesas: ${formatCurrency(month.expense)}`,
    `Resultado: ${formatCurrency(month.balance)}`,
  ].join(". ");

  return (
    <button
      type="button"
      className={classes}
      onClick={() => onSelect(month.key)}
      aria-pressed={selected}
      aria-label={accessibleLabel}
    >
      <span className="cashflow-month-bars">
        {SERIES.map((series) => (
          <CashFlowBar
            key={series.key}
            type={series.key}
            label={series.label}
            value={month[series.key]}
            maxValue={maxValue}
            index={index}
          />
        ))}
      </span>

      <span className="cashflow-month-label">
        {month.label}
      </span>
    </button>
  );
}

// ============================================
// VISUALIZAÇÃO DO GRÁFICO
// ============================================

function CashFlowChart({
  chart,
  selectedMonth,
  onSelectMonth,
}) {
  return (
    <div className="cashflow-visualization">
      <CashFlowLegend />

      <div className="cashflow-plot">
        <div
          className="cashflow-axis-labels"
          aria-hidden="true"
        >
          {chart.scale.ticks.map(
            (value, index) => (
              <span key={index}>
                {formatAxisValue(value)}
              </span>
            )
          )}
        </div>

        <div className="cashflow-plot-content">
          <div className="cashflow-months">
            {chart.months.map((month, index) => (
              <CashFlowMonth
                key={month.key}
                month={month}
                index={index}
                maxValue={chart.scale.max}
                selected={
                  selectedMonth === month.key
                }
                onSelect={onSelectMonth}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// DETALHAMENTO MENSAL
// ============================================

function CashFlowMonthDetails({ month }) {
  if (!month) return null;

  return (
    <div
      className="cashflow-month-details"
      aria-live="polite"
    >
      <h3>
        {capitalize(month.fullLabel)}
      </h3>

      <div className="cashflow-details-grid">
        {DETAIL_FIELDS.map((field) => (
          <div
            key={field.key}
            className="cashflow-detail-item"
          >
            <span>{field.label}</span>

            <strong
              className={
                field.className ??
                getBalanceClass(month.balance)
              }
            >
              {formatCurrency(month[field.key])}
            </strong>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================
// SKELETON LOADING
// ============================================

function CashFlowSkeleton() {
  return (
    <div
      className="cashflow-content cashflow-skeleton"
      aria-hidden="true"
    >
      <div className="cashflow-summary">
        <div className="cashflow-result">
          <Skeleton width="55%" height={36} />

          <Skeleton width="35%" height={12} />
        </div>
      </div>

      <div className="cashflow-visualization">
        <div className="cashflow-legend">
          <Skeleton width={65} height={10} />
          <Skeleton width={65} height={10} />
        </div>

        <div className="cashflow-plot">
          <div className="cashflow-axis-labels">
            {Array.from(
              { length: AXIS_INTERVALS + 1 },
              (_, index) => (
                <Skeleton
                  key={index}
                  width={28}
                  height={8}
                />
              )
            )}
          </div>

          <div className="cashflow-plot-content">
            <div className="cashflow-months">
              {SKELETON_HEIGHTS.map(
                (heights, index) => (
                  <div
                    key={index}
                    className="cashflow-month-placeholder"
                  >
                    <div className="cashflow-month-bars">
                      {heights.map(
                        (height, barIndex) => (
                          <Skeleton
                            key={barIndex}
                            variant="rounded"
                            className="cashflow-skeleton-bar"
                            width="40%"
                            height={`${height}%`}
                          />
                        )
                      )}
                    </div>

                    <Skeleton
                      className="cashflow-skeleton-month-label"
                      width="45%"
                      height={10}
                    />
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="cashflow-month-details">
        <Skeleton width="35%" height={14} />

        <div className="cashflow-details-grid">
          {DETAIL_FIELDS.map((field) => (
            <div
              key={field.key}
              className="cashflow-detail-item"
            >
              <Skeleton width="55%" height={10} />

              <Skeleton width="85%" height={20} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================
// ESTADO VAZIO
// ============================================

function CashFlowEmptyState() {
  return (
    <div className="cashflow-empty animate-fade-in">
      <div className="cashflow-empty-icon">
        <ChartNoAxesCombined
          size={28}
          strokeWidth={1.6}
          aria-hidden="true"
        />
      </div>

      <h3>Nenhuma movimentação no período</h3>

      <p>
        As receitas e despesas registradas nos
        últimos seis meses serão apresentadas
        neste gráfico.
      </p>
    </div>
  );
}

// ============================================
// ESTADO DE ERRO
// ============================================

function CashFlowError({ message, onRetry }) {
  return (
    <div
      className="cashflow-error"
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

export default function MonthlyChart() {
  const {
    data,
    loading,
    error,
    reload,
  } = useApiResource(
    finityApi.dashboardCashFlow
  );

  const [selectedMonth, setSelectedMonth] =
    useState(null);

  const chart = useMemo(
    () => buildCashFlowData(data),
    [data]
  );

  const activeMonth =
    chart.months.find(
      (month) => month.key === selectedMonth
    ) ??
    chart.months[chart.months.length - 1];

  const hasError = Boolean(error || chart.error);

  return (
    <section
      className="
        dashboard-panel
        monthly-chart
        cashflow-panel
      "
      aria-label="Fluxo de caixa"
      aria-busy={loading}
    >
      <CashFlowHeading />

      {loading ? (
        <>
          <span
            className="dashboard-sr-only"
            role="status"
          >
            Carregando fluxo de caixa...
          </span>

          <CashFlowSkeleton />
        </>
      ) : error ? (
        <ApiFeedback
          loading={false}
          error={error}
          onRetry={reload}
        />
      ) : chart.error ? (
        <CashFlowError
          message={chart.error}
          onRetry={reload}
        />
      ) : !hasError && !chart.hasData ? (
        <CashFlowEmptyState />
      ) : (
        <div className="cashflow-content animate-fade-in">
          <CashFlowSummary
            balance={chart.totalBalance}
          />

          <CashFlowChart
            chart={chart}
            selectedMonth={activeMonth?.key}
            onSelectMonth={setSelectedMonth}
          />

          <CashFlowMonthDetails
            month={activeMonth}
          />
        </div>
      )}
    </section>
  );
}