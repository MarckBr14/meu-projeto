import { useMemo } from "react";
import { Link } from "react-router-dom";

import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  Undo2,
  Ban,
  Eye,
  ReceiptText,
} from "lucide-react";

import Skeleton from "./ui/Skeleton";
import ApiFeedback from "./api/ApiFeedback";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";

import {
  formatCurrency,
  formatDate,
} from "../utils/finance";

// ============================================
// CONFIGURAÇÕES
// ============================================

const MAX_TRANSACTIONS = 10;
const SKELETON_ROW_COUNT = 5;

const TABLE_COLUMNS = [
  { key: "description", label: "Movimentação" },
  { key: "category", label: "Categoria" },
  { key: "amount", label: "Valor" },
  { key: "status", label: "Status" },
  {
    key: "actions",
    label: "Ações",
    className: "recent-action-cell",
  },
];

const TRANSACTION_TYPES = {
  income: {
    icon: ArrowDownLeft,
    label: "Entrada",
    prefix: "+",
  },

  expense: {
    icon: ArrowUpRight,
    label: "Saída",
    prefix: "−",
  },
};

// ============================================
// VALIDAÇÃO DOS DADOS
// ============================================

function isValidId(value) {
  return (
    Number.isSafeInteger(value) &&
    value > 0
  );
}

function isValidDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function getTransactionType(value) {
  const type = String(value ?? "")
    .trim()
    .toUpperCase();

  if (type === "RECEITA") return "income";
  if (type === "DESPESA") return "expense";

  return null;
}

function getTransactionAmount(value) {
  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) {
    return null;
  }

  if (
    typeof value === "string" &&
    value.trim() === ""
  ) {
    return null;
  }

  const amount = Number(value);

  if (
    !Number.isFinite(amount) ||
    amount < 0 ||
    !Number.isSafeInteger(
      Math.round(amount * 100)
    )
  ) {
    return null;
  }

  return amount;
}

// ============================================
// FORMATAÇÃO DAS DESCRIÇÕES
// ============================================

function isReversal(description) {
  return /^estorno\s*:/i.test(
    String(description ?? "").trim()
  );
}

function getDisplayDescription(description) {
  return (
    String(description ?? "")
      .trim()
      .replace(
        /^(recebimento|pagamento|estorno)\s*:\s*/i,
        ""
      )
      .trim() ||
    "Movimentação sem descrição"
  );
}

// ============================================
// NORMALIZAÇÃO DA MOVIMENTAÇÃO
// ============================================

function normalizeTransaction(item) {
  if (!item || typeof item !== "object") {
    return null;
  }

  const id = Number(item.idMovimentacao);
  const type = getTransactionType(item.tipo);
  const amount = getTransactionAmount(item.valor);

  if (
    !isValidId(id) ||
    !type ||
    amount === null ||
    !isValidDate(item.dataMovimentacao) ||
    typeof item.cancelada !== "boolean"
  ) {
    return null;
  }

  return {
    id,

    description: getDisplayDescription(
      item.descricao
    ),

    originalDescription:
      String(item.descricao ?? ""),

    category:
      String(item.categoria ?? "").trim() ||
      "Sem categoria",

    costCenter:
      String(item.centroCusto ?? "").trim() ||
      "Sem centro de custo",

    date: item.dataMovimentacao,
    amount,
    type,

    cancelled: item.cancelada,

    reversal: isReversal(item.descricao),
  };
}

// ============================================
// PROCESSAMENTO DAS MOVIMENTAÇÕES
// ============================================

function buildTransactions(data) {
  const emptyResult = {
    items: [],
    error: null,
  };

  function invalidResult(message) {
    return {
      ...emptyResult,
      error: message,
    };
  }

  if (data === null || data === undefined) {
    return emptyResult;
  }

  if (!Array.isArray(data)) {
    return invalidResult(
      "Não foi possível interpretar as movimentações."
    );
  }

  const transactions = [];
  const registeredIds = new Set();

  for (const item of data) {
    const transaction = normalizeTransaction(item);

    if (!transaction) {
      return invalidResult(
        "A API retornou movimentações com informações inválidas."
      );
    }

    if (registeredIds.has(transaction.id)) {
      return invalidResult(
        "Foram identificadas movimentações duplicadas."
      );
    }

    registeredIds.add(transaction.id);
    transactions.push(transaction);
  }

  transactions.sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      b.id - a.id
  );

  return {
    items: transactions.slice(
      0,
      MAX_TRANSACTIONS
    ),
    error: null,
  };
}

// ============================================
// APRESENTAÇÃO DA MOVIMENTAÇÃO
// ============================================

function getTransactionPresentation(transaction) {
  const config =
    TRANSACTION_TYPES[transaction.type];

  return {
    ...config,

    icon: transaction.cancelled
      ? Ban
      : transaction.reversal
        ? Undo2
        : config.icon,

    variant: transaction.cancelled
      ? "cancelled"
      : transaction.type,

    status: transaction.cancelled
      ? "Cancelada"
      : "Concluída",

    statusVariant: transaction.cancelled
      ? "cancelled"
      : "completed",
  };
}

// ============================================
// CABEÇALHO DO PAINEL
// ============================================

function TransactionsHeading() {
  return (
    <header className="recent-transactions-heading">
      <div>
        <h2 className="recent-transactions-title">
          Movimentações recentes
        </h2>

        <p className="recent-transactions-subtitle">
          Acompanhe as últimas atividades financeiras.
        </p>
      </div>

      <Link
        to="/movimentacoes"
        className="recent-transactions-link"
      >
        Ver todas

        <ArrowRight
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </Link>
    </header>
  );
}

// ============================================
// DESCRIÇÃO E ÍCONE
// ============================================

function TransactionDescription({
  transaction,
  presentation,
}) {
  const Icon = presentation.icon;

  return (
    <div className="recent-transaction-description">
      <div
        className={
          `recent-transaction-icon ${presentation.variant}`
        }
      >
        <Icon
          size={18}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>

      <div className="recent-transaction-info">
        <span
          className="recent-transaction-name"
          title={transaction.originalDescription}
        >
          {transaction.description}
        </span>

        <div className="recent-transaction-meta">
          <span>
            {formatDate(transaction.date)}
          </span>

          <span
            className="recent-meta-separator"
            aria-hidden="true"
          >
            ·
          </span>

          <span>{presentation.label}</span>

          {transaction.reversal && (
            <>
              <span
                className="recent-meta-separator"
                aria-hidden="true"
              >
                ·
              </span>

              <span className="recent-reversal-label">
                Estorno
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================
// CATEGORIA
// ============================================

function TransactionCategory({ transaction }) {
  return (
    <div className="recent-transaction-category">
      <span
        className="recent-category-indicator"
        aria-hidden="true"
      />

      <span title={transaction.category}>
        {transaction.category}
      </span>
    </div>
  );
}

// ============================================
// VALOR FINANCEIRO
// ============================================

function TransactionAmount({
  transaction,
  presentation,
}) {
  return (
    <strong
      className={
        `recent-transaction-amount ${presentation.variant}`
      }
    >
      {presentation.prefix}{" "}
      {formatCurrency(transaction.amount)}
    </strong>
  );
}

// ============================================
// STATUS
// ============================================

function TransactionStatus({ presentation }) {
  return (
    <span
      className={
        `recent-transaction-status ${presentation.statusVariant}`
      }
    >
      <span
        className="recent-status-indicator"
        aria-hidden="true"
      />

      {presentation.status}
    </span>
  );
}

// ============================================
// AÇÕES
// ============================================

function TransactionActions({ transaction }) {
  return (
    <Link
      to={`/movimentacoes/${transaction.id}`}
      className="recent-transaction-action"
      title="Visualizar movimentação"
      aria-label={
        `Visualizar movimentação: ${transaction.description}`
      }
    >
      <Eye
        size={17}
        strokeWidth={1.8}
        aria-hidden="true"
      />
    </Link>
  );
}

// ============================================
// LINHA DA TABELA
// ============================================

function TransactionRow({
  transaction,
  index,
}) {
  const presentation =
    getTransactionPresentation(transaction);

  const classes = [
    "recent-transaction-row",
    "animate-fade-in",

    transaction.cancelled
      ? "recent-row-cancelled"
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <tr
      className={classes}
      style={{
        "--animation-delay": `${index * 35}ms`,
      }}
    >
      <td>
        <TransactionDescription
          transaction={transaction}
          presentation={presentation}
        />
      </td>

      <td>
        <TransactionCategory
          transaction={transaction}
        />
      </td>

      <td>
        <TransactionAmount
          transaction={transaction}
          presentation={presentation}
        />
      </td>

      <td>
        <TransactionStatus
          presentation={presentation}
        />
      </td>

      <td className="recent-action-cell">
        <TransactionActions
          transaction={transaction}
        />
      </td>
    </tr>
  );
}

// ============================================
// CABEÇALHO DA TABELA
// ============================================

function TransactionsTableHead() {
  return (
    <thead>
      <tr>
        {TABLE_COLUMNS.map((column) => (
          <th
            key={column.key}
            scope="col"
            className={column.className}
          >
            {column.label}
          </th>
        ))}
      </tr>
    </thead>
  );
}

// ============================================
// ESTRUTURA COMPARTILHADA DA TABELA
// ============================================

function TransactionsTableLayout({
  children,
  loading = false,
}) {
  return (
    <div
      className="recent-transactions-scroll"
      aria-hidden={loading ? true : undefined}
    >
      <table
        className="recent-transactions-table"
        aria-label="Movimentações financeiras recentes"
      >
        <TransactionsTableHead />

        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

// ============================================
// TABELA DE MOVIMENTAÇÕES
// ============================================

function TransactionsTable({ transactions }) {
  return (
    <TransactionsTableLayout>
      {transactions.map((transaction, index) => (
        <TransactionRow
          key={transaction.id}
          transaction={transaction}
          index={index}
        />
      ))}
    </TransactionsTableLayout>
  );
}

// ============================================
// SKELETON — LINHA DA TABELA
// ============================================

function TransactionSkeletonRow({ index }) {
  const descriptionWidths = [
    "85%",
    "65%",
    "90%",
    "75%",
    "80%",
  ];

  return (
    <tr className="recent-skeleton-row">
      <td>
        <div className="recent-transaction-description">
          <Skeleton
            variant="rounded"
            width={38}
            height={38}
          />

          <div className="recent-transaction-info">
            <Skeleton
              width={descriptionWidths[index]}
              height={13}
            />

            <Skeleton
              width="50%"
              height={10}
            />
          </div>
        </div>
      </td>

      <td>
        <Skeleton
          width="75%"
          height={12}
        />
      </td>

      <td>
        <Skeleton
          width="80%"
          height={14}
        />
      </td>

      <td>
        <Skeleton
          variant="rounded"
          width={86}
          height={24}
          className="recent-status-skeleton"
        />
      </td>

      <td className="recent-action-cell">
        <Skeleton
          variant="rounded"
          width={32}
          height={32}
          className="recent-action-skeleton"
        />
      </td>
    </tr>
  );
}

// ============================================
// SKELETON COMPLETO
// ============================================

function TransactionsSkeleton() {
  return (
    <div
      className="recent-transactions-skeleton"
      aria-hidden="true"
    >
      <TransactionsTableLayout loading>
        {Array.from(
          { length: SKELETON_ROW_COUNT },
          (_, index) => (
            <TransactionSkeletonRow
              key={index}
              index={index}
            />
          )
        )}
      </TransactionsTableLayout>

      <div className="recent-transactions-footer">
        <Skeleton
          width="40%"
          height={11}
        />
      </div>
    </div>
  );
}

// ============================================
// RODAPÉ DA TABELA
// ============================================

function TransactionsFooter({ count }) {
  return (
    <footer className="recent-transactions-footer">
      <span>
        {count === 1
          ? "Exibindo a movimentação mais recente"
          : `Exibindo as ${count} movimentações mais recentes`}
      </span>
    </footer>
  );
}

// ============================================
// ESTADO VAZIO
// ============================================

function TransactionsEmptyState() {
  return (
    <div className="recent-transactions-empty animate-fade-in">
      <div className="recent-empty-icon">
        <ReceiptText
          size={28}
          strokeWidth={1.6}
          aria-hidden="true"
        />
      </div>

      <h3>Nenhuma movimentação encontrada</h3>

      <p>
        As últimas atividades financeiras da
        empresa serão apresentadas aqui conforme
        forem registradas.
      </p>

      <Link
        to="/movimentacoes"
        className="finity-btn finity-btn-secondary"
      >
        Acessar movimentações

        <ArrowRight
          size={15}
          aria-hidden="true"
        />
      </Link>
    </div>
  );
}

// ============================================
// ESTADO DE ERRO
// ============================================

function TransactionsError({
  message,
  onRetry,
}) {
  return (
    <div
      className="recent-transactions-error"
      role="alert"
    >
      <p>{message}</p>

      <button
        type="button"
        className="finity-btn finity-btn-secondary"
        onClick={onRetry}
      >
        Tentar novamente
      </button>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function TransactionsList() {
  const {
    data,
    loading,
    error,
    reload,
  } = useApiResource(
    finityApi.dashboardRecentMovements
  );

  const result = useMemo(
    () => buildTransactions(data),
    [data]
  );

  return (
    <section
      className="
        dashboard-panel
        transactions-panel
        recent-transactions-panel
      "
      aria-label="Movimentações recentes"
      aria-busy={loading}
    >
      <TransactionsHeading />

      {loading ? (
        <>
          <span
            className="dashboard-sr-only"
            role="status"
          >
            Carregando movimentações recentes...
          </span>

          <TransactionsSkeleton />
        </>
      ) : error ? (
        <ApiFeedback
          loading={false}
          error={error}
          onRetry={reload}
        />
      ) : result.error ? (
        <TransactionsError
          message={result.error}
          onRetry={reload}
        />
      ) : result.items.length === 0 ? (
        <TransactionsEmptyState />
      ) : (
        <>
          <TransactionsTable
            transactions={result.items}
          />

          <TransactionsFooter
            count={result.items.length}
          />
        </>
      )}
    </section>
  );
}