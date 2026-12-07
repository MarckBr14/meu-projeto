
import { useState, useId } from "react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import {
  Network,
  Building2,
  BriefcaseBusiness,
  Settings,
  Monitor,
  TrendingUp,
  Layers3,
  CheckCircle2,
} from "lucide-react";

import FeatureCard from "./FeatureCard";

// ============================================
// FINITY FUSION — ORGANIZATION FEATURE
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// TIPOS DE ORGANIZAÇÃO
// ============================================

const ORGANIZATION_TYPES = {
  CATEGORIES: "categories",
  COST_CENTERS: "cost-centers",
};

const ORGANIZATION_TABS = [
  {
    id: ORGANIZATION_TYPES.CATEGORIES,
    label: "Categorias",
  },
  {
    id: ORGANIZATION_TYPES.COST_CENTERS,
    label: "Centros de custo",
  },
];

// ============================================
// ESTRUTURAS DEMONSTRATIVAS
// ============================================

const ORGANIZATION_DATA = {
  [ORGANIZATION_TYPES.CATEGORIES]: [
    {
      id: "operational-income",
      name: "Receita operacional",
      description: "Receita",
      icon: TrendingUp,
      tone: "income",
    },
    {
      id: "administrative-expenses",
      name: "Despesas administrativas",
      description: "Despesa",
      icon: BriefcaseBusiness,
      tone: "expense",
    },
    {
      id: "software-licenses",
      name: "Licenças de software",
      description: "Despesa",
      icon: Monitor,
      tone: "expense",
    },
  ],

  [ORGANIZATION_TYPES.COST_CENTERS]: [
    {
      id: "administrative",
      name: "Administrativo",
      description: "Centro de custo",
      icon: Building2,
      tone: "primary",
    },
    {
      id: "operational",
      name: "Operacional",
      description: "Centro de custo",
      icon: Settings,
      tone: "primary",
    },
    {
      id: "technology",
      name: "Tecnologia",
      description: "Centro de custo",
      icon: Monitor,
      tone: "primary",
    },
  ],
};

// ============================================
// CAMINHOS DA ESTRUTURA
// ============================================

const CONNECTION_PATHS = [
  {
    id: "left",
    path: "M150 0 V18 Q150 28 140 28 H60 Q50 28 50 38 V64",
  },
  {
    id: "center",
    path: "M150 0 V64",
  },
  {
    id: "right",
    path: "M150 0 V18 Q150 28 160 28 H240 Q250 28 250 38 V64",
  },
];

// ============================================
// SELETOR DE ORGANIZAÇÃO
// ============================================

function OrganizationTabs({
  selectedType,
  onTypeChange,
}) {
  const reducedMotion = useReducedMotion();

  const indicatorId = useId();

  return (
    <div
      className="fusion-organization-tabs"
      role="group"
      aria-label="Tipo de organização financeira"
    >
      {ORGANIZATION_TABS.map((tab) => {
        const isActive =
          selectedType === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            className={[
              "fusion-organization-tab",
              isActive ? "is-active" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-pressed={isActive}
            onClick={() =>
              onTypeChange(tab.id)
            }
          >
            {isActive && (
              <motion.span
                className="fusion-organization-tab-indicator"
                layoutId={
                  reducedMotion
                    ? undefined
                    : indicatorId
                }
                transition={{
                  duration: reducedMotion ? 0 : 0.3,
                  ease: EASE,
                }}
                aria-hidden="true"
              />
            )}

            <span className="fusion-organization-tab-label">
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ============================================
// NÚCLEO DA EMPRESA
// ============================================

function OrganizationRoot() {
  return (
    <div className="fusion-organization-root">
      <div className="fusion-organization-root-icon">
        <Building2
          size={23}
          strokeWidth={1.7}
          aria-hidden="true"
        />
      </div>

      <strong>Minha empresa</strong>

      <span>Gestão centralizada</span>

      <div
        className="fusion-organization-root-port"
        aria-hidden="true"
      />
    </div>
  );
}

// ============================================
// CONEXÕES ENTRE OS ELEMENTOS
// ============================================

function OrganizationConnections({
  selectedType,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <svg
      className="fusion-organization-connections"
      viewBox="0 0 300 64"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {CONNECTION_PATHS.map(
        (connection, index) => (
          <g key={connection.id}>
            {/* Caminho permanente */}

            <path
              d={connection.path}
              fill="none"
              stroke="#C9BBF5"
              strokeWidth="1.4"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />

            {/* Revelação do caminho */}

            <motion.path
              key={`${selectedType}-${connection.id}`}
              d={connection.path}
              fill="none"
              stroke="#7955F5"
              strokeWidth="1.8"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              initial={
                reducedMotion
                  ? false
                  : {
                      pathLength: 0,
                      opacity: 0.4,
                    }
              }
              animate={{
                pathLength: 1,
                opacity: 0.85,
              }}
              transition={{
                duration: reducedMotion ? 0 : 0.8,
                delay: reducedMotion
                  ? 0
                  : index * 0.08,
                ease: EASE,
              }}
            />
          </g>
        )
      )}
    </svg>
  );
}

// ============================================
// ELEMENTO INDIVIDUAL DA ESTRUTURA
// ============================================

function OrganizationNode({
  item,
  index,
}) {
  const reducedMotion = useReducedMotion();

  const Icon = item.icon;

  return (
    <motion.div
      className={[
        "fusion-organization-node",
        `fusion-organization-node--${item.tone}`,
      ].join(" ")}
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 10,
              scale: 0.96,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
      }}
      exit={{
        opacity: 0,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.4,
        delay: reducedMotion ? 0 : index * 0.08,
        ease: EASE,
      }}
    >
      <div
        className="fusion-organization-node-port"
        aria-hidden="true"
      />

      <div className="fusion-organization-node-icon">
        <Icon
          size={19}
          strokeWidth={1.7}
          aria-hidden="true"
        />
      </div>

      <strong className="fusion-organization-node-name">
        {item.name}
      </strong>

      <span className="fusion-organization-node-description">
        {item.description}
      </span>
    </motion.div>
  );
}

// ============================================
// RAMIFICAÇÕES DA EMPRESA
// ============================================

function OrganizationNodes({
  items,
  selectedType,
}) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="fusion-organization-nodes-container">
      <AnimatePresence
        mode="wait"
        initial={false}
      >
        <motion.div
          key={selectedType}
          className="fusion-organization-nodes"
          initial={false}
          animate={{
            opacity: 1,
          }}
          exit={{
            opacity: 0,
          }}
          transition={{
            duration: reducedMotion ? 0 : 0.15,
          }}
        >
          {items.map((item, index) => (
            <OrganizationNode
              key={item.id}
              item={item}
              index={index}
            />
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ============================================
// MAPA ORGANIZACIONAL
// ============================================

function OrganizationTree({
  selectedType,
  items,
}) {
  return (
    <div className="fusion-organization-tree">
      <OrganizationRoot />

      <OrganizationConnections
        selectedType={selectedType}
      />

      <OrganizationNodes
        items={items}
        selectedType={selectedType}
      />
    </div>
  );
}

// ============================================
// RESUMO DA ESTRUTURA
// ============================================

function OrganizationSummary({
  selectedType,
  count,
}) {
  const isCategories =
    selectedType ===
    ORGANIZATION_TYPES.CATEGORIES;

  const label = isCategories
    ? "categorias"
    : "centros de custo";

  return (
    <div className="fusion-organization-summary">
      <div
        className="fusion-organization-summary-count"
        aria-live="polite"
        aria-atomic="true"
      >
        <Layers3
          size={15}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span>
          {count} {label}
        </span>
      </div>

      <div className="fusion-organization-summary-status">
        <CheckCircle2
          size={14}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span>
          {isCategories ? "Ativas" : "Ativos"}
        </span>
      </div>
    </div>
  );
}

// ============================================
// EXPERIÊNCIA INTERATIVA
// ============================================

function OrganizationVisual() {
  const [selectedType, setSelectedType] =
    useState(
      ORGANIZATION_TYPES.COST_CENTERS
    );

  const items =
    ORGANIZATION_DATA[selectedType];

  return (
    <div className="fusion-organization-preview">
      <OrganizationTabs
        selectedType={selectedType}
        onTypeChange={setSelectedType}
      />

      <OrganizationTree
        selectedType={selectedType}
        items={items}
      />

      <OrganizationSummary
        selectedType={selectedType}
        count={items.length}
      />
    </div>
  );
}

// ============================================
// RODAPÉ DO CARD
// ============================================

function OrganizationFooter() {
  return (
    <div className="fusion-organization-footer">
      <Network
        size={15}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <span>
        Organização que gera clareza.
      </span>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function OrganizationFeature() {
  return (
    <FeatureCard
      icon={Network}
      eyebrow="Estrutura inteligente"
      title="Cada recurso no lugar certo."
      description="Organize suas finanças por categorias e centros de custo, identificando onde seus recursos são utilizados."
      variant="soft"
      size="default"
      delay={0.24}
      className="fusion-feature-organization"
      footer={<OrganizationFooter />}
    >
      <OrganizationVisual />
    </FeatureCard>
  );
}
