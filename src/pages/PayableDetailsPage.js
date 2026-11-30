
import {
  useCallback,
  useState,
  useRef,
} from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  CalendarDays,
  CalendarClock,
  Building2,
  Tag,
  FileText,
  Pencil,
  Printer,
  CheckCircle2,
  Ban,
  Info,
  SearchX,
  History,
  Hash,
  Clock3,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import PaymentModal from "../components/finance/PaymentModal";
import PaymentHistory from "../components/finance/PaymentHistory";
import PaymentTracker from "../components/finance/PaymentTracker";
import Skeleton from "../components/ui/Skeleton";
import Toast from "../components/ui/Toast";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";

import {
  asArray,
  formatDate,
} from "../utils/finance";

import "../styles/forms.css";
import "../styles/ui.css";
import "../styles/financial-track.css";

// ============================================
// CONSTANTES
// ============================================

const PAYABLES_ROUTE = "/contas-a-pagar";

const PAYABLE_STATUSES = {
  paga: {
    label: "Paga",
    group: "Paga",
    className: "complete",
  },

  quitada: {
    label: "Paga",
    group: "Paga",
    className: "complete",
  },

  parcial: {
    label: "Parcial",
    group: "Parcial",
    className: "pending",
  },

  vencida: {
    label: "Vencida",
    group: "Vencida",
    className: "overdue",
  },

  pendente: {
    label: "Pendente",
    group: "Pendente",
    className: "pending",
  },

  "a vencer": {
    label: "A vencer",
    group: "AVencer",
    className: "pending",
  },

  cancelada: {
    label: "Cancelada",
    group: "Cancelada",
    className: "cancelled",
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

function isValidAccount(account, id, companyId) {
  return (
    Boolean(account) &&
    Number(account.id) === id &&
    belongsToCompany(account, companyId)
  );
}

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function formatAccountId(id) {
  return `#${String(id).padStart(5, "0")}`;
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
  return (
    String(value ?? "").match(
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
// INFORMAÇÕES FINANCEIRAS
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

function getPayableStatus(account) {
  const state = normalizeText(
    account.situacao
  );

  if (
    account.cancelada ||
    state === "cancelada"
  ) {
    return PAYABLE_STATUSES.cancelada;
  }

  return PAYABLE_STATUSES[state] ?? {
    label:
      account.situacao ||
      "Não apurado",

    group: "NaoApurado",
    className: "unknown",
  };
}

// ============================================
// DISPONIBILIDADE DO PAGAMENTO
// ============================================

function paymentUnavailable(reason) {
  return {
    enabled: false,
    reason,
  };
}

function getPaymentAvailability({
  account,
  financial,
  status,
}) {
  if (!account || !financial || !status) {
    return paymentUnavailable(
      "Conta indisponível"
    );
  }

  if (
    account.cancelada ||
    status.group === "Cancelada"
  ) {
    return paymentUnavailable(
      "Conta cancelada"
    );
  }

  if (status.group === "Paga") {
    return paymentUnavailable(
      "Conta totalmente quitada"
    );
  }

  if (status.group === "NaoApurado") {
    return paymentUnavailable(
      "Situação financeira não confirmada"
    );
  }

  const balance = toCents(
    financial.pendingBalance
  );

  if (balance === null) {
    return paymentUnavailable(
      "Saldo pendente indisponível"
    );
  }

  if (balance <= 0) {
    return paymentUnavailable(
      "Conta sem saldo pendente"
    );
  }

  if (
    !isValidId(
      Number(account.idCategoria)
    )
  ) {
    return paymentUnavailable(
      "Categoria inválida"
    );
  }

  if (
    typeof finityApi.registerPayment !==
    "function"
  ) {
    return paymentUnavailable(
      "Serviço de pagamento indisponível"
    );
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

function getRelatedName(
  collection,
  id,
  companyId
) {
  if (!isValidId(Number(id))) {
    return "Não informado";
  }

  const item = asArray(collection).find(
    (entry) =>
      belongsToCompany(entry, companyId) &&
      Number(entry.id) === Number(id)
  );

  return (
    item?.nome ||
    `Registro #${id}`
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
    !isValidAccount(
      account,
      id,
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
      !Array.isArray(categories) ||
      !Array.isArray(centers),
  };
}

// ============================================
// CABEÇALHO
// ============================================

function TrackHeading({
  account,
  status,
  busy = false,
  onPrint,
}) {
  const canEdit =
    Boolean(account && status) &&
    status.group !== "Cancelada" &&
    !busy;

  return (
    <header className="track-page-heading animate-slide-up">
      <div className="track-heading-content">
        <div className="track-eyebrow">
          <CalendarClock size={15} />

          Acompanhamento financeiro
        </div>

        <h1>
          {account?.descricao ||
            "Detalhes da conta a pagar"}
        </h1>

        <p>
          {account
            ? `Conta a pagar ${formatAccountId(
                account.id
              )} · Acompanhe seu compromisso financeiro.`
            : "Consulte os dados do compromisso financeiro."}
        </p>
      </div>

      {account && (
        <div className="track-heading-actions">
          <button
            type="button"
            className="track-secondary-button"
            onClick={onPrint}
            disabled={busy}
          >
            <Printer size={17} />

            Imprimir
          </button>

          {canEdit && (
            <Link
              className="track-secondary-button"
              to={`${PAYABLES_ROUTE}/${account.id}/editar`}
            >
              <Pencil size={16} />

              Editar conta
            </Link>
          )}
        </div>
      )}
    </header>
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
    <div className="track-panel-heading">
      <div className="track-panel-icon">
        <Icon size={20} />
      </div>

      <div>
        <h2>{title}</h2>

        {description && (
          <p>{description}</p>
        )}
      </div>
    </div>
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
    <div className="track-detail-field">
      <div
        className="track-field-icon"
        aria-hidden="true"
      >
        <Icon size={18} />
      </div>

      <div className="track-field-content">
        <dt>{label}</dt>

        <dd>{children}</dd>
      </div>
    </div>
  );
}

// ============================================
// INFORMAÇÕES DA CONTA
// ============================================

function PayableInformation({
  account,
  categoryName,
  centerName,
}) {
  return (
    <section className="track-panel track-information animate-slide-up animation-delay-2">
      <PanelHeading
        icon={FileText}
        title="Informações da conta"
        description="Identificação e classificação do compromisso."
      />

      <dl className="track-detail-fields">
        <DetailField
          icon={Tag}
          label="Categoria"
        >
          {categoryName}
        </DetailField>

        <DetailField
          icon={Building2}
          label="Centro de custo"
        >
          {centerName}
        </DetailField>

        <DetailField
          icon={CalendarDays}
          label="Data de emissão"
        >
          {account.dataEmissao
            ? formatDate(account.dataEmissao)
            : "Não informada"}
        </DetailField>

        <DetailField
          icon={Hash}
          label="Identificação"
        >
          {formatAccountId(account.id)}
        </DetailField>

        <DetailField
          icon={Clock3}
          label="Data de cadastro"
        >
          {formatDateTime(
            account.dataCadastro
          )}
        </DetailField>
      </dl>
    </section>
  );
}

// ============================================
// HISTÓRICO DA CONTA
// ============================================

function TimelineItem({
  icon: Icon,
  title,
  date,
  description,
  variant = "success",
}) {
  return (
    <li
      className={`track-timeline-item ${variant}`}
    >
      <div
        className="track-timeline-marker"
        aria-hidden="true"
      >
        <Icon size={17} />
      </div>

      <div className="track-timeline-content">
        <strong>{title}</strong>

        <span>{date}</span>

        {description && (
          <p>{description}</p>
        )}
      </div>
    </li>
  );
}

function PayableHistory({
  account,
  status,
}) {
  return (
    <section className="track-panel track-history animate-slide-up animation-delay-3">
      <PanelHeading
        icon={History}
        title="Histórico da conta"
        description="Ciclo de vida do compromisso."
      />

      <ol className="track-timeline">
        <TimelineItem
          icon={CheckCircle2}
          title="Conta cadastrada"
          date={formatDateTime(
            account.dataCadastro
          )}
          description="Compromisso financeiro registrado no sistema."
        />

        {status.group === "Cancelada" && (
          <TimelineItem
            icon={Ban}
            title="Conta cancelada"
            date={
              account.dataCancelamento
                ? formatDateTime(
                    account.dataCancelamento
                  )
                : "Data não disponibilizada"
            }
            variant="error"
          />
        )}
      </ol>

      <div className="track-history-footer">
        <Info size={14} />

        <span>
          São exibidos somente os eventos
          disponibilizados pela API.
        </span>
      </div>
    </section>
  );
}

// ============================================
// AVISOS
// ============================================

function TrackNotice({
  children,
  variant = "info",
}) {
  const Icon =
    variant === "cancelled"
      ? Ban
      : Info;

  return (
    <div
      className={`track-notice ${variant}`}
      role="status"
    >
      <Icon size={18} />

      <div>{children}</div>
    </div>
  );
}

function CancellationNotice({ status }) {
  if (status.group !== "Cancelada") {
    return null;
  }

  return (
    <TrackNotice variant="cancelled">
      <strong>Conta cancelada</strong>

      <p>
        Esta conta foi cancelada.
        As ações de edição e pagamento
        estão indisponíveis.
      </p>
    </TrackNotice>
  );
}

// ============================================
// ESTADO DE CARREGAMENTO
// ============================================

function TrackSkeleton() {
  return (
    <div
      className="track-skeleton"
      role="status"
      aria-label="Carregando detalhes da conta"
    >
      <div className="track-skeleton-hero">
        <div className="track-skeleton-header">
          <Skeleton
            width="100px"
            height="30px"
          />

          <Skeleton
            variant="rounded"
            width="70px"
            height="26px"
          />
        </div>

        <div className="track-skeleton-overview">
          <div>
            <Skeleton
              width="120px"
              height="14px"
            />

            <Skeleton
              width="65%"
              height="46px"
            />

            <Skeleton
              variant="rounded"
              width="145px"
              height="28px"
            />
          </div>

          <Skeleton
            variant="rounded"
            height="112px"
          />
        </div>

        <Skeleton
          width="180px"
          height="14px"
        />

        <Skeleton
          variant="rounded"
          height="10px"
        />

        <div className="track-skeleton-header">
          <Skeleton
            width="110px"
            height="32px"
          />

          <Skeleton
            width="110px"
            height="32px"
          />
        </div>
      </div>

      <div className="track-details-grid">
        <div className="track-panel track-skeleton-panel">
          <Skeleton
            width="190px"
            height="22px"
          />

          {Array.from(
            { length: 4 },
            (_, index) => (
              <div
                className="track-skeleton-field"
                key={index}
              >
                <Skeleton
                  variant="rounded"
                  width="40px"
                  height="40px"
                />

                <div>
                  <Skeleton
                    width="100px"
                    height="12px"
                  />

                  <Skeleton
                    width="75%"
                    height="16px"
                  />
                </div>
              </div>
            )
          )}
        </div>

        <div className="track-panel track-skeleton-panel">
          <Skeleton
            width="160px"
            height="22px"
          />

          <Skeleton
            variant="rounded"
            height="100px"
          />
        </div>
      </div>

      <div className="track-panel track-skeleton-panel">
        <Skeleton
          width="210px"
          height="22px"
        />

        <Skeleton
          variant="rounded"
          height="60px"
        />
      </div>
    </div>
  );
}

// ============================================
// ESTADO VAZIO
// ============================================

function PayableEmptyState() {
  return (
    <section className="track-panel">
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
          <ArrowLeft size={16} />

          Voltar para contas a pagar
        </Link>
      </div>
    </section>
  );
}

// ============================================
// RODAPÉ
// ============================================

function TrackFooter() {
  return (
    <footer className="track-page-footer">
      <Link
        className="track-back-link"
        to={PAYABLES_ROUTE}
      >
        <ArrowLeft size={16} />

        Voltar para contas a pagar
      </Link>

      <span>
        Finity · Acompanhamento financeiro
      </span>
    </footer>
  );
}

// ============================================
// CONTEÚDO DA PÁGINA
// ============================================

function PayableDetailsContent({
  id,
  companyId,
}) {
  const [paymentOpen, setPaymentOpen] =
    useState(false);

  const [paymentSaving, setPaymentSaving] =
    useState(false);

  const [awaitingRefresh, setAwaitingRefresh] =
    useState(false);

  const [paymentNeedsReview, setPaymentNeedsReview] =
    useState(false);

  const [toast, setToast] =
    useState(null);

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
  // DADOS DA CONTA
  // ==========================================

  const account = isValidAccount(
    data?.account,
    id,
    companyId
  )
    ? data.account
    : null;

  const financial = account
    ? getFinancialValues(account)
    : null;

  const status = account
    ? getPayableStatus(account)
    : null;

  const categoryName = getRelatedName(
    data?.categories,
    account?.idCategoria,
    companyId
  );

  const centerName = getRelatedName(
    data?.centers,
    account?.idCentroCusto,
    companyId
  );

  const daysUntilDue = getDaysUntilDue(
    account?.dataVencimento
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

  const busy =
    loading ||
    paymentSaving ||
    refreshingAfterPayment;

  const paymentAvailability =
    paymentNeedsReview
      ? paymentUnavailable(
          "Confira o histórico antes de registrar outro pagamento."
        )
      : busy
        ? paymentUnavailable(
            "Atualizando informações"
          )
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
    if (!showAccount || busy) {
      return;
    }

    window.print();
  }

  // ==========================================
  // CONTROLE DO MODAL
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

  function handleClosePayment() {
    if (paymentLock.current) {
      return;
    }

    setPaymentOpen(false);
  }

  // ==========================================
  // ATUALIZAÇÃO APÓS PAGAMENTO
  // ==========================================

  function refreshAfterPayment() {
    previousData.current = data;

    setAwaitingRefresh(true);

    setPaymentOpen(false);

    reload();
  }

  function handleConfirmReview() {
    if (
      !showAccount ||
      busy ||
      !Array.isArray(data?.payments) ||
      data?.paymentsError
    ) {
      return;
    }

    setPaymentNeedsReview(false);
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

    const currentSession = getSession();

    if (
      !currentSession?.token ||
      Number(currentSession.idEmpresa) !==
        companyId ||
      !isValidId(
        Number(currentSession.idUsuario)
      )
    ) {
      throw new Error(
        "Sua sessão foi alterada ou expirou. Faça login novamente."
      );
    }

    paymentLock.current = true;

    setPaymentSaving(true);

    try {
      // Consulta novamente a conta
      // antes de registrar o pagamento.

      const currentAccount =
        await finityApi.payable(id);

      if (
        !isValidAccount(
          currentAccount,
          id,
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

      const payment =
        validatePaymentPayload(
          payload,
          currentFinancial.pendingBalance
        );

      // Confirma que a sessão continua
      // sendo a mesma antes do envio.

      const latestSession = getSession();

      if (
        !latestSession?.token ||
        Number(latestSession.idEmpresa) !==
          companyId ||
        Number(latestSession.idUsuario) !==
          Number(currentSession.idUsuario)
      ) {
        throw new Error(
          "Sua sessão foi alterada. Faça login novamente."
        );
      }

      try {
        // Mantém o contrato atual da API.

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
      } catch (paymentError) {
        // Não assume que o pagamento falhou.
        // A API pode ter processado a operação
        // antes de ocorrer uma falha de conexão.

        setPaymentNeedsReview(true);

        setToast({
          type: "warning",

          title: "Confira o pagamento",

          message:
            paymentError?.message ||
            "Não foi possível confirmar o resultado da operação.",
        });

        refreshAfterPayment();

        return;
      }

      setToast({
        type: "success",

        title: "Pagamento registrado",

        message:
          "O pagamento foi registrado com sucesso.",
      });

      refreshAfterPayment();
    } finally {
      paymentLock.current = false;

      setPaymentSaving(false);
    }
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="financial-track-page">
      <TrackHeading
        account={showAccount ? account : null}
        status={status}
        busy={busy || paymentOpen}
        onPrint={handlePrint}
      />

      {loading && (
        <TrackSkeleton />
      )}

      {!loading && error && (
        <ApiFeedback
          loading={false}
          error={error}
          onRetry={reload}
        />
      )}

      {!loading &&
        !error &&
        !account && (
          <PayableEmptyState />
        )}

      {showAccount && (
        <>
          {data?.partialData && (
            <TrackNotice>
              Algumas informações
              complementares não puderam
              ser carregadas.
            </TrackNotice>
          )}

          {refreshingAfterPayment && (
            <TrackNotice>
              Atualizando o saldo e
              o histórico de pagamentos.
            </TrackNotice>
          )}

          {paymentNeedsReview && (
            <TrackNotice variant="warning">
              <strong>
                Pagamento aguardando conferência
              </strong>

              <p>
                Confira o saldo e o histórico
                atualizado para evitar um
                pagamento duplicado.
              </p>

              <div className="track-review-actions">
                <button
                  type="button"
                  className="track-secondary-button"
                  onClick={reload}
                  disabled={busy}
                >
                  Atualizar dados
                </button>

                <button
                  type="button"
                  className="track-secondary-button"
                  onClick={handleConfirmReview}
                  disabled={
                    busy ||
                    !Array.isArray(
                      data?.payments
                    ) ||
                    Boolean(data?.paymentsError)
                  }
                >
                  Já conferi o histórico
                </button>
              </div>
            </TrackNotice>
          )}

          <PaymentTracker
            account={account}
            financial={financial}
            status={status}
            daysUntilDue={daysUntilDue}
            paymentAvailability={
              paymentAvailability
            }
            onRegisterPayment={
              handleOpenPayment
            }
          />

          <CancellationNotice
            status={status}
          />

          <div className="track-details-grid">
            <PayableInformation
              account={account}
              categoryName={categoryName}
              centerName={centerName}
            />

            <PayableHistory
              account={account}
              status={status}
            />
          </div>

          <div className="track-payments-section animate-slide-up animation-delay-4">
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

          <TrackFooter />
        </>
      )}

      {paymentOpen &&
        account &&
        financial && (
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
      <section className="financial-track-page">
        <TrackHeading />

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
