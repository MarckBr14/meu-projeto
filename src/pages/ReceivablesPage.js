
import {
  useCallback,
  useMemo,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  Wallet,
  CheckCircle2,
  CalendarClock,
  Clock3,
  Plus,
  Search,
  SearchX,
  Eye,
  RotateCcw,
  ArrowDownLeft,
  SlidersHorizontal,
  CalendarDays,
  AlertCircle,
  Ban,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import Select from "../components/ui/Select";
import Skeleton from "../components/ui/Skeleton";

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
import "../styles/receivables.css";

// ============================================
// CONFIGURAÇÕES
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
  { value: "", label: "Todos os status" },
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
  "Recebível",
  "Vencimento",
  "Recebimento",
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

  return Number.isFinite(amount) &&
    amount >= 0
    ? amount
    : null;
}

function formatOptionalCurrency(value) {
  const amount = getOptionalAmount(value);

  return amount === null
    ? "—"
    : formatCurrency(amount);
}

function pluralize(count, singular, plural) {
  return `${count} ${
    count === 1 ? singular : plural
  }`;
}

// ============================================
// DATAS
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
    date.toISOString().slice(0, 10) !== dateKey
  ) {
    return "";
  }

  return dateKey;
}

function formatOptionalDate(value) {
  return getDateKey(value)
    ? formatDate(value)
    : "—";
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
// SITUAÇÃO FINANCEIRA
// ============================================

function createStatus(
  label,
  className,
  group
) {
  return {
    label,
    className,
    group,
  };
}

function getReceivableStatus(
  account,
  pendingBalance,
  daysUntilDue
) {
  const state = normalizeText(
    account.situacao
  );

  if (
    account.cancelada ||
    state === "cancelada"
  ) {
    return createStatus(
      "Cancelada",
      "cancelled",
      "Cancelada"
    );
  }

  if (
    state === "recebida" ||
    state === "quitada"
  ) {
    return createStatus(
      "Recebida",
      "received",
      "Recebida"
    );
  }

  if (state === "parcial") {
    return createStatus(
      "Parcial",
      "partial",
      "Parcial"
    );
  }

  if (state === "vencida") {
    return createStatus(
      "Vencida",
      "overdue",
      "Vencida"
    );
  }

  if (
    pendingBalance === null ||
    pendingBalance === 0
  ) {
    return createStatus(
      account.situacao ||
        (pendingBalance === 0
          ? "Sem saldo"
          : "Não apurado"),
      "unknown",
      "NaoApurado"
    );
  }

  if (
    state === "pendente" ||
    state === "a vencer"
  ) {
    if (
      daysUntilDue !== null &&
      daysUntilDue < 0
    ) {
      return createStatus(
        "Vencida",
        "overdue",
        "Vencida"
      );
    }

    if (daysUntilDue === 0) {
      return createStatus(
        "Vence hoje",
        "pending",
        "VenceHoje"
      );
    }

    if (
      daysUntilDue !== null &&
      daysUntilDue > 0
    ) {
      return createStatus(
        "A vencer",
        "pending",
        "AVencer"
      );
    }

    return createStatus(
      "Pendente",
      "pending",
      "Pendente"
    );
  }

  return createStatus(
    account.situacao || "Não apurado",
    "unknown",
    "NaoApurado"
  );
}

function isClosedAccount(item) {
  return (
    item.status.group === "Recebida" ||
    item.status.group === "Cancelada"
  );
}

function isOverdueAccount(item) {
  return (
    !isClosedAccount(item) &&
    item.pendingBalance > 0 &&
    item.daysUntilDue !== null &&
    item.daysUntilDue < 0
  );
}

// ============================================
// PROGRESSO DO RECEBIMENTO
// ============================================

function getReceiptProgress(item) {
  const original = item.originalAmount;
  const received = item.receivedAmount;

  if (
    original === null ||
    received === null ||
    original <= 0 ||
    received > original
  ) {
    return null;
  }

  const originalCents = Math.round(
    original * 100
  );

  const receivedCents = Math.round(
    received * 100
  );

  if (
    !Number.isSafeInteger(originalCents) ||
    !Number.isSafeInteger(receivedCents) ||
    originalCents <= 0
  ) {
    return null;
  }

  return Math.min(
    100,
    Math.max(
      0,
      (receivedCents / originalCents) * 100
    )
  );
}

function getProgressLabel(progress) {
  if (progress === null) {
    return "Progresso indisponível";
  }

  if (progress === 100) {
    return "100% recebido";
  }

  if (progress > 0 && progress < 1) {
    return "Menos de 1% recebido";
  }

  return `${Math.floor(progress)}% recebido`;
}

function getDueDescription(item) {
  if (item.status.group === "Cancelada") {
    return "Conta cancelada";
  }

  if (item.status.group === "Recebida") {
    return "Recebimento concluído";
  }

  const days = item.daysUntilDue;

  if (days === null) {
    return "Vencimento não informado";
  }

  if (days < 0) {
    const overdueDays = Math.abs(days);

    return `Vencida há ${pluralize(
      overdueDays,
      "dia",
      "dias"
    )}`;
  }

  if (days === 0) {
    return "Vence hoje";
  }

  if (days === 1) {
    return "Vence amanhã";
  }

  return `Faltam ${days} dias`;
}

// ============================================
// CARREGAMENTO E NORMALIZAÇÃO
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
        status,

        dueDateKey: getDateKey(
          item.dataVencimento
        ),
      };
    })
    .sort((a, b) => {
      const aClosed = isClosedAccount(a);
      const bClosed = isClosedAccount(b);

      if (aClosed !== bClosed) {
        return Number(aClosed) -
          Number(bClosed);
      }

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
// FILTROS
// ============================================

function filterReceivables(items, filters) {
  if (hasInvalidPeriod(filters)) {
    return [];
  }

  const query = normalizeText(
    filters.query
  );

  return items.filter((item) => {
    const searchableText = normalizeText([
      item.descricao,
      item.categoryName,
      item.status.label,
      item.status.group,
      item.situacao,
      getDueDescription(item),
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
        filters.status === "Vencida" &&
        isOverdueAccount(item)
      ) ||
      (
        filters.status === "Pendente" &&
        !isClosedAccount(item) &&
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
  if (
    items.some(
      (item) => item[field] === null
    )
  ) {
    return null;
  }

  let cents = 0;

  for (const item of items) {
    const amount = Math.round(
      item[field] * 100
    );

    if (!Number.isSafeInteger(amount)) {
      return null;
    }

    cents += amount;

    if (!Number.isSafeInteger(cents)) {
      return null;
    }
  }

  return cents / 100;
}

function calculateMetrics(items) {
  const activeAccounts = items.filter(
    (item) =>
      item.status.group !== "Cancelada"
  );

  const openAccounts =
    activeAccounts.filter(
      (item) => !isClosedAccount(item)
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
// CABEÇALHO
// ============================================

function ReceivablesHeading({
  canCreate,
}) {
  return (
    <header className="receivables-heading animate-fade-in">
      <div className="receivables-heading-content">
        <span className="receivables-eyebrow">
          <ArrowDownLeft size={14} />

          Gestão de receitas
        </span>

        <h1>Contas a receber</h1>

        <p>
          Acompanhe suas receitas,
          organize seus recebimentos e
          mantenha o controle financeiro.
        </p>
      </div>

      {canCreate && (
        <Link
          className="finity-btn finity-btn-primary receivables-create-button"
          to={`${RECEIVABLES_ROUTE}/nova`}
        >
          <Plus size={18} />

          Nova conta a receber
        </Link>
      )}
    </header>
  );
}

// ============================================
// CARD DE INDICADOR
// ============================================

function SummaryCard({
  icon: Icon,
  variant,
  label,
  value,
  description,
  loading,
  unavailable,
  index,
}) {
  return (
    <article
      className={`receivable-metric-card ${variant} animate-slide-up`}
      style={{
        "--animation-delay": `${index * 70}ms`,
      }}
    >
      <div className="receivable-metric-header">
        <h2>{label}</h2>

        <div className="receivable-metric-icon">
          <Icon size={21} />
        </div>
      </div>

      {loading ? (
        <div className="receivable-metric-skeleton">
          <Skeleton
            width="150px"
            height="28px"
          />

          <Skeleton
            width="120px"
            height="12px"
          />
        </div>
      ) : (
        <div className="receivable-metric-content animate-fade-in">
          <strong>
            {unavailable
              ? "—"
              : formatOptionalCurrency(value)}
          </strong>

          <p>
            {unavailable || value === null
              ? "Dados indisponíveis"
              : description}
          </p>
        </div>
      )}
    </article>
  );
}

// ============================================
// INDICADORES
// ============================================

function ReceivablesSummary({
  metrics,
  loading,
  unavailable,
}) {
  const cards = [
    {
      icon: Wallet,
      variant: "primary",
      label: "Total a receber",
      value: metrics.totalPending,
      description: pluralize(
        metrics.openCount,
        "conta em aberto",
        "contas em aberto"
      ),
    },
    {
      icon: CheckCircle2,
      variant: "received",
      label: "Total recebido",
      value: metrics.totalReceived,
      description: pluralize(
        metrics.receivedCount,
        "conta com recebimento",
        "contas com recebimentos"
      ),
    },
    {
      icon: CalendarClock,
      variant: "overdue",
      label: "Total vencido",
      value: metrics.totalOverdue,
      description: pluralize(
        metrics.overdueCount,
        "conta em atraso",
        "contas em atraso"
      ),
    },
    {
      icon: Clock3,
      variant: "upcoming",
      label: "Próximos 7 dias",
      value: metrics.totalUpcoming,
      description: pluralize(
        metrics.upcomingCount,
        "próximo recebimento",
        "próximos recebimentos"
      ),
    },
  ];

  return (
    <section
      className="receivables-summary"
      aria-label="Indicadores de recebimentos"
      aria-busy={loading}
    >
      {cards.map((card, index) => (
        <SummaryCard
          key={card.variant}
          {...card}
          index={index}
          loading={loading}
          unavailable={unavailable}
        />
      ))}
    </section>
  );
}

// ============================================
// CAMPO DE DATA
// ============================================

function DateFilter({
  label,
  value,
  min,
  max,
  onChange,
  invalid = false,
}) {
  return (
    <label className="receivables-date-field">
      <span>{label}</span>

      <input
        type="date"
        value={value}
        min={min}
        max={max}
        aria-invalid={invalid}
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

function ReceivablesFilters({
  filters,
  categories,
  count,
  loading,
  unavailable,
  hasFilters,
  invalidPeriod,
  onChange,
  onClear,
}) {
  const categoryOptions = [
    {
      value: "",
      label: "Todas as categorias",
    },

    ...categories.map((category) => ({
      value: String(category.id),
      label: category.nome,
    })),
  ];

  return (
    <section className="receivables-filter-panel animate-slide-up">
      <header className="receivables-filter-heading">
        <div>
          <SlidersHorizontal size={17} />

          <h2>Filtros</h2>
        </div>

        <span>
          {loading
            ? "Carregando..."
            : unavailable
              ? "Dados indisponíveis"
              : pluralize(
                  count,
                  "conta encontrada",
                  "contas encontradas"
                )}
        </span>
      </header>

      <div className="receivables-filter-grid">
        <label className="receivables-search-field">
          <span>Pesquisar</span>

          <div className="receivables-search-control">
            <Search size={17} />

            <input
              type="search"
              placeholder="Descrição, categoria ou valor..."
              value={filters.query}
              onChange={(event) =>
                onChange(
                  "query",
                  event.target.value
                )
              }
            />
          </div>
        </label>

        <Select
          label="Status"
          value={filters.status}
          options={STATUS_OPTIONS}
          onChange={(value) =>
            onChange("status", value)
          }
        />

        <Select
          label="Categoria"
          value={filters.categoryId}
          options={categoryOptions}
          disabled={loading}
          onChange={(value) =>
            onChange("categoryId", value)
          }
        />

        <DateFilter
          label="Vencimento inicial"
          value={filters.startDate}
          max={filters.endDate || undefined}
          invalid={invalidPeriod}
          onChange={(value) =>
            onChange("startDate", value)
          }
        />

        <DateFilter
          label="Vencimento final"
          value={filters.endDate}
          min={filters.startDate || undefined}
          invalid={invalidPeriod}
          onChange={(value) =>
            onChange("endDate", value)
          }
        />

        <button
          type="button"
          className="receivables-clear-button"
          disabled={!hasFilters}
          onClick={onClear}
        >
          <RotateCcw size={15} />

          Limpar filtros
        </button>
      </div>

      {invalidPeriod && (
        <div
          className="receivables-filter-error"
          role="alert"
        >
          <AlertCircle size={16} />

          A data final não pode ser
          anterior à data inicial.
        </div>
      )}
    </section>
  );
}

// ============================================
// IDENTIFICAÇÃO DO RECEBÍVEL
// ============================================

function ReceivableIdentity({ item }) {
  const cancelled =
    item.status.group === "Cancelada";

  const Icon = cancelled
    ? Ban
    : ArrowDownLeft;

  return (
    <div className="receivable-identity">
      <div
        className={`receivable-identity-icon ${
          cancelled ? "cancelled" : ""
        }`}
      >
        <Icon size={21} />
      </div>

      <div className="receivable-identity-content">
        <Link
          className="receivable-description-link"
          to={`${RECEIVABLES_ROUTE}/${item.id}`}
          title={item.descricao}
        >
          {item.descricao ||
            "Sem descrição"}
        </Link>

        <span className="receivable-category">
          {item.categoryName}
        </span>

        <small>
          Emissão:{" "}
          {formatOptionalDate(
            item.dataEmissao
          )}
        </small>
      </div>
    </div>
  );
}

// ============================================
// VENCIMENTO
// ============================================

function ReceivableDueDate({ item }) {
  const overdue =
    isOverdueAccount(item);

  return (
    <div
      className={`receivable-due-date ${
        overdue ? "overdue" : ""
      }`}
    >
      <strong>
        <CalendarDays size={14} />

        {formatOptionalDate(
          item.dataVencimento
        )}
      </strong>

      <small>
        {getDueDescription(item)}
      </small>
    </div>
  );
}

// ============================================
// PROGRESSO FINANCEIRO
// ============================================

function ReceivableProgress({ item }) {
  const progress =
    getReceiptProgress(item);

  const cancelled =
    item.status.group === "Cancelada";

  const overdue =
    isOverdueAccount(item);

  const variant = cancelled
    ? "cancelled"
    : overdue
      ? "overdue"
      : progress === 100
        ? "completed"
        : progress > 0
          ? "partial"
          : "pending";

  return (
    <div
      className={`receivable-progress ${variant}`}
    >
      <div className="receivable-progress-header">
        <strong>
          {formatOptionalCurrency(
            item.pendingBalance
          )}
        </strong>

        <span>
          Saldo pendente
        </span>
      </div>

      {progress !== null && (
        <div
          className="receivable-progress-track"
          role="progressbar"
          aria-label={`Progresso de recebimento de ${
            item.descricao || "conta"
          }`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          aria-valuetext={
            getProgressLabel(progress)
          }
        >
          <div
            className="receivable-progress-fill"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>
      )}

      <div className="receivable-progress-details">
        <span>
          {getProgressLabel(progress)}
        </span>

        <span>
          Original:{" "}
          {formatOptionalCurrency(
            item.originalAmount
          )}
        </span>
      </div>

      <small className="receivable-received-value">
        Recebido:{" "}
        {formatOptionalCurrency(
          item.receivedAmount
        )}
      </small>
    </div>
  );
}

// ============================================
// STATUS
// ============================================

function ReceivableStatus({ item }) {
  return (
    <span
      className={`receivable-status ${item.status.className}`}
    >
      <span
        className="receivable-status-dot"
        aria-hidden="true"
      />

      {item.status.label}
    </span>
  );
}

// ============================================
// LINHA DA TABELA
// ============================================

function ReceivableRow({
  item,
  index,
}) {
  const cancelled =
    item.status.group === "Cancelada";

  return (
    <tr
      className={`receivable-table-row animate-fade-in ${
        cancelled ? "is-cancelled" : ""
      }`}
      style={{
        "--animation-delay": `${
          Math.min(index, 7) * 45
        }ms`,
      }}
    >
      <td>
        <ReceivableIdentity item={item} />
      </td>

      <td>
        <ReceivableDueDate item={item} />
      </td>

      <td>
        <ReceivableProgress item={item} />
      </td>

      <td>
        <ReceivableStatus item={item} />
      </td>

      <td>
        <Link
          className="receivable-details-button"
          to={`${RECEIVABLES_ROUTE}/${item.id}`}
          title="Visualizar detalhes"
          aria-label={`Visualizar conta ${
            item.descricao || item.id
          }`}
        >
          <Eye size={18} />
        </Link>
      </td>
    </tr>
  );
}

// ============================================
// SKELETON DA TABELA
// ============================================

function ReceivableSkeletonRow() {
  return (
    <tr
      className="receivable-skeleton-row"
      aria-hidden="true"
    >
      <td>
        <div className="receivable-identity">
          <Skeleton
            variant="rounded"
            width="42px"
            height="42px"
          />

          <div className="receivable-skeleton-content">
            <Skeleton
              width="170px"
              height="14px"
            />

            <Skeleton
              width="100px"
              height="11px"
            />

            <Skeleton
              width="120px"
              height="10px"
            />
          </div>
        </div>
      </td>

      <td>
        <div className="receivable-skeleton-content">
          <Skeleton
            width="100px"
            height="14px"
          />

          <Skeleton
            width="85px"
            height="11px"
          />
        </div>
      </td>

      <td>
        <div className="receivable-skeleton-content">
          <Skeleton
            width="100px"
            height="18px"
          />

          <Skeleton
            width="100%"
            height="6px"
          />

          <Skeleton
            width="140px"
            height="11px"
          />
        </div>
      </td>

      <td>
        <Skeleton
          variant="rounded"
          width="80px"
          height="26px"
        />
      </td>

      <td>
        <Skeleton
          variant="rounded"
          width="36px"
          height="36px"
        />
      </td>
    </tr>
  );
}

// ============================================
// ESTADO VAZIO
// ============================================

function ReceivablesEmptyState({
  hasFilters,
  invalidPeriod,
  onClear,
}) {
  return (
    <div className="finity-empty-state receivables-empty">
      <div className="finity-empty-icon">
        <SearchX size={28} />
      </div>

      <h3>
        {invalidPeriod
          ? "Período inválido"
          : hasFilters
            ? "Nenhuma conta encontrada"
            : "Nenhuma conta a receber"}
      </h3>

      <p>
        {invalidPeriod
          ? "Corrija as datas para consultar seus recebíveis."
          : hasFilters
            ? "Nenhuma conta corresponde aos filtros selecionados."
            : "Cadastre sua primeira conta a receber e comece a acompanhar suas receitas."}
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
          <Plus size={16} />

          Cadastrar conta
        </Link>
      )}
    </div>
  );
}

// ============================================
// TABELA DE RECEBÍVEIS
// ============================================

function ReceivablesTable({
  items,
  totalItems,
  loading,
  error,
  hasFilters,
  invalidPeriod,
  onClear,
  onRetry,
}) {
  const showRows =
    !loading && !error;

  return (
    <section
      className="receivables-table-panel animate-slide-up"
      aria-label="Contas a receber cadastradas"
      aria-busy={loading}
    >
      <header className="receivables-table-heading">
        <div>
          <h2>Seus recebíveis</h2>

          <p>
            Acompanhe o progresso de
            cada recebimento.
          </p>
        </div>

        {!loading && !error && (
          <span className="receivables-table-count">
            {pluralize(
              items.length,
              "registro",
              "registros"
            )}
          </span>
        )}
      </header>

      <div className="receivables-table-scroll">
        <table className="receivables-table">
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
            {loading &&
              Array.from(
                { length: 5 },
                (_, index) => (
                  <ReceivableSkeletonRow
                    key={index}
                  />
                )
              )}

            {showRows &&
              items.map((item, index) => (
                <ReceivableRow
                  key={item.id}
                  item={item}
                  index={index}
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
                      invalidPeriod={
                        invalidPeriod
                      }
                      onClear={onClear}
                    />
                  </td>
                </tr>
              )}

            {!loading && error && (
              <tr>
                <td
                  colSpan={
                    TABLE_COLUMNS.length
                  }
                >
                  <div
                    className="finity-empty-state"
                    role="alert"
                  >
                    <div className="finity-empty-icon">
                      <AlertCircle size={28} />
                    </div>

                    <h3>
                      Não foi possível
                      carregar as contas
                    </h3>

                    <p>
                      Tente consultar
                      seus recebíveis
                      novamente.
                    </p>

                    <button
                      type="button"
                      className="finity-btn finity-btn-secondary"
                      onClick={onRetry}
                    >
                      <RotateCcw size={15} />

                      Tentar novamente
                    </button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <footer className="receivables-table-footer">
        <span>
          {loading
            ? "Carregando contas..."
            : error
              ? "Dados indisponíveis"
              : `Mostrando ${items.length} de ${totalItems} contas a receber`}
        </span>
      </footer>
    </section>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function ReceivablesPage() {
  const session = getSession();

  const companyId = Number(
    session?.idEmpresa
  );

  const validCompany =
    Boolean(session?.token) &&
    isValidId(companyId);

  const [filters, setFilters] =
    useState(DEFAULT_FILTERS);

  // Carregamento dos dados

  const loader = useCallback(
    ({ signal }) => {
      if (
        !validCompany ||
        !isValidId(companyId)
      ) {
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

  // Categorias da empresa

  const categories = useMemo(
    () =>
      validCompany
        ? asArray(data?.categories)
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
            )
        : [],
    [data, companyId, validCompany]
  );

  // Contas normalizadas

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

  // Contas filtradas

  const filteredItems = useMemo(
    () =>
      filterReceivables(
        items,
        filters
      ),
    [items, filters]
  );

  // Indicadores gerais da empresa

  const metrics = useMemo(
    () => calculateMetrics(items),
    [items]
  );

  // Estados da interface

  const pageError =
    !validCompany
      ? "Sua sessão não foi identificada. Faça login novamente."
      : error;

  const invalidPeriod =
    hasInvalidPeriod(filters);

  const hasFilters =
    Object.values(filters).some(Boolean);

  // Eventos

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

  return (
    <section className="transactions-page receivables-page">
      <ReceivablesHeading
        canCreate={validCompany}
      />

      {pageError && !loading && (
        <ApiFeedback
          loading={false}
          error={pageError}
          onRetry={reload}
        />
      )}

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
        count={filteredItems.length}
        loading={loading}
        unavailable={Boolean(pageError)}
        hasFilters={hasFilters}
        invalidPeriod={invalidPeriod}
        onChange={handleFilterChange}
        onClear={handleClearFilters}
      />

      <ReceivablesTable
        items={filteredItems}
        totalItems={items.length}
        loading={loading}
        error={pageError}
        hasFilters={hasFilters}
        invalidPeriod={invalidPeriod}
        onClear={handleClearFilters}
        onRetry={reload}
      />
    </section>
  );
}
