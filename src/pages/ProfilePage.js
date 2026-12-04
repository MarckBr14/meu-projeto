
import { useCallback, useState } from "react";
import { Link } from "react-router-dom";

import {
  Fingerprint,
  ShieldCheck,
  Building2,
  Mail,
  CalendarDays,
  Settings2,
  ArrowUpRight,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sun,
  Moon,
  Monitor,
  LockKeyhole,
} from "lucide-react";

import Skeleton from "../components/ui/Skeleton";
import PasswordSupportModal from "../components/ui/PasswordSupportModal";

import { THEMES, useTheme } from "../contexts/ThemeContext";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";

import {
  asArray,
  formatDate,
  lookupName,
} from "../utils/finance";

import "../styles/profile.css";

// ============================================
// CONSTANTES
// ============================================

const THEME_DETAILS = {
  [THEMES.LIGHT]: {
    label: "Tema claro",
    icon: Sun,
  },

  [THEMES.DARK]: {
    label: "Tema escuro",
    icon: Moon,
  },

  [THEMES.SYSTEM]: {
    label: "Tema do sistema",
    icon: Monitor,
  },
};

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function isValidId(value) {
  const id = Number(value);

  return (
    Number.isInteger(id) &&
    id > 0 &&
    id <= 2147483647
  );
}

function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!parts.length) {
    return "?";
  }

  if (parts.length === 1) {
    return parts[0]
      .slice(0, 2)
      .toUpperCase();
  }

  return (
    parts[0][0] +
    parts[parts.length - 1][0]
  ).toUpperCase();
}

function getCompanyName(company) {
  return (
    company?.nomeFantasia?.trim() ||
    company?.razaoSocial?.trim() ||
    "Organização não informada"
  );
}

function formatMemberSince(value) {
  if (!value) {
    return "Não informado";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Não informado";
  }

  // Preserva a data de cadastro sem deslocamento
  // causado pelo fuso horário.
  const dateKey = String(value).slice(0, 10);

  if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    const normalizedDate = new Date(
      `${dateKey}T12:00:00`
    );

    if (!Number.isNaN(normalizedDate.getTime())) {
      return normalizedDate.toLocaleDateString(
        "pt-BR",
        {
          day: "numeric",
          month: "long",
          year: "numeric",
        }
      );
    }
  }

  return formatDate(value);
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadOptionalResource(loader) {
  try {
    return await loader();
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }

    return null;
  }
}

async function loadProfileData({ signal }) {
  const session = getSession();

  if (
    !isValidId(session?.idUsuario) ||
    !isValidId(session?.idEmpresa)
  ) {
    throw new Error(
      "Não foi possível identificar sua conta."
    );
  }

  const [users, profiles, companies] =
    await Promise.all([
      finityApi.users({ signal }),

      loadOptionalResource(() =>
        finityApi.profiles({ signal })
      ),

      loadOptionalResource(() =>
        finityApi.companies({ signal })
      ),
    ]);

  const user = asArray(users).find(
    (item) =>
      Number(item.id) ===
        Number(session.idUsuario) &&
      Number(item.idEmpresa) ===
        Number(session.idEmpresa)
  );

  if (!user) {
    throw new Error(
      "Não foi possível localizar seu perfil."
    );
  }

  const company = asArray(companies).find(
    (item) =>
      Number(item.id) ===
      Number(session.idEmpresa)
  );

  const role = lookupName(
    profiles,
    user.idPerfil,
    "Perfil não informado"
  );

  return {
    user,
    company: company || null,
    role,
  };
}

// ============================================
// CABEÇALHO DA PÁGINA
// ============================================

function IdentityHeading() {
  return (
    <header className="identity-page-heading animate-slide-up">
      <span className="identity-page-eyebrow">
        <Fingerprint
          size={15}
          aria-hidden="true"
        />

        Sua identidade digital
      </span>

      <h1>Meu perfil</h1>

      <p>
        Conheça sua identidade e seu vínculo
        com a organização.
      </p>
    </header>
  );
}

// ============================================
// DECORAÇÃO DA CREDENCIAL
// ============================================

function IdentityDecoration() {
  return (
    <div
      className="identity-decoration"
      aria-hidden="true"
    >
      <span />
      <span />
      <span />
      <span />

      <svg
        viewBox="0 0 620 340"
        fill="none"
      >
        <path
          d="M-30 360 C150 60 370 20 650 160"
          stroke="currentColor"
          strokeWidth="1"
        />

        <path
          d="M20 380 C210 100 430 60 680 210"
          stroke="currentColor"
          strokeWidth="1"
        />

        <path
          d="M80 400 C260 150 480 100 700 260"
          stroke="currentColor"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

// ============================================
// STATUS DA CONTA
// ============================================

function IdentityStatus({ active }) {
  const status =
    active === true
      ? {
          label: "Conta ativa",
          className: "is-active",
        }
      : active === false
        ? {
            label: "Conta inativa",
            className: "is-inactive",
          }
        : {
            label: "Status não informado",
            className: "is-unknown",
          };

  return (
    <span
      className={`identity-status ${status.className}`}
    >
      <span aria-hidden="true" />

      {status.label}
    </span>
  );
}

// ============================================
// CREDENCIAL DIGITAL
// ============================================

function IdentityCard({ user, role }) {
  const name =
    user.nome?.trim() || "Nome não informado";

  const initials = getInitials(user.nome);

  return (
    <section
      className="identity-credential animate-slide-up"
      aria-label="Sua credencial digital"
    >
      <IdentityDecoration />

      <div className="identity-credential-content">

        {/* IDENTIDADE DA MARCA */}

        <header className="identity-credential-header">
          <div
            className="identity-brand"
            aria-label="Finity Identity"
          >
            <strong>finity.</strong>

            <span>IDENTITY</span>
          </div>

          <IdentityStatus active={user.ativo} />
        </header>

        {/* IDENTIFICAÇÃO PESSOAL */}

        <div className="identity-person">
          <div className="identity-avatar-wrapper">
            <div
              className="identity-avatar"
              aria-hidden="true"
            >
              {initials}
            </div>

            {user.ativo === true && (
              <span
                className="identity-avatar-badge"
                aria-hidden="true"
              >
                <CheckCircle2 size={19} />
              </span>
            )}
          </div>

          <div className="identity-person-content">
            <span className="identity-person-eyebrow">
              Membro da organização
            </span>

            <h2>{name}</h2>

            <div className="identity-person-email">
              <Mail
                size={16}
                aria-hidden="true"
              />

              <span>
                {user.email || "E-mail não informado"}
              </span>
            </div>

            <span className="identity-role-badge">
              <ShieldCheck
                size={15}
                aria-hidden="true"
              />

              {role}
            </span>
          </div>
        </div>

        {/* RODAPÉ DA CREDENCIAL */}

        <footer className="identity-credential-footer">
          <div className="identity-member-since">
            <div className="identity-footer-icon">
              <CalendarDays
                size={19}
                aria-hidden="true"
              />
            </div>

            <div>
              <span>Membro desde</span>

              <strong>
                {formatMemberSince(
                  user.dataCadastro
                )}
              </strong>
            </div>
          </div>

          <div className="identity-credential-signature">
            <Fingerprint
              size={28}
              aria-hidden="true"
            />

            <div>
              <span>Identidade profissional</span>

              <strong>Finity Web</strong>
            </div>
          </div>
        </footer>
      </div>
    </section>
  );
}

// ============================================
// CABEÇALHO DOS CARTÕES
// ============================================

function IdentitySectionHeading({
  icon: Icon,
  title,
  description,
  tone = "purple",
}) {
  return (
    <header className="identity-section-heading">
      <div
        className={`identity-section-icon tone-${tone}`}
      >
        <Icon
          size={21}
          aria-hidden="true"
        />
      </div>

      <div>
        <h2>{title}</h2>

        <p>{description}</p>
      </div>
    </header>
  );
}

// ============================================
// ORGANIZAÇÃO
// ============================================

function OrganizationCard({ company }) {
  const companyName = getCompanyName(company);

  return (
    <section className="identity-panel identity-organization-card animate-slide-up animation-delay-1">
      <IdentitySectionHeading
        icon={Building2}
        title="Minha organização"
        description="Seu vínculo empresarial."
      />

      <div className="identity-organization-content">
        <div
          className="identity-organization-avatar"
          aria-hidden="true"
        >
          {company
            ? getInitials(companyName)
            : <Building2 size={24} />}
        </div>

        <div className="identity-organization-name">
          <span>Organização vinculada</span>

          <h3>{companyName}</h3>

          {company?.razaoSocial &&
            company.razaoSocial !== companyName && (
              <p>{company.razaoSocial}</p>
            )}
        </div>
      </div>

      <footer className="identity-panel-footer">
        {company ? (
          <>
            <Building2
              size={16}
              aria-hidden="true"
            />

            <span>
              Organização vinculada à sua conta.
            </span>
          </>
        ) : (
          <>
            <AlertCircle
              size={16}
              aria-hidden="true"
            />

            <span>
              Informações da organização indisponíveis.
            </span>
          </>
        )}
      </footer>
    </section>
  );
}

// ============================================
// PERFIL DE ACESSO
// ============================================

function AccessCard({ user, role }) {
  const status =
    user.ativo === true
      ? {
          label: "Conta ativa",
          className: "is-active",
          icon: CheckCircle2,
        }
      : user.ativo === false
        ? {
            label: "Conta inativa",
            className: "is-inactive",
            icon: AlertCircle,
          }
        : {
            label: "Status não informado",
            className: "is-unknown",
            icon: AlertCircle,
          };

  const StatusIcon = status.icon;

  return (
    <section className="identity-panel identity-access-card animate-slide-up animation-delay-2">
      <IdentitySectionHeading
        icon={ShieldCheck}
        title="Meu acesso"
        description="Seu perfil na plataforma."
      />

      <div className="identity-access-content">
        <div
          className="identity-access-symbol"
          aria-hidden="true"
        >
          <ShieldCheck size={27} />
        </div>

        <div className="identity-access-info">
          <span>Perfil de acesso</span>

          <h3>{role}</h3>

          <p>Perfil vinculado à sua conta.</p>
        </div>
      </div>

      <footer
        className={`identity-panel-footer ${status.className}`}
      >
        <StatusIcon
          size={16}
          aria-hidden="true"
        />

        <span>{status.label}</span>
      </footer>
    </section>
  );
}

// ============================================
// PREFERÊNCIAS DE APARÊNCIA
// ============================================

function PreferencesCard() {
  const { theme } = useTheme();

  const themeDetails =
    THEME_DETAILS[theme] ||
    THEME_DETAILS[THEMES.LIGHT];

  const ThemeIcon = themeDetails.icon;

  return (
    <section className="identity-panel identity-preferences-card animate-slide-up animation-delay-3">
      <div className="identity-preferences-content">
        <div className="identity-preferences-icon">
          <Settings2
            size={24}
            aria-hidden="true"
          />
        </div>

        <div className="identity-preferences-text">
          <h2>Do seu jeito</h2>

          <p>
            Personalize a aparência do seu
            ambiente financeiro.
          </p>

          <span className="identity-current-theme">
            <ThemeIcon
              size={14}
              aria-hidden="true"
            />

            {themeDetails.label}
          </span>
        </div>
      </div>

      <Link
        to="/configuracoes"
        className="identity-settings-link"
      >
        Configurações

        <ArrowUpRight
          size={17}
          aria-hidden="true"
        />
      </Link>
    </section>
  );
}

// ============================================
// FINITY SECURITY
// ============================================

function SecurityCard() {
  const [passwordSupportOpen, setPasswordSupportOpen] =
    useState(false);

  function openPasswordSupport() {
    setPasswordSupportOpen(true);
  }

  function closePasswordSupport() {
    setPasswordSupportOpen(false);
  }

  return (
    <>
      <section className="identity-panel identity-preferences-card identity-security-card animate-slide-up animation-delay-4">
        <div className="identity-preferences-content">
          <div className="identity-preferences-icon">
            <ShieldCheck
              size={24}
              aria-hidden="true"
            />
          </div>

          <div className="identity-preferences-text">
            <h2>Segurança da conta</h2>

            <p>
              Saiba como solicitar a alteração
              das suas credenciais de acesso.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="identity-settings-link identity-security-button"
          onClick={openPasswordSupport}
          aria-haspopup="dialog"
        >
          <LockKeyhole
            size={16}
            aria-hidden="true"
          />

          Alterar senha

          <ArrowUpRight
            size={17}
            className="identity-security-arrow"
            aria-hidden="true"
          />
        </button>
      </section>

      <PasswordSupportModal
        open={passwordSupportOpen}
        mode="change"
        onClose={closePasswordSupport}
      />
    </>
  );
}

// ============================================
// SKELETON DA PÁGINA
// ============================================

function IdentitySkeleton() {
  return (
    <div
      className="identity-loading"
      role="status"
      aria-label="Carregando seu perfil"
    >
      <div className="identity-credential identity-credential-skeleton">
        <div className="identity-credential-content">
          <header className="identity-credential-header">
            <Skeleton
              width={150}
              height={28}
            />

            <Skeleton
              variant="rounded"
              width={100}
              height={28}
            />
          </header>

          <div className="identity-person">
            <Skeleton
              variant="rounded"
              width={104}
              height={104}
            />

            <div className="identity-person-content">
              <Skeleton
                width={150}
                height={12}
              />

              <Skeleton
                width="85%"
                height={32}
              />

              <Skeleton
                width="70%"
                height={16}
              />

              <Skeleton
                variant="rounded"
                width={120}
                height={28}
              />
            </div>
          </div>

          <footer className="identity-credential-footer">
            <Skeleton
              width={180}
              height={32}
            />

            <Skeleton
              width={110}
              height={32}
            />
          </footer>
        </div>
      </div>

      <div className="identity-details-grid">
        {[1, 2].map((item) => (
          <div
            className="identity-panel identity-panel-skeleton"
            key={item}
          >
            <div className="identity-section-heading">
              <Skeleton
                variant="rounded"
                width={44}
                height={44}
              />

              <div>
                <Skeleton
                  width={140}
                  height={18}
                />

                <Skeleton
                  width={170}
                  height={12}
                />
              </div>
            </div>

            <Skeleton
              variant="rounded"
              width="100%"
              height={90}
            />

            <Skeleton
              width="65%"
              height={14}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================
// ESTADO DE ERRO
// ============================================

function IdentityError({ error, onRetry }) {
  const message =
    typeof error === "string"
      ? error
      : error?.message;

  return (
    <section
      className="identity-panel identity-error"
      role="alert"
    >
      <div className="identity-error-icon">
        <AlertCircle
          size={30}
          aria-hidden="true"
        />
      </div>

      <h2>
        Não foi possível carregar seu perfil
      </h2>

      <p>
        {message ||
          "Tente novamente em alguns instantes."}
      </p>

      <button
        type="button"
        className="finity-btn finity-btn-secondary"
        onClick={onRetry}
      >
        <RefreshCw
          size={16}
          aria-hidden="true"
        />

        Tentar novamente
      </button>
    </section>
  );
}

// ============================================
// RODAPÉ
// ============================================

function IdentityFooter() {
  return (
    <footer className="identity-page-footer">
      <Fingerprint
        size={16}
        aria-hidden="true"
      />

      <span>
        Finity Identity — Sua identidade, seu espaço.
      </span>
    </footer>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function ProfilePage() {
  const loader = useCallback(
    loadProfileData,
    []
  );

  const {
    data,
    loading,
    error,
    reload,
  } = useApiResource(loader);

  return (
    <section className="finity-identity-page">
      <IdentityHeading />

      {loading ? (
        <IdentitySkeleton />
      ) : error || !data?.user ? (
        <IdentityError
          error={error}
          onRetry={reload}
        />
      ) : (
        <div className="identity-layout">
          <IdentityCard
            user={data.user}
            role={data.role}
          />

          <div className="identity-details-grid">
            <OrganizationCard
              company={data.company}
            />

            <AccessCard
              user={data.user}
              role={data.role}
            />
          </div>
        </div>
      )}

      <PreferencesCard />

      <SecurityCard />

      <IdentityFooter />
    </section>
  );
}
