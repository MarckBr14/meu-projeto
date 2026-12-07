
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  Smartphone,
  Radio,
  RefreshCw,
  CheckCircle2,
  Check,
  Workflow,
} from "lucide-react";

import {
  SYNC_STATES,
} from "../../../hooks/useSyncSimulation";

// ============================================
// FINITY SYNC — CONFIGURAÇÕES
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// ETAPAS DA SINCRONIZAÇÃO
// ============================================

const TIMELINE_STEPS = Object.freeze([
  {
    id: "receipt",
    title: "Recebimento",
    description: "Registro no Mobile",
    icon: Smartphone,
  },

  {
    id: "transmission",
    title: "Transmissão",
    description: "Envio ao Sync Core",
    icon: Radio,
  },

  {
    id: "synchronization",
    title: "Sincronização",
    description: "Atualização do Web",
    icon: RefreshCw,
  },

  {
    id: "completion",
    title: "Concluído",
    description: "Dispositivos atualizados",
    icon: CheckCircle2,
  },
]);

// ============================================
// MAPEAMENTO DOS ESTADOS
// ============================================

const STATE_INDEX = Object.freeze({
  [SYNC_STATES.IDLE]: -1,

  [SYNC_STATES.PROCESSING]: 0,

  [SYNC_STATES.TRANSMITTING]: 1,

  [SYNC_STATES.SYNCING]: 2,

  [SYNC_STATES.SUCCESS]: 3,
});

// ============================================
// STATUS DE UMA ETAPA
// ============================================

function getStepStatus({
  index,
  currentIndex,
  isSuccess,
}) {
  if (isSuccess) {
    return "completed";
  }

  if (index < currentIndex) {
    return "completed";
  }

  if (index === currentIndex) {
    return "active";
  }

  return "pending";
}

// ============================================
// CABEÇALHO DA TIMELINE
// ============================================

function TimelineHeader() {
  return (
    <div className="fusion-sync-timeline-header">
      <Workflow
        size={17}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <h3>Jornada da sincronização</h3>
    </div>
  );
}

// ============================================
// LINHA DE CONEXÃO ENTRE ETAPAS
// ============================================

function TimelineConnector({
  completed,
  isSuccess,
  reducedMotion,
}) {
  return (
    <div
      className={[
        "fusion-sync-timeline-connector",

        isSuccess
          ? "is-success"
          : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-hidden="true"
    >
      <motion.span
        className="fusion-sync-timeline-connector-fill"
        initial={false}
        animate={{
          scaleX: completed ? 1 : 0,
          scaleY: completed ? 1 : 0,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.45,
          ease: EASE,
        }}
      />
    </div>
  );
}

// ============================================
// HALO DA ETAPA ATUAL
// ============================================

function TimelineStepHalo({
  isActive,
  reducedMotion,
}) {
  if (!isActive || reducedMotion) {
    return null;
  }

  return (
    <motion.span
      className="fusion-sync-timeline-step-halo"
      aria-hidden="true"
      initial={{
        opacity: 0,
        scale: 1,
      }}
      animate={{
        opacity: [0, 0.45, 0],
        scale: [1, 1.15, 1.55],
      }}
      transition={{
        duration: 1.8,
        repeat: Infinity,
        ease: "easeOut",
      }}
    />
  );
}

// ============================================
// ÍCONE DA ETAPA
// ============================================

function TimelineStepIcon({
  step,
  status,
  reducedMotion,
}) {
  const isCompleted =
    status === "completed";

  const isActive =
    status === "active";

  const Icon = isCompleted
    ? Check
    : step.icon;

  const shouldRotate =
    isActive &&
    step.id === "synchronization" &&
    !reducedMotion;

  return (
    <div className="fusion-sync-timeline-step-symbol">
      <TimelineStepHalo
        isActive={isActive}
        reducedMotion={reducedMotion}
      />

      <motion.div
        className="fusion-sync-timeline-step-circle"
        initial={false}
        animate={{
          scale:
            isActive && !reducedMotion
              ? 1.08
              : 1,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.3,
          ease: EASE,
        }}
      >
        <AnimatePresence
          mode="wait"
          initial={false}
        >
          <motion.span
            key={status}
            className="fusion-sync-timeline-step-icon"
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    scale: 0.7,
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
            transition={{
              duration: reducedMotion ? 0 : 0.18,
            }}
          >
            <motion.span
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
                size={21}
                strokeWidth={1.9}
                aria-hidden="true"
              />
            </motion.span>
          </motion.span>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

// ============================================
// INFORMAÇÕES DA ETAPA
// ============================================

function TimelineStepInformation({
  step,
  status,
}) {
  const statusLabel = {
    pending: "Aguardando",
    active: "Em andamento",
    completed: "Finalizado",
  }[status];

  return (
    <div className="fusion-sync-timeline-step-information">
      <strong className="fusion-sync-timeline-step-title">
        {step.title}
      </strong>

      <span className="fusion-sync-timeline-step-description">
        {step.description}
      </span>

      <span className="fusion-sync-timeline-step-status">
        {statusLabel}
      </span>
    </div>
  );
}

// ============================================
// ETAPA INDIVIDUAL
// ============================================

function TimelineStep({
  step,
  index,
  currentIndex,
  isSuccess,
  reducedMotion,
}) {
  const status = getStepStatus({
    index,
    currentIndex,
    isSuccess,
  });

  const isActive =
    status === "active";

  const hasConnector =
    index < TIMELINE_STEPS.length - 1;

  const connectorCompleted =
    isSuccess || index < currentIndex;

  const className = [
    "fusion-sync-timeline-step",

    `fusion-sync-timeline-step--${status}`,
  ].join(" ");

  return (
    <li
      className={className}
      aria-current={
        isActive ? "step" : undefined
      }
    >
      <div className="fusion-sync-timeline-step-visual">
        <TimelineStepIcon
          step={step}
          status={status}
          reducedMotion={reducedMotion}
        />

        {hasConnector && (
          <TimelineConnector
            completed={connectorCompleted}
            isSuccess={isSuccess}
            reducedMotion={reducedMotion}
          />
        )}
      </div>

      <TimelineStepInformation
        step={step}
        status={status}
      />
    </li>
  );
}

// ============================================
// RESUMO DA TIMELINE
// ============================================

function TimelineSummary({
  currentIndex,
  isSuccess,
}) {
  const completedSteps = isSuccess
    ? TIMELINE_STEPS.length
    : Math.max(0, currentIndex);

  return (
    <div className="fusion-sync-timeline-summary">
      <span className="fusion-sync-timeline-summary-dot" />

      <span>
        {completedSteps} de{" "}
        {TIMELINE_STEPS.length} etapas concluídas
      </span>
    </div>
  );
}

// ============================================
// FINITY SYNC — TIMELINE
// ============================================

export default function SyncTimeline({
  state = SYNC_STATES.IDLE,
}) {
  const reducedMotion = Boolean(
    useReducedMotion()
  );

  const currentIndex =
    STATE_INDEX[state] ?? -1;

  const isSuccess =
    state === SYNC_STATES.SUCCESS;

  const className = [
    "fusion-sync-timeline",

    isSuccess
      ? "is-success"
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <motion.div
      className={className}
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 20,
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
        delay: reducedMotion ? 0 : 0.1,
        ease: EASE,
      }}
    >
      <div className="fusion-sync-timeline-heading">
        <TimelineHeader />

        <TimelineSummary
          currentIndex={currentIndex}
          isSuccess={isSuccess}
        />
      </div>

      <ol
        className="fusion-sync-timeline-steps"
        aria-label="Etapas da sincronização"
      >
        {TIMELINE_STEPS.map((step, index) => (
          <TimelineStep
            key={step.id}
            step={step}
            index={index}
            currentIndex={currentIndex}
            isSuccess={isSuccess}
            reducedMotion={reducedMotion}
          />
        ))}
      </ol>
    </motion.div>
  );
}
