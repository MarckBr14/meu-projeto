
import { useId } from "react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  Smartphone,
  Wifi,
  BatteryFull,
  Signal,
  Bell,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Clock3,
  Receipt,
  CheckCircle2,
  LoaderCircle,
  RefreshCw,
  LayoutDashboard,
  ArrowLeftRight,
  UserRound,
} from "lucide-react";

import {
  SYNC_STATES,
  SYNC_DEMO_DATA,
  formatSyncCurrency,
} from "../../../hooks/useSyncSimulation";

import finityLogo from "../../../assets/brand/finity-logo-transparent.png";

// ============================================
// FINITY SYNC — CONFIGURAÇÕES
// ============================================

const EASE = [0.22, 1, 0.36, 1];

const DEFAULT_DATA = Object.freeze({
  balance: SYNC_DEMO_DATA.initialBalance,

  receivedAmount: 0,

  pendingAmount:
    SYNC_DEMO_DATA.receiptAmount,

  isUpdated: false,

  isReceived: false,
});

// ============================================
// NAVEGAÇÃO ILUSTRATIVA
// ============================================

const NAVIGATION_ITEMS = Object.freeze([
  {
    id: "home",
    label: "Início",
    icon: LayoutDashboard,
    active: true,
  },
  {
    id: "transactions",
    label: "Movimentos",
    icon: ArrowLeftRight,
  },
  {
    id: "accounts",
    label: "Contas",
    icon: Wallet,
  },
  {
    id: "profile",
    label: "Perfil",
    icon: UserRound,
  },
]);

// ============================================
// GRÁFICO ILUSTRATIVO
// ============================================

const CHART_PATHS = Object.freeze({
  initial:
    "M 4 46 L 42 35 L 80 39 " +
    "L 118 22 L 156 29 L 194 15 L 232 15",

  updated:
    "M 4 46 L 42 35 L 80 39 " +
    "L 118 22 L 156 29 L 194 15 L 232 5",
});

// ============================================
// BOTÕES FÍSICOS DO DISPOSITIVO
// ============================================

function DeviceButtons() {
  return (
    <div
      className="fusion-sync-mobile-device-buttons"
      aria-hidden="true"
    >
      <span
        className="
          fusion-sync-mobile-device-button
          fusion-sync-mobile-device-button--volume-up
        "
      />

      <span
        className="
          fusion-sync-mobile-device-button
          fusion-sync-mobile-device-button--volume-down
        "
      />

      <span
        className="
          fusion-sync-mobile-device-button
          fusion-sync-mobile-device-button--power
        "
      />
    </div>
  );
}

// ============================================
// BARRA DE STATUS DO SMARTPHONE
// ============================================

function MobileStatusBar() {
  return (
    <div
      className="fusion-sync-mobile-status-bar"
      aria-hidden="true"
    >
      <span className="fusion-sync-mobile-time">
        09:41
      </span>

      <div className="fusion-sync-mobile-island">
        <span className="fusion-sync-mobile-camera" />
      </div>

      <div className="fusion-sync-mobile-system-icons">
        <Signal size={11} />

        <Wifi size={11} />

        <BatteryFull size={16} />
      </div>
    </div>
  );
}

// ============================================
// IDENTIDADE VISUAL DO APLICATIVO
// ============================================

function MobileBrand() {
  return (
    <div className="fusion-sync-mobile-brand">
      <div className="fusion-sync-mobile-brand-logo">
        <img
          src={finityLogo}
          alt=""
          draggable={false}
        />
      </div>

      <strong>Finity</strong>
    </div>
  );
}

// ============================================
// CABEÇALHO DO APLICATIVO
// ============================================

function MobileAppHeader() {
  return (
    <div className="fusion-sync-mobile-app-header">
      <MobileBrand />

      <div
        className="fusion-sync-mobile-notification"
        aria-hidden="true"
      >
        <Bell
          size={16}
          strokeWidth={1.8}
        />

        <span />
      </div>
    </div>
  );
}

// ============================================
// SAUDAÇÃO
// ============================================

function MobileGreeting() {
  return (
    <div className="fusion-sync-mobile-greeting">
      <span>Olá, empreendedor!</span>

      <strong>Visão geral</strong>
    </div>
  );
}

// ============================================
// VALOR FINANCEIRO ANIMADO
// ============================================

function AnimatedCurrency({
  value,
  reducedMotion,
  className = "",
}) {
  return (
    <span
      className={[
        "fusion-sync-mobile-currency",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <AnimatePresence
        mode="wait"
        initial={false}
      >
        <motion.strong
          key={value}
          initial={
            reducedMotion
              ? false
              : {
                  opacity: 0,
                  y: 7,
                }
          }
          animate={{
            opacity: 1,
            y: 0,
          }}
          exit={{
            opacity: 0,
            y: reducedMotion ? 0 : -7,
          }}
          transition={{
            duration:
              reducedMotion ? 0 : 0.18,

            ease: EASE,
          }}
        >
          {formatSyncCurrency(value)}
        </motion.strong>
      </AnimatePresence>
    </span>
  );
}

// ============================================
// GRÁFICO DO SALDO
// ============================================

function MobileBalanceChart({
  isUpdated,
  reducedMotion,
}) {
  const uniqueId = useId();

  const gradientId =
    "fusion-sync-mobile-chart-" +
    uniqueId.replace(
      /[^a-zA-Z0-9_-]/g,
      ""
    );

  const linePath = isUpdated
    ? CHART_PATHS.updated
    : CHART_PATHS.initial;

  const areaPath =
    `${linePath} L 232 56 L 4 56 Z`;

  const transition = {
    duration: reducedMotion ? 0 : 0.65,
    ease: EASE,
  };

  return (
    <svg
      className="fusion-sync-mobile-chart"
      viewBox="0 0 240 60"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="0%"
          y1="0%"
          x2="0%"
          y2="100%"
        >
          <stop
            offset="0%"
            stopColor="#FFFFFF"
            stopOpacity="0.2"
          />

          <stop
            offset="100%"
            stopColor="#FFFFFF"
            stopOpacity="0"
          />
        </linearGradient>
      </defs>

      {/* Área preenchida */}

      <motion.path
        initial={false}
        animate={{
          d: areaPath,
        }}
        fill={`url(#${gradientId})`}
        transition={transition}
      />

      {/* Linha do gráfico */}

      <motion.path
        initial={false}
        animate={{
          d: linePath,

          stroke: isUpdated
            ? "#86EFAC"
            : "#D6C4FF",
        }}
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        transition={transition}
      />

      {/* Último indicador */}

      <motion.circle
        cx={232}
        r={3}
        initial={false}
        animate={{
          cy: isUpdated ? 5 : 15,

          fill: isUpdated
            ? "#86EFAC"
            : "#FFFFFF",
        }}
        transition={transition}
      />
    </svg>
  );
}

// ============================================
// CRESCIMENTO DO SALDO
// ============================================

function MobileBalanceGrowth({
  data,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-mobile-growth-container">
      <AnimatePresence
        mode="wait"
        initial={false}
      >
        {data.isUpdated ? (
          <motion.div
            key="updated"
            className="fusion-sync-mobile-growth"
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
              duration:
                reducedMotion ? 0 : 0.25,
            }}
          >
            <ArrowUpRight size={13} />

            <span>
              +{" "}
              {formatSyncCurrency(
                data.receivedAmount
              )}
            </span>

            <span>Novo recebimento</span>
          </motion.div>
        ) : (
          <motion.span
            key="initial"
            className="fusion-sync-mobile-balance-caption"
            initial={false}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            transition={{
              duration:
                reducedMotion ? 0 : 0.15,
            }}
          >
            Suas finanças em movimento
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================
// CARD PRINCIPAL DE SALDO
// ============================================

function MobileBalanceCard({
  data,
  reducedMotion,
}) {
  return (
    <motion.div
      className={[
        "fusion-sync-mobile-balance",

        data.isUpdated
          ? "is-updated"
          : "",
      ]
        .filter(Boolean)
        .join(" ")}
      initial={false}
      animate={{
        scale:
          data.isUpdated && !reducedMotion
            ? [1, 1.035, 1]
            : 1,
      }}
      transition={{
        duration:
          reducedMotion ? 0 : 0.6,

        ease: EASE,
      }}
    >
      <div
        className="fusion-sync-mobile-balance-decoration"
        aria-hidden="true"
      />

      <div className="fusion-sync-mobile-balance-header">
        <span>Saldo disponível</span>

        <Wallet
          size={17}
          strokeWidth={1.8}
        />
      </div>

      <AnimatedCurrency
        value={data.balance}
        reducedMotion={reducedMotion}
        className="fusion-sync-mobile-balance-value"
      />

      <MobileBalanceGrowth
        data={data}
        reducedMotion={reducedMotion}
      />

      <MobileBalanceChart
        isUpdated={data.isUpdated}
        reducedMotion={reducedMotion}
      />
    </motion.div>
  );
}

// ============================================
// INDICADOR FINANCEIRO
// ============================================

function MobileMetric({
  icon: Icon,
  label,
  value,
  tone,
  reducedMotion,
}) {
  return (
    <div
      className={[
        "fusion-sync-mobile-metric",
        `fusion-sync-mobile-metric--${tone}`,
      ].join(" ")}
    >
      <div className="fusion-sync-mobile-metric-icon">
        <Icon
          size={15}
          strokeWidth={1.8}
        />
      </div>

      <span className="fusion-sync-mobile-metric-label">
        {label}
      </span>

      <AnimatedCurrency
        value={value}
        reducedMotion={reducedMotion}
        className="fusion-sync-mobile-metric-value"
      />
    </div>
  );
}

// ============================================
// INDICADORES FINANCEIROS
// ============================================

function MobileMetrics({
  data,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-mobile-metrics">
      <MobileMetric
        icon={ArrowDownLeft}
        label="Recebimentos"
        value={data.receivedAmount}
        tone="income"
        reducedMotion={reducedMotion}
      />

      <MobileMetric
        icon={Clock3}
        label="A receber"
        value={data.pendingAmount}
        tone="pending"
        reducedMotion={reducedMotion}
      />
    </div>
  );
}

// ============================================
// STATUS DO RECEBIMENTO
// ============================================

function MobileReceiptStatus({
  isReceived,
  isProcessing,
}) {
  const tone = isReceived
    ? "received"
    : isProcessing
      ? "processing"
      : "pending";

  const label = isReceived
    ? "Recebida"
    : isProcessing
      ? "Processando"
      : "Pendente";

  return (
    <span
      className={[
        "fusion-sync-mobile-receipt-status",
        `fusion-sync-mobile-receipt-status--${tone}`,
      ].join(" ")}
    >
      <span
        className="fusion-sync-mobile-receipt-status-dot"
        aria-hidden="true"
      />

      {label}
    </span>
  );
}

// ============================================
// CABEÇALHO DO RECEBIMENTO
// ============================================

function MobileReceiptHeader({
  isReceived,
  reducedMotion,
}) {
  const Icon = isReceived
    ? CheckCircle2
    : Receipt;

  return (
    <div className="fusion-sync-mobile-receipt-header">
      <motion.div
        className="fusion-sync-mobile-receipt-icon"
        initial={false}
        animate={{
          scale:
            isReceived && !reducedMotion
              ? [1, 1.15, 1]
              : 1,
        }}
        transition={{
          duration:
            reducedMotion ? 0 : 0.5,
        }}
      >
        <Icon
          size={19}
          strokeWidth={1.8}
        />
      </motion.div>

      <div className="fusion-sync-mobile-receipt-information">
        <strong>
          {SYNC_DEMO_DATA.description}
        </strong>

        <span>
          {SYNC_DEMO_DATA.category}
        </span>
      </div>
    </div>
  );
}

// ============================================
// BOTÃO DE SIMULAÇÃO
// ============================================

function MobileReceiptAction({
  state,
  onStart,
  canStart,
  reducedMotion,
}) {
  const isIdle =
    state === SYNC_STATES.IDLE;

  const isProcessing =
    state === SYNC_STATES.PROCESSING;

  const isSuccess =
    state === SYNC_STATES.SUCCESS;

  const isTransferring =
    state === SYNC_STATES.TRANSMITTING ||
    state === SYNC_STATES.SYNCING;

  const isBusy =
    isProcessing || isTransferring;

  const Icon = isSuccess
    ? CheckCircle2
    : isProcessing
      ? LoaderCircle
      : isTransferring
        ? RefreshCw
        : ArrowDownLeft;

  const label = isSuccess
    ? "Recebimento sincronizado"
    : isProcessing
      ? "Processando..."
      : isTransferring
        ? "Sincronizando..."
        : "Simular recebimento";

  const isDisabled =
    !isIdle ||
    !canStart ||
    typeof onStart !== "function";

  const className = [
    "fusion-sync-mobile-receipt-button",

    isBusy
      ? "is-processing"
      : "",

    isSuccess
      ? "is-success"
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <motion.button
      type="button"
      className={className}
      disabled={isDisabled}
      onClick={onStart}
      aria-busy={isBusy}
      whileHover={
        !isDisabled && !reducedMotion
          ? {
              scale: 1.025,
            }
          : undefined
      }
      whileTap={
        !isDisabled && !reducedMotion
          ? {
              scale: 0.97,
            }
          : undefined
      }
      transition={{
        duration: 0.2,
      }}
    >
      <motion.span
        className="fusion-sync-mobile-receipt-button-icon"
        initial={false}
        animate={{
          rotate:
            isBusy && !reducedMotion
              ? [0, 360]
              : 0,
        }}
        transition={
          isBusy && !reducedMotion
            ? {
                duration: 1.2,
                repeat: Infinity,
                ease: "linear",
              }
            : {
                duration: 0,
              }
        }
      >
        <Icon
          size={15}
          strokeWidth={2}
          aria-hidden="true"
        />
      </motion.span>

      <span>{label}</span>
    </motion.button>
  );
}

// ============================================
// CONFIRMAÇÃO LOCAL DO RECEBIMENTO
// ============================================

function MobileReceiptConfirmation({
  isReceived,
  reducedMotion,
}) {
  return (
    <AnimatePresence initial={false}>
      {isReceived && (
        <motion.div
          className="fusion-sync-mobile-receipt-confirmation"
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
            duration:
              reducedMotion ? 0 : 0.25,
          }}
        >
          <CheckCircle2
            size={13}
            strokeWidth={2}
          />

          <span>
            Recebimento registrado no Mobile
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ============================================
// CARD DE RECEBIMENTO
// ============================================

function MobileReceiptCard({
  data,
  state,
  onStart,
  canStart,
  reducedMotion,
}) {
  const isReceived =
    data.isReceived;

  const isProcessing =
    state === SYNC_STATES.PROCESSING;

  const className = [
    "fusion-sync-mobile-receipt",

    isReceived
      ? "is-received"
      : "",

    isProcessing
      ? "is-processing"
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="fusion-sync-mobile-receipt-section">
      <strong className="fusion-sync-mobile-section-title">
        Recebimento demonstrativo
      </strong>

      <motion.div
        className={className}
        initial={false}
        animate={{
          backgroundColor: isReceived
            ? "#19382A"
            : "#201E2D",

          borderColor: isReceived
            ? "rgba(74, 222, 128, 0.25)"
            : isProcessing
              ? "rgba(169, 149, 255, 0.6)"
              : "#343143",
        }}
        transition={{
          duration:
            reducedMotion ? 0 : 0.4,
        }}
      >
        <MobileReceiptHeader
          isReceived={isReceived}
          reducedMotion={reducedMotion}
        />

        <div className="fusion-sync-mobile-receipt-summary">
          <strong className="fusion-sync-mobile-receipt-amount">
            {formatSyncCurrency(
              SYNC_DEMO_DATA.receiptAmount
            )}
          </strong>

          <MobileReceiptStatus
            isReceived={isReceived}
            isProcessing={isProcessing}
          />
        </div>

        <MobileReceiptAction
          state={state}
          onStart={onStart}
          canStart={canStart}
          reducedMotion={reducedMotion}
        />

        <div className="fusion-sync-mobile-receipt-feedback">
          <MobileReceiptConfirmation
            isReceived={isReceived}
            reducedMotion={reducedMotion}
          />
        </div>
      </motion.div>
    </div>
  );
}

// ============================================
// NAVEGAÇÃO INFERIOR
// ============================================

function MobileBottomNavigation() {
  return (
    <div
      className="fusion-sync-mobile-navigation"
      aria-hidden="true"
    >
      {NAVIGATION_ITEMS.map((item) => {
        const Icon = item.icon;

        const className = [
          "fusion-sync-mobile-nav-item",

          item.active
            ? "is-active"
            : "",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <div
            key={item.id}
            className={className}
          >
            <Icon
              size={18}
              strokeWidth={1.8}
            />

            <span>{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}

// ============================================
// INDICADOR INFERIOR DO SMARTPHONE
// ============================================

function MobileHomeIndicator() {
  return (
    <div
      className="fusion-sync-mobile-home-indicator"
      aria-hidden="true"
    >
      <span />
    </div>
  );
}

// ============================================
// CONTEÚDO DO APLICATIVO
// ============================================

function MobileDashboard({
  data,
  state,
  onStart,
  canStart,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-mobile-dashboard">
      <MobileAppHeader />

      <MobileGreeting />

      <MobileBalanceCard
        data={data}
        reducedMotion={reducedMotion}
      />

      <MobileMetrics
        data={data}
        reducedMotion={reducedMotion}
      />

      <MobileReceiptCard
        data={data}
        state={state}
        onStart={onStart}
        canStart={canStart}
        reducedMotion={reducedMotion}
      />
    </div>
  );
}

// ============================================
// ILUMINAÇÃO EXTERNA
// ============================================

function MobileSyncGlow({
  state,
  reducedMotion,
}) {
  const isProcessing =
    state === SYNC_STATES.PROCESSING;

  const isTransmitting =
    state === SYNC_STATES.TRANSMITTING;

  const isUpdated =
    state === SYNC_STATES.SYNCING ||
    state === SYNC_STATES.SUCCESS;

  const isActive =
    isProcessing || isTransmitting;

  const className = [
    "fusion-sync-mobile-glow",

    isUpdated
      ? "is-success"
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <motion.div
      className={className}
      aria-hidden="true"
      initial={false}
      animate={{
        opacity: isActive
          ? 0.95
          : isUpdated
            ? 0.65
            : 0.3,

        scale:
          isActive && !reducedMotion
            ? 1.08
            : 1,
      }}
      transition={{
        duration:
          reducedMotion ? 0 : 0.5,

        ease: EASE,
      }}
    />
  );
}

// ============================================
// IDENTIFICAÇÃO DO DISPOSITIVO
// ============================================

function MobileDeviceLabel({
  state,
  isUpdated,
}) {
  const isProcessing =
    state === SYNC_STATES.PROCESSING;

  const label = isUpdated
    ? "Atualizado"
    : isProcessing
      ? "Processando"
      : "Conectado";

  return (
    <div className="fusion-sync-mobile-device-label">
      <Smartphone
        size={16}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <strong>Finity Mobile</strong>

      <span className="fusion-sync-mobile-device-divider" />

      <span
        className={[
          "fusion-sync-mobile-device-status",

          isUpdated
            ? "is-updated"
            : "",

          isProcessing
            ? "is-processing"
            : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <span
          className="fusion-sync-mobile-device-dot"
          aria-hidden="true"
        />

        {label}
      </span>
    </div>
  );
}

// ============================================
// FINITY SYNC — MOBILE PREVIEW
// ============================================

export default function SyncMobilePreview({
  data = DEFAULT_DATA,

  state = SYNC_STATES.IDLE,

  onStart,

  canStart = false,
}) {
  const reducedMotion = Boolean(
    useReducedMotion()
  );

  const isActive =
    state === SYNC_STATES.PROCESSING ||
    state === SYNC_STATES.TRANSMITTING;

  const className = [
    "fusion-sync-mobile-preview",

    isActive
      ? "is-active"
      : "",

    data.isUpdated
      ? "is-updated"
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <motion.div
      className={className}
      role="group"
      aria-label="Demonstração do Finity Mobile"
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              x: 30,
              y: 20,
            }
      }
      whileInView={{
        opacity: 1,
        x: 0,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.15,
      }}
      transition={{
        duration:
          reducedMotion ? 0 : 0.9,

        delay:
          reducedMotion ? 0 : 0.15,

        ease: EASE,
      }}
    >
      <div className="fusion-sync-mobile-device">
        {/* Iluminação externa */}

        <MobileSyncGlow
          state={state}
          reducedMotion={reducedMotion}
        />

        {/* Botões físicos */}

        <DeviceButtons />

        {/* Estrutura do smartphone */}

        <div className="fusion-sync-mobile-frame">
          <div className="fusion-sync-mobile-screen">
            <MobileStatusBar />

            <MobileDashboard
              data={data}
              state={state}
              onStart={onStart}
              canStart={canStart}
              reducedMotion={reducedMotion}
            />

            <MobileBottomNavigation />

            <MobileHomeIndicator />
          </div>

          <div
            className="fusion-sync-mobile-reflection"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Identificação do dispositivo */}

      <MobileDeviceLabel
        state={state}
        isUpdated={data.isUpdated}
      />
    </motion.div>
  );
}
