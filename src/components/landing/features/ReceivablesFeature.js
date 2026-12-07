
import { useState } from "react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  Wallet,
  Receipt,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

import FeatureCard from "./FeatureCard";

// ============================================
// FINITY FUSION — RECEIVABLES FEATURE
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// DADOS DEMONSTRATIVOS
// Valores armazenados em centavos.
// ============================================

const DEMO_ACCOUNT = {
  description: "Prestação de serviços",
  category: "Receita operacional",
  amount: 150000,
};

const INITIAL_BALANCE = 1250000;

const CURRENCY_FORMATTER = new Intl.NumberFormat(
  "pt-BR",
  {
    style: "currency",
    currency: "BRL",
  }
);

// ============================================
// FORMATAÇÃO MONETÁRIA
// ============================================

function formatCurrency(cents) {
  return CURRENCY_FORMATTER.format(cents / 100);
}

// ============================================
// CAMINHOS DO GRÁFICO ILUSTRATIVO
// ============================================

const CHART_PATHS = {
  pending: {
    line: "M0 52 L40 48 L80 51 L120 34 L160 39 L200 24 L240 29 L280 24",

    area: "M0 52 L40 48 L80 51 L120 34 L160 39 L200 24 L240 29 L280 24 L280 65 L0 65 Z",
  },

  received: {
    line: "M0 52 L40 48 L80 51 L120 34 L160 39 L200 24 L240 29 L280 5",

    area: "M0 52 L40 48 L80 51 L120 34 L160 39 L200 24 L240 29 L280 5 L280 65 L0 65 Z",
  },
};

// ============================================
// GRÁFICO DE CRESCIMENTO
// ============================================

function ReceivableChart({ isReceived }) {
  const reducedMotion = useReducedMotion();

  const paths = isReceived
    ? CHART_PATHS.received
    : CHART_PATHS.pending;

  return (
    <svg
      className="fusion-receivable-chart"
      viewBox="0 0 280 65"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="fusion-receivable-chart-gradient"
          x1="0"
          y1="0"
          x2="0"
          y2="1"
        >
          <stop
            offset="0%"
            stopColor="#219653"
            stopOpacity="0.24"
          />

          <stop
            offset="100%"
            stopColor="#219653"
            stopOpacity="0"
          />
        </linearGradient>
      </defs>

      <motion.path
        d={CHART_PATHS.pending.area}
        animate={{
          d: paths.area,
        }}
        fill="url(#fusion-receivable-chart-gradient)"
        transition={{
          duration: reducedMotion ? 0 : 0.85,
          ease: EASE,
        }}
      />

      <motion.path
        d={CHART_PATHS.pending.line}
        animate={{
          d: paths.line,
        }}
        fill="none"
        stroke="#219653"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        transition={{
          duration: reducedMotion ? 0 : 0.85,
          ease: EASE,
        }}
      />

      <motion.circle
        cx="280"
        cy="24"
        r="3"
        fill="#219653"
        animate={{
          cy: isReceived ? 5 : 24,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.85,
          ease: EASE,
        }}
      />
    </svg>
  );
}

// ============================================
// INDICADOR DE CRESCIMENTO
// ============================================

function ReceivableGrowth({
  isReceived,
  receivedAmount,
}) {
  const reducedMotion = useReducedMotion();

  const growthPercentage =
    (receivedAmount / INITIAL_BALANCE) * 100;

  return (
    <div
      className="fusion-receivable-growth"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence
        mode="wait"
        initial={false}
      >
        {isReceived ? (
          <motion.div
            key="growth"
            className="fusion-receivable-growth-value"
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: 5,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
            }}
            transition={{
              duration: reducedMotion ? 0 : 0.3,
            }}
          >
            <ArrowUpRight
              size={15}
              strokeWidth={2}
              aria-hidden="true"
            />

            <span>
              + {formatCurrency(receivedAmount)}
            </span>

            <span className="fusion-receivable-growth-percentage">
              ({growthPercentage.toLocaleString(
                "pt-BR",
                {
                  maximumFractionDigits: 1,
                }
              )}%)
            </span>
          </motion.div>
        ) : (
          <motion.span
            key="pending"
            className="fusion-receivable-growth-pending"
            initial={false}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            transition={{
              duration: reducedMotion ? 0 : 0.2,
            }}
          >
            Aguardando recebimento
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================
// SALDO FINANCEIRO
// ============================================

function ReceivableBalance({
  balance,
  receivedAmount,
  isReceived,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="fusion-receivable-balance-card">
      <div className="fusion-receivable-balance-header">
        <span>Saldo disponível</span>

        <TrendingUp
          size={19}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>

      <motion.strong
        className="fusion-receivable-balance-value"
        animate={
          reducedMotion
            ? { scale: 1 }
            : {
                scale: isReceived
                  ? [1, 1.035, 1]
                  : 1,
              }
        }
        transition={{
          duration: reducedMotion ? 0 : 0.5,
          ease: EASE,
        }}
        aria-live="polite"
      >
        {formatCurrency(balance)}
      </motion.strong>

      <ReceivableChart
        isReceived={isReceived}
      />

      <ReceivableGrowth
        isReceived={isReceived}
        receivedAmount={receivedAmount}
      />
    </div>
  );
}

// ============================================
// SITUAÇÃO DA CONTA
// ============================================

function ReceivableStatus({ isReceived }) {
  return (
    <span
      className={[
        "fusion-receivable-status",
        isReceived
          ? "fusion-receivable-status--received"
          : "fusion-receivable-status--pending",
      ].join(" ")}
    >
      {isReceived ? "Recebida" : "Pendente"}
    </span>
  );
}

// ============================================
// CABEÇALHO DA CONTA
// ============================================

function ReceivableHeader({ isReceived }) {
  return (
    <div className="fusion-receivable-header">
      <div className="fusion-receivable-icon">
        <Receipt
          size={19}
          strokeWidth={1.7}
          aria-hidden="true"
        />
      </div>

      <div className="fusion-receivable-information">
        <strong>
          {DEMO_ACCOUNT.description}
        </strong>

        <span>
          {DEMO_ACCOUNT.category}
        </span>
      </div>

      <ReceivableStatus
        isReceived={isReceived}
      />
    </div>
  );
}

// ============================================
// VALOR PENDENTE
// ============================================

function ReceivablePendingAmount({
  pendingAmount,
}) {
  return (
    <div className="fusion-receivable-pending">
      <span>Valor a receber</span>

      <strong aria-live="polite">
        {formatCurrency(pendingAmount)}
      </strong>
    </div>
  );
}

// ============================================
// CONFIRMAÇÃO DO RECEBIMENTO
// ============================================

function ReceivableSuccess() {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className="fusion-receivable-success"
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              scale: 0.96,
            }
      }
      animate={{
        opacity: 1,
        scale: 1,
      }}
      exit={{
        opacity: 0,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.3,
        ease: EASE,
      }}
      role="status"
    >
      <motion.div
        className="fusion-receivable-success-icon"
        initial={
          reducedMotion
            ? false
            : { scale: 0.5 }
        }
        animate={{
          scale: 1,
        }}
        transition={
          reducedMotion
            ? { duration: 0 }
            : {
                type: "spring",
                stiffness: 260,
                damping: 18,
              }
        }
      >
        <CheckCircle2
          size={19}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </motion.div>

      <span>
        Recebimento registrado!
      </span>
    </motion.div>
  );
}

// ============================================
// AÇÕES DA DEMONSTRAÇÃO
// ============================================

function ReceivableActions({
  isReceived,
  onReceive,
  onReset,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="fusion-receivable-actions">
      <AnimatePresence
        mode="wait"
        initial={false}
      >
        {isReceived ? (
          <ReceivableSuccess key="received" />
        ) : (
          <motion.button
            key="pending"
            type="button"
            className="fusion-receivable-button"
            onClick={onReceive}
            initial={
              reducedMotion
                ? false
                : { opacity: 0 }
            }
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            whileTap={
              reducedMotion
                ? undefined
                : { scale: 0.98 }
            }
            transition={{
              duration: reducedMotion ? 0 : 0.2,
            }}
          >
            <ArrowDownLeft
              size={17}
              strokeWidth={2}
              aria-hidden="true"
            />

            <span>
              Simular recebimento
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      <button
        type="button"
        className="fusion-receivable-reset-button"
        onClick={onReset}
        disabled={!isReceived}
      >
        <RotateCcw
          size={13}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span>
          Reiniciar demonstração
        </span>
      </button>
    </div>
  );
}

// ============================================
// EXPERIÊNCIA INTERATIVA
// ============================================

function ReceivableVisual() {
  const [receivedAmount, setReceivedAmount] =
    useState(0);

  const pendingAmount = Math.max(
    0,
    DEMO_ACCOUNT.amount - receivedAmount
  );

  const balance =
    INITIAL_BALANCE + receivedAmount;

  const isReceived = pendingAmount === 0;

  function handleReceive() {
    setReceivedAmount(
      DEMO_ACCOUNT.amount
    );
  }

  function handleReset() {
    setReceivedAmount(0);
  }

  return (
    <div className="fusion-receivable-preview">
      <ReceivableBalance
        balance={balance}
        receivedAmount={receivedAmount}
        isReceived={isReceived}
      />

      <div className="fusion-receivable-account">
        <ReceivableHeader
          isReceived={isReceived}
        />

        <div
          className="fusion-receivable-divider"
          aria-hidden="true"
        />

        <ReceivablePendingAmount
          pendingAmount={pendingAmount}
        />

        <ReceivableActions
          isReceived={isReceived}
          onReceive={handleReceive}
          onReset={handleReset}
        />
      </div>
    </div>
  );
}

// ============================================
// RODAPÉ DO CARD
// ============================================

function ReceivablesFooter() {
  return (
    <div className="fusion-receivables-footer">
      <ShieldCheck
        size={15}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <span>
        Demonstração sem recebimentos reais.
      </span>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function ReceivablesFeature() {
  return (
    <FeatureCard
      icon={Wallet}
      eyebrow="Crescimento financeiro"
      title="Seu negócio sempre em movimento."
      description="Acompanhe seus recebimentos e tenha clareza sobre os recursos disponíveis."
      variant="light"
      size="default"
      delay={0.12}
      className="fusion-feature-receivables"
      footer={<ReceivablesFooter />}
    >
      <ReceivableVisual />
    </FeatureCard>
  );
}
