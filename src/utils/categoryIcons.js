
import {
  Tag,
  Monitor,
  BriefcaseBusiness,
  ShoppingBag,
  UsersRound,
  Building2,
  Car,
  Utensils,
  GraduationCap,
  Megaphone,
  Zap,
  Wifi,
  HeartPulse,
  Landmark,
  Package,
  Wallet,
} from "lucide-react";

// ============================================
// REGRAS DE IDENTIFICAÇÃO
// ============================================

const CATEGORY_ICON_RULES = [
  {
    keywords: [
      "software",
      "licenca",
      "tecnologia",
      "informatica",
      "sistema",
      "hospedagem",
    ],
    icon: Monitor,
  },
  {
    keywords: [
      "consultoria",
      "assessoria",
      "servico",
      "honorario",
    ],
    icon: BriefcaseBusiness,
  },
  {
    keywords: ["venda", "comercio", "loja"],
    icon: ShoppingBag,
  },
  {
    keywords: [
      "salario",
      "funcionario",
      "folha",
      "equipe",
      "pessoal",
    ],
    icon: UsersRound,
  },
  {
    keywords: [
      "aluguel",
      "imovel",
      "escritorio",
      "estrutura",
    ],
    icon: Building2,
  },
  {
    keywords: [
      "transporte",
      "combustivel",
      "veiculo",
      "estacionamento",
      "frete",
    ],
    icon: Car,
  },
  {
    keywords: [
      "alimentacao",
      "lanche",
      "restaurante",
      "refeicao",
    ],
    icon: Utensils,
  },
  {
    keywords: [
      "educacao",
      "curso",
      "treinamento",
      "capacitacao",
    ],
    icon: GraduationCap,
  },
  {
    keywords: [
      "marketing",
      "publicidade",
      "propaganda",
      "anuncio",
    ],
    icon: Megaphone,
  },
  {
    keywords: ["energia", "eletricidade", "luz"],
    icon: Zap,
  },
  {
    keywords: [
      "internet",
      "telefone",
      "telefonia",
      "comunicacao",
    ],
    icon: Wifi,
  },
  {
    keywords: [
      "saude",
      "medico",
      "hospital",
      "farmacia",
    ],
    icon: HeartPulse,
  },
  {
    keywords: [
      "imposto",
      "tributo",
      "taxa",
      "banco",
      "tarifa",
    ],
    icon: Landmark,
  },
  {
    keywords: [
      "estoque",
      "material",
      "produto",
      "mercadoria",
    ],
    icon: Package,
  },
  {
    keywords: [
      "despesa",
      "pagamento",
      "recebimento",
      "financeiro",
      "investimento",
    ],
    icon: Wallet,
  },
];

// ============================================
// NORMALIZAÇÃO DO NOME
// ============================================

function normalizeName(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// ============================================
// IDENTIFICAÇÃO DO ÍCONE
// ============================================

export function getCategoryIcon(name) {
  const normalizedName = normalizeName(name);

  const matchingRule = CATEGORY_ICON_RULES.find(
    ({ keywords }) =>
      keywords.some((keyword) =>
        normalizedName.includes(keyword)
      )
  );

  return matchingRule?.icon || Tag;
}
