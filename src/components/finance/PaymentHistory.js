import { useMemo } from "react";

import { Link } from "react-router-dom";

import {
  Receipt,
  CheckCircle2,
  CalendarDays,
  ArrowUpRight,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Info,
} from "lucide-react";

import {
  formatCurrency,
  formatDate,
} from "../../utils/finance";

import "../../styles/forms.css";
import "../../styles/ui.css";

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function isValidId(value) {
  const id = Number(value);

  return (
    Number.isSafeInteger(id) &&
    id > 0 &&
    id <= 2147483647
  );
}

function getOptionalAmount(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const amount = Number(value);

  return Number.isFinite(amount) &&
    amount >= 0
    ? amount
    : null;
}

function formatOptionalCurrency(value) {
  const amount = getOptionalAmount(value);

  return amount === null
    ? "—"
    : formatCurrency(amount);
}

function getDateTimestamp(value) {
  if (!value) return 0;

  const timestamp = Date.parse(value);

  return Number.isFinite(timestamp)
    ? timestamp
    : 0;
}

function formatPaymentId(value) {
  return String(value).padStart(5, "0");
}

function sortPayments(payments) {
  if (!Array.isArray(payments)) {
    return [];
  }

  return payments
    .filter(
      (payment) =>
        payment &&
        isValidId(payment.id)
    )
    .sort((first, second) => {
      const dateDifference =
        getDateTimestamp(
          second.dataPagamento
        ) -
        getDateTimestamp(
          first.dataPagamento
        );

      if (dateDifference !== 0) {
        return dateDifference;
      }

      return (
        Number(second.id) -
        Number(first.id)
      );
    });
}

// ============================================
// COMPONENTE: CABEÇALHO
// ============================================

function PaymentHistoryHeading({
  count,
  available,
}) {
  return (
    <div className="payment-history-heading">
      <div>
        <h2>
          <Receipt size={18} />
          Histórico de pagamentos
        </h2>

        <p className="form-hint">
          Consulte os pagamentos vinculados
          a esta conta.
        </p>
      </div>

      {available && (
        <span className="payment-history-count">
          {count}{" "}
          {count === 1
            ? "pagamento"
            : "pagamentos"}
        </span>
      )}
    </div>
  );
}

// ============================================
// COMPONENTE: RESUMO FINANCEIRO
// ============================================

function PaymentHistorySummary({
  totalPaid,
  pendingBalance,
}) {
  return (
    <div className="payment-history-summary">
      <div className="payment-history-metric paid">
        <span>Total pago</span>

        <strong>
          {formatOptionalCurrency(totalPaid)}
        </strong>

        <small>
          Pagamentos registrados
        </small>
      </div>

      <div className="payment-history-metric pending">
        <span>Saldo restante</span>

        <strong>
          {formatOptionalCurrency(
            pendingBalance
          )}
        </strong>

        <small>
          Valor pendente da conta
        </small>
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE: REGISTRO DE PAGAMENTO
// ============================================

function PaymentHistoryItem({
  payment,
}) {
  const hasMovement = isValidId(
    payment.idMovimentacao
  );

  return (
    <article className="payment-history-item">
      <div className="payment-history-icon">
        <CheckCircle2 size={22} />
      </div>

      <div className="payment-history-information">
        <strong>
          Pagamento #
          {formatPaymentId(payment.id)}
        </strong>

        <div className="payment-history-date">
          <CalendarDays size={13} />

          <span>
            {formatDate(
              payment.dataPagamento
            )}
          </span>
        </div>

        <span className="payment-history-status">
          Registrado
        </span>
      </div>

      <div className="payment-history-details">
        <strong className="payment-history-amount">
          {formatOptionalCurrency(
            payment.valorPago
          )}
        </strong>

        {hasMovement ? (
          <Link
            className="payment-history-link"
            to={`/movimentacoes/${payment.idMovimentacao}`}
            aria-label={`Consultar movimentação do pagamento ${payment.id}`}
          >
            Ver movimentação

            <ArrowUpRight size={13} />
          </Link>
        ) : (
          <small className="payment-history-unlinked">
            Movimentação indisponível
          </small>
        )}
      </div>
    </article>
  );
}

// ============================================
// COMPONENTE: LISTA DE PAGAMENTOS
// ============================================

function PaymentHistoryList({
  payments,
}) {
  return (
    <div className="payment-history-list">
      {payments.map((payment) => (
        <PaymentHistoryItem
          key={payment.id}
          payment={payment}
        />
      ))}
    </div>
  );
}

// ============================================
// COMPONENTE: CARREGAMENTO
// ============================================

function PaymentHistoryLoading() {
  return (
    <div
      className="payment-history-loading"
      role="status"
      aria-live="polite"
    >
      <LoaderCircle
        size={24}
        className="finity-spin"
      />

      <strong>
        Carregando pagamentos...
      </strong>

      <small>
        Aguarde enquanto consultamos
        os registros.
      </small>
    </div>
  );
}

// ============================================
// COMPONENTE: ERRO
// ============================================

function PaymentHistoryError({
  error,
  onRetry,
}) {
  const message =
    typeof error === "string"
      ? error
      : error?.message ||
        "Não foi possível carregar os pagamentos.";

  return (
    <div
      className="payment-history-error"
      role="alert"
    >
      <div className="payment-history-error-icon">
        <AlertCircle size={26} />
      </div>

      <strong>
        Erro ao carregar pagamentos
      </strong>

      <p>{message}</p>

      {typeof onRetry === "function" && (
        <button
          type="button"
          className="finity-btn finity-btn-secondary"
          onClick={onRetry}
        >
          <RefreshCw size={15} />

          Tentar novamente
        </button>
      )}
    </div>
  );
}

// ============================================
// COMPONENTE: ESTADO VAZIO
// ============================================

function PaymentHistoryEmpty({
  onRegisterPayment,
  canRegisterPayment,
}) {
  return (
    <div className="finity-empty-state payment-history-empty">
      <div className="finity-empty-icon">
        <Receipt size={28} />
      </div>

      <h3>
        Nenhum pagamento registrado
      </h3>

      <p>
        Os pagamentos realizados para
        esta conta serão exibidos aqui.
      </p>

      {canRegisterPayment &&
        typeof onRegisterPayment === "function" && (
          <button
            type="button"
            className="finity-btn finity-btn-primary"
            onClick={onRegisterPayment}
          >
            <Receipt size={15} />

            Registrar pagamento
          </button>
        )}
    </div>
  );
}

// ============================================
// COMPONENTE: INTEGRAÇÃO INDISPONÍVEL
// ============================================

function PaymentHistoryUnavailable() {
  return (
    <div className="finity-empty-state payment-history-empty">
      <div className="finity-empty-icon">
        <Receipt size={28} />
      </div>

      <h3>
        Histórico indisponível
      </h3>

      <p>
        Os registros serão disponibilizados
        após a integração dos pagamentos
        com a API.
      </p>
    </div>
  );
}

// ============================================
// COMPONENTE: AVISO DE DEMONSTRAÇÃO
// ============================================

function PaymentHistoryDemoNotice() {
  return (
    <div
      className="payment-history-demo-notice"
      role="status"
    >
      <Info size={16} />

      <span>
        Modo de demonstração.
        Os pagamentos exibidos são fictícios
        e não representam registros financeiros
        reais.
      </span>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function PaymentHistory({
  payments = null,
  totalPaid = null,
  pendingBalance = null,
  loading = false,
  error = null,
  onRetry,
  onRegisterPayment,
  canRegisterPayment = false,
  demo = false,
}) {
  // ==========================================
  // ORGANIZAÇÃO DOS PAGAMENTOS
  // ==========================================

  const sortedPayments = useMemo(
    () => sortPayments(payments),
    [payments]
  );

  // ==========================================
  // CONTROLE DOS ESTADOS
  // ==========================================

  const available =
    Array.isArray(payments);

  const showContent =
    available &&
    !loading &&
    !error;

  const hasPayments =
    sortedPayments.length > 0;

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section
      className="form-card payable-payment-history payment-history"
      aria-busy={loading}
    >
      <PaymentHistoryHeading
        count={sortedPayments.length}
        available={showContent}
      />

      {/* AVISO DE DEMONSTRAÇÃO */}

      {demo && (
        <PaymentHistoryDemoNotice />
      )}

      {/* CARREGAMENTO */}

      {loading && (
        <PaymentHistoryLoading />
      )}

      {/* ERRO */}

      {!loading && error && (
        <PaymentHistoryError
          error={error}
          onRetry={onRetry}
        />
      )}

      {/* INTEGRAÇÃO INDISPONÍVEL */}

      {!loading &&
        !error &&
        !available && (
          <PaymentHistoryUnavailable />
        )}

      {/* RESUMO FINANCEIRO */}

      {showContent && (
        <PaymentHistorySummary
          totalPaid={totalPaid}
          pendingBalance={pendingBalance}
        />
      )}

      {/* LISTA DE PAGAMENTOS */}

      {showContent && hasPayments && (
        <PaymentHistoryList
          payments={sortedPayments}
        />
      )}

      {/* ESTADO VAZIO */}

      {showContent && !hasPayments && (
        <PaymentHistoryEmpty
          onRegisterPayment={
            onRegisterPayment
          }
          canRegisterPayment={
            canRegisterPayment
          }
        />
      )}
    </section>
  );
}