
import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  List,
  Plus,
  Search,
  Wallet,
  Eye,
  SearchX,
  RotateCcw,
  ArrowLeftRight,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";

import {
  asArray,
  formatCurrency,
  formatDate,
  normalizedType,
  toAmount,
} from "../utils/finance";

import "../styles/transactions.css";

// ============================================
// CONSTANTES
// ============================================

const DEFAULT_FILTERS = {
  query: "",
  type: "Todos",
  categoryId: "",
  costCenterId: "",
  startDate: "",
  endDate: "",
};

const TYPE_OPTIONS = [
  "Todos",
  "Entrada",
  "Saída",
];

const TABLE_COLUMNS = [
  "Data",
  "Descrição",
  "Categoria",
  "Centro de custo",
  "Tipo",
  "Valor",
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

function getDateKey(value) {
  const match = String(value ?? "").match(
    /^\d{4}-\d{2}-\d{2}/
  );

  return match?.[0] ?? "";
}

function buildNameMap(items) {
  return new Map(
    items.map((item) => [
      String(item.id),
      item.nome,
    ])
  );
}

function hasInvalidPeriod(filters) {
  return Boolean(
    filters.startDate &&
    filters.endDate &&
    filters.startDate > filters.endDate
  );
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadPageData({ signal }) {
  const [movements, categories, centers] =
    await Promise.all([
      finityApi.movements({ signal }),
      finityApi.categories({ signal }),
      finityApi.costCenters({ signal }),
    ]);

  return {
    movements,
    categories,
    centers,
  };
}

function buildMovements(
  data,
  categories,
  centers,
  companyId
) {
  if (!data) return [];

  const categoriesById = buildNameMap(categories);
  const centersById = buildNameMap(centers);

  return asArray(data.movements)
    .filter((item) =>
      belongsToCompany(item, companyId)
    )
    .map((item) => ({
      ...item,

      typeLabel: normalizedType(item.tipo),

      categoryName:
        categoriesById.get(
          String(item.idCategoria)
        ) ?? "—",

      centerName:
        centersById.get(
          String(item.idCentroCusto)
        ) ?? "—",

      dateKey: getDateKey(
        item.dataMovimentacao
      ),

      amount: Math.abs(toAmount(item.valor)),
    }))
    .sort((first, second) => {
      const dateComparison =
        second.dateKey.localeCompare(
          first.dateKey
        );

      return (
        dateComparison ||
        Number(second.id) - Number(first.id)
      );
    });
}

// ============================================
// FILTROS
// ============================================

function filterMovements(movements, filters) {
  if (hasInvalidPeriod(filters)) {
    return [];
  }

  const query = normalizeText(filters.query);

  return movements.filter((movement) => {
    const searchableText = normalizeText(
      [
        movement.descricao,
        movement.categoryName,
        movement.centerName,
        movement.valor,
        formatCurrency(movement.amount),
      ].join(" ")
    );

    const matchesQuery =
      searchableText.includes(query);

    const matchesType =
      filters.type === "Todos" ||
      movement.typeLabel === filters.type;

    const matchesCategory =
      !filters.categoryId ||
      String(movement.idCategoria) ===
        filters.categoryId;

    const matchesCenter =
      !filters.costCenterId ||
      String(movement.idCentroCusto) ===
        filters.costCenterId;

    const matchesStartDate =
      !filters.startDate ||
      (
        movement.dateKey &&
        movement.dateKey >= filters.startDate
      );

    const matchesEndDate =
      !filters.endDate ||
      (
        movement.dateKey &&
        movement.dateKey <= filters.endDate
      );

    return (
      matchesQuery &&
      matchesType &&
      matchesCategory &&
      matchesCenter &&
      matchesStartDate &&
      matchesEndDate
    );
  });
}

// ============================================
// INDICADORES FINANCEIROS
// ============================================

function calculateMetrics(movements) {
  return movements.reduce(
    (metrics, movement) => {
      metrics.total++;

      if (movement.cancelada) {
        metrics.cancelled++;
        return metrics;
      }

      if (movement.typeLabel === "Entrada") {
        metrics.income += movement.amount;
        metrics.incomeCount++;
      } else if (
        movement.typeLabel === "Saída"
      ) {
        metrics.expense += movement.amount;
        metrics.expenseCount++;
      }

      return metrics;
    },
    {
      total: 0,
      income: 0,
      expense: 0,
      incomeCount: 0,
      expenseCount: 0,
      cancelled: 0,
    }
  );
}

// ============================================
// COMPONENTE: INDICADORES
// ============================================

function TransactionSummary({
  metrics,
  loading,
  unavailable,
  hasFilters,
}) {
  const {
    total,
    income,
    expense,
    incomeCount,
    expenseCount,
    cancelled,
  } = metrics;

  const balance = income - expense;

  function getValue(value) {
    if (loading) return "…";
    if (unavailable) return "—";

    return value;
  }

  function getNote(note) {
    if (loading) return "Carregando...";
    if (unavailable) return "Dados indisponíveis";

    return note;
  }

  const items = [
    {
      label: "Total de Entradas",
      value: formatCurrency(income),
      note: `${incomeCount} entradas`,
      icon: ArrowDown,
      tone: "green",
    },
    {
      label: "Total de Saídas",
      value: formatCurrency(expense),
      note: `${expenseCount} saídas`,
      icon: ArrowUp,
      tone: "red",
    },
    {
      label: "Saldo do Período",
      value: formatCurrency(balance),
      note: "Entradas menos saídas",
      icon: Wallet,
      tone: "purple",
    },
    {
      label: "Total de Movimentações",
      value: String(total),
      note: cancelled
        ? `${cancelled} canceladas`
        : hasFilters
          ? "Movimentações filtradas"
          : "Movimentações registradas",
      icon: List,
      tone: "blue",
    },
  ];

  return (
    <div className="transaction-summary">
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <article key={item.label}>
            <span
              className={`summary-icon ${item.tone}`}
            >
              <Icon size={19} />
            </span>

            <div>
              <small>{item.label}</small>

              <strong>
                {getValue(item.value)}
              </strong>

              <p>{getNote(item.note)}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}

// ============================================
// COMPONENTE: FILTROS
// ============================================

function TransactionFilters({
  filters,
  categories,
  centers,
  onChange,
  onClear,
}) {
  return (
    <div className="transaction-filters">
      <label className="transaction-search">
        <Search size={16} />

        <input
          type="search"
          value={filters.query}
          onChange={(event) =>
            onChange(
              "query",
              event.target.value
            )
          }
          aria-label="Buscar movimentações"
          placeholder="Buscar movimentações..."
        />
      </label>

      <label>
        Tipo

        <select
          value={filters.type}
          onChange={(event) =>
            onChange(
              "type",
              event.target.value
            )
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
        Categoria

        <select
          value={filters.categoryId}
          onChange={(event) =>
            onChange(
              "categoryId",
              event.target.value
            )
          }
        >
          <option value="">Todas</option>

          {categories.map((category) => (
            <option
              key={category.id}
              value={String(category.id)}
            >
              {category.nome}
            </option>
          ))}
        </select>
      </label>

      <label>
        Centro de custo

        <select
          value={filters.costCenterId}
          onChange={(event) =>
            onChange(
              "costCenterId",
              event.target.value
            )
          }
        >
          <option value="">Todos</option>

          {centers.map((center) => (
            <option
              key={center.id}
              value={String(center.id)}
            >
              {center.nome}
            </option>
          ))}
        </select>
      </label>

      <label className="period-filter">
        Data inicial

        <input
          type="date"
          value={filters.startDate}
          max={filters.endDate || undefined}
          onChange={(event) =>
            onChange(
              "startDate",
              event.target.value
            )
          }
        />
      </label>

      <label className="period-filter">
        Data final

        <input
          type="date"
          value={filters.endDate}
          min={filters.startDate || undefined}
          onChange={(event) =>
            onChange(
              "endDate",
              event.target.value
            )
          }
        />
      </label>

      <button
        className="clear-filters"
        type="button"
        onClick={onClear}
      >
        <RotateCcw size={14} />
        {" "}Limpar filtros
      </button>
    </div>
  );
}

// ============================================
// COMPONENTE: ESTADO VAZIO
// ============================================

function TransactionEmptyState({
  hasFilters,
  onClear,
}) {
  const Icon = hasFilters
    ? SearchX
    : ArrowLeftRight;

  return (
    <div className="finity-empty-state">
      <div className="finity-empty-icon">
        <Icon size={28} />
      </div>

      <h3>
        {hasFilters
          ? "Nenhuma movimentação encontrada"
          : "Nenhuma movimentação registrada"}
      </h3>

      <p>
        {hasFilters
          ? "Tente alterar os filtros ou selecionar outro período."
          : "Registre sua primeira entrada ou saída para acompanhar as finanças da empresa."}
      </p>

      {hasFilters ? (
        <button
          type="button"
          className="finity-btn finity-btn-primary"
          onClick={onClear}
        >
          <RotateCcw size={16} />
          Limpar filtros
        </button>
      ) : (
        <Link
          className="finity-btn finity-btn-primary"
          to="/movimentacoes/nova"
        >
          <Plus size={16} />
          Nova movimentação
        </Link>
      )}
    </div>
  );
}

// ============================================
// COMPONENTE: LINHA DA TABELA
// ============================================

function TransactionRow({ movement }) {
  const {
    id,
    descricao,
    dataMovimentacao,
    categoryName,
    centerName,
    typeLabel,
    amount,
    cancelada,
  } = movement;

  const isIncome = typeLabel === "Entrada";
  const isExpense = typeLabel === "Saída";

  const typeClass = isIncome
    ? "type-income"
    : isExpense
      ? "type-expense"
      : "";

  const detailsUrl = `/movimentacoes/${id}`;

  return (
    <tr>
      <td>{formatDate(dataMovimentacao)}</td>

      <td>
        <Link to={detailsUrl}>
          {descricao || "Sem descrição"}
        </Link>
      </td>

      <td>
        <span className="table-category">
          <i aria-hidden="true" />
          {categoryName}
        </span>
      </td>

      <td>{centerName}</td>

      <td className={typeClass}>
        {isIncome && <ArrowUp size={14} />}
        {isExpense && <ArrowDown size={14} />}

        {typeLabel}
      </td>

      <td>
        {isIncome ? "+ " : isExpense ? "− " : ""}
        {formatCurrency(amount)}
      </td>

      <td>
        <span
          className={`table-status ${
            cancelada
              ? "overdue"
              : "complete"
          }`}
        >
          {cancelada
            ? "Cancelada"
            : "Concluída"}
        </span>
      </td>

      <td>
        <Link
          className="finity-icon-button"
          to={detailsUrl}
          title="Visualizar detalhes"
          aria-label={`Visualizar ${descricao}`}
        >
          <Eye size={17} />
        </Link>
      </td>
    </tr>
  );
}

// ============================================
// COMPONENTE: TABELA
// ============================================

function TransactionTable({
  movements,
  total,
  loading,
  error,
  hasFilters,
  onClear,
}) {
  const showEmptyState =
    !loading &&
    !error &&
    movements.length === 0;

  return (
    <div className="transaction-table-wrap">
      <table
        className="transaction-table"
        aria-label="Movimentações financeiras"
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
          {movements.map((movement) => (
            <TransactionRow
              key={movement.id}
              movement={movement}
            />
          ))}

          {showEmptyState && (
            <tr>
              <td colSpan={TABLE_COLUMNS.length}>
                <TransactionEmptyState
                  hasFilters={hasFilters}
                  onClear={onClear}
                />
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <footer className="table-footer">
        <span>
          {loading
            ? "Carregando movimentações..."
            : error
              ? "Dados indisponíveis"
              : `Mostrando ${movements.length} de ${total} movimentações`}
        </span>
      </footer>
    </div>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function TransactionsPage() {
  const session = getSession();

  const companyId = Number(
    session?.idEmpresa
  );

  const validCompany =
    Number.isInteger(companyId) &&
    companyId > 0;

  const loader = useCallback(
    ({ signal }) =>
      validCompany
        ? loadPageData({ signal })
        : Promise.resolve(null),
    [validCompany]
  );

  const {
    data,
    loading,
    error,
    reload,
  } = useApiResource(loader);

  const [filters, setFilters] =
    useState(DEFAULT_FILTERS);

  // Dados derivados

  const categories = useMemo(
    () =>
      validCompany
        ? asArray(data?.categories).filter(
            (item) =>
              belongsToCompany(
                item,
                companyId
              )
          )
        : [],
    [data, companyId, validCompany]
  );

  const centers = useMemo(
    () =>
      validCompany
        ? asArray(data?.centers).filter(
            (item) =>
              belongsToCompany(
                item,
                companyId
              )
          )
        : [],
    [data, companyId, validCompany]
  );

  const movements = useMemo(
    () =>
      validCompany
        ? buildMovements(
            data,
            categories,
            centers,
            companyId
          )
        : [],
    [
      data,
      categories,
      centers,
      companyId,
      validCompany,
    ]
  );

  const filteredMovements = useMemo(
    () => filterMovements(movements, filters),
    [movements, filters]
  );

  const metrics = useMemo(
    () => calculateMetrics(filteredMovements),
    [filteredMovements]
  );

  const hasFilters = Object.keys(
    DEFAULT_FILTERS
  ).some(
    (key) =>
      filters[key] !== DEFAULT_FILTERS[key]
  );

  const invalidPeriod =
    hasInvalidPeriod(filters);

  const pageError = !validCompany
    ? "Empresa não identificada. Faça login novamente."
    : error;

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

  // Renderização

  return (
    <section className="transactions-page">
      <div className="transactions-heading">
        <div>
          <h1>Movimentações</h1>

          <p>
            Gerencie todas as suas entradas e
            saídas financeiras em um só lugar.
          </p>
        </div>

        {validCompany && (
          <Link
            className="primary-action"
            to="/movimentacoes/nova"
          >
            <Plus size={16} />
            Nova Movimentação
          </Link>
        )}
      </div>

      <ApiFeedback
        loading={loading}
        error={pageError}
        onRetry={reload}
      />

      <TransactionSummary
        metrics={metrics}
        loading={loading}
        unavailable={
          Boolean(pageError) || invalidPeriod
        }
        hasFilters={hasFilters}
      />

      <TransactionFilters
        filters={filters}
        categories={categories}
        centers={centers}
        onChange={handleFilterChange}
        onClear={clearFilters}
      />

      {invalidPeriod && (
        <div
          className="finity-form-error"
          role="alert"
        >
          A data inicial não pode ser posterior
          à data final.
        </div>
      )}

      <TransactionTable
        movements={
          pageError || invalidPeriod
            ? []
            : filteredMovements
        }
        total={movements.length}
        loading={loading}
        error={pageError || invalidPeriod}
        hasFilters={hasFilters}
        onClear={clearFilters}
      />
    </section>
  );
}
