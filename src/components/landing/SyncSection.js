
import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  RefreshCw,
  Monitor,
  Smartphone,
  Cloud,
  Layers3,
  ShieldCheck,
} from "lucide-react";

import useSyncSimulation, {
  SYNC_STATES,
} from "../../hooks/useSyncSimulation";

import SyncBackground from "./sync/SyncBackground";
import SyncCore from "./sync/SyncCore";
import SyncConnections from "./sync/SyncConnections";
import SyncWebPreview from "./sync/SyncWebPreview";
import SyncMobilePreview from "./sync/SyncMobilePreview";
import SyncControls from "./sync/SyncControls";
import SyncTimeline from "./sync/SyncTimeline";

import "../../styles/landing/sync.css";

// ============================================
// FINITY SYNC — CONFIGURAÇÕES
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// BENEFÍCIOS DO ECOSSISTEMA
// ============================================

const SYNC_BENEFITS = Object.freeze([
  {
    id: "platforms",
    icon: Layers3,
    title: "Uma única plataforma",
    description:
      "Uma experiência integrada entre Web e Mobile.",
  },

  {
    id: "connection",
    icon: Cloud,
    title: "Informações conectadas",
    description:
      "Seus dados financeiros em um mesmo ecossistema.",
  },

  {
    id: "mobility",
    icon: Smartphone,
    title: "Liberdade para gerenciar",
    description:
      "Acompanhe seu negócio onde você estiver.",
  },
]);

// ============================================
// MENSAGENS DE ACESSIBILIDADE
// ============================================

const SYNC_ANNOUNCEMENTS = Object.freeze({
  [SYNC_STATES.IDLE]:
    "Simulação pronta para iniciar.",

  [SYNC_STATES.PROCESSING]:
    "Processando recebimento demonstrativo no Mobile.",

  [SYNC_STATES.TRANSMITTING]:
    "Mobile atualizado. Transmitindo informações.",

  [SYNC_STATES.SYNCING]:
    "Sincronizando informações com o sistema Web.",

  [SYNC_STATES.SUCCESS]:
    "Simulação concluída. Os dois dispositivos foram atualizados.",
});

// ============================================
// ANIMAÇÕES DO CABEÇALHO
// ============================================

const HEADER_VARIANTS = {
  hidden: {},

  visible: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.05,
    },
  },
};

const ITEM_VARIANTS = {
  hidden: {
    opacity: 0,
    y: 24,
  },

  visible: {
    opacity: 1,
    y: 0,

    transition: {
      duration: 0.85,
      ease: EASE,
    },
  },
};

const REDUCED_VARIANTS = {
  hidden: {
    opacity: 1,
    y: 0,
  },

  visible: {
    opacity: 1,
    y: 0,

    transition: {
      duration: 0,
    },
  },
};

// ============================================
// IDENTIFICAÇÃO DA SEÇÃO
// ============================================

function SyncEyebrow({
  variants,
}) {
  return (
    <motion.div
      className="fusion-sync-eyebrow"
      variants={variants}
    >
      <RefreshCw
        size={15}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <span>Finity Sync</span>
    </motion.div>
  );
}

// ============================================
// TÍTULO PRINCIPAL
// ============================================

function SyncTitle({
  variants,
}) {
  return (
    <motion.h2
      id="fusion-sync-heading"
      className="fusion-sync-title"
      variants={variants}
    >
      <span>Tudo conectado.</span>

      <span className="fusion-sync-title-highlight">
        Onde você estiver.
      </span>
    </motion.h2>
  );
}

// ============================================
// DESCRIÇÃO DA EXPERIÊNCIA
// ============================================

function SyncDescription({
  variants,
}) {
  return (
    <motion.p
      className="fusion-sync-description"
      variants={variants}
    >
      Uma experiência financeira que acompanha
      o ritmo do seu negócio.

      <span>
        Do computador à palma da sua mão,
        suas informações fazem parte de um
        único ecossistema.
      </span>
    </motion.p>
  );
}

// ============================================
// IDENTIFICAÇÃO DAS PLATAFORMAS
// ============================================

function SyncPlatforms({
  variants,
}) {
  return (
    <motion.div
      className="fusion-sync-platforms"
      variants={variants}
    >
      <div className="fusion-sync-platform">
        <Monitor
          size={17}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span>Web</span>
      </div>

      <div
        className="fusion-sync-platform-connection"
        aria-hidden="true"
      >
        <span />

        <RefreshCw
          size={13}
          strokeWidth={1.8}
        />

        <span />
      </div>

      <div className="fusion-sync-platform">
        <Smartphone
          size={17}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span>Mobile</span>
      </div>
    </motion.div>
  );
}

// ============================================
// CABEÇALHO DA SEÇÃO
// ============================================

function SyncHeader({
  reducedMotion,
}) {
  const variants = reducedMotion
    ? REDUCED_VARIANTS
    : ITEM_VARIANTS;

  return (
    <motion.header
      className="fusion-sync-header"
      variants={
        reducedMotion
          ? undefined
          : HEADER_VARIANTS
      }
      initial={
        reducedMotion
          ? false
          : "hidden"
      }
      animate={
        reducedMotion
          ? "visible"
          : undefined
      }
      whileInView="visible"
      viewport={{
        once: true,
        amount: 0.2,
      }}
    >
      <SyncEyebrow
        variants={variants}
      />

      <SyncTitle
        variants={variants}
      />

      <SyncDescription
        variants={variants}
      />

      <SyncPlatforms
        variants={variants}
      />
    </motion.header>
  );
}

// ============================================
// INSTRUÇÕES DA DEMONSTRAÇÃO
// ============================================

function SyncExperienceIntro({
  reducedMotion,
}) {
  return (
    <motion.div
      className="fusion-sync-experience-intro"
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
        amount: 0.3,
      }}
      transition={{
        duration:
          reducedMotion ? 0 : 0.65,

        ease: EASE,
      }}
    >
      <span className="fusion-sync-experience-tag">
        <span
          className="fusion-sync-experience-tag-dot"
          aria-hidden="true"
        />

        Experiência interativa
      </span>

      <p>
        Simule um recebimento no Mobile e
        acompanhe a atualização das informações
        no Web.
      </p>
    </motion.div>
  );
}

// ============================================
// PALCO PRINCIPAL DA EXPERIÊNCIA
// ============================================

function SyncStage({
  simulation,
}) {
  const {
    state,
    web,
    mobile,
    startSimulation,
    canStart,
  } = simulation;

  const className = [
    "fusion-sync-stage",
    `fusion-sync-stage--${state}`,
  ].join(" ");

  return (
    <div className={className}>
      {/* Iluminação do palco */}

      <div
        className="fusion-sync-stage-glow"
        aria-hidden="true"
      />

      {/* Conexões entre os dispositivos */}

      <div
        className="fusion-sync-stage-connections"
        aria-hidden="true"
      >
        <SyncConnections
          state={state}
        />
      </div>

      {/* Finity Web */}

      <div className="fusion-sync-stage-web">
        <SyncWebPreview
          data={web}
          state={state}
        />
      </div>

      {/* Núcleo de sincronização */}

      <div className="fusion-sync-stage-core">
        <SyncCore
          state={state}
        />
      </div>

      {/* Finity Mobile */}

      <div className="fusion-sync-stage-mobile">
        <SyncMobilePreview
          data={mobile}
          state={state}
          onStart={startSimulation}
          canStart={canStart}
        />
      </div>
    </div>
  );
}

// ============================================
// PAINEL DE INTERAÇÃO
// ============================================

function SyncInteractionPanel({
  simulation,
}) {
  const {
    state,
    startSimulation,
    resetSimulation,
    canStart,
    canReset,
  } = simulation;

  return (
    <div className="fusion-sync-interaction-panel">
      <SyncControls
        state={state}
        onStart={startSimulation}
        onReset={resetSimulation}
        canStart={canStart}
        canReset={canReset}
      />

      <SyncTimeline
        state={state}
      />
    </div>
  );
}

// ============================================
// EXPERIÊNCIA COMPLETA
// ============================================

function SyncExperience({
  simulation,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-experience">
      <SyncExperienceIntro
        reducedMotion={reducedMotion}
      />

      <SyncStage
        simulation={simulation}
      />

      <SyncInteractionPanel
        simulation={simulation}
      />
    </div>
  );
}

// ============================================
// BENEFÍCIO INDIVIDUAL
// ============================================

function SyncBenefit({
  benefit,
  index,
  reducedMotion,
}) {
  const Icon = benefit.icon;

  return (
    <motion.article
      className="fusion-sync-benefit"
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
        duration:
          reducedMotion ? 0 : 0.75,

        delay:
          reducedMotion ? 0 : index * 0.12,

        ease: EASE,
      }}
    >
      <div
        className="fusion-sync-benefit-icon"
        aria-hidden="true"
      >
        <Icon
          size={23}
          strokeWidth={1.7}
        />
      </div>

      <div className="fusion-sync-benefit-content">
        <h3>{benefit.title}</h3>

        <p>{benefit.description}</p>
      </div>
    </motion.article>
  );
}

// ============================================
// BENEFÍCIOS DA INTEGRAÇÃO
// ============================================

function SyncBenefits({
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-benefits">
      {SYNC_BENEFITS.map((benefit, index) => (
        <SyncBenefit
          key={benefit.id}
          benefit={benefit}
          index={index}
          reducedMotion={reducedMotion}
        />
      ))}
    </div>
  );
}

// ============================================
// AVISO DEMONSTRATIVO
// ============================================

function SyncDisclaimer({
  reducedMotion,
}) {
  return (
    <motion.footer
      className="fusion-sync-footer"
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
            }
      }
      whileInView={{
        opacity: 1,
      }}
      viewport={{
        once: true,
        amount: 0.3,
      }}
      transition={{
        duration:
          reducedMotion ? 0 : 0.6,
      }}
    >
      <ShieldCheck
        size={17}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <p>
        Esta experiência utiliza dados
        exclusivamente ilustrativos.

        Nenhuma informação é enviada
        ao sistema financeiro real.
      </p>
    </motion.footer>
  );
}

// ============================================
// ANÚNCIOS DE ACESSIBILIDADE
// ============================================

function SyncAnnouncements({
  state,
}) {
  const message =
    SYNC_ANNOUNCEMENTS[state] ??
    SYNC_ANNOUNCEMENTS[SYNC_STATES.IDLE];

  return (
    <div
      className="fusion-sync-sr-only"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {message}
    </div>
  );
}

// ============================================
// FINITY SYNC — SEÇÃO PRINCIPAL
// ============================================

export default function SyncSection() {
  const reducedMotion = Boolean(
    useReducedMotion()
  );

  const simulation =
    useSyncSimulation();

  const { state } = simulation;

  const className = [
    "fusion-sync",
    `fusion-sync--${state}`,
  ].join(" ");

  return (
    <section
      id="ecossistema"
      className={className}
      aria-labelledby="fusion-sync-heading"
    >
      {/* Atmosfera visual */}

      <SyncBackground
        state={state}
      />

      {/* Conteúdo principal */}

      <div className="fusion-sync-container">
        <SyncHeader
          reducedMotion={reducedMotion}
        />

        <SyncExperience
          simulation={simulation}
          reducedMotion={reducedMotion}
        />

        <SyncBenefits
          reducedMotion={reducedMotion}
        />

        <SyncDisclaimer
          reducedMotion={reducedMotion}
        />
      </div>

      {/* Feedback acessível */}

      <SyncAnnouncements
        state={state}
      />
    </section>
  );
}
