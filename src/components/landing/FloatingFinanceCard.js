
import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  TrendingUp,
  Wallet,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";

// ============================================
// FINITY FUSION — FLOATING FINANCE CARD
// ============================================

const EASE = [0.22, 1, 0.36, 1];

const CARD_VARIANTS = {
  income: {
    icon: TrendingUp,
    title: "Total de receitas",
    value: "R$ 2.850,00",
    tone: "success",
    duration: 5.5,
    amplitude: 10,
    delay: 0.35,
  },

  balance: {
    icon: Wallet,
    title: "Saldo financeiro",
    value: "R$ 2.449,10",
    tone: "primary",
    duration: 7,
    amplitude: 8,
    delay: 0.55,
  },

  sync: {
    icon: RefreshCw,
    title: "Finity Sync",
    description: "Web + Mobile",
    tone: "primary",
    duration: 6.5,
    amplitude: 7,
    delay: 0.75,
  },
};

// ============================================
// GRÁFICO DECORATIVO
// ============================================

function IncomeSparkline() {
  const reducedMotion = useReducedMotion();

  return (
    <svg
      className="fusion-finance-sparkline"
      viewBox="0 0 200 36"
      fill="none"
      aria-hidden="true"
    >
      <motion.path
        d="
          M0 30
          L20 24
          L40 27
          L65 14
          L85 19
          L110 9
          L130 15
          L155 5
          L175 10
          L200 2
        "
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={
          reducedMotion
            ? false
            : { pathLength: 0, opacity: 0 }
        }
        whileInView={{
          pathLength: 1,
          opacity: 1,
        }}
        viewport={{ once: true }}
        transition={{
          duration: reducedMotion ? 0 : 1.6,
          delay: reducedMotion ? 0 : 0.5,
          ease: EASE,
        }}
      />
    </svg>
  );
}

// ============================================
// IDENTIFICAÇÃO DO ECOSSISTEMA
// ============================================

function SyncStatus() {
  return (
    <div className="fusion-finance-sync-status">
      <span
        className="fusion-finance-status-dot"
        aria-hidden="true"
      />

      <span>Web + Mobile</span>
    </div>
  );
}

// ============================================
// RODAPÉ DO CARD DE SALDO
// ============================================

function BalanceFooter() {
  return (
    <div className="fusion-finance-card-footer">
      <CheckCircle2
        size={13}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <span>Gestão financeira integrada</span>
    </div>
  );
}

// ============================================
// CONTEÚDO DO CARD
// ============================================

function FinanceCardContent({ config, variant }) {
  const Icon = config.icon;

  return (
    <div
      className={`
        fusion-finance-card
        fusion-finance-card--${config.tone}
      `}
    >
      <div
        className="fusion-finance-card-shine"
        aria-hidden="true"
      />

      <div className="fusion-finance-card-main">
        <div className="fusion-finance-card-icon">
          <Icon
            size={21}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </div>

        <div className="fusion-finance-card-content">
          <span className="fusion-finance-card-label">
            {config.title}
          </span>

          {config.value && (
            <strong className="fusion-finance-card-value">
              {config.value}
            </strong>
          )}

          {variant === "sync" && <SyncStatus />}
        </div>
      </div>

      {variant === "income" && <IncomeSparkline />}

      {variant === "balance" && <BalanceFooter />}
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function FloatingFinanceCard({
  variant = "income",
  className = "",
}) {
  const reducedMotion = useReducedMotion();

  const config = CARD_VARIANTS[variant];

  if (!config) {
    return null;
  }

  return (
    <motion.div
      className={`
        fusion-floating-card
        fusion-floating-card--${variant}
        ${className}
      `}
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 24,
              scale: 0.92,
            }
      }
      whileInView={{
        opacity: 1,
        y: 0,
        scale: 1,
      }}
      viewport={{
        once: true,
        amount: 0.15,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.9,
        delay: reducedMotion ? 0 : config.delay,
        ease: EASE,
      }}
    >
      <motion.div
        className="fusion-floating-card-inner"
        initial={false}
        animate={
          reducedMotion
            ? { y: 0 }
            : {
                y: [0, -config.amplitude, 0],
              }
        }
        transition={
          reducedMotion
            ? { duration: 0 }
            : {
                duration: config.duration,
                repeat: Infinity,
                ease: "easeInOut",
              }
        }
      >
        <FinanceCardContent
          config={config}
          variant={variant}
        />
      </motion.div>
    </motion.div>
  );
}
