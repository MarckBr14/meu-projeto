
import { useCallback } from "react";

import {
  Settings2,
  Palette,
  Sun,
  Moon,
  Monitor,
  Globe2,
  Languages,
  Wallet,
  CalendarDays,
  Mail,
  Fingerprint,
  Info,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import BrandLogo from "../components/ui/BrandLogo";
import Skeleton from "../components/ui/Skeleton";

import { THEMES, useTheme } from "../contexts/ThemeContext";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";

import { asArray } from "../utils/finance";

import "../styles/settings.css";

// ============================================
// CONFIGURAÇÕES REGIONAIS
// ============================================

const REGIONAL_SETTINGS = [
  {
    id: "language",
    icon: Languages,
    label: "Idioma",
    description: "Idioma de exibição do sistema.",
    value: "Português (Brasil)",
  },
  {
    id: "currency",
    icon: Wallet,
    label: "Moeda",
    description: "Moeda utilizada nos registros financeiros.",
    value: "Real brasileiro (BRL)",
  },
  {
    id: "date",
    icon: CalendarDays,
    label: "Formato de data",
    description: "Padrão de apresentação das datas.",
    value: "DD/MM/AAAA",
  },
];

// ============================================
// OPÇÕES DE APARÊNCIA
// ============================================

const THEME_OPTIONS = [
  {
    id: THEMES.LIGHT,
    label: "Claro",
    description: "Leve e luminoso",
    icon: Sun,
  },
  {
    id: THEMES.DARK,
    label: "Escuro",
    description: "Conforto visual",
    icon: Moon,
  },
  {
    id: THEMES.SYSTEM,
    label: "Sistema",
    description: "Segue seu dispositivo",
    icon: Monitor,
  },
];

const PREVIEW_BAR_HEIGHTS = [
  34, 62, 45, 83, 58, 95,
];

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function formatCnpj(value) {
  if (!value) {
    return "Não informado";
  }

  const digits = String(value).replace(/\D/g, "");

  if (digits.length !== 14) {
    return String(value);
  }

  return digits.replace(
    /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
    "$1.$2.$3/$4-$5"
  );
}

function getCompanyName(company) {
  return (
    company?.nomeFantasia?.trim() ||
    company?.razaoSocial?.trim() ||
    "Organização"
  );
}

function isValidCompanyId(value) {
  const id = Number(value);

  return (
    Number.isInteger(id) &&
    id > 0 &&
    id <= 2147483647
  );
}

// ============================================
// CARREGAMENTO DA ORGANIZAÇÃO
// ============================================

async function loadOrganization({ signal }) {
  const session = getSession();

  if (!isValidCompanyId(session?.idEmpresa)) {
    throw new Error(
      "Não foi possível identificar sua organização."
    );
  }

  const companies = await finityApi.companies({
    signal,
  });

  const company = asArray(companies).find(
    (item) =>
      Number(item.id) === Number(session.idEmpresa)
  );

  if (!company) {
    throw new Error(
      "A organização vinculada à sua conta não foi encontrada."
    );
  }

  return company;
}

// ============================================
// CABEÇALHO DA PÁGINA
// ============================================

function SettingsHeading() {
  return (
    <header className="control-page-heading animate-slide-up">
      <span className="control-page-eyebrow">
        <Settings2 size={15} aria-hidden="true" />
        Preferências do sistema
      </span>

      <h1>Configurações</h1>

      <p>Personalize sua experiência com o Finity.</p>
    </header>
  );
}

// ============================================
// CABEÇALHO DAS SEÇÕES
// ============================================

function SectionHeading({
  icon: Icon,
  title,
  description,
  tone = "purple",
}) {
  return (
    <header className="control-section-heading">
      <div className={`control-section-icon tone-${tone}`}>
        <Icon size={21} aria-hidden="true" />
      </div>

      <div className="control-section-title">
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
    </header>
  );
}

// ============================================
// IDENTIDADE FINITY CONTROL
// ============================================

function ControlDecoration() {
  return (
    <div
      className="control-hero-decoration"
      aria-hidden="true"
    >
      <span />
      <span />
      <span />

      <svg viewBox="0 0 420 220" fill="none">
        <path
          d="M-20 220 C90 30 230 20 440 110"
          stroke="currentColor"
          strokeWidth="1"
        />

        <path
          d="M20 240 C130 70 280 50 460 150"
          stroke="currentColor"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

function ControlHero() {
  return (
    <div className="control-hero">
      <ControlDecoration />

      <div className="control-hero-content">
        <header className="control-hero-header">
          <div
            className="control-hero-brand"
            aria-label="Finity Control"
          >
            <strong>finity.</strong>
            <span>CONTROL</span>
          </div>

          <div className="control-hero-icon">
            <Settings2 size={25} aria-hidden="true" />
          </div>
        </header>

        <div className="control-hero-message">
          <h2>Seu espaço, suas preferências.</h2>

          <p>
            Gerencie sua organização e personalize
            sua experiência em um único lugar.
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================
// STATUS DA ORGANIZAÇÃO
// ============================================

function OrganizationStatus({ active }) {
  const status =
    active === true
      ? {
          label: "Ativa",
          className: "is-active",
        }
      : active === false
        ? {
            label: "Inativa",
            className: "is-inactive",
          }
        : {
            label: "Não informado",
            className: "is-unknown",
          };

  return (
    <span
      className={`control-organization-status ${status.className}`}
    >
      <span aria-hidden="true" />
      {status.label}
    </span>
  );
}

// ============================================
// INFORMAÇÕES DA ORGANIZAÇÃO
// ============================================

function OrganizationDetail({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="control-organization-detail">
      <div className="control-detail-icon">
        <Icon size={17} aria-hidden="true" />
      </div>

      <div className="control-detail-content">
        <dt>{label}</dt>
        <dd>{value || "Não informado"}</dd>
      </div>
    </div>
  );
}

function OrganizationContent({ company }) {
  const companyName = getCompanyName(company);

  const initial =
    companyName.charAt(0).toUpperCase() || "E";

  return (
    <div className="control-organization-content">
      <div className="control-organization-identity">
        <div
          className="control-organization-avatar"
          aria-hidden="true"
        >
          {initial}
        </div>

        <div className="control-organization-name">
          <span>Sua organização</span>

          <h3>{companyName}</h3>

          {company.razaoSocial &&
            company.razaoSocial !== companyName && (
              <p>{company.razaoSocial}</p>
            )}
        </div>

        <OrganizationStatus active={company.ativo} />
      </div>

      <dl className="control-organization-details">
        <OrganizationDetail
          icon={Fingerprint}
          label="CNPJ"
          value={formatCnpj(company.cnpj)}
        />

        <OrganizationDetail
          icon={Mail}
          label="E-mail da organização"
          value={company.email}
        />
      </dl>

      <div className="control-organization-footer">
        <ShieldCheck size={15} aria-hidden="true" />

        <span>
          Organização vinculada à sua conta.
        </span>
      </div>
    </div>
  );
}

// ============================================
// SKELETON DA ORGANIZAÇÃO
// ============================================

function OrganizationSkeleton() {
  return (
    <div
      className="control-organization-content"
      role="status"
      aria-label="Carregando organização"
    >
      <div className="control-organization-identity">
        <Skeleton
          variant="rounded"
          width={58}
          height={58}
        />

        <div className="control-organization-name">
          <Skeleton width={100} height={12} />
          <Skeleton width={160} height={23} />
        </div>

        <Skeleton
          variant="rounded"
          width={60}
          height={26}
        />
      </div>

      <div className="control-organization-details">
        {[1, 2].map((item) => (
          <div
            key={item}
            className="control-organization-detail"
          >
            <Skeleton
              variant="rounded"
              width={36}
              height={36}
            />

            <div className="control-detail-content">
              <Skeleton width={90} height={12} />
              <Skeleton width="80%" height={16} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================
// ERRO DE CARREGAMENTO
// ============================================

function OrganizationError({ message, onRetry }) {
  return (
    <div
      className="control-organization-error"
      role="alert"
    >
      <div className="control-error-icon">
        <AlertCircle size={23} aria-hidden="true" />
      </div>

      <h3>
        Não foi possível carregar a organização
      </h3>

      <p>
        {message ||
          "Tente novamente em alguns instantes."}
      </p>

      <button
        type="button"
        className="finity-btn finity-btn-secondary"
        onClick={onRetry}
      >
        <RefreshCw size={15} aria-hidden="true" />
        Tentar novamente
      </button>
    </div>
  );
}

// ============================================
// CARD DA ORGANIZAÇÃO
// ============================================

function OrganizationCard({
  company,
  loading,
  error,
  onRetry,
}) {
  return (
    <section
      className="control-card control-organization-card animate-slide-up"
      aria-label="Sua organização"
      aria-busy={loading}
    >
      <ControlHero />

      {loading ? (
        <OrganizationSkeleton />
      ) : error || !company ? (
        <OrganizationError
          message={
            typeof error === "string"
              ? error
              : error?.message
          }
          onRetry={onRetry}
        />
      ) : (
        <OrganizationContent company={company} />
      )}
    </section>
  );
}

// ============================================
// MINIATURA DOS TEMAS
// ============================================

function ThemePreview({ theme }) {
  const isDark = theme === THEMES.DARK;
  const isSystem = theme === THEMES.SYSTEM;

  const className = [
    "control-theme-preview",
    isDark ? "preview-dark" : "",
    isSystem ? "preview-system" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={className} aria-hidden="true">
      <span className="control-mini-sidebar">
        <span className="control-mini-logo" />

        <span className="control-mini-navigation">
          <span className="is-selected" />
          <span />
          <span />
          <span />
        </span>
      </span>

      <span className="control-mini-content">
        <span className="control-mini-heading">
          <span />
          <span />
        </span>

        <span className="control-mini-cards">
          <span className="control-mini-card primary">
            <span />
            <strong />
          </span>

          <span className="control-mini-card">
            <span />
            <strong />
          </span>
        </span>

        <span className="control-mini-chart">
          <span className="control-mini-chart-heading" />

          <span className="control-mini-bars">
            {PREVIEW_BAR_HEIGHTS.map((height, index) => (
              <span
                key={index}
                style={{
                  "--bar-height": `${height}%`,
                }}
              />
            ))}
          </span>
        </span>
      </span>
    </span>
  );
}

// ============================================
// OPÇÃO DE TEMA
// ============================================

function ThemeOption({
  option,
  selected,
  onSelect,
}) {
  const Icon = option.icon;

  return (
    <button
      type="button"
      className={`control-theme-option ${
        selected ? "is-selected" : ""
      }`}
      aria-pressed={selected}
      onClick={() => onSelect(option.id)}
    >
      <span className="control-theme-visual">
        <ThemePreview theme={option.id} />

        {selected && (
          <span
            className="control-theme-check"
            aria-hidden="true"
          >
            <CheckCircle2 size={17} />
          </span>
        )}
      </span>

      <span className="control-theme-option-info">
        <span className="control-theme-option-label">
          <Icon size={17} aria-hidden="true" />
          <strong>{option.label}</strong>
        </span>

        <small>{option.description}</small>
      </span>

      <span className="control-theme-availability">
        {selected
          ? "Tema selecionado"
          : "Selecionar tema"}
      </span>
    </button>
  );
}

// ============================================
// INFORMAÇÃO SOBRE O TEMA
// ============================================

function ThemeNotice({ theme, resolvedTheme }) {
  const isSystem = theme === THEMES.SYSTEM;

  const themeLabel =
    resolvedTheme === THEMES.DARK
      ? "escuro"
      : "claro";

  const Icon = isSystem
    ? Monitor
    : CheckCircle2;

  return (
    <div
      className="control-appearance-notice"
      role="status"
      aria-live="polite"
    >
      <Icon size={17} aria-hidden="true" />

      <p>
        {isSystem ? (
          <>
            <strong>Sincronizado com seu dispositivo.</strong>
            {" "}
            O Finity está utilizando o tema {themeLabel}
            {" "}e acompanhará as alterações do sistema.
          </>
        ) : (
          <>
            <strong>Tema {themeLabel} selecionado.</strong>
            {" "}
            Sua preferência é armazenada automaticamente
            neste navegador, quando disponível.
          </>
        )}
      </p>
    </div>
  );
}

// ============================================
// APARÊNCIA
// ============================================

function AppearanceCard() {
  const {
    theme,
    resolvedTheme,
    setTheme,
  } = useTheme();

  return (
    <section className="control-card control-appearance-card animate-slide-up animation-delay-1">
      <SectionHeading
        icon={Palette}
        title="Aparência"
        description="Escolha como o Finity será exibido."
      />

      <div
        className="control-theme-options"
        role="group"
        aria-label="Opções de aparência"
      >
        {THEME_OPTIONS.map((option) => (
          <ThemeOption
            key={option.id}
            option={option}
            selected={option.id === theme}
            onSelect={setTheme}
          />
        ))}
      </div>

      <ThemeNotice
        theme={theme}
        resolvedTheme={resolvedTheme}
      />
    </section>
  );
}

// ============================================
// PREFERÊNCIAS REGIONAIS
// ============================================

function RegionalSetting({
  icon: Icon,
  label,
  description,
  value,
}) {
  return (
    <div className="control-regional-row">
      <div className="control-regional-identity">
        <div className="control-regional-icon">
          <Icon size={19} aria-hidden="true" />
        </div>

        <div>
          <dt>{label}</dt>
          <small>{description}</small>
        </div>
      </div>

      <dd className="control-regional-value">
        {value}
      </dd>
    </div>
  );
}

function RegionalSettingsCard() {
  return (
    <section className="control-card control-regional-card animate-slide-up animation-delay-2">
      <SectionHeading
        icon={Globe2}
        title="Preferências regionais"
        description="Padrões de exibição das informações."
        tone="blue"
      />

      <dl className="control-regional-list">
        {REGIONAL_SETTINGS.map((setting) => (
          <RegionalSetting
            key={setting.id}
            {...setting}
          />
        ))}
      </dl>
    </section>
  );
}

// ============================================
// SOBRE O FINITY
// ============================================

function AboutCard() {
  return (
    <section className="control-card control-about-card animate-slide-up animation-delay-3">
      <SectionHeading
        icon={Info}
        title="Sobre o Finity"
        description="Conheça seu ambiente de gestão financeira."
      />

      <div className="control-about-brand">
        <BrandLogo size="large" />

        <span className="control-product-label">
          Web
        </span>
      </div>

      <div className="control-about-description">
        <h3>Mais clareza para suas finanças.</h3>

        <p>
          O Finity reúne suas movimentações,
          contas a pagar, contas a receber e
          informações financeiras em uma
          experiência simples e organizada.
        </p>
      </div>

      <div className="control-about-footer">
        <Sparkles size={16} aria-hidden="true" />

        <span>Desenvolvido para simplificar.</span>
      </div>
    </section>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function SettingsPage() {
  const loader = useCallback(loadOrganization, []);

  const {
    data: company,
    loading,
    error,
    reload,
  } = useApiResource(loader);

  return (
    <section className="finity-control-page">
      <SettingsHeading />

      <div className="control-layout">
        <OrganizationCard
          company={company}
          loading={loading}
          error={error}
          onRetry={reload}
        />

        <AppearanceCard />

        <RegionalSettingsCard />

        <AboutCard />
      </div>

      <footer className="control-page-footer">
        <ShieldCheck size={15} aria-hidden="true" />

        <span>
          Finity — Seu ambiente de gestão financeira.
        </span>
      </footer>
    </section>
  );
}
