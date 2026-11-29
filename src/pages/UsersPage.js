
import { useCallback, useMemo, useState } from "react";
import {
  Plus,
  Search,
  UsersRound,
  ShieldCheck,
  UserRoundCheck,
  UserRoundX,
  Pencil,
  SearchX,
  RotateCcw,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import MetricCards from "../components/admin/MetricCards";
import UserModal from "../components/admin/UserModal";
import Toast from "../components/ui/Toast";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";
import { asArray, formatDate } from "../utils/finance";

// ============================================
// CONSTANTES
// ============================================

const ADMIN_PROFILE_ID = 1;

const DEFAULT_FILTERS = {
  query: "",
  status: "Todos",
  role: "Todos",
};

const STATUS_OPTIONS = [
  "Todos",
  "Ativo",
  "Inativo",
];

const TABLE_COLUMNS = [
  "Nome",
  "E-mail",
  "Perfil",
  "Cadastro",
  "Status",
  "Ações",
];

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function belongsToCompany(user, companyId) {
  return Number(user.idEmpresa) === companyId;
}

function isAdministrator(profileId) {
  return Number(profileId) === ADMIN_PROFILE_ID;
}

function getInitials(name) {
  return (
    String(name ?? "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "?"
  );
}

function getPercentage(value, total) {
  return total
    ? `${Math.round((value / total) * 100)}% do total`
    : "Sem usuários";
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadPageData({ signal }) {
  const [users, profiles] = await Promise.all([
    finityApi.users({ signal }),
    finityApi.profiles({ signal }),
  ]);

  return {
    users,
    profiles,
  };
}

function buildUsers(data, companyId) {
  if (!data) return [];

  const profilesById = new Map(
    asArray(data.profiles).map((profile) => [
      String(profile.id),
      profile,
    ])
  );

  return asArray(data.users)
    .filter((user) =>
      belongsToCompany(user, companyId)
    )
    .map((user) => {
      const profile = profilesById.get(
        String(user.idPerfil)
      );

      return {
        ...user,

        roleName:
          profile?.nome ?? "Perfil não informado",

        statusLabel:
          user.ativo ? "Ativo" : "Inativo",

        isAdmin:
          isAdministrator(user.idPerfil),
      };
    });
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

function buildMetricCards(metrics, loading, error) {
  const {
    total,
    active,
    inactive,
    admins,
  } = metrics;

  function getValue(value) {
    if (loading) return "…";
    if (error) return "—";

    return String(value);
  }

  return [
    {
      label: "Total de Usuários",
      value: getValue(total),
      note: error
        ? "Dados indisponíveis"
        : "Usuários cadastrados",
      icon: UsersRound,
      tone: "purple",
    },
    {
      label: "Administradores",
      value: getValue(admins),
      note: error
        ? "Dados indisponíveis"
        : getPercentage(admins, total),
      icon: ShieldCheck,
      tone: "blue",
    },
    {
      label: "Usuários Ativos",
      value: getValue(active),
      note: error
        ? "Dados indisponíveis"
        : getPercentage(active, total),
      icon: UserRoundCheck,
      tone: "green",
    },
    {
      label: "Usuários Inativos",
      value: getValue(inactive),
      note: error
        ? "Dados indisponíveis"
        : getPercentage(inactive, total),
      icon: UserRoundX,
      tone: "yellow",
    },
  ];
}

// ============================================
// COMPONENTES DA PÁGINA
// ============================================

function UserFilters({
  filters,
  profiles,
  onChange,
  onClear,
}) {
  return (
    <div className="admin-filterbar">
      <label className="admin-search">
        <Search size={16} />

        <input
          type="search"
          value={filters.query}
          onChange={(event) =>
            onChange("query", event.target.value)
          }
          aria-label="Buscar usuário"
          placeholder="Buscar por nome ou e-mail..."
        />
      </label>

      <label>
        Status

        <select
          value={filters.status}
          onChange={(event) =>
            onChange("status", event.target.value)
          }
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </label>

      <label>
        Perfil

        <select
          value={filters.role}
          onChange={(event) =>
            onChange("role", event.target.value)
          }
        >
          <option value="Todos">
            Todos
          </option>

          {profiles.map((profile) => (
            <option
              key={profile.id}
              value={String(profile.id)}
            >
              {profile.nome}
            </option>
          ))}
        </select>
      </label>

      <button
        className="admin-clear"
        type="button"
        onClick={onClear}
      >
        <RotateCcw size={14} />
        {" "}Limpar filtros
      </button>
    </div>
  );
}

function UserEmptyState({
  hasFilters,
  onClear,
  onCreate,
}) {
  const Icon = hasFilters
    ? SearchX
    : UsersRound;

  const title = hasFilters
    ? "Nenhum usuário encontrado"
    : "Nenhum usuário cadastrado";

  const description = hasFilters
    ? "Tente alterar os filtros da sua busca."
    : "Cadastre usuários e defina suas permissões de acesso ao sistema.";

  return (
    <div className="finity-empty-state">
      <div className="finity-empty-icon">
        <Icon size={28} />
      </div>

      <h3>{title}</h3>

      <p>{description}</p>

      <button
        className="finity-btn finity-btn-primary"
        type="button"
        onClick={hasFilters ? onClear : onCreate}
      >
        {hasFilters ? (
          <RotateCcw size={16} />
        ) : (
          <Plus size={16} />
        )}

        {hasFilters
          ? "Limpar filtros"
          : "Novo usuário"}
      </button>
    </div>
  );
}

function UserRow({
  user,
  currentUserId,
  onEdit,
  disabled,
}) {
  const {
    id,
    nome,
    email,
    roleName,
    statusLabel,
    dataCadastro,
    isAdmin,
  } = user;

  const isCurrentUser =
    Number(id) === currentUserId;

  return (
    <tr>
      <td>
        <span className="user-name-cell">
          <i
            className="user-initials violet"
            aria-hidden="true"
          >
            {getInitials(nome)}
          </i>

          <span>
            <strong>{nome}</strong>

            <small>
              {isCurrentUser
                ? "Você"
                : roleName}
            </small>
          </span>
        </span>
      </td>

      <td>{email || "—"}</td>

      <td>
        <span
          className={`admin-badge ${
            isAdmin
              ? "role-admin"
              : "role-operator"
          }`}
        >
          {roleName}
        </span>
      </td>

      <td>
        {dataCadastro
          ? formatDate(dataCadastro)
          : "—"}
      </td>

      <td>
        <span
          className={`admin-badge status-${statusLabel.toLowerCase()}`}
        >
          {statusLabel}
        </span>
      </td>

      <td>
        <button
          className="finity-icon-button"
          type="button"
          title="Editar usuário"
          aria-label={`Editar ${nome}`}
          onClick={() => onEdit(user)}
          disabled={disabled}
        >
          <Pencil size={16} />
        </button>
      </td>
    </tr>
  );
}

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
}) {
  const showEmptyState =
    !loading &&
    !error &&
    canManage &&
    users.length === 0;

  return (
    <div className="admin-table-card">
      <div className="admin-table-scroll">
        <table
          className="admin-table users-table"
          aria-label="Usuários do sistema"
          aria-busy={loading}
        >
          <thead>
            <tr>
              {TABLE_COLUMNS.map((column) => (
                <th key={column} scope="col">
                  {column}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {users.map((user) => (
              <UserRow
                key={user.id}
                user={user}
                currentUserId={currentUserId}
                onEdit={onEdit}
                disabled={
                  loading ||
                  Boolean(error) ||
                  !canManage
                }
              />
            ))}

            {showEmptyState && (
              <tr>
                <td colSpan={TABLE_COLUMNS.length}>
                  <UserEmptyState
                    hasFilters={hasFilters}
                    onClear={onClear}
                    onCreate={onCreate}
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="admin-table-footer">
        <span>
          Mostrando {users.length} de {total} usuários
        </span>
      </div>
    </div>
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

  const validCompany =
    Number.isInteger(companyId) &&
    companyId > 0;

  const validUser =
    Number.isInteger(currentUserId) &&
    currentUserId > 0;

  const canManage =
    validCompany &&
    validUser &&
    isAdministrator(currentProfileId);

  const loader = useCallback(
    ({ signal }) =>
      canManage
        ? loadPageData({ signal })
        : Promise.resolve(null),
    [canManage, companyId, currentUserId]
  );

  const {
    data,
    loading,
    error,
    reload,
  } = useApiResource(loader);

  const [filters, setFilters] =
    useState(DEFAULT_FILTERS);

  const [modalOpen, setModalOpen] =
    useState(false);

  const [selectedUser, setSelectedUser] =
    useState(null);

  const [successMessage, setSuccessMessage] =
    useState("");

  // Dados derivados

  const profiles = useMemo(
    () => canManage
      ? asArray(data?.profiles)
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

  const metricCards = buildMetricCards(
    metrics,
    loading,
    error
  );

  const hasFilters =
    filters.query.trim() !== "" ||
    filters.status !== DEFAULT_FILTERS.status ||
    filters.role !== DEFAULT_FILTERS.role;

  // Ações dos filtros

  function handleFilterChange(field, value) {
    setFilters((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function clearFilters() {
    setFilters(DEFAULT_FILTERS);
  }

  // Ações do modal

  function openCreateModal() {
    if (!canManage) return;

    setSelectedUser(null);
    setSuccessMessage("");
    setModalOpen(true);
  }

  function openEditModal(user) {
    if (
      !canManage ||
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

  // Persistência dos dados

  async function handleSave(formData) {
    if (!canManage) {
      throw new Error(
        "Você não possui permissão para gerenciar usuários."
      );
    }

    const payload = {
      nome: formData.nome,
      email: formData.email,
      idPerfil: Number(formData.idPerfil),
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

  // Restrição de acesso à página

  if (!canManage) {
    return (
      <section className="admin-page">
        <div className="admin-page-heading">
          <div>
            <h1>Usuários</h1>
            <p>
              Gerenciamento de usuários e permissões.
            </p>
          </div>
        </div>

        <div className="admin-table-card">
          <div className="finity-empty-state">
            <div className="finity-empty-icon">
              <ShieldCheck size={28} />
            </div>

            <h3>Acesso restrito</h3>

            <p>
              {!validCompany || !validUser
                ? "Sua sessão não foi identificada. Faça login novamente."
                : "Somente administradores podem gerenciar os usuários do sistema."}
            </p>
          </div>
        </div>
      </section>
    );
  }

  // Renderização da página

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <h1>Usuários</h1>

          <p>
            Gerencie os usuários que têm acesso
            ao sistema e defina suas permissões.
          </p>
        </div>

        <button
          className="primary-action"
          type="button"
          onClick={openCreateModal}
          disabled={loading || Boolean(error)}
        >
          <Plus size={16} />
          Novo Usuário
        </button>
      </div>

      <ApiFeedback
        loading={loading}
        error={error}
        onRetry={reload}
      />

      <MetricCards items={metricCards} />

      <UserFilters
        filters={filters}
        profiles={profiles}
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
