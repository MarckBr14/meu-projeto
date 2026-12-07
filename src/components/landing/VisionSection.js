
import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  FileSpreadsheet,
  Clock3,
  EyeOff,
  Layers3,
  Workflow,
  ChartNoAxesCombined,
  Target,
  ArrowRight,
  Check,
} from "lucide-react";

import "../../styles/landing/vision.css";

// ============================================
// FINITY FUSION — VISION SECTION
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// CONTEÚDO DA SEÇÃO
// ============================================

const CHALLENGES = [
  {
    icon: FileSpreadsheet,
    title: "Planilhas descentralizadas",
    description:
      "Informações espalhadas em diferentes arquivos.",
  },
  {
    icon: Clock3,
    title: "Processos manuais",
    description:
      "Tempo dedicado a tarefas financeiras repetitivas.",
  },
  {
    icon: EyeOff,
    title: "Falta de visibilidade",
    description:
      "Dificuldade para compreender a situação financeira.",
  },
];

const SOLUTIONS = [
  {
    icon: Layers3,
    title: "Gestão centralizada",
    description:
      "Suas informações financeiras em um único ambiente.",
  },
  {
    icon: Workflow,
    title: "Processos simplificados",
    description:
      "Uma experiência intuitiva para sua rotina financeira.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Clareza financeira",
    description:
      "Indicadores que ajudam a entender seu negócio.",
  },
];

const PRINCIPLES = [
  {
    icon: Layers3,
    title: "Centralize",
    description:
      "Organize suas informações em uma única plataforma.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Compreenda",
    description:
      "Transforme movimentações em informações relevantes.",
  },
  {
    icon: Target,
    title: "Decida",
    description:
      "Tenha mais clareza para planejar seus próximos passos.",
  },
];

// ============================================
// ANIMAÇÃO REUTILIZÁVEL
// ============================================

function VisionReveal({
  children,
  className = "",
  delay = 0,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 28,
            }
      }
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.15,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.85,
        delay: reducedMotion ? 0 : delay,
        ease: EASE,
      }}
    >
      {children}
    </motion.div>
  );
}

// ============================================
// INTRODUÇÃO
// ============================================

function VisionHeader() {
  return (
    <VisionReveal className="fusion-vision-header">
      <span className="fusion-vision-eyebrow">
        <span aria-hidden="true" />

        Uma nova perspectiva
      </span>

      <h2
        id="fusion-vision-heading"
        className="fusion-vision-title"
      >
        <span>Menos complexidade.</span>

        <span>Mais controle.</span>
      </h2>

      <p className="fusion-vision-description">
        A gestão financeira do seu negócio não
        precisa ser complicada.

        <span>
          O Finity conecta informações, simplifica
          processos e transforma números em decisões.
        </span>
      </p>
    </VisionReveal>
  );
}

// ============================================
// ITEM DE COMPARAÇÃO
// ============================================

function ComparisonItem({
  item,
  isSolution,
}) {
  const Icon = item.icon;

  return (
    <div className="fusion-vision-item">
      <div className="fusion-vision-item-icon">
        <Icon
          size={21}
          strokeWidth={1.7}
          aria-hidden="true"
        />
      </div>

      <div className="fusion-vision-item-content">
        <h4>{item.title}</h4>

        <p>{item.description}</p>
      </div>

      {isSolution && (
        <Check
          className="fusion-vision-item-check"
          size={17}
          strokeWidth={2}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

// ============================================
// PAINEL DE COMPARAÇÃO
// ============================================

function ComparisonPanel({
  variant,
  eyebrow,
  title,
  description,
  items,
  delay,
}) {
  const isSolution = variant === "solution";

  return (
    <VisionReveal
      className={`
        fusion-vision-panel
        fusion-vision-panel--${variant}
      `}
      delay={delay}
    >
      <div
        className="fusion-vision-panel-glow"
        aria-hidden="true"
      />

      <div className="fusion-vision-panel-header">
        <span className="fusion-vision-panel-eyebrow">
          {eyebrow}
        </span>

        <h3>{title}</h3>

        <p>{description}</p>
      </div>

      <div className="fusion-vision-panel-items">
        {items.map((item) => (
          <ComparisonItem
            key={item.title}
            item={item}
            isSolution={isSolution}
          />
        ))}
      </div>
    </VisionReveal>
  );
}

// ============================================
// COMPARAÇÃO — ANTES E DEPOIS
// ============================================

function VisionComparison() {
  return (
    <div className="fusion-vision-comparison">
      <ComparisonPanel
        variant="challenge"
        eyebrow="O cenário atual"
        title="Informações dispersas."
        description="Quando a gestão financeira se torna mais complicada do que deveria."
        items={CHALLENGES}
        delay={0.1}
      />

      <div
        className="fusion-vision-connector"
        aria-hidden="true"
      >
        <ArrowRight
          size={22}
          strokeWidth={1.8}
        />
      </div>

      <ComparisonPanel
        variant="solution"
        eyebrow="Com o Finity"
        title="Tudo conectado."
        description="Uma maneira mais organizada de acompanhar as finanças do seu negócio."
        items={SOLUTIONS}
        delay={0.2}
      />
    </div>
  );
}

// ============================================
// PRINCÍPIOS DA PLATAFORMA
// ============================================

function VisionPrinciples() {
  return (
    <div className="fusion-vision-principles">
      {PRINCIPLES.map((principle, index) => {
        const Icon = principle.icon;

        return (
          <VisionReveal
            key={principle.title}
            className="fusion-vision-principle"
            delay={index * 0.1}
          >
            <div className="fusion-vision-principle-icon">
              <Icon
                size={25}
                strokeWidth={1.7}
                aria-hidden="true"
              />
            </div>

            <h3>{principle.title}</h3>

            <p>{principle.description}</p>
          </VisionReveal>
        );
      })}
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function VisionSection() {
  return (
    <section
      id="visao"
      className="fusion-vision"
      aria-labelledby="fusion-vision-heading"
    >
      <div className="fusion-vision-container">
        <VisionHeader />

        <VisionComparison />

        <VisionPrinciples />
      </div>
    </section>
  );
}
