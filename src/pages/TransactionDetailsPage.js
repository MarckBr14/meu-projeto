
import { useCallback, useMemo } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowLeftRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  FileText,
  Pencil,
  Ban,
  Printer,
  Tag,
  Info,
  SearchX,
  Clock,
  UserRound,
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
} from "../utils/finance";

import "../styles/forms.css";

// ============================================
// CONSTANTES
// ============================================

const TRANSACTIONS_ROUTE = "/movimentacoes";

const TRANSACTION_TYPES = {
  Entrada: {
    label: "Entrada",
    className: "income",
    textClass: "type-income",
    icon: ArrowUp,
  },

  Saída: {
    label: "Saída",
    className: "expense",
    textClass: "type-expense",
    icon: ArrowDown,
  },

  default: {
    label: "Não identificado",
    className: "neutral",
    textClass: "type-neutral",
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
  return (
    Number(item?.idEmpresa) === companyId
  );
}

function getTransactionType(value) {
  const normalized = normalizedType(value);

  return (
    TRANSACTION_TYPES[normalized] ||
    TRANSACTION_TYPES.default
  );
}

function getTransactionStatus(transaction) {
  if (transaction.cancelada) {
    return {
      label: "Cancelada",
      className: "cancelled",
    };
  }

  return {
    label: "Concluída",
    className: "complete",
  };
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

function formatUser(userId) {
  if (!userId) return "Não informado";

  return `Usuário #${userId}`;
}

function findCompanyItem(
  items,
  itemId,
  companyId
) {
  if (!itemId) return null;

  return (
    asArray(items).find(
      (item) =>
        String(item.id) === String(itemId) &&
        belongsToCompany(item, companyId)
    ) || null
  );
}

function getRelatedName(
  item,
  itemId,
  fallback
) {
  if (item?.nome) return item.nome;

  if (itemId) {
    return `Registro #${itemId}`;
  }

  return fallback;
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

  /*
   * Validação adicional no front-end.
   * A autorização definitiva deverá
   * ser realizada pelo backend.
   */

  if (
    !movement ||
    !belongsToCompany(movement, companyId) ||
    Number(movement.id) !== id
  ) {
    throw new Error(
      "Movimentação não encontrada ou indisponível para sua empresa."
    );
  }

  const [categories, centers] =
    await Promise.all([
      loadOptionalResource(() =>
        finityApi.categories({ signal })
      ),

      loadOptionalResource(() =>
        finityApi.costCenters({ signal })
      ),
    ]);

  return {
    movement,
    categories,
    centers,

    partialData:
      categories === null ||
      centers === null,
  };
}

// ============================================
// COMPONENTE: CABEÇALHO
// ============================================

function DetailsHeading() {
  return (
    <div className="form-page-heading">
      <div>
        <h1>Detalhes da Movimentação</h1>

        <p>
          Consulte as informações do registro
          financeiro.
        </p>
      </div>

      <div className="form-heading-actions">
        <Link
          className="secondary-action"
          to={TRANSACTIONS_ROUTE}
        >
          <ArrowLeft size={15} />
          Voltar
        </Link>
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE: STATUS
// ============================================

function TransactionStatus({ transaction }) {
  const status =
    getTransactionStatus(transaction);

  return (
    <span
      className={`table-status ${status.className}`}
    >
      {status.label}
    </span>
  );
}

// ============================================
// COMPONENTE: RESUMO PRINCIPAL
// ============================================

function TransactionHero({
  transaction,
  type,
  categoryName,
  centerName,
}) {
  const TypeIcon = type.icon;

  return (
    <section className="form-card detail-hero">
      <div
        className={`detail-type-icon ${type.className}`}
      >
        <TypeIcon size={24} />
      </div>

      <div className="detail-hero-value">
        <span className={type.textClass}>
          {type.label}
        </span>

        <strong>
          {formatCurrency(transaction.valor)}
        </strong>

        <div className="detail-date">
          <CalendarDays size={14} />

          <span>
            {formatDate(
              transaction.dataMovimentacao
            )}
          </span>

          <TransactionStatus
            transaction={transaction}
          />
        </div>
      </div>

      <div className="detail-hero-meta">
        <span>
          <Tag size={14} />
          Categoria
        </span>

        <strong>{categoryName}</strong>
      </div>

      <div className="detail-hero-meta">
        <span>
          <Building2 size={14} />
          Centro de custo
        </span>

        <strong>{centerName}</strong>
      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: CAMPO DE INFORMAÇÃO
// ============================================

function DetailField({
  label,
  children,
  className = "",
}) {
  return (
    <div
      className={[
        "detail-field",
        className,
      ].filter(Boolean).join(" ")}
    >
      <small>{label}</small>

      <strong>{children}</strong>
    </div>
  );
}

// ============================================
// COMPONENTE: INFORMAÇÕES PRINCIPAIS
// ============================================

function TransactionInformation({
  transaction,
  type,
  categoryName,
  centerName,
}) {
  const TypeIcon = type.icon;

  return (
    <section className="form-card detail-information">
      <h2>
        <FileText size={17} />
        Informações da movimentação
      </h2>

      <div className="detail-description">
        <small>Descrição</small>

        <p>
          {transaction.descricao ||
            "Descrição não informada."}
        </p>
      </div>

      <div className="detail-fields">
        <DetailField label="Código da movimentação">
          #{transaction.id}
        </DetailField>

        <DetailField label="Valor">
          {formatCurrency(transaction.valor)}
        </DetailField>

        <DetailField label="Tipo">
          <span className={type.textClass}>
            <TypeIcon size={14} />
            {type.label}
          </span>
        </DetailField>

        <DetailField label="Status">
          <TransactionStatus
            transaction={transaction}
          />
        </DetailField>

        <DetailField label="Data da movimentação">
          <CalendarDays size={14} />

          {formatDate(
            transaction.dataMovimentacao
          )}
        </DetailField>

        <DetailField label="Categoria">
          <Tag size={14} />
          {categoryName}
        </DetailField>

        <DetailField label="Centro de custo">
          <Building2 size={14} />
          {centerName}
        </DetailField>

        <DetailField label="Registrado por">
          <UserRound size={14} />

          {formatUser(
            transaction.idUsuario
          )}
        </DetailField>

        <DetailField label="Data de cadastro">
          <Clock size={14} />

          {formatDateTime(
            transaction.dataCadastro
          )}
        </DetailField>
      </div>

      {transaction.idMovimentacaoOriginal && (
        <div className="detail-note">
          <ArrowLeftRight size={17} />

          <div>
            <small>
              Movimentação vinculada
            </small>

            <p>
              Este registro está relacionado
              a outra movimentação financeira.
            </p>

            <Link
              className="detail-related-link"
              to={`${TRANSACTIONS_ROUTE}/${transaction.idMovimentacaoOriginal}`}
            >
              Visualizar movimentação #
              {transaction.idMovimentacaoOriginal}
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

// ============================================
// COMPONENTE: CANCELAMENTO
// ============================================

function CancellationDetails({ transaction }) {
  if (!transaction.cancelada) {
    return null;
  }

  return (
    <section className="form-card cancellation-card">
      <h2>
        <Ban size={17} />
        Informações do cancelamento
      </h2>

      <p className="form-hint">
        Esta movimentação está marcada como
        cancelada.
      </p>

      <div className="detail-fields">
        <DetailField label="Data do cancelamento">
          {formatDateTime(
            transaction.dataCancelamento
          )}
        </DetailField>

        <DetailField label="Cancelado por">
          {formatUser(
            transaction.idUsuarioCancelamento
          )}
        </DetailField>
      </div>

      <div className="cancellation-reason">
        <small>Motivo do cancelamento</small>

        <p>
          {transaction.motivoCancelamento ||
            "Motivo não informado."}
        </p>
      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: AÇÕES RÁPIDAS
// ============================================

function QuickActions({
  transaction,
  onPrint,
}) {
  const cancelled = Boolean(
    transaction.cancelada
  );

  return (
    <section className="form-card quick-actions">
      <h2>Ações rápidas</h2>

      {!cancelled && (
        <>
          <button
            type="button"
            disabled
          >
            <Pencil size={18} />

            <span>
              <strong>
                Editar movimentação
              </strong>

              <small>
                Disponível após integração.
              </small>
            </span>
          </button>

          <button
            className="quick-action-danger"
            type="button"
            disabled
          >
            <Ban size={18} />

            <span>
              <strong>
                Cancelar movimentação
              </strong>

              <small>
                Disponível após integração.
              </small>
            </span>
          </button>
        </>
      )}

      <button
        className="quick-action-print"
        type="button"
        onClick={onPrint}
      >
        <Printer size={18} />

        <span>
          <strong>
            Imprimir detalhes
          </strong>

          <small>
            Imprimir ou salvar em PDF.
          </small>
        </span>
      </button>

      {cancelled && (
        <p className="form-hint">
          Esta movimentação está cancelada.
          Seus dados permanecem disponíveis
          para consulta.
        </p>
      )}
    </section>
  );
}

// ============================================
// COMPONENTE: EVENTO DO HISTÓRICO
// ============================================

function HistoryItem({
  icon: Icon,
  title,
  date,
  userId,
  variant = "success",
  description,
}) {
  return (
    <div
      className={`history-item history-${variant}`}
    >
      <span>
        <Icon size={14} />
      </span>

      <div>
        <strong>{title}</strong>

        <small>
          {formatDateTime(date)}
        </small>

        <small>
          {formatUser(userId)}
        </small>

        {description && (
          <p className="history-description">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE: HISTÓRICO
// ============================================

function TransactionHistory({ transaction }) {
  return (
    <section className="form-card history-card">
      <h2>Histórico</h2>

      <HistoryItem
        icon={CheckCircle2}
        title="Movimentação registrada"
        date={transaction.dataCadastro}
        userId={transaction.idUsuario}
        variant="success"
      />

      {transaction.cancelada && (
        <HistoryItem
          icon={Ban}
          title="Movimentação cancelada"
          date={transaction.dataCancelamento}
          userId={
            transaction.idUsuarioCancelamento
          }
          description={
            transaction.motivoCancelamento
          }
          variant="error"
        />
      )}

      <p className="form-hint history-footer">
        Eventos disponíveis no registro
        financeiro.
      </p>
    </section>
  );
}

// ============================================
// COMPONENTE: ESTADO VAZIO
// ============================================

function TransactionEmptyState() {
  return (
    <section className="form-card">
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
// COMPONENTE: AVISO DE DADOS PARCIAIS
// ============================================

function PartialDataNotice() {
  return (
    <div
      className="detail-info-banner"
      role="status"
    >
      <Info size={17} />

      <span>
        Algumas informações complementares
        não puderam ser carregadas. Os dados
        principais continuam disponíveis.
      </span>
    </div>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function TransactionDetailsPage() {
  const { id } = useParams();

  const session = getSession();

  const companyId = Number(
    session?.idEmpresa
  );

  const transactionId = Number(id);

  const validCompany =
    isValidId(companyId);

  const validTransactionId =
    /^\d+$/.test(id || "") &&
    isValidId(transactionId);

  // ==========================================
  // CARREGAMENTO
  // ==========================================

  const loader = useCallback(
    ({ signal }) => {
      if (
        !validCompany ||
        !validTransactionId
      ) {
        return Promise.resolve(null);
      }

      return loadPageData({
        id: transactionId,
        companyId,
        signal,
      });
    },
    [
      transactionId,
      companyId,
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

  const transaction = useMemo(() => {
    const movement = data?.movement;

    if (
      !validCompany ||
      !validTransactionId ||
      !movement ||
      Number(movement.id) !== transactionId ||
      !belongsToCompany(
        movement,
        companyId
      )
    ) {
      return null;
    }

    return movement;
  }, [
    data,
    transactionId,
    companyId,
    validCompany,
    validTransactionId,
  ]);

  const type = getTransactionType(
    transaction?.tipo
  );

  const category = useMemo(
    () =>
      findCompanyItem(
        data?.categories,
        transaction?.idCategoria,
        companyId
      ),
    [
      data,
      transaction,
      companyId,
    ]
  );

  const center = useMemo(
    () =>
      findCompanyItem(
        data?.centers,
        transaction?.idCentroCusto,
        companyId
      ),
    [
      data,
      transaction,
      companyId,
    ]
  );

  const categoryName = getRelatedName(
    category,
    transaction?.idCategoria,
    "Não informada"
  );

  const centerName = getRelatedName(
    center,
    transaction?.idCentroCusto,
    "Não informado"
  );

  // ==========================================
  // TRATAMENTO DE ERROS
  // ==========================================

  let pageError = error;

  if (!validCompany) {
    pageError =
      "Sua sessão não foi identificada. Faça login novamente.";
  } else if (!validTransactionId) {
    pageError =
      "O código da movimentação é inválido.";
  }

  const showTransaction =
    !loading &&
    !pageError &&
    Boolean(transaction);

  const showEmptyState =
    !loading &&
    !pageError &&
    !transaction;

  // ==========================================
  // IMPRESSÃO
  // ==========================================

  function handlePrint() {
    if (!showTransaction) return;

    window.print();
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="form-page detail-page">
      <DetailsHeading />

      <ApiFeedback
        loading={loading}
        error={pageError}
        onRetry={reload}
      />

      {showEmptyState && (
        <TransactionEmptyState />
      )}

      {showTransaction && (
        <>
          {data?.partialData && (
            <PartialDataNotice />
          )}

          <div className="detail-grid">
            <div className="detail-main">
              <TransactionHero
                transaction={transaction}
                type={type}
                categoryName={categoryName}
                centerName={centerName}
              />

              <TransactionInformation
                transaction={transaction}
                type={type}
                categoryName={categoryName}
                centerName={centerName}
              />

              <CancellationDetails
                transaction={transaction}
              />
            </div>

            <aside className="detail-aside">
              <QuickActions
                transaction={transaction}
                onPrint={handlePrint}
              />

              <TransactionHistory
                transaction={transaction}
              />
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
