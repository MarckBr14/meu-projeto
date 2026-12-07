
import { useId } from "react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  SYNC_STATES,
} from "../../../hooks/useSyncSimulation";

// ============================================
// FINITY SYNC — CONFIGURAÇÕES
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// CORES DAS CONEXÕES
// ============================================

const CONNECTION_COLORS = Object.freeze({
  idle: "#7955F5",
  active: "#A995FF",
  success: "#4ADE80",
  pulse: "#F0ECFF",
});

// ============================================
// TRAJETOS — DESKTOP
// ============================================

// Disposição:
//
// Web ← Sync Core ← Mobile
//
// Os caminhos começam na origem dos dados
// e terminam no destino da transmissão.

const DESKTOP_CONNECTIONS = Object.freeze([
  {
    id: "mobile",

    path:
      "M 1000 160 " +
      "C 920 160, 900 120, 820 120 " +
      "S 700 160, 600 160",

    start: {
      x: 1000,
      y: 160,
    },

    end: {
      x: 600,
      y: 160,
    },

    activeState:
      SYNC_STATES.TRANSMITTING,

    duration: 0.75,
  },

  {
    id: "web",

    path:
      "M 600 160 " +
      "C 500 160, 480 120, 400 120 " +
      "S 280 160, 200 160",

    start: {
      x: 600,
      y: 160,
    },

    end: {
      x: 200,
      y: 160,
    },

    activeState:
      SYNC_STATES.SYNCING,

    duration: 0.9,
  },
]);

// ============================================
// TRAJETOS — MOBILE
// ============================================

// Disposição vertical:
//
// Mobile
//    ↓
// Sync Core
//    ↓
// Web

const MOBILE_CONNECTIONS = Object.freeze([
  {
    id: "mobile",

    path:
      "M 160 0 " +
      "C 160 80, 200 90, 200 140 " +
      "S 160 220, 160 300",

    start: {
      x: 160,
      y: 0,
    },

    end: {
      x: 160,
      y: 300,
    },

    activeState:
      SYNC_STATES.TRANSMITTING,

    duration: 0.75,
  },

  {
    id: "web",

    path:
      "M 160 300 " +
      "C 160 380, 120 390, 120 440 " +
      "S 160 520, 160 600",

    start: {
      x: 160,
      y: 300,
    },

    end: {
      x: 160,
      y: 600,
    },

    activeState:
      SYNC_STATES.SYNCING,

    duration: 0.9,
  },
]);

// ============================================
// ESTADO VISUAL DA CONEXÃO
// ============================================

function getConnectionStatus(
  connection,
  state
) {
  if (state === SYNC_STATES.SUCCESS) {
    return "success";
  }

  if (
    state === connection.activeState
  ) {
    return "active";
  }

  // A transmissão do Mobile já terminou
  // quando o núcleo começa a atualizar o Web.

  if (
    connection.id === "mobile" &&
    state === SYNC_STATES.SYNCING
  ) {
    return "success";
  }

  return "idle";
}

// ============================================
// DEFINIÇÕES SVG
// ============================================

function ConnectionDefinitions({
  glowId,
}) {
  return (
    <defs>
      <filter
        id={glowId}
        x="-50%"
        y="-50%"
        width="200%"
        height="200%"
      >
        <feGaussianBlur
          stdDeviation="3"
          result="blur"
        />

        <feMerge>
          <feMergeNode in="blur" />

          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
}

// ============================================
// CAMADA DE ILUMINAÇÃO
// ============================================

function ConnectionGlow({
  path,
  color,
  status,
  reducedMotion,
}) {
  const isActive =
    status === "active";

  const isSuccess =
    status === "success";

  const opacity = isActive
    ? 0.22
    : isSuccess
      ? 0.12
      : 0.035;

  return (
    <motion.path
      className="fusion-sync-connection-glow"
      d={path}
      fill="none"
      stroke={color}
      strokeWidth={isActive ? 14 : 10}
      strokeLinecap="round"
      initial={false}
      animate={{
        opacity,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.3,
        ease: EASE,
      }}
    />
  );
}

// ============================================
// TRILHA BASE
// ============================================

function ConnectionTrack({
  path,
  color,
  status,
  reducedMotion,
}) {
  const isIdle =
    status === "idle";

  return (
    <motion.path
      className="fusion-sync-connection-track"
      d={path}
      fill="none"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeDasharray="4 8"
      initial={false}
      animate={{
        opacity: isIdle ? 0.2 : 0.55,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.3,
        ease: EASE,
      }}
    />
  );
}

// ============================================
// LINHA PRINCIPAL
// ============================================

function ConnectionLine({
  path,
  color,
  status,
  reducedMotion,
}) {
  const isActive =
    status === "active";

  const isSuccess =
    status === "success";

  return (
    <motion.path
      className="fusion-sync-connection-line"
      d={path}
      fill="none"
      strokeLinecap="round"
      initial={false}
      animate={{
        stroke: color,

        strokeWidth: isActive
          ? 2.5
          : 1.5,

        opacity: isActive
          ? 0.85
          : isSuccess
            ? 0.65
            : 0.2,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.3,
        ease: EASE,
      }}
    />
  );
}

// ============================================
// PULSO DE TRANSFERÊNCIA
// ============================================

function ConnectionPulse({
  connection,
  glowId,
  reducedMotion,
}) {
  if (reducedMotion) {
    return null;
  }

  return (
    <g className="fusion-sync-connection-pulse">
      {/* Halo do pulso */}

      <motion.path
        d={connection.path}
        fill="none"
        stroke="#A995FF"
        strokeWidth={9}
        strokeLinecap="round"
        filter={`url(#${glowId})`}
        initial={{
          pathLength: 0.12,
          pathOffset: 0,
          opacity: 0,
        }}
        animate={{
          pathLength: 0.12,

          pathOffset: [0, 0.88],

          opacity: [
            0,
            0.55,
            0.55,
            0,
          ],
        }}
        transition={{
          duration:
            connection.duration,

          ease: "linear",

          opacity: {
            duration:
              connection.duration,

            times: [
              0,
              0.15,
              0.85,
              1,
            ],
          },
        }}
      />

      {/* Núcleo luminoso do pulso */}

      <motion.path
        d={connection.path}
        fill="none"
        stroke={CONNECTION_COLORS.pulse}
        strokeWidth={3}
        strokeLinecap="round"
        initial={{
          pathLength: 0.07,
          pathOffset: 0,
          opacity: 0,
        }}
        animate={{
          pathLength: 0.07,

          pathOffset: [0, 0.93],

          opacity: [
            0,
            1,
            1,
            0,
          ],
        }}
        transition={{
          duration:
            connection.duration,

          ease: "linear",

          opacity: {
            duration:
              connection.duration,

            times: [
              0,
              0.1,
              0.9,
              1,
            ],
          },
        }}
      />
    </g>
  );
}

// ============================================
// PONTO DE CONEXÃO
// ============================================

function ConnectionEndpoint({
  point,
  color,
  status,
  reducedMotion,
}) {
  const isActive =
    status === "active";

  const isSuccess =
    status === "success";

  const isHighlighted =
    isActive || isSuccess;

  return (
    <g className="fusion-sync-connection-endpoint">
      {/* Halo externo */}

      <motion.circle
        cx={point.x}
        cy={point.y}
        fill={color}
        initial={false}
        animate={{
          r: isHighlighted ? 11 : 7,

          opacity: isHighlighted
            ? 0.18
            : 0.06,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.3,
          ease: EASE,
        }}
      />

      {/* Anel intermediário */}

      <motion.circle
        cx={point.x}
        cy={point.y}
        r={6}
        fill="none"
        stroke={color}
        strokeWidth={1}
        initial={false}
        animate={{
          opacity: isHighlighted
            ? 0.8
            : 0.3,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.3,
        }}
      />

      {/* Ponto central */}

      <motion.circle
        cx={point.x}
        cy={point.y}
        fill={color}
        initial={false}
        animate={{
          r: isHighlighted ? 3.5 : 2.5,

          opacity: isHighlighted
            ? 1
            : 0.45,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.3,
        }}
      />
    </g>
  );
}

// ============================================
// CONEXÃO INDIVIDUAL
// ============================================

function SyncConnection({
  connection,
  state,
  glowId,
  reducedMotion,
}) {
  const status = getConnectionStatus(
    connection,
    state
  );

  const color =
    CONNECTION_COLORS[status];

  const isActive =
    status === "active";

  const className = [
    "fusion-sync-connection",

    `fusion-sync-connection--${connection.id}`,

    `fusion-sync-connection--${status}`,
  ].join(" ");

  return (
    <g className={className}>
      {/* Iluminação difusa */}

      <ConnectionGlow
        path={connection.path}
        color={color}
        status={status}
        reducedMotion={reducedMotion}
      />

      {/* Trilha tecnológica */}

      <ConnectionTrack
        path={connection.path}
        color={color}
        status={status}
        reducedMotion={reducedMotion}
      />

      {/* Linha principal */}

      <ConnectionLine
        path={connection.path}
        color={color}
        status={status}
        reducedMotion={reducedMotion}
      />

      {/* Pulso direcional */}

      {isActive && (
        <ConnectionPulse
          key={`${connection.id}-${state}`}
          connection={connection}
          glowId={glowId}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Origem */}

      <ConnectionEndpoint
        point={connection.start}
        color={color}
        status={status}
        reducedMotion={reducedMotion}
      />

      {/* Destino */}

      <ConnectionEndpoint
        point={connection.end}
        color={color}
        status={status}
        reducedMotion={reducedMotion}
      />
    </g>
  );
}

// ============================================
// REDE DE CONEXÕES
// ============================================

function ConnectionNetwork({
  connections,
  state,
  reducedMotion,
  orientation,
  viewBox,
}) {
  // Identificador único para evitar conflitos
  // entre os filtros SVG das duas orientações.

  const uniqueId = useId();

  const glowId =
    `fusion-sync-glow-${orientation}-` +
    uniqueId.replace(
      /[^a-zA-Z0-9_-]/g,
      ""
    );

  const className = [
    "fusion-sync-network",

    `fusion-sync-network--${orientation}`,
  ].join(" ");

  return (
    <svg
      className={className}
      viewBox={viewBox}
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <ConnectionDefinitions
        glowId={glowId}
      />

      {connections.map((connection) => (
        <SyncConnection
          key={connection.id}
          connection={connection}
          state={state}
          glowId={glowId}
          reducedMotion={reducedMotion}
        />
      ))}
    </svg>
  );
}

// ============================================
// FINITY SYNC — CONNECTIONS
// ============================================

export default function SyncConnections({
  state = SYNC_STATES.IDLE,
}) {
  const reducedMotion = Boolean(
    useReducedMotion()
  );

  return (
    <div
      className="fusion-sync-connections"
      aria-hidden="true"
    >
      {/* Conexões horizontais */}

      <ConnectionNetwork
        connections={DESKTOP_CONNECTIONS}
        state={state}
        reducedMotion={reducedMotion}
        orientation="desktop"
        viewBox="0 0 1200 320"
      />

      {/* Conexões verticais */}

      <ConnectionNetwork
        connections={MOBILE_CONNECTIONS}
        state={state}
        reducedMotion={reducedMotion}
        orientation="mobile"
        viewBox="0 0 320 600"
      />
    </div>
  );
}
