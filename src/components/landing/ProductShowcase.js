
import {
  motion,
  useMotionValue,
  useSpring,
  useReducedMotion,
} from "motion/react";

import WebPreview from "./WebPreview";
import MobilePreview from "./MobilePreview";
import FloatingFinanceCard from "./FloatingFinanceCard";

import "../../styles/landing/showcase.css";

// ============================================
// FINITY FUSION — PRODUCT SHOWCASE
// ============================================

const MAX_ROTATION = 5;

const SPRING_CONFIG = {
  stiffness: 120,
  damping: 24,
  mass: 0.8,
};

// ============================================
// CONTROLE DA PERSPECTIVA INTERATIVA
// ============================================

function useShowcasePerspective() {
  const reducedMotion = useReducedMotion();

  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);

  const smoothRotateX = useSpring(
    rotateX,
    SPRING_CONFIG
  );

  const smoothRotateY = useSpring(
    rotateY,
    SPRING_CONFIG
  );

  function resetPerspective() {
    rotateX.set(0);
    rotateY.set(0);
  }

  function handlePointerMove(event) {
    if (
      reducedMotion ||
      event.pointerType !== "mouse"
    ) {
      return;
    }

    const bounds =
      event.currentTarget.getBoundingClientRect();

    if (!bounds.width || !bounds.height) {
      return;
    }

    const relativeX =
      (event.clientX - bounds.left) / bounds.width;

    const relativeY =
      (event.clientY - bounds.top) / bounds.height;

    const normalizedX = Math.max(
      -1,
      Math.min(1, relativeX * 2 - 1)
    );

    const normalizedY = Math.max(
      -1,
      Math.min(1, relativeY * 2 - 1)
    );

    rotateX.set(-normalizedY * MAX_ROTATION);
    rotateY.set(normalizedX * MAX_ROTATION);
  }

  return {
    rotateX: reducedMotion ? 0 : smoothRotateX,
    rotateY: reducedMotion ? 0 : smoothRotateY,
    handlePointerMove,
    resetPerspective,
  };
}

// ============================================
// ILUMINAÇÃO AMBIENTE
// ============================================

function ShowcaseAtmosphere() {
  return (
    <div
      className="fusion-showcase-atmosphere"
      aria-hidden="true"
    >
      <div className="fusion-showcase-glow fusion-showcase-glow--primary" />

      <div className="fusion-showcase-glow fusion-showcase-glow--secondary" />

      <div className="fusion-showcase-grid" />

      <div className="fusion-showcase-orbit fusion-showcase-orbit--first" />

      <div className="fusion-showcase-orbit fusion-showcase-orbit--second" />

      <div className="fusion-showcase-floor" />
    </div>
  );
}

// ============================================
// APRESENTAÇÃO DOS DISPOSITIVOS
// ============================================

function ShowcaseDevices() {
  return (
    <>
      <div className="fusion-showcase-web">
        <WebPreview />
      </div>

      <div className="fusion-showcase-mobile">
        <MobilePreview />
      </div>
    </>
  );
}

// ============================================
// CARDS FINANCEIROS FLUTUANTES
// ============================================

function ShowcaseFloatingCards() {
  return (
    <div className="fusion-showcase-cards">
      <FloatingFinanceCard variant="income" />

      <FloatingFinanceCard variant="balance" />

      <FloatingFinanceCard variant="sync" />
    </div>
  );
}

// ============================================
// IDENTIFICAÇÃO DA EXPERIÊNCIA
// ============================================

function ShowcaseCaption() {
  return (
    <div className="fusion-showcase-caption">
      <span
        className="fusion-showcase-caption-line"
        aria-hidden="true"
      />

      <span>
        Uma plataforma. Dois dispositivos.
        Uma experiência conectada.
      </span>

      <span
        className="fusion-showcase-caption-line"
        aria-hidden="true"
      />
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function ProductShowcase() {
  const {
    rotateX,
    rotateY,
    handlePointerMove,
    resetPerspective,
  } = useShowcasePerspective();

  return (
    <div
      className="fusion-product-showcase"
      role="group"
      aria-label="Apresentação do Finity Web e Mobile"
    >
      <ShowcaseAtmosphere />

      <div
        className="fusion-showcase-perspective"
        onPointerMove={handlePointerMove}
        onPointerLeave={resetPerspective}
        onPointerCancel={resetPerspective}
      >
        <motion.div
          className="fusion-showcase-stage"
          style={{
            rotateX,
            rotateY,
          }}
        >
          <ShowcaseDevices />

          <ShowcaseFloatingCards />
        </motion.div>
      </div>

      <ShowcaseCaption />
    </div>
  );
}
