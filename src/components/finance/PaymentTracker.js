
import {
  Wallet,
  CalendarClock,
  Banknote,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Ban,
  ArrowRight,
} from "lucide-react";

import {
  formatCurrency,
  formatDate,
} from "../../utils/finance";

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function formatAmount(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "—";
  }

  const amount = Number(value);

  return Number.isFinite(amount) && amount >= 0
    ? formatCurrency(amount)
    : "—";
}

function getPaymentProgress(original, paid) {
  if (
    original == null ||
    paid == null ||
    !Number.isFinite(Number(original)) ||
    !Number.isFinite(Number(paid)) ||
    Number(original) <= 0 ||
    Number(paid) < 0
  ) {
    return null;
  }

  const percentage =
    (Number(paid) / Number(original)) * 100;

  return Math.min(
    100,
    Math.max(0, percentage)
  );
}

function getPaymentState(status, financial) {
  if (status.group === "Cancelada") {
    return {
      label: "Conta cancelada",
      variant: "cancelled",
      icon: Ban,
    };
  }

  if (status.group === "Paga") {
    return {
      label: "Pagamento concluído",
      variant: "success",
      icon: CheckCircle2,
    };
  }

  if (status.group === "NaoApurado") {
    return {
      label: "Situação não confirmada",
      variant: "neutral",
      icon: AlertCircle,
    };
  }

  if (
    financial.paidAmount > 0 &&
    financial.pendingBalance > 0
  ) {
    return {
      label: "Pagamento parcial",
      variant: "partial",
      icon: Clock3,
    };
  }

  return {
    label: status.group === "Parcial"
      ? "Pagamento parcial"
      : "Aguardando pagamento",
    variant: "pending",
    icon: Clock3,
  };
}

function getDueState(daysUntilDue, status) {
  if (status.group === "Cancelada") {
    return {
      label: "Compromisso cancelado",
      variant: "neutral",
    };
  }

  if (status.group === "Paga") {
    return {
      label: "Compromisso quitado",
      variant: "success",
    };
  }

  if (daysUntilDue == null) {
    return {
      label: "Prazo não informado",
      variant: "neutral",
    };
  }

  if (daysUntilDue < 0) {
    const days = Math.abs(daysUntilDue);

    return {
      label: `Vencida há ${days} ${
        days === 1 ? "dia" : "dias"
      }`,
      variant: "overdue",
    };
  }

  if (daysUntilDue === 0) {
    return {
      label: "Vence hoje",
      variant: "warning",
    };
  }

  if (daysUntilDue === 1) {
    return {
      label: "Vence amanhã",
      variant: "warning",
    };
  }

  return {
    label: `Vence em ${daysUntilDue} dias`,
    variant:
      daysUntilDue <= 7
        ? "warning"
        : "neutral",
  };
}

// ============================================
// DECORAÇÃO VISUAL
// ============================================

function TrackerDecoration() {
  return (
    <div
      className="track-decoration"
      aria-hidden="true"
    >
      <span className="track-ring track-ring-one" />
      <span className="track-ring track-ring-two" />

      <svg
        viewBox="0 0 320 280"
        fill="none"
      >
        <path
          d="M180 -30C100 80 180 220 350 240"
          stroke="currentColor"
          strokeWidth="1.5"
        />

        <path
          d="M240 -30C150 90 230 210 350 180"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}

// ============================================
// IDENTIDADE DO CARTÃO
// ============================================

function TrackerHeader() {
  return (
    <header className="track-card-header">
      <span className="track-brand">
        finity.
      </span>

      <span className="track-brand-label">
        TRACK
      </span>
    </header>
  );
}

// ============================================
// STATUS DO PAGAMENTO
// ============================================

function TrackerStatus({ state }) {
  const Icon = state.icon;

  return (
    <span
      className={`track-status ${state.variant}`}
    >
      <Icon size={14} />

      {state.label}
    </span>
  );
}

// ============================================
// SALDO PENDENTE
// ============================================

function TrackerBalance({
  financial,
  paymentState,
}) {
  return (
    <div className="track-balance">
      <span className="track-balance-label">
        <Wallet size={17} />

        Saldo pendente
      </span>

      <strong
        className="track-balance-value"
        key={financial.pendingBalance}
      >
        {formatAmount(
          financial.pendingBalance
        )}
      </strong>

      <TrackerStatus state={paymentState} />
    </div>
  );
}

// ============================================
// VENCIMENTO
// ============================================

function TrackerDueDate({
  date,
  dueState,
}) {
  return (
    <div
      className={`track-due-card ${dueState.variant}`}
    >
      <div className="track-due-icon">
        <CalendarClock size={22} />
      </div>

      <div className="track-due-content">
        <span className="track-due-label">
          Data de vencimento
        </span>

        <strong className="track-due-date">
          {date
            ? formatDate(date)
            : "Não informada"}
        </strong>

        <span className="track-due-description">
          {dueState.label}
        </span>
      </div>
    </div>
  );
}

// ============================================
// PROGRESSO FINANCEIRO
// ============================================

function TrackerProgress({
  financial,
  progress,
}) {
  const hasProgress = progress !== null;

  const isComplete =
    hasProgress && progress >= 100;

  const displayPercentage = hasProgress
    ? new Intl.NumberFormat("pt-BR", {
        maximumFractionDigits: 1,
      }).format(progress)
    : null;

  return (
    <div
      className={`track-progress ${
        isComplete ? "is-complete" : ""
      }`}
    >
      <div className="track-progress-heading">
        <span>
          Progresso de pagamento
        </span>

        <strong>
          {hasProgress
            ? `${displayPercentage}%`
            : "—"}
        </strong>
      </div>

      {hasProgress ? (
        <div
          className="track-progress-bar"
          role="progressbar"
          aria-label="Percentual pago da conta"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-valuetext={`${displayPercentage}% pago`}
        >
          <div
            className="track-progress-fill"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>
      ) : (
        <p className="track-progress-unavailable">
          Progresso financeiro indisponível.
        </p>
      )}

      <div className="track-progress-values">
        <div className="track-progress-item">
          <span>Valor pago</span>

          <strong>
            {formatAmount(
              financial.paidAmount
            )}
          </strong>
        </div>

        <div className="track-progress-item original">
          <span>Valor original</span>

          <strong>
            {formatAmount(
              financial.originalAmount
            )}
          </strong>
        </div>
      </div>
    </div>
  );
}

// ============================================
// AÇÃO PRINCIPAL
// ============================================

function TrackerAction({
  availability,
  onRegisterPayment,
}) {
  return (
    <div className="track-action">
      <div className="track-action-information">
        <div className="track-action-icon">
          <Banknote size={22} />
        </div>

        <div>
          <strong>
            Gerencie seu compromisso
          </strong>

          <p>
            {availability.enabled
              ? "Registre pagamentos totais ou parciais."
              : availability.reason}
          </p>
        </div>
      </div>

      <button
        type="button"
        className="track-payment-button"
        disabled={!availability.enabled}
        title={availability.reason}
        onClick={onRegisterPayment}
      >
        <Banknote size={17} />

        Registrar pagamento

        <ArrowRight
          className="track-button-arrow"
          size={16}
        />
      </button>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function PaymentTracker({
  account,
  financial,
  status,
  daysUntilDue,
  paymentAvailability,
  onRegisterPayment,
}) {
  if (!account || !financial || !status) {
    return null;
  }

  const paymentState = getPaymentState(
    status,
    financial
  );

  const dueState = getDueState(
    daysUntilDue,
    status
  );

  const progress = getPaymentProgress(
    financial.originalAmount,
    financial.paidAmount
  );

  const availability = paymentAvailability ?? {
    enabled: false,
    reason: "Pagamento indisponível",
  };

  const cancelled =
    status.group === "Cancelada";

  const hasMissingInformation =
    financial.originalAmount == null ||
    financial.paidAmount == null ||
    financial.pendingBalance == null;

  return (
    <section
      className={`track-card animate-slide-up ${
        cancelled ? "is-cancelled" : ""
      }`}
      aria-label="Acompanhamento financeiro da conta"
    >
      <div className="track-card-main">
        <TrackerDecoration />

        <div className="track-card-content">
          <TrackerHeader />

          <div className="track-overview">
            <TrackerBalance
              financial={financial}
              paymentState={paymentState}
            />

            <TrackerDueDate
              date={account.dataVencimento}
              dueState={dueState}
            />
          </div>

          <TrackerProgress
            financial={financial}
            progress={progress}
          />

          {hasMissingInformation && (
            <div
              className="track-information-notice"
              role="status"
            >
              <AlertCircle size={16} />

              Algumas informações financeiras
              não estão disponíveis.
            </div>
          )}
        </div>
      </div>

      <TrackerAction
        availability={availability}
        onRegisterPayment={onRegisterPayment}
      />
    </section>
  );
}
