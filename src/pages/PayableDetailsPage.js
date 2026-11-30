
import {
  useCallback,
  useMemo,
} from "react";

import {
  Link,
  useParams,
  useNavigate,
} from "react-router-dom";

import {
  ArrowLeft,
  Wallet,
  CalendarDays,
  CalendarClock,
  Building2,
  Tag,
  FileText,
  Pencil,
  Printer,
  Banknote,
  CheckCircle2,
  Clock3,
  Ban,
  Info,
  Receipt,
  SearchX,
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

import "../styles/forms.css";
import "../styles/ui.css";

// ============================================
// CONSTANTES
// ============================================

const PAYABLES_ROUTE = "/contas-a-pagar";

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

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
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
  if (!value) return "";

  return (
    String(value).match(
      /^\d{4}-\d{2}-\d{2}/
    )?.[0] || ""
  );
}

function getDaysUntilDue(value) {
  const dateKey = getDateKey(value);

  if (!dateKey) return null;

  const due = Date.parse(
    `${dateKey}T00:00:00Z`
  );

  const today = Date.parse(
    `${getTodayKey()}T00:00:00Z`
  );

  if (
    !Number.isFinite(due) ||
    !Number.isFinite(today)
  ) {
    return null;
  }

  return Math.round(
    (due - today) / 86400000
  );
}

// ============================================
// VALORES FINANCEIROS
// ============================================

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

function getFinancialValues(account) {
  return {
    originalAmount: getOptionalAmount(
      account.valorOriginal
    ),

    paidAmount: getOptionalAmount(
      account.totalPago ??
      account.valorPago
    ),

    pendingBalance: account.cancelada
      ? null
      : getOptionalAmount(
          account.saldoPendente ??
          account.saldoAberto
        ),
  };
}

function formatOptionalCurrency(value) {
  return value === null ||
    value === undefined
    ? "—"
    : formatCurrency(value);
}

// ============================================
// STATUS DA CONTA
// ============================================

function getPayableStatus(account) {
  const state = normalizeText(
    account.situacao ??
    account.statusConta
  );

  const { pendingBalance } =
    getFinancialValues(account);

  const daysUntilDue = getDaysUntilDue(
    account.dataVencimento
  );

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

  if (
    state === "paga" ||
    state === "quitada" ||
    pendingBalance === 0
  ) {
    return {
      label: "Paga",
      className: "complete",
      group: "Paga",
    };
  }

  const hasPaymentInformation =
    pendingBalance !== null ||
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

  if (
    daysUntilDue !== null &&
    daysUntilDue > 1
  ) {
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

// ============================================
// INFORMAÇÕES RELACIONADAS
// ============================================

function findCompanyItem(
  collection,
  id,
  companyId
) {
  return asArray(collection).find(
    (item) =>
      belongsToCompany(
        item,
        companyId
      ) &&
      String(item.id) === String(id)
  );
}

function getRelatedName(
  item,
  id,
  fallback = "Não informado"
) {
  if (item?.nome) {
    return item.nome;
  }

  if (isValidId(Number(id))) {
    return `Registro #${id}`;
  }

  return fallback;
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadOptionalResource(
  request
) {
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
  const account = await finityApi.payable(
    id,
    { signal }
  );

  if (
    !account ||
    Number(account.id) !== id ||
    !belongsToCompany(
      account,
      companyId
    )
  ) {
    throw new Error(
      "Não foi possível localizar esta conta a pagar."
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
    account,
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

function PayableDetailsHeading() {
  return (
    <div className="form-page-heading">
      <div>
        <h1>
          Detalhes da Conta a Pagar
        </h1>

        <p>
          Consulte as informações do
          compromisso financeiro.
        </p>
      </div>

      <div className="form-heading-actions">
        <Link
          className="secondary-action"
          to={PAYABLES_ROUTE}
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

function PayableStatus({ status }) {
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

function PayableHero({
  account,
  status,
  financial,
  categoryName,
  centerName,
}) {
  return (
    <section className="form-card detail-hero payable-hero">
      <div className="detail-type-icon expense">
        <Wallet size={26} />
      </div>

      <div className="detail-hero-value">
        <span>Valor original</span>

        <strong>
          {formatOptionalCurrency(
            financial.originalAmount
          )}
        </strong>

        <div className="detail-date">
          <CalendarDays size={14} />

          <span>
            {formatDate(
              account.dataVencimento
            )}
          </span>

          <PayableStatus status={status} />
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
// COMPONENTE: SITUAÇÃO FINANCEIRA
// ============================================

function PayableFinancialSummary({
  financial,
}) {
  const hasMissingInformation =
    financial.paidAmount === null ||
    financial.pendingBalance === null;

  return (
    <section className="form-card payable-financial-card">
      <h2>
        <Wallet size={18} />
        Situação financeira
      </h2>

      <p className="form-hint">
        Acompanhe os valores relacionados
        ao compromisso financeiro.
      </p>

      <div className="payable-financial-grid">
        <div className="payable-financial-item original">
          <span>Valor original</span>

          <strong>
            {formatOptionalCurrency(
              financial.originalAmount
            )}
          </strong>

          <small>
            Valor cadastrado da conta
          </small>
        </div>

        <div className="payable-financial-item paid">
          <span>Valor pago</span>

          <strong>
            {formatOptionalCurrency(
              financial.paidAmount
            )}
          </strong>

          <small>
            Pagamentos registrados
          </small>
        </div>

        <div className="payable-financial-item pending">
          <span>Saldo pendente</span>

          <strong>
            {formatOptionalCurrency(
              financial.pendingBalance
            )}
          </strong>

          <small>
            Valor restante para pagamento
          </small>
        </div>
      </div>

      {hasMissingInformation && (
        <div
          className="detail-info-banner"
          role="status"
        >
          <Info size={16} />

          <span>
            Algumas informações financeiras
            ainda não são disponibilizadas
            pela API.
          </span>
        </div>
      )}
    </section>
  );
}

// ============================================
// COMPONENTE: CAMPO DE INFORMAÇÃO
// ============================================

function DetailField({
  label,
  children,
}) {
  return (
    <div className="detail-field">
      <small>{label}</small>

      <strong>{children}</strong>
    </div>
  );
}

// ============================================
// COMPONENTE: INFORMAÇÕES DA CONTA
// ============================================

function PayableInformation({
  account,
  status,
  categoryName,
  centerName,
}) {
  const daysUntilDue = getDaysUntilDue(
    account.dataVencimento
  );

  let dueDescription = "Não informado";

  if (daysUntilDue !== null) {
    if (daysUntilDue < 0) {
      const days = Math.abs(daysUntilDue);

      dueDescription =
        `Há ${days} ${days === 1 ? "dia" : "dias"}`;
    } else if (daysUntilDue === 0) {
      dueDescription = "Hoje";
    } else if (daysUntilDue === 1) {
      dueDescription = "Amanhã";
    } else {
      dueDescription =
        `Em ${daysUntilDue} dias`;
    }
  }

  return (
    <section className="form-card detail-information">
      <h2>
        <FileText size={18} />
        Informações da conta
      </h2>

      <div className="detail-description">
        <small>Descrição</small>

        <p>
          {account.descricao ||
            "Sem descrição"}
        </p>
      </div>

      <div className="detail-fields">
        <DetailField label="Identificação">
          #{String(account.id).padStart(5, "0")}
        </DetailField>

        <DetailField label="Status">
          <PayableStatus status={status} />
        </DetailField>

        <DetailField label="Data de emissão">
          <CalendarDays size={14} />

          {formatDate(
            account.dataEmissao
          )}
        </DetailField>

        <DetailField label="Data de vencimento">
          <CalendarClock size={14} />

          {formatDate(
            account.dataVencimento
          )}
        </DetailField>

        <DetailField label="Referência do vencimento">
          <Clock3 size={14} />

          {dueDescription}
        </DetailField>

        <DetailField label="Categoria">
          <Tag size={14} />

          {categoryName}
        </DetailField>

        <DetailField label="Centro de custo">
          <Building2 size={14} />

          {centerName}
        </DetailField>

        <DetailField label="Data de cadastro">
          {formatDateTime(
            account.dataCadastro
          )}
        </DetailField>
      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: CONTA CANCELADA
// ============================================

function CancellationNotice({
  status,
}) {
  if (
    status.group !== "Cancelada"
  ) {
    return null;
  }

  return (
    <section className="form-card cancellation-card">
      <h2>
        <Ban size={18} />
        Conta cancelada
      </h2>

      <p className="form-hint">
        Esta conta foi cancelada.
        As ações de edição e pagamento
        estão indisponíveis.
      </p>
    </section>
  );
}

// ============================================
// COMPONENTE: AÇÕES RÁPIDAS
// ============================================

function PayableQuickActions({
  account,
  status,
  onPrint,
}) {
  const navigate = useNavigate();

  const cancelled =
    status.group === "Cancelada";

  const paid =
    status.group === "Paga";

  return (
    <section className="form-card quick-actions">
      <h2>Ações rápidas</h2>

      {/* EDITAR CONTA */}

      <button
        type="button"
        disabled={cancelled}
        onClick={() =>
          navigate(
            `/contas-a-pagar/${account.id}/editar`
          )
        }
      >
        <Pencil size={18} />

        <span>
          <strong>Editar conta</strong>

          <small>
            {cancelled
              ? "Conta cancelada"
              : "Alterar informações da conta"}
          </small>
        </span>
      </button>

      {/* REGISTRAR PAGAMENTO */}

      <button
        type="button"
        disabled
        title="Integração de pagamentos em preparação"
      >
        <Banknote size={18} />

        <span>
          <strong>Registrar pagamento</strong>

          <small>
            {cancelled
              ? "Conta cancelada"
              : paid
                ? "Conta quitada"
                : "Em preparação"}
          </small>
        </span>
      </button>

      {/* CANCELAR CONTA */}

      <button
        type="button"
        className="quick-action-danger"
        disabled
        title="Cancelamento em preparação"
      >
        <Ban size={18} />

        <span>
          <strong>Cancelar conta</strong>

          <small>
            {cancelled
              ? "Conta já cancelada"
              : "Em preparação"}
          </small>
        </span>
      </button>

      {/* IMPRIMIR DETALHES */}

      <button
        type="button"
        className="quick-action-print"
        onClick={onPrint}
      >
        <Printer size={18} />

        <span>
          <strong>Imprimir detalhes</strong>

          <small>
            Gerar versão para impressão
          </small>
        </span>
      </button>
    </section>
  );
}

// ============================================
// COMPONENTE: HISTÓRICO DA CONTA
// ============================================

function PayableHistory({
  account,
  status,
}) {
  return (
    <section className="form-card history-card">
      <h2>Histórico da conta</h2>

      <div className="history-item history-success">
        <span>
          <CheckCircle2 size={17} />
        </span>

        <div>
          <strong>Conta cadastrada</strong>

          <small>
            {formatDateTime(
              account.dataCadastro
            )}
          </small>

          <p className="history-description">
            Compromisso financeiro
            registrado no sistema.
          </p>
        </div>
      </div>

      {status.group === "Cancelada" && (
        <div className="history-item history-error">
          <span>
            <Ban size={17} />
          </span>

          <div>
            <strong>
              Conta cancelada
            </strong>

            <small>
              {account.dataCancelamento
                ? formatDateTime(
                    account.dataCancelamento
                  )
                : "Data não disponibilizada"}
            </small>
          </div>
        </div>
      )}

      <p className="form-hint history-footer">
        São exibidos somente os eventos
        disponibilizados pela API.
      </p>
    </section>
  );
}

// ============================================
// COMPONENTE: HISTÓRICO DE PAGAMENTOS
// ============================================

function PaymentHistory() {
  return (
    <section className="form-card payable-payment-history">
      <h2>
        <Receipt size={18} />
        Histórico de pagamentos
      </h2>

      <p className="form-hint">
        Consulte os pagamentos vinculados
        a esta conta.
      </p>

      <div className="finity-empty-state">
        <div className="finity-empty-icon">
          <Receipt size={28} />
        </div>

        <h3>
          Informações indisponíveis
        </h3>

        <p>
          O histórico será disponibilizado
          após a integração dos pagamentos.
        </p>
      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: ESTADO VAZIO
// ============================================

function PayableEmptyState() {
  return (
    <section className="form-card">
      <div className="finity-empty-state">
        <div className="finity-empty-icon">
          <SearchX size={28} />
        </div>

        <h3>Conta não encontrada</h3>

        <p>
          Não foi possível localizar
          o compromisso financeiro.
        </p>

        <Link
          className="finity-btn finity-btn-primary"
          to={PAYABLES_ROUTE}
        >
          <ArrowLeft size={15} />

          Voltar para contas a pagar
        </Link>
      </div>
    </section>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function PayableDetailsPage() {
  const { id: routeId } = useParams();

  const session = getSession();

  const companyId = Number(
    session?.idEmpresa
  );

  const id = Number(routeId);

  const validCompany =
    isValidId(companyId);

  const validAccountId =
    /^\d+$/.test(routeId || "") &&
    isValidId(id);

  // ==========================================
  // CARREGAMENTO
  // ==========================================

  const loader = useCallback(
    ({ signal }) => {
      if (
        !validCompany ||
        !validAccountId
      ) {
        return Promise.resolve(null);
      }

      return loadPageData({
        id,
        companyId,
        signal,
      });
    },
    [
      id,
      companyId,
      validCompany,
      validAccountId,
    ]
  );

  const {
    data,
    loading,
    error,
    reload,
  } = useApiResource(loader);

  // ==========================================
  // CONTA A PAGAR
  // ==========================================

  const account = useMemo(() => {
    const item = data?.account;

    if (
      !validCompany ||
      !validAccountId ||
      !item ||
      Number(item.id) !== id ||
      !belongsToCompany(
        item,
        companyId
      )
    ) {
      return null;
    }

    return item;
  }, [
    data,
    id,
    companyId,
    validCompany,
    validAccountId,
  ]);

  // ==========================================
  // CATEGORIA E CENTRO DE CUSTO
  // ==========================================

  const category = useMemo(
    () =>
      findCompanyItem(
        data?.categories,
        account?.idCategoria,
        companyId
      ),
    [
      data,
      account,
      companyId,
    ]
  );

  const center = useMemo(
    () =>
      findCompanyItem(
        data?.centers,
        account?.idCentroCusto,
        companyId
      ),
    [
      data,
      account,
      companyId,
    ]
  );

  const categoryName = getRelatedName(
    category,
    account?.idCategoria
  );

  const centerName = getRelatedName(
    center,
    account?.idCentroCusto
  );

  // ==========================================
  // INFORMAÇÕES FINANCEIRAS
  // ==========================================

  const financial = useMemo(
    () =>
      account
        ? getFinancialValues(account)
        : null,
    [account]
  );

  const status = useMemo(
    () =>
      account
        ? getPayableStatus(account)
        : null,
    [account]
  );

  // ==========================================
  // CONTROLE DA INTERFACE
  // ==========================================

  const pageError = !validCompany
    ? "Sua sessão não foi identificada. Faça login novamente."
    : !validAccountId
      ? "Identificação da conta inválida."
      : error;

  const showAccount =
    !loading &&
    !pageError &&
    Boolean(
      account &&
      financial &&
      status
    );

  function handlePrint() {
    if (!showAccount) return;

    window.print();
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="form-page detail-page payable-details-page">
      <PayableDetailsHeading />

      <ApiFeedback
        loading={loading}
        error={pageError}
        onRetry={reload}
      />

      {!loading &&
        !pageError &&
        !account && (
          <PayableEmptyState />
        )}

      {showAccount && (
        <>
          {data?.partialData && (
            <div
              className="detail-info-banner"
              role="status"
            >
              <Info size={16} />

              <span>
                Algumas informações
                complementares não puderam
                ser carregadas.
              </span>
            </div>
          )}

          <div className="detail-grid">
            <div className="detail-main">
              <PayableHero
                account={account}
                status={status}
                financial={financial}
                categoryName={categoryName}
                centerName={centerName}
              />

              <PayableFinancialSummary
                financial={financial}
              />

              <PayableInformation
                account={account}
                status={status}
                categoryName={categoryName}
                centerName={centerName}
              />

              <CancellationNotice
                status={status}
              />

              <PaymentHistory />
            </div>

            <aside className="detail-aside">
              <PayableQuickActions
                account={account}
                status={status}
                onPrint={handlePrint}
              />

              <PayableHistory
                account={account}
                status={status}
              />
            </aside>
          </div>
        </>
      )}
    </section>
  );
}
