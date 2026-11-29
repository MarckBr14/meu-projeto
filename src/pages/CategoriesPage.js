
import { useCallback, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CreditCard,
  Plus,
  Search,
  Tag,
  Pencil,
  SearchX,
  RotateCcw,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import MetricCards from "../components/admin/MetricCards";
import CategoryModal from "../components/admin/CategoryModal";
import Toast from "../components/ui/Toast";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";
import { asArray, normalizedType } from "../utils/finance";

// ============================================
// CONSTANTES
// ============================================

const DEFAULT_FILTERS = {
  query: "",
  type: "Todos",
  status: "Todos",
};

const CATEGORY_COLORS = [
  "green",
  "purple",
  "red",
  "pink",
  "blue",
];

const TYPE_OPTIONS = ["Todos", "Entrada", "Saída"];
const STATUS_OPTIONS = ["Todos", "Ativa", "Inativa"];

const TABLE_COLUMNS = [
  "Nome",
  "Tipo",
  "Descrição",
  "Movimentações",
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

function belongsToCompany(item, companyId) {
  return Number(item.idEmpresa) === companyId;
}

function getPercentage(value, total) {
  return total
    ? `${Math.round((value / total) * 100)}% do total`
    : "Sem categorias";
}

function getCategoryColor(id) {
  const index = Math.abs(Number(id) || 0);
  return CATEGORY_COLORS[index % CATEGORY_COLORS.length];
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadPageData({ signal }) {
  const [categories, movements] = await Promise.all([
    finityApi.categories({ signal }),

    finityApi.movements({ signal }).catch((error) => {
      if (error.name === "AbortError") throw error;

      return null;
    }),
  ]);

  return {
    categories,
    movements,
    movementsAvailable: movements !== null,
  };
}

function buildCategories(data, companyId) {
  if (!data) return [];

  const movementCounts = new Map();

  if (data.movementsAvailable) {
    asArray(data.movements)
      .filter((item) => belongsToCompany(item, companyId))
      .forEach((movement) => {
        const categoryId = String(movement.idCategoria);
        const count = movementCounts.get(categoryId) || 0;

        movementCounts.set(categoryId, count + 1);
      });
  }

  return asArray(data.categories)
    .filter((item) => belongsToCompany(item, companyId))
    .map((item) => ({
      ...item,
      typeLabel: normalizedType(item.tipo),
      statusLabel: item.ativo ? "Ativa" : "Inativa",
      count: data.movementsAvailable
        ? movementCounts.get(String(item.id)) || 0
        : null,
    }));
}

// ============================================
// FILTROS E INDICADORES
// ============================================

function filterCategories(categories, filters) {
  const query = normalizeText(filters.query);

  return categories.filter((category) => {
    const matchesQuery = normalizeText(category.nome)
      .includes(query);

    const matchesType =
      filters.type === "Todos" ||
      category.typeLabel === filters.type;

    const matchesStatus =
      filters.status === "Todos" ||
      category.statusLabel === filters.status;

    return matchesQuery && matchesType && matchesStatus;
  });
}

function calculateMetrics(categories) {
  return categories.reduce(
    (metrics, category) => {
      metrics.total++;

      if (category.ativo) {
        metrics.active++;
      } else {
        metrics.inactive++;
      }

      if (category.typeLabel === "Entrada") {
        metrics.entries++;
      }

      if (category.typeLabel === "Saída") {
        metrics.exits++;
      }

      if (
        category.count > 0 &&
        category.count > (metrics.mostUsed?.count ?? 0)
      ) {
        metrics.mostUsed = category;
      }

      return metrics;
    },
    {
      total: 0,
      active: 0,
      inactive: 0,
      entries: 0,
      exits: 0,
      mostUsed: null,
    }
  );
}

function buildMetricCards(metrics, loading, movementsAvailable) {
  const {
    total,
    active,
    inactive,
    entries,
    exits,
    mostUsed,
  } = metrics;

  return [
    {
      label: "Total de Categorias",
      value: loading ? "…" : String(total),
      note: `${active} ativas · ${inactive} inativas`,
      icon: Tag,
      tone: "purple",
    },
    {
      label: "Categorias de Entrada",
      value: loading ? "…" : String(entries),
      note: getPercentage(entries, total),
      icon: ArrowUp,
      tone: "green",
    },
    {
      label: "Categorias de Saída",
      value: loading ? "…" : String(exits),
      note: getPercentage(exits, total),
      icon: ArrowDown,
      tone: "red",
    },
    {
      label: "Mais Utilizada",
      value: loading ? "…" : mostUsed?.nome || "—",
      note: movementsAvailable
        ? `${mostUsed?.count || 0} movimentações`
        : "Dados indisponíveis",
      icon: CreditCard,
      tone: "purple",
    },
  ];
}

// ============================================
// COMPONENTES DA PÁGINA
// ============================================

function CategoryFilters({ filters, onChange, onClear }) {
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
          aria-label="Buscar categoria"
          placeholder="Buscar por nome da categoria..."
        />
      </label>

      <label>
        Tipo

        <select
          value={filters.type}
          onChange={(event) =>
            onChange("type", event.target.value)
          }
        >
          {TYPE_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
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

function CategoryEmptyState({
  hasFilters,
  onClear,
  onCreate,
}) {
  const Icon = hasFilters ? SearchX : Tag;

  const title = hasFilters
    ? "Nenhuma categoria encontrada"
    : "Nenhuma categoria cadastrada";

  const description = hasFilters
    ? "Tente alterar os filtros da sua busca."
    : "Crie sua primeira categoria para organizar suas movimentações financeiras.";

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

        {hasFilters ? "Limpar filtros" : "Nova categoria"}
      </button>
    </div>
  );
}

function CategoryRow({ category, onEdit, disabled }) {
  const {
    id,
    nome,
    descricao,
    typeLabel,
    statusLabel,
    count,
  } = category;

  const typeClass =
    typeLabel === "Entrada"
      ? "kind-income"
      : typeLabel === "Saída"
        ? "kind-expense"
        : "";

  return (
    <tr>
      <td>
        <span className="category-name-cell">
          <i
            className={`category-icon ${getCategoryColor(id)}`}
            aria-hidden="true"
          >
            {nome?.charAt(0).toUpperCase()}
          </i>

          <strong>{nome}</strong>
        </span>
      </td>

      <td>
        <span className={`admin-badge ${typeClass}`}>
          {typeLabel}
        </span>
      </td>

      <td>{descricao || "—"}</td>

      <td>{count ?? "—"}</td>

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
          title="Editar categoria"
          aria-label={`Editar ${nome}`}
          onClick={() => onEdit(category)}
          disabled={disabled}
        >
          <Pencil size={16} />
        </button>
      </td>
    </tr>
  );
}

function CategoryTable({
  categories,
  total,
  loading,
  error,
  validCompany,
  hasFilters,
  onEdit,
  onCreate,
  onClear,
}) {
  const showEmptyState =
    !loading &&
    !error &&
    validCompany &&
    categories.length === 0;

  return (
    <div className="admin-table-card">
      <div className="admin-table-scroll">
        <table
          className="admin-table"
          aria-label="Categorias financeiras"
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
            {categories.map((category) => (
              <CategoryRow
                key={category.id}
                category={category}
                onEdit={onEdit}
                disabled={loading || Boolean(error)}
              />
            ))}

            {showEmptyState && (
              <tr>
                <td colSpan={TABLE_COLUMNS.length}>
                  <CategoryEmptyState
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
          Mostrando {categories.length} de {total} categorias
        </span>
      </div>
    </div>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function CategoriesPage() {
  const session = getSession();
  const companyId = Number(session?.idEmpresa);

  const validCompany =
    Number.isInteger(companyId) && companyId > 0;

  const loader = useCallback(
    ({ signal }) =>
      validCompany
        ? loadPageData({ signal })
        : Promise.resolve(null),
    [validCompany, companyId]
  );

  const { data, loading, error, reload } =
    useApiResource(loader);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const [successMessage, setSuccessMessage] = useState("");

  // Dados derivados

  const categories = useMemo(
    () => validCompany
      ? buildCategories(data, companyId)
      : [],
    [data, companyId, validCompany]
  );

  const filteredCategories = useMemo(
    () => filterCategories(categories, filters),
    [categories, filters]
  );

  const metrics = useMemo(
    () => calculateMetrics(categories),
    [categories]
  );

  const metricCards = buildMetricCards(
    metrics,
    loading,
    data?.movementsAvailable
  );

  const hasFilters =
    filters.query.trim() !== "" ||
    filters.type !== DEFAULT_FILTERS.type ||
    filters.status !== DEFAULT_FILTERS.status;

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
    setSelectedCategory(null);
    setSuccessMessage("");
    setModalOpen(true);
  }

  function openEditModal(category) {
    setSelectedCategory(category);
    setSuccessMessage("");
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setSelectedCategory(null);
  }

  const closeToast = useCallback(() => {
    setSuccessMessage("");
  }, []);

  // Persistência dos dados

  async function handleSave(formData) {
    if (!validCompany) {
      throw new Error(
        "Empresa não identificada. Faça login novamente."
      );
    }

    const payload = {
      nome: formData.nome,
      descricao: formData.descricao,
    };

    if (selectedCategory) {
      if (!belongsToCompany(selectedCategory, companyId)) {
        throw new Error("Categoria indisponível.");
      }

      await finityApi.updateCategory(selectedCategory.id, {
        ...payload,
        tipo: selectedCategory.tipo,
        ativo: formData.ativo,
      });

      setSuccessMessage(
        "Categoria atualizada com sucesso!"
      );
    } else {
      await finityApi.createCategory({
        ...payload,
        idEmpresa: companyId,
        tipo: formData.tipo,
      });

      setSuccessMessage(
        "Categoria cadastrada com sucesso!"
      );
    }

    reload();
  }

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <h1>Categorias</h1>

          <p>
            Organize suas movimentações financeiras por
            categorias e tenha um controle mais eficiente.
          </p>
        </div>

        <button
          className="primary-action"
          type="button"
          onClick={openCreateModal}
          disabled={!validCompany}
        >
          <Plus size={16} />
          Nova Categoria
        </button>
      </div>

      <ApiFeedback
        loading={loading}
        error={error}
        onRetry={reload}
      />

      {!validCompany && (
        <div className="finity-form-error" role="alert">
          Empresa não identificada. Faça login novamente.
        </div>
      )}

      <MetricCards items={metricCards} />

      <CategoryFilters
        filters={filters}
        onChange={handleFilterChange}
        onClear={clearFilters}
      />

      <CategoryTable
        categories={filteredCategories}
        total={categories.length}
        loading={loading}
        error={error}
        validCompany={validCompany}
        hasFilters={hasFilters}
        onEdit={openEditModal}
        onCreate={openCreateModal}
        onClear={clearFilters}
      />

      <CategoryModal
        open={modalOpen}
        category={selectedCategory}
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
