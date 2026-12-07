
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  CheckCircle2,
  RefreshCw,
  Radio,
  Zap,
} from "lucide-react";

import {
  SYNC_STATES,
} from "../../../hooks/useSyncSimulation";

import finityLogo from "../../../assets/brand/finity-logo-transparent.png";

// ============================================
// FINITY SYNC — CONFIGURAÇÕES
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// CONFIGURAÇÕES DOS ESTADOS
// ============================================

const CORE_STATES = Object.freeze({
  [SYNC_STATES.IDLE]: {
    label: "Pronto para sincronizar",
    icon: Radio,
    tone: "primary",
    intensity: 0.35,
    orbitDuration: 24,
    pulseDuration: 4,
    active: false,
  },

  [SYNC_STATES.PROCESSING]: {
    label: "Processando operação",
    icon: Zap,
    tone: "primary",
    intensity: 0.65,
    orbitDuration: 8,
    pulseDuration: 2,
    active: true,
  },

  [SYNC_STATES.TRANSMITTING]: {
    label: "Recebendo informações",
    icon: Radio,
    tone: "primary",
    intensity: 0.85,
    orbitDuration: 5,
    pulseDuration: 1.5,
    active: true,
  },

  [SYNC_STATES.SYNCING]: {
    label: "Sincronizando dispositivos",
    icon: RefreshCw,
    tone: "primary",
    intensity: 1,
    orbitDuration: 4,
    pulseDuration: 1.2,
    active: true,
  },

  [SYNC_STATES.SUCCESS]: {
    label: "Sincronização concluída",
    icon: CheckCircle2,
    tone: "success",
    intensity: 0.55,
    orbitDuration: 24,
    pulseDuration: 4,
    active: false,
  },
});

// ============================================
// CONFIGURAÇÕES DOS ANÉIS ORBITAIS
// ============================================

const CORE_ORBITS = Object.freeze([
  {
    id: "inner",
    direction: 1,
    durationMultiplier: 1,
    initialRotation: 0,
    particles: 1,
  },
  {
    id: "middle",
    direction: -1,
    durationMultiplier: 1.4,
    initialRotation: 45,
    particles: 2,
  },
  {
    id: "outer",
    direction: 1,
    durationMultiplier: 1.8,
    initialRotation: 90,
    particles: 2,
  },
]);

// ============================================
// ILUMINAÇÃO DO NÚCLEO
// ============================================

function CoreHalo({
  configuration,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-core-lighting">
      <motion.div
        className="fusion-sync-core-halo"
        initial={false}
        animate={{
          opacity: configuration.intensity,

          scale: reducedMotion
            ? 1
            : configuration.active
              ? 1.2
              : 1,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.6,
          ease: EASE,
        }}
      />

      <div
        className="fusion-sync-core-inner-glow"
      />
    </div>
  );
}

// ============================================
// PARTÍCULAS ORBITAIS
// ============================================

function OrbitParticles({
  quantity,
}) {
  return Array.from(
    { length: quantity },
    (_, index) => (
      <span
        key={index}
        className={[
          "fusion-sync-core-orbit-particle",
          `fusion-sync-core-orbit-particle--${index + 1}`,
        ].join(" ")}
      />
    )
  );
}

// ============================================
// ANEL ORBITAL INDIVIDUAL
// ============================================

function CoreOrbit({
  orbit,
  configuration,
  reducedMotion,
}) {
  const className = [
    "fusion-sync-core-orbit",
    `fusion-sync-core-orbit--${orbit.id}`,
  ].join(" ");

  const duration =
    configuration.orbitDuration *
    orbit.durationMultiplier;

  const rotation = orbit.initialRotation;

  return (
    <motion.div
      className={className}
      initial={{
        rotate: rotation,
      }}
      animate={{
        rotate: reducedMotion
          ? rotation
          : [
              rotation,
              rotation + 360 * orbit.direction,
            ],
      }}
      transition={
        reducedMotion
          ? {
              duration: 0,
            }
          : {
              duration,
              repeat: Infinity,
              ease: "linear",
            }
      }
    >
      <OrbitParticles
        quantity={orbit.particles}
      />
    </motion.div>
  );
}

// ============================================
// CAMADA DE ANÉIS ORBITAIS
// ============================================

function CoreOrbits({
  configuration,
  reducedMotion,
  state,
}) {
  return (
    <div className="fusion-sync-core-orbits">
      {/* Anel estrutural estático */}

      <div
        className="fusion-sync-core-static-ring"
      />

      {/* Anéis orbitais animados */}

      {CORE_ORBITS.map((orbit) => (
        <CoreOrbit
          key={`${state}-${orbit.id}`}
          orbit={orbit}
          configuration={configuration}
          reducedMotion={reducedMotion}
        />
      ))}
    </div>
  );
}

// ============================================
// PULSOS DE ENERGIA
// ============================================

function CorePulse({
  configuration,
  reducedMotion,
  state,
}) {
  if (reducedMotion) {
    return null;
  }

  return (
    <div className="fusion-sync-core-pulses">
      {[0, 1].map((index) => (
        <motion.div
          key={`${state}-${index}`}
          className="fusion-sync-core-pulse"
          initial={{
            scale: 1,
            opacity: 0,
          }}
          animate={{
            scale: [1, 1.3, 1.8],

            opacity: [
              0,
              configuration.active
                ? 0.65
                : 0.25,
              0,
            ],
          }}
          transition={{
            duration:
              configuration.pulseDuration,

            delay:
              index *
              configuration.pulseDuration *
              0.5,

            times: [0, 0.25, 1],

            repeat: Infinity,

            ease: "easeOut",
          }}
        />
      ))}
    </div>
  );
}

// ============================================
// CONFIRMAÇÃO DE SINCRONIZAÇÃO
// ============================================

function CoreSuccessIndicator({
  isSuccess,
  reducedMotion,
}) {
  return (
    <AnimatePresence>
      {isSuccess && (
        <motion.div
          className="fusion-sync-core-success"
          initial={
            reducedMotion
              ? false
              : {
                  opacity: 0,
                  scale: 0.4,
                }
          }
          animate={{
            opacity: 1,
            scale: 1,
          }}
          exit={{
            opacity: 0,
            scale: reducedMotion ? 1 : 0.8,
          }}
          transition={
            reducedMotion
              ? {
                  duration: 0,
                }
              : {
                  type: "spring",
                  stiffness: 300,
                  damping: 20,
                }
          }
        >
          <CheckCircle2
            size={22}
            strokeWidth={2}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ============================================
// EMBLEMA PRINCIPAL
// ============================================

function CoreEmblem({
  configuration,
  isSuccess,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-core-emblem">
      {/* Estrutura externa */}

      <div
        className="fusion-sync-core-emblem-border"
      />

      {/* Superfície central */}

      <motion.div
        className="fusion-sync-core-emblem-surface"
        initial={false}
        animate={{
          scale:
            configuration.active &&
            !reducedMotion
              ? 1.04
              : 1,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.4,
          ease: EASE,
        }}
      >
        <div
          className="fusion-sync-core-emblem-reflection"
        />

        {/* Logo original do Finity */}

        <img
          className="fusion-sync-core-logo"
          src={finityLogo}
          alt=""
          draggable={false}
        />
      </motion.div>

      {/* Indicador de sucesso */}

      <CoreSuccessIndicator
        isSuccess={isSuccess}
        reducedMotion={reducedMotion}
      />
    </div>
  );
}

// ============================================
// INDICADOR VISUAL DE ESTADO
// ============================================

function CoreStatusIcon({
  configuration,
  reducedMotion,
  state,
}) {
  const Icon = configuration.icon;

  const shouldRotate =
    state === SYNC_STATES.SYNCING &&
    !reducedMotion;

  return (
    <motion.span
      className="fusion-sync-core-status-icon"
      initial={false}
      animate={{
        rotate: shouldRotate
          ? [0, 360]
          : 0,
      }}
      transition={
        shouldRotate
          ? {
              duration: 1.5,
              repeat: Infinity,
              ease: "linear",
            }
          : {
              duration: 0,
            }
      }
    >
      <Icon
        size={13}
        strokeWidth={2}
      />
    </motion.span>
  );
}

// ============================================
// STATUS DO NÚCLEO
// ============================================

function CoreStatus({
  configuration,
  reducedMotion,
  state,
}) {
  return (
    <div className="fusion-sync-core-information">
      <span className="fusion-sync-core-name">
        Finity Sync Core
      </span>

      <div
        className="fusion-sync-core-status-container"
      >
        <AnimatePresence
          mode="wait"
          initial={false}
        >
          <motion.div
            key={state}
            className="fusion-sync-core-status"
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
              y: reducedMotion ? 0 : -5,
            }}
            transition={{
              duration: reducedMotion ? 0 : 0.18,
              ease: EASE,
            }}
          >
            <CoreStatusIcon
              configuration={configuration}
              reducedMotion={reducedMotion}
              state={state}
            />

            <span>
              {configuration.label}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

// ============================================
// FINITY SYNC — CORE
// ============================================

export default function SyncCore({
  state = SYNC_STATES.IDLE,
}) {
  const reducedMotion = Boolean(
    useReducedMotion()
  );

  const configuration =
    CORE_STATES[state] ??
    CORE_STATES[SYNC_STATES.IDLE];

  const isSuccess =
    state === SYNC_STATES.SUCCESS;

  const className = [
    "fusion-sync-core",

    `fusion-sync-core--${configuration.tone}`,

    configuration.active
      ? "is-active"
      : "",

    isSuccess
      ? "is-success"
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className}>
      {/* Estrutura visual */}

      <div
        className="fusion-sync-core-visual"
        aria-hidden="true"
      >
        <CoreHalo
          configuration={configuration}
          reducedMotion={reducedMotion}
        />

        <CorePulse
          configuration={configuration}
          reducedMotion={reducedMotion}
          state={state}
        />

        <CoreOrbits
          configuration={configuration}
          reducedMotion={reducedMotion}
          state={state}
        />

        <CoreEmblem
          configuration={configuration}
          isSuccess={isSuccess}
          reducedMotion={reducedMotion}
        />
      </div>

      {/* Informações do estado atual */}

      <CoreStatus
        configuration={configuration}
        reducedMotion={reducedMotion}
        state={state}
      />
    </div>
  );
}
