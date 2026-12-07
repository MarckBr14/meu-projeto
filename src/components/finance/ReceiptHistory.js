
import { useMemo } from "react";
import { Link } from "react-router-dom";

import {
  Receipt,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  RefreshCw,
  Banknote,
  Info,
} from "lucide-react";

import Skeleton from "../ui/Skeleton";

import {
  formatCurrency,
  formatDate,
} from "../../utils/finance";

import "../../styles/receipt-history.css";

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function getAmount(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const amount = Number(value);

  return Number.isFinite(amount) && amount >= 0
    ? amount
    : null;
}

function formatAmount(value) {
  const amount = getAmount(value);

  return amount === null
    ? "—"
    : formatCurrency(amount);
}

function isValidId(value) {
  const id = Number(value);

  return (
    Number.isSafeInteger(id) &&
    id > 0 &&
    id <= 2147483647
  );
}

function formatReceiptCode(id) {
  return `#${String(id).padStart(5, "0")}`;
}

function getProgress(financial) {
  const original = getAmount(
    financial?.originalAmount
  );

  const received = getAmount(
    financial?.receivedAmount
  );

  if (
    original === null ||
    original <= 0 ||
    received === null ||
    received > original
  ) {
    return null;
  }

  return (received / original) * 100;
}

function sortReceipts(receipts) {
  if (!Array.isArray(receipts)) {
    return [];
  }

  return [...receipts].sort((a, b) => {
    const dateA =
      Date.parse(a.dataRecebimento) || 0;

    const dateB =
      Date.parse(b.dataRecebimento) || 0;

    return (
      dateB - dateA ||
      Number(b.id) - Number(a.id)
    );
  });
}

// ============================================
// CABEÇALHO
// ============================================

function HistoryHeading({ count, available }) {
  return (
    <header className="receipt-history-heading">
      <div className="receipt-history-heading-icon">
        <Receipt size={22} />
      </div>

      <div className="receipt-history-heading-text">
        <h2>Histórico de recebimentos</h2>

        <p>
          Acompanhe as entradas vinculadas a esta conta.
        </p>
      </div>

      {available && (
        <span className="receipt-history-count">
          {count} {count === 1 ? "registro" : "registros"}
        </span>
      )}
    </header>
  );
}

// ============================================
// RESUMO FINANCEIRO
// ============================================

function HistorySummary({ financial }) {
  if (!financial) {
    return null;
  }

  const progress = getProgress(financial);

  const formattedProgress =
    progress === null
      ? null
      : progress.toLocaleString("pt-BR", {
          maximumFractionDigits: 1,
        });

  return (
    <div className="receipt-history-summary">
      <div className="receipt-history-summary-grid">
        <div className="receipt-history-metric received">
          <span>Total recebido</span>

          <strong>
            {formatAmount(financial.receivedAmount)}
          </strong>
        </div>

        <div className="receipt-history-metric pending">
          <span>Saldo pendente</span>

          <strong>
            {formatAmount(financial.pendingBalance)}
          </strong>
        </div>
      </div>

      {progress !== null && (
        <div className="receipt-history-progress">
          <div
            className="receipt-history-progress-track"
            role="progressbar"
            aria-label="Percentual recebido"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div
              className="receipt-history-progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>

          <span>
            {formattedProgress}% do valor original recebido
          </span>
        </div>
      )}
    </div>
  );
}

// ============================================
// ITEM DE RECEBIMENTO
// ============================================

function ReceiptHistoryItem({ receipt, index }) {
  const amount = getAmount(receipt.valorRecebido);

  const hasMovement = isValidId(
    receipt.idMovimentacao
  );

  return (
    <li
      className="receipt-history-item animate-slide-up"
      style={{
        "--animation-delay": `${Math.min(index, 5) * 60}ms`,
      }}
    >
      <div className="receipt-history-item-icon">
        <ArrowDownLeft size={22} />
      </div>

      <div className="receipt-history-item-content">
        <strong>
          Recebimento {formatReceiptCode(receipt.id)}
        </strong>

        <span className="receipt-history-item-date">
          <CalendarDays size={14} />

          {formatDate(receipt.dataRecebimento)}
        </span>

        <span className="receipt-history-item-status">
          <CheckCircle2 size={13} />

          Registrado
        </span>
      </div>

      <div className="receipt-history-item-value">
        <strong>
          {amount !== null && amount > 0 && "+ "}

          {formatAmount(amount)}
        </strong>

        {hasMovement && (
          <Link
            to={`/movimentacoes/${receipt.idMovimentacao}`}
            className="receipt-history-movement-link"
            aria-label={
              `Ver movimentação do recebimento ${formatReceiptCode(receipt.id)}`
            }
          >
            Ver movimentação

            <ArrowUpRight size={14} />
          </Link>
        )}
      </div>
    </li>
  );
}

// ============================================
// ESTADO VAZIO
// ============================================

function HistoryEmpty({
  canRegisterReceipt,
  onRegisterReceipt,
}) {
  return (
    <div className="receipt-history-empty">
      <div className="receipt-history-empty-icon">
        <Receipt size={32} />
      </div>

      <h3>Nenhum recebimento registrado</h3>

      <p>
        Assim que um recebimento for registrado,
        ele aparecerá neste histórico.
      </p>

      {canRegisterReceipt && (
        <button
          type="button"
          className="receipt-history-register-button"
          onClick={onRegisterReceipt}
        >
          <Banknote size={18} />

          Registrar recebimento
        </button>
      )}
    </div>
  );
}

// ============================================
// ESTADO DE ERRO
// ============================================

function HistoryError({ message, onRetry }) {
  return (
    <div
      className="receipt-history-error"
      role="alert"
    >
      <div className="receipt-history-error-icon">
        <Info size={26} />
      </div>

      <h3>Histórico indisponível</h3>

      <p>
        {message ||
          "Não foi possível consultar os recebimentos desta conta."}
      </p>

      {typeof onRetry === "function" && (
        <button
          type="button"
          className="finity-btn finity-btn-secondary"
          onClick={onRetry}
        >
          <RefreshCw size={16} />

          Tentar novamente
        </button>
      )}
    </div>
  );
}

// ============================================
// SKELETON
// ============================================

function HistorySkeleton() {
  return (
    <div
      className="receipt-history-skeleton"
      role="status"
      aria-label="Carregando recebimentos"
    >
      <Skeleton
        variant="rounded"
        height={110}
      />

      {[1, 2, 3].map((item) => (
        <div
          className="receipt-history-skeleton-row"
          key={item}
        >
          <Skeleton
            variant="rounded"
            width={44}
            height={44}
          />

          <div className="receipt-history-skeleton-content">
            <Skeleton width="65%" height={14} />

            <Skeleton width="40%" height={11} />

            <Skeleton width="30%" height={10} />
          </div>

          <Skeleton width={100} height={20} />
        </div>
      ))}
    </div>
  );
}

// ============================================
// LISTA DE RECEBIMENTOS
// ============================================

function HistoryList({ receipts }) {
  return (
    <div className="receipt-history-list-container">
      <div className="receipt-history-list-heading">
        <span>Recebimentos realizados</span>
      </div>

      <ul className="receipt-history-list">
        {receipts.map((receipt, index) => (
          <ReceiptHistoryItem
            key={receipt.id}
            receipt={receipt}
            index={index}
          />
        ))}
      </ul>

      <footer className="receipt-history-footer">
        <Info size={15} />

        <span>
          Registros ordenados do mais recente
          ao mais antigo.
        </span>
      </footer>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function ReceiptHistory({
  receipts,
  financial,
  loading = false,
  error,
  onRetry,
  onRegisterReceipt,
  canRegisterReceipt = false,
}) {
  const sortedReceipts = useMemo(
    () => sortReceipts(receipts),
    [receipts]
  );

  const availableHistory = Array.isArray(receipts);

  const hasError =
    Boolean(error) || !availableHistory;

  const count = sortedReceipts.length;

  return (
    <section
      className="receipt-history-panel"
      aria-busy={loading}
    >
      <HistoryHeading
        count={count}
        available={!loading && !hasError}
      />

      {loading ? (
        <HistorySkeleton />
      ) : hasError ? (
        <HistoryError
          message={error}
          onRetry={onRetry}
        />
      ) : (
        <>
          <HistorySummary financial={financial} />

          {count === 0 ? (
            <HistoryEmpty
              canRegisterReceipt={canRegisterReceipt}
              onRegisterReceipt={onRegisterReceipt}
            />
          ) : (
            <HistoryList receipts={sortedReceipts} />
          )}
        </>
      )}
    </section>
  );
}
