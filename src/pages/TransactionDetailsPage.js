import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  FileText,
  Ban,
  Printer,
  Tag,
  Info,
  SearchX,
  Clock,
  UserRound,
  Hash,
  Undo2,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import Skeleton from "../components/ui/Skeleton";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";

import {
  asArray,
  formatCurrency,
  formatDate,
  normalizedType,
} from "../utils/finance";

import "../styles/forms.css";
import "../styles/financial-insight.css";

// ============================================
// CONFIGURAÇÕES
// ============================================

const TRANSACTIONS_ROUTE = "/movimentacoes";

const TRANSACTION_TYPES = {
  Entrada: {
    label: "Entrada financeira",
    variant: "income",
    sign: "+",
    icon: ArrowDownLeft,
  },

  Saída: {
    label: "Saída financeira",
    variant: "expense",
    sign: "−",
    icon: ArrowUpRight,
  },

  default: {
    label: "Tipo não identificado",
    variant: "neutral",
    sign: "",
    icon: ArrowLeftRight,
  },
};

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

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

function getTransactionType(value) {
  return (
    TRANSACTION_TYPES[normalizedType(value)] ||
    TRANSACTION_TYPES.default
  );
}

function formatDateTime(value) {
  if (!value) return "Não informado";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Não informado";
  }

  return date.toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function findCompanyRecord(items, itemId, companyId) {
  if (!isValidId(Number(itemId))) {
    return null;
  }

  return (
    asArray(items).find(
      (item) =>
        Number(item?.id) === Number(itemId) &&
        belongsToCompany(item, companyId)
    ) || null
  );
}

function formatUser(userId, users, companyId) {
  if (!isValidId(Number(userId))) {
    return "Não informado";
  }

  const user = findCompanyRecord(
    users,
    userId,
    companyId
  );

  const name =
    typeof user?.nome === "string"
      ? user.nome.trim()
      : "";

  return name || `Usuário #${userId}`;
}

function getRelatedName(
  items,
  itemId,
  companyId,
  fallback
) {
  if (!isValidId(Number(itemId))) {
    return fallback;
  }

  const item = findCompanyRecord(
    items,
    itemId,
    companyId
  );

  return item?.nome || `Registro #${itemId}`;
}

function isReversal(transaction) {
  return isValidId(
    Number(transaction?.idMovimentacaoOriginal)
  );
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadOptionalResource(request) {
  try {
    return await request();
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }

    return null;
  }
}

async function loadPageData({
  id,
  companyId,
  signal,
}) {
  const movement = await finityApi.movement(
    id,
    { signal }
  );

  if (
    !movement ||
    !belongsToCompany(movement, companyId) ||
    Number(movement.id) !== id
  ) {
    throw new Error(
      "Movimentação não encontrada ou indisponível para sua empresa."
    );
  }

  const [categories, centers, users] =
    await Promise.all([
      loadOptionalResource(() =>
        finityApi.categories({ signal })
      ),

      loadOptionalResource(() =>
        finityApi.costCenters({ signal })
      ),

      loadOptionalResource(() =>
        finityApi.users({ signal })
      ),
    ]);

  // Mantém apenas os dados necessários dos usuários
  // pertencentes à empresa da sessão atual.
  const companyUsers = asArray(users)
    .filter((user) =>
      belongsToCompany(user, companyId)
    )
    .map((user) => ({
      id: user.id,
      idEmpresa: user.idEmpresa,
      nome: user.nome,
    }));

  return {
    movement,
    categories,
    centers,
    users: companyUsers,

    partialData:
      categories === null ||
      centers === null ||
      users === null,
  };
}

// ============================================
// CABEÇALHO DA PÁGINA
// ============================================

function InsightHeading({ transaction }) {
  return (
    <header className="insight-heading">
      <div className="insight-heading-content">
        {transaction && (
          <span className="insight-reference">
            Movimentação #
            {String(transaction.id).padStart(4, "0")}
          </span>
        )}

        <h1>Detalhes da movimentação</h1>

        <p>
          Acompanhe as informações e o histórico
          deste registro financeiro.
        </p>
      </div>

      {transaction && (
        <button
          type="button"
          className="insight-print-button"
          onClick={() => window.print()}
        >
          <Printer size={17} strokeWidth={1.8} />

          <span>Imprimir detalhes</span>
        </button>
      )}
    </header>
  );
}

// ============================================
// IDENTIDADE VISUAL DO CARTÃO
// ============================================

function InsightDecoration() {
  return (
    <div
      className="insight-decoration"
      aria-hidden="true"
    >
      <span className="insight-ring ring-one" />
      <span className="insight-ring ring-two" />

      <svg
        className="insight-symbol"
        viewBox="0 0 120 120"
        fill="none"
        focusable="false"
      >
        <path
          d="
            M10 60
            Q10 10 60 10
            H110
            V40
            H60
            Q40 40 40 60
            V110
            H10
            Z
          "
          fill="currentColor"
          opacity="0.65"
        />

        <path
          d="
            M110 40
            V60
            Q110 110 60 110
            H10
            V80
            H60
            Q80 80 80 60
            V40
            Z
          "
          fill="currentColor"
          opacity="0.35"
        />
      </svg>
    </div>
  );
}

// ============================================
// STATUS FINANCEIRO
// ============================================

function InsightStatus({ cancelled }) {
  return (
    <span
      className={`insight-status ${
        cancelled ? "cancelled" : "complete"
      }`}
    >
      <span
        className="insight-status-dot"
        aria-hidden="true"
      />

      {cancelled ? "Cancelada" : "Concluída"}
    </span>
  );
}

// ============================================
// INFORMAÇÃO DO CARTÃO
// ============================================

function HeroField({ icon: Icon, label, children }) {
  return (
    <div className="insight-hero-field">
      <dt>
        <Icon size={15} aria-hidden="true" />
        {label}
      </dt>

      <dd>{children}</dd>
    </div>
  );
}

// ============================================
// CARTÃO FINANCEIRO — FINITY INSIGHT
// ============================================

function TransactionHero({
  transaction,
  categoryName,
}) {
  const type = getTransactionType(transaction.tipo);

  const cancelled = Boolean(transaction.cancelada);
  const reversal = isReversal(transaction);

  const TypeIcon = cancelled
    ? Ban
    : reversal
      ? Undo2
      : type.icon;

  const variant = cancelled
    ? "cancelled"
    : type.variant;

  const numericAmount = Number(transaction.valor);

  const validAmount =
    transaction.valor !== null &&
    transaction.valor !== undefined &&
    transaction.valor !== "" &&
    Number.isFinite(numericAmount);

  const amount = validAmount
    ? formatCurrency(Math.abs(numericAmount))
    : "Não informado";

  const sign =
    !cancelled &&
    validAmount &&
    numericAmount !== 0
      ? type.sign
      : "";

  return (
    <section
      className={`insight-hero ${variant} animate-slide-up`}
      aria-label="Resumo financeiro"
    >
      <InsightDecoration />

      <div className="insight-hero-content">
        <header className="insight-brand-header">
          <div className="insight-brand">
            finity<span>.</span>
          </div>

          <span className="insight-edition">
            Insight
          </span>
        </header>

        <div className="insight-hero-body">
          <div className="insight-hero-main">
            <div className="insight-type">
              <span
                className="insight-type-icon"
                aria-hidden="true"
              >
                <TypeIcon
                  size={22}
                  strokeWidth={1.8}
                />
              </span>

              <span>{type.label}</span>

              {reversal && (
                <span className="insight-reversal-badge">
                  Estorno
                </span>
              )}
            </div>

            <div className="insight-amount">
              {sign && (
                <span className="insight-amount-sign">
                  {sign}
                </span>
              )}

              <strong>{amount}</strong>
            </div>

            <InsightStatus cancelled={cancelled} />
          </div>

          <dl className="insight-hero-details">
            <HeroField
              icon={Tag}
              label="Categoria"
            >
              {categoryName}
            </HeroField>

            <HeroField
              icon={CalendarDays}
              label="Data da movimentação"
            >
              {formatDate(
                transaction.dataMovimentacao
              )}
            </HeroField>
          </dl>
        </div>
      </div>
    </section>
  );
}

// ============================================
// CABEÇALHO DOS PAINÉIS
// ============================================

function PanelHeading({
  icon: Icon,
  title,
  description,
}) {
  return (
    <header className="insight-panel-heading">
      <div
        className="insight-panel-icon"
        aria-hidden="true"
      >
        <Icon size={19} strokeWidth={1.8} />
      </div>

      <div>
        <h2>{title}</h2>

        {description && <p>{description}</p>}
      </div>
    </header>
  );
}

// ============================================
// CAMPO DE INFORMAÇÃO
// ============================================

function DetailField({
  icon: Icon,
  label,
  children,
}) {
  return (
    <div className="insight-detail-field">
      <dt>{label}</dt>

      <dd>
        {Icon && (
          <Icon
            size={16}
            strokeWidth={1.7}
            aria-hidden="true"
          />
        )}

        <span>{children}</span>
      </dd>
    </div>
  );
}

// ============================================
// MOVIMENTAÇÃO VINCULADA
// ============================================

function RelatedTransaction({ originalId }) {
  if (!isValidId(Number(originalId))) {
    return null;
  }

  return (
    <div className="insight-related">
      <div
        className="insight-related-icon"
        aria-hidden="true"
      >
        <Undo2 size={20} strokeWidth={1.8} />
      </div>

      <div className="insight-related-content">
        <strong>Movimentação vinculada</strong>

        <p>
          Este registro está relacionado a outra
          movimentação financeira.
        </p>

        <Link
          to={`${TRANSACTIONS_ROUTE}/${originalId}`}
          className="insight-related-link"
        >
          Visualizar movimentação #{originalId}

          <ArrowUpRight size={15} />
        </Link>
      </div>
    </div>
  );
}

// ============================================
// INFORMAÇÕES DO REGISTRO
// ============================================

function TransactionInformation({
  transaction,
  centerName,
  registeredBy,
}) {
  return (
    <section
      className="
        insight-panel
        insight-information
        animate-slide-up
        animation-delay-1
      "
    >
      <PanelHeading
        icon={FileText}
        title="Informações do registro"
        description="Dados complementares da operação financeira."
      />

      <div className="insight-description">
        <span>Descrição</span>

        <p>
          {transaction.descricao ||
            "Descrição não informada."}
        </p>
      </div>

      <dl className="insight-detail-grid">
        <DetailField
          icon={Building2}
          label="Centro de custo"
        >
          {centerName}
        </DetailField>

        <DetailField
          icon={UserRound}
          label="Registrado por"
        >
          {registeredBy}
        </DetailField>

        <DetailField
          icon={Clock}
          label="Data de cadastro"
        >
          {formatDateTime(
            transaction.dataCadastro
          )}
        </DetailField>

        <DetailField
          icon={Hash}
          label="Identificador"
        >
          #{transaction.id}
        </DetailField>
      </dl>

      <RelatedTransaction
        originalId={
          transaction.idMovimentacaoOriginal
        }
      />
    </section>
  );
}

// ============================================
// INFORMAÇÕES DO CANCELAMENTO
// ============================================

function CancellationDetails({
  transaction,
  cancelledBy,
}) {
  if (!transaction.cancelada) {
    return null;
  }

  return (
    <section
      className="
        insight-panel
        insight-cancellation
        animate-slide-up
        animation-delay-3
      "
    >
      <PanelHeading
        icon={Ban}
        title="Informações do cancelamento"
        description="Este registro permanece disponível para consulta."
      />

      <dl className="insight-detail-grid">
        <DetailField
          icon={CalendarDays}
          label="Data do cancelamento"
        >
          {formatDateTime(
            transaction.dataCancelamento
          )}
        </DetailField>

        <DetailField
          icon={UserRound}
          label="Cancelado por"
        >
          {cancelledBy}
        </DetailField>
      </dl>

      <div className="insight-cancellation-reason">
        <span>Motivo do cancelamento</span>

        <p>
          {transaction.motivoCancelamento ||
            "Motivo não informado."}
        </p>
      </div>
    </section>
  );
}

// ============================================
// EVENTO DA TIMELINE
// ============================================

function TimelineItem({
  icon: Icon,
  title,
  date,
  userName,
  variant = "success",
  description,
}) {
  return (
    <li
      className={`insight-timeline-item ${variant}`}
    >
      <div className="insight-timeline-marker">
        <Icon
          size={17}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>

      <div className="insight-timeline-content">
        <h3>{title}</h3>

        <span className="insight-timeline-date">
          {formatDateTime(date)}
        </span>

        <span className="insight-timeline-user">
          {userName}
        </span>

        {description && (
          <p className="insight-timeline-description">
            {description}
          </p>
        )}
      </div>
    </li>
  );
}

// ============================================
// HISTÓRICO DA OPERAÇÃO
// ============================================

function TransactionHistory({
  transaction,
  registeredBy,
  cancelledBy,
}) {
  const events = [
    {
      id: "created",
      icon: CheckCircle2,
      title: "Movimentação registrada",
      date: transaction.dataCadastro,
      userName: registeredBy,
      variant: "success",
    },
  ];

  if (transaction.cancelada) {
    events.push({
      id: "cancelled",
      icon: Ban,
      title: "Movimentação cancelada",
      date: transaction.dataCancelamento,
      userName: cancelledBy,
      description: transaction.motivoCancelamento,
      variant: "error",
    });
  }

  return (
    <section
      className="
        insight-panel
        insight-history
        animate-slide-up
        animation-delay-2
      "
    >
      <PanelHeading
        icon={Clock}
        title="Histórico da operação"
        description="Rastreabilidade do registro financeiro."
      />

      <ol className="insight-timeline">
        {events.map(({ id, ...event }) => (
          <TimelineItem
            key={id}
            {...event}
          />
        ))}
      </ol>

      <footer className="insight-history-footer">
        <Info
          size={14}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span>
          Eventos disponíveis no registro
          financeiro.
        </span>
      </footer>
    </section>
  );
}

// ============================================
// SKELETON
// ============================================

function InsightSkeleton() {
  return (
    <div
      className="insight-loading"
      role="status"
      aria-label="Carregando movimentação"
      aria-busy="true"
    >
      <div className="insight-skeleton-hero">
        <Skeleton width="90px" height="24px" />

        <Skeleton width="160px" height="22px" />

        <Skeleton width="230px" height="42px" />

        <Skeleton
          variant="rounded"
          width="100px"
          height="28px"
        />
      </div>

      <div className="insight-layout">
        <div className="insight-panel">
          <Skeleton width="65%" height="22px" />

          <Skeleton width="85%" height="14px" />

          <Skeleton
            variant="rounded"
            width="100%"
            height="78px"
          />

          <div className="insight-detail-grid">
            {Array.from(
              { length: 4 },
              (_, index) => (
                <div
                  className="insight-skeleton-field"
                  key={index}
                >
                  <Skeleton
                    width="60%"
                    height="12px"
                  />

                  <Skeleton
                    width="85%"
                    height="18px"
                  />
                </div>
              )
            )}
          </div>
        </div>

        <div className="insight-panel">
          <Skeleton width="75%" height="22px" />

          <Skeleton width="90%" height="14px" />

          <div className="insight-skeleton-event">
            <Skeleton
              variant="circular"
              width="36px"
              height="36px"
            />

            <div>
              <Skeleton
                width="100%"
                height="16px"
              />

              <Skeleton
                width="80%"
                height="12px"
              />

              <Skeleton
                width="60%"
                height="12px"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================
// ESTADO VAZIO
// ============================================

function TransactionEmptyState() {
  return (
    <section className="insight-panel">
      <div className="finity-empty-state">
        <div className="finity-empty-icon">
          <SearchX size={28} />
        </div>

        <h3>Movimentação não encontrada</h3>

        <p>
          Não foi possível localizar o registro
          solicitado.
        </p>

        <Link
          className="finity-btn finity-btn-primary"
          to={TRANSACTIONS_ROUTE}
        >
          <ArrowLeft size={16} />
          Voltar para movimentações
        </Link>
      </div>
    </section>
  );
}

// ============================================
// AVISO DE DADOS PARCIAIS
// ============================================

function PartialDataNotice() {
  return (
    <div
      className="insight-partial-notice"
      role="status"
    >
      <Info
        size={18}
        strokeWidth={1.8}
        aria-hidden="true"
      />

      <p>
        Algumas informações complementares não
        puderam ser carregadas. Os dados principais
        continuam disponíveis.
      </p>
    </div>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function TransactionDetailsPage() {
  const { id } = useParams();

  const session = getSession();

  const companyId = Number(session?.idEmpresa);
  const transactionId = Number(id);

  const validCompany = isValidId(companyId);

  const validTransactionId =
    /^\d+$/.test(id || "") &&
    isValidId(transactionId);

  // ==========================================
  // CARREGAMENTO
  // ==========================================

  const loader = useCallback(
    ({ signal }) => {
      if (!validCompany || !validTransactionId) {
        return Promise.resolve(null);
      }

      return loadPageData({
        id: transactionId,
        companyId,
        signal,
      });
    },
    [
      companyId,
      transactionId,
      validCompany,
      validTransactionId,
    ]
  );

  const {
    data,
    loading,
    error,
    reload,
  } = useApiResource(loader);

  // ==========================================
  // DADOS DERIVADOS
  // ==========================================

  const movement = data?.movement;

  const transaction =
    validCompany &&
    validTransactionId &&
    movement &&
    Number(movement.id) === transactionId &&
    belongsToCompany(movement, companyId)
      ? movement
      : null;

  const categoryName = getRelatedName(
    data?.categories,
    transaction?.idCategoria,
    companyId,
    "Não informada"
  );

  const centerName = getRelatedName(
    data?.centers,
    transaction?.idCentroCusto,
    companyId,
    "Não informado"
  );

  // Identifica os responsáveis pelo registro
  // e pelo eventual cancelamento.
  const registeredBy = formatUser(
    transaction?.idUsuario,
    data?.users,
    companyId
  );

  const cancelledBy = formatUser(
    transaction?.idUsuarioCancelamento,
    data?.users,
    companyId
  );

  // ==========================================
  // ESTADOS DA PÁGINA
  // ==========================================

  let pageError = error;

  if (!validCompany) {
    pageError =
      "Sua sessão não foi identificada. Faça login novamente.";
  } else if (!validTransactionId) {
    pageError =
      "O código da movimentação é inválido.";
  }

  const showLoading =
    loading && !pageError;

  const showTransaction =
    !loading &&
    !pageError &&
    Boolean(transaction);

  const showEmptyState =
    !loading &&
    !pageError &&
    !transaction;

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="financial-insight-page">
      <InsightHeading
        transaction={
          showTransaction ? transaction : null
        }
      />

      {showLoading && <InsightSkeleton />}

      {pageError && (
        <ApiFeedback
          loading={false}
          error={pageError}
          onRetry={
            validCompany && validTransactionId
              ? reload
              : undefined
          }
        />
      )}

      {showEmptyState && (
        <TransactionEmptyState />
      )}

      {showTransaction && (
        <>
          {data?.partialData && (
            <PartialDataNotice />
          )}

          <TransactionHero
            transaction={transaction}
            categoryName={categoryName}
          />

          <div className="insight-layout">
            <div className="insight-main">
              <TransactionInformation
                transaction={transaction}
                centerName={centerName}
                registeredBy={registeredBy}
              />

              <CancellationDetails
                transaction={transaction}
                cancelledBy={cancelledBy}
              />
            </div>

            <aside className="insight-aside">
              <TransactionHistory
                transaction={transaction}
                registeredBy={registeredBy}
                cancelledBy={cancelledBy}
              />
            </aside>
          </div>

          <footer className="insight-page-footer">
            <span
              className="insight-footer-dot"
              aria-hidden="true"
            />

            Consulta de registro financeiro
          </footer>
        </>
      )}
    </section>
  );
}