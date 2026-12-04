
import {
  ArrowDownLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Banknote,
  Ban,
  Info,
  Plus,
} from "lucide-react";

import {
  formatCurrency,
  formatDate,
} from "../../utils/finance";

import "../../styles/receivable-details.css";

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function formatAmount(value) {
  if (value === null || value === undefined) {
    return "—";
  }

  return formatCurrency(value);
}

function getProgress(original, received) {
  if (
    !Number.isFinite(original) ||
    !Number.isFinite(received) ||
    original <= 0 ||
    received < 0
  ) {
    return null;
  }

  return Math.min(
    100,
    Math.max(0, (received / original) * 100)
  );
}

function getDueInformation(value, status, balance) {
  if (status.group === "Cancelada") {
    return {
      label: "Conta cancelada",
      variant: "cancelled",
    };
  }

  if (status.group === "Recebida" || balance === 0) {
    return {
      label: "Recebimento concluído",
      variant: "complete",
    };
  }

  const dateKey = String(value ?? "")
    .match(/^\d{4}-\d{2}-\d{2}/)?.[0];

  if (!dateKey) {
    return {
      label: "Prazo indisponível",
      variant: "neutral",
    };
  }

  const due = new Date(`${dateKey}T00:00:00Z`);

  if (
    Number.isNaN(due.getTime()) ||
    due.toISOString().slice(0, 10) !== dateKey
  ) {
    return {
      label: "Prazo indisponível",
      variant: "neutral",
    };
  }

  const today = new Date();

  const currentDate = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const days = Math.round(
    (due.getTime() - currentDate) / 86400000
  );

  if (days < 0) {
    const overdue = Math.abs(days);

    return {
      label: `Vencida há ${overdue} ${
        overdue === 1 ? "dia" : "dias"
      }`,
      variant: "overdue",
    };
  }

  if (days === 0) {
    return {
      label: "Vence hoje",
      variant: "warning",
    };
  }

  if (days === 1) {
    return {
      label: "Vence amanhã",
      variant: "warning",
    };
  }

  return {
    label: `Faltam ${days} dias`,
    variant: days <= 7 ? "warning" : "normal",
  };
}

// ============================================
// DECORAÇÃO VISUAL
// ============================================

function ReceiveDecoration() {
  return (
    <div
      className="receive-decoration"
      aria-hidden="true"
    >
      <span />
      <span />
      <span />

      <svg
        viewBox="0 0 800 300"
        preserveAspectRatio="none"
      >
        <path
          d="M-80 340 C180 80 420 300 880 -40"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />

        <path
          d="M-80 390 C220 120 460 340 900 10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
}

// ============================================
// IDENTIDADE DO CARTÃO
// ============================================

function ReceiveBrand() {
  return (
    <div className="receive-brand">
      <strong>finity.</strong>

      <span>RECEIVE</span>
    </div>
  );
}

// ============================================
// STATUS DO RECEBIMENTO
// ============================================

function ReceiveStatus({ status }) {
  const Icon = status.icon || Info;

  const label =
    status.group === "Parcial"
      ? "Parcialmente recebida"
      : status.label;

  return (
    <span
      className={`receive-status ${status.className}`}
    >
      <Icon size={15} />

      {label}
    </span>
  );
}

// ============================================
// SALDO PENDENTE
// ============================================

function ReceiveBalance({ financial, status }) {
  return (
    <div className="receive-balance">
      <div className="receive-balance-label">
        <span className="receive-balance-icon">
          <ArrowDownLeft size={22} />
        </span>

        <span>Saldo a receber</span>
      </div>

      <strong className="receive-balance-value">
        {formatAmount(financial.pendingBalance)}
      </strong>

      <ReceiveStatus status={status} />
    </div>
  );
}

// ============================================
// PREVISÃO DE ENTRADA
// ============================================

function ReceiveDueDate({
  account,
  financial,
  status,
}) {
  const due = getDueInformation(
    account.dataVencimento,
    status,
    financial.pendingBalance
  );

  return (
    <div className="receive-due-card">
      <div className="receive-due-header">
        <span>Previsão de entrada</span>

        <CalendarDays size={20} />
      </div>

      <strong className="receive-due-value">
        {formatDate(account.dataVencimento)}
      </strong>

      <span
        className={`receive-due-status ${due.variant}`}
      >
        <Clock3 size={14} />

        {due.label}
      </span>

      <div className="receive-due-issue">
        <span>Data de emissão</span>

        <strong>
          {formatDate(account.dataEmissao)}
        </strong>
      </div>
    </div>
  );
}

// ============================================
// PROGRESSO FINANCEIRO
// ============================================

function ReceiveProgress({ financial }) {
  const progress = getProgress(
    financial.originalAmount,
    financial.receivedAmount
  );

  const formattedProgress =
    progress === null
      ? "—"
      : `${progress.toLocaleString("pt-BR", {
          maximumFractionDigits: 1,
        })}%`;

  return (
    <div className="receive-progress">
      <div className="receive-progress-heading">
        <span>Progresso do recebimento</span>

        <strong>{formattedProgress}</strong>
      </div>

      {progress !== null ? (
        <div
          className="receive-progress-track"
          role="progressbar"
          aria-label="Progresso do recebimento"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div
            className="receive-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
      ) : (
        <span className="receive-progress-unavailable">
          Progresso indisponível
        </span>
      )}

      <div className="receive-progress-values">
        <div>
          <span>Total recebido</span>

          <strong>
            {formatAmount(financial.receivedAmount)}
          </strong>
        </div>

        <div>
          <span>Valor original</span>

          <strong>
            {formatAmount(financial.originalAmount)}
          </strong>
        </div>
      </div>
    </div>
  );
}

// ============================================
// AÇÃO PRINCIPAL
// ============================================

function ReceiveAction({
  status,
  financial,
  availability,
  onRegisterReceipt,
}) {
  const cancelled = status.group === "Cancelada";

  const completed =
    !cancelled &&
    (
      status.group === "Recebida" ||
      financial.pendingBalance === 0
    );

  const Icon = cancelled
    ? Ban
    : completed
      ? CheckCircle2
      : Banknote;

  const title = cancelled
    ? "Esta conta foi cancelada"
    : completed
      ? "Recebimento concluído!"
      : "Acompanhe sua receita";

  const description = cancelled
    ? "Não é possível registrar novos recebimentos."
    : completed
      ? "Não há saldo pendente nesta conta."
      : availability.allowed
        ? "Registre as entradas conforme forem recebidas."
        : availability.reason;

  return (
    <div className="receive-action">
      <div className="receive-action-information">
        <span
          className={`receive-action-icon ${
            cancelled ? "cancelled" : ""
          }`}
        >
          <Icon size={23} />
        </span>

        <div>
          <strong>{title}</strong>

          <p>{description}</p>
        </div>
      </div>

      {!cancelled && !completed && (
        <button
          type="button"
          className="receive-register-button"
          onClick={onRegisterReceipt}
          disabled={!availability.allowed}
          title={availability.reason}
        >
          <Plus size={19} />

          Registrar recebimento
        </button>
      )}
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function ReceivableOverview({
  account,
  financial,
  status,
  receiptAvailability,
  onRegisterReceipt,
}) {
  if (
    !account ||
    !financial ||
    !status ||
    !receiptAvailability
  ) {
    return null;
  }

  const cancelled = status.group === "Cancelada";

  const unavailable = Object.values(financial).some(
    (value) => value === null || value === undefined
  );

  return (
    <section
      className={`receive-overview animate-slide-up ${
        cancelled ? "is-cancelled" : ""
      }`}
      aria-label="Resumo financeiro da conta a receber"
    >
      <div className="receive-overview-content">
        <ReceiveDecoration />

        <ReceiveBrand />

        <div className="receive-overview-grid">
          <ReceiveBalance
            financial={financial}
            status={status}
          />

          <ReceiveDueDate
            account={account}
            financial={financial}
            status={status}
          />
        </div>

        <ReceiveProgress financial={financial} />

        {unavailable && (
          <div className="receive-financial-notice">
            <Info size={16} />

            Algumas informações financeiras não estão
            disponíveis.
          </div>
        )}
      </div>

      <ReceiveAction
        status={status}
        financial={financial}
        availability={receiptAvailability}
        onRegisterReceipt={onRegisterReceipt}
      />
    </section>
  );
}
