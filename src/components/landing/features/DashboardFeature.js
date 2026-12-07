
import { useState } from "react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  ChartNoAxesCombined,
  ArrowDownLeft,
  ArrowUpRight,
  Activity,
  ChevronDown,
} from "lucide-react";

import FeatureCard from "./FeatureCard";

// ============================================
// FINITY FUSION — DASHBOARD FEATURE
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// DADOS DEMONSTRATIVOS
// ============================================

const PERIODS = [
  {
    id: "october",
    label: "Outubro",
    weeks: [
      { label: "Sem. 1", income: 450, expense: 10 },
      { label: "Sem. 2", income: 600, expense: 5 },
      { label: "Sem. 3", income: 400, expense: 15 },
      { label: "Sem. 4", income: 850, expense: 20 },
    ],
  },
  {
    id: "november",
    label: "Novembro",
    weeks: [
      { label: "Sem. 1", income: 0, expense: 250 },
      { label: "Sem. 2", income: 0, expense: 0 },
      { label: "Sem. 3", income: 0, expense: 0 },
      { label: "Sem. 4", income: 550, expense: 100.9 },
    ],
  },
];

const DEFAULT_PERIOD = "november";

const CURRENCY_FORMATTER = new Intl.NumberFormat(
  "pt-BR",
  {
    style: "currency",
    currency: "BRL",
  }
);

// ============================================
// UTILITÁRIOS
// ============================================

function formatCurrency(value) {
  return CURRENCY_FORMATTER.format(value);
}

function calculateTotals(weeks) {
  const totals = weeks.reduce(
    (result, week) => ({
      income:
        result.income +
        Math.round(week.income * 100),

      expense:
        result.expense +
        Math.round(week.expense * 100),
    }),
    {
      income: 0,
      expense: 0,
    }
  );

  return {
    income: totals.income / 100,
    expense: totals.expense / 100,
    balance:
      (totals.income - totals.expense) / 100,
  };
}

const MAX_CHART_VALUE = Math.max(
  1,
  ...PERIODS.flatMap((period) =>
    period.weeks.flatMap((week) => [
      week.income,
      week.expense,
    ])
  )
);

// ============================================
// SELETOR DE PERÍODO
// ============================================

function PeriodSelector({
  value,
  onChange,
}) {
  return (
    <div className="fusion-dashboard-period">
      <select
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        aria-label="Período da demonstração financeira"
      >
        {PERIODS.map((period) => (
          <option
            key={period.id}
            value={period.id}
          >
            {period.label}
          </option>
        ))}
      </select>

      <ChevronDown
        size={14}
        strokeWidth={1.8}
        aria-hidden="true"
      />
    </div>
  );
}

// ============================================
// CABEÇALHO DO DASHBOARD
// ============================================

function DashboardOverview({
  balance,
  period,
  onPeriodChange,
}) {
  return (
    <div className="fusion-dashboard-overview">
      <div className="fusion-dashboard-balance">
        <span>Saldo do período</span>

        <strong aria-live="polite">
          {formatCurrency(balance)}
        </strong>
      </div>

      <PeriodSelector
        value={period}
        onChange={onPeriodChange}
      />
    </div>
  );
}

// ============================================
// INDICADOR FINANCEIRO
// ============================================

function DashboardMetric({
  icon: Icon,
  label,
  value,
  variant,
}) {
  return (
    <div
      className={`
        fusion-dashboard-metric
        fusion-dashboard-metric--${variant}
      `}
    >
      <div className="fusion-dashboard-metric-label">
        <Icon
          size={15}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span>{label}</span>
      </div>

      <strong>
        {formatCurrency(value)}
      </strong>
    </div>
  );
}

// ============================================
// RESUMO DE RECEITAS E DESPESAS
// ============================================

function DashboardMetrics({
  income,
  expense,
}) {
  return (
    <div className="fusion-dashboard-metrics">
      <DashboardMetric
        icon={ArrowDownLeft}
        label="Receitas"
        value={income}
        variant="income"
      />

      <DashboardMetric
        icon={ArrowUpRight}
        label="Despesas"
        value={expense}
        variant="expense"
      />
    </div>
  );
}

// ============================================
// BARRA INDIVIDUAL DO GRÁFICO
// ============================================

function DashboardBar({
  value,
  label,
  variant,
  index,
  reducedMotion,
}) {
  const height =
    (value / MAX_CHART_VALUE) * 100;

  return (
    <motion.div
      className={`
        fusion-dashboard-bar
        fusion-dashboard-bar--${variant}
      `}
      initial={
        reducedMotion
          ? false
          : { height: "0%" }
      }
      animate={{
        height: `${height}%`,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.85,
        delay: reducedMotion ? 0 : index * 0.06,
        ease: EASE,
      }}
      title={`${label}: ${formatCurrency(value)}`}
      aria-hidden="true"
    />
  );
}

// ============================================
// GRUPO DE BARRAS
// ============================================

function DashboardBarGroup({
  week,
  index,
  reducedMotion,
}) {
  return (
    <div className="fusion-dashboard-bar-group">
      <div className="fusion-dashboard-bar-pair">
        <DashboardBar
          value={week.income}
          label={`${week.label} — Receitas`}
          variant="income"
          index={index}
          reducedMotion={reducedMotion}
        />

        <DashboardBar
          value={week.expense}
          label={`${week.label} — Despesas`}
          variant="expense"
          index={index}
          reducedMotion={reducedMotion}
        />
      </div>

      <span className="fusion-dashboard-bar-label">
        {week.label}
      </span>
    </div>
  );
}

// ============================================
// LEGENDA DO GRÁFICO
// ============================================

function DashboardLegend() {
  return (
    <div className="fusion-dashboard-legend">
      <div className="fusion-dashboard-legend-item">
        <span
          className="
            fusion-dashboard-legend-dot
            fusion-dashboard-legend-dot--income
          "
          aria-hidden="true"
        />

        Receitas
      </div>

      <div className="fusion-dashboard-legend-item">
        <span
          className="
            fusion-dashboard-legend-dot
            fusion-dashboard-legend-dot--expense
          "
          aria-hidden="true"
        />

        Despesas
      </div>
    </div>
  );
}

// ============================================
// GRÁFICO FINANCEIRO
// ============================================

function DashboardChart({ period }) {
  const reducedMotion = useReducedMotion();

  const chartDescription = period.weeks
    .map(
      (week) =>
        `${week.label}: receitas de ${
          formatCurrency(week.income)
        } e despesas de ${
          formatCurrency(week.expense)
        }`
    )
    .join(". ");

  return (
    <div className="fusion-dashboard-chart">
      <div
        className="fusion-dashboard-chart-area"
        role="img"
        aria-label={
          `Fluxo financeiro demonstrativo de ${
            period.label
          }. ${chartDescription}.`
        }
      >
        <div
          className="fusion-dashboard-chart-grid"
          aria-hidden="true"
        >
          {Array.from(
            { length: 4 },
            (_, index) => (
              <span key={index} />
            )
          )}
        </div>

        <div
          className="fusion-dashboard-chart-bars"
          aria-hidden="true"
        >
          {period.weeks.map((week, index) => (
            <DashboardBarGroup
              key={week.label}
              week={week}
              index={index}
              reducedMotion={reducedMotion}
            />
          ))}
        </div>
      </div>

      <DashboardLegend />
    </div>
  );
}

// ============================================
// MINI DASHBOARD INTERATIVO
// ============================================

function DashboardVisual() {
  const [selectedPeriod, setSelectedPeriod] =
    useState(DEFAULT_PERIOD);

  const period =
    PERIODS.find(
      (item) => item.id === selectedPeriod
    ) || PERIODS[0];

  const totals = calculateTotals(period.weeks);

  return (
    <div className="fusion-dashboard-preview">
      <DashboardOverview
        balance={totals.balance}
        period={period.id}
        onPeriodChange={setSelectedPeriod}
      />

      <DashboardMetrics
        income={totals.income}
        expense={totals.expense}
      />

      <DashboardChart period={period} />
    </div>
  );
}

// ============================================
// RODAPÉ DO CARD
// ============================================

function DashboardFooter() {
  return (
    <div className="fusion-dashboard-footer">
      <Activity
        size={15}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <span>Demonstração interativa</span>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function DashboardFeature() {
  return (
    <FeatureCard
      icon={ChartNoAxesCombined}
      eyebrow="Inteligência financeira"
      title="Uma visão completa do seu negócio."
      description="Transforme informações financeiras em decisões mais inteligentes, acompanhando receitas, despesas e o saldo do seu negócio."
      variant="light"
      size="wide"
      className="fusion-feature-dashboard"
      footer={<DashboardFooter />}
    >
      <DashboardVisual />
    </FeatureCard>
  );
}
