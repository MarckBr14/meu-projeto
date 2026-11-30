import {
  useCallback,
  useMemo,
} from "react";

import {
  Link,
  useSearchParams,
} from "react-router-dom";

import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  List,
  ListFilter,
  Plus,
  Search,
  Wallet,
  Eye,
  SearchX,
  RotateCcw,
  Undo2,
  Ban,
} from "lucide-react";

import Skeleton from "../components/ui/Skeleton";
import ApiFeedback from "../components/api/ApiFeedback";

import Select from "../components/ui/Select";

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
import "../styles/movements.css";

// ============================================
// CONFIGURAÇÕES
// ============================================

const DEFAULT_FILTERS = {
  query: "",
  type: "Todos",
  categoryId: "",
  costCenterId: "",
  startDate: "",
  endDate: "",
};

const FILTER_PARAMS = {
  query: "busca",
  type: "tipo",
  categoryId: "categoria",
  costCenterId: "centroCusto",
  startDate: "dataInicial",
  endDate: "dataFinal",
};

const TYPE_OPTIONS = [
  "Todos",
  "Entrada",
  "Saída",
];

const TABLE_COLUMNS = [
  "Movimentação",
  "Categoria",
  "Centro de custo",
  "Valor",
  "Status",
  "Ações",
];

const SKELETON_ROW_COUNT = 6;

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

function getDisplayDescription(value) {
  return (
    String(value ?? "")
      .trim()
      .replace(
        /^(recebimento|pagamento|estorno)\s*:\s*/i,
        ""
      )
      .trim() ||
    "Movimentação sem descrição"
  );
}

function isReversal(movement) {
  return (
    Number(movement.idMovimentacaoOriginal) > 0 ||
    /^estorno\s*:/i.test(
      String(movement.descricao ?? "").trim()
    )
  );
}

// ============================================
// FILTROS DA URL
// ============================================

function getFiltersFromParams(params) {
  const filters = {
    ...DEFAULT_FILTERS,
  };

  for (const [field, param] of Object.entries(
    FILTER_PARAMS
  )) {
    const value = params.get(param);

    if (value !== null) {
      filters[field] = value;
    }
  }

  const type = normalizeText(filters.type);

  filters.type =
    type === "entrada" || type === "receita"
      ? "Entrada"
      : type === "saida" || type === "despesa"
        ? "Saída"
        : "Todos";

  return filters;
}

function countActiveFilters(filters) {
  return Object.keys(DEFAULT_FILTERS).filter(
    (key) =>
      filters[key] !== DEFAULT_FILTERS[key]
  ).length;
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

// ============================================
// NORMALIZAÇÃO DAS MOVIMENTAÇÕES
// ============================================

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

      displayDescription:
        getDisplayDescription(item.descricao),

      reversal: isReversal(item),
    }))
    .sort(
      (first, second) =>
        second.dateKey.localeCompare(
          first.dateKey
        ) ||
        Number(second.id) - Number(first.id)
    );
}

// ============================================
// FILTRAGEM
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
        movement.typeLabel,
        movement.valor,
        formatCurrency(movement.amount),
      ].join(" ")
    );

    return (
      searchableText.includes(query) &&

      (
        filters.type === "Todos" ||
        movement.typeLabel === filters.type
      ) &&

      (
        !filters.categoryId ||
        String(movement.idCategoria) ===
          filters.categoryId
      ) &&

      (
        !filters.costCenterId ||
        String(movement.idCentroCusto) ===
          filters.costCenterId
      ) &&

      (
        !filters.startDate ||
        (
          movement.dateKey &&
          movement.dateKey >= filters.startDate
        )
      ) &&

      (
        !filters.endDate ||
        (
          movement.dateKey &&
          movement.dateKey <= filters.endDate
        )
      )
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

function buildSummaryItems(metrics, hasFilters) {
  return [
    {
      id: "income",
      label: "Total de entradas",
      value: formatCurrency(metrics.income),
      note: `${metrics.incomeCount} entradas`,
      icon: ArrowDownLeft,
      tone: "green",
    },
    {
      id: "expense",
      label: "Total de saídas",
      value: formatCurrency(metrics.expense),
      note: `${metrics.expenseCount} saídas`,
      icon: ArrowUpRight,
      tone: "red",
    },
    {
      id: "balance",
      label: "Saldo do período",
      value: formatCurrency(
        metrics.income - metrics.expense
      ),
      note: "Entradas menos saídas",
      icon: Wallet,
      tone: "purple",
    },
    {
      id: "total",
      label: "Movimentações",
      value: String(metrics.total),

      note: metrics.cancelled
        ? `${metrics.cancelled} canceladas`
        : hasFilters
          ? "Movimentações filtradas"
          : "Movimentações registradas",

      icon: List,
      tone: "blue",
    },
  ];
}

// ============================================
// CABEÇALHO DA PÁGINA
// ============================================

function TransactionsHeading({ canCreate }) {
  return (
    <header className="transactions-heading">
      <div>
        <h1>Movimentações</h1>

        <p>
          Acompanhe e gerencie suas entradas
          e saídas financeiras.
        </p>
      </div>

      {canCreate && (
        <Link
          className="primary-action"
          to="/movimentacoes/nova"
        >
          <Plus
            size={18}
            strokeWidth={1.8}
            aria-hidden="true"
          />

          Nova movimentação
        </Link>
      )}
    </header>
  );
}

// ============================================
// SKELETON DOS INDICADORES
// ============================================

function TransactionMetricSkeleton() {
  return (
    <>
      <div className="transaction-metric-header">
        <Skeleton
          width="55%"
          height={13}
        />

        <Skeleton
          variant="rounded"
          width={42}
          height={42}
        />
      </div>

      <div className="transaction-metric-content">
        <Skeleton
          width="75%"
          height={30}
        />

        <Skeleton
          width="50%"
          height={12}
        />
      </div>
    </>
  );
}

// ============================================
// CARTÃO FINANCEIRO
// ============================================

function TransactionMetricCard({
  item,
  index,
  loading,
  unavailable,
}) {
  const Icon = item.icon;

  return (
    <article
      className={[
        "transaction-metric-card",
        `metric-${item.id}`,
        loading ? "is-loading" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={item.label}
      aria-busy={loading}
    >
      <div
        key={loading ? "loading" : "ready"}
        className={[
          "transaction-metric-inner",
          !loading ? "animate-slide-up" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        style={{
          "--animation-delay": `${index * 70}ms`,
        }}
      >
        {loading ? (
          <TransactionMetricSkeleton />
        ) : (
          <>
            <div className="transaction-metric-header">
              <h2>{item.label}</h2>

              <span
                className={`summary-icon ${item.tone}`}
              >
                <Icon
                  size={22}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </span>
            </div>

            <div className="transaction-metric-content">
              <strong>
                {unavailable ? "—" : item.value}
              </strong>

              <p>
                {unavailable
                  ? "Dados indisponíveis"
                  : item.note}
              </p>
            </div>
          </>
        )}
      </div>
    </article>
  );
}

// ============================================
// RESUMO FINANCEIRO
// ============================================

function TransactionSummary({
  metrics,
  loading,
  unavailable,
  hasFilters,
}) {
  const items = buildSummaryItems(
    metrics,
    hasFilters
  );

  return (
    <section
      className="transaction-summary"
      aria-label="Resumo financeiro"
      aria-busy={loading}
    >
      {items.map((item, index) => (
        <TransactionMetricCard
          key={item.id}
          item={item}
          index={index}
          loading={loading}
          unavailable={unavailable}
        />
      ))}
    </section>
  );
}

// ============================================
// CABEÇALHO DOS FILTROS
// ============================================

function TransactionFiltersHeading({
  activeCount,
  onClear,
}) {
  return (
    <header className="transaction-filters-heading">
      <div className="transaction-filters-title">
        <ListFilter
          size={18}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <h2>Filtros</h2>

        {activeCount > 0 && (
          <span className="transaction-filter-count">
            {activeCount}
          </span>
        )}
      </div>

      <button
        className="clear-filters"
        type="button"
        onClick={onClear}
        disabled={activeCount === 0}
      >
        <RotateCcw
          size={15}
          aria-hidden="true"
        />

        Limpar filtros
      </button>
    </header>
  );
}

// ============================================
// CAMPO DE PESQUISA
// ============================================

function TransactionSearch({
  value,
  onChange,
}) {
  return (
    <label className="transaction-search-field">
      <span>Pesquisar</span>

      <div className="transaction-search">
        <Search
          size={17}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <input
          type="search"
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder="Buscar movimentações..."
        />
      </div>
    </label>
  );
}

// ============================================
// SELECT REUTILIZÁVEL
// ============================================

function TransactionSelect({
  label,
  value,
  options,
  onChange,
  disabled = false,
}) {
  return (
    <Select
      label={label}
      value={value}
      options={options}
      onChange={onChange}
      disabled={disabled}
      className="transaction-filter-select"
    />
  );
}

// ============================================
// CAMPO DE DATA REUTILIZÁVEL
// ============================================

function TransactionDateFilter({
  label,
  value,
  min,
  max,
  invalid,
  onChange,
}) {
  return (
    <label className="period-filter">
      <span>{label}</span>

      <input
        type="date"
        value={value}
        min={min || undefined}
        max={max || undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={
          invalid
            ? "transaction-period-error"
            : undefined
        }
        onChange={(event) =>
          onChange(event.target.value)
        }
      />
    </label>
  );
}

// ============================================
// PAINEL DE FILTROS
// ============================================

function TransactionFilters({
  filters,
  categories,
  centers,
  activeCount,
  loading,
  invalidPeriod,
  onChange,
  onClear,
}) {
  const typeOptions = TYPE_OPTIONS.map(
    (type) => ({
      value: type,
      label: type,
    })
  );

  const categoryOptions = [
    {
      value: "",
      label: "Todas",
    },

    ...categories.map((category) => ({
      value: String(category.id),
      label: category.nome,
    })),
  ];

  const centerOptions = [
    {
      value: "",
      label: "Todos",
    },

    ...centers.map((center) => ({
      value: String(center.id),
      label: center.nome,
    })),
  ];

  return (
    <section
      className="transaction-filters-panel"
      aria-label="Filtros de movimentações"
    >
      <TransactionFiltersHeading
        activeCount={activeCount}
        onClear={onClear}
      />

      <div className="transaction-filters">
        <TransactionSearch
          value={filters.query}
          onChange={(value) =>
            onChange("query", value)
          }
        />

        <TransactionSelect
          label="Tipo"
          value={filters.type}
          options={typeOptions}
          onChange={(value) =>
            onChange("type", value)
          }
        />

        <TransactionSelect
          label="Categoria"
          value={filters.categoryId}
          options={categoryOptions}
          disabled={loading}
          onChange={(value) =>
            onChange("categoryId", value)
          }
        />

        <TransactionSelect
          label="Centro de custo"
          value={filters.costCenterId}
          options={centerOptions}
          disabled={loading}
          onChange={(value) =>
            onChange("costCenterId", value)
          }
        />

        <TransactionDateFilter
          label="Data inicial"
          value={filters.startDate}
          max={filters.endDate}
          invalid={invalidPeriod}
          onChange={(value) =>
            onChange("startDate", value)
          }
        />

        <TransactionDateFilter
          label="Data final"
          value={filters.endDate}
          min={filters.startDate}
          invalid={invalidPeriod}
          onChange={(value) =>
            onChange("endDate", value)
          }
        />
      </div>

      {invalidPeriod && (
        <div
          id="transaction-period-error"
          className="finity-form-error"
          role="alert"
        >
          A data inicial não pode ser
          posterior à data final.
        </div>
      )}
    </section>
  );
}

// ============================================
// APRESENTAÇÃO DA MOVIMENTAÇÃO
// ============================================

function getMovementPresentation(movement) {
  const isIncome =
    movement.typeLabel === "Entrada";

  const isExpense =
    movement.typeLabel === "Saída";

  const typeIcon = isIncome
    ? ArrowDownLeft
    : isExpense
      ? ArrowUpRight
      : ArrowLeftRight;

  const typeVariant = isIncome
    ? "income"
    : isExpense
      ? "expense"
      : "neutral";

  return {
    icon: movement.cancelada
      ? Ban
      : movement.reversal
        ? Undo2
        : typeIcon,

    variant: movement.cancelada
      ? "cancelled"
      : typeVariant,

    prefix: isIncome
      ? "+"
      : isExpense
        ? "−"
        : "",

    status: movement.cancelada
      ? "Cancelada"
      : "Concluída",

    statusVariant: movement.cancelada
      ? "cancelled"
      : "completed",
  };
}

// ============================================
// IDENTIFICAÇÃO DA MOVIMENTAÇÃO
// ============================================

function MovementDescription({
  movement,
  presentation,
}) {
  const Icon = presentation.icon;

  return (
    <div className="movement-description">
      <span
        className={
          `movement-icon ${presentation.variant}`
        }
      >
        <Icon
          size={19}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </span>

      <div className="movement-information">
        <Link
          className="movement-name"
          to={`/movimentacoes/${movement.id}`}
          title={movement.descricao}
        >
          {movement.displayDescription}
        </Link>

        <div className="movement-meta">
          <span>
            {formatDate(
              movement.dataMovimentacao
            )}
          </span>

          <span aria-hidden="true">·</span>

          <span>{movement.typeLabel}</span>

          {movement.reversal && (
            <span className="movement-reversal">
              Estorno
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================
// VALOR FINANCEIRO
// ============================================

function MovementAmount({
  movement,
  presentation,
}) {
  return (
    <strong
      className={
        `movement-amount ${presentation.variant}`
      }
    >
      {presentation.prefix}{" "}
      {formatCurrency(movement.amount)}
    </strong>
  );
}

// ============================================
// STATUS DA MOVIMENTAÇÃO
// ============================================

function MovementStatus({ presentation }) {
  return (
    <span
      className={
        `movement-status ${presentation.statusVariant}`
      }
    >
      <span
        className="movement-status-indicator"
        aria-hidden="true"
      />

      {presentation.status}
    </span>
  );
}

// ============================================
// LINHA DA TABELA
// ============================================

function TransactionRow({
  movement,
  index,
}) {
  const presentation =
    getMovementPresentation(movement);

  return (
    <tr
      className={[
        "movement-row",
        "animate-fade-in",
        movement.cancelada
          ? "movement-row-cancelled"
          : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        "--animation-delay":
          `${Math.min(index, 9) * 35}ms`,
      }}
    >
      <td>
        <MovementDescription
          movement={movement}
          presentation={presentation}
        />
      </td>

      <td>
        <span className="table-category">
          <i aria-hidden="true" />

          <span title={movement.categoryName}>
            {movement.categoryName}
          </span>
        </span>
      </td>

      <td>
        <span
          className="movement-cost-center"
          title={movement.centerName}
        >
          {movement.centerName}
        </span>
      </td>

      <td>
        <MovementAmount
          movement={movement}
          presentation={presentation}
        />
      </td>

      <td>
        <MovementStatus
          presentation={presentation}
        />
      </td>

      <td className="movement-action-cell">
        <Link
          className="finity-icon-button movement-action"
          to={`/movimentacoes/${movement.id}`}
          title="Visualizar detalhes"
          aria-label={
            `Visualizar ${movement.displayDescription}`
          }
        >
          <Eye
            size={17}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </Link>
      </td>
    </tr>
  );
}

// ============================================
// SKELETON DA TABELA
// ============================================

function TransactionSkeletonRow({ index }) {
  const widths = [
    "85%",
    "70%",
    "90%",
    "65%",
    "80%",
    "75%",
  ];

  return (
    <tr
      className="movement-skeleton-row"
      aria-hidden="true"
    >
      <td>
        <div className="movement-description">
          <Skeleton
            variant="rounded"
            width={40}
            height={40}
          />

          <div className="movement-information">
            <Skeleton
              width={widths[index]}
              height={13}
            />

            <Skeleton
              width="50%"
              height={10}
            />
          </div>
        </div>
      </td>

      <td>
        <Skeleton
          width="75%"
          height={12}
        />
      </td>

      <td>
        <Skeleton
          width="70%"
          height={12}
        />
      </td>

      <td>
        <Skeleton
          width="80%"
          height={14}
        />
      </td>

      <td>
        <Skeleton
          variant="rounded"
          width={85}
          height={24}
          className="movement-status-skeleton"
        />
      </td>

      <td className="movement-action-cell">
        <Skeleton
          variant="rounded"
          width={32}
          height={32}
          className="movement-action-skeleton"
        />
      </td>
    </tr>
  );
}

// ============================================
// ESTADO VAZIO
// ============================================

function TransactionEmptyState({
  hasFilters,
  onClear,
}) {
  const Icon = hasFilters
    ? SearchX
    : ArrowLeftRight;

  return (
    <div className="finity-empty-state animate-fade-in">
      <div className="finity-empty-icon">
        <Icon
          size={28}
          strokeWidth={1.6}
          aria-hidden="true"
        />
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
          className="finity-btn finity-btn-secondary"
          onClick={onClear}
        >
          <RotateCcw
            size={16}
            aria-hidden="true"
          />

          Limpar filtros
        </button>
      ) : (
        <Link
          className="finity-btn finity-btn-primary"
          to="/movimentacoes/nova"
        >
          <Plus
            size={16}
            aria-hidden="true"
          />

          Nova movimentação
        </Link>
      )}
    </div>
  );
}

// ============================================
// CABEÇALHO DA TABELA
// ============================================

function TransactionsTableHeading({
  count,
  loading,
  unavailable,
}) {
  return (
    <header className="movement-table-heading">
      <div>
        <h2>Histórico de movimentações</h2>

        <p aria-live="polite">
          {loading
            ? "Carregando movimentações..."
            : unavailable
              ? "Dados indisponíveis"
              : count === 1
                ? "1 movimentação encontrada"
                : `${count} movimentações encontradas`}
        </p>
      </div>

      <span
        className="movement-table-heading-icon"
        aria-hidden="true"
      >
        <List
          size={20}
          strokeWidth={1.8}
        />
      </span>
    </header>
  );
}

// ============================================
// ESTRUTURA DA TABELA
// ============================================

function TransactionTableLayout({
  children,
  loading,
}) {
  return (
    <div className="movement-table-scroll">
      <table
        className="transaction-table movement-table"
        aria-label="Movimentações financeiras"
        aria-busy={loading}
      >
        <thead>
          <tr>
            {TABLE_COLUMNS.map((column) => (
              <th
                key={column}
                scope="col"
                className={
                  column === "Ações"
                    ? "movement-action-cell"
                    : undefined
                }
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

// ============================================
// TABELA PRINCIPAL
// ============================================

function TransactionTable({
  movements,
  total,
  loading,
  unavailable,
  hasFilters,
  onClear,
}) {
  return (
    <section
      className="transaction-table-wrap movement-table-panel"
      aria-label="Histórico de movimentações"
      aria-busy={loading}
    >
      <TransactionsTableHeading
        count={movements.length}
        loading={loading}
        unavailable={unavailable}
      />

      {loading ? (
        <TransactionTableLayout loading>
          {Array.from(
            { length: SKELETON_ROW_COUNT },
            (_, index) => (
              <TransactionSkeletonRow
                key={index}
                index={index}
              />
            )
          )}
        </TransactionTableLayout>
      ) : unavailable ? (
        <div className="movement-table-unavailable">
          Não foi possível exibir as movimentações.
          Verifique as informações acima.
        </div>
      ) : movements.length === 0 ? (
        <TransactionEmptyState
          hasFilters={hasFilters}
          onClear={onClear}
        />
      ) : (
        <TransactionTableLayout loading={false}>
          {movements.map((movement, index) => (
            <TransactionRow
              key={movement.id}
              movement={movement}
              index={index}
            />
          ))}
        </TransactionTableLayout>
      )}

      <footer className="table-footer movement-table-footer">
        {loading ? (
          <Skeleton
            width={210}
            height={12}
          />
        ) : unavailable ? (
          <span>Dados indisponíveis</span>
        ) : (
          <span>
            Exibindo {movements.length} de{" "}
            {total} movimentações
          </span>
        )}
      </footer>
    </section>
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

  // Filtros sincronizados com a URL.

  const [searchParams, setSearchParams] =
    useSearchParams();

  const filters = useMemo(
    () => getFiltersFromParams(searchParams),
    [searchParams]
  );

  // Carregamento dos dados.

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

  // Categorias da empresa.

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

  // Centros de custo da empresa.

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

  // Movimentações normalizadas.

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

  // Aplicação dos filtros.

  const filteredMovements = useMemo(
    () => filterMovements(movements, filters),
    [movements, filters]
  );

  // Indicadores financeiros.

  const metrics = useMemo(
    () => calculateMetrics(filteredMovements),
    [filteredMovements]
  );

  const activeCount =
    countActiveFilters(filters);

  const hasFilters = activeCount > 0;

  const invalidPeriod =
    hasInvalidPeriod(filters);

  const pageError = !validCompany
    ? "Empresa não identificada. Faça login novamente."
    : error;

  const unavailable =
    Boolean(pageError) || invalidPeriod;

  const isLoading =
    validCompany && loading;

  // ==========================================
  // AÇÕES
  // ==========================================

  function handleFilterChange(field, value) {
    const param = FILTER_PARAMS[field];

    if (!param) return;

    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);

        if (value === DEFAULT_FILTERS[field]) {
          next.delete(param);
        } else {
          next.set(
            param,
            field === "type"
              ? normalizeText(value)
              : value
          );
        }

        return next;
      },
      {
        replace: true,
      }
    );
  }

  function clearFilters() {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);

        Object.values(FILTER_PARAMS).forEach(
          (param) => next.delete(param)
        );

        return next;
      },
      {
        replace: true,
      }
    );
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="transactions-page movements-page">
      <TransactionsHeading
        canCreate={validCompany}
      />

      {pageError && (
        <ApiFeedback
          loading={false}
          error={pageError}
          onRetry={validCompany ? reload : undefined}
        />
      )}

      <TransactionSummary
        metrics={metrics}
        loading={isLoading}
        unavailable={unavailable}
        hasFilters={hasFilters}
      />

      <TransactionFilters
        filters={filters}
        categories={categories}
        centers={centers}
        activeCount={activeCount}
        loading={isLoading}
        invalidPeriod={invalidPeriod}
        onChange={handleFilterChange}
        onClear={clearFilters}
      />

      <TransactionTable
        movements={
          unavailable
            ? []
            : filteredMovements
        }
        total={movements.length}
        loading={isLoading}
        unavailable={unavailable}
        hasFilters={hasFilters}
        onClear={clearFilters}
      />
    </section>
  );
}