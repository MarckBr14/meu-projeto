
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  Play,
  RotateCcw,
  Zap,
  Radio,
  RefreshCw,
  LoaderCircle,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

import {
  SYNC_STATES,
} from "../../../hooks/useSyncSimulation";

// ============================================
// FINITY SYNC — CONFIGURAÇÕES
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// CONFIGURAÇÕES DOS ESTADOS
// ============================================

const CONTROL_STATES = Object.freeze({
  [SYNC_STATES.IDLE]: {
    label: "Pronto para iniciar",
    description:
      "Simule um recebimento e acompanhe a conexão entre os dispositivos.",
    buttonLabel: "Iniciar simulação",
    icon: Radio,
    buttonIcon: Play,
    progress: 0,
    busy: false,
  },

  [SYNC_STATES.PROCESSING]: {
    label: "Processando recebimento",
    description:
      "Registrando a operação demonstrativa no Mobile.",
    buttonLabel: "Processando...",
    icon: Zap,
    buttonIcon: LoaderCircle,
    progress: 25,
    busy: true,
  },

  [SYNC_STATES.TRANSMITTING]: {
    label: "Transmitindo informações",
    description:
      "Enviando os dados do Mobile para o Finity Sync Core.",
    buttonLabel: "Transmitindo...",
    icon: Radio,
    buttonIcon: RefreshCw,
    progress: 50,
    busy: true,
  },

  [SYNC_STATES.SYNCING]: {
    label: "Sincronizando dispositivos",
    description:
      "Distribuindo as informações para o sistema Web.",
    buttonLabel: "Sincronizando...",
    icon: RefreshCw,
    buttonIcon: RefreshCw,
    progress: 75,
    busy: true,
  },

  [SYNC_STATES.SUCCESS]: {
    label: "Sincronização concluída",
    description:
      "O recebimento demonstrativo está disponível nos dois dispositivos.",
    buttonLabel: "Simulação concluída",
    icon: CheckCircle2,
    buttonIcon: CheckCircle2,
    progress: 100,
    busy: false,
  },
});

// ============================================
// CABEÇALHO DOS CONTROLES
// ============================================

function ControlsHeader() {
  return (
    <div className="fusion-sync-controls-header">
      <div className="fusion-sync-controls-heading">
        <div
          className="fusion-sync-controls-icon"
          aria-hidden="true"
        >
          <Zap
            size={23}
            strokeWidth={1.8}
          />
        </div>

        <div className="fusion-sync-controls-title">
          <h3>Experimente o Finity Sync</h3>

          <p>
            Uma operação. Todos os dispositivos.
          </p>
        </div>
      </div>

      <span className="fusion-sync-demo-badge">
        <span
          className="fusion-sync-demo-dot"
          aria-hidden="true"
        />

        Demonstração
      </span>
    </div>
  );
}

// ============================================
// ÍCONE ANIMADO
// ============================================

function ControlIcon({
  icon: Icon,
  rotating = false,
  reducedMotion,
  size = 16,
}) {
  const shouldRotate =
    rotating && !reducedMotion;

  return (
    <motion.span
      className="fusion-sync-control-icon"
      aria-hidden="true"
      initial={false}
      animate={{
        rotate: shouldRotate
          ? [0, 360]
          : 0,
      }}
      transition={
        shouldRotate
          ? {
              duration: 1.3,
              repeat: Infinity,
              ease: "linear",
            }
          : {
              duration: 0,
            }
      }
    >
      <Icon
        size={size}
        strokeWidth={2}
      />
    </motion.span>
  );
}

// ============================================
// STATUS ATUAL
// ============================================

function ControlsStatus({
  configuration,
  state,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-controls-status">
      <AnimatePresence
        mode="wait"
        initial={false}
      >
        <motion.div
          key={state}
          className="fusion-sync-controls-status-content"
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
          <ControlIcon
            icon={configuration.icon}
            rotating={
              state === SYNC_STATES.SYNCING
            }
            reducedMotion={reducedMotion}
          />

          <span>{configuration.label}</span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ============================================
// BARRA DE PROGRESSO
// ============================================

function ControlsProgress({
  configuration,
  state,
  reducedMotion,
}) {
  const progress = configuration.progress;

  const isSuccess =
    state === SYNC_STATES.SUCCESS;

  return (
    <div
      className={[
        "fusion-sync-controls-progress",

        isSuccess
          ? "is-success"
          : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="fusion-sync-controls-progress-header">
        <ControlsStatus
          configuration={configuration}
          state={state}
          reducedMotion={reducedMotion}
        />

        <span className="fusion-sync-controls-percentage">
          {progress}%
        </span>
      </div>

      <div
        className="fusion-sync-controls-progress-track"
        role="progressbar"
        aria-label="Progresso da simulação"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        aria-valuetext={`${progress}% — ${configuration.label}`}
      >
        <motion.div
          className="fusion-sync-controls-progress-fill"
          initial={false}
          animate={{
            width: `${progress}%`,
          }}
          transition={{
            duration: reducedMotion ? 0 : 0.5,
            ease: EASE,
          }}
        >
          {configuration.busy &&
            !reducedMotion && (
              <motion.span
                className="fusion-sync-controls-progress-shimmer"
                aria-hidden="true"
                initial={{
                  x: "-100%",
                }}
                animate={{
                  x: ["-100%", "200%"],
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  ease: "linear",
                }}
              />
            )}
        </motion.div>
      </div>

      <p className="fusion-sync-controls-description">
        {configuration.description}
      </p>
    </div>
  );
}

// ============================================
// BOTÃO PRINCIPAL
// ============================================

function StartButton({
  configuration,
  state,
  onStart,
  canStart,
  reducedMotion,
}) {
  const isSuccess =
    state === SYNC_STATES.SUCCESS;

  const isDisabled =
    state !== SYNC_STATES.IDLE ||
    !canStart ||
    typeof onStart !== "function";

  const className = [
    "fusion-sync-start-button",

    configuration.busy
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
      onClick={() => onStart()}
      aria-busy={configuration.busy}
      whileHover={
        !isDisabled && !reducedMotion
          ? {
              y: -2,
            }
          : undefined
      }
      whileTap={
        !isDisabled && !reducedMotion
          ? {
              scale: 0.98,
            }
          : undefined
      }
      transition={{
        duration: reducedMotion ? 0 : 0.2,
      }}
    >
      <ControlIcon
        icon={configuration.buttonIcon}
        rotating={configuration.busy}
        reducedMotion={reducedMotion}
        size={18}
      />

      <span>
        {configuration.buttonLabel}
      </span>
    </motion.button>
  );
}

// ============================================
// BOTÃO DE REINICIALIZAÇÃO
// ============================================

function ResetButton({
  onReset,
  canReset,
  reducedMotion,
}) {
  const isDisabled =
    !canReset ||
    typeof onReset !== "function";

  return (
    <motion.button
      type="button"
      className="fusion-sync-reset-button"
      disabled={isDisabled}
      onClick={() => onReset()}
      whileHover={
        !isDisabled && !reducedMotion
          ? {
              y: -2,
            }
          : undefined
      }
      whileTap={
        !isDisabled && !reducedMotion
          ? {
              scale: 0.98,
            }
          : undefined
      }
      transition={{
        duration: reducedMotion ? 0 : 0.2,
      }}
    >
      <RotateCcw
        size={17}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <span>Reiniciar</span>
    </motion.button>
  );
}

// ============================================
// AÇÕES DA SIMULAÇÃO
// ============================================

function ControlsActions({
  configuration,
  state,
  onStart,
  onReset,
  canStart,
  canReset,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-controls-actions">
      <StartButton
        configuration={configuration}
        state={state}
        onStart={onStart}
        canStart={canStart}
        reducedMotion={reducedMotion}
      />

      <ResetButton
        onReset={onReset}
        canReset={canReset}
        reducedMotion={reducedMotion}
      />
    </div>
  );
}

// ============================================
// AVISO DE SEGURANÇA
// ============================================

function ControlsDisclaimer() {
  return (
    <div className="fusion-sync-controls-disclaimer">
      <ShieldCheck
        size={15}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <span>
        Ambiente demonstrativo.
        Nenhuma operação financeira real.
      </span>
    </div>
  );
}

// ============================================
// FINITY SYNC — CONTROLS
// ============================================

export default function SyncControls({
  state = SYNC_STATES.IDLE,

  onStart,

  onReset,

  canStart = false,

  canReset = false,
}) {
  const reducedMotion = Boolean(
    useReducedMotion()
  );

  const configuration =
    CONTROL_STATES[state] ??
    CONTROL_STATES[SYNC_STATES.IDLE];

  const className = [
    "fusion-sync-controls",

    configuration.busy
      ? "is-processing"
      : "",

    state === SYNC_STATES.SUCCESS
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
              y: 24,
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
      <ControlsHeader />

      <ControlsProgress
        configuration={configuration}
        state={state}
        reducedMotion={reducedMotion}
      />

      <ControlsActions
        configuration={configuration}
        state={state}
        onStart={onStart}
        onReset={onReset}
        canStart={canStart}
        canReset={canReset}
        reducedMotion={reducedMotion}
      />

      <ControlsDisclaimer />
    </motion.div>
  );
}
