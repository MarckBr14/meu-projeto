
import { useCallback, useMemo, useState } from "react";

import {
  ArrowDownLeft,
  ArrowUpRight,
  Tags,
  Tag,
  Plus,
  Search,
  Pencil,
  SearchX,
  RotateCcw,
  SlidersHorizontal,
  ChartNoAxesColumnIncreasing,
  Activity,
  Info,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import CategoryModal from "../components/admin/CategoryModal";
import Select from "../components/ui/Select";
import Skeleton from "../components/ui/Skeleton";
import Toast from "../components/ui/Toast";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";

import { asArray, normalizedType } from "../utils/finance";
import { getCategoryIcon } from "../utils/categoryIcons";

import "../styles/categories.css";

// ============================================
// CONSTANTES
// ============================================

const DEFAULT_FILTERS = {
  query: "",
  type: "Todos",
  status: "Todos",
};

const TYPE_OPTIONS = [
  { value: "Todos", label: "Todos os tipos" },
  { value: "Entrada", label: "Receitas" },
  { value: "Saída", label: "Despesas" },
];

const STATUS_OPTIONS = [
  { value: "Todos", label: "Todos os status" },
  { value: "Ativa", label: "Ativas" },
  { value: "Inativa", label: "Inativas" },
];

const CATEGORY_TYPES = {
  Entrada: {
    label: "Receita",
    tone: "income",
    icon: ArrowDownLeft,
  },

  Saída: {
    label: "Despesa",
    tone: "expense",
    icon: ArrowUpRight,
  },
};

const DEFAULT_CATEGORY_TYPE = {
  label: "Tipo não identificado",
  tone: "neutral",
  icon: Tag,
};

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

function formatCount(value) {
  return String(value).padStart(2, "0");
}

function getPercentage(value, total) {
  if (
    !Number.isFinite(value) ||
    !Number.isFinite(total) ||
    total <= 0
  ) {
    return 0;
  }

  return Math.min(
    100,
    Math.max(0, (value / total) * 100)
  );
}

function getCategoryType(type) {
  return CATEGORY_TYPES[type] || DEFAULT_CATEGORY_TYPE;
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadPageData({ signal }) {
  const [categories, movements] = await Promise.all([
    finityApi.categories({ signal }),

    finityApi.movements({ signal }).catch((error) => {
      if (error.name === "AbortError") {
        throw error;
      }

      return null;
    }),
  ]);

  return {
    categories,
    movements,
    movementsAvailable: movements !== null,
  };
}

// ============================================
// NORMALIZAÇÃO DAS CATEGORIAS
// ============================================

function buildCategories(data, companyId) {
  if (!data) {
    return [];
  }

  const movementCounts = new Map();

  if (data.movementsAvailable) {
    asArray(data.movements)
      .filter((item) =>
        belongsToCompany(item, companyId)
      )
      .forEach((movement) => {
        const categoryId = String(movement.idCategoria);

        const count =
          movementCounts.get(categoryId) || 0;

        movementCounts.set(categoryId, count + 1);
      });
  }

  return asArray(data.categories)
    .filter((item) =>
      belongsToCompany(item, companyId)
    )
    .map((item) => ({
      ...item,

      typeLabel: normalizedType(item.tipo),

      statusLabel: item.ativo
        ? "Ativa"
        : "Inativa",

      count: data.movementsAvailable
        ? movementCounts.get(String(item.id)) || 0
        : null,
    }))
    .sort((first, second) =>
      String(first.nome ?? "").localeCompare(
        String(second.nome ?? ""),
        "pt-BR",
        { sensitivity: "base" }
      )
    );
}

// ============================================
// FILTROS
// ============================================

function filterCategories(categories, filters) {
  const query = normalizeText(filters.query);

  return categories.filter((category) => {
    const searchableText = normalizeText(
      `${category.nome ?? ""} ${category.descricao ?? ""}`
    );

    const matchesQuery =
      searchableText.includes(query);

    const matchesType =
      filters.type === "Todos" ||
      category.typeLabel === filters.type;

    const matchesStatus =
      filters.status === "Todos" ||
      category.statusLabel === filters.status;

    return (
      matchesQuery &&
      matchesType &&
      matchesStatus
    );
  });
}

// ============================================
// INDICADORES
// ============================================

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

      metrics.totalMovements += category.count ?? 0;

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
      totalMovements: 0,
      mostUsed: null,
    }
  );
}

// ============================================
// CABEÇALHO DA PÁGINA
// ============================================

function CategoriesHeading({
  onCreate,
  disabled,
}) {
  return (
    <header className="categories-heading animate-slide-up">
      <div className="categories-heading-content">
        <span className="categories-eyebrow">
          <Tags size={15} />

          Organização financeira
        </span>

        <h1>Categorias</h1>

        <p>
          Organize suas receitas e despesas
          de forma inteligente.
        </p>
      </div>

      <button
        type="button"
        className="categories-primary-action"
        onClick={onCreate}
        disabled={disabled}
      >
        <Plus size={18} />

        Nova categoria
      </button>
    </header>
  );
}

// ============================================
// BARRA DE PROGRESSO
// ============================================

function CategoryProgress({
  percentage,
  label,
  tone = "purple",
}) {
  const safePercentage = Math.min(
    100,
    Math.max(0, Number(percentage) || 0)
  );

  return (
    <div
      className={`category-progress ${tone}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safePercentage)}
    >
      <span
        style={{
          width: `${safePercentage}%`,
        }}
      />
    </div>
  );
}

// ============================================
// CARD DE INDICADOR
// ============================================

function CategoryMetric({
  label,
  value,
  note,
  icon: Icon,
  tone = "purple",
  percentage,
  featured = false,
  textValue = false,
  loading,
  unavailable,
  index = 0,
}) {
  const className = [
    "category-metric-card",
    `metric-${tone}`,
    featured ? "is-featured" : "",
    textValue ? "has-text-value" : "",
    "animate-slide-up",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article
      className={className}
      style={{
        "--animation-delay": `${index * 70}ms`,
      }}
      aria-busy={loading}
    >
      {featured && (
        <div
          className="category-metric-decoration"
          aria-hidden="true"
        >
          <span />
          <span />
          <span />
        </div>
      )}

      <header className="category-metric-header">
        <h2>{label}</h2>

        <div className="category-metric-icon">
          <Icon size={21} aria-hidden="true" />
        </div>
      </header>

      {loading ? (
        <div className="category-metric-skeleton">
          <Skeleton
            variant="rounded"
            width="45%"
            height={34}
          />

          <Skeleton
            variant="text"
            width="65%"
          />
        </div>
      ) : (
        <div className="category-metric-content">
          <strong
            className="category-metric-value"
            title={textValue ? String(value) : undefined}
          >
            {unavailable ? "—" : value}
          </strong>

          {!unavailable &&
            percentage !== undefined && (
              <CategoryProgress
                percentage={percentage}
                tone={tone}
                label={`Proporção de ${label}`}
              />
            )}

          <p>
            {unavailable
              ? "Dados indisponíveis"
              : note}
          </p>
        </div>
      )}
    </article>
  );
}

// ============================================
// RESUMO DA PÁGINA
// ============================================

function CategoriesSummary({
  metrics,
  loading,
  unavailable,
  movementsAvailable,
}) {
  const entryPercentage = getPercentage(
    metrics.entries,
    metrics.total
  );

  const exitPercentage = getPercentage(
    metrics.exits,
    metrics.total
  );

  const mostUsedCount =
    metrics.mostUsed?.count ?? 0;

  return (
    <section
      className="categories-summary"
      aria-label="Resumo das categorias"
    >
      <CategoryMetric
        label="Total de categorias"
        value={formatCount(metrics.total)}
        note={`${metrics.active} ativas · ${metrics.inactive} inativas`}
        icon={Tags}
        featured
        loading={loading}
        unavailable={unavailable}
        index={0}
      />

      <CategoryMetric
        label="Categorias de receita"
        value={formatCount(metrics.entries)}
        note={
          metrics.total
            ? `${Math.round(entryPercentage)}% das categorias`
            : "Sem categorias"
        }
        icon={ArrowDownLeft}
        tone="income"
        percentage={entryPercentage}
        loading={loading}
        unavailable={unavailable}
        index={1}
      />

      <CategoryMetric
        label="Categorias de despesa"
        value={formatCount(metrics.exits)}
        note={
          metrics.total
            ? `${Math.round(exitPercentage)}% das categorias`
            : "Sem categorias"
        }
        icon={ArrowUpRight}
        tone="expense"
        percentage={exitPercentage}
        loading={loading}
        unavailable={unavailable}
        index={2}
      />

      <CategoryMetric
        label="Mais utilizada"
        value={metrics.mostUsed?.nome || "—"}
        note={
          mostUsedCount > 0
            ? `${mostUsedCount} ${
                mostUsedCount === 1
                  ? "movimentação vinculada"
                  : "movimentações vinculadas"
              }`
            : "Sem movimentações vinculadas"
        }
        icon={ChartNoAxesColumnIncreasing}
        textValue
        loading={loading}
        unavailable={
          unavailable || !movementsAvailable
        }
        index={3}
      />
    </section>
  );
}

// ============================================
// FILTROS DA PÁGINA
// ============================================

function CategoryFilters({
  filters,
  count,
  hasFilters,
  loading,
  unavailable,
  onChange,
  onClear,
}) {
  return (
    <section
      className="categories-filter-panel animate-slide-up"
      aria-label="Filtros de categorias"
    >
      <header className="categories-filter-heading">
        <div>
          <SlidersHorizontal size={17} />

          <h2>Filtros</h2>
        </div>

        <span role="status">
          {loading
            ? "Carregando categorias..."
            : unavailable
              ? "Dados indisponíveis"
              : `${count} ${
                  count === 1
                    ? "categoria encontrada"
                    : "categorias encontradas"
                }`}
        </span>
      </header>

      <div className="categories-filter-grid">
        <div className="categories-search-field">
          <label htmlFor="category-search">
            Pesquisar
          </label>

          <div className="categories-search-control">
            <Search size={18} aria-hidden="true" />

            <input
              id="category-search"
              type="search"
              value={filters.query}
              onChange={(event) =>
                onChange("query", event.target.value)
              }
              placeholder="Nome ou descrição..."
            />
          </div>
        </div>

        <Select
          label="Tipo"
          value={filters.type}
          options={TYPE_OPTIONS}
          onChange={(value) =>
            onChange("type", value)
          }
          className="categories-filter-select"
        />

        <Select
          label="Status"
          value={filters.status}
          options={STATUS_OPTIONS}
          onChange={(value) =>
            onChange("status", value)
          }
          className="categories-filter-select"
        />

        <button
          type="button"
          className="categories-clear-filters"
          onClick={onClear}
          disabled={!hasFilters}
        >
          <RotateCcw size={15} />

          Limpar filtros
        </button>
      </div>
    </section>
  );
}

// ============================================
// STATUS DA CATEGORIA
// ============================================

function CategoryStatus({ active }) {
  return (
    <span
      className={`category-status ${
        active ? "is-active" : "is-inactive"
      }`}
    >
      <span aria-hidden="true" />

      {active ? "Ativa" : "Inativa"}
    </span>
  );
}

// ============================================
// UTILIZAÇÃO DA CATEGORIA
// ============================================

function CategoryUsage({
  count,
  totalMovements,
  tone,
  name,
}) {
  const available = count !== null;

  const percentage = available
    ? getPercentage(count, totalMovements)
    : 0;

  return (
    <div className="category-usage">
      <div className="category-usage-heading">
        <span>
          <Activity
            size={15}
            aria-hidden="true"
          />

          Movimentações
        </span>

        <strong>
          {available
            ? formatCount(count)
            : "—"}
        </strong>
      </div>

      {available ? (
        <>
          <CategoryProgress
            percentage={percentage}
            tone={tone}
            label={`Utilização da categoria ${name}`}
          />

          <div className="category-usage-footer">
            <span>
              {totalMovements > 0
                ? `${Math.round(percentage)}% das movimentações`
                : "Nenhuma movimentação vinculada"}
            </span>
          </div>
        </>
      ) : (
        <div className="category-usage-unavailable">
          <Info size={14} />

          Dados de utilização indisponíveis
        </div>
      )}
    </div>
  );
}

// ============================================
// CARD INDIVIDUAL DA CATEGORIA
// ============================================

function CategoryCard({
  category,
  totalMovements,
  onEdit,
  disabled,
  index,
}) {
  // Utiliza o mesmo utilitário do CategoryModal.
  const CategoryIcon = getCategoryIcon(category.nome);

  const type = getCategoryType(category.typeLabel);

  const TypeIcon = type.icon;

  const className = [
    "category-card",
    `category-${type.tone}`,
    !category.ativo ? "is-inactive" : "",
    "animate-slide-up",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article
      className={className}
      style={{
        "--animation-delay": `${
          Math.min(index, 6) * 60
        }ms`,
      }}
    >
      {/* CABEÇALHO */}

      <header className="category-card-header">
        <div className="category-card-icon">
          <CategoryIcon
            size={25}
            aria-hidden="true"
          />
        </div>

        <div className="category-card-actions">
          <CategoryStatus active={category.ativo} />

          <button
            type="button"
            className="category-edit-button"
            onClick={() => onEdit(category)}
            disabled={disabled}
            title="Editar categoria"
            aria-label={`Editar ${category.nome}`}
          >
            <Pencil size={17} />
          </button>
        </div>
      </header>

      {/* IDENTIFICAÇÃO */}

      <div className="category-card-identity">
        <h3 title={category.nome}>
          {category.nome}
        </h3>

        <span className={`category-type ${type.tone}`}>
          <TypeIcon
            size={14}
            aria-hidden="true"
          />

          {type.label}
        </span>
      </div>

      {/* DESCRIÇÃO */}

      <div className="category-card-description">
        <p>
          {category.descricao?.trim() ||
            "Nenhuma descrição informada."}
        </p>
      </div>

      {/* UTILIZAÇÃO */}

      <CategoryUsage
        count={category.count}
        totalMovements={totalMovements}
        tone={
          category.ativo
            ? type.tone
            : "neutral"
        }
        name={category.nome}
      />
    </article>
  );
}

// ============================================
// SKELETON DOS CARDS
// ============================================

function CategoryCardSkeleton() {
  return (
    <div
      className="category-card category-card-skeleton"
      aria-hidden="true"
    >
      <div className="category-card-header">
        <Skeleton
          variant="rounded"
          width={52}
          height={52}
        />

        <div className="category-card-actions">
          <Skeleton
            variant="rounded"
            width={58}
            height={24}
          />

          <Skeleton
            variant="rounded"
            width={36}
            height={36}
          />
        </div>
      </div>

      <div className="category-card-identity">
        <Skeleton
          variant="text"
          width="75%"
          height={19}
        />

        <Skeleton
          variant="rounded"
          width={76}
          height={23}
        />
      </div>

      <div className="category-card-description">
        <Skeleton
          variant="text"
          width="100%"
        />

        <Skeleton
          variant="text"
          width="85%"
        />

        <Skeleton
          variant="text"
          width="55%"
        />
      </div>

      <div className="category-usage">
        <div className="category-usage-heading">
          <Skeleton
            variant="text"
            width="45%"
          />

          <Skeleton
            variant="text"
            width={25}
            height={20}
          />
        </div>

        <Skeleton
          variant="rounded"
          height={6}
        />

        <Skeleton
          variant="text"
          width="60%"
        />
      </div>
    </div>
  );
}

// ============================================
// ESTADO VAZIO
// ============================================

function CategoryEmptyState({
  hasFilters,
  onClear,
  onCreate,
}) {
  const Icon = hasFilters ? SearchX : Tags;

  return (
    <div className="categories-empty-card">
      <div className="finity-empty-state">
        <div className="finity-empty-icon">
          <Icon size={30} />
        </div>

        <h3>
          {hasFilters
            ? "Nenhuma categoria encontrada"
            : "Organize suas finanças"}
        </h3>

        <p>
          {hasFilters
            ? "Tente alterar os filtros ou pesquisar por outro termo."
            : "Crie sua primeira categoria para organizar suas movimentações financeiras."}
        </p>

        <button
          type="button"
          className="finity-btn finity-btn-primary"
          onClick={
            hasFilters
              ? onClear
              : onCreate
          }
        >
          {hasFilters ? (
            <RotateCcw size={16} />
          ) : (
            <Plus size={16} />
          )}

          {hasFilters
            ? "Limpar filtros"
            : "Nova categoria"}
        </button>
      </div>
    </div>
  );
}

// ============================================
// ESTADO INDISPONÍVEL
// ============================================

function CategoryUnavailableState({
  validCompany,
}) {
  return (
    <div className="categories-empty-card">
      <div className="finity-empty-state">
        <div className="finity-empty-icon">
          <Info size={28} />
        </div>

        <h3>Categorias indisponíveis</h3>

        <p>
          {validCompany
            ? "Não foi possível carregar suas categorias."
            : "Faça login novamente para acessar suas categorias."}
        </p>
      </div>
    </div>
  );
}

// ============================================
// COLEÇÃO DE CATEGORIAS
// ============================================

function CategoryCollection({
  categories,
  total,
  totalMovements,
  loading,
  error,
  validCompany,
  hasFilters,
  movementsAvailable,
  onEdit,
  onCreate,
  onClear,
}) {
  const unavailable =
    Boolean(error) || !validCompany;

  return (
    <section
      className="categories-collection"
      aria-label="Categorias cadastradas"
      aria-busy={loading}
    >
      <header className="categories-collection-heading">
        <div className="categories-collection-title">
          <div className="categories-collection-icon">
            <Tags size={22} />
          </div>

          <div>
            <h2>Suas categorias</h2>

            <p>
              Gerencie a classificação das
              suas movimentações.
            </p>
          </div>
        </div>

        {!loading && !unavailable && (
          <span className="categories-count">
            {categories.length}{" "}
            {categories.length === 1
              ? "categoria"
              : "categorias"}
          </span>
        )}
      </header>

      {!loading &&
        !unavailable &&
        !movementsAvailable && (
          <div
            className="categories-information"
            role="status"
          >
            <Info size={18} />

            <p>
              Não foi possível consultar as
              movimentações. O cadastro e a
              edição das categorias continuam
              disponíveis.
            </p>
          </div>
        )}

      {loading ? (
        <div
          className="categories-card-grid"
          role="status"
          aria-label="Carregando categorias"
        >
          {Array.from(
            { length: 4 },
            (_, index) => (
              <CategoryCardSkeleton key={index} />
            )
          )}
        </div>
      ) : unavailable ? (
        <CategoryUnavailableState
          validCompany={validCompany}
        />
      ) : categories.length === 0 ? (
        <CategoryEmptyState
          hasFilters={hasFilters}
          onClear={onClear}
          onCreate={onCreate}
        />
      ) : (
        <div className="categories-card-grid">
          {categories.map((category, index) => (
            <CategoryCard
              key={category.id}
              category={category}
              totalMovements={totalMovements}
              onEdit={onEdit}
              disabled={unavailable}
              index={index}
            />
          ))}
        </div>
      )}

      <footer className="categories-collection-footer">
        <span>
          {loading
            ? "Carregando categorias..."
            : unavailable
              ? "Dados indisponíveis"
              : `Mostrando ${categories.length} de ${total} categorias`}
        </span>

        <div className="categories-brand">
          <strong>finity.</strong>

          <span>ORGANIZE</span>
        </div>
      </footer>
    </section>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function CategoriesPage() {
  const session = getSession();

  const companyId = Number(session?.idEmpresa);

  const validCompany =
    Number.isInteger(companyId) &&
    companyId > 0;

  // ==========================================
  // CARREGAMENTO
  // ==========================================

  const loader = useCallback(
    ({ signal }) =>
      validCompany
        ? loadPageData({ signal })
        : Promise.resolve(null),
    [validCompany, companyId]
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

  const [selectedCategory, setSelectedCategory] =
    useState(null);

  const [successMessage, setSuccessMessage] =
    useState("");

  // ==========================================
  // DADOS DERIVADOS
  // ==========================================

  const categories = useMemo(
    () =>
      validCompany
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

  const hasFilters =
    filters.query.trim() !== "" ||
    filters.type !== DEFAULT_FILTERS.type ||
    filters.status !== DEFAULT_FILTERS.status;

  const movementsAvailable =
    data?.movementsAvailable === true;

  const unavailable =
    Boolean(error) || !validCompany;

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
    if (!validCompany) {
      return;
    }

    setSelectedCategory(null);
    setSuccessMessage("");
    setModalOpen(true);
  }

  function openEditModal(category) {
    if (
      !validCompany ||
      !belongsToCompany(category, companyId)
    ) {
      return;
    }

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

  // ==========================================
  // PERSISTÊNCIA DOS DADOS
  // ==========================================

  async function handleSave(formData) {
    const currentSession = getSession();

    if (
      !validCompany ||
      Number(currentSession?.idEmpresa) !== companyId
    ) {
      throw new Error(
        "Empresa não identificada. Faça login novamente."
      );
    }

    const payload = {
      nome: formData.nome,
      descricao: formData.descricao,
    };

    if (selectedCategory) {
      if (
        !belongsToCompany(selectedCategory, companyId)
      ) {
        throw new Error(
          "Categoria indisponível."
        );
      }

      await finityApi.updateCategory(
        selectedCategory.id,
        {
          ...payload,
          tipo: selectedCategory.tipo,
          ativo: formData.ativo,
        }
      );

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

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="categories-page">
      <CategoriesHeading
        onCreate={openCreateModal}
        disabled={!validCompany}
      />

      {error && (
        <ApiFeedback
          loading={false}
          error={error}
          onRetry={reload}
        />
      )}

      {!validCompany && (
        <div
          className="finity-form-error"
          role="alert"
        >
          Empresa não identificada.
          Faça login novamente.
        </div>
      )}

      <CategoriesSummary
        metrics={metrics}
        loading={loading}
        unavailable={unavailable}
        movementsAvailable={movementsAvailable}
      />

      <CategoryFilters
        filters={filters}
        count={filteredCategories.length}
        hasFilters={hasFilters}
        loading={loading}
        unavailable={unavailable}
        onChange={handleFilterChange}
        onClear={clearFilters}
      />

      <CategoryCollection
        categories={filteredCategories}
        total={categories.length}
        totalMovements={metrics.totalMovements}
        loading={loading}
        error={error}
        validCompany={validCompany}
        hasFilters={hasFilters}
        movementsAvailable={movementsAvailable}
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
