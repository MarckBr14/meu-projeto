
import { useId } from "react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  Monitor,
  LockKeyhole,
  LayoutDashboard,
  ArrowLeftRight,
  CalendarClock,
  Wallet,
  Settings,
  ArrowDownLeft,
  ArrowUpRight,
  Clock3,
  CheckCircle2,
  RefreshCw,
  Radio,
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

// ============================================
// NAVEGAÇÃO ILUSTRATIVA
// ============================================

const NAVIGATION_ITEMS = Object.freeze([
  {
    id: "dashboard",
    label: "Visão geral",
    icon: LayoutDashboard,
    active: true,
  },
  {
    id: "transactions",
    label: "Movimentações",
    icon: ArrowLeftRight,
  },
  {
    id: "payables",
    label: "Contas a pagar",
    icon: CalendarClock,
  },
  {
    id: "receivables",
    label: "Contas a receber",
    icon: Wallet,
  },
  {
    id: "settings",
    label: "Configurações",
    icon: Settings,
  },
]);

// ============================================
// GRÁFICO ILUSTRATIVO
// ============================================

const CHART_PATHS = Object.freeze({
  initial:
    "M 4 86 L 52 68 L 100 74 " +
    "L 148 43 L 196 52 L 244 29 L 292 29",

  updated:
    "M 4 86 L 52 68 L 100 74 " +
    "L 148 43 L 196 52 L 244 29 L 292 8",
});

// ============================================
// DADOS INICIAIS
// ============================================

const DEFAULT_DATA = Object.freeze({
  balance: SYNC_DEMO_DATA.initialBalance,

  receivedAmount: 0,

  pendingAmount:
    SYNC_DEMO_DATA.receiptAmount,

  isUpdated: false,

  isReceived: false,
});

// ============================================
// BARRA SUPERIOR DO NAVEGADOR
// ============================================

function BrowserToolbar() {
  return (
    <div
      className="fusion-sync-web-toolbar"
      aria-hidden="true"
    >
      <div className="fusion-sync-web-window-controls">
        <span />
        <span />
        <span />
      </div>

      <div className="fusion-sync-web-address">
        <LockKeyhole
          size={11}
          strokeWidth={2}
        />

        <span>
          myfinity.netlify.app
        </span>
      </div>

      <div className="fusion-sync-web-toolbar-platform">
        <Monitor
          size={14}
          strokeWidth={1.8}
        />

        <span>Web</span>
      </div>
    </div>
  );
}

// ============================================
// IDENTIDADE VISUAL
// ============================================

function WebBrand() {
  return (
    <div className="fusion-sync-web-brand">
      <div className="fusion-sync-web-brand-logo">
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
// ITEM DE NAVEGAÇÃO
// ============================================

function WebNavigationItem({
  item,
}) {
  const Icon = item.icon;

  const className = [
    "fusion-sync-web-nav-item",

    item.active
      ? "is-active"
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className}>
      <Icon
        size={14}
        strokeWidth={1.8}
      />

      <span>{item.label}</span>
    </div>
  );
}

// ============================================
// SIDEBAR ILUSTRATIVA
// ============================================

function WebSidebar() {
  return (
    <div
      className="fusion-sync-web-sidebar"
      aria-hidden="true"
    >
      <WebBrand />

      <span className="fusion-sync-web-nav-label">
        Financeiro
      </span>

      <div className="fusion-sync-web-navigation">
        {NAVIGATION_ITEMS.map((item) => (
          <WebNavigationItem
            key={item.id}
            item={item}
          />
        ))}
      </div>

      <div className="fusion-sync-web-sidebar-footer">
        <div className="fusion-sync-web-avatar">
          F
        </div>

        <div className="fusion-sync-web-profile">
          <strong>Minha empresa</strong>

          <span>Área demonstrativa</span>
        </div>
      </div>
    </div>
  );
}

// ============================================
// STATUS DE SINCRONIZAÇÃO
// ============================================

function WebConnectionStatus({
  state,
  isUpdated,
  reducedMotion,
}) {
  const isSyncing =
    state === SYNC_STATES.SYNCING;

  const tone = isUpdated
    ? "success"
    : isSyncing
      ? "syncing"
      : "connected";

  const Icon = isUpdated
    ? CheckCircle2
    : isSyncing
      ? RefreshCw
      : Radio;

  const label = isUpdated
    ? "Sincronizado"
    : isSyncing
      ? "Atualizando"
      : "Conectado";

  return (
    <div
      className={[
        "fusion-sync-web-status",
        `fusion-sync-web-status--${tone}`,
      ].join(" ")}
    >
      <motion.span
        className="fusion-sync-web-status-icon"
        initial={false}
        animate={{
          rotate:
            isSyncing && !reducedMotion
              ? [0, 360]
              : 0,
        }}
        transition={
          isSyncing && !reducedMotion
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
          size={12}
          strokeWidth={2}
        />
      </motion.span>

      <span>{label}</span>
    </div>
  );
}

// ============================================
// CABEÇALHO DO DASHBOARD
// ============================================

function WebDashboardHeader({
  state,
  isUpdated,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-web-header">
      <div className="fusion-sync-web-heading">
        <span>Seu painel financeiro</span>

        <strong>Visão geral</strong>
      </div>

      <WebConnectionStatus
        state={state}
        isUpdated={isUpdated}
        reducedMotion={reducedMotion}
      />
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
        "fusion-sync-web-currency",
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
                  y: 8,
                }
          }
          animate={{
            opacity: 1,
            y: 0,
          }}
          exit={{
            opacity: 0,
            y: reducedMotion ? 0 : -8,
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
// INDICADOR DE CRESCIMENTO
// ============================================

function WebBalanceGrowth({
  data,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-web-growth-container">
      <AnimatePresence
        mode="wait"
        initial={false}
      >
        {data.isUpdated ? (
          <motion.div
            key="updated"
            className="fusion-sync-web-growth"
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
                reducedMotion ? 0 : 0.3,
            }}
          >
            <ArrowUpRight
              size={14}
              strokeWidth={2}
            />

            <span>
              +{" "}
              {formatSyncCurrency(
                data.receivedAmount
              )}
            </span>

            <span>
              Novo recebimento
            </span>
          </motion.div>
        ) : (
          <motion.span
            key="initial"
            className="fusion-sync-web-balance-caption"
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
            Acompanhe sua saúde financeira
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================
// CARD DE SALDO
// ============================================

function WebBalanceCard({
  data,
  reducedMotion,
}) {
  return (
    <motion.div
      className={[
        "fusion-sync-web-balance",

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
            ? [1, 1.025, 1]
            : 1,
      }}
      transition={{
        duration:
          reducedMotion ? 0 : 0.65,

        ease: EASE,
      }}
    >
      <div
        className="fusion-sync-web-balance-decoration"
        aria-hidden="true"
      />

      <div className="fusion-sync-web-balance-header">
        <span>Saldo disponível</span>

        <Wallet
          size={20}
          strokeWidth={1.7}
        />
      </div>

      <AnimatedCurrency
        value={data.balance}
        reducedMotion={reducedMotion}
        className="fusion-sync-web-balance-value"
      />

      <WebBalanceGrowth
        data={data}
        reducedMotion={reducedMotion}
      />
    </motion.div>
  );
}

// ============================================
// INDICADOR FINANCEIRO INDIVIDUAL
// ============================================

function WebMetric({
  icon: Icon,
  label,
  value,
  tone,
  reducedMotion,
}) {
  return (
    <div
      className={[
        "fusion-sync-web-metric",
        `fusion-sync-web-metric--${tone}`,
      ].join(" ")}
    >
      <div className="fusion-sync-web-metric-label">
        <Icon
          size={14}
          strokeWidth={1.8}
        />

        <span>{label}</span>
      </div>

      <AnimatedCurrency
        value={value}
        reducedMotion={reducedMotion}
        className="fusion-sync-web-metric-value"
      />
    </div>
  );
}

// ============================================
// INDICADORES FINANCEIROS
// ============================================

function WebMetrics({
  data,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-web-metrics">
      <WebMetric
        icon={ArrowDownLeft}
        label="Recebimentos"
        value={data.receivedAmount}
        tone="income"
        reducedMotion={reducedMotion}
      />

      <WebMetric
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
// GRÁFICO DE EVOLUÇÃO DO SALDO
// ============================================

function WebBalanceChart({
  isUpdated,
  reducedMotion,
}) {
  const uniqueId = useId();

  const gradientId =
    "fusion-sync-web-chart-" +
    uniqueId.replace(
      /[^a-zA-Z0-9_-]/g,
      ""
    );

  const linePath = isUpdated
    ? CHART_PATHS.updated
    : CHART_PATHS.initial;

  const areaPath =
    `${linePath} L 292 100 L 4 100 Z`;

  const transition = {
    duration: reducedMotion ? 0 : 0.75,
    ease: EASE,
  };

  return (
    <div className="fusion-sync-web-chart">
      <div className="fusion-sync-web-chart-header">
        <strong>
          Evolução do saldo
        </strong>

        <span>Ilustrativo</span>
      </div>

      <svg
        className="fusion-sync-web-chart-svg"
        viewBox="0 0 300 108"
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
              stopColor="#7955F5"
              stopOpacity="0.25"
            />

            <stop
              offset="100%"
              stopColor="#7955F5"
              stopOpacity="0"
            />
          </linearGradient>
        </defs>

        {/* Linhas de referência */}

        {[20, 45, 70, 95].map((y) => (
          <line
            key={y}
            x1="4"
            y1={y}
            x2="292"
            y2={y}
            stroke="#E5E1EF"
            strokeWidth="1"
            strokeDasharray="3 5"
          />
        ))}

        {/* Área preenchida */}

        <motion.path
          initial={false}
          animate={{
            d: areaPath,
          }}
          fill={`url(#${gradientId})`}
          transition={transition}
        />

        {/* Linha de evolução */}

        <motion.path
          initial={false}
          animate={{
            d: linePath,
          }}
          fill="none"
          stroke="#7955F5"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          transition={transition}
        />

        {/* Halo do último indicador */}

        <motion.circle
          cx={292}
          initial={false}
          animate={{
            cy: isUpdated ? 8 : 29,

            fill: isUpdated
              ? "#219653"
              : "#7955F5",
          }}
          r={6}
          opacity={0.16}
          transition={transition}
        />

        {/* Último indicador */}

        <motion.circle
          cx={292}
          initial={false}
          animate={{
            cy: isUpdated ? 8 : 29,

            fill: isUpdated
              ? "#219653"
              : "#7955F5",
          }}
          r={3}
          transition={transition}
        />
      </svg>
    </div>
  );
}

// ============================================
// RECEBIMENTO DEMONSTRATIVO
// ============================================

function WebReceipt({
  data,
  reducedMotion,
}) {
  const isReceived =
    data.isReceived;

  const Icon = isReceived
    ? CheckCircle2
    : Clock3;

  return (
    <motion.div
      className={[
        "fusion-sync-web-receipt",

        isReceived
          ? "is-received"
          : "",
      ]
        .filter(Boolean)
        .join(" ")}
      initial={false}
      animate={{
        backgroundColor: isReceived
          ? "#E8F7EE"
          : "#FFFFFF",
      }}
      transition={{
        duration:
          reducedMotion ? 0 : 0.4,
      }}
    >
      <motion.div
        className="fusion-sync-web-receipt-icon"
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
          size={17}
          strokeWidth={1.8}
        />
      </motion.div>

      <div className="fusion-sync-web-receipt-information">
        <strong>
          {SYNC_DEMO_DATA.description}
        </strong>

        <span>
          {isReceived
            ? "Recebimento registrado"
            : "Recebimento pendente"}
        </span>
      </div>

      <strong className="fusion-sync-web-receipt-amount">
        {isReceived ? "+ " : ""}

        {formatSyncCurrency(
          SYNC_DEMO_DATA.receiptAmount
        )}
      </strong>
    </motion.div>
  );
}

// ============================================
// CONTEÚDO DO DASHBOARD
// ============================================

function WebDashboard({
  data,
  state,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-web-dashboard">
      <WebDashboardHeader
        state={state}
        isUpdated={data.isUpdated}
        reducedMotion={reducedMotion}
      />

      <WebBalanceCard
        data={data}
        reducedMotion={reducedMotion}
      />

      <WebMetrics
        data={data}
        reducedMotion={reducedMotion}
      />

      <WebBalanceChart
        isUpdated={data.isUpdated}
        reducedMotion={reducedMotion}
      />

      <WebReceipt
        data={data}
        reducedMotion={reducedMotion}
      />
    </div>
  );
}

// ============================================
// ILUMINAÇÃO DE SINCRONIZAÇÃO
// ============================================

function WebSyncGlow({
  state,
  reducedMotion,
}) {
  const isSyncing =
    state === SYNC_STATES.SYNCING;

  const isSuccess =
    state === SYNC_STATES.SUCCESS;

  return (
    <motion.div
      className={[
        "fusion-sync-web-glow",

        isSuccess
          ? "is-success"
          : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-hidden="true"
      initial={false}
      animate={{
        opacity: isSyncing
          ? 0.9
          : isSuccess
            ? 0.65
            : 0.25,

        scale:
          isSyncing && !reducedMotion
            ? 1.06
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

function WebDeviceLabel({
  isUpdated,
}) {
  return (
    <div className="fusion-sync-web-device-label">
      <Monitor
        size={16}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <strong>Finity Web</strong>

      <span className="fusion-sync-web-device-divider" />

      <span
        className={[
          "fusion-sync-web-device-status",

          isUpdated
            ? "is-updated"
            : "",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        <span
          className="fusion-sync-web-device-dot"
          aria-hidden="true"
        />

        {isUpdated
          ? "Atualizado"
          : "Conectado"}
      </span>
    </div>
  );
}

// ============================================
// FINITY SYNC — WEB PREVIEW
// ============================================

export default function SyncWebPreview({
  data = DEFAULT_DATA,

  state = SYNC_STATES.IDLE,
}) {
  const reducedMotion = Boolean(
    useReducedMotion()
  );

  const className = [
    "fusion-sync-web-preview",

    state === SYNC_STATES.SYNCING
      ? "is-syncing"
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
      aria-label="Demonstração do Finity Web"
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              x: -30,
              y: 15,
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

        ease: EASE,
      }}
    >
      <div className="fusion-sync-web-device">
        {/* Iluminação externa */}

        <WebSyncGlow
          state={state}
          reducedMotion={reducedMotion}
        />

        {/* Estrutura do navegador */}

        <div className="fusion-sync-web-frame">
          <BrowserToolbar />

          <div className="fusion-sync-web-screen">
            <WebSidebar />

            <WebDashboard
              data={data}
              state={state}
              reducedMotion={reducedMotion}
            />
          </div>

          <div
            className="fusion-sync-web-reflection"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Identificação do dispositivo */}

      <WebDeviceLabel
        isUpdated={data.isUpdated}
      />
    </motion.div>
  );
}
