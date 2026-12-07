
import {
  motion,
  useReducedMotion,
} from "motion/react";

import dashboardMobile from "../../assets/landing/dashboard-mobile.webp";

// ============================================
// FINITY FUSION — MOBILE PREVIEW
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// BOTÕES LATERAIS DO DISPOSITIVO
// ============================================

function DeviceButtons() {
  return (
    <div
      className="fusion-mobile-buttons"
      aria-hidden="true"
    >
      <span className="fusion-mobile-button fusion-mobile-volume-up" />

      <span className="fusion-mobile-button fusion-mobile-volume-down" />

      <span className="fusion-mobile-button fusion-mobile-power" />
    </div>
  );
}

// ============================================
// MOLDURA DO SMARTPHONE
// ============================================

function MobileDevice() {
  return (
    <div className="fusion-mobile-device">
      <DeviceButtons />

      <div className="fusion-mobile-frame">
        <div className="fusion-mobile-screen">
          <img
            src={dashboardMobile}
            alt="Aplicativo Finity Mobile em modo escuro, apresentando saldo financeiro, entradas, saídas e gestão de contas."
            className="fusion-mobile-image"
            decoding="async"
            draggable={false}
          />
        </div>

        <div
          className="fusion-mobile-reflection"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function MobilePreview() {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className="fusion-mobile-preview"
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              x: 40,
              y: 80,
              scale: 0.94,
            }
      }
      whileInView={{
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
      }}
      viewport={{
        once: true,
        amount: 0.15,
      }}
      transition={{
        duration: reducedMotion ? 0 : 1.2,
        delay: reducedMotion ? 0 : 0.25,
        ease: EASE,
      }}
    >
      <div
        className="fusion-mobile-glow"
        aria-hidden="true"
      />

      <motion.div
        className="fusion-mobile-floating"
        initial={false}
        animate={
          reducedMotion
            ? { y: 0 }
            : { y: [0, -8, 0] }
        }
        transition={
          reducedMotion
            ? { duration: 0 }
            : {
                duration: 6,
                repeat: Infinity,
                ease: "easeInOut",
              }
        }
      >
        <MobileDevice />
      </motion.div>
    </motion.div>
  );
}
