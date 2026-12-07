
import { useState, useId } from "react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  SunMoon,
  Sun,
  Moon,
  Monitor,
  Smartphone,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  LayoutDashboard,
  ArrowLeftRight,
  CalendarClock,
  Settings,
  CheckCircle2,
} from "lucide-react";

import FeatureCard from "./FeatureCard";

// ============================================
// FINITY FUSION — THEME FEATURE
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// TEMAS DISPONÍVEIS
// ============================================

const THEMES = {
  LIGHT: "light",
  DARK: "dark",
};

const THEME_OPTIONS = [
  {
    id: THEMES.LIGHT,
    label: "Claro",
    icon: Sun,
  },
  {
    id: THEMES.DARK,
    label: "Escuro",
    icon: Moon,
  },
];

// ============================================
// DADOS DEMONSTRATIVOS
// Valores armazenados em centavos.
// ============================================

const DEMO_FINANCES = {
  income: 285000,
  expense: 40090,
};

const CHART_DATA = [
  { label: "Jul", income: 32, expense: 18 },
  { label: "Ago", income: 48, expense: 24 },
  { label: "Set", income: 40, expense: 20 },
  { label: "Out", income: 72, expense: 35 },
  { label: "Nov", income: 58, expense: 28 },
  { label: "Dez", income: 92, expense: 42 },
];

const PREVIEW_NAVIGATION = [
  {
    id: "dashboard",
    icon: LayoutDashboard,
    label: "Visão geral",
    active: true,
  },
  {
    id: "transactions",
    icon: ArrowLeftRight,
    label: "Movimentações",
  },
  {
    id: "payables",
    icon: CalendarClock,
    label: "Contas a pagar",
  },
  {
    id: "settings",
    icon: Settings,
    label: "Configurações",
  },
];

// ============================================
// FORMATAÇÃO MONETÁRIA
// ============================================

const CURRENCY_FORMATTER = new Intl.NumberFormat(
  "pt-BR",
  {
    style: "currency",
    currency: "BRL",
  }
);

function formatCurrency(cents) {
  return CURRENCY_FORMATTER.format(cents / 100);
}

// ============================================
// SELETOR DE TEMA
// ============================================

function ThemeSelector({
  selectedTheme,
  onThemeChange,
}) {
  const reducedMotion = useReducedMotion();

  const indicatorId = useId();

  return (
    <div
      className="fusion-theme-selector"
      role="group"
      aria-label="Tema da demonstração"
    >
      {THEME_OPTIONS.map((theme) => {
        const Icon = theme.icon;

        const isActive =
          selectedTheme === theme.id;

        return (
          <button
            key={theme.id}
            type="button"
            className={[
              "fusion-theme-option",
              isActive ? "is-active" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-pressed={isActive}
            onClick={() =>
              onThemeChange(theme.id)
            }
          >
            {isActive && (
              <motion.span
                className="fusion-theme-option-indicator"
                layoutId={
                  reducedMotion
                    ? undefined
                    : indicatorId
                }
                transition={{
                  duration: reducedMotion ? 0 : 0.35,
                  ease: EASE,
                }}
                aria-hidden="true"
              />
            )}

            <span className="fusion-theme-option-content">
              <Icon
                size={17}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              {theme.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ============================================
// INFORMAÇÕES SOBRE A PERSONALIZAÇÃO
// ============================================

function ThemeBenefits() {
  const benefits = [
    "Modo claro e escuro",
    "Identidade visual consistente",
    "Experiência Web e Mobile",
  ];

  return (
    <ul className="fusion-theme-benefits">
      {benefits.map((benefit) => (
        <li key={benefit}>
          <CheckCircle2
            size={16}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          <span>{benefit}</span>
        </li>
      ))}
    </ul>
  );
}

// ============================================
// DISPOSITIVOS DISPONÍVEIS
// ============================================

function ThemePlatforms() {
  return (
    <div className="fusion-theme-platforms">
      <div className="fusion-theme-platform">
        <Monitor
          size={17}
          strokeWidth={1.7}
          aria-hidden="true"
        />

        <span>Web</span>
      </div>

      <span
        className="fusion-theme-platform-divider"
        aria-hidden="true"
      />

      <div className="fusion-theme-platform">
        <Smartphone
          size={17}
          strokeWidth={1.7}
          aria-hidden="true"
        />

        <span>Mobile</span>
      </div>
    </div>
  );
}

// ============================================
// CONTROLES DA DEMONSTRAÇÃO
// ============================================

function ThemeControls({
  selectedTheme,
  onThemeChange,
}) {
  return (
    <div className="fusion-theme-controls">
      <div className="fusion-theme-controls-heading">
        <strong>Experimente do seu jeito.</strong>

        <p>
          Escolha um tema e observe como a
          interface se transforma.
        </p>
      </div>

      <ThemeSelector
        selectedTheme={selectedTheme}
        onThemeChange={onThemeChange}
      />

      <ThemeBenefits />

      <ThemePlatforms />
    </div>
  );
}

// ============================================
// SIDEBAR ILUSTRATIVA
// ============================================

function ThemePreviewSidebar() {
  return (
    <div
      className="fusion-theme-preview-sidebar"
      aria-hidden="true"
    >
      <div className="fusion-theme-preview-brand">
        <div className="fusion-theme-preview-brand-icon">
          <Wallet
            size={18}
            strokeWidth={1.8}
          />
        </div>

        <strong>Finity</strong>
      </div>

      <div className="fusion-theme-preview-navigation">
        {PREVIEW_NAVIGATION.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.id}
              className={[
                "fusion-theme-preview-nav-item",
                item.active ? "is-active" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <Icon
                size={15}
                strokeWidth={1.7}
              />

              <span>{item.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================
// CABEÇALHO DA INTERFACE
// ============================================

function ThemePreviewHeader({
  selectedTheme,
}) {
  const isDark =
    selectedTheme === THEMES.DARK;

  const ThemeIcon = isDark ? Moon : Sun;

  return (
    <div className="fusion-theme-preview-header">
      <div>
        <span>Seu painel financeiro</span>

        <strong>Visão geral</strong>
      </div>

      <div className="fusion-theme-preview-mode">
        <ThemeIcon
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span>
          {isDark ? "Modo escuro" : "Modo claro"}
        </span>
      </div>
    </div>
  );
}

// ============================================
// SALDO FINANCEIRO
// ============================================

function ThemePreviewBalance() {
  const balance =
    DEMO_FINANCES.income -
    DEMO_FINANCES.expense;

  return (
    <div className="fusion-theme-preview-balance">
      <div className="fusion-theme-preview-balance-header">
        <span>Saldo financeiro</span>

        <Wallet
          size={19}
          strokeWidth={1.7}
          aria-hidden="true"
        />
      </div>

      <strong>
        {formatCurrency(balance)}
      </strong>

      <span className="fusion-theme-preview-balance-caption">
        Resumo das suas finanças
      </span>
    </div>
  );
}

// ============================================
// INDICADOR FINANCEIRO
// ============================================

function ThemePreviewMetric({
  icon: Icon,
  label,
  value,
  variant,
}) {
  return (
    <div
      className={[
        "fusion-theme-preview-metric",
        `fusion-theme-preview-metric--${variant}`,
      ].join(" ")}
    >
      <div className="fusion-theme-preview-metric-label">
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
// RECEITAS E DESPESAS
// ============================================

function ThemePreviewMetrics() {
  return (
    <div className="fusion-theme-preview-metrics">
      <ThemePreviewMetric
        icon={ArrowDownLeft}
        label="Receitas"
        value={DEMO_FINANCES.income}
        variant="income"
      />

      <ThemePreviewMetric
        icon={ArrowUpRight}
        label="Despesas"
        value={DEMO_FINANCES.expense}
        variant="expense"
      />
    </div>
  );
}

// ============================================
// GRÁFICO ILUSTRATIVO
// ============================================

function ThemePreviewChart() {
  const reducedMotion = useReducedMotion();

  return (
    <div className="fusion-theme-preview-chart">
      <div className="fusion-theme-preview-chart-header">
        <strong>Fluxo financeiro</strong>

        <span>Ilustrativo</span>
      </div>

      <div
        className="fusion-theme-preview-chart-area"
        aria-hidden="true"
      >
        <div className="fusion-theme-preview-chart-grid">
          {Array.from(
            { length: 4 },
            (_, index) => (
              <span key={index} />
            )
          )}
        </div>

        <div className="fusion-theme-preview-chart-bars">
          {CHART_DATA.map((item, index) => (
            <div
              key={item.label}
              className="fusion-theme-preview-chart-group"
            >
              <div className="fusion-theme-preview-chart-pair">
                <motion.div
                  className="
                    fusion-theme-preview-chart-bar
                    fusion-theme-preview-chart-bar--income
                  "
                  initial={
                    reducedMotion
                      ? false
                      : { height: "0%" }
                  }
                  whileInView={{
                    height: `${item.income}%`,
                  }}
                  viewport={{ once: true }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.8,
                    delay: reducedMotion
                      ? 0
                      : index * 0.07,
                    ease: EASE,
                  }}
                />

                <motion.div
                  className="
                    fusion-theme-preview-chart-bar
                    fusion-theme-preview-chart-bar--expense
                  "
                  initial={
                    reducedMotion
                      ? false
                      : { height: "0%" }
                  }
                  whileInView={{
                    height: `${item.expense}%`,
                  }}
                  viewport={{ once: true }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.8,
                    delay: reducedMotion
                      ? 0
                      : index * 0.07,
                    ease: EASE,
                  }}
                />
              </div>

              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================
// CONTEÚDO DO MINI DASHBOARD
// ============================================

function ThemePreviewContent({
  selectedTheme,
}) {
  return (
    <div className="fusion-theme-preview-content">
      <ThemePreviewHeader
        selectedTheme={selectedTheme}
      />

      <ThemePreviewBalance />

      <ThemePreviewMetrics />

      <ThemePreviewChart />
    </div>
  );
}

// ============================================
// INTERFACE COM TEMA PERSONALIZÁVEL
// ============================================

function ThemePreview({
  selectedTheme,
}) {
  return (
    <div
      className={[
        "fusion-theme-preview",
        `fusion-theme-preview--${selectedTheme}`,
      ].join(" ")}
      role="group"
      aria-label="Prévia demonstrativa do Finity"
    >
      <ThemePreviewSidebar />

      <ThemePreviewContent
        selectedTheme={selectedTheme}
      />
    </div>
  );
}

// ============================================
// EXPERIÊNCIA INTERATIVA
// ============================================

function ThemeVisual() {
  const [selectedTheme, setSelectedTheme] =
    useState(THEMES.DARK);

  return (
    <div className="fusion-theme-experience">
      <ThemeControls
        selectedTheme={selectedTheme}
        onThemeChange={setSelectedTheme}
      />

      <div className="fusion-theme-preview-container">
        <div
          className="fusion-theme-preview-glow"
          aria-hidden="true"
        />

        <ThemePreview
          selectedTheme={selectedTheme}
        />
      </div>
    </div>
  );
}

// ============================================
// RODAPÉ DO CARD
// ============================================

function ThemeFooter() {
  return (
    <div className="fusion-theme-footer">
      <SunMoon
        size={15}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <span>
        Personalização que acompanha você.
      </span>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function ThemeFeature() {
  return (
    <FeatureCard
      icon={SunMoon}
      eyebrow="Personalização sem limites"
      title="Sua gestão. Seu estilo."
      description="Uma experiência que se adapta às suas preferências, em qualquer dispositivo."
      variant="dark"
      size="full"
      className="fusion-feature-theme"
      footer={<ThemeFooter />}
    >
      <ThemeVisual />
    </FeatureCard>
  );
}
