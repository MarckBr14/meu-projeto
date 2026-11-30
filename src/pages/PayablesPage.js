
import {
  useCallback,
  useMemo,
  useState,
} from "react";

import {
  CalendarDays,
  CalendarClock,
  Clock3,
  FileText,
  Plus,
  Search,
  SearchX,
  Eye,
  RotateCcw,
  Wallet,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";

import {
  asArray,
  formatCurrency,
  formatDate,
  toAmount,
} from "../utils/finance";

import "../styles/transactions.css";
import "../styles/ui.css";

import { Link } from "react-router-dom";

// ============================================
// CONSTANTES
// ============================================

const DEFAULT_FILTERS = {
  query: "",
  status: "",
  categoryId: "",
  startDate: "",
  endDate: "",
};

const STATUS_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "Vencida", label: "Vencida" },
  { value: "Vence hoje", label: "Vence hoje" },
  { value: "A vencer", label: "A vencer" },
  { value: "Parcial", label: "Parcial" },
  { value: "Paga", label: "Paga" },
  { value: "Cancelada", label: "Cancelada" },
  { value: "Pendente", label: "Pendente" },
];

const TABLE_COLUMNS = [
  "Data de emissão",
  "Vencimento",
  "Descrição",
  "Categoria",
  "Valor original",
  "Saldo pendente",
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
  return Number(item?.idEmpresa) === companyId;
}

function getDateKey(value) {
  if (!value) return "";

  const match = String(value).match(
    /^\d{4}-\d{2}-\d{2}/
  );

  return match?.[0] || "";
}

function getTodayKey() {
  const today = new Date();

  const year = today.getFullYear();

  const month = String(
    today.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    today.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDaysUntilDue(value) {
  const dateKey = getDateKey(value);

  if (!dateKey) return null;

  const dueDate = Date.parse(
    `${dateKey}T00:00:00Z`
  );

  const today = Date.parse(
    `${getTodayKey()}T00:00:00Z`
  );

  if (
    !Number.isFinite(dueDate) ||
    !Number.isFinite(today)
  ) {
    return null;
  }

  return Math.round(
    (dueDate - today) / 86400000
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
// SALDO PENDENTE
// ============================================

function getPendingBalance(item) {
  if (item.cancelada) return null;

  const value =
    item.saldoPendente ??
    item.saldoAberto;

  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const amount = Number(value);

  return Number.isFinite(amount) && amount >= 0
    ? amount
    : null;
}

// ============================================
// STATUS DA CONTA
// ============================================

function getPayableStatus(item, daysUntilDue) {
  if (item.cancelada) {
    return {
      label: "Cancelada",
      className: "cancelled",
      group: "Cancelada",
    };
  }

  const state = normalizeText(
    item.situacao ?? item.statusConta
  );

  if (state === "cancelada") {
    return {
      label: "Cancelada",
      className: "cancelled",
      group: "Cancelada",
    };
  }

  const balance = getPendingBalance(item);

  if (
    state === "paga" ||
    state === "quitada" ||
    balance === 0
  ) {
    return {
      label: "Paga",
      className: "complete",
      group: "Paga",
    };
  }

  /*
   * Sem informações de pagamento,
   * não podemos afirmar que a conta
   * está efetivamente vencida ou em aberto.
   */

  const hasPaymentInformation =
    balance !== null ||
    [
      "pendente",
      "parcial",
      "vencida",
      "a vencer",
    ].includes(state);

  if (!hasPaymentInformation) {
    return {
      label: "Não apurado",
      className: "unknown",
      group: "NaoApurado",
    };
  }

  if (
    state === "vencida" ||
    (
      daysUntilDue !== null &&
      daysUntilDue < 0
    )
  ) {
    return {
      label: "Vencida",
      className: "overdue",
      group: "Vencida",
    };
  }

  if (state === "parcial") {
    return {
      label: "Parcial",
      className: "pending",
      group: "Parcial",
    };
  }

  if (daysUntilDue === 0) {
    return {
      label: "Vence hoje",
      className: "pending",
      group: "Vence hoje",
    };
  }

  if (daysUntilDue === 1) {
    return {
      label: "Vence amanhã",
      className: "pending",
      group: "A vencer",
    };
  }

  if (
    daysUntilDue !== null &&
    daysUntilDue > 1
  ) {
    return {
      label: `Faltam ${daysUntilDue} dias`,
      className: "pending",
      group: "A vencer",
    };
  }

  return {
    label: "Pendente",
    className: "pending",
    group: "Pendente",
  };
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadPageData({ signal }) {
  const [items, categories] =
    await Promise.all([
      finityApi.payables({ signal }),
      finityApi.categories({ signal }),
    ]);

  return {
    items,
    categories,
  };
}

// ============================================
// PREPARAÇÃO DOS DADOS
// ============================================

function buildPayables(
  items,
  categories,
  companyId
) {
  const categoryMap = new Map(
    categories.map((category) => [
      String(category.id),
      category.nome,
    ])
  );

  return asArray(items)
    .filter((item) =>
      belongsToCompany(item, companyId)
    )
    .map((item) => {
      const daysUntilDue = getDaysUntilDue(
        item.dataVencimento
      );

      const status = getPayableStatus(
        item,
        daysUntilDue
      );

      return {
        ...item,

        originalAmount: toAmount(
          item.valorOriginal
        ),

        pendingBalance:
          getPendingBalance(item),

        categoryName:
          categoryMap.get(
            String(item.idCategoria)
          ) || "Não informada",

        dueDateKey: getDateKey(
          item.dataVencimento
        ),

        daysUntilDue,

        status,
      };
    })
    .sort((a, b) => {
      const aClosed = [
        "Paga",
        "Cancelada",
      ].includes(a.status.group);

      const bClosed = [
        "Paga",
        "Cancelada",
      ].includes(b.status.group);

      if (aClosed !== bClosed) {
        return aClosed ? 1 : -1;
      }

      return (
        (
          a.daysUntilDue ??
          Number.MAX_SAFE_INTEGER
        ) -
        (
          b.daysUntilDue ??
          Number.MAX_SAFE_INTEGER
        )
      );
    });
}

// ============================================
// FILTROS
// ============================================

function filterPayables(items, filters) {
  if (hasInvalidPeriod(filters)) {
    return [];
  }

  const query = normalizeText(
    filters.query
  );

  return items.filter((item) => {
    const searchableText = normalizeText(
      [
        item.descricao,
        item.categoryName,
        item.originalAmount,
        formatCurrency(item.originalAmount),
        item.status.label,
      ].join(" ")
    );

    const matchesQuery =
      !query ||
      searchableText.includes(query);

    const matchesStatus =
      !filters.status ||
      item.status.group === filters.status;

    const matchesCategory =
      !filters.categoryId ||
      String(item.idCategoria) ===
        filters.categoryId;

    const matchesStartDate =
      !filters.startDate ||
      (
        item.dueDateKey &&
        item.dueDateKey >= filters.startDate
      );

    const matchesEndDate =
      !filters.endDate ||
      (
        item.dueDateKey &&
        item.dueDateKey <= filters.endDate
      );

    return (
      matchesQuery &&
      matchesStatus &&
      matchesCategory &&
      matchesStartDate &&
      matchesEndDate
    );
  });
}

// ============================================
// INDICADORES FINANCEIROS
// ============================================

function calculateMetrics(items) {
  const metrics = {
    totalOriginal: 0,
    totalAccounts: 0,

    pastDueOriginal: 0,
    pastDueCount: 0,

    nextSevenDays: 0,
    nextSevenDaysCount: 0,

    futureAmount: 0,
    futureCount: 0,
  };

  items.forEach((item) => {
    if (item.status.group === "Cancelada") {
      return;
    }

    const amount = item.originalAmount;

    metrics.totalOriginal += amount;
    metrics.totalAccounts += 1;

    const days = item.daysUntilDue;

    if (days === null) return;

    if (days < 0) {
      metrics.pastDueOriginal += amount;
      metrics.pastDueCount += 1;
    } else if (days <= 7) {
      metrics.nextSevenDays += amount;
      metrics.nextSevenDaysCount += 1;
    } else {
      metrics.futureAmount += amount;
      metrics.futureCount += 1;
    }
  });

  return metrics;
}

// ============================================
// COMPONENTE: CABEÇALHO
// ============================================

function PayablesHeading() {
  return (
    <div className="transactions-heading">
      <div>
        <h1>Contas a Pagar</h1>

        <p>
          Gerencie os compromissos financeiros
          e acompanhe seus vencimentos.
        </p>
      </div>

      <Link
        className="primary-action"
        to="/contas-a-pagar/nova"
      >
        <Plus size={16} />
        Nova Conta a Pagar
      </Link>
    </div>
  );
}

// ============================================
// COMPONENTE: INDICADORES
// ============================================

function PayablesSummary({
  metrics,
  loading,
  unavailable,
}) {
  const cards = [
    {
      title: "Total cadastrado",
      value: metrics.totalOriginal,
      description:
        `${metrics.totalAccounts} contas não canceladas`,
      icon: Wallet,
      color: "purple",
    },
    {
      title: "Vencimentos passados",
      value: metrics.pastDueOriginal,
      description:
        `${metrics.pastDueCount} contas cadastradas`,
      icon: CalendarClock,
      color: "red",
    },
    {
      title: "Vencem em até 7 dias",
      value: metrics.nextSevenDays,
      description:
        `${metrics.nextSevenDaysCount} contas cadastradas`,
      icon: Clock3,
      color: "yellow",
    },
    {
      title: "Vencem após 7 dias",
      value: metrics.futureAmount,
      description:
        `${metrics.futureCount} contas cadastradas`,
      icon: CalendarDays,
      color: "green",
    },
  ];

  return (
    <div className="transaction-summary">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <article key={card.title}>
            <span
              className={`summary-icon ${card.color}`}
            >
              <Icon size={20} />
            </span>

            <div>
              <small>{card.title}</small>

              <strong>
                {loading
                  ? "..."
                  : unavailable
                    ? "—"
                    : formatCurrency(card.value)}
              </strong>

              <p>
                {loading || unavailable
                  ? "Valores originais"
                  : card.description}
              </p>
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

function PayablesFilters({
  filters,
  categories,
  onChange,
  onClear,
}) {
  return (
    <div className="transaction-filters payables-filters">
      <label className="transaction-search">
        <Search size={16} />

        <input
          type="search"
          aria-label="Buscar contas a pagar"
          value={filters.query}
          placeholder="Buscar por descrição, categoria ou valor..."
          onChange={(event) =>
            onChange(
              "query",
              event.target.value
            )
          }
        />
      </label>

      <label>
        Status

        <select
          value={filters.status}
          onChange={(event) =>
            onChange(
              "status",
              event.target.value
            )
          }
        >
          {STATUS_OPTIONS.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}

          <option value="NaoApurado">
            Não apurado
          </option>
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
          <option value="">
            Todas
          </option>

          {categories.map((category) => (
            <option
              key={category.id}
              value={category.id}
            >
              {category.nome}
            </option>
          ))}
        </select>
      </label>

      <label className="period-filter">
        Vencimento inicial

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
        Vencimento final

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
        Limpar filtros
      </button>
    </div>
  );
}

// ============================================
// COMPONENTE: ESTADO VAZIO
// ============================================

function PayablesEmptyState({
  hasFilters,
  onClear,
}) {
  const Icon = hasFilters
    ? SearchX
    : FileText;

  return (
    <div className="finity-empty-state">
      <div className="finity-empty-icon">
        <Icon size={28} />
      </div>

      <h3>
        {hasFilters
          ? "Nenhum resultado encontrado"
          : "Nenhuma conta a pagar cadastrada"}
      </h3>

      <p>
        {hasFilters
          ? "Altere os filtros para encontrar outras contas."
          : "Suas contas a pagar serão exibidas aqui."}
      </p>

      {hasFilters && (
        <button
          className="finity-btn finity-btn-primary"
          type="button"
          onClick={onClear}
        >
          <RotateCcw size={15} />
          Limpar filtros
        </button>
      )}
    </div>
  );
}

// ============================================
// COMPONENTE: LINHA DA TABELA
// ============================================

function PayableRow({ item }) {
  const isOverdue =
    item.status.group === "Vencida";

  return (
    <tr>
      <td>
        {formatDate(item.dataEmissao)}
      </td>

      <td
        className={
          isOverdue ? "type-expense" : ""
        }
      >
        {formatDate(item.dataVencimento)}
      </td>

      <td>
        <strong className="payable-description">
          {item.descricao || "Sem descrição"}
        </strong>
      </td>

      <td>
        <span className="table-category">
          <i />
          {item.categoryName}
        </span>
      </td>

      <td>
        {formatCurrency(item.originalAmount)}
      </td>

      <td>
        {item.pendingBalance === null
          ? "—"
          : formatCurrency(
              item.pendingBalance
            )}
      </td>

      <td>
        <span
          className={`table-status ${item.status.className}`}
        >
          {item.status.label}
        </span>
      </td>

      <td>
        <Link
          className="finity-icon-button"
          to={`/contas-a-pagar/${item.id}`}
          title="Visualizar detalhes"
          aria-label={`Visualizar detalhes da conta ${item.id}`}
        >
          <Eye size={16} />
        </Link>
      </td>
    </tr>
  );
}

// ============================================
// COMPONENTE: TABELA
// ============================================

function PayablesTable({
  items,
  total,
  loading,
  error,
  hasFilters,
  onClear,
}) {
  return (
    <div className="transaction-table-wrap">
      <table
        className="transaction-table"
        aria-label="Contas a pagar"
        aria-busy={loading}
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
          {!loading &&
            !error &&
            items.map((item) => (
              <PayableRow
                key={item.id}
                item={item}
              />
            ))}

          {!loading &&
            !error &&
            items.length === 0 && (
              <tr>
                <td
                  className="empty-results"
                  colSpan={TABLE_COLUMNS.length}
                >
                  <PayablesEmptyState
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
            ? "Carregando contas a pagar..."
            : error
              ? "Dados indisponíveis"
              : `Mostrando ${items.length} de ${total} contas a pagar`}
        </span>
      </footer>
    </div>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function PayablesPage() {
  const session = getSession();

  const companyId = Number(
    session?.idEmpresa
  );

  const validCompany =
    Number.isSafeInteger(companyId) &&
    companyId > 0;

  // ==========================================
  // ESTADOS
  // ==========================================

  const [filters, setFilters] = useState({
    ...DEFAULT_FILTERS,
  });

  // ==========================================
  // CARREGAMENTO
  // ==========================================

  const loader = useCallback(
    ({ signal }) => {
      if (!validCompany) {
        return Promise.resolve(null);
      }

      return loadPageData({ signal });
    },
    [validCompany, companyId]
  );

  const {
    data,
    loading,
    error,
    reload,
  } = useApiResource(loader);

  // ==========================================
  // CATEGORIAS
  // ==========================================

  const categories = useMemo(() => {
    if (!validCompany) return [];

    return asArray(data?.categories)
      .filter(
        (item) =>
          belongsToCompany(
            item,
            companyId
          ) &&
          normalizeText(item.tipo) ===
            "despesa"
      )
      .sort((a, b) =>
        String(a.nome ?? "").localeCompare(
          String(b.nome ?? ""),
          "pt-BR"
        )
      );
  }, [
    data,
    companyId,
    validCompany,
  ]);

  // ==========================================
  // CONTAS A PAGAR
  // ==========================================

  const items = useMemo(() => {
    if (!validCompany) return [];

    return buildPayables(
      data?.items,
      categories,
      companyId
    );
  }, [
    data,
    categories,
    companyId,
    validCompany,
  ]);

  const filteredItems = useMemo(
    () => filterPayables(items, filters),
    [items, filters]
  );

  const metrics = useMemo(
    () => calculateMetrics(filteredItems),
    [filteredItems]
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
    ? "Sua sessão não foi identificada. Faça login novamente."
    : error;

  const hasUnknownStatus = items.some(
    (item) =>
      item.status.group === "NaoApurado"
  );

  // ==========================================
  // EVENTOS
  // ==========================================

  function handleFilterChange(field, value) {
    setFilters((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function handleClearFilters() {
    setFilters({
      ...DEFAULT_FILTERS,
    });
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="transactions-page payables-page">
      <PayablesHeading />

      <ApiFeedback
        loading={loading}
        error={pageError}
        onRetry={reload}
      />

      <PayablesSummary
        metrics={metrics}
        loading={loading}
        unavailable={
          Boolean(pageError) ||
          invalidPeriod
        }
      />

      {!loading &&
        !pageError &&
        hasUnknownStatus && (
          <div
            className="payables-notice"
            role="status"
          >
            <FileText size={16} />

            <span>
              Os indicadores apresentam os
              valores originais cadastrados.
              O saldo pendente e a situação
              dos pagamentos serão exibidos
              quando estiverem disponíveis.
            </span>
          </div>
        )}

      <PayablesFilters
        filters={filters}
        categories={categories}
        onChange={handleFilterChange}
        onClear={handleClearFilters}
      />

      {invalidPeriod && (
        <div
          className="finity-form-error"
          role="alert"
        >
          A data inicial não pode ser
          posterior à data final.
        </div>
      )}

      <PayablesTable
        items={filteredItems}
        total={items.length}
        loading={loading}
        error={pageError || invalidPeriod}
        hasFilters={hasFilters}
        onClear={handleClearFilters}
      />
    </section>
  );
}
