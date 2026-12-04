
import {
  Building2,
  Monitor,
  UsersRound,
  Wallet,
  Megaphone,
  Truck,
  Factory,
  Handshake,
  Scale,
  Headset,
  ShoppingCart,
  GraduationCap,
  Wrench,
  ShieldCheck,
  FlaskConical,
  Palette,
  ClipboardList,
} from "lucide-react";

// ============================================
// IDENTIDADE VISUAL DOS CENTROS DE CUSTO
// ============================================

const COST_CENTER_ICON_RULES = [
  {
    icon: Monitor,
    tone: "blue",
    keywords: [
      "tecnologia",
      "informatica",
      "ti",
      "software",
      "infraestrutura",
      "desenvolvimento de sistemas",
      "sistemas",
      "digital",
    ],
  },
  {
    icon: UsersRound,
    tone: "purple",
    keywords: [
      "recursos humanos",
      "rh",
      "departamento pessoal",
      "gestao de pessoas",
      "recrutamento",
    ],
  },
  {
    icon: Wallet,
    tone: "green",
    keywords: [
      "financeiro",
      "financas",
      "contabilidade",
      "tesouraria",
      "controladoria",
      "fiscal",
    ],
  },
  {
    icon: Megaphone,
    tone: "yellow",
    keywords: [
      "marketing",
      "publicidade",
      "propaganda",
      "comunicacao",
      "midias sociais",
    ],
  },
  {
    icon: Truck,
    tone: "blue",
    keywords: [
      "logistica",
      "transporte",
      "distribuicao",
      "expedicao",
      "frota",
      "armazenagem",
    ],
  },
  {
    icon: Factory,
    tone: "purple",
    keywords: [
      "producao",
      "industria",
      "fabricacao",
      "manufatura",
      "industrial",
    ],
  },
  {
    icon: Handshake,
    tone: "green",
    keywords: [
      "comercial",
      "vendas",
      "negocios",
      "relacionamento comercial",
    ],
  },
  {
    icon: Scale,
    tone: "purple",
    keywords: [
      "juridico",
      "legal",
      "advocacia",
      "contratos",
    ],
  },
  {
    icon: Headset,
    tone: "blue",
    keywords: [
      "atendimento",
      "suporte",
      "sac",
      "customer success",
      "central de atendimento",
    ],
  },
  {
    icon: ShoppingCart,
    tone: "green",
    keywords: [
      "compras",
      "suprimentos",
      "aquisicoes",
      "fornecedores",
    ],
  },
  {
    icon: GraduationCap,
    tone: "purple",
    keywords: [
      "educacao",
      "treinamento",
      "capacitacao",
      "ensino",
    ],
  },
  {
    icon: Wrench,
    tone: "yellow",
    keywords: [
      "manutencao",
      "servicos tecnicos",
      "reparos",
      "oficina",
    ],
  },
  {
    icon: ShieldCheck,
    tone: "blue",
    keywords: [
      "seguranca",
      "compliance",
      "auditoria",
      "qualidade",
    ],
  },
  {
    icon: FlaskConical,
    tone: "purple",
    keywords: [
      "pesquisa",
      "inovacao",
      "laboratorio",
      "pesquisa e desenvolvimento",
    ],
  },
  {
    icon: Palette,
    tone: "pink",
    keywords: [
      "design",
      "criacao",
      "criativo",
      "identidade visual",
    ],
  },
  {
    icon: ClipboardList,
    tone: "purple",
    keywords: [
      "operacoes",
      "planejamento",
      "gestao",
      "projetos",
    ],
  },
  {
    icon: Building2,
    tone: "purple",
    keywords: [
      "administrativo",
      "administracao",
      "diretoria",
      "presidencia",
      "corporativo",
    ],
  },
];

const DEFAULT_IDENTITY = {
  icon: Building2,
  tone: "purple",
};

// ============================================
// NORMALIZAÇÃO DO TEXTO
// ============================================

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// ============================================
// IDENTIFICAÇÃO POR PALAVRAS COMPLETAS
// ============================================

function matchesKeyword(text, keyword) {
  const normalizedKeyword = normalizeText(keyword);

  return (
    ` ${text} `.includes(` ${normalizedKeyword} `)
  );
}

// ============================================
// IDENTIDADE DO CENTRO DE CUSTO
// ============================================

export function getCostCenterIdentity(name) {
  const normalizedName = normalizeText(name);

  if (!normalizedName) {
    return DEFAULT_IDENTITY;
  }

  const rule = COST_CENTER_ICON_RULES.find(
    ({ keywords }) =>
      keywords.some((keyword) =>
        matchesKeyword(normalizedName, keyword)
      )
  );

  if (!rule) {
    return DEFAULT_IDENTITY;
  }

  return {
    icon: rule.icon,
    tone: rule.tone,
  };
}
