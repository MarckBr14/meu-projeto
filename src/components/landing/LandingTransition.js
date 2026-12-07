
import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
} from "lucide-react";

import finityLogo from "../../assets/brand/finity-logo-transparent.png";

import "../../styles/landing/transition.css";

// ============================================
// FINITY FUSION — FINITY FLOW
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// CAMINHOS DO FLUXO
// ============================================

const FLOW_PATHS = [
  {
    id: "outer-left",
    path: "M 40 0 V 45 C 40 145 600 65 600 280",
    duration: 5.8,
    delay: 0,
  },
  {
    id: "middle-left",
    path: "M 230 0 V 65 C 230 160 600 100 600 280",
    duration: 4.8,
    delay: 0.6,
  },
  {
    id: "inner-left",
    path: "M 420 0 V 85 C 420 180 600 140 600 280",
    duration: 4.2,
    delay: 1.2,
  },
  {
    id: "center",
    path: "M 600 0 V 280",
    duration: 3.8,
    delay: 0.4,
  },
  {
    id: "inner-right",
    path: "M 780 0 V 85 C 780 180 600 140 600 280",
    duration: 4.2,
    delay: 1.6,
  },
  {
    id: "middle-right",
    path: "M 970 0 V 65 C 970 160 600 100 600 280",
    duration: 4.8,
    delay: 0.8,
  },
  {
    id: "outer-right",
    path: "M 1160 0 V 45 C 1160 145 600 65 600 280",
    duration: 5.8,
    delay: 0.3,
  },
];

// ============================================
// ORIGENS DAS INFORMAÇÕES
// ============================================

const FLOW_SOURCES = [
  {
    id: "income",
    icon: ArrowDownLeft,
    label: "Receitas",
  },
  {
    id: "movements",
    icon: ArrowLeftRight,
    label: "Movimentações",
  },
  {
    id: "expenses",
    icon: ArrowUpRight,
    label: "Despesas",
  },
];

// ============================================
// CAMINHO INDIVIDUAL
// ============================================

function FlowPath({
  flow,
  reducedMotion,
}) {
  return (
    <g>
      {/* Caminho permanente */}

      <path
        d={flow.path}
        fill="none"
        stroke="url(#fusion-flow-gradient)"
        strokeWidth="1.2"
        vectorEffect="non-scaling-stroke"
      />

      {/* Pulso luminoso */}

      {!reducedMotion && (
        <motion.path
          d={flow.path}
          fill="none"
          stroke="#C4B5FD"
          strokeWidth="2.2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={{
            pathLength: 0.08,
            pathOffset: 0,
            opacity: 0,
          }}
          animate={{
            pathLength: 0.08,
            pathOffset: [0, 0.92],
            opacity: [0, 1, 1, 0],
          }}
          transition={{
            duration: flow.duration,
            delay: flow.delay,
            repeat: Infinity,
            repeatDelay: 0.5,
            ease: "linear",
            opacity: {
              times: [0, 0.15, 0.85, 1],
              duration: flow.duration,
              repeat: Infinity,
              repeatDelay: 0.5,
              delay: flow.delay,
            },
          }}
        />
      )}
    </g>
  );
}

// ============================================
// REDE DE FLUXOS
// ============================================

function FlowNetwork() {
  const reducedMotion = useReducedMotion();

  return (
    <svg
      className="fusion-flow-network"
      viewBox="0 0 1200 280"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="fusion-flow-gradient"
          x1="0"
          y1="0"
          x2="0"
          y2="280"
          gradientUnits="userSpaceOnUse"
        >
          <stop
            offset="0%"
            stopColor="#7955F5"
            stopOpacity="0"
          />

          <stop
            offset="25%"
            stopColor="#7955F5"
            stopOpacity="0.3"
          />

          <stop
            offset="65%"
            stopColor="#A995FF"
            stopOpacity="0.5"
          />

          <stop
            offset="100%"
            stopColor="#C4B5FD"
            stopOpacity="0.85"
          />
        </linearGradient>
      </defs>

      {FLOW_PATHS.map((flow) => (
        <FlowPath
          key={flow.id}
          flow={flow}
          reducedMotion={reducedMotion}
        />
      ))}
    </svg>
  );
}

// ============================================
// IDENTIFICAÇÃO DAS ORIGENS
// ============================================

function FlowSources() {
  const reducedMotion = useReducedMotion();

  return (
    <div className="fusion-flow-sources">
      {FLOW_SOURCES.map((source, index) => {
        const Icon = source.icon;

        return (
          <motion.div
            key={source.id}
            className={`
              fusion-flow-source
              fusion-flow-source--${source.id}
            `}
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: -12,
                  }
            }
            whileInView={{
              opacity: 1,
              y: 0,
            }}
            viewport={{
              once: true,
              amount: 0.2,
            }}
            transition={{
              duration: reducedMotion ? 0 : 0.7,
              delay: reducedMotion
                ? 0
                : index * 0.15,
              ease: EASE,
            }}
          >
            <Icon
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span>{source.label}</span>
          </motion.div>
        );
      })}
    </div>
  );
}

// ============================================
// MENSAGEM CENTRAL
// ============================================

function FlowMessage() {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className="fusion-flow-message"
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 12,
            }
      }
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.2,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.8,
        ease: EASE,
      }}
    >
      <span>Tudo se conecta</span>
    </motion.div>
  );
}

// ============================================
// NÚCLEO FINITY
// ============================================

function FlowCore() {
  const reducedMotion = useReducedMotion();

  return (
    <div className="fusion-flow-core">
      <motion.div
        className="fusion-flow-core-halo"
        animate={
          reducedMotion
            ? {
                scale: 1,
                opacity: 0.5,
              }
            : {
                scale: [1, 1.25, 1],
                opacity: [0.3, 0.65, 0.3],
              }
        }
        transition={
          reducedMotion
            ? { duration: 0 }
            : {
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut",
              }
        }
        aria-hidden="true"
      />

      <div
        className="fusion-flow-core-ring"
        aria-hidden="true"
      />

      <div className="fusion-flow-core-emblem">
        <img
          src={finityLogo}
          alt="Finity"
          draggable={false}
          decoding="async"
        />
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function LandingTransition() {
  return (
    <div className="fusion-landing-transition fusion-flow">
      <div
        className="fusion-flow-glow"
        aria-hidden="true"
      />

      <div className="fusion-flow-container">
        <FlowNetwork />

        <FlowSources />

        <FlowMessage />
      </div>

      <div
        className="fusion-flow-boundary"
        aria-hidden="true"
      />

      <FlowCore />

      <div
        className="fusion-flow-connection"
        aria-hidden="true"
      />
    </div>
  );
}
