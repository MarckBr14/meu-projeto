import {
  CalendarDays,
  CalendarClock,
  Clock3,
  Tag,
  Building2,
  Wallet,
} from "lucide-react";

import { formatCurrency } from "../../utils/finance";

// ============================================
// FUNÇÕES AUXILIARES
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

  return date;
}

function getToday() {
  const now = new Date();

  return new Date(
    Date.UTC(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    )
  );
}

function differenceInDays(start, end) {
  if (!start || !end) return null;

  return Math.round(
    (end.getTime() - start.getTime()) / 86400000
  );
}

function formatShortDate(date) {
  if (!date) return "Não definida";

  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });
}

function getTermLabel(days) {
  if (days === null) return "Prazo não definido";
  if (days < 0) return "Período inválido";
  if (days === 0) return "Mesmo dia";
  if (days === 1) return "1 dia de prazo";

  return `${days} dias de prazo`;
}

function getDueInformation(date) {
  if (!date) {
    return {
      label: "Vencimento não definido",
      description: "Selecione uma data no formulário.",
      variant: "neutral",
    };
  }

  const days = differenceInDays(getToday(), date);

  const weekday = date.toLocaleDateString("pt-BR", {
    weekday: "long",
    timeZone: "UTC",
  });

  if (days < 0) {
    const overdueDays = Math.abs(days);

    return {
      label:
        overdueDays === 1
          ? "Vencimento há 1 dia"
          : `Vencimento há ${overdueDays} dias`,
      description: weekday,
      variant: "overdue",
    };
  }

  if (days === 0) {
    return {
      label: "Vence hoje",
      description: weekday,
      variant: "warning",
    };
  }

  if (days === 1) {
    return {
      label: "Vence amanhã",
      description: weekday,
      variant: "warning",
    };
  }

  return {
    label: `Vence em ${days} dias`,
    description: weekday,
    variant: days <= 7 ? "warning" : "upcoming",
  };
}

// ============================================
// DECORAÇÃO VISUAL
// ============================================

function PlannerDecoration() {
  return (
    <div
      className="planner-decoration"
      aria-hidden="true"
    >
      <span className="planner-decoration-ring ring-one" />

      <span className="planner-decoration-ring ring-two" />

      <svg
        viewBox="0 0 240 180"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <path
          d="M80 -30 C220 -10 80 100 260 140"
          stroke="currentColor"
          strokeWidth="1.5"
        />

        <path
          d="M110 -40 C250 10 120 110 280 160"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}

// ============================================
// CABEÇALHO DO CARTÃO
// ============================================

function PlannerHeader({ amount, description }) {
  const numericAmount = Number(amount);

  const validAmount =
    Number.isFinite(numericAmount) &&
    numericAmount >= 0
      ? numericAmount
      : 0;

  return (
    <header className="planner-preview-header">
      <PlannerDecoration />

      <div className="planner-preview-brand">
        <span className="planner-brand-name">
          finity.
        </span>

        <span className="planner-brand-label">
          PLANNER
        </span>
      </div>

      <div className="planner-preview-financial">
        <div className="planner-preview-label">
          <Wallet size={15} />

          <span>Compromisso financeiro</span>
        </div>

        <strong className="planner-preview-amount">
          {formatCurrency(validAmount)}
        </strong>

        <p className="planner-preview-description">
          {description?.trim() ||
            "Seu próximo compromisso"}
        </p>
      </div>
    </header>
  );
}

// ============================================
// CALENDÁRIO DE VENCIMENTO
// ============================================

function PlannerCalendar({ date }) {
  if (!date) {
    return (
      <div className="planner-calendar is-empty">
        <CalendarDays size={26} />

        <span>Sem data</span>
      </div>
    );
  }

  const month = date
    .toLocaleDateString("pt-BR", {
      month: "short",
      timeZone: "UTC",
    })
    .replace(".", "")
    .toUpperCase();

  return (
    <div
      className="planner-calendar animate-fade-in"
      key={date.toISOString()}
      aria-label={date.toLocaleDateString("pt-BR", {
        dateStyle: "long",
        timeZone: "UTC",
      })}
    >
      <span className="planner-calendar-month">
        {month}
      </span>

      <strong className="planner-calendar-day">
        {String(date.getUTCDate()).padStart(2, "0")}
      </strong>

      <span className="planner-calendar-year">
        {date.getUTCFullYear()}
      </span>
    </div>
  );
}

// ============================================
// INFORMAÇÕES DO VENCIMENTO
// ============================================

function PlannerDueDate({ date }) {
  const information = getDueInformation(date);

  return (
    <section className="planner-due-section">
      <div className="planner-section-label">
        <CalendarClock size={15} />

        <span>Vencimento previsto</span>
      </div>

      <div className="planner-due-content">
        <PlannerCalendar date={date} />

        <div
          className={`planner-due-information ${information.variant}`}
        >
          <strong>{information.label}</strong>

          <p>{information.description}</p>
        </div>
      </div>
    </section>
  );
}

// ============================================
// LINHA DO TEMPO FINANCEIRA
// ============================================

function PlannerTimeline({ issueDate, dueDate }) {
  const term = differenceInDays(
    issueDate,
    dueDate
  );

  const invalid = term !== null && term < 0;

  const complete =
    term !== null && term >= 0;

  const timelineClass = [
    "planner-timeline",
    complete ? "is-complete" : "",
    invalid ? "is-invalid" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section className={timelineClass}>
      <div className="planner-timeline-heading">
        <span>Prazo de pagamento</span>

        <span className="planner-term-label">
          <Clock3 size={13} />

          {getTermLabel(term)}
        </span>
      </div>

      <div
        className="planner-timeline-track"
        aria-hidden="true"
      >
        <span
          className={`planner-timeline-point ${
            issueDate ? "is-active" : ""
          }`}
        />

        <span className="planner-timeline-line" />

        <span
          className={`planner-timeline-point ${
            complete ? "is-active" : ""
          }`}
        />
      </div>

      <div className="planner-timeline-dates">
        <div className="planner-timeline-date">
          <small>Emissão</small>

          <strong>
            {formatShortDate(issueDate)}
          </strong>
        </div>

        <div className="planner-timeline-date">
          <small>Vencimento</small>

          <strong>
            {formatShortDate(dueDate)}
          </strong>
        </div>
      </div>
    </section>
  );
}

// ============================================
// CLASSIFICAÇÃO FINANCEIRA
// ============================================

function PlannerDetail({
  icon: Icon,
  label,
  value,
  fallback,
}) {
  return (
    <div className="planner-detail">
      <span
        className="planner-detail-icon"
        aria-hidden="true"
      >
        <Icon size={17} />
      </span>

      <div className="planner-detail-content">
        <dt>{label}</dt>

        <dd className={!value ? "is-empty" : ""}>
          {value || fallback}
        </dd>
      </div>
    </div>
  );
}

function PlannerClassification({
  category,
  costCenter,
}) {
  return (
    <section className="planner-classification">
      <div className="planner-section-label">
        <span>Classificação financeira</span>
      </div>

      <dl className="planner-details">
        <PlannerDetail
          icon={Tag}
          label="Categoria"
          value={category}
          fallback="Não selecionada"
        />

        <PlannerDetail
          icon={Building2}
          label="Centro de custo"
          value={costCenter}
          fallback="Não informado"
        />
      </dl>
    </section>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function PayablePlanner({
  amount = 0,
  description = "",
  issueDate = "",
  dueDate = "",
  category = "",
  costCenter = "",
}) {
  const parsedIssueDate = parseDate(issueDate);

  const parsedDueDate = parseDate(dueDate);

  return (
    <section
      className="planner-preview-card animate-slide-up animation-delay-1"
      aria-label="Prévia do compromisso financeiro"
    >
      <PlannerHeader
        amount={amount}
        description={description}
      />

      <div className="planner-preview-body">
        <PlannerDueDate date={parsedDueDate} />

        <PlannerTimeline
          issueDate={parsedIssueDate}
          dueDate={parsedDueDate}
        />

        <PlannerClassification
          category={category}
          costCenter={costCenter}
        />
      </div>

      <footer className="planner-preview-footer">
        <span className="planner-preview-live-dot" />

        Prévia atualizada em tempo real
      </footer>
    </section>
  );
}