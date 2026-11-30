
import { useCallback, useMemo, useState } from "react";

import {
  BriefcaseBusiness,
  Network,
  Wallet,
  Activity,
  Plus,
  Search,
  Pencil,
  SearchX,
  RotateCcw,
  SlidersHorizontal,
  ChartNoAxesColumnIncreasing,
  Info,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import CostCenterModal from "../components/admin/CostCenterModal";

import Select from "../components/ui/Select";
import Skeleton from "../components/ui/Skeleton";
import Toast from "../components/ui/Toast";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";

import { asArray, toAmount } from "../utils/finance";
import { getCostCenterIdentity } from "../utils/costCenterIcons";

import "../styles/cost-centers.css";


// ============================================
// CONSTANTES
// ============================================

const DEFAULT_FILTERS = {
  query: "",
  status: "Todos",
};

const STATUS_OPTIONS = [
  { value: "Todos", label: "Todos os status" },
  { value: "Ativo", label: "Ativos" },
  { value: "Inativo", label: "Inativos" },
];


const CURRENCY_FORMATTER = new Intl.NumberFormat(
  "pt-BR",
  {
    style: "currency",
    currency: "BRL",
  }
);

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

function formatCurrency(value) {
  return value == null
    ? "—"
    : CURRENCY_FORMATTER.format(value);
}

function formatCount(value) {
  return value == null
    ? "—"
    : String(value).padStart(2, "0");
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

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadPageData({ signal }) {
  const [centers, movements] = await Promise.all([
    finityApi.costCenters({ signal }),

    finityApi.movements({ signal }).catch((error) => {
      if (error.name === "AbortError") {
        throw error;
      }

      return null;
    }),
  ]);

  return {
    centers,
    movements,
    movementsAvailable: movements !== null,
  };
}

// ============================================
// AGRUPAMENTO DAS MOVIMENTAÇÕES
// ============================================

function buildMovementSummary(movements, companyId) {
  const summary = new Map();

  for (const movement of asArray(movements)) {
    if (!belongsToCompany(movement, companyId)) {
      continue;
    }

    if (movement.idCentroCusto == null) {
      continue;
    }

    const centerId = String(
      movement.idCentroCusto
    );

    const current = summary.get(centerId) ?? {
      count: 0,
      total: 0,
    };

    // Preserva o cálculo de volume movimentado.
    // Não representa saldo ou despesa líquida.
    summary.set(centerId, {
      count: current.count + 1,

      total:
        current.total +
        Math.abs(toAmount(movement.valor)),
    });
  }

  return summary;
}

// ============================================
// NORMALIZAÇÃO DOS CENTROS DE CUSTO
// ============================================

function buildCostCenters(data, companyId) {
  if (!data) {
    return [];
  }

  const movementSummary = buildMovementSummary(
    data.movements,
    companyId
  );

  return asArray(data.centers)
    .filter((item) =>
      belongsToCompany(item, companyId)
    )
    .map((item) => {
      const summary = movementSummary.get(
        String(item.id)
      );

      return {
        ...item,

        statusLabel: item.ativo
          ? "Ativo"
          : "Inativo",

        count: data.movementsAvailable
          ? summary?.count ?? 0
          : null,

        total: data.movementsAvailable
          ? summary?.total ?? 0
          : null,
      };
    })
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

function filterCostCenters(centers, filters) {
  const query = normalizeText(filters.query);

  return centers.filter((center) => {
    const searchableText = normalizeText(
      `${center.nome ?? ""} ${center.descricao ?? ""}`
    );

    const matchesQuery =
      searchableText.includes(query);

    const matchesStatus =
      filters.status === "Todos" ||
      center.statusLabel === filters.status;

    return matchesQuery && matchesStatus;
  });
}

// ============================================
// INDICADORES
// ============================================

function calculateMetrics(centers) {
  return centers.reduce(
    (metrics, center) => {
      metrics.total++;

      if (center.ativo) {
        metrics.active++;
      } else {
        metrics.inactive++;
      }

      metrics.totalMovements += center.count ?? 0;
      metrics.totalVolume += center.total ?? 0;

      if (
        center.count > 0 &&
        center.count > (metrics.topCenter?.count ?? 0)
      ) {
        metrics.topCenter = center;
      }

      return metrics;
    },
    {
      total: 0,
      active: 0,
      inactive: 0,
      totalMovements: 0,
      totalVolume: 0,
      topCenter: null,
    }
  );
}

// ============================================
// CABEÇALHO
// ============================================

function CostCentersHeading({
  onCreate,
  disabled,
}) {
  return (
    <header className="structure-heading animate-slide-up">
      <div className="structure-heading-content">
        <span className="structure-eyebrow">
          <Network size={15} />

          Organização empresarial
        </span>

        <h1>Centros de custo</h1>

        <p>
          Conheça e organize a estrutura
          financeira da sua empresa.
        </p>
      </div>

      <button
        type="button"
        className="structure-primary-action"
        onClick={onCreate}
        disabled={disabled}
      >
        <Plus size={18} />

        Novo centro de custo
      </button>
    </header>
  );
}

// ============================================
// BARRA DE PARTICIPAÇÃO
// ============================================

function StructureProgress({
  percentage,
  label,
}) {
  const safePercentage = Math.min(
    100,
    Math.max(0, Number(percentage) || 0)
  );

  return (
    <div
      className="structure-progress"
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

function StructureMetric({
  label,
  value,
  note,
  icon: Icon,
  tone = "purple",
  featured = false,
  textValue = false,
  loading = false,
  unavailable = false,
  index = 0,
}) {
  const className = [
    "structure-metric-card",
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
          className="structure-metric-decoration"
          aria-hidden="true"
        >
          <span />
          <span />
          <span />

          <svg
            viewBox="0 0 240 160"
            fill="none"
            preserveAspectRatio="none"
          >
            <path
              d="M0 160 L90 70 L160 120 L240 20"
              stroke="currentColor"
            />

            <path
              d="M50 160 L120 100 L190 140 L240 90"
              stroke="currentColor"
            />
          </svg>
        </div>
      )}

      <header className="structure-metric-header">
        <h2>{label}</h2>

        <div className="structure-metric-icon">
          <Icon size={21} aria-hidden="true" />
        </div>
      </header>

      {loading ? (
        <div className="structure-metric-skeleton">
          <Skeleton
            variant="rounded"
            width="55%"
            height={34}
          />

          <Skeleton
            variant="text"
            width="75%"
          />
        </div>
      ) : (
        <div className="structure-metric-content">
          <strong
            className="structure-metric-value"
            title={textValue ? String(value) : undefined}
          >
            {unavailable ? "—" : value}
          </strong>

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
// RESUMO FINANCEIRO
// ============================================

function CostCentersSummary({
  metrics,
  loading,
  unavailable,
  movementsAvailable,
}) {
  const financialUnavailable =
    unavailable || !movementsAvailable;

  const topCenterCount =
    metrics.topCenter?.count ?? 0;

  return (
    <section
      className="structure-summary"
      aria-label="Resumo dos centros de custo"
    >
      <StructureMetric
        label="Estrutura empresarial"
        value={formatCount(metrics.total)}
        note={`${metrics.active} ${
          metrics.active === 1 ? "ativo" : "ativos"
        } · ${metrics.inactive} ${
          metrics.inactive === 1
            ? "inativo"
            : "inativos"
        }`}
        icon={Network}
        featured
        loading={loading}
        unavailable={unavailable}
        index={0}
      />

      <StructureMetric
        label="Volume movimentado"
        value={formatCurrency(metrics.totalVolume)}
        note="Em centros de custo"
        icon={Wallet}
        tone="blue"
        loading={loading}
        unavailable={financialUnavailable}
        index={1}
      />

      <StructureMetric
        label="Movimentações vinculadas"
        value={formatCount(metrics.totalMovements)}
        note="Registros financeiros associados"
        icon={Activity}
        tone="purple"
        loading={loading}
        unavailable={financialUnavailable}
        index={2}
      />

      <StructureMetric
        label="Centro mais utilizado"
        value={metrics.topCenter?.nome ?? "—"}
        note={
          metrics.topCenter
            ? `${topCenterCount} ${
                topCenterCount === 1
                  ? "movimentação vinculada"
                  : "movimentações vinculadas"
              }`
            : "Sem movimentações vinculadas"
        }
        icon={ChartNoAxesColumnIncreasing}
        tone="yellow"
        textValue
        loading={loading}
        unavailable={financialUnavailable}
        index={3}
      />
    </section>
  );
}

// ============================================
// FILTROS DA PÁGINA
// ============================================

function CostCenterFilters({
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
      className="structure-filter-panel animate-slide-up"
      aria-label="Filtros dos centros de custo"
    >
      <header className="structure-filter-heading">
        <div>
          <SlidersHorizontal size={17} />

          <h2>Filtros</h2>
        </div>

        <span role="status">
          {loading
            ? "Carregando centros de custo..."
            : unavailable
              ? "Dados indisponíveis"
              : `${count} ${
                  count === 1
                    ? "centro encontrado"
                    : "centros encontrados"
                }`}
        </span>
      </header>

      <div className="structure-filter-grid">
        <div className="structure-search-field">
          <label htmlFor="structure-search">
            Pesquisar
          </label>

          <div className="structure-search-control">
            <Search
              size={18}
              aria-hidden="true"
            />

            <input
              id="structure-search"
              type="search"
              placeholder="Nome ou descrição..."
              value={filters.query}
              onChange={(event) =>
                onChange("query", event.target.value)
              }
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
          className="structure-filter-select"
        />

        <button
          type="button"
          className="structure-clear-filters"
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
// STATUS DO CENTRO DE CUSTO
// ============================================

function CostCenterStatus({ active }) {
  return (
    <span
      className={`structure-status ${
        active ? "is-active" : "is-inactive"
      }`}
    >
      <span aria-hidden="true" />

      {active ? "Ativo" : "Inativo"}
    </span>
  );
}


// ============================================
// IDENTIFICAÇÃO DO CENTRO
// ============================================

function CostCenterIdentity({
  center,
  identity,
  onEdit,
  disabled,
}) {
  const Icon = identity.icon;

  return (
    <header className="structure-card-header">
      <div className="structure-card-identity">
        <div className="structure-card-icon">
          <Icon
            size={27}
            aria-hidden="true"
          />
        </div>

        <div className="structure-card-name">
          <span>Centro de custo</span>

          <h3 title={center.nome}>
            {center.nome}
          </h3>
        </div>
      </div>

      <div className="structure-card-actions">
        <CostCenterStatus active={center.ativo} />

        <button
          type="button"
          className="structure-edit-button"
          onClick={() => onEdit(center)}
          disabled={disabled}
          title="Editar centro de custo"
          aria-label={`Editar ${center.nome}`}
        >
          <Pencil size={17} />
        </button>
      </div>
    </header>
  );
}


// ============================================
// INFORMAÇÕES FINANCEIRAS
// ============================================

function CostCenterFinancials({ center }) {
  return (
    <div className="structure-card-financials">
      <div className="structure-financial-item">
        <div className="structure-financial-label">
          <Wallet size={15} />

          Volume movimentado
        </div>

        <strong>
          {formatCurrency(center.total)}
        </strong>

        <small>
          Total dos valores vinculados
        </small>
      </div>

      <div className="structure-financial-item">
        <div className="structure-financial-label">
          <Activity size={15} />

          Movimentações
        </div>

        <strong>
          {formatCount(center.count)}
        </strong>

        <small>
          Registros financeiros
        </small>
      </div>
    </div>
  );
}

// ============================================
// PARTICIPAÇÃO FINANCEIRA
// ============================================

function CostCenterParticipation({
  center,
  totalVolume,
}) {
  const available = center.total !== null;

  const percentage = available
    ? getPercentage(center.total, totalVolume)
    : 0;

  return (
    <div className="structure-participation">
      <div className="structure-participation-heading">
        <span>
          Participação no volume movimentado
        </span>

        <strong>
          {available && totalVolume > 0
            ? `${Math.round(percentage)}%`
            : "—"}
        </strong>
      </div>

      {available ? (
        <>
          <StructureProgress
            percentage={percentage}
            label={`Participação financeira de ${center.nome}`}
          />

          <small>
            {totalVolume > 0
              ? "Em relação aos centros de custo da empresa"
              : "Nenhum valor movimentado"}
          </small>
        </>
      ) : (
        <div className="structure-participation-unavailable">
          <Info size={15} />

          Dados financeiros indisponíveis
        </div>
      )}
    </div>
  );
}


// ============================================
// CARD DO CENTRO DE CUSTO
// ============================================

function CostCenterCard({
  center,
  totalVolume,
  onEdit,
  disabled,
  index,
}) {
  const identity = getCostCenterIdentity(
    center.nome
  );

  const className = [
    "structure-card",
    `structure-${identity.tone}`,
    !center.ativo ? "is-inactive" : "",
    "animate-slide-up",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article
      className={className}
      style={{
        "--animation-delay": `${
          Math.min(index, 6) * 70
        }ms`,
      }}
    >
      <div
        className="structure-card-accent"
        aria-hidden="true"
      />

      <div className="structure-card-content">
        <CostCenterIdentity
          center={center}
          identity={identity}
          onEdit={onEdit}
          disabled={disabled}
        />

        <div className="structure-card-body">
          <div className="structure-card-description">
            <span>Sobre esta área</span>

            <p>
              {center.descricao?.trim() ||
                "Nenhuma descrição informada."}
            </p>
          </div>

          <CostCenterFinancials
            center={center}
          />
        </div>

        <CostCenterParticipation
          center={center}
          totalVolume={totalVolume}
        />
      </div>

      <footer className="structure-card-footer">
        <div className="structure-card-footer-label">
          <Network size={15} />

          Organização empresarial
        </div>

        <div
          className="structure-brand"
          aria-label="Finity Structure"
        >
          <strong>finity.</strong>

          <span>STRUCTURE</span>
        </div>
      </footer>
    </article>
  );
}


// ============================================
// SKELETON DOS CARDS
// ============================================

function CostCenterCardSkeleton() {
  return (
    <div
      className="structure-card structure-card-skeleton"
      aria-hidden="true"
    >
      <div className="structure-card-accent" />

      <div className="structure-card-content">
        <div className="structure-card-header">
          <div className="structure-card-identity">
            <Skeleton
              variant="rounded"
              width={56}
              height={56}
            />

            <div className="structure-card-name">
              <Skeleton
                variant="text"
                width={90}
              />

              <Skeleton
                variant="text"
                width={180}
                height={21}
              />
            </div>
          </div>

          <div className="structure-card-actions">
            <Skeleton
              variant="rounded"
              width={60}
              height={25}
            />

            <Skeleton
              variant="rounded"
              width={38}
              height={38}
            />
          </div>
        </div>

        <div className="structure-card-body">
          <div className="structure-card-description">
            <Skeleton
              variant="text"
              width={95}
            />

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
              width="60%"
            />
          </div>

          <div className="structure-card-financials">
            {[0, 1].map((item) => (
              <div
                key={item}
                className="structure-financial-item"
              >
                <Skeleton
                  variant="text"
                  width="75%"
                />

                <Skeleton
                  variant="rounded"
                  width="70%"
                  height={27}
                />

                <Skeleton
                  variant="text"
                  width="85%"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="structure-participation">
          <div className="structure-participation-heading">
            <Skeleton
              variant="text"
              width="45%"
            />

            <Skeleton
              variant="text"
              width={40}
            />
          </div>

          <Skeleton
            variant="rounded"
            height={6}
          />

          <Skeleton
            variant="text"
            width="35%"
          />
        </div>
      </div>

      <div className="structure-card-footer">
        <Skeleton
          variant="text"
          width={140}
        />

        <Skeleton
          variant="text"
          width={100}
        />
      </div>
    </div>
  );
}

// ============================================
// ESTADO VAZIO
// ============================================

function CostCenterEmptyState({
  hasFilters,
  onClear,
  onCreate,
}) {
  const Icon = hasFilters
    ? SearchX
    : BriefcaseBusiness;

  return (
    <div className="structure-empty-card">
      <div className="finity-empty-state">
        <div className="finity-empty-icon">
          <Icon size={30} />
        </div>

        <h3>
          {hasFilters
            ? "Nenhum centro de custo encontrado"
            : "Organize sua estrutura empresarial"}
        </h3>

        <p>
          {hasFilters
            ? "Tente alterar os filtros ou pesquisar por outro termo."
            : "Crie seu primeiro centro de custo para organizar as áreas financeiras da sua empresa."}
        </p>

        <button
          type="button"
          className="finity-btn finity-btn-primary"
          onClick={
            hasFilters ? onClear : onCreate
          }
        >
          {hasFilters ? (
            <RotateCcw size={16} />
          ) : (
            <Plus size={16} />
          )}

          {hasFilters
            ? "Limpar filtros"
            : "Novo centro de custo"}
        </button>
      </div>
    </div>
  );
}

// ============================================
// ESTADO INDISPONÍVEL
// ============================================

function CostCenterUnavailableState({
  validCompany,
}) {
  return (
    <div className="structure-empty-card">
      <div className="finity-empty-state">
        <div className="finity-empty-icon">
          <Info size={28} />
        </div>

        <h3>
          Centros de custo indisponíveis
        </h3>

        <p>
          {validCompany
            ? "Não foi possível carregar a estrutura da sua empresa."
            : "Faça login novamente para acessar os centros de custo."}
        </p>
      </div>
    </div>
  );
}

// ============================================
// COLEÇÃO DOS CENTROS DE CUSTO
// ============================================

function CostCenterCollection({
  centers,
  total,
  totalVolume,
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
      className="structure-collection"
      aria-label="Centros de custo cadastrados"
      aria-busy={loading}
    >
      <header className="structure-collection-heading">
        <div className="structure-collection-title">
          <div className="structure-collection-icon">
            <Network size={22} />
          </div>

          <div>
            <h2>Estrutura da empresa</h2>

            <p>
              Acompanhe a utilização financeira
              de cada área.
            </p>
          </div>
        </div>

        {!loading && !unavailable && (
          <span className="structure-count">
            {centers.length}{" "}
            {centers.length === 1
              ? "centro de custo"
              : "centros de custo"}
          </span>
        )}
      </header>

      {!loading &&
        !unavailable &&
        !movementsAvailable && (
          <div
            className="structure-information"
            role="status"
          >
            <Info size={18} />

            <p>
              Não foi possível consultar as
              movimentações financeiras. O cadastro
              e a edição dos centros de custo
              continuam disponíveis.
            </p>
          </div>
        )}

      {loading ? (
        <div
          className="structure-card-list"
          role="status"
          aria-label="Carregando centros de custo"
        >
          <CostCenterCardSkeleton />

          <CostCenterCardSkeleton />
        </div>
      ) : unavailable ? (
        <CostCenterUnavailableState
          validCompany={validCompany}
        />
      ) : centers.length === 0 ? (
        <CostCenterEmptyState
          hasFilters={hasFilters}
          onClear={onClear}
          onCreate={onCreate}
        />
      ) : (
        <div className="structure-card-list">
          {centers.map((center, index) => (
            <CostCenterCard
              key={center.id}
              center={center}
              totalVolume={totalVolume}
              onEdit={onEdit}
              disabled={unavailable}
              index={index}
            />
          ))}
        </div>
      )}

      <footer className="structure-collection-footer">
        <span>
          {loading
            ? "Carregando centros de custo..."
            : unavailable
              ? "Dados indisponíveis"
              : `Mostrando ${centers.length} de ${total} ${
                  total === 1
                    ? "centro de custo"
                    : "centros de custo"
                }`}
        </span>

        <div>
          <Network size={14} />

          Gestão da estrutura empresarial
        </div>
      </footer>
    </section>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function CostCentersPage() {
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

  const [selectedCostCenter, setSelectedCostCenter] =
    useState(null);

  const [successMessage, setSuccessMessage] =
    useState("");

  // ==========================================
  // DADOS DERIVADOS
  // ==========================================

  const centers = useMemo(
    () =>
      validCompany
        ? buildCostCenters(data, companyId)
        : [],
    [data, companyId, validCompany]
  );

  const filteredCenters = useMemo(
    () => filterCostCenters(centers, filters),
    [centers, filters]
  );

  const metrics = useMemo(
    () => calculateMetrics(centers),
    [centers]
  );

  const hasFilters =
    filters.query.trim() !== "" ||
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

    setSelectedCostCenter(null);
    setSuccessMessage("");
    setModalOpen(true);
  }

  function openEditModal(costCenter) {
    if (
      !validCompany ||
      !belongsToCompany(costCenter, companyId)
    ) {
      return;
    }

    setSelectedCostCenter(costCenter);
    setSuccessMessage("");
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setSelectedCostCenter(null);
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

    if (selectedCostCenter) {
      if (
        !belongsToCompany(
          selectedCostCenter,
          companyId
        )
      ) {
        throw new Error(
          "Centro de custo indisponível."
        );
      }

      await finityApi.updateCostCenter(
        selectedCostCenter.id,
        {
          ...payload,
          ativo: formData.ativo,
        }
      );

      setSuccessMessage(
        "Centro de custo atualizado com sucesso!"
      );
    } else {
      await finityApi.createCostCenter({
        ...payload,
        idEmpresa: companyId,
      });

      setSuccessMessage(
        "Centro de custo cadastrado com sucesso!"
      );
    }

    reload();
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="structure-page">
      <CostCentersHeading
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

      <CostCentersSummary
        metrics={metrics}
        loading={loading}
        unavailable={unavailable}
        movementsAvailable={movementsAvailable}
      />

      <CostCenterFilters
        filters={filters}
        count={filteredCenters.length}
        hasFilters={hasFilters}
        loading={loading}
        unavailable={unavailable}
        onChange={handleFilterChange}
        onClear={clearFilters}
      />

      <CostCenterCollection
        centers={filteredCenters}
        total={centers.length}
        totalVolume={metrics.totalVolume}
        loading={loading}
        error={error}
        validCompany={validCompany}
        hasFilters={hasFilters}
        movementsAvailable={movementsAvailable}
        onEdit={openEditModal}
        onCreate={openCreateModal}
        onClear={clearFilters}
      />

      <CostCenterModal
        open={modalOpen}
        costCenter={selectedCostCenter}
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
