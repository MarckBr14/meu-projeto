
import { useCallback, useMemo, useState } from "react";

import {
  Plus,
  Search,
  UsersRound,
  ShieldCheck,
  UserRoundCheck,
  UserRoundX,
  UserRound,
  Pencil,
  SearchX,
  RotateCcw,
  SlidersHorizontal,
  CalendarDays,
  Mail,
  AlertCircle,
} from "lucide-react";

import {
  ROLES,
  PERMISSIONS,
  isAdmin,
  hasPermission,
  getRoleName,
} from "../config/permissions";

import UserModal from "../components/admin/UserModal";
import Toast from "../components/ui/Toast";
import Select from "../components/ui/Select";
import Skeleton from "../components/ui/Skeleton";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";
import { asArray, formatDate } from "../utils/finance";

import "../styles/users.css";

// ============================================
// CONSTANTES
// ============================================

const DEFAULT_FILTERS = {
  query: "",
  status: "Todos",
  role: "Todos",
};

const STATUS_OPTIONS = [
  { value: "Todos", label: "Todos os status" },
  { value: "Ativo", label: "Ativos" },
  { value: "Inativo", label: "Inativos" },
];

const TABLE_COLUMNS = [
  "Usuário",
  "Perfil de acesso",
  "Data de cadastro",
  "Status",
  "Ações",
];

const AVATAR_TONES = [
  "purple",
  "blue",
  "green",
  "orange",
  "pink",
];

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function isValidId(value) {
  const id = Number(value);

  return (
    Number.isSafeInteger(id) &&
    id > 0 &&
    id <= 2147483647
  );
}

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function belongsToCompany(user, companyId) {
  return (
    isValidId(companyId) &&
    Number(user?.idEmpresa) === companyId
  );
}



function getInitials(name) {
  const parts = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "?";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return (
    parts[0].charAt(0) +
    parts[parts.length - 1].charAt(0)
  ).toUpperCase();
}

function getAvatarTone(id) {
  if (!isValidId(id)) {
    return AVATAR_TONES[0];
  }

  return AVATAR_TONES[
    (Number(id) - 1) % AVATAR_TONES.length
  ];
}

function getPercentage(value, total) {
  if (!total) {
    return 0;
  }

  return Math.round((value / total) * 100);
}

function getPercentageLabel(value, total) {
  return total
    ? `${getPercentage(value, total)}% da equipe`
    : "Sem usuários cadastrados";
}

function getRecordLabel(count) {
  return `${count} ${count === 1 ? "usuário" : "usuários"}`;
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadPageData({ signal }) {
  const [users, profiles] = await Promise.all([
    finityApi.users({ signal }),
    finityApi.profiles({ signal }),
  ]);

  if (
    !Array.isArray(users) ||
    !Array.isArray(profiles)
  ) {
    throw new Error(
      "Não foi possível interpretar os dados da equipe."
    );
  }

  return {
    users,
    profiles,
  };
}

function buildUsers(data, companyId) {
  if (!data) {
    return [];
  }

  return asArray(data.users)
    .filter(
      (user) =>
        isValidId(user?.id) &&
        belongsToCompany(user, companyId)
    )
    .map((user) => ({
      ...user,

      roleName: getRoleName(user.idPerfil),

      statusLabel:
        user.ativo ? "Ativo" : "Inativo",

      isAdmin: isAdmin(user.idPerfil),
    }))
    .sort((a, b) =>
      String(a.nome ?? "").localeCompare(
        String(b.nome ?? ""),
        "pt-BR",
        { sensitivity: "base" }
      )
    );
}

// ============================================
// FILTROS E INDICADORES
// ============================================

function filterUsers(users, filters) {
  const query = normalizeText(filters.query);

  return users.filter((user) => {
    const searchableText = normalizeText(
      `${user.nome ?? ""} ${user.email ?? ""}`
    );

    const matchesQuery =
      searchableText.includes(query);

    const matchesStatus =
      filters.status === "Todos" ||
      user.statusLabel === filters.status;

    const matchesRole =
      filters.role === "Todos" ||
      String(user.idPerfil) === filters.role;

    return (
      matchesQuery &&
      matchesStatus &&
      matchesRole
    );
  });
}

function calculateMetrics(users) {
  return users.reduce(
    (metrics, user) => {
      metrics.total++;

      if (user.ativo) {
        metrics.active++;
      } else {
        metrics.inactive++;
      }

      if (user.isAdmin) {
        metrics.admins++;
      }

      return metrics;
    },
    {
      total: 0,
      active: 0,
      inactive: 0,
      admins: 0,
    }
  );
}

function buildMetricCards(metrics) {
  const {
    total,
    active,
    inactive,
    admins,
  } = metrics;

  return [
    {
      id: "total",
      label: "Total de usuários",
      value: total,
      description: "Usuários cadastrados",
      icon: UsersRound,
      tone: "primary",
    },
    {
      id: "admins",
      label: "Administradores",
      value: admins,
      description: getPercentageLabel(admins, total),
      icon: ShieldCheck,
      tone: "purple",
    },
    {
      id: "active",
      label: "Usuários ativos",
      value: active,
      description: getPercentageLabel(active, total),
      progress: getPercentage(active, total),
      icon: UserRoundCheck,
      tone: "green",
    },
    {
      id: "inactive",
      label: "Usuários inativos",
      value: inactive,
      description: getPercentageLabel(inactive, total),
      progress: getPercentage(inactive, total),
      icon: UserRoundX,
      tone: "neutral",
    },
  ];
}

// ============================================
// CABEÇALHO DA PÁGINA
// ============================================

function UsersHeading({
  onCreate,
  disabled,
  canManage,
}) {
  return (
    <header className="team-heading animate-slide-up">
      <div className="team-heading-content">
        <span className="team-eyebrow">
          <ShieldCheck size={15} />

          Administração e acesso
        </span>

        <h1>Usuários</h1>

        <p>
          Gerencie sua equipe e controle os acessos
          ao Finity.
        </p>
      </div>

      {canManage && (
        <button
          type="button"
          className="team-create-button"
          onClick={onCreate}
          disabled={disabled}
        >
          <Plus size={19} />

          Novo usuário
        </button>
      )}
    </header>
  );
}

// ============================================
// INDICADOR DE PROGRESSO
// ============================================

function MetricProgress({
  value,
  label,
}) {
  return (
    <div
      className="team-metric-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <div
        className="team-metric-progress-fill"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

// ============================================
// CARD DE INDICADOR
// ============================================

function TeamMetricCard({
  item,
  index,
  loading,
  error,
}) {
  const Icon = item.icon;

  return (
    <article
      className={
        `team-metric-card ${item.tone} animate-slide-up`
      }
      style={{
        "--animation-delay": `${index * 70}ms`,
      }}
    >
      {item.tone === "primary" && (
        <div
          className="team-metric-decoration"
          aria-hidden="true"
        >
          <span />
          <span />
          <span />
        </div>
      )}

      <div className="team-metric-header">
        <h2>{item.label}</h2>

        <div className="team-metric-icon">
          <Icon size={21} />
        </div>
      </div>

      <div className="team-metric-content">
        {loading ? (
          <>
            <Skeleton
              width={54}
              height={32}
            />

            <Skeleton
              width="65%"
              height={12}
            />
          </>
        ) : (
          <>
            <strong className="team-metric-value">
              {error
                ? "—"
                : String(item.value).padStart(2, "0")}
            </strong>

            {!error &&
              item.progress !== undefined && (
                <MetricProgress
                  value={item.progress}
                  label={item.label}
                />
              )}

            <span className="team-metric-description">
              {error
                ? "Dados indisponíveis"
                : item.description}
            </span>
          </>
        )}
      </div>
    </article>
  );
}

// ============================================
// RESUMO DA EQUIPE
// ============================================

function TeamMetrics({
  metrics,
  loading,
  error,
}) {
  const items = buildMetricCards(metrics);

  return (
    <section
      className="team-metrics"
      aria-label="Indicadores da equipe"
      aria-busy={loading}
    >
      {items.map((item, index) => (
        <TeamMetricCard
          key={item.id}
          item={item}
          index={index}
          loading={loading}
          error={error}
        />
      ))}
    </section>
  );
}

// ============================================
// FILTROS
// ============================================

function UserFilters({
  filters,
  profiles,
  count,
  hasFilters,
  disabled,
  onChange,
  onClear,
}) {
  const profileOptions = [
    {
      value: "Todos",
      label: "Todos os perfis",
    },
    ...profiles.map((profile) => ({
      value: String(profile.id),
      label: profile.nome,
    })),
  ];

  return (
    <section
      className="team-filters-panel animate-slide-up animation-delay-2"
      aria-label="Filtros de usuários"
    >
      <header className="team-filters-heading">
        <div className="team-filters-title">
          <SlidersHorizontal size={17} />

          <h2>Filtros</h2>
        </div>

        {!disabled && (
          <span
            className="team-filters-count"
            aria-live="polite"
          >
            {getRecordLabel(count)}{" "}
            {count === 1 ? "encontrado" : "encontrados"}
          </span>
        )}
      </header>

      <div className="team-filters-grid">
        <div className="team-search-field">
          <label htmlFor="team-user-search">
            Pesquisar
          </label>

          <div className="team-search-control">
            <Search size={18} />

            <input
              id="team-user-search"
              type="search"
              value={filters.query}
              onChange={(event) =>
                onChange("query", event.target.value)
              }
              placeholder="Nome ou e-mail..."
              disabled={disabled}
            />
          </div>
        </div>

        <Select
          label="Status"
          value={filters.status}
          options={STATUS_OPTIONS}
          onChange={(value) =>
            onChange("status", value)
          }
          disabled={disabled}
          className="team-filter-select"
        />

        <Select
          label="Perfil"
          value={filters.role}
          options={profileOptions}
          onChange={(value) =>
            onChange("role", value)
          }
          disabled={disabled}
          className="team-filter-select"
        />

        <button
          type="button"
          className="team-clear-filters"
          onClick={onClear}
          disabled={disabled || !hasFilters}
        >
          <RotateCcw size={16} />

          Limpar filtros
        </button>
      </div>
    </section>
  );
}

// ============================================
// AVATAR DO USUÁRIO
// ============================================

function UserAvatar({
  user,
  isCurrentUser,
}) {
  const tone = getAvatarTone(user.id);

  return (
    <div
      className={
        `team-avatar ${tone} ${
          isCurrentUser ? "is-current" : ""
        }`
      }
      aria-hidden="true"
    >
      <span>{getInitials(user.nome)}</span>

      <span
        className={
          `team-avatar-status ${
            user.ativo ? "active" : "inactive"
          }`
        }
      />
    </div>
  );
}

// ============================================
// PERFIL DE ACESSO
// ============================================

function UserRole({ user }) {
  const Icon = user.isAdmin
    ? ShieldCheck
    : UserRound;

  return (
    <span
      className={
        `team-role-badge ${
          user.isAdmin ? "administrator" : "standard"
        }`
      }
    >
      <Icon size={15} />

      {user.roleName}
    </span>
  );
}

// ============================================
// STATUS DO USUÁRIO
// ============================================

function UserStatus({ active }) {
  return (
    <span
      className={
        `team-status-badge ${
          active ? "active" : "inactive"
        }`
      }
    >
      <span
        className="team-status-dot"
        aria-hidden="true"
      />

      {active ? "Ativo" : "Inativo"}
    </span>
  );
}

// ============================================
// LINHA DA TABELA
// ============================================

function UserRow({
  user,
  index,
  currentUserId,
  onEdit,
  disabled,
}) {
  const isCurrentUser =
    Number(user.id) === currentUserId;

  const name =
    user.nome || "Usuário sem nome";

  return (
    <tr
      className={
        `team-user-row animate-fade-in ${
          isCurrentUser ? "is-current-user" : ""
        }`
      }
      style={{
        "--animation-delay":
          `${Math.min(index, 7) * 50}ms`,
      }}
    >
      <td>
        <div className="team-user-identity">
          <UserAvatar
            user={user}
            isCurrentUser={isCurrentUser}
          />

          <div className="team-user-information">
            <div className="team-user-name">
              <strong>{name}</strong>

              {isCurrentUser && (
                <span className="team-current-user">
                  Você
                </span>
              )}
            </div>

            <span className="team-user-email">
              <Mail size={13} />

              {user.email || "E-mail não informado"}
            </span>
          </div>
        </div>
      </td>

      <td>
        <UserRole user={user} />
      </td>

      <td>
        <span className="team-user-date">
          <CalendarDays size={15} />

          {user.dataCadastro
            ? formatDate(user.dataCadastro)
            : "—"}
        </span>
      </td>

      <td>
        <UserStatus active={user.ativo} />
      </td>

      <td className="team-actions-cell">
        <button
          type="button"
          className="team-edit-button"
          title="Editar usuário"
          aria-label={`Editar ${name}`}
          onClick={() => onEdit(user)}
          disabled={disabled}
        >
          <Pencil size={17} />
        </button>
      </td>
    </tr>
  );
}

// ============================================
// ESTADO VAZIO
// ============================================

function UserEmptyState({
  hasFilters,
  onClear,
  onCreate,
}) {
  const Icon = hasFilters
    ? SearchX
    : UsersRound;

  return (
    <div className="team-empty-state">
      <div className="team-empty-icon">
        <Icon size={32} />
      </div>

      <h3>
        {hasFilters
          ? "Nenhum usuário encontrado"
          : "Sua equipe começa aqui"}
      </h3>

      <p>
        {hasFilters
          ? "Tente alterar os filtros para encontrar o usuário desejado."
          : "Cadastre os membros da sua equipe e organize seus acessos ao Finity."}
      </p>

      <button
        type="button"
        className="team-create-button"
        onClick={hasFilters ? onClear : onCreate}
      >
        {hasFilters ? (
          <RotateCcw size={17} />
        ) : (
          <Plus size={17} />
        )}

        {hasFilters
          ? "Limpar filtros"
          : "Novo usuário"}
      </button>
    </div>
  );
}

// ============================================
// ESTADO DE ERRO
// ============================================

function UserErrorState({
  error,
  onRetry,
}) {
  const message =
    typeof error === "string"
      ? error
      : error?.message;

  return (
    <div
      className="team-empty-state team-error-state"
      role="alert"
    >
      <div className="team-empty-icon">
        <AlertCircle size={32} />
      </div>

      <h3>Não foi possível carregar a equipe</h3>

      <p>
        {message ||
          "Ocorreu um erro ao consultar os usuários."}
      </p>

      <button
        type="button"
        className="finity-btn finity-btn-secondary"
        onClick={onRetry}
      >
        <RotateCcw size={16} />

        Tentar novamente
      </button>
    </div>
  );
}

// ============================================
// SKELETON DA TABELA
// ============================================

function UserTableSkeleton() {
  return Array.from(
    { length: 4 },
    (_, index) => (
      <tr
        key={index}
        className="team-skeleton-row"
        aria-hidden="true"
      >
        <td>
          <div className="team-user-identity">
            <Skeleton
              variant="rounded"
              width={46}
              height={46}
            />

            <div className="team-user-information">
              <Skeleton
                width="65%"
                height={14}
              />

              <Skeleton
                width="85%"
                height={11}
              />
            </div>
          </div>
        </td>

        <td>
          <Skeleton
            variant="rounded"
            width={115}
            height={27}
          />
        </td>

        <td>
          <Skeleton
            width={95}
            height={13}
          />
        </td>

        <td>
          <Skeleton
            variant="rounded"
            width={65}
            height={26}
          />
        </td>

        <td className="team-actions-cell">
          <Skeleton
            variant="rounded"
            width={36}
            height={36}
          />
        </td>
      </tr>
    )
  );
}

// ============================================
// CABEÇALHO DA TABELA
// ============================================

function UserTableHeading({
  count,
  loading,
  error,
}) {
  return (
    <header className="team-table-heading">
      <div className="team-table-heading-icon">
        <UsersRound size={22} />
      </div>

      <div className="team-table-heading-content">
        <h2>Sua equipe</h2>

        <p>
          Gerencie os membros e seus níveis de acesso.
        </p>
      </div>

      {!loading && !error && (
        <span className="team-table-count">
          {count} {count === 1 ? "membro" : "membros"}
        </span>
      )}
    </header>
  );
}

// ============================================
// TABELA DE USUÁRIOS
// ============================================

function UserTable({
  users,
  total,
  loading,
  error,
  canManage,
  currentUserId,
  hasFilters,
  onEdit,
  onCreate,
  onClear,
  onRetry,
}) {
  return (
    <section
      className="team-table-panel animate-slide-up animation-delay-3"
      aria-label="Equipe cadastrada"
      aria-busy={loading}
    >
      <UserTableHeading
        count={total}
        loading={loading}
        error={error}
      />

      {loading && (
        <span
          className="team-sr-only"
          role="status"
        >
          Carregando usuários...
        </span>
      )}

      <div className="team-table-scroll">
        <table
          className="team-table"
          aria-label="Usuários do sistema"
        >
          <thead>
            <tr>
              {TABLE_COLUMNS.map((column) => (
                <th
                  key={column}
                  scope="col"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <UserTableSkeleton />
            ) : error ? (
              <tr>
                <td colSpan={TABLE_COLUMNS.length}>
                  <UserErrorState
                    error={error}
                    onRetry={onRetry}
                  />
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={TABLE_COLUMNS.length}>
                  <UserEmptyState
                    hasFilters={hasFilters}
                    onClear={onClear}
                    onCreate={onCreate}
                  />
                </td>
              </tr>
            ) : (
              users.map((user, index) => (
                <UserRow
                  key={user.id}
                  user={user}
                  index={index}
                  currentUserId={currentUserId}
                  onEdit={onEdit}
                  disabled={!canManage}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      {!loading && !error && (
        <footer className="team-table-footer">
          <span>
            Mostrando{" "}
            <strong>{users.length}</strong>
            {" "}de{" "}
            <strong>{total}</strong>
            {" "}usuários
          </span>

          <span className="team-table-footer-note">
            <ShieldCheck size={15} />

            Gestão de acessos
          </span>
        </footer>
      )}
    </section>
  );
}

// ============================================
// ACESSO RESTRITO
// ============================================

function RestrictedAccess({
  validSession,
}) {
  return (
    <section className="team-restricted-panel">
      <div className="team-empty-state">
        <div className="team-empty-icon">
          <ShieldCheck size={34} />
        </div>

        <h3>Acesso restrito</h3>

        <p>
          {validSession
            ? "Somente administradores podem gerenciar os usuários do sistema."
            : "Sua sessão não foi identificada. Faça login novamente."}
        </p>
      </div>
    </section>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function UsersPage() {
  const session = getSession();

  const companyId = Number(session?.idEmpresa);
  const currentUserId = Number(session?.idUsuario);
  const currentProfileId = Number(session?.idPerfil);

  const validCompany = isValidId(companyId);
  const validUser = isValidId(currentUserId);

  const validSession =
    Boolean(session?.token) &&
    validCompany &&
    validUser;

  const canManage =
    validSession &&
    hasPermission(
      currentProfileId,
      PERMISSIONS.USERS
  );

  // ==========================================
  // CARREGAMENTO
  // ==========================================

  const loader = useCallback(
    ({ signal }) => {
      const activeSession = getSession();

      const sameSession =
        Boolean(activeSession?.token) &&
        Number(activeSession?.idEmpresa) === companyId &&
        Number(activeSession?.idUsuario) === currentUserId &&
        hasPermission(
          activeSession?.idPerfil,
          PERMISSIONS.USERS
        );

      if (!canManage || !sameSession) {
        return Promise.resolve(null);
      }

      return loadPageData({ signal });
    },
    [canManage, companyId, currentUserId]
  );

  const {
    data,
    loading,
    error,
    reload,
  } = useApiResource(loader);

  // ==========================================
  // ESTADOS
  // ==========================================

  const [filters, setFilters] =
    useState(DEFAULT_FILTERS);

  const [modalOpen, setModalOpen] =
    useState(false);

  const [selectedUser, setSelectedUser] =
    useState(null);

  const [successMessage, setSuccessMessage] =
    useState("");

  // ==========================================
  // DADOS DERIVADOS
  // ==========================================

  const profiles = useMemo(
    () =>
      canManage
        ? asArray(data?.profiles)
            .filter((profile) =>
              [
                ROLES.ADMIN,
                ROLES.OPERATIONAL,
              ].includes(Number(profile.id))
            )
            .map((profile) => ({
              ...profile,
              nome: getRoleName(profile.id),
            }))
        : [],
    [data, canManage]
  );

  const users = useMemo(
    () =>
      canManage
        ? buildUsers(data, companyId)
        : [],
    [data, companyId, canManage]
  );

  const filteredUsers = useMemo(
    () => filterUsers(users, filters),
    [users, filters]
  );

  const metrics = useMemo(
    () => calculateMetrics(users),
    [users]
  );

  const hasFilters =
    filters.query.trim() !== "" ||
    filters.status !== DEFAULT_FILTERS.status ||
    filters.role !== DEFAULT_FILTERS.role;

  const actionsDisabled =
    loading || Boolean(error) || !canManage;

  // ==========================================
  // AÇÕES DOS FILTROS
  // ==========================================

  function handleFilterChange(field, value) {
    setFilters((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function clearFilters() {
    setFilters(DEFAULT_FILTERS);
  }

  // ==========================================
  // AÇÕES DO MODAL
  // ==========================================

  function openCreateModal() {
    if (actionsDisabled) {
      return;
    }

    setSelectedUser(null);
    setSuccessMessage("");
    setModalOpen(true);
  }

  function openEditModal(user) {
    if (
      actionsDisabled ||
      !belongsToCompany(user, companyId)
    ) {
      return;
    }

    setSelectedUser(user);
    setSuccessMessage("");
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setSelectedUser(null);
  }

  const closeToast = useCallback(() => {
    setSuccessMessage("");
  }, []);

  // ==========================================
  // PERSISTÊNCIA DOS DADOS
  // ==========================================

  
async function handleSave(formData) {
    const activeSession = getSession();

    const sameSession =
      Boolean(activeSession?.token) &&
      Number(activeSession?.idEmpresa) === companyId &&
      Number(activeSession?.idUsuario) === currentUserId &&
      hasPermission(
        activeSession?.idPerfil,
        PERMISSIONS.USERS
      );

    if (!canManage || !sameSession) {
      throw new Error(
        "Você não possui permissão para gerenciar usuários."
      );
    }

    const profileId = Number(formData.idPerfil);

    const validProfile = profiles.some(
      (profile) =>
        Number(profile.id) === profileId &&
        profile.ativo === true
    );

    if (!validProfile) {
      throw new Error(
        "Selecione um perfil de acesso válido e ativo."
      );
    }

    const payload = {
      nome: formData.nome,
      email: formData.email,
      idPerfil: profileId,
    };

    if (selectedUser) {
      if (
        !belongsToCompany(
          selectedUser,
          companyId
        )
      ) {
        throw new Error(
          "Usuário indisponível."
        );
      }

      const isCurrentUser =
        Number(selectedUser.id) === currentUserId;

      await finityApi.updateUser(
        selectedUser.id,
        {
          ...payload,

          idPerfil: isCurrentUser
            ? Number(selectedUser.idPerfil)
            : payload.idPerfil,

          ativo: isCurrentUser
            ? selectedUser.ativo
            : formData.ativo,
        }
      );

      setSuccessMessage(
        "Usuário atualizado com sucesso!"
      );
    } else {
      await finityApi.createUser({
        ...payload,

        idEmpresa: companyId,

        senha: formData.senha,
      });

      setSuccessMessage(
        "Usuário cadastrado com sucesso!"
      );
    }

    reload();
  }


  // ==========================================
  // RESTRIÇÃO DE ACESSO
  // ==========================================

  if (!canManage) {
    return (
      <section className="team-page">
        <UsersHeading canManage={false} />

        <RestrictedAccess
          validSession={validSession}
        />
      </section>
    );
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="team-page">
      <UsersHeading
        onCreate={openCreateModal}
        disabled={actionsDisabled}
        canManage={canManage}
      />

      <TeamMetrics
        metrics={metrics}
        loading={loading}
        error={error}
      />

      <UserFilters
        filters={filters}
        profiles={profiles}
        count={filteredUsers.length}
        hasFilters={hasFilters}
        disabled={actionsDisabled}
        onChange={handleFilterChange}
        onClear={clearFilters}
      />

      <UserTable
        users={filteredUsers}
        total={users.length}
        loading={loading}
        error={error}
        canManage={canManage}
        currentUserId={currentUserId}
        hasFilters={hasFilters}
        onEdit={openEditModal}
        onCreate={openCreateModal}
        onClear={clearFilters}
        onRetry={reload}
      />

      <UserModal
        open={modalOpen}
        user={selectedUser}
        profiles={profiles}
        currentUserId={currentUserId}
        onClose={closeModal}
        onSave={handleSave}
      />

      {successMessage && (
        <Toast
          type="success"
          title="Tudo certo!"
          message={successMessage}
          duration={5000}
          onClose={closeToast}
        />
      )}
    </section>
  );
}
