
import { useCallback, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  Clock3,
  Network,
  Plus,
  Search,
  Wallet,
  Pencil,
  SearchX,
  RotateCcw,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import MetricCards from "../components/admin/MetricCards";
import CostCenterModal from "../components/admin/CostCenterModal";
import Toast from "../components/ui/Toast";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";
import { asArray, toAmount } from "../utils/finance";

// ============================================
// CONSTANTES
// ============================================

const DEFAULT_FILTERS = {
  query: "",
  status: "Todos",
};

const STATUS_OPTIONS = ["Todos", "Ativo", "Inativo"];

const CENTER_COLORS = [
  "purple",
  "blue",
  "green",
  "yellow",
  "pink",
];

const TABLE_COLUMNS = [
  "Nome",
  "Descrição",
  "Movimentações",
  "Valor total",
  "Status",
  "Ações",
];

const CURRENCY_FORMATTER = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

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

function getCenterColor(id) {
  const index = Math.abs(Number(id) || 0);

  return CENTER_COLORS[index % CENTER_COLORS.length];
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadPageData({ signal }) {
  const [centers, movements] = await Promise.all([
    finityApi.costCenters({ signal }),

    finityApi.movements({ signal }).catch((error) => {
      if (error.name === "AbortError") throw error;

      return null;
    }),
  ]);

  return {
    centers,
    movements,
    movementsAvailable: movements !== null,
  };
}

function buildMovementSummary(movements, companyId) {
  const summary = new Map();

  for (const movement of asArray(movements)) {
    if (!belongsToCompany(movement, companyId)) {
      continue;
    }

    if (movement.idCentroCusto == null) {
      continue;
    }

    const centerId = String(movement.idCentroCusto);

    const current = summary.get(centerId) ?? {
      count: 0,
      total: 0,
    };

    summary.set(centerId, {
      count: current.count + 1,
      total: current.total + Math.abs(toAmount(movement.valor)),
    });
  }

  return summary;
}

function buildCostCenters(data, companyId) {
  if (!data) return [];

  const movementSummary = buildMovementSummary(
    data.movements,
    companyId
  );

  return asArray(data.centers)
    .filter((item) => belongsToCompany(item, companyId))
    .map((item) => {
      const summary = movementSummary.get(String(item.id));

      return {
        ...item,

        statusLabel: item.ativo ? "Ativo" : "Inativo",

        count: data.movementsAvailable
          ? summary?.count ?? 0
          : null,

        total: data.movementsAvailable
          ? summary?.total ?? 0
          : null,
      };
    });
}

// ============================================
// FILTROS E INDICADORES
// ============================================

function filterCostCenters(centers, filters) {
  const query = normalizeText(filters.query);

  return centers.filter((center) => {
    const searchableText = normalizeText(
      `${center.nome ?? ""} ${center.descricao ?? ""}`
    );

    const matchesQuery = searchableText.includes(query);

    const matchesStatus =
      filters.status === "Todos" ||
      center.statusLabel === filters.status;

    return matchesQuery && matchesStatus;
  });
}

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

      if (
        center.count > 0 &&
        center.count > (metrics.topCenter?.count ?? 0)
      ) {
        metrics.topCenter = center;
      }

      if (
        center.total > 0 &&
        center.total > (metrics.highestValue?.total ?? 0)
      ) {
        metrics.highestValue = center;
      }

      return metrics;
    },
    {
      total: 0,
      active: 0,
      inactive: 0,
      totalMovements: 0,
      topCenter: null,
      highestValue: null,
    }
  );
}

function buildMetricCards(
  metrics,
  loading,
  error,
  movementsAvailable
) {
  const {
    total,
    active,
    inactive,
    totalMovements,
    topCenter,
    highestValue,
  } = metrics;

  const unavailable = Boolean(error) || !movementsAvailable;

  return [
    {
      label: "Total de Centros de Custo",
      value: loading ? "…" : error ? "—" : String(total),
      note: error
        ? "Dados indisponíveis"
        : `${active} ativos · ${inactive} inativos`,
      icon: BriefcaseBusiness,
      tone: "purple",
    },
    {
      label: "Total de Movimentações",
      value: loading
        ? "…"
        : unavailable
          ? "—"
          : String(totalMovements),
      note: unavailable
        ? "Dados indisponíveis"
        : "Associadas a centros de custo",
      icon: Network,
      tone: "green",
    },
    {
      label: "Centro Mais Utilizado",
      value: loading
        ? "…"
        : unavailable
          ? "—"
          : topCenter?.nome ?? "—",
      note: unavailable
        ? "Dados indisponíveis"
        : topCenter
          ? `${topCenter.count} movimentações`
          : "Sem movimentações",
      icon: Clock3,
      tone: "yellow",
    },
    {
      label: "Maior Valor Movimentado",
      value: loading
        ? "…"
        : unavailable
          ? "—"
          : highestValue?.nome ?? "—",
      note: unavailable
        ? "Dados indisponíveis"
        : highestValue
          ? formatCurrency(highestValue.total)
          : "Sem movimentações",
      icon: Wallet,
      tone: "blue",
    },
  ];
}

// ============================================
// COMPONENTES DA PÁGINA
// ============================================

function CostCenterFilters({
  filters,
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
          aria-label="Buscar centro de custo"
          placeholder="Buscar por nome ou descrição..."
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

function CostCenterEmptyState({
  hasFilters,
  onClear,
  onCreate,
}) {
  const Icon = hasFilters
    ? SearchX
    : BriefcaseBusiness;

  const title = hasFilters
    ? "Nenhum centro de custo encontrado"
    : "Nenhum centro de custo cadastrado";

  const description = hasFilters
    ? "Tente alterar os filtros da sua busca."
    : "Crie seu primeiro centro de custo para organizar as áreas financeiras da sua empresa.";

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
          : "Novo centro de custo"}
      </button>
    </div>
  );
}

function CostCenterRow({
  costCenter,
  onEdit,
  disabled,
}) {
  const {
    id,
    nome,
    descricao,
    count,
    total,
    statusLabel,
  } = costCenter;

  return (
    <tr>
      <td>
        <span className="category-name-cell">
          <i
            className={`category-icon ${getCenterColor(id)}`}
            aria-hidden="true"
          >
            {nome?.charAt(0).toUpperCase()}
          </i>

          <strong>{nome}</strong>
        </span>
      </td>

      <td>{descricao || "—"}</td>

      <td>{count ?? "—"}</td>

      <td>{formatCurrency(total)}</td>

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
          title="Editar centro de custo"
          aria-label={`Editar ${nome}`}
          onClick={() => onEdit(costCenter)}
          disabled={disabled}
        >
          <Pencil size={16} />
        </button>
      </td>
    </tr>
  );
}

function CostCenterTable({
  centers,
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
    centers.length === 0;

  return (
    <div className="admin-table-card">
      <div className="admin-table-scroll">
        <table
          className="admin-table"
          aria-label="Centros de custo"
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
            {centers.map((center) => (
              <CostCenterRow
                key={center.id}
                costCenter={center}
                onEdit={onEdit}
                disabled={loading || Boolean(error)}
              />
            ))}

            {showEmptyState && (
              <tr>
                <td colSpan={TABLE_COLUMNS.length}>
                  <CostCenterEmptyState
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
          Mostrando {centers.length} de {total} centros de custo
        </span>
      </div>
    </div>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function CostCentersPage() {
  const session = getSession();
  const companyId = Number(session?.idEmpresa);

  const validCompany =
    Number.isInteger(companyId) && companyId > 0;

  const loader = useCallback(
    ({ signal }) => {
      if (!Number.isInteger(companyId) || companyId <= 0) {
        return Promise.resolve(null);
      }

      return loadPageData({ signal });
    },
    [companyId]
  );

  const { data, loading, error, reload } =
    useApiResource(loader);

  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const [modalOpen, setModalOpen] = useState(false);

  const [selectedCostCenter, setSelectedCostCenter] =
    useState(null);

  const [successMessage, setSuccessMessage] = useState("");

  // Dados derivados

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

  const metricCards = buildMetricCards(
    metrics,
    loading,
    error || !validCompany,
    data?.movementsAvailable
  );

  const hasFilters =
    filters.query.trim() !== "" ||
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
    setSelectedCostCenter(null);
    setSuccessMessage("");
    setModalOpen(true);
  }

  function openEditModal(costCenter) {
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

    if (selectedCostCenter) {
      if (!belongsToCompany(selectedCostCenter, companyId)) {
        throw new Error("Centro de custo indisponível.");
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

  return (
    <section className="admin-page">
      <div className="admin-page-heading">
        <div>
          <h1>Centros de custo</h1>

          <p>
            Organize e acompanhe os custos da sua
            empresa por centro de custo.
          </p>
        </div>

        <button
          className="primary-action"
          type="button"
          onClick={openCreateModal}
          disabled={!validCompany}
        >
          <Plus size={16} />
          Novo Centro de Custo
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

      <CostCenterFilters
        filters={filters}
        onChange={handleFilterChange}
        onClear={clearFilters}
      />

      <CostCenterTable
        centers={filteredCenters}
        total={centers.length}
        loading={loading}
        error={error}
        validCompany={validCompany}
        hasFilters={hasFilters}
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
