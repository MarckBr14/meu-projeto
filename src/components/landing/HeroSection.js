
import { Link } from "react-router-dom";

import {
  ArrowUpRight,
  ArrowDown,
  Monitor,
  Smartphone,
} from "lucide-react";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import HeroBackground from "./HeroBackground";
import ProductShowcase from "./ProductShowcase";

import "../../styles/landing/hero.css";

// ============================================
// CONFIGURAÇÃO DAS ANIMAÇÕES
// ============================================

const EASE = [0.22, 1, 0.36, 1];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.15,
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
      duration: 0.8,
      ease: EASE,
    },
  },
};

// ============================================
// IDENTIFICAÇÃO DA HERO
// ============================================

function HeroEyebrow() {
  return (
    <motion.div
      variants={itemVariants}
      className="fusion-hero-eyebrow"
    >
      <span className="fusion-eyebrow">
        <span
          className="fusion-eyebrow-dot"
          aria-hidden="true"
        />

        Suas finanças. Sem fronteiras.
      </span>
    </motion.div>
  );
}

// ============================================
// TÍTULO PRINCIPAL
// ============================================

function HeroTitle() {
  return (
    <motion.h1
      id="fusion-hero-heading"
      variants={itemVariants}
      className="fusion-hero-title"
    >
      <span className="fusion-hero-title-line">
        Seu negócio em movimento.
      </span>

      <span
        className="
          fusion-hero-title-line
          fusion-gradient-text
        "
      >
        Suas finanças sob controle.
      </span>
    </motion.h1>
  );
}

// ============================================
// DESCRIÇÃO
// ============================================

function HeroDescription() {
  return (
    <motion.p
      variants={itemVariants}
      className="fusion-hero-description"
    >
      Uma experiência financeira conectada,
      do computador à palma da sua mão.

      <span>
        Gerencie, acompanhe e transforme a maneira
        como você cuida do seu negócio.
      </span>
    </motion.p>
  );
}

// ============================================
// BOTÕES DE AÇÃO
// ============================================

function HeroActions() {
  return (
    <motion.div
      variants={itemVariants}
      className="
        fusion-actions
        fusion-actions-centered
        fusion-hero-actions
      "
    >
      <Link
        to="/login"
        className="
          fusion-button
          fusion-button-primary
          fusion-button-lg
        "
      >
        Acessar plataforma

        <ArrowUpRight aria-hidden="true" />
      </Link>

      <a
        href="#experiencia"
        className="
          fusion-button
          fusion-button-secondary
          fusion-button-lg
        "
      >
        Conheça a experiência

        <ArrowDown aria-hidden="true" />
      </a>
    </motion.div>
  );
}

// ============================================
// IDENTIFICAÇÃO DO ECOSSISTEMA
// ============================================

function HeroPlatforms() {
  return (
    <motion.div
      variants={itemVariants}
      className="fusion-hero-platforms"
    >
      <div className="fusion-hero-platform">
        <Monitor
          size={17}
          strokeWidth={1.7}
          aria-hidden="true"
        />

        <span>Finity Web</span>
      </div>

      <span
        className="fusion-hero-platform-connector"
        aria-hidden="true"
      >
        <span />
      </span>

      <div className="fusion-hero-platform">
        <Smartphone
          size={17}
          strokeWidth={1.7}
          aria-hidden="true"
        />

        <span>Finity Mobile</span>
      </div>
    </motion.div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function HeroSection() {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="produto"
      className="fusion-hero"
      aria-labelledby="fusion-hero-heading"
    >
      <HeroBackground />

      <div className="fusion-container-wide fusion-hero-content">
        <motion.div
          className="fusion-hero-intro"
          variants={containerVariants}
          initial={reducedMotion ? false : "hidden"}
          animate="visible"
        >
          <HeroEyebrow />

          <HeroTitle />

          <HeroDescription />

          <HeroActions />

          <HeroPlatforms />
        </motion.div>

        {/* Apresentação do ecossistema Finity */}
        <div
          id="experiencia"
          className="fusion-hero-showcase"
        >
          <ProductShowcase />
        </div>
      </div>
    </section>
  );
}
