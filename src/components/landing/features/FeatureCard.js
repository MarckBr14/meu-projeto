
import {
  motion,
  useReducedMotion,
} from "motion/react";

// ============================================
// FINITY FUSION — FEATURE CARD
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// VARIAÇÕES VISUAIS
// ============================================

const CARD_VARIANTS = {
  LIGHT: "light",
  PRIMARY: "primary",
  SOFT: "soft",
  DARK: "dark",
};

const CARD_SIZES = {
  DEFAULT: "default",
  WIDE: "wide",
  FULL: "full",
};

// ============================================
// CONFIGURAÇÃO DAS ANIMAÇÕES
// ============================================

const revealVariants = {
  hidden: {
    opacity: 0,
    y: 32,
  },

  visible: {
    opacity: 1,
    y: 0,
  },
};

// ============================================
// ILUMINAÇÃO DECORATIVA
// ============================================

function FeatureAtmosphere() {
  return (
    <div
      className="fusion-feature-atmosphere"
      aria-hidden="true"
    >
      <div className="fusion-feature-glow" />

      <div className="fusion-feature-grid" />
    </div>
  );
}

// ============================================
// ÍCONE DA FUNCIONALIDADE
// ============================================

function FeatureIcon({ icon: Icon }) {
  if (!Icon) {
    return null;
  }

  return (
    <div className="fusion-feature-icon">
      <Icon
        size={24}
        strokeWidth={1.7}
        aria-hidden="true"
      />
    </div>
  );
}

// ============================================
// CABEÇALHO DO CARD
// ============================================

function FeatureHeader({
  icon,
  eyebrow,
  title,
  description,
}) {
  return (
    <header className="fusion-feature-header">
      <FeatureIcon icon={icon} />

      <div className="fusion-feature-heading">
        {eyebrow && (
          <span className="fusion-feature-eyebrow">
            {eyebrow}
          </span>
        )}

        <h3 className="fusion-feature-title">
          {title}
        </h3>

        {description && (
          <p className="fusion-feature-description">
            {description}
          </p>
        )}
      </div>
    </header>
  );
}

// ============================================
// EXPERIÊNCIA VISUAL
// ============================================

function FeatureVisual({ children }) {
  if (children == null) {
    return null;
  }

  return (
    <div className="fusion-feature-visual">
      {children}
    </div>
  );
}

// ============================================
// RODAPÉ OPCIONAL
// ============================================

function FeatureFooter({ children }) {
  if (children == null) {
    return null;
  }

  return (
    <footer className="fusion-feature-footer">
      {children}
    </footer>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function FeatureCard({
  icon,
  eyebrow,
  title,
  description,

  variant = CARD_VARIANTS.LIGHT,
  size = CARD_SIZES.DEFAULT,

  delay = 0,
  className = "",

  children,
  footer,
}) {
  const reducedMotion = useReducedMotion();

  const resolvedVariant = Object.values(
    CARD_VARIANTS
  ).includes(variant)
    ? variant
    : CARD_VARIANTS.LIGHT;

  const resolvedSize = Object.values(
    CARD_SIZES
  ).includes(size)
    ? size
    : CARD_SIZES.DEFAULT;

  const cardClassName = [
    "fusion-feature-card",
    `fusion-feature-card--${resolvedVariant}`,
    `fusion-feature-card--${resolvedSize}`,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <motion.article
      className={cardClassName}
      variants={revealVariants}
      initial={
        reducedMotion
          ? false
          : "hidden"
      }
      whileInView="visible"
      viewport={{
        once: true,
        amount: 0.15,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.8,
        delay: reducedMotion ? 0 : delay,
        ease: EASE,
      }}
    >
      <FeatureAtmosphere />

      <FeatureHeader
        icon={icon}
        eyebrow={eyebrow}
        title={title}
        description={description}
      />

      <FeatureVisual>
        {children}
      </FeatureVisual>

      <FeatureFooter>
        {footer}
      </FeatureFooter>
    </motion.article>
  );
}
