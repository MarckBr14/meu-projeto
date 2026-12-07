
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
// PARTÍCULAS DECORATIVAS
// ============================================

// Posições fixas para evitar alterações
// aleatórias durante as renderizações.

const PARTICLES = Object.freeze([
  {
    id: 1,
    x: 8,
    y: 18,
    size: 3,
    delay: 0,
    duration: 6,
  },
  {
    id: 2,
    x: 16,
    y: 65,
    size: 2,
    delay: 1.2,
    duration: 7,
  },
  {
    id: 3,
    x: 24,
    y: 32,
    size: 4,
    delay: 0.8,
    duration: 8,
  },
  {
    id: 4,
    x: 32,
    y: 78,
    size: 2,
    delay: 2,
    duration: 6,
  },
  {
    id: 5,
    x: 42,
    y: 14,
    size: 3,
    delay: 1.5,
    duration: 7,
  },
  {
    id: 6,
    x: 48,
    y: 85,
    size: 2,
    delay: 0.5,
    duration: 8,
  },
  {
    id: 7,
    x: 58,
    y: 24,
    size: 3,
    delay: 2.2,
    duration: 6,
  },
  {
    id: 8,
    x: 64,
    y: 72,
    size: 4,
    delay: 1,
    duration: 7,
  },
  {
    id: 9,
    x: 73,
    y: 12,
    size: 2,
    delay: 1.8,
    duration: 8,
  },
  {
    id: 10,
    x: 82,
    y: 44,
    size: 3,
    delay: 0.4,
    duration: 6,
  },
  {
    id: 11,
    x: 89,
    y: 76,
    size: 2,
    delay: 2.5,
    duration: 7,
  },
  {
    id: 12,
    x: 94,
    y: 28,
    size: 3,
    delay: 1.4,
    duration: 8,
  },
]);

// ============================================
// CONFIGURAÇÕES DAS ONDAS
// ============================================

const ENERGY_WAVES = Object.freeze([
  {
    id: 1,
    delay: 0,
  },
  {
    id: 2,
    delay: 0.8,
  },
  {
    id: 3,
    delay: 1.6,
  },
]);

// ============================================
// CONFIGURAÇÕES DA ATMOSFERA
// ============================================

const ATMOSPHERE_STATES = Object.freeze({
  [SYNC_STATES.IDLE]: {
    glowOpacity: 0.45,
    glowScale: 1,
    waveDuration: 7,
    waveOpacity: 0.16,
    successOpacity: 0,
  },

  [SYNC_STATES.PROCESSING]: {
    glowOpacity: 0.75,
    glowScale: 1.08,
    waveDuration: 3.5,
    waveOpacity: 0.28,
    successOpacity: 0,
  },

  [SYNC_STATES.TRANSMITTING]: {
    glowOpacity: 0.95,
    glowScale: 1.15,
    waveDuration: 2.5,
    waveOpacity: 0.4,
    successOpacity: 0,
  },

  [SYNC_STATES.SYNCING]: {
    glowOpacity: 1,
    glowScale: 1.2,
    waveDuration: 2.5,
    waveOpacity: 0.4,
    successOpacity: 0,
  },

  [SYNC_STATES.SUCCESS]: {
    glowOpacity: 0.5,
    glowScale: 1,
    waveDuration: 7,
    waveOpacity: 0.14,
    successOpacity: 0.65,
  },
});

// ============================================
// ILUMINAÇÃO AMBIENTE
// ============================================

function AmbientLighting({
  atmosphere,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-lighting">
      {/* Iluminação central */}

      <motion.div
        className="
          fusion-sync-glow
          fusion-sync-glow--primary
        "
        initial={false}
        animate={{
          opacity: atmosphere.glowOpacity,
          scale: reducedMotion
            ? 1
            : atmosphere.glowScale,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.8,
          ease: EASE,
        }}
      />

      {/* Iluminação lateral esquerda */}

      <div
        className="
          fusion-sync-glow
          fusion-sync-glow--left
        "
      />

      {/* Iluminação lateral direita */}

      <div
        className="
          fusion-sync-glow
          fusion-sync-glow--right
        "
      />

      {/* Iluminação de confirmação */}

      <motion.div
        className="
          fusion-sync-glow
          fusion-sync-glow--success
        "
        initial={false}
        animate={{
          opacity: atmosphere.successOpacity,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.9,
          ease: EASE,
        }}
      />
    </div>
  );
}

// ============================================
// MALHA TECNOLÓGICA
// ============================================

function DigitalGrid() {
  return (
    <div className="fusion-sync-grid">
      <div className="fusion-sync-grid-plane" />

      <div className="fusion-sync-grid-mask" />
    </div>
  );
}

// ============================================
// ONDA DE ENERGIA INDIVIDUAL
// ============================================

function EnergyWave({
  wave,
  atmosphere,
  reducedMotion,
  isSuccess,
}) {
  const waveClassName = [
    "fusion-sync-energy-wave",

    isSuccess
      ? "fusion-sync-energy-wave--success"
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  if (reducedMotion) {
    return (
      <div
        className={waveClassName}
        style={{
          opacity: atmosphere.waveOpacity,

          transform: `scale(${
            1 + wave.id * 0.25
          })`,
        }}
      />
    );
  }

  return (
    <motion.div
      className={waveClassName}
      initial={{
        scale: 0.65,
        opacity: 0,
      }}
      animate={{
        scale: [0.65, 1.8],

        opacity: [
          0,
          atmosphere.waveOpacity,
          0,
        ],
      }}
      transition={{
        duration: atmosphere.waveDuration,

        delay: wave.delay,

        repeat: Infinity,

        ease: "easeOut",

        times: [0, 0.25, 1],
      }}
    />
  );
}

// ============================================
// ONDAS DE ENERGIA
// ============================================

function EnergyWaves({
  atmosphere,
  reducedMotion,
  isSuccess,
  state,
}) {
  return (
    <div className="fusion-sync-energy">
      {ENERGY_WAVES.map((wave) => (
        <EnergyWave
          key={`${state}-${wave.id}`}
          wave={wave}
          atmosphere={atmosphere}
          reducedMotion={reducedMotion}
          isSuccess={isSuccess}
        />
      ))}
    </div>
  );
}

// ============================================
// PARTÍCULA INDIVIDUAL
// ============================================

function DataParticle({
  particle,
  reducedMotion,
}) {
  const particleStyle = {
    left: `${particle.x}%`,
    top: `${particle.y}%`,

    width: particle.size,
    height: particle.size,
  };

  if (reducedMotion) {
    return (
      <span
        className="fusion-sync-particle"
        style={{
          ...particleStyle,
          opacity: 0.4,
        }}
      />
    );
  }

  return (
    <motion.span
      className="fusion-sync-particle"
      style={particleStyle}
      initial={{
        opacity: 0.2,
        y: 0,
      }}
      animate={{
        opacity: [0.2, 0.8, 0.2],
        y: [0, -18, 0],
      }}
      transition={{
        duration: particle.duration,

        delay: particle.delay,

        repeat: Infinity,

        ease: "easeInOut",
      }}
    />
  );
}

// ============================================
// CAMADA DE PARTÍCULAS
// ============================================

function DataParticles({
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-particles">
      {PARTICLES.map((particle) => (
        <DataParticle
          key={particle.id}
          particle={particle}
          reducedMotion={reducedMotion}
        />
      ))}
    </div>
  );
}

// ============================================
// ANÉIS ORBITAIS
// ============================================

function OrbitalRings() {
  return (
    <div className="fusion-sync-orbits">
      <div
        className="
          fusion-sync-orbit
          fusion-sync-orbit--inner
        "
      />

      <div
        className="
          fusion-sync-orbit
          fusion-sync-orbit--middle
        "
      />

      <div
        className="
          fusion-sync-orbit
          fusion-sync-orbit--outer
        "
      />
    </div>
  );
}

// ============================================
// ILUMINAÇÃO INFERIOR
// ============================================

function FloorLighting({
  isSuccess,
  reducedMotion,
}) {
  return (
    <div className="fusion-sync-floor">
      <div className="fusion-sync-floor-glow" />

      <motion.div
        className="fusion-sync-floor-success"
        initial={false}
        animate={{
          opacity: isSuccess ? 0.7 : 0,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.8,
          ease: EASE,
        }}
      />

      <div className="fusion-sync-floor-grid" />
    </div>
  );
}

// ============================================
// FINITY SYNC — BACKGROUND
// ============================================

export default function SyncBackground({
  state = SYNC_STATES.IDLE,
}) {
  const reducedMotion = Boolean(
    useReducedMotion()
  );

  const atmosphere =
    ATMOSPHERE_STATES[state] ??
    ATMOSPHERE_STATES[SYNC_STATES.IDLE];

  const isSuccess =
    state === SYNC_STATES.SUCCESS;

  return (
    <div
      className="fusion-sync-background"
      aria-hidden="true"
    >
      {/* Base escura */}

      <div className="fusion-sync-background-base" />

      {/* Iluminação volumétrica */}

      <AmbientLighting
        atmosphere={atmosphere}
        reducedMotion={reducedMotion}
      />

      {/* Malha tecnológica */}

      <DigitalGrid />

      {/* Anéis orbitais */}

      <OrbitalRings />

      {/* Ondas de energia */}

      <EnergyWaves
        atmosphere={atmosphere}
        reducedMotion={reducedMotion}
        isSuccess={isSuccess}
        state={state}
      />

      {/* Partículas luminosas */}

      <DataParticles
        reducedMotion={reducedMotion}
      />

      {/* Profundidade inferior */}

      <FloorLighting
        isSuccess={isSuccess}
        reducedMotion={reducedMotion}
      />

      {/* Suavização das extremidades */}

      <div className="fusion-sync-vignette" />
    </div>
  );
}
