
import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  Sparkles,
  ShieldCheck,
} from "lucide-react";

import DashboardFeature from "./features/DashboardFeature";
import TransactionsFeature from "./features/TransactionsFeature";
import PayablesFeature from "./features/PayablesFeature";
import ReceivablesFeature from "./features/ReceivablesFeature";
import OrganizationFeature from "./features/OrganizationFeature";
import ThemeFeature from "./features/ThemeFeature";

import "../../styles/landing/features.css";

// ============================================
// FINITY FUSION — FEATURES SECTION
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// CONFIGURAÇÃO DAS ANIMAÇÕES
// ============================================

const headerVariants = {
  hidden: {},

  visible: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.05,
    },
  },
};

const itemVariants = {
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

// ============================================
// ATMOSFERA VISUAL
// ============================================

function FeaturesAtmosphere() {
  return (
    <div
      className="fusion-features-atmosphere"
      aria-hidden="true"
    >
      <div className="fusion-features-glow fusion-features-glow--left" />

      <div className="fusion-features-glow fusion-features-glow--right" />

      <div className="fusion-features-background-grid" />
    </div>
  );
}

// ============================================
// IDENTIFICADOR DA SEÇÃO
// ============================================

function FeaturesEyebrow() {
  return (
    <motion.div
      className="fusion-features-eyebrow"
      variants={itemVariants}
    >
      <Sparkles
        size={15}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <span>Poder simplificado</span>
    </motion.div>
  );
}

// ============================================
// TÍTULO DA SEÇÃO
// ============================================

function FeaturesTitle() {
  return (
    <motion.h2
      id="fusion-features-heading"
      className="fusion-features-title"
      variants={itemVariants}
    >
      <span>
        Tudo que seu negócio precisa.
      </span>

      <span className="fusion-features-title-highlight">
        Em um só lugar.
      </span>
    </motion.h2>
  );
}

// ============================================
// DESCRIÇÃO DA SEÇÃO
// ============================================

function FeaturesDescription() {
  return (
    <motion.p
      className="fusion-features-description"
      variants={itemVariants}
    >
      Ferramentas que transformam a
      complexidade financeira em uma
      experiência simples, conectada
      e intuitiva.
    </motion.p>
  );
}

// ============================================
// CABEÇALHO DA SEÇÃO
// ============================================

function FeaturesHeader() {
  const reducedMotion = useReducedMotion();

  return (
    <motion.header
      className="fusion-features-header"
      variants={headerVariants}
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
      <FeaturesEyebrow />

      <FeaturesTitle />

      <FeaturesDescription />
    </motion.header>
  );
}

// ============================================
// BENTO GRID
// ============================================

function FeaturesGrid() {
  return (
    <div className="fusion-features-grid">
      {/* Primeira linha */}

      <DashboardFeature />

      <TransactionsFeature />

      {/* Segunda linha */}

      <PayablesFeature />

      <ReceivablesFeature />

      <OrganizationFeature />

      {/* Terceira linha */}

      <ThemeFeature />
    </div>
  );
}

// ============================================
// NOTA SOBRE AS DEMONSTRAÇÕES
// ============================================

function FeaturesFooter() {
  const reducedMotion = useReducedMotion();

  return (
    <motion.footer
      className="fusion-features-footer"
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
        duration: reducedMotion ? 0 : 0.65,
        ease: EASE,
      }}
    >
      <div className="fusion-features-footer-icon">
        <ShieldCheck
          size={18}
          strokeWidth={1.7}
          aria-hidden="true"
        />
      </div>

      <p>
        <strong>Explore livremente.</strong>

        {" "}Todas as demonstrações utilizam
        dados ilustrativos, sem realizar
        operações financeiras reais.
      </p>
    </motion.footer>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function FeaturesSection() {
  return (
    <section
      id="recursos"
      className="fusion-features"
      aria-labelledby="fusion-features-heading"
    >
      <FeaturesAtmosphere />

      <div className="fusion-features-container">
        <FeaturesHeader />

        <FeaturesGrid />

        <FeaturesFooter />
      </div>
    </section>
  );
}
