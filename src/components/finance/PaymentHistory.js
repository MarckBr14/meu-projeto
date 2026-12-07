
import { useMemo } from "react";

import { Link } from "react-router-dom";

import {
  Receipt,
  Check,
  CalendarDays,
  ArrowUpRight,
  AlertCircle,
  RefreshCw,
  Info,
  ShieldCheck,
  ArrowDownWideNarrow,
  Plus,
  UserRound,
} from "lucide-react";

import Skeleton from "../ui/Skeleton";

import {
  formatCurrency,
  formatDate,
} from "../../utils/finance";

import "../../styles/payment-history.css";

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
  if (!value) {
    return 0;
  }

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
// IDENTIFICAÇÃO DO RESPONSÁVEL
// ============================================

function getPaymentUserName(payment) {
  const name = payment?.nomeUsuario;

  if (
    typeof name === "string" &&
    name.trim()
  ) {
    return name.trim();
  }

  return null;
}

// ============================================
// CABEÇALHO
// ============================================

function PaymentHistoryHeading({
  count,
  available,
}) {
  return (
    <header className="track-history-heading">
      <div className="track-history-heading-main">
        <div className="track-history-heading-icon">
          <Receipt size={21} />
        </div>

        <div className="track-history-heading-text">
          <h2>
            Histórico de pagamentos
          </h2>

          <p>
            Acompanhe os registros deste
            compromisso financeiro.
          </p>
        </div>
      </div>

      {available && (
        <span className="track-history-count">
          {count}{" "}
          {count === 1
            ? "registro"
            : "registros"}
        </span>
      )}
    </header>
  );
}

// ============================================
// RESUMO FINANCEIRO OPCIONAL
// ============================================

function PaymentHistorySummary({
  totalPaid,
  pendingBalance,
}) {
  return (
    <div className="track-history-summary">
      <div className="track-history-summary-item paid">
        <span>Total pago</span>

        <strong>
          {formatOptionalCurrency(totalPaid)}
        </strong>
      </div>

      <div className="track-history-summary-item pending">
        <span>Saldo pendente</span>

        <strong>
          {formatOptionalCurrency(
            pendingBalance
          )}
        </strong>
      </div>
    </div>
  );
}

// ============================================
// IDENTIFICAÇÃO DO PAGAMENTO
// ============================================

function PaymentMetadata({ payment }) {
  const userName =
    getPaymentUserName(payment);

  return (
    <div className="track-history-metadata">
      <div className="track-history-meta-item">
        <CalendarDays
          size={14}
          aria-hidden="true"
        />

        <span>
          {getDateTimestamp(
            payment.dataPagamento
          )
            ? formatDate(
                payment.dataPagamento
              )
            : "Data não informada"}
        </span>
      </div>

      {userName && (
        <div className="track-history-meta-item">
          <UserRound
            size={14}
            aria-hidden="true"
          />

          <span>{userName}</span>
        </div>
      )}
    </div>
  );
}

// ============================================
// LINK DA MOVIMENTAÇÃO
// ============================================

function PaymentMovementLink({
  payment,
}) {
  const hasMovement = isValidId(
    payment.idMovimentacao
  );

  if (!hasMovement) {
    return (
      <span className="track-history-unlinked">
        Movimentação indisponível
      </span>
    );
  }

  return (
    <Link
      className="track-history-movement-link"
      to={`/movimentacoes/${payment.idMovimentacao}`}
      aria-label={`Consultar movimentação do pagamento ${payment.id}`}
    >
      Ver movimentação

      <ArrowUpRight size={14} />
    </Link>
  );
}

// ============================================
// REGISTRO INDIVIDUAL
// ============================================

function PaymentHistoryItem({
  payment,
  index,
}) {
  return (
    <li
      className="track-history-entry animate-slide-up"
      style={{
        "--animation-delay": `${
          Math.min(index, 5) * 60
        }ms`,
      }}
    >
      <div
        className="track-history-marker"
        aria-hidden="true"
      >
        <Check size={18} />
      </div>

      <article className="track-history-entry-card">
        <div className="track-history-entry-main">
          <div className="track-history-entry-info">
            <h3>
              Pagamento #
              {formatPaymentId(payment.id)}
            </h3>

            <PaymentMetadata
              payment={payment}
            />
          </div>

          <div className="track-history-entry-value">
            <strong>
              {formatOptionalCurrency(
                payment.valorPago
              )}
            </strong>

            <span className="track-history-entry-status">
              <span aria-hidden="true" />

              Registrado
            </span>
          </div>
        </div>

        <div className="track-history-entry-footer">
          <span>
            Registro financeiro
          </span>

          <PaymentMovementLink
            payment={payment}
          />
        </div>
      </article>
    </li>
  );
}

// ============================================
// TIMELINE DE PAGAMENTOS
// ============================================

function PaymentHistoryList({
  payments,
}) {
  return (
    <div className="track-history-list-container">
      <div className="track-history-list-heading">
        <span>
          Mais recentes primeiro
        </span>

        <ArrowDownWideNarrow
          size={16}
          aria-hidden="true"
        />
      </div>

      <ol
        className="track-history-list"
        aria-label="Pagamentos registrados"
      >
        {payments.map((payment, index) => (
          <PaymentHistoryItem
            key={payment.id}
            payment={payment}
            index={index}
          />
        ))}
      </ol>
    </div>
  );
}

// ============================================
// SKELETON
// ============================================

function PaymentHistoryLoading() {
  return (
    <div
      className="track-history-loading"
      role="status"
      aria-label="Carregando pagamentos"
    >
      {[0, 1, 2].map((item) => (
        <div
          className="track-history-skeleton-row"
          key={item}
        >
          <Skeleton
            variant="circular"
            width="36px"
            height="36px"
          />

          <div className="track-history-skeleton-card">
            <div className="track-history-skeleton-main">
              <div>
                <Skeleton
                  width="140px"
                  height="14px"
                />

                <Skeleton
                  width="100px"
                  height="11px"
                />
              </div>

              <div>
                <Skeleton
                  width="90px"
                  height="20px"
                />

                <Skeleton
                  width="65px"
                  height="11px"
                />
              </div>
            </div>

            <div className="track-history-skeleton-footer">
              <Skeleton
                width="100px"
                height="10px"
              />

              <Skeleton
                width="110px"
                height="10px"
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================
// ESTADOS DA INTERFACE
// ============================================

function HistoryState({
  icon: Icon,
  title,
  description,
  variant = "neutral",
  children,
}) {
  return (
    <div
      className={`track-history-state ${variant}`}
      role={
        variant === "error"
          ? "alert"
          : undefined
      }
    >
      <div className="track-history-state-icon">
        <Icon size={28} />
      </div>

      <h3>{title}</h3>

      <p>{description}</p>

      {children}
    </div>
  );
}

// ============================================
// ERRO DE CARREGAMENTO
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
    <HistoryState
      icon={AlertCircle}
      title="Não foi possível carregar o histórico"
      description={message}
      variant="error"
    >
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
    </HistoryState>
  );
}

// ============================================
// HISTÓRICO VAZIO
// ============================================

function PaymentHistoryEmpty({
  onRegisterPayment,
  canRegisterPayment,
}) {
  return (
    <HistoryState
      icon={Receipt}
      title="Nenhum pagamento registrado"
      description="Os pagamentos realizados para esta conta serão exibidos aqui, permitindo acompanhar toda a evolução do compromisso."
    >
      {canRegisterPayment &&
        typeof onRegisterPayment === "function" && (
          <button
            type="button"
            className="finity-btn finity-btn-primary"
            onClick={onRegisterPayment}
          >
            <Plus size={16} />

            Registrar pagamento
          </button>
        )}
    </HistoryState>
  );
}

// ============================================
// HISTÓRICO INDISPONÍVEL
// ============================================

function PaymentHistoryUnavailable() {
  return (
    <HistoryState
      icon={Info}
      title="Histórico indisponível"
      description="Não foi possível consultar os registros de pagamento desta conta no momento."
    />
  );
}

// ============================================
// AVISO DE DEMONSTRAÇÃO
// ============================================

function PaymentHistoryDemoNotice() {
  return (
    <div
      className="track-history-demo-notice"
      role="status"
    >
      <Info size={17} />

      <span>
        Modo de demonstração. Os pagamentos
        exibidos são fictícios e não
        representam registros financeiros reais.
      </span>
    </div>
  );
}

// ============================================
// RODAPÉ
// ============================================

function PaymentHistoryFooter() {
  return (
    <footer className="track-history-bottom">
      <ShieldCheck
        size={16}
        aria-hidden="true"
      />

      <span>
        Pagamentos vinculados a este
        compromisso financeiro.
      </span>
    </footer>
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
  showSummary = false,
}) {
  // ==========================================
  // ORGANIZAÇÃO DOS REGISTROS
  // ==========================================

  const sortedPayments = useMemo(
    () => sortPayments(payments),
    [payments]
  );

  // ==========================================
  // ESTADOS DA INTERFACE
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
      className="track-payment-history animate-slide-up"
      aria-label="Histórico de pagamentos"
      aria-busy={loading}
    >
      <PaymentHistoryHeading
        count={sortedPayments.length}
        available={showContent}
      />

      {demo && (
        <PaymentHistoryDemoNotice />
      )}

      {loading && (
        <PaymentHistoryLoading />
      )}

      {!loading && error && (
        <PaymentHistoryError
          error={error}
          onRetry={onRetry}
        />
      )}

      {!loading &&
        !error &&
        !available && (
          <PaymentHistoryUnavailable />
        )}

      {showContent && showSummary && (
        <PaymentHistorySummary
          totalPaid={totalPaid}
          pendingBalance={pendingBalance}
        />
      )}

      {showContent && hasPayments && (
        <>
          <PaymentHistoryList
            payments={sortedPayments}
          />

          <PaymentHistoryFooter />
        </>
      )}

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
