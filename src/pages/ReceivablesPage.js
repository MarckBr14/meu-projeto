import {
  useCallback,
  useMemo,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  CalendarClock,
  Clock3,
  Wallet,
  CheckCircle2,
  Plus,
  Search,
  SearchX,
  Eye,
  RotateCcw,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";

import {
  asArray,
  formatCurrency,
  formatDate,
} from "../utils/finance";

import "../styles/transactions.css";
import "../styles/ui.css";

// ============================================
// CONSTANTES
// ============================================

const RECEIVABLES_ROUTE = "/contas-a-receber";

const DEFAULT_FILTERS = {
  query: "",
  status: "",
  categoryId: "",
  startDate: "",
  endDate: "",
};

const STATUS_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "Pendente", label: "Pendente" },
  { value: "Parcial", label: "Parcial" },
  { value: "Recebida", label: "Recebida" },
  { value: "Vencida", label: "Vencida" },
  { value: "VenceHoje", label: "Vence hoje" },
  { value: "AVencer", label: "A vencer" },
  { value: "Cancelada", label: "Cancelada" },
  { value: "NaoApurado", label: "Não apurado" },
];

const TABLE_COLUMNS = [
  "Data de emissão",
  "Vencimento",
  "Descrição",
  "Categoria",
  "Valor original",
  "Total recebido",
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

function isValidId(value) {
  return (
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= 2147483647
  );
}

function belongsToCompany(item, companyId) {
  return Number(item?.idEmpresa) === companyId;
}

function getOptionalAmount(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const amount = Number(value);

  return (
    Number.isFinite(amount) &&
    amount >= 0
  )
    ? amount
    : null;
}

function formatOptionalCurrency(value) {
  return value === null ||
    value === undefined
    ? "—"
    : formatCurrency(value);
}

// ============================================
// FUNÇÕES DE DATA
// ============================================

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

function getDateKey(value) {
  if (!value) {
    return "";
  }

  const dateKey =
    String(value).match(
      /^\d{4}-\d{2}-\d{2}/
    )?.[0] || "";

  if (!dateKey) {
    return "";
  }

  const date = new Date(
    `${dateKey}T00:00:00Z`
  );

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !==
      dateKey
  ) {
    return "";
  }

  return dateKey;
}

function getDaysUntilDue(value) {
  const dueDate = getDateKey(value);

  if (!dueDate) {
    return null;
  }

  const due = Date.parse(
    `${dueDate}T00:00:00Z`
  );

  const today = Date.parse(
    `${getTodayKey()}T00:00:00Z`
  );

  return Math.round(
    (due - today) / 86400000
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
// STATUS DA CONTA
// ============================================

function getReceivableStatus(
  account,
  pendingBalance,
  daysUntilDue
) {
  const state = normalizeText(
    account.situacao
  );

  // Conta cancelada tem prioridade.

  if (
    account.cancelada ||
    state === "cancelada"
  ) {
    return {
      label: "Cancelada",
      className: "cancelled",
      group: "Cancelada",
    };
  }

  // Contas totalmente recebidas.

  if (
    state === "recebida" ||
    state === "quitada"
  ) {
    return {
      label: "Recebida",
      className: "received",
      group: "Recebida",
    };
  }

  // Preserva a situação parcial
  // informada pelo backend.

  if (state === "parcial") {
    return {
      label: "Parcial",
      className: "pending",
      group: "Parcial",
    };
  }

  if (state === "vencida") {
    return {
      label: "Vencida",
      className: "overdue",
      group: "Vencida",
    };
  }

  // Não presume um saldo financeiro
  // quando a API não o disponibiliza.

  if (pendingBalance === null) {
    return {
      label:
        account.situacao ||
        "Não apurado",

      className: "unknown",
      group: "NaoApurado",
    };
  }

  if (pendingBalance === 0) {
    return {
      label:
        account.situacao ||
        "Sem saldo",

      className: "unknown",
      group: "NaoApurado",
    };
  }

  // Complementa o status pendente
  // com informações de vencimento.

  if (
    state === "pendente" ||
    state === "a vencer"
  ) {
    if (daysUntilDue !== null) {
      if (daysUntilDue < 0) {
        return {
          label: "Vencida",
          className: "overdue",
          group: "Vencida",
        };
      }

      if (daysUntilDue === 0) {
        return {
          label: "Vence hoje",
          className: "pending",
          group: "VenceHoje",
        };
      }

      if (daysUntilDue === 1) {
        return {
          label: "Vence amanhã",
          className: "pending",
          group: "AVencer",
        };
      }

      return {
        label: `Faltam ${daysUntilDue} dias`,
        className: "pending",
        group: "AVencer",
      };
    }

    return {
      label: "Pendente",
      className: "pending",
      group: "Pendente",
    };
  }

  return {
    label:
      account.situacao ||
      "Não apurado",

    className: "unknown",
    group: "NaoApurado",
  };
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadPageData({ signal }) {
  const [items, categories] =
    await Promise.all([
      finityApi.receivables({ signal }),
      finityApi.categories({ signal }),
    ]);

  return {
    items,
    categories,
  };
}

// ============================================
// PREPARAÇÃO DAS CONTAS
// ============================================

function buildReceivables(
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
    .filter(
      (item) =>
        belongsToCompany(item, companyId) &&
        isValidId(Number(item.id))
    )

    .map((item) => {
      const originalAmount =
        getOptionalAmount(
          item.valorOriginal
        );

      const receivedAmount =
        getOptionalAmount(
          item.totalRecebido
        );

      const pendingBalance =
        getOptionalAmount(
          item.saldoPendente
        );

      const daysUntilDue =
        getDaysUntilDue(
          item.dataVencimento
        );

      const status =
        getReceivableStatus(
          item,
          pendingBalance,
          daysUntilDue
        );

      return {
        ...item,

        categoryName:
          categoryMap.get(
            String(item.idCategoria)
          ) || "Não informada",

        originalAmount,

        receivedAmount,

        pendingBalance,

        daysUntilDue,

        dueDateKey:
          getDateKey(
            item.dataVencimento
          ),

        status,
      };
    })

    .sort((a, b) => {
      const aClosed =
        a.status.group === "Recebida" ||
        a.status.group === "Cancelada";

      const bClosed =
        b.status.group === "Recebida" ||
        b.status.group === "Cancelada";

      // Contas abertas primeiro.

      if (aClosed !== bClosed) {
        return Number(aClosed) -
          Number(bClosed);
      }

      // Vencimentos mais próximos primeiro.

      const aDays =
        a.daysUntilDue ??
        Number.MAX_SAFE_INTEGER;

      const bDays =
        b.daysUntilDue ??
        Number.MAX_SAFE_INTEGER;

      if (aDays !== bDays) {
        return aDays - bDays;
      }

      return Number(b.id) - Number(a.id);
    });
}

// ============================================
// FILTRAGEM
// ============================================

function filterReceivables(
  items,
  filters
) {
  if (hasInvalidPeriod(filters)) {
    return [];
  }

  const query = normalizeText(
    filters.query
  );

  return items.filter((item) => {
    const searchableText =
      normalizeText([
        item.descricao,
        item.categoryName,
        item.status.label,
        item.status.group,
        item.situacao,
        item.originalAmount,
        item.receivedAmount,
        item.pendingBalance,

        formatOptionalCurrency(
          item.originalAmount
        ),

        formatOptionalCurrency(
          item.receivedAmount
        ),

        formatOptionalCurrency(
          item.pendingBalance
        ),
      ].join(" "));

    const matchesQuery =
      !query ||
      searchableText.includes(query);

    const matchesStatus =
      !filters.status ||
      item.status.group === filters.status ||
      (
        filters.status === "Pendente" &&
        normalizeText(item.situacao) ===
          "pendente"
      );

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

function sumFinancialField(items, field) {
  // Não transforma dados indisponíveis
  // em valores financeiros iguais a zero.

  if (
    items.some(
      (item) => item[field] === null
    )
  ) {
    return null;
  }

  const cents = items.reduce(
    (total, item) =>
      total +
      Math.round(item[field] * 100),
    0
  );

  return Number.isSafeInteger(cents)
    ? cents / 100
    : null;
}

function calculateMetrics(items) {
  const activeAccounts = items.filter(
    (item) =>
      item.status.group !== "Cancelada"
  );

  const openAccounts =
    activeAccounts.filter(
      (item) =>
        item.status.group !== "Recebida"
    );

  const confirmedOpenAccounts =
    openAccounts.filter(
      (item) =>
        item.pendingBalance !== null &&
        item.pendingBalance > 0
    );

  const receivedAccounts =
    activeAccounts.filter(
      (item) =>
        item.receivedAmount !== null &&
        item.receivedAmount > 0
    );

  const overdueAccounts =
    openAccounts.filter(
      (item) =>
        item.daysUntilDue !== null &&
        item.daysUntilDue < 0
    );

  const upcomingAccounts =
    openAccounts.filter(
      (item) =>
        item.daysUntilDue !== null &&
        item.daysUntilDue >= 0 &&
        item.daysUntilDue <= 7
    );

  return {
    totalPending: sumFinancialField(
      openAccounts,
      "pendingBalance"
    ),

    totalReceived: sumFinancialField(
      activeAccounts,
      "receivedAmount"
    ),

    totalOverdue: sumFinancialField(
      overdueAccounts,
      "pendingBalance"
    ),

    totalUpcoming: sumFinancialField(
      upcomingAccounts,
      "pendingBalance"
    ),

    openCount:
      confirmedOpenAccounts.length,

    receivedCount:
      receivedAccounts.length,

    overdueCount:
      overdueAccounts.filter(
        (item) => item.pendingBalance > 0
      ).length,

    upcomingCount:
      upcomingAccounts.filter(
        (item) => item.pendingBalance > 0
      ).length,
  };
}

// ============================================
// COMPONENTE: CABEÇALHO
// ============================================

function ReceivablesHeading() {
  return (
    <div className="transactions-heading">
      <div>
        <h1>Contas a Receber</h1>

        <p>
          Acompanhe os valores que você
          tem a receber e gerencie
          seus recebimentos.
        </p>
      </div>

      <Link
        className="primary-action"
        to={`${RECEIVABLES_ROUTE}/nova`}
      >
        <Plus size={16} />

        Nova Conta a Receber
      </Link>
    </div>
  );
}

// ============================================
// COMPONENTE: CARD DE INDICADOR
// ============================================

function SummaryCard({
  icon: Icon,
  color,
  label,
  value,
  description,
  loading,
  unavailable,
}) {
  return (
    <article>
      <span
        className={`summary-icon ${color}`}
      >
        <Icon size={19} />
      </span>

      <div>
        <small>{label}</small>

        <strong>
          {loading
            ? "..."
            : unavailable
              ? "—"
              : formatOptionalCurrency(
                  value
                )}
        </strong>

        <p>
          {loading
            ? "Carregando informações..."
            : unavailable || value === null
              ? "Dados indisponíveis"
              : description}
        </p>
      </div>
    </article>
  );
}

// ============================================
// COMPONENTE: INDICADORES
// ============================================

function ReceivablesSummary({
  metrics,
  loading,
  unavailable,
}) {
  return (
    <div className="transaction-summary">
      <SummaryCard
        icon={Wallet}
        color="purple"
        label="Total a Receber"
        value={metrics.totalPending}
        description={
          `${metrics.openCount} contas em aberto`
        }
        loading={loading}
        unavailable={unavailable}
      />

      <SummaryCard
        icon={CheckCircle2}
        color="green"
        label="Total Recebido"
        value={metrics.totalReceived}
        description={
          `${metrics.receivedCount} contas com recebimentos`
        }
        loading={loading}
        unavailable={unavailable}
      />

      <SummaryCard
        icon={CalendarClock}
        color="red"
        label="Valores Vencidos"
        value={metrics.totalOverdue}
        description={
          `${metrics.overdueCount} contas em atraso`
        }
        loading={loading}
        unavailable={unavailable}
      />

      <SummaryCard
        icon={Clock3}
        color="yellow"
        label="Vencem em até 7 dias"
        value={metrics.totalUpcoming}
        description={
          `${metrics.upcomingCount} próximos recebimentos`
        }
        loading={loading}
        unavailable={unavailable}
      />
    </div>
  );
}

// ============================================
// COMPONENTE: FILTROS
// ============================================

function ReceivablesFilters({
  filters,
  categories,
  onChange,
  onClear,
}) {
  return (
    <div className="transaction-filters receivables-filters">

      {/* PESQUISA */}

      <label className="transaction-search">
        <Search size={16} />

        <input
          type="search"
          aria-label="Pesquisar contas a receber"
          placeholder="Buscar descrição, categoria ou valor..."
          value={filters.query}
          onChange={(event) =>
            onChange(
              "query",
              event.target.value
            )
          }
        />
      </label>

      {/* STATUS */}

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
        </select>
      </label>

      {/* CATEGORIA */}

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

      {/* VENCIMENTO INICIAL */}

      <label>
        Vencimento inicial

        <input
          type="date"
          value={filters.startDate}
          onChange={(event) =>
            onChange(
              "startDate",
              event.target.value
            )
          }
        />
      </label>

      {/* VENCIMENTO FINAL */}

      <label>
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

      {/* LIMPAR FILTROS */}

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

function ReceivablesEmptyState({
  hasFilters,
  onClear,
}) {
  return (
    <div className="finity-empty-state">
      <div className="finity-empty-icon">
        <SearchX size={28} />
      </div>

      <h3>
        Nenhuma conta encontrada
      </h3>

      <p>
        {hasFilters
          ? "Nenhuma conta corresponde aos filtros selecionados."
          : "Você ainda não possui contas a receber cadastradas."}
      </p>

      {hasFilters ? (
        <button
          type="button"
          className="finity-btn finity-btn-secondary"
          onClick={onClear}
        >
          <RotateCcw size={15} />

          Limpar filtros
        </button>
      ) : (
        <Link
          className="finity-btn finity-btn-primary"
          to={`${RECEIVABLES_ROUTE}/nova`}
        >
          <Plus size={15} />

          Cadastrar conta
        </Link>
      )}
    </div>
  );
}

// ============================================
// COMPONENTE: LINHA DA TABELA
// ============================================

function ReceivableRow({ item }) {
  const overdue =
    item.daysUntilDue !== null &&
    item.daysUntilDue < 0 &&
    item.pendingBalance > 0 &&
    item.status.group !== "Cancelada" &&
    item.status.group !== "Recebida";

  return (
    <tr>
      {/* DATA DE EMISSÃO */}

      <td>
        {formatDate(
          item.dataEmissao
        )}
      </td>

      {/* VENCIMENTO */}

      <td
        className={
          overdue
            ? "type-expense"
            : ""
        }
      >
        {formatDate(
          item.dataVencimento
        )}
      </td>

      {/* DESCRIÇÃO */}

      <td>
        <strong className="receivable-description">
          {item.descricao ||
            "Sem descrição"}
        </strong>
      </td>

      {/* CATEGORIA */}

      <td>
        <span className="table-category">
          <i />

          {item.categoryName}
        </span>
      </td>

      {/* VALOR ORIGINAL */}

      <td className="receivable-amount">
        {formatOptionalCurrency(
          item.originalAmount
        )}
      </td>

      {/* TOTAL RECEBIDO */}

      <td className="receivable-amount type-income">
        {formatOptionalCurrency(
          item.receivedAmount
        )}
      </td>

      {/* SALDO PENDENTE */}

      <td className="receivable-amount">
        <strong>
          {formatOptionalCurrency(
            item.pendingBalance
          )}
        </strong>
      </td>

      {/* STATUS */}

      <td>
        <span
          className={`table-status ${item.status.className}`}
        >
          {item.status.label}
        </span>
      </td>

      {/* AÇÕES */}

      <td>
        <Link
          className="finity-icon-button"
          to={`${RECEIVABLES_ROUTE}/${item.id}`}
          title="Visualizar detalhes"
          aria-label={
            `Visualizar conta ${item.descricao}`
          }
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

function ReceivablesTable({
  items,
  totalItems,
  loading,
  error,
  hasFilters,
  onClear,
}) {
  const showRows =
    !loading && !error;

  return (
    <div className="transaction-table-wrap">
      <table className="transaction-table">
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
          {showRows &&
            items.map((item) => (
              <ReceivableRow
                key={item.id}
                item={item}
              />
            ))}

          {showRows &&
            items.length === 0 && (
              <tr>
                <td
                  colSpan={
                    TABLE_COLUMNS.length
                  }
                >
                  <ReceivablesEmptyState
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
            ? "Carregando contas..."
            : error
              ? "Não foi possível carregar as contas."
              : `Mostrando ${items.length} de ${totalItems} contas a receber`}
        </span>
      </footer>
    </div>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function ReceivablesPage() {
  // ==========================================
  // SESSÃO
  // ==========================================

  const session = getSession();

  const companyId = Number(
    session?.idEmpresa
  );

  const validCompany =
    Boolean(session?.token) &&
    isValidId(companyId);

  // ==========================================
  // ESTADOS
  // ==========================================

  const [filters, setFilters] =
    useState(DEFAULT_FILTERS);

  // ==========================================
  // CARREGAMENTO
  // ==========================================

  const loader = useCallback(
    ({ signal }) => {
      if (!validCompany) {
        throw new Error(
          "Sua sessão não foi identificada. Faça login novamente."
        );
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
  // CATEGORIAS DA EMPRESA
  // ==========================================

  const categories = useMemo(
    () =>
      asArray(data?.categories)
        .filter(
          (category) =>
            belongsToCompany(
              category,
              companyId
            ) &&
            normalizeText(
              category.tipo
            ) === "receita"
        )

        .sort((a, b) =>
          String(a.nome || "")
            .localeCompare(
              String(b.nome || ""),
              "pt-BR"
            )
        ),
    [data, companyId]
  );

  // ==========================================
  // CONTAS A RECEBER
  // ==========================================

  const items = useMemo(
    () =>
      validCompany
        ? buildReceivables(
            data?.items,
            categories,
            companyId
          )
        : [],
    [
      data,
      categories,
      companyId,
      validCompany,
    ]
  );

  // ==========================================
  // CONTAS FILTRADAS
  // ==========================================

  const filteredItems = useMemo(
    () =>
      filterReceivables(
        items,
        filters
      ),
    [items, filters]
  );

  // ==========================================
  // INDICADORES
  // ==========================================

  const metrics = useMemo(
    () => calculateMetrics(items),
    [items]
  );

  // ==========================================
  // CONTROLE DA INTERFACE
  // ==========================================

  const pageError =
    !validCompany
      ? "Sua sessão não foi identificada. Faça login novamente."
      : error;

  const invalidPeriod =
    hasInvalidPeriod(filters);

  const hasFilters =
    Object.values(filters).some(Boolean);

  // ==========================================
  // EVENTOS
  // ==========================================

  function handleFilterChange(
    field,
    value
  ) {
    setFilters((previous) => ({
      ...previous,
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
    <section className="transactions-page receivables-page">
      <ReceivablesHeading />

      <ApiFeedback
        loading={loading}
        error={pageError}
        onRetry={reload}
      />

      <ReceivablesSummary
        metrics={metrics}
        loading={loading}
        unavailable={
          Boolean(pageError) ||
          !data
        }
      />

      <ReceivablesFilters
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
          A data final não pode ser
          anterior à data inicial.
        </div>
      )}

      <ReceivablesTable
        items={filteredItems}
        totalItems={items.length}
        loading={loading}
        error={pageError}
        hasFilters={hasFilters}
        onClear={handleClearFilters}
      />
    </section>
  );
}