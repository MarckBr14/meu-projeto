import { useCallback, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";

import {
  CalendarClock,
  Clock3,
  FileText,
  Plus,
  Search,
  SearchX,
  Eye,
  RotateCcw,
  Wallet,
  CheckCircle2,
  Receipt,
  AlertCircle,
  SlidersHorizontal,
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
import "../styles/payables.css";

// ============================================
// CONFIGURAÇÕES
// ============================================

const PAYABLES_ROUTE = "/contas-a-pagar";

const FILTER_PARAMS = {
  query: "busca",
  status: "status",
  categoryId: "categoria",
  startDate: "dataInicial",
  endDate: "dataFinal",
};

const STATUS_OPTIONS = [
  { value: "", label: "Todos os status" },
  { value: "Vencida", label: "Vencida" },
  { value: "Vence hoje", label: "Vence hoje" },
  { value: "A vencer", label: "A vencer" },
  { value: "Parcial", label: "Parcial" },
  { value: "Paga", label: "Paga" },
  { value: "Cancelada", label: "Cancelada" },
  { value: "Pendente", label: "Pendente" },
  { value: "NaoApurado", label: "Não apurado" },
];

const TABLE_COLUMNS = [
  "Compromisso",
  "Vencimento",
  "Pagamento",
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

function getDateKey(value) {
  if (!value) return "";

  const dateKey = String(value).match(
    /^\d{4}-\d{2}-\d{2}/
  )?.[0];

  if (!dateKey) return "";

  const date = new Date(`${dateKey}T00:00:00Z`);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().slice(0, 10) === dateKey
    ? dateKey
    : "";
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
    `${getTodayKey()}T00:00:00:00Z`
      .replace("T00:00:00:00Z", "T00:00:00Z")
  );

  return Math.round(
    (dueDate - today) / 86400000
  );
}

function formatCount(count, singular, plural) {
  return `${count} ${
    count === 1 ? singular : plural
  }`;
}

// ============================================
// VALORES FINANCEIROS
// ============================================

function toCents(value) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    typeof value === "boolean"
  ) {
    return null;
  }

  const amount = Number(value);

  if (
    !Number.isFinite(amount) ||
    amount < 0
  ) {
    return null;
  }

  const cents = Math.round(amount * 100);

  return Number.isSafeInteger(cents)
    ? cents
    : null;
}

function formatCents(cents) {
  return cents === null
    ? "—"
    : formatCurrency(cents / 100);
}

function getFinancialValues(item) {
  const original = toCents(
    item.valorOriginal
  );

  let pending = toCents(
    item.saldoPendente ?? item.saldoAberto
  );

  let paid = toCents(item.totalPago);

  const state = normalizeText(
    item.situacao ?? item.statusConta
  );

  const cancelled =
    Boolean(item.cancelada) ||
    state === "cancelada";

  if (cancelled) {
    return {
      original,
      pending: null,
      paid: null,
      progress: null,
      cancelled: true,
    };
  }

  // Utiliza os valores disponíveis para
  // completar informações financeiras ausentes.

  if (
    original !== null &&
    pending !== null &&
    paid === null &&
    pending <= original
  ) {
    paid = original - pending;
  }

  if (
    original !== null &&
    paid !== null &&
    pending === null &&
    paid <= original
  ) {
    pending = original - paid;
  }

  const inconsistent =
    original !== null &&
    (
      (pending !== null && pending > original) ||
      (paid !== null && paid > original) ||
      (
        pending !== null &&
        paid !== null &&
        pending + paid !== original
      )
    );

  if (inconsistent) {
    pending = null;
    paid = null;
  }

  const progress =
    original !== null &&
    original > 0 &&
    paid !== null
      ? Math.min(
          100,
          Math.max(0, (paid / original) * 100)
        )
      : null;

  return {
    original,
    pending,
    paid,
    progress,
    cancelled: false,
  };
}

// ============================================
// STATUS DA CONTA
// ============================================

function getPayableStatus(
  item,
  financial,
  daysUntilDue
) {
  const state = normalizeText(
    item.situacao ?? item.statusConta
  );

  if (financial.cancelled) {
    return {
      label: "Cancelada",
      variant: "cancelled",
      group: "Cancelada",
    };
  }

  if (
    financial.pending === 0 ||
    (
      financial.pending === null &&
      ["paga", "quitada"].includes(state)
    )
  ) {
    return {
      label: "Paga",
      variant: "complete",
      group: "Paga",
    };
  }

  const hasPaymentInformation =
    financial.pending !== null ||
    [
      "pendente",
      "parcial",
      "vencida",
      "a vencer",
      "vence hoje",
    ].includes(state);

  if (!hasPaymentInformation) {
    return {
      label: "Não apurado",
      variant: "unknown",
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
      variant: "overdue",
      group: "Vencida",
    };
  }

  if (
    state === "parcial" ||
    (
      financial.paid !== null &&
      financial.paid > 0 &&
      financial.pending !== null &&
      financial.pending > 0
    )
  ) {
    return {
      label: "Parcial",
      variant: "partial",
      group: "Parcial",
    };
  }

  if (daysUntilDue === 0) {
    return {
      label: "Vence hoje",
      variant: "due-today",
      group: "Vence hoje",
    };
  }

  if (
    daysUntilDue !== null &&
    daysUntilDue > 0
  ) {
    return {
      label: "A vencer",
      variant: "upcoming",
      group: "A vencer",
    };
  }

  return {
    label: "Pendente",
    variant: "pending",
    group: "Pendente",
  };
}

// ============================================
// INFORMAÇÕES DE VENCIMENTO
// ============================================

function getDueInformation(item) {
  const days = item.daysUntilDue;

  if (item.status.group === "Paga") {
    return {
      label: "Pagamento concluído",
      variant: "complete",
    };
  }

  if (item.status.group === "Cancelada") {
    return {
      label: "Conta cancelada",
      variant: "neutral",
    };
  }

  if (
    days === null ||
    item.status.group === "NaoApurado"
  ) {
    return {
      label: "Prazo não apurado",
      variant: "neutral",
    };
  }

  if (days < 0) {
    return {
      label:
        days === -1
          ? "Vencida há 1 dia"
          : `Vencida há ${Math.abs(days)} dias`,

      variant: "overdue",
    };
  }

  if (days === 0) {
    return {
      label: "Vence hoje",
      variant: "warning",
    };
  }

  if (days === 1) {
    return {
      label: "Vence amanhã",
      variant: "warning",
    };
  }

  return {
    label: `Vence em ${days} dias`,
    variant: days <= 7 ? "warning" : "neutral",
  };
}

// ============================================
// CARREGAMENTO
// ============================================

async function loadPageData({ signal }) {
  const [items, categories] = await Promise.all([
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

function getPriority(item) {
  switch (item.status.group) {
    case "Vencida":
      return 0;

    case "Paga":
      return 3;

    case "Cancelada":
      return 4;

    case "NaoApurado":
      return 2;

    default:
      return 1;
  }
}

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
    .filter(
      (item) =>
        belongsToCompany(item, companyId) &&
        isValidId(Number(item.id))
    )
    .map((item) => {
      const financial = getFinancialValues(item);

      const daysUntilDue = getDaysUntilDue(
        item.dataVencimento
      );

      const status = getPayableStatus(
        item,
        financial,
        daysUntilDue
      );

      return {
        ...item,
        financial,
        status,
        daysUntilDue,

        categoryName:
          categoryMap.get(
            String(item.idCategoria)
          ) || "Não informada",

        dueDateKey: getDateKey(
          item.dataVencimento
        ),
      };
    })
    .sort((a, b) => {
      const priority =
        getPriority(a) - getPriority(b);

      if (priority !== 0) {
        return priority;
      }

      const dueOrder =
        (
          a.daysUntilDue ??
          Number.MAX_SAFE_INTEGER
        ) -
        (
          b.daysUntilDue ??
          Number.MAX_SAFE_INTEGER
        );

      return dueOrder || Number(b.id) - Number(a.id);
    });
}

// ============================================
// FILTROS
// ============================================

function readFilters(searchParams) {
  const status = searchParams.get("status") || "";

  return {
    query: searchParams.get("busca") || "",

    status: STATUS_OPTIONS.some(
      (option) => option.value === status
    )
      ? status
      : "",

    categoryId:
      searchParams.get("categoria") || "",

    startDate: getDateKey(
      searchParams.get("dataInicial")
    ),

    endDate: getDateKey(
      searchParams.get("dataFinal")
    ),
  };
}

function hasInvalidPeriod(filters) {
  return Boolean(
    filters.startDate &&
    filters.endDate &&
    filters.startDate > filters.endDate
  );
}

function filterPayables(items, filters) {
  if (hasInvalidPeriod(filters)) {
    return [];
  }

  const query = normalizeText(filters.query);

  return items.filter((item) => {
    const searchableText = normalizeText(
      [
        item.descricao,
        item.categoryName,
        item.status.label,
        formatCents(item.financial.original),
        formatCents(item.financial.pending),
        formatCents(item.financial.paid),
        item.financial.original !== null
          ? item.financial.original / 100
          : "",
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
    totalPending: 0,
    pendingCount: 0,

    overdueAmount: 0,
    overdueCount: 0,

    upcomingAmount: 0,
    upcomingCount: 0,

    totalPaid: 0,
    paidCount: 0,

    unknownPendingCount: 0,
    unknownPaidCount: 0,
    unknownDueCount: 0,
  };

  items.forEach((item) => {
    const { financial, daysUntilDue } = item;

    if (financial.cancelled) return;

    if (financial.paid !== null) {
      metrics.totalPaid += financial.paid;

      if (financial.paid > 0) {
        metrics.paidCount += 1;
      }
    } else {
      metrics.unknownPaidCount += 1;
    }

    if (financial.pending === null) {
      metrics.unknownPendingCount += 1;
      return;
    }

    if (financial.pending === 0) {
      return;
    }

    metrics.totalPending += financial.pending;
    metrics.pendingCount += 1;

    if (daysUntilDue === null) {
      metrics.unknownDueCount += 1;
      return;
    }

    if (daysUntilDue < 0) {
      metrics.overdueAmount += financial.pending;
      metrics.overdueCount += 1;
    } else if (daysUntilDue <= 7) {
      metrics.upcomingAmount += financial.pending;
      metrics.upcomingCount += 1;
    }
  });

  return metrics;
}

// ============================================
// CABEÇALHO
// ============================================

function PayablesHeading({ canCreate }) {
  return (
    <header className="payables-heading">
      <div>
        <h1>Contas a pagar</h1>

        <p>
          Organize seus compromissos financeiros
          e mantenha os pagamentos em dia.
        </p>
      </div>

      {canCreate && (
        <Link
          className="payables-create-button"
          to={`${PAYABLES_ROUTE}/nova`}
        >
          <Plus size={18} strokeWidth={2} />

          Nova conta a pagar
        </Link>
      )}
    </header>
  );
}

// ============================================
// CARD DE INDICADOR
// ============================================

function PayableMetricCard({
  title,
  value,
  description,
  icon: Icon,
  variant,
  loading,
  unavailable,
  partial,
  index,
}) {
  return (
    <article
      className={[
        "payables-metric-card",
        `metric-${variant}`,
        "animate-slide-up",
        `animation-delay-${index + 1}`,
      ].join(" ")}
    >
      <header className="payables-metric-header">
        <h2>{title}</h2>

        <span className="payables-metric-icon">
          <Icon
            size={21}
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </span>
      </header>

      {loading ? (
        <div className="payables-metric-skeleton">
          <Skeleton
            width="75%"
            height="30px"
          />

          <Skeleton
            width="90%"
            height="12px"
          />
        </div>
      ) : (
        <div className="payables-metric-content">
          <strong>
            {unavailable
              ? "—"
              : formatCents(value)}
          </strong>

          <p>
            {unavailable
              ? "Dados indisponíveis"
              : partial
                ? "Total parcial dos dados disponíveis"
                : description}
          </p>
        </div>
      )}
    </article>
  );
}

// ============================================
// RESUMO FINANCEIRO
// ============================================

function PayablesSummary({
  metrics,
  loading,
  unavailable,
}) {
  const hasUnknownPending =
    metrics.unknownPendingCount > 0;

  const hasUnknownDue =
    hasUnknownPending ||
    metrics.unknownDueCount > 0;

  const cards = [
    {
      title: "Total a pagar",
      value: metrics.totalPending,

      description: formatCount(
        metrics.pendingCount,
        "conta em aberto",
        "contas em aberto"
      ),

      icon: Wallet,
      variant: "primary",
      partial: hasUnknownPending,
    },

    {
      title: "Total vencido",
      value: metrics.overdueAmount,

      description: formatCount(
        metrics.overdueCount,
        "conta necessita de atenção",
        "contas necessitam de atenção"
      ),

      icon: CalendarClock,
      variant: "overdue",
      partial: hasUnknownDue,
    },

    {
      title: "Próximos 7 dias",
      value: metrics.upcomingAmount,

      description:
        metrics.upcomingCount === 0
          ? "Nenhum vencimento próximo"
          : formatCount(
              metrics.upcomingCount,
              "conta próxima do vencimento",
              "contas próximas do vencimento"
            ),

      icon: Clock3,
      variant: "warning",
      partial: hasUnknownDue,
    },

    {
      title: "Total pago",
      value: metrics.totalPaid,

      description: formatCount(
        metrics.paidCount,
        "conta com pagamentos",
        "contas com pagamentos"
      ),

      icon: CheckCircle2,
      variant: "success",
      partial: metrics.unknownPaidCount > 0,
    },
  ];

  return (
    <section
      className="payables-summary"
      aria-label="Resumo das contas a pagar"
      aria-busy={loading}
    >
      {cards.map((card, index) => (
        <PayableMetricCard
          key={card.title}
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
// FILTROS
// ============================================

function PayablesFilters({
  filters,
  categories,
  onChange,
  onClear,
  hasFilters,
  disabled,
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
    <section
      className="payables-filter-panel animate-slide-up"
      aria-label="Filtros das contas a pagar"
    >
      <header className="payables-filter-heading">
        <div className="payables-filter-title">
          <SlidersHorizontal
            size={18}
            strokeWidth={1.8}
          />

          <h2>Filtrar contas</h2>
        </div>

        {hasFilters && (
          <span className="payables-filter-indicator">
            Filtros ativos
          </span>
        )}
      </header>

      <div className="payables-filter-grid">
        <label className="payables-filter-field">
          <span>Buscar conta</span>

          <div className="payables-search-control">
            <Search
              size={17}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <input
              type="search"
              value={filters.query}
              placeholder="Descrição, categoria ou valor..."
              disabled={disabled}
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
          disabled={disabled}
          onChange={(value) =>
            onChange("status", value)
          }
        />

        <Select
          label="Categoria"
          value={filters.categoryId}
          options={categoryOptions}
          disabled={disabled}
          onChange={(value) =>
            onChange("categoryId", value)
          }
        />

        <label className="payables-filter-field">
          <span>Vencimento inicial</span>

          <input
            type="date"
            value={filters.startDate}
            max={filters.endDate || undefined}
            disabled={disabled}
            onChange={(event) =>
              onChange(
                "startDate",
                event.target.value
              )
            }
          />
        </label>

        <label className="payables-filter-field">
          <span>Vencimento final</span>

          <input
            type="date"
            value={filters.endDate}
            min={filters.startDate || undefined}
            disabled={disabled}
            onChange={(event) =>
              onChange(
                "endDate",
                event.target.value
              )
            }
          />
        </label>

        <button
          type="button"
          className="payables-clear-button"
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
// STATUS VISUAL
// ============================================

function PayableStatus({ status }) {
  return (
    <span
      className={`payables-status ${status.variant}`}
    >
      <span
        className="payables-status-dot"
        aria-hidden="true"
      />

      {status.label}
    </span>
  );
}

// ============================================
// PROGRESSO DO PAGAMENTO
// ============================================

function PaymentProgress({ item }) {
  const {
    original,
    pending,
    progress,
    cancelled,
  } = item.financial;

  if (cancelled) {
    return (
      <div className="payables-payment">
        <strong>—</strong>

        <small>
          Original: {formatCents(original)}
        </small>

        <small>Conta cancelada</small>
      </div>
    );
  }

  const variant =
    progress === 100
      ? "complete"
      : item.status.group === "Vencida"
        ? "overdue"
        : progress > 0
          ? "partial"
          : "pending";

  return (
    <div className="payables-payment">
      <div className="payables-payment-header">
        <div className="payables-payment-value">
          <small>Saldo pendente</small>

          <strong>
            {formatCents(pending)}
          </strong>
        </div>

        {progress !== null && (
          <span className="payables-payment-percent">
            {Math.round(progress)}%
          </span>
        )}
      </div>

      {progress !== null ? (
        <div
          className={`payables-progress-track ${variant}`}
          role="progressbar"
          aria-label={`Percentual pago: ${item.descricao}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
        >
          <span
            className="payables-progress-fill"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>
      ) : (
        <small className="payables-progress-unavailable">
          Progresso não disponível
        </small>
      )}

      <small className="payables-original-value">
        Original: {formatCents(original)}
      </small>
    </div>
  );
}

// ============================================
// IDENTIFICAÇÃO DA CONTA
// ============================================

function PayableIdentity({ item }) {
  const Icon =
    item.status.group === "Paga"
      ? CheckCircle2
      : item.status.group === "Vencida"
        ? CalendarClock
        : Receipt;

  return (
    <div className="payables-identity">
      <div
        className={`payables-account-icon ${item.status.variant}`}
        aria-hidden="true"
      >
        <Icon
          size={21}
          strokeWidth={1.8}
        />
      </div>

      <div className="payables-identity-content">
        <Link
          className="payables-account-name"
          to={`${PAYABLES_ROUTE}/${item.id}`}
        >
          {item.descricao || "Sem descrição"}
        </Link>

        <span className="payables-account-category">
          {item.categoryName}
        </span>

        <small className="payables-account-issued">
          Emissão: {formatDate(item.dataEmissao)}
        </small>
      </div>
    </div>
  );
}

// ============================================
// LINHA DA TABELA
// ============================================

function PayableRow({ item }) {
  const due = getDueInformation(item);

  return (
    <tr>
      <td>
        <PayableIdentity item={item} />
      </td>

      <td>
        <div className="payables-due-date">
          <strong>
            {formatDate(item.dataVencimento)}
          </strong>

          <span
            className={`payables-due-label ${due.variant}`}
          >
            {due.label}
          </span>
        </div>
      </td>

      <td>
        <PaymentProgress item={item} />
      </td>

      <td>
        <PayableStatus status={item.status} />
      </td>

      <td>
        <Link
          className="payables-details-button"
          to={`${PAYABLES_ROUTE}/${item.id}`}
          title="Visualizar detalhes"
          aria-label={`Visualizar detalhes de ${
            item.descricao || `conta ${item.id}`
          }`}
        >
          <Eye
            size={17}
            strokeWidth={1.8}
          />
        </Link>
      </td>
    </tr>
  );
}

// ============================================
// SKELETON DA TABELA
// ============================================

function PayablesTableSkeleton() {
  return Array.from(
    { length: 5 },
    (_, index) => (
      <tr key={index}>
        <td>
          <div className="payables-identity">
            <Skeleton
              variant="rounded"
              width="42px"
              height="42px"
            />

            <div className="payables-skeleton-group">
              <Skeleton
                width="85%"
                height="15px"
              />

              <Skeleton
                width="65%"
                height="12px"
              />

              <Skeleton
                width="50%"
                height="10px"
              />
            </div>
          </div>
        </td>

        <td>
          <div className="payables-skeleton-group">
            <Skeleton
              width="90px"
              height="14px"
            />

            <Skeleton
              width="110px"
              height="12px"
            />
          </div>
        </td>

        <td>
          <div className="payables-skeleton-group">
            <Skeleton
              width="100px"
              height="18px"
            />

            <Skeleton
              variant="rounded"
              width="100%"
              height="6px"
            />

            <Skeleton
              width="80px"
              height="12px"
            />
          </div>
        </td>

        <td>
          <Skeleton
            variant="rounded"
            width="76px"
            height="26px"
          />
        </td>

        <td>
          <Skeleton
            variant="rounded"
            width="34px"
            height="34px"
          />
        </td>
      </tr>
    )
  );
}

// ============================================
// ESTADO VAZIO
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
          ? "Experimente alterar os filtros da sua busca."
          : "Cadastre seu primeiro compromisso financeiro."}
      </p>

      {hasFilters ? (
        <button
          type="button"
          className="finity-btn finity-btn-primary"
          onClick={onClear}
        >
          <RotateCcw size={15} />

          Limpar filtros
        </button>
      ) : (
        <Link
          className="finity-btn finity-btn-primary"
          to={`${PAYABLES_ROUTE}/nova`}
        >
          <Plus size={16} />

          Nova conta a pagar
        </Link>
      )}
    </div>
  );
}

// ============================================
// TABELA
// ============================================

function PayablesTable({
  items,
  total,
  loading,
  error,
  invalidPeriod,
  hasFilters,
  onClear,
  onRetry,
}) {
  return (
    <section className="payables-table-panel animate-slide-up animation-delay-2">
      <header className="payables-table-heading">
        <div>
          <h2>Compromissos financeiros</h2>

          <p>
            Acompanhe seus pagamentos e vencimentos.
          </p>
        </div>

        {!loading && !error && !invalidPeriod && (
          <span className="payables-record-count">
            {formatCount(
              items.length,
              "registro",
              "registros"
            )}
          </span>
        )}
      </header>

      {error ? (
        <ApiFeedback
          loading={false}
          error={error}
          onRetry={onRetry}
        />
      ) : invalidPeriod ? (
        <div className="finity-empty-state">
          <div className="finity-empty-icon">
            <CalendarClock size={28} />
          </div>

          <h3>Período inválido</h3>

          <p>
            A data inicial não pode ser posterior
            à data final.
          </p>

          <button
            type="button"
            className="finity-btn finity-btn-primary"
            onClick={onClear}
          >
            <RotateCcw size={15} />

            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="payables-table-scroll">
          <table
            className="payables-data-table"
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
              {loading ? (
                <PayablesTableSkeleton />
              ) : items.length > 0 ? (
                items.map((item) => (
                  <PayableRow
                    key={item.id}
                    item={item}
                  />
                ))
              ) : (
                <tr>
                  <td colSpan={TABLE_COLUMNS.length}>
                    <PayablesEmptyState
                      hasFilters={hasFilters}
                      onClear={onClear}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <footer className="payables-table-footer">
        {loading
          ? "Carregando contas a pagar..."
          : error || invalidPeriod
            ? "Registros indisponíveis"
            : `Mostrando ${items.length} de ${total} contas a pagar`}
      </footer>
    </section>
  );
}

// ============================================
// AVISO DE DADOS FINANCEIROS
// ============================================

function PartialFinancialNotice() {
  return (
    <div
      className="payables-financial-notice"
      role="status"
    >
      <AlertCircle
        size={18}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <p>
        Algumas contas possuem informações
        financeiras incompletas. Os indicadores
        consideram apenas os valores disponíveis.
      </p>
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

  const validCompany = isValidId(companyId);

  // ==========================================
  // FILTROS PERSISTENTES
  // ==========================================

  const [searchParams, setSearchParams] =
    useSearchParams();

  const filters = useMemo(
    () => readFilters(searchParams),
    [searchParams]
  );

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
          belongsToCompany(item, companyId) &&
          normalizeText(item.tipo) === "despesa"
      )
      .sort((a, b) =>
        String(a.nome ?? "").localeCompare(
          String(b.nome ?? ""),
          "pt-BR"
        )
      );
  }, [data, companyId, validCompany]);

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

  // Indicadores gerais, independentes dos filtros.
  const metrics = useMemo(
    () => calculateMetrics(items),
    [items]
  );

  // ==========================================
  // ESTADOS DERIVADOS
  // ==========================================

  const hasFilters = Object.values(
    filters
  ).some(Boolean);

  const invalidPeriod =
    hasInvalidPeriod(filters);

  const pageError = !validCompany
    ? "Sua sessão não foi identificada. Faça login novamente."
    : error;

  const showLoading =
    loading && !pageError;

  const hasPartialFinancialData =
    metrics.unknownPendingCount > 0 ||
    metrics.unknownPaidCount > 0 ||
    metrics.unknownDueCount > 0;

  // ==========================================
  // EVENTOS
  // ==========================================

  function handleFilterChange(field, value) {
    const param = FILTER_PARAMS[field];

    if (!param) return;

    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);

        if (value) {
          next.set(param, value);
        } else {
          next.delete(param);
        }

        return next;
      },
      { replace: true }
    );
  }

  function handleClearFilters() {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);

        Object.values(FILTER_PARAMS).forEach(
          (param) => next.delete(param)
        );

        return next;
      },
      { replace: true }
    );
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="payables-page payables-modern-page">
      <PayablesHeading
        canCreate={validCompany}
      />

      <PayablesSummary
        metrics={metrics}
        loading={showLoading}
        unavailable={Boolean(pageError)}
      />

      {!showLoading &&
        !pageError &&
        hasPartialFinancialData && (
          <PartialFinancialNotice />
        )}

      <PayablesFilters
        filters={filters}
        categories={categories}
        hasFilters={hasFilters}
        disabled={showLoading || Boolean(pageError)}
        onChange={handleFilterChange}
        onClear={handleClearFilters}
      />

      <PayablesTable
        items={filteredItems}
        total={items.length}
        loading={showLoading}
        error={pageError}
        invalidPeriod={invalidPeriod}
        hasFilters={hasFilters}
        onClear={handleClearFilters}
        onRetry={validCompany ? reload : undefined}
      />
    </section>
  );
}