
import { useEffect } from "react";

import {
  motion,
  useMotionValue,
  useSpring,
  useReducedMotion,
} from "motion/react";

// ============================================
// FINITY FUSION — HERO BACKGROUND
// ============================================

const PARTICLES = [
  { x: 8, y: 18, size: 2, delay: 0, duration: 5 },
  { x: 15, y: 42, size: 3, delay: 1, duration: 7 },
  { x: 22, y: 76, size: 2, delay: 2, duration: 6 },
  { x: 32, y: 12, size: 2, delay: 3, duration: 8 },
  { x: 42, y: 86, size: 3, delay: 1, duration: 7 },
  { x: 58, y: 16, size: 2, delay: 2, duration: 6 },
  { x: 68, y: 72, size: 3, delay: 0, duration: 8 },
  { x: 76, y: 28, size: 2, delay: 3, duration: 5 },
  { x: 85, y: 58, size: 3, delay: 1, duration: 7 },
  { x: 92, y: 22, size: 2, delay: 2, duration: 6 },
  { x: 94, y: 82, size: 2, delay: 4, duration: 8 },
  { x: 5, y: 65, size: 2, delay: 2, duration: 7 },
];

const SPRING_CONFIG = {
  stiffness: 45,
  damping: 25,
  mass: 1.2,
};

// ============================================
// ILUMINAÇÃO AMBIENTE
// ============================================

function AmbientGlow({ x, y }) {
  return (
    <div className="fusion-hero-ambient">
      <motion.div
        className="
          fusion-hero-glow
          fusion-hero-glow-primary
        "
        style={{ x, y }}
      />

      <div
        className="
          fusion-hero-glow
          fusion-hero-glow-secondary
        "
      />

      <div
        className="
          fusion-hero-glow
          fusion-hero-glow-tertiary
        "
      />
    </div>
  );
}

// ============================================
// LINHAS ORBITAIS
// ============================================

function OrbitLines() {
  return (
    <div className="fusion-hero-orbits">
      <div className="fusion-hero-orbit orbit-one" />

      <div className="fusion-hero-orbit orbit-two" />

      <div className="fusion-hero-orbit orbit-three" />
    </div>
  );
}

// ============================================
// PARTÍCULAS LUMINOSAS
// ============================================

function FloatingParticles({ reducedMotion }) {
  return (
    <div className="fusion-hero-particles">
      {PARTICLES.map((particle, index) => (
        <motion.span
          key={index}
          className="fusion-hero-particle"
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: particle.size,
            height: particle.size,
          }}
          initial={false}
          animate={
            reducedMotion
              ? {
                  opacity: 0.35,
                  y: 0,
                }
              : {
                  opacity: [0.2, 0.8, 0.2],
                  y: [0, -16, 0],
                }
          }
          transition={
            reducedMotion
              ? { duration: 0 }
              : {
                  duration: particle.duration,
                  delay: particle.delay,
                  repeat: Infinity,
                  ease: "easeInOut",
                }
          }
        />
      ))}
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function HeroBackground() {
  const reducedMotion = useReducedMotion();

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(
    mouseX,
    SPRING_CONFIG
  );

  const smoothY = useSpring(
    mouseY,
    SPRING_CONFIG
  );

  // ==========================================
  // PARALLAX — MOVIMENTO DO CURSOR
  // ==========================================

  useEffect(() => {
    const pointerQuery = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    );

    function resetPosition() {
      mouseX.set(0);
      mouseY.set(0);
    }

    if (reducedMotion) {
      resetPosition();
      return;
    }

    function handlePointerMove(event) {
      if (
        !pointerQuery.matches ||
        event.pointerType !== "mouse"
      ) {
        return;
      }

      const normalizedX =
        event.clientX / window.innerWidth - 0.5;

      const normalizedY =
        event.clientY / window.innerHeight - 0.5;

      mouseX.set(normalizedX * 100);
      mouseY.set(normalizedY * 70);
    }

    window.addEventListener(
      "pointermove",
      handlePointerMove,
      { passive: true }
    );

    document.documentElement.addEventListener(
      "pointerleave",
      resetPosition
    );

    window.addEventListener(
      "blur",
      resetPosition
    );

    pointerQuery.addEventListener(
      "change",
      resetPosition
    );

    return () => {
      window.removeEventListener(
        "pointermove",
        handlePointerMove
      );

      document.documentElement.removeEventListener(
        "pointerleave",
        resetPosition
      );

      window.removeEventListener(
        "blur",
        resetPosition
      );

      pointerQuery.removeEventListener(
        "change",
        resetPosition
      );
    };
  }, [mouseX, mouseY, reducedMotion]);

  return (
    <div
      className="fusion-hero-background"
      aria-hidden="true"
    >
      <div className="fusion-hero-base" />

      <AmbientGlow
        x={smoothX}
        y={smoothY}
      />

      <div className="fusion-hero-grid" />

      <OrbitLines />

      <FloatingParticles
        reducedMotion={reducedMotion}
      />

      <div className="fusion-hero-vignette" />
    </div>
  );
}
