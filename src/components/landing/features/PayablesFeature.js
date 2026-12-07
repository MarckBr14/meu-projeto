
import { useState } from "react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  CalendarClock,
  FileText,
  Check,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

import FeatureCard from "./FeatureCard";

// ============================================
// FINITY FUSION — PAYABLES FEATURE
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// CONTA DEMONSTRATIVA
// Valores armazenados em centavos.
// ============================================

const DEMO_ACCOUNT = {
  description: "Licenças de software",
  category: "Tecnologia",
  originalAmount: 100000,
  initialPaidAmount: 65000,
};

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

function formatCurrency(cents) {
  return CURRENCY_FORMATTER.format(cents / 100);
}

// ============================================
// SITUAÇÃO DA CONTA
// ============================================

function PayableStatus({ isPaid }) {
  return (
    <span
      className={[
        "fusion-payable-status",
        isPaid
          ? "fusion-payable-status--paid"
          : "fusion-payable-status--partial",
      ].join(" ")}
    >
      {isPaid ? "Quitada" : "Parcial"}
    </span>
  );
}

// ============================================
// CABEÇALHO DA CONTA
// ============================================

function PayableHeader({ isPaid }) {
  return (
    <div className="fusion-payable-header">
      <div className="fusion-payable-icon">
        <FileText
          size={19}
          strokeWidth={1.7}
          aria-hidden="true"
        />
      </div>

      <div className="fusion-payable-information">
        <strong>
          {DEMO_ACCOUNT.description}
        </strong>

        <span>
          {DEMO_ACCOUNT.category}
        </span>
      </div>

      <PayableStatus isPaid={isPaid} />
    </div>
  );
}

// ============================================
// SALDO PENDENTE
// ============================================

function PayableBalance({
  pendingAmount,
  isPaid,
}) {
  return (
    <div
      className={[
        "fusion-payable-balance",
        isPaid ? "is-paid" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span>Saldo pendente</span>

      <strong aria-live="polite">
        {formatCurrency(pendingAmount)}
      </strong>
    </div>
  );
}

// ============================================
// PROGRESSO DO PAGAMENTO
// ============================================

function PayableProgress({
  percentage,
  isPaid,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="fusion-payable-progress">
      <div className="fusion-payable-progress-header">
        <span>Progresso do pagamento</span>

        <strong
          className={
            isPaid ? "is-paid" : ""
          }
        >
          {percentage}%
        </strong>
      </div>

      <div
        className="fusion-payable-progress-track"
        role="progressbar"
        aria-label="Progresso do pagamento simulado"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
      >
        <motion.div
          className={[
            "fusion-payable-progress-fill",
            isPaid ? "is-paid" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          initial={
            reducedMotion
              ? false
              : { width: "0%" }
          }
          animate={{
            width: `${percentage}%`,
          }}
          transition={{
            duration: reducedMotion ? 0 : 0.85,
            ease: EASE,
          }}
        />
      </div>
    </div>
  );
}

// ============================================
// RESUMO FINANCEIRO
// ============================================

function PayableSummary({ paidAmount }) {
  return (
    <div className="fusion-payable-summary">
      <div className="fusion-payable-summary-item">
        <span>Valor original</span>

        <strong>
          {formatCurrency(
            DEMO_ACCOUNT.originalAmount
          )}
        </strong>
      </div>

      <div
        className="
          fusion-payable-summary-item
          fusion-payable-summary-item--paid
        "
      >
        <span>Total pago</span>

        <strong>
          {formatCurrency(paidAmount)}
        </strong>
      </div>
    </div>
  );
}

// ============================================
// CONFIRMAÇÃO DO PAGAMENTO
// ============================================

function PayableSuccess() {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className="fusion-payable-success"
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
        duration: reducedMotion ? 0 : 0.35,
        ease: EASE,
      }}
      role="status"
    >
      <motion.div
        className="fusion-payable-success-icon"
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

      <span>Pagamento concluído!</span>
    </motion.div>
  );
}

// ============================================
// AÇÕES DA DEMONSTRAÇÃO
// ============================================

function PayableActions({
  isPaid,
  onPay,
  onReset,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="fusion-payable-actions">
      <AnimatePresence
        mode="wait"
        initial={false}
      >
        {isPaid ? (
          <motion.div
            key="paid"
            className="fusion-payable-completed"
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: 6,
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
              duration: reducedMotion ? 0 : 0.2,
            }}
          >
            <PayableSuccess />
          </motion.div>
        ) : (
          <motion.button
            key="pending"
            type="button"
            className="fusion-payable-payment-button"
            onClick={onPay}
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
            <Check
              size={17}
              strokeWidth={2}
              aria-hidden="true"
            />

            <span>Simular pagamento</span>
          </motion.button>
        )}
      </AnimatePresence>

      <button
        type="button"
        className="fusion-payable-reset-button"
        onClick={onReset}
        disabled={!isPaid}
      >
        <RotateCcw
          size={13}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span>Reiniciar demonstração</span>
      </button>
    </div>
  );
}

// ============================================
// EXPERIÊNCIA INTERATIVA
// ============================================

function PayableVisual() {
  const [paidAmount, setPaidAmount] = useState(
    DEMO_ACCOUNT.initialPaidAmount
  );

  const pendingAmount = Math.max(
    0,
    DEMO_ACCOUNT.originalAmount - paidAmount
  );

  const percentage = Math.min(
    100,
    Math.round(
      (paidAmount /
        DEMO_ACCOUNT.originalAmount) *
        100
    )
  );

  const isPaid = pendingAmount === 0;

  function handlePayment() {
    setPaidAmount(
      DEMO_ACCOUNT.originalAmount
    );
  }

  function handleReset() {
    setPaidAmount(
      DEMO_ACCOUNT.initialPaidAmount
    );
  }

  return (
    <div className="fusion-payable-preview">
      <PayableHeader isPaid={isPaid} />

      <div
        className="fusion-payable-divider"
        aria-hidden="true"
      />

      <PayableBalance
        pendingAmount={pendingAmount}
        isPaid={isPaid}
      />

      <PayableProgress
        percentage={percentage}
        isPaid={isPaid}
      />

      <PayableSummary
        paidAmount={paidAmount}
      />

      <PayableActions
        isPaid={isPaid}
        onPay={handlePayment}
        onReset={handleReset}
      />
    </div>
  );
}

// ============================================
// RODAPÉ DO CARD
// ============================================

function PayablesFooter() {
  return (
    <div className="fusion-payables-footer">
      <ShieldCheck
        size={15}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <span>
        Demonstração sem pagamentos reais.
      </span>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function PayablesFeature() {
  return (
    <FeatureCard
      icon={CalendarClock}
      eyebrow="Planejamento financeiro"
      title="Compromissos sob controle."
      description="Organize seus pagamentos e acompanhe cada compromisso financeiro."
      variant="light"
      size="default"
      className="fusion-feature-payables"
      footer={<PayablesFooter />}
    >
      <PayableVisual />
    </FeatureCard>
  );
}
