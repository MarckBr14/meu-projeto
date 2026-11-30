
import {
  ArrowDownLeft,
  CalendarDays,
  Clock3,
  Layers3,
  Building2,
  CheckCircle2,
  Wallet,
} from "lucide-react";

import { formatCurrency } from "../../utils/finance";

const MONTHS = [
  "JAN",
  "FEV",
  "MAR",
  "ABR",
  "MAI",
  "JUN",
  "JUL",
  "AGO",
  "SET",
  "OUT",
  "NOV",
  "DEZ",
];

// ============================================
// FORMATAÇÃO
// ============================================

function parseDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return null;
  }

  const date = new Date(`${value}T00:00:00Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return {
    day: String(date.getUTCDate()).padStart(2, "0"),
    month: MONTHS[date.getUTCMonth()],
    year: date.getUTCFullYear(),
  };
}

function formatPreviewDate(value) {
  const date = parseDate(value);

  if (!date) {
    return "Não informada";
  }

  const month = String(
    MONTHS.indexOf(date.month) + 1
  ).padStart(2, "0");

  return `${date.day}/${month}/${date.year}`;
}

function isValidAmount(value) {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0
  );
}

function formatAmount(value) {
  return isValidAmount(value)
    ? formatCurrency(value)
    : "—";
}

function formatTerm(term) {
  if (
    !Number.isInteger(term) ||
    term < 0
  ) {
    return "Prazo não definido";
  }

  if (term === 0) {
    return "No mesmo dia";
  }

  return `${term} ${term === 1 ? "dia" : "dias"}`;
}

// ============================================
// DECORAÇÃO VISUAL
// ============================================

function CollectDecoration() {
  return (
    <div
      className="collect-preview-decoration"
      aria-hidden="true"
    >
      <span />
      <span />
      <span />

      <svg
        viewBox="0 0 400 240"
        preserveAspectRatio="none"
      >
        <path d="M-30 240 Q160 90 430 20" />
        <path d="M-30 270 Q180 120 430 50" />
      </svg>
    </div>
  );
}

// ============================================
// CABEÇALHO DO CARTÃO
// ============================================

function CollectPreviewHeader({ editing }) {
  return (
    <header className="collect-preview-header">

      <span className="collect-preview-brand">
        finity.
      </span>

      <div className="collect-preview-identity">

        <span className="collect-preview-product">
          Collect
        </span>

        {editing && (
          <span className="collect-preview-mode">
            Edição
          </span>
        )}

      </div>

    </header>
  );
}

// ============================================
// VALOR PRINCIPAL
// ============================================

function CollectPreviewAmount({
  amount,
  description,
  editing,
}) {
  return (
    <div className="collect-preview-amount-section">

      <div className="collect-preview-amount-label">

        <ArrowDownLeft size={16} />

        <span>
          {editing
            ? "Valor original da receita"
            : "Receita prevista"}
        </span>

      </div>

      <strong className="collect-preview-amount">
        {formatAmount(amount)}
      </strong>

      <p className="collect-preview-description">
        {description || "Descrição da sua receita"}
      </p>

    </div>
  );
}

// ============================================
// PREVISÃO DE RECEBIMENTO
// ============================================

function CollectDueDate({
  issueDate,
  dueDate,
  term,
}) {
  const date = parseDate(dueDate);

  return (
    <section className="collect-preview-date-card">

      <div className="collect-preview-date-heading">

        <span>
          Previsão de entrada
        </span>

        <CalendarDays size={18} />

      </div>

      <div className="collect-preview-date-content">

        <div className="collect-preview-date-value">

          {date ? (
            <>
              <strong>
                {date.day} {date.month}
              </strong>

              <small>{date.year}</small>
            </>
          ) : (
            <>
              <strong className="collect-preview-date-empty">
                A definir
              </strong>

              <small>
                Selecione o vencimento
              </small>
            </>
          )}

        </div>

        <div className="collect-preview-term">

          <Clock3 size={14} />

          <span>{formatTerm(term)}</span>

        </div>

      </div>

      <div className="collect-preview-issue-date">

        <span>Emissão</span>

        <strong>
          {formatPreviewDate(issueDate)}
        </strong>

      </div>

    </section>
  );
}

// ============================================
// CLASSIFICAÇÃO FINANCEIRA
// ============================================

function CollectPreviewDetail({
  icon: Icon,
  label,
  value,
  fallback,
}) {
  return (
    <div className="collect-preview-detail">

      <div className="collect-preview-detail-icon">
        <Icon size={17} />
      </div>

      <div className="collect-preview-detail-content">

        <dt>{label}</dt>

        <dd>
          {value || fallback}
        </dd>

      </div>

    </div>
  );
}

function CollectPreviewDetails({
  category,
  costCenter,
}) {
  return (
    <dl className="collect-preview-details">

      <CollectPreviewDetail
        icon={Layers3}
        label="Categoria"
        value={category}
        fallback="Não selecionada"
      />

      <CollectPreviewDetail
        icon={Building2}
        label="Centro de custo"
        value={costCenter}
        fallback="Não informado"
      />

    </dl>
  );
}

// ============================================
// RECEBIMENTOS EXISTENTES
// ============================================

function CollectReceiptSummary({
  received,
  remaining,
}) {
  return (
    <section
      className="collect-preview-receipts"
      aria-label="Resumo dos recebimentos"
    >

      <div className="collect-preview-receipt-item">

        <span>
          <CheckCircle2 size={15} />

          Já recebido
        </span>

        <strong>
          {formatAmount(received)}
        </strong>

      </div>

      <div className="collect-preview-receipt-item">

        <span>
          <Wallet size={15} />

          Saldo restante
        </span>

        <strong>
          {formatAmount(remaining)}
        </strong>

      </div>

    </section>
  );
}

// ============================================
// INDICADOR DE PRÉVIA
// ============================================

function CollectPreviewFooter() {
  return (
    <footer className="collect-preview-footer">

      <span
        className="collect-preview-live-dot"
        aria-hidden="true"
      />

      <span>
        Prévia atualizada em tempo real
      </span>

    </footer>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function CollectPreview({
  amount = 0,
  description = "",
  issueDate = "",
  dueDate = "",
  term = null,
  category = "",
  costCenter = "",
  editing = false,
  received = null,
  remaining = null,
}) {
  return (
    <section
      className="collect-preview-card animate-slide-up animation-delay-1"
      aria-label="Prévia da conta a receber"
    >

      <CollectDecoration />

      <div className="collect-preview-content">

        <CollectPreviewHeader
          editing={editing}
        />

        <CollectPreviewAmount
          amount={amount}
          description={description}
          editing={editing}
        />

        <CollectDueDate
          issueDate={issueDate}
          dueDate={dueDate}
          term={term}
        />

        <CollectPreviewDetails
          category={category}
          costCenter={costCenter}
        />

        {editing && (
          <CollectReceiptSummary
            received={received}
            remaining={remaining}
          />
        )}

        <CollectPreviewFooter />

      </div>

    </section>
  );
}
