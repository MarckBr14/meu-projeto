
import { useState } from "react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  ArrowLeftRight,
  ArrowDownLeft,
  ArrowUpRight,
  Activity,
  ListFilter,
} from "lucide-react";

import FeatureCard from "./FeatureCard";

// ============================================
// FINITY FUSION — TRANSACTIONS FEATURE
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// TIPOS DE MOVIMENTAÇÃO
// ============================================

const TRANSACTION_TYPES = {
  INCOME: "income",
  EXPENSE: "expense",
};

// ============================================
// FILTROS DISPONÍVEIS
// ============================================

const FILTERS = [
  {
    id: "all",
    label: "Todas",
  },
  {
    id: TRANSACTION_TYPES.INCOME,
    label: "Entradas",
  },
  {
    id: TRANSACTION_TYPES.EXPENSE,
    label: "Saídas",
  },
];

// ============================================
// MOVIMENTAÇÕES DEMONSTRATIVAS
// ============================================

const TRANSACTIONS = [
  {
    id: 1,
    description: "Venda de serviços",
    category: "Receita operacional",
    amount: 1500,
    type: TRANSACTION_TYPES.INCOME,
  },
  {
    id: 2,
    description: "Licenças de software",
    category: "Tecnologia",
    amount: 89.9,
    type: TRANSACTION_TYPES.EXPENSE,
  },
  {
    id: 3,
    description: "Consultoria",
    category: "Prestação de serviços",
    amount: 850,
    type: TRANSACTION_TYPES.INCOME,
  },
  {
    id: 4,
    description: "Conta de energia",
    category: "Administrativo",
    amount: 250,
    type: TRANSACTION_TYPES.EXPENSE,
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

function formatTransactionAmount(transaction) {
  const isIncome =
    transaction.type === TRANSACTION_TYPES.INCOME;

  const sign = isIncome ? "+" : "−";

  return `${sign} ${CURRENCY_FORMATTER.format(
    transaction.amount
  )}`;
}

// ============================================
// CABEÇALHO DA DEMONSTRAÇÃO
// ============================================

function TransactionsHeader() {
  return (
    <div className="fusion-transactions-header">
      <span>Movimentações</span>

      <div className="fusion-transactions-header-icon">
        <Activity
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

// ============================================
// FILTROS DE MOVIMENTAÇÕES
// ============================================

function TransactionsFilters({
  selectedFilter,
  onFilterChange,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <div
      className="fusion-transactions-filters"
      role="group"
      aria-label="Filtrar movimentações demonstrativas"
    >
      {FILTERS.map((filter) => {
        const isActive =
          selectedFilter === filter.id;

        return (
          <button
            key={filter.id}
            type="button"
            className={[
              "fusion-transactions-filter",
              isActive ? "is-active" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-pressed={isActive}
            onClick={() =>
              onFilterChange(filter.id)
            }
          >
            {isActive && (
              <motion.span
                className="
                  fusion-transactions-filter-indicator
                "
                layoutId={
                  reducedMotion
                    ? undefined
                    : "fusion-transaction-filter"
                }
                transition={{
                  duration: reducedMotion ? 0 : 0.3,
                  ease: EASE,
                }}
                aria-hidden="true"
              />
            )}

            <span className="fusion-transactions-filter-label">
              {filter.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ============================================
// ÍCONE DA MOVIMENTAÇÃO
// ============================================

function TransactionIcon({ type }) {
  const isIncome =
    type === TRANSACTION_TYPES.INCOME;

  const Icon = isIncome
    ? ArrowDownLeft
    : ArrowUpRight;

  return (
    <div
      className={`
        fusion-transaction-icon
        fusion-transaction-icon--${type}
      `}
    >
      <Icon
        size={17}
        strokeWidth={1.8}
        aria-hidden="true"
      />
    </div>
  );
}

// ============================================
// ITEM DE MOVIMENTAÇÃO
// ============================================

function TransactionItem({
  transaction,
  index,
  reducedMotion,
}) {
  return (
    <motion.li
      layout={!reducedMotion}
      className="fusion-transaction-item"
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              x: 12,
              scale: 0.98,
            }
      }
      animate={{
        opacity: 1,
        x: 0,
        scale: 1,
      }}
      exit={
        reducedMotion
          ? { opacity: 0 }
          : {
              opacity: 0,
              x: -12,
              scale: 0.98,
            }
      }
      transition={{
        duration: reducedMotion ? 0 : 0.35,
        delay: reducedMotion ? 0 : index * 0.04,
        ease: EASE,
      }}
    >
      <TransactionIcon
        type={transaction.type}
      />

      <div className="fusion-transaction-information">
        <strong className="fusion-transaction-description">
          {transaction.description}
        </strong>

        <span className="fusion-transaction-category">
          {transaction.category}
        </span>
      </div>

      <strong
        className={`
          fusion-transaction-amount
          fusion-transaction-amount--${transaction.type}
        `}
      >
        {formatTransactionAmount(transaction)}
      </strong>
    </motion.li>
  );
}

// ============================================
// LISTA DE MOVIMENTAÇÕES
// ============================================

function TransactionsList({
  transactions,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="fusion-transactions-list-container">
      <motion.ul
        layout={!reducedMotion}
        className="fusion-transactions-list"
        aria-label="Movimentações ilustrativas"
      >
        <AnimatePresence initial={false}>
          {transactions.map((transaction, index) => (
            <TransactionItem
              key={transaction.id}
              transaction={transaction}
              index={index}
              reducedMotion={reducedMotion}
            />
          ))}
        </AnimatePresence>
      </motion.ul>
    </div>
  );
}

// ============================================
// QUANTIDADE DE MOVIMENTAÇÕES
// ============================================

function TransactionsCount({ count }) {
  return (
    <div
      className="fusion-transactions-count"
      aria-live="polite"
      aria-atomic="true"
    >
      {count === 1
        ? "1 movimentação"
        : `${count} movimentações`}

      <span>Dados ilustrativos</span>
    </div>
  );
}

// ============================================
// EXPERIÊNCIA INTERATIVA
// ============================================

function TransactionsVisual() {
  const [selectedFilter, setSelectedFilter] =
    useState("all");

  const filteredTransactions =
    selectedFilter === "all"
      ? TRANSACTIONS
      : TRANSACTIONS.filter(
          (transaction) =>
            transaction.type === selectedFilter
        );

  return (
    <div className="fusion-transactions-preview">
      <TransactionsHeader />

      <TransactionsFilters
        selectedFilter={selectedFilter}
        onFilterChange={setSelectedFilter}
      />

      <TransactionsList
        transactions={filteredTransactions}
      />

      <TransactionsCount
        count={filteredTransactions.length}
      />
    </div>
  );
}

// ============================================
// RODAPÉ DO CARD
// ============================================

function TransactionsFooter() {
  return (
    <div className="fusion-transactions-footer">
      <ListFilter
        size={15}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <span>
        Informações organizadas.
        Decisões mais claras.
      </span>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function TransactionsFeature() {
  return (
    <FeatureCard
      icon={ArrowLeftRight}
      eyebrow="Controle financeiro"
      title="Cada movimento importa."
      description="Acompanhe suas entradas e saídas com clareza e organização."
      variant="primary"
      size="default"
      delay={0.12}
      className="fusion-feature-transactions"
      footer={<TransactionsFooter />}
    >
      <TransactionsVisual />
    </FeatureCard>
  );
}
