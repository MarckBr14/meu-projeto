import {
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";

import { formatCurrency } from "../../utils/finance";

// ============================================
// CONFIGURAÇÕES DO CARTÃO
// ============================================

const PREVIEW_TYPES = {
  RECEITA: {
    label: "Entrada financeira",
    variant: "income",
    sign: "+",
    icon: ArrowDownLeft,
  },

  DESPESA: {
    label: "Saída financeira",
    variant: "expense",
    sign: "−",
    icon: ArrowUpRight,
  },
};

// ============================================
// DECORAÇÃO VISUAL
// ============================================

function PreviewDecoration() {
  return (
    <div
      className="flow-preview-decoration"
      aria-hidden="true"
    >
      <span className="flow-preview-ring ring-one" />

      <span className="flow-preview-ring ring-two" />

      <svg
        className="flow-preview-symbol"
        viewBox="0 0 120 120"
        fill="none"
        focusable="false"
      >
        <path
          d="
            M10 60
            Q10 10 60 10
            H110
            V40
            H60
            Q40 40 40 60
            V110
            H10
            Z
          "
          fill="currentColor"
          opacity="0.65"
        />

        <path
          d="
            M110 40
            V60
            Q110 110 60 110
            H10
            V80
            H60
            Q80 80 80 60
            V40
            Z
          "
          fill="currentColor"
          opacity="0.35"
        />
      </svg>
    </div>
  );
}

// ============================================
// IDENTIDADE DO CARTÃO
// ============================================

function PreviewHeader() {
  return (
    <header className="flow-preview-header">
      <div className="flow-preview-brand">
        finity<span>.</span>
      </div>

      <span className="flow-preview-edition">
        Flow
      </span>
    </header>
  );
}

// ============================================
// TIPO E VALOR FINANCEIRO
// ============================================

function PreviewAmount({
  config,
  amount,
  category,
}) {
  const Icon = config.icon;

  const numericAmount = Number(amount);

  const validAmount =
    Number.isFinite(numericAmount) &&
    numericAmount >= 0;

  const formattedAmount = validAmount
    ? formatCurrency(numericAmount)
    : "—";

  return (
    <div className="flow-preview-main">
      <div
        key={config.variant}
        className={[
          "flow-preview-type",
          config.variant,
          "animate-fade-in",
        ].join(" ")}
      >
        <span
          className="flow-preview-type-icon"
          aria-hidden="true"
        >
          <Icon
            size={20}
            strokeWidth={1.8}
          />
        </span>

        <span className="flow-preview-type-label">
          {config.label}
        </span>
      </div>

      <div className="flow-preview-amount">
        {validAmount && numericAmount > 0 && (
          <span className="flow-preview-sign">
            {config.sign}
          </span>
        )}

        <strong>{formattedAmount}</strong>
      </div>

      <p className="flow-preview-category">
        {category || "Categoria não selecionada"}
      </p>
    </div>
  );
}

// ============================================
// ITEM DE INFORMAÇÃO
// ============================================

function PreviewDetail({
  label,
  value,
  fallback = "Não informado",
  fullWidth = false,
}) {
  return (
    <div
      className={[
        "flow-preview-detail",
        fullWidth ? "is-full-width" : "",
      ].filter(Boolean).join(" ")}
    >
      <dt>{label}</dt>

      <dd>{value || fallback}</dd>
    </div>
  );
}

// ============================================
// INFORMAÇÕES COMPLEMENTARES
// ============================================

function PreviewDetails({
  date,
  costCenter,
  description,
}) {
  return (
    <dl className="flow-preview-details">
      <PreviewDetail
        label="Data da operação"
        value={date}
        fallback="Não informada"
      />

      <PreviewDetail
        label="Centro de custo"
        value={costCenter}
      />

      <PreviewDetail
        label="Descrição"
        value={description}
        fallback="Nenhuma descrição informada"
        fullWidth
      />
    </dl>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function FinancialPreview({
  type = "RECEITA",
  amount = 0,
  category = "",
  costCenter = "",
  date = "",
  description = "",
}) {
  const config = Object.prototype.hasOwnProperty.call(
    PREVIEW_TYPES,
    type
  )
    ? PREVIEW_TYPES[type]
    : PREVIEW_TYPES.RECEITA;

  return (
    <section
      className={[
        "flow-preview-card",
        config.variant,
        "animate-slide-up",
        "animation-delay-1",
      ].join(" ")}
      aria-label="Resumo da operação financeira"
    >
      <PreviewDecoration />

      <div className="flow-preview-content">
        <PreviewHeader />

        <PreviewAmount
          config={config}
          amount={amount}
          category={category}
        />

        <PreviewDetails
          date={date}
          costCenter={costCenter}
          description={description}
        />
      </div>
    </section>
  );
}