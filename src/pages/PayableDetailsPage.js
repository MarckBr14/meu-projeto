import {
  useCallback,
  useMemo,
  useState,
  useRef,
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
  SearchX,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import PaymentModal from "../components/finance/PaymentModal";
import PaymentHistory from "../components/finance/PaymentHistory";
import Toast from "../components/ui/Toast";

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
  if (!value) {
    return "Não informado";
  }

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
  if (!value) {
    return "";
  }

  return (
    String(value).match(
      /^\d{4}-\d{2}-\d{2}/
    )?.[0] || ""
  );
}

function isValidDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(
    `${value}T00:00:00Z`
  );

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function getDaysUntilDue(value) {
  const dateKey = getDateKey(value);

  if (!isValidDate(dateKey)) {
    return null;
  }

  const due = Date.parse(
    `${dateKey}T00:00:00Z`
  );

  const today = Date.parse(
    `${getTodayKey()}T00:00:00Z`
  );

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

function toCents(value) {
  const amount = getOptionalAmount(value);

  if (amount === null) {
    return null;
  }

  const cents = Math.round(amount * 100);

  return Number.isSafeInteger(cents)
    ? cents
    : null;
}

function getFinancialValues(account) {
  return {
    originalAmount: getOptionalAmount(
      account.valorOriginal
    ),

    paidAmount: getOptionalAmount(
      account.totalPago
    ),

    pendingBalance: getOptionalAmount(
      account.saldoPendente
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
    account.situacao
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

  switch (state) {
    case "paga":
    case "quitada":
      return {
        label: "Paga",
        className: "complete",
        group: "Paga",
      };

    case "parcial":
      return {
        label: "Parcial",
        className: "pending",
        group: "Parcial",
      };

    case "vencida":
      return {
        label: "Vencida",
        className: "overdue",
        group: "Vencida",
      };

    case "pendente":
      return {
        label: "Pendente",
        className: "pending",
        group: "Pendente",
      };

    case "a vencer":
      return {
        label: "A vencer",
        className: "pending",
        group: "AVencer",
      };

    default:
      return {
        label:
          account.situacao ||
          "Não apurado",

        className: "unknown",
        group: "NaoApurado",
      };
  }
}

// ============================================
// DISPONIBILIDADE DO PAGAMENTO
// ============================================

function getPaymentAvailability({
  account,
  financial,
  status,
}) {
  if (!account || !financial || !status) {
    return {
      enabled: false,
      reason: "Conta indisponível",
    };
  }

  if (
    account.cancelada ||
    status.group === "Cancelada"
  ) {
    return {
      enabled: false,
      reason: "Conta cancelada",
    };
  }

  if (status.group === "Paga") {
    return {
      enabled: false,
      reason: "Conta quitada",
    };
  }

  if (status.group === "NaoApurado") {
    return {
      enabled: false,
      reason: "Situação financeira não confirmada",
    };
  }

  const balance = toCents(
    financial.pendingBalance
  );

  if (balance === null) {
    return {
      enabled: false,
      reason: "Saldo pendente indisponível",
    };
  }

  if (balance <= 0) {
    return {
      enabled: false,
      reason: "Conta sem saldo pendente",
    };
  }

  if (
    !isValidId(
      Number(account.idCategoria)
    )
  ) {
    return {
      enabled: false,
      reason: "Categoria inválida",
    };
  }

  if (
    typeof finityApi.registerPayment !== "function"
  ) {
    return {
      enabled: false,
      reason: "Serviço de pagamento indisponível",
    };
  }

  return {
    enabled: true,
    reason: "Registrar pagamento realizado",
  };
}

// ============================================
// VALIDAÇÃO DO PAGAMENTO
// ============================================

function validatePaymentPayload(
  payload,
  pendingBalance
) {
  const amountCents = toCents(
    payload?.valorPago
  );

  const balanceCents = toCents(
    pendingBalance
  );

  if (
    amountCents === null ||
    balanceCents === null ||
    amountCents <= 0
  ) {
    throw new Error(
      "Informe um valor de pagamento válido."
    );
  }

  if (amountCents > balanceCents) {
    throw new Error(
      "O pagamento não pode ultrapassar o saldo pendente."
    );
  }

  const paymentDate =
    payload?.dataPagamento;

  if (!isValidDate(paymentDate)) {
    throw new Error(
      "Informe uma data de pagamento válida."
    );
  }

  if (paymentDate > getTodayKey()) {
    throw new Error(
      "A data do pagamento não pode ser futura."
    );
  }

  return {
    valorPago: amountCents / 100,
    dataPagamento: paymentDate,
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
      belongsToCompany(item, companyId) &&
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

async function loadPaymentHistory({
  id,
  companyId,
  signal,
}) {
  try {
    const response = await finityApi.payments(
      id,
      { signal }
    );

    if (!Array.isArray(response)) {
      throw new Error(
        "Formato de histórico inválido."
      );
    }

    const hasInvalidPayment = response.some(
      (payment) =>
        !belongsToCompany(
          payment,
          companyId
        ) ||
        Number(payment.idContaPagar) !== id
    );

    if (hasInvalidPayment) {
      throw new Error(
        "O histórico retornou registros incompatíveis com esta conta."
      );
    }

    return {
      payments: response,
      paymentsError: null,
    };
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }

    return {
      payments: null,

      paymentsError:
        error?.message ||
        "Não foi possível carregar os pagamentos.",
    };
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

  const [
    categories,
    centers,
    paymentHistory,
  ] = await Promise.all([
    loadOptionalResource(() =>
      finityApi.categories({ signal })
    ),

    loadOptionalResource(() =>
      finityApi.costCenters({ signal })
    ),

    loadPaymentHistory({
      id,
      companyId,
      signal,
    }),
  ]);

  return {
    account,
    categories,
    centers,

    payments: paymentHistory.payments,

    paymentsError:
      paymentHistory.paymentsError,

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
            Não foi possível obter todas
            as informações financeiras
            desta conta.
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
  if (status.group !== "Cancelada") {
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
  paymentAvailability,
  onRegisterPayment,
  onPrint,
}) {
  const navigate = useNavigate();

  const cancelled =
    status.group === "Cancelada";

  return (
    <section className="form-card quick-actions">
      <h2>Ações rápidas</h2>

      {/* EDITAR CONTA */}

      <button
        type="button"
        disabled={cancelled}
        onClick={() =>
          navigate(
            `${PAYABLES_ROUTE}/${account.id}/editar`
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
        disabled={!paymentAvailability.enabled}
        title={paymentAvailability.reason}
        onClick={onRegisterPayment}
      >
        <Banknote size={18} />

        <span>
          <strong>
            Registrar pagamento
          </strong>

          <small>
            {paymentAvailability.reason}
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
            <strong>Conta cancelada</strong>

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
// COMPONENTE: DETALHES DA CONTA
// ============================================

function PayableDetailsContent({
  id,
  companyId,
}) {
  // ==========================================
  // ESTADOS DA INTERFACE
  // ==========================================

  const [paymentOpen, setPaymentOpen] =
    useState(false);

  const [toast, setToast] =
    useState(null);

  const [paymentSaving, setPaymentSaving] =
    useState(false);

  const [awaitingRefresh, setAwaitingRefresh] =
    useState(false);

  const paymentLock = useRef(false);

  const previousData = useRef(null);

  // ==========================================
  // CARREGAMENTO
  // ==========================================

  const loader = useCallback(
    ({ signal }) =>
      loadPageData({
        id,
        companyId,
        signal,
      }),
    [id, companyId]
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
  }, [data, id, companyId]);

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

  const showAccount =
    !loading &&
    !error &&
    Boolean(
      account &&
      financial &&
      status
    );

  const refreshingAfterPayment =
    awaitingRefresh &&
    data === previousData.current;

  const paymentAvailability =
    paymentSaving ||
    refreshingAfterPayment ||
    loading
      ? {
          enabled: false,
          reason: "Atualizando informações",
        }
      : getPaymentAvailability({
          account,
          financial,
          status,
        });

  // ==========================================
  // NOTIFICAÇÕES
  // ==========================================

  const closeToast = useCallback(() => {
    setToast(null);
  }, []);

  // ==========================================
  // IMPRESSÃO
  // ==========================================

  function handlePrint() {
    if (!showAccount) {
      return;
    }

    window.print();
  }

  // ==========================================
  // ABRIR MODAL DE PAGAMENTO
  // ==========================================

  function handleOpenPayment() {
    if (
      !showAccount ||
      !paymentAvailability.enabled ||
      paymentLock.current
    ) {
      return;
    }

    setPaymentOpen(true);
  }

  // ==========================================
  // FECHAR MODAL DE PAGAMENTO
  // ==========================================

  function handleClosePayment() {
    if (paymentLock.current) {
      return;
    }

    setPaymentOpen(false);
  }

  // ==========================================
  // REGISTRAR PAGAMENTO REAL
  // ==========================================

  async function handleRegisterPayment(
    accountId,
    payload
  ) {
    if (paymentLock.current) {
      throw new Error(
        "Já existe um pagamento em processamento."
      );
    }

    if (
      !paymentOpen ||
      !showAccount ||
      Number(accountId) !== id ||
      !paymentAvailability.enabled
    ) {
      throw new Error(
        "Não é possível registrar o pagamento desta conta."
      );
    }

    // Valida novamente a sessão.

    const currentSession = getSession();

    if (
      !currentSession?.token ||
      Number(currentSession.idEmpresa) !== companyId ||
      !isValidId(
        Number(currentSession.idUsuario)
      )
    ) {
      throw new Error(
        "Sua sessão foi alterada ou expirou. Faça login novamente."
      );
    }

    // Bloqueia envios simultâneos pela interface.

    paymentLock.current = true;

    setPaymentSaving(true);

    try {
      // Consulta novamente a conta antes
      // de registrar o pagamento.

      const currentAccount =
        await finityApi.payable(id);

      if (
        !currentAccount ||
        Number(currentAccount.id) !== id ||
        !belongsToCompany(
          currentAccount,
          companyId
        )
      ) {
        throw new Error(
          "Não foi possível confirmar os dados da conta."
        );
      }

      const currentFinancial =
        getFinancialValues(currentAccount);

      const currentStatus =
        getPayableStatus(currentAccount);

      const availability =
        getPaymentAvailability({
          account: currentAccount,
          financial: currentFinancial,
          status: currentStatus,
        });

      if (!availability.enabled) {
        throw new Error(
          availability.reason
        );
      }

      // Valida o pagamento utilizando
      // o saldo mais recente da API.

      const payment =
        validatePaymentPayload(
          payload,
          currentFinancial.pendingBalance
        );

      // Envia o mesmo contrato utilizado
      // pelo aplicativo mobile.

      await finityApi.registerPayment(
        id,
        {
          idCategoria:
            currentAccount.idCategoria,

          idCentroCusto:
            currentAccount.idCentroCusto,

          valorPago:
            payment.valorPago,

          dataPagamento:
            payment.dataPagamento,
        }
      );

      // Bloqueia novos pagamentos até
      // que os dados sejam atualizados.

      previousData.current = data;

      setAwaitingRefresh(true);

      // Fecha o modal após confirmação
      // de sucesso da API.

      setPaymentOpen(false);

      setToast({
        type: "success",

        title: "Pagamento registrado",

        message:
          "O pagamento foi registrado com sucesso.",
      });

      // Atualiza conta, saldo e histórico.

      reload();
    } finally {
      paymentLock.current = false;

      setPaymentSaving(false);
    }
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="form-page detail-page payable-details-page">
      <PayableDetailsHeading />

      <ApiFeedback
        loading={loading}
        error={error}
        onRetry={reload}
      />

      {!loading &&
        !error &&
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

          {refreshingAfterPayment && (
            <div
              className="detail-info-banner"
              role="status"
            >
              <Info size={16} />

              <span>
                Atualizando o saldo e
                o histórico de pagamentos.
              </span>
            </div>
          )}

          <div className="detail-grid">
            {/* CONTEÚDO PRINCIPAL */}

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

              {/* HISTÓRICO REAL */}

              <PaymentHistory
                payments={
                  data?.payments ?? null
                }

                totalPaid={
                  financial.paidAmount
                }

                pendingBalance={
                  financial.pendingBalance
                }

                loading={false}

                error={
                  data?.paymentsError ?? null
                }

                onRetry={reload}

                onRegisterPayment={
                  handleOpenPayment
                }

                canRegisterPayment={
                  paymentAvailability.enabled
                }
              />
            </div>

            {/* BARRA LATERAL */}

            <aside className="detail-aside">
              <PayableQuickActions
                account={account}

                status={status}

                paymentAvailability={
                  paymentAvailability
                }

                onRegisterPayment={
                  handleOpenPayment
                }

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

      {/* MODAL DE PAGAMENTO REAL */}

      {paymentOpen && account && financial && (
        <PaymentModal
          key={`payment-${account.id}`}

          open={paymentOpen}

          account={account}

          pendingBalance={
            financial.pendingBalance
          }

          onClose={handleClosePayment}

          onSave={handleRegisterPayment}
        />
      )}

      {/* NOTIFICAÇÕES */}

      {toast && (
        <Toast
          type={toast.type}

          title={toast.title}

          message={toast.message}

          duration={4000}

          onClose={closeToast}
        />
      )}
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
    Boolean(session?.token) &&
    isValidId(companyId);

  const validAccountId =
    /^\d+$/.test(routeId || "") &&
    isValidId(id);

  if (
    !validCompany ||
    !validAccountId
  ) {
    return (
      <section className="form-page detail-page payable-details-page">
        <PayableDetailsHeading />

        <ApiFeedback
          loading={false}

          error={
            !validCompany
              ? "Sua sessão não foi identificada. Faça login novamente."
              : "Identificação da conta inválida."
          }
        />

        <PayableEmptyState />
      </section>
    );
  }

  return (
    <PayableDetailsContent
      key={`${companyId}-${id}`}
      id={id}
      companyId={companyId}
    />
  );
}