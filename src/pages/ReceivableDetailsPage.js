
import {
  useCallback,
  useMemo,
  useRef,
  useState,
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
  Receipt,
  ArrowUpRight,
  RefreshCw,
  ArrowDownLeft,
  History,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import ReceiptModal from "../components/finance/ReceiptModal";
import ReceiptHistory from "../components/finance/ReceiptHistory";
import ReceivableOverview from "../components/finance/ReceivableOverview";
import Toast from "../components/ui/Toast";
import Skeleton from "../components/ui/Skeleton";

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
import "../styles/receivable-details.css";

// ============================================
// CONSTANTES
// ============================================

const RECEIVABLES_ROUTE = "/contas-a-receber";

const EDITABLE_STATUSES = [
  "pendente",
  "a vencer",
  "vencida",
  "parcial",
];

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function isValidId(value) {
  const id = Number(value);

  return (
    Number.isSafeInteger(id) &&
    id > 0 &&
    id <= 2147483647
  );
}

function belongsToCompany(item, companyId) {
  return Number(item?.idEmpresa) === companyId;
}

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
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

  return Number.isFinite(amount) && amount >= 0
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

function formatOptionalCurrency(value) {
  return value === null || value === undefined
    ? "—"
    : formatCurrency(value);
}

function formatAccountCode(id) {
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

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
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
  const dateKey = String(value ?? "")
    .match(/^\d{4}-\d{2}-\d{2}/)?.[0];

  if (!dateKey || !isValidDate(dateKey)) {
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

function getRelatedName(items, id, companyId) {
  if (!isValidId(id)) {
    return "Não informado";
  }

  const item = asArray(items).find(
    (entry) =>
      Number(entry.id) === Number(id) &&
      belongsToCompany(entry, companyId)
  );

  return item?.nome || "Não identificado";
}

// ============================================
// INFORMAÇÕES FINANCEIRAS
// ============================================

function getFinancialValues(account) {
  return {
    originalAmount: getOptionalAmount(
      account.valorOriginal
    ),

    receivedAmount: getOptionalAmount(
      account.totalRecebido
    ),

    pendingBalance: getOptionalAmount(
      account.saldoPendente
    ),
  };
}

// ============================================
// STATUS DA CONTA
// ============================================

function getReceivableStatus(account) {
  const state = normalizeText(account.situacao);

  if (account.cancelada || state === "cancelada") {
    return {
      label: "Cancelada",
      group: "Cancelada",
      className: "cancelled",
      icon: Ban,
    };
  }

  if (state === "recebida" || state === "quitada") {
    return {
      label: "Recebida",
      group: "Recebida",
      className: "complete",
      icon: CheckCircle2,
    };
  }

  if (state === "parcial") {
    return {
      label: "Parcial",
      group: "Parcial",
      className: "pending",
      icon: Clock3,
    };
  }

  if (state === "vencida") {
    return {
      label: "Vencida",
      group: "Vencida",
      className: "overdue",
      icon: CalendarClock,
    };
  }

  if (state === "pendente" || state === "a vencer") {
    const balance = getOptionalAmount(
      account.saldoPendente
    );

    const days = getDaysUntilDue(
      account.dataVencimento
    );

    if (
      balance !== null &&
      balance > 0 &&
      days !== null
    ) {
      if (days < 0) {
        return {
          label: "Vencida",
          group: "Vencida",
          className: "overdue",
          icon: CalendarClock,
        };
      }

      return {
        label:
          days === 0
            ? "Vence hoje"
            : days === 1
              ? "Vence amanhã"
              : `Faltam ${days} dias`,

        group: "Pendente",
        className: "pending",
        icon: Clock3,
      };
    }

    return {
      label: "Pendente",
      group: "Pendente",
      className: "pending",
      icon: Clock3,
    };
  }

  return {
    label: account.situacao || "Não apurado",
    group: "NaoApurado",
    className: "unknown",
    icon: Info,
  };
}

// ============================================
// DISPONIBILIDADE DAS OPERAÇÕES
// ============================================

function unavailable(reason) {
  return {
    allowed: false,
    reason,
  };
}

function available(reason) {
  return {
    allowed: true,
    reason,
  };
}

function getEditAvailability({
  account,
  financial,
  status,
  busy = false,
}) {
  if (busy) {
    return unavailable(
      "Aguarde a atualização da conta"
    );
  }

  if (!account || !financial || !status) {
    return unavailable("Conta indisponível");
  }

  if (
    account.cancelada ||
    status.group === "Cancelada"
  ) {
    return unavailable("Conta cancelada");
  }

  const received = toCents(
    financial.receivedAmount
  );

  const pending = toCents(
    financial.pendingBalance
  );

  if (
    status.group === "Recebida" ||
    pending === 0
  ) {
    return unavailable(
      "Conta totalmente recebida"
    );
  }

  if (received === null || pending === null) {
    return unavailable(
      "Informações financeiras indisponíveis"
    );
  }

  if (
    !EDITABLE_STATUSES.includes(
      normalizeText(account.situacao)
    )
  ) {
    return unavailable(
      "Situação não permite edição"
    );
  }

  if (
    typeof finityApi.updateReceivable !== "function"
  ) {
    return unavailable(
      "Serviço de atualização indisponível"
    );
  }

  if (status.group === "Parcial" || received > 0) {
    return available(
      "Editar informações permitidas"
    );
  }

  return available(
    "Alterar informações da conta"
  );
}

function getReceiptAvailability({
  account,
  financial,
  status,
  busy = false,
}) {
  if (busy) {
    return unavailable(
      "Atualizando informações..."
    );
  }

  if (!account || !financial || !status) {
    return unavailable("Conta indisponível");
  }

  if (status.group === "Cancelada") {
    return unavailable("Conta cancelada");
  }

  if (status.group === "Recebida") {
    return unavailable(
      "Conta totalmente recebida"
    );
  }

  if (status.group === "NaoApurado") {
    return unavailable(
      "Situação não identificada"
    );
  }

  if (financial.pendingBalance === null) {
    return unavailable(
      "Saldo pendente indisponível"
    );
  }

  if (financial.pendingBalance <= 0) {
    return unavailable(
      "Conta sem saldo pendente"
    );
  }

  if (!isValidId(account.idCategoria)) {
    return unavailable(
      "Categoria não identificada"
    );
  }

  if (
    typeof finityApi.registerReceipt !== "function"
  ) {
    return unavailable("Serviço indisponível");
  }

  return available(
    "Registrar entrada de dinheiro"
  );
}

// ============================================
// VALIDAÇÃO DO RECEBIMENTO
// ============================================

function validateReceiptPayload(receipt, financial) {
  const amount = toCents(
    receipt?.valorRecebido
  );

  const balance = toCents(
    financial.pendingBalance
  );

  if (amount === null || amount <= 0) {
    return "Informe um valor de recebimento válido.";
  }

  if (balance === null || balance <= 0) {
    return "A conta não possui saldo disponível.";
  }

  if (amount > balance) {
    return "O valor recebido é superior ao saldo pendente atualizado.";
  }

  if (!isValidDate(receipt.dataRecebimento)) {
    return "Informe uma data de recebimento válida.";
  }

  if (receipt.dataRecebimento > getTodayKey()) {
    return "A data do recebimento não pode ser futura.";
  }

  return null;
}

// ============================================
// CARREGAMENTO DOS RECURSOS
// ============================================

async function loadOptionalResource(request) {
  try {
    return {
      data: await request(),
      error: null,
    };
  } catch (error) {
    if (error?.name === "AbortError") {
      throw error;
    }

    return {
      data: null,

      error:
        error?.message ||
        "Não foi possível carregar as informações.",
    };
  }
}

async function loadReceiptHistory({
  id,
  companyId,
  signal,
}) {
  return loadOptionalResource(async () => {
    const receipts = await finityApi.receipts(
      id,
      { signal }
    );

    if (!Array.isArray(receipts)) {
      throw new Error(
        "O histórico retornado pela API é inválido."
      );
    }

    const validReceipts = receipts.every(
      (receipt) =>
        isValidId(receipt?.id) &&
        belongsToCompany(receipt, companyId) &&
        Number(receipt.idContaReceber) === id
    );

    if (!validReceipts) {
      throw new Error(
        "O histórico contém registros incompatíveis com esta conta."
      );
    }

    return receipts;
  });
}

async function loadPageData({
  id,
  companyId,
  signal,
}) {
  const account = await finityApi.receivable(
    id,
    { signal }
  );

  if (
    !account ||
    Number(account.id) !== id ||
    !belongsToCompany(account, companyId)
  ) {
    throw new Error(
      "A conta não foi encontrada ou não pertence à sua empresa."
    );
  }

  const [
    categories,
    costCenters,
    receipts,
  ] = await Promise.all([
    loadOptionalResource(
      () => finityApi.categories({ signal })
    ),

    loadOptionalResource(
      () => finityApi.costCenters({ signal })
    ),

    loadReceiptHistory({
      id,
      companyId,
      signal,
    }),
  ]);

  return {
    account,

    categories: categories.data,

    costCenters: costCenters.data,

    receipts: receipts.data,

    receiptsError: receipts.error,

    partialData: Boolean(
      categories.error || costCenters.error
    ),
  };
}

// ============================================
// COMPONENTE: CABEÇALHO
// ============================================

function ReceivableDetailsHeading({
  account,
  onPrint,
  onEdit,
  editAvailability,
}) {
  return (
    <header className="receive-heading animate-fade-in">
      <div className="receive-heading-content">
        <span className="receive-eyebrow">
          <ArrowDownLeft size={16} />

          Acompanhamento de receitas
        </span>

        <h1>
          {account?.descricao ||
            "Detalhes da conta a receber"}
        </h1>

        <p>
          {account
            ? `Conta a receber ${formatAccountCode(account.id)}`
            : "Acompanhe suas receitas e recebimentos."}
        </p>
      </div>

      <div className="receive-heading-actions">
        <Link
          to={RECEIVABLES_ROUTE}
          className="finity-btn finity-btn-secondary"
        >
          <ArrowLeft size={17} />

          Voltar
        </Link>

        {account && (
          <>
            <button
              type="button"
              className="finity-btn finity-btn-secondary"
              onClick={onPrint}
            >
              <Printer size={17} />

              Imprimir
            </button>

            <button
              type="button"
              className="finity-btn finity-btn-secondary"
              onClick={onEdit}
              disabled={!editAvailability?.allowed}
              title={editAvailability?.reason}
            >
              <Pencil size={17} />

              Editar
            </button>
          </>
        )}
      </div>
    </header>
  );
}

// ============================================
// COMPONENTE: CABEÇALHO DOS PAINÉIS
// ============================================

function ReceivePanelHeading({
  icon: Icon,
  title,
  description,
  children,
}) {
  return (
    <div className="receive-panel-heading">
      <div className="receive-panel-icon">
        <Icon size={21} />
      </div>

      <div className="receive-panel-heading-text">
        <h2>{title}</h2>

        {description && (
          <p>{description}</p>
        )}
      </div>

      {children}
    </div>
  );
}

// ============================================
// COMPONENTE: CAMPO DE INFORMAÇÃO
// ============================================

function DetailField({
  label,
  value,
  icon: Icon,
}) {
  return (
    <div className="receive-detail-field">
      <div className="receive-field-icon">
        {Icon && <Icon size={18} />}
      </div>

      <div className="receive-field-content">
        <dt>{label}</dt>

        <dd>
          {value ?? "Não informado"}
        </dd>
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE: INFORMAÇÕES DA CONTA
// ============================================

function ReceivableInformation({
  account,
  status,
  categoryName,
  costCenterName,
}) {
  return (
    <section className="receive-panel receive-information-panel">
      <ReceivePanelHeading
        icon={FileText}
        title="Informações da conta"
        description="Identificação e classificação financeira."
      />

      <div className="receive-description">
        <span>Descrição da receita</span>

        <p>
          {account.descricao ||
            "Nenhuma descrição informada."}
        </p>
      </div>

      <dl className="receive-detail-fields">
        <DetailField
          label="Código da conta"
          value={formatAccountCode(account.id)}
          icon={FileText}
        />

        <DetailField
          label="Tipo de operação"
          value="Receita"
          icon={Wallet}
        />

        <DetailField
          label="Data de emissão"
          value={formatDate(account.dataEmissao)}
          icon={CalendarDays}
        />

        <DetailField
          label="Data de vencimento"
          value={formatDate(account.dataVencimento)}
          icon={CalendarClock}
        />

        <DetailField
          label="Categoria"
          value={categoryName}
          icon={Tag}
        />

        <DetailField
          label="Centro de custo"
          value={costCenterName}
          icon={Building2}
        />

        <DetailField
          label="Situação"
          value={status.label}
          icon={Clock3}
        />

        <DetailField
          label="Data de cadastro"
          value={formatDateTime(account.dataCadastro)}
          icon={CalendarDays}
        />
      </dl>
    </section>
  );
}

// ============================================
// COMPONENTE: AVISOS
// ============================================

function ReceiveNotice({
  icon: Icon = Info,
  variant = "info",
  title,
  children,
  role = "status",
}) {
  return (
    <div
      className={`receive-info-banner ${variant}`}
      role={role}
    >
      <Icon size={19} />

      <div className="receive-notice-content">
        {title && (
          <strong>{title}</strong>
        )}

        {children}
      </div>
    </div>
  );
}

function CancellationNotice({ status }) {
  if (status.group !== "Cancelada") {
    return null;
  }

  return (
    <ReceiveNotice
      icon={Ban}
      variant="cancelled"
      title="Conta cancelada"
    >
      <p>
        Esta conta foi cancelada e não está
        disponível para novos recebimentos.
      </p>
    </ReceiveNotice>
  );
}

// ============================================
// COMPONENTE: CONFERÊNCIA DE RECEBIMENTO
// ============================================

function ReceiptReviewNotice({
  disabled,
  onConfirm,
}) {
  return (
    <ReceiveNotice
      variant="warning"
      title="Confira o último recebimento"
      role="alert"
    >
      <p>
        Verifique se o último recebimento aparece
        no histórico antes de realizar outra
        operação.
      </p>

      <button
        type="button"
        className="finity-btn finity-btn-secondary"
        onClick={onConfirm}
        disabled={disabled}
      >
        <CheckCircle2 size={16} />

        Conferi o histórico
      </button>
    </ReceiveNotice>
  );
}

// ============================================
// COMPONENTE: ITEM DA LINHA DO TEMPO
// ============================================

function ReceiveTimelineItem({
  icon: Icon,
  title,
  date,
  description,
  variant = "success",
}) {
  return (
    <div className={`receive-timeline-item ${variant}`}>
      <div className="receive-timeline-marker">
        <Icon size={18} />
      </div>

      <div className="receive-timeline-content">
        <strong>{title}</strong>

        <span>{date}</span>

        {description && (
          <p>{description}</p>
        )}
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE: HISTÓRICO DA CONTA
// ============================================

function ReceivableAccountHistory({
  account,
  status,
}) {
  return (
    <section className="receive-panel receive-account-history">
      <ReceivePanelHeading
        icon={History}
        title="Histórico da conta"
        description="Acompanhe os eventos desta receita."
      />

      <div className="receive-timeline">
        <ReceiveTimelineItem
          icon={CheckCircle2}
          title="Conta cadastrada"
          date={formatDateTime(account.dataCadastro)}
          description="Registro de criação da conta a receber."
        />

        {status.group === "Cancelada" && (
          <ReceiveTimelineItem
            icon={Ban}
            variant="cancelled"
            title="Conta cancelada"
            date={
              account.dataCancelamento
                ? formatDateTime(account.dataCancelamento)
                : "Data não informada"
            }
            description={
              account.motivoCancelamento ||
              "Motivo não disponibilizado."
            }
          />
        )}
      </div>

      <div className="receive-history-footer">
        <Info size={15} />

        <span>
          Histórico baseado nas informações
          disponibilizadas pela API.
        </span>
      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: SKELETON
// ============================================

function ReceiveSkeleton() {
  return (
    <div
      className="receive-skeleton"
      role="status"
      aria-label="Carregando conta a receber"
    >
      <Skeleton
        variant="rounded"
        height={360}
      />

      <div className="receive-details-grid">
        <Skeleton
          variant="rounded"
          height={290}
        />

        <Skeleton
          variant="rounded"
          height={290}
        />
      </div>

      <Skeleton
        variant="rounded"
        height={180}
      />
    </div>
  );
}

// ============================================
// COMPONENTE: CONTA NÃO ENCONTRADA
// ============================================

function ReceivableEmptyState() {
  return (
    <section className="receive-panel">
      <div className="receive-history-empty">
        <div className="receive-empty-icon">
          <SearchX size={30} />
        </div>

        <h3>Conta não encontrada</h3>

        <p>
          Não foi possível localizar a conta
          a receber solicitada.
        </p>

        <Link
          to={RECEIVABLES_ROUTE}
          className="finity-btn finity-btn-secondary"
        >
          <ArrowLeft size={16} />

          Voltar para contas a receber
        </Link>
      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: CONTEÚDO PRINCIPAL
// ============================================

function ReceivableDetailsContent({
  id,
  companyId,
}) {
  const navigate = useNavigate();

  // ==========================================
  // ESTADOS
  // ==========================================

  const [receiptOpen, setReceiptOpen] =
    useState(false);

  const [receiptSaving, setReceiptSaving] =
    useState(false);

  const [toast, setToast] =
    useState(null);

  const [awaitingRefresh, setAwaitingRefresh] =
    useState(false);

  const [receiptNeedsReview, setReceiptNeedsReview] =
    useState(false);

  const receiptLock = useRef(false);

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
  // CONTA E INFORMAÇÕES FINANCEIRAS
  // ==========================================

  const account =
    data?.account &&
    Number(data.account.id) === id &&
    belongsToCompany(data.account, companyId)
      ? data.account
      : null;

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
        ? getReceivableStatus(account)
        : null,
    [account]
  );

  // ==========================================
  // CLASSIFICAÇÕES
  // ==========================================

  const categoryName = useMemo(
    () =>
      getRelatedName(
        data?.categories,
        account?.idCategoria,
        companyId
      ),
    [
      data?.categories,
      account?.idCategoria,
      companyId,
    ]
  );

  const costCenterName = useMemo(
    () =>
      getRelatedName(
        data?.costCenters,
        account?.idCentroCusto,
        companyId
      ),
    [
      data?.costCenters,
      account?.idCentroCusto,
      companyId,
    ]
  );

  // ==========================================
  // CONTROLE DA INTERFACE
  // ==========================================

  const showAccount =
    !loading &&
    !error &&
    Boolean(account && financial && status);

  const refreshingAfterReceipt =
    awaitingRefresh &&
    (
      loading ||
      Boolean(error) ||
      data === previousData.current
    );

  const busy =
    loading ||
    Boolean(error) ||
    receiptSaving ||
    refreshingAfterReceipt;

  const receiptAvailability =
    receiptNeedsReview
      ? unavailable("Confira o último recebimento")
      : getReceiptAvailability({
          account,
          financial,
          status,
          busy,
        });

  const editAvailability = getEditAvailability({
    account,
    financial,
    status,

    busy:
      busy ||
      receiptOpen ||
      receiptNeedsReview,
  });

  const canConfirmReview =
    showAccount &&
    !data?.receiptsError &&
    Array.isArray(data?.receipts) &&
    !receiptSaving &&
    !refreshingAfterReceipt;

  // ==========================================
  // EDIÇÃO
  // ==========================================

  function handleEdit() {
    if (
      !showAccount ||
      !editAvailability.allowed ||
      receiptLock.current
    ) {
      return;
    }

    navigate(
      `${RECEIVABLES_ROUTE}/${id}/editar`
    );
  }

  // ==========================================
  // TOAST
  // ==========================================

  const closeToast = useCallback(() => {
    setToast(null);
  }, []);

  // ==========================================
  // CONTROLE DO MODAL
  // ==========================================

  function handleOpenReceipt() {
    if (
      !showAccount ||
      !receiptAvailability.allowed ||
      receiptLock.current
    ) {
      return;
    }

    setReceiptOpen(true);
  }

  function handleCloseReceipt() {
    if (receiptLock.current) {
      return;
    }

    setReceiptOpen(false);
  }

  // ==========================================
  // REGISTRAR RECEBIMENTO
  // ==========================================

  async function handleRegisterReceipt(
    accountId,
    receipt
  ) {
    if (receiptLock.current) {
      throw new Error(
        "Já existe um recebimento em processamento."
      );
    }

    if (
      !receiptOpen ||
      !showAccount ||
      Number(accountId) !== id ||
      !receiptAvailability.allowed
    ) {
      throw new Error(
        "Esta conta não está disponível para recebimento."
      );
    }

    // Validar sessão atual.

    const session = getSession();

    if (
      !session?.token ||
      Number(session.idEmpresa) !== companyId ||
      !isValidId(session.idUsuario)
    ) {
      throw new Error(
        "Sua sessão não foi identificada. Faça login novamente."
      );
    }

    receiptLock.current = true;

    setReceiptSaving(true);

    let requestStarted = false;

    try {
      // Consultar a conta antes de registrar.

      const currentAccount =
        await finityApi.receivable(id);

      if (
        !currentAccount ||
        Number(currentAccount.id) !== id ||
        !belongsToCompany(currentAccount, companyId)
      ) {
        throw new Error(
          "Não foi possível validar a conta selecionada."
        );
      }

      // Validar saldo e situação atualizados.

      const currentFinancial =
        getFinancialValues(currentAccount);

      const currentStatus =
        getReceivableStatus(currentAccount);

      const currentAvailability =
        getReceiptAvailability({
          account: currentAccount,
          financial: currentFinancial,
          status: currentStatus,
        });

      if (!currentAvailability.allowed) {
        throw new Error(
          currentAvailability.reason
        );
      }

      const validationError =
        validateReceiptPayload(
          receipt,
          currentFinancial
        );

      if (validationError) {
        throw new Error(validationError);
      }

      // Registrar recebimento na API.

      requestStarted = true;

      await finityApi.registerReceipt(
        id,
        {
          idCategoria:
            currentAccount.idCategoria,

          idCentroCusto:
            currentAccount.idCentroCusto ?? null,

          valorRecebido:
            receipt.valorRecebido,

          dataRecebimento:
            receipt.dataRecebimento,
        }
      );

      // Bloquear novas operações até atualizar.

      previousData.current = data;

      setAwaitingRefresh(true);

      setReceiptOpen(false);

      setToast({
        type: "success",

        title: "Recebimento registrado",

        message:
          `${formatCurrency(receipt.valorRecebido)} recebido com sucesso.`,
      });

      reload();

    } catch (requestError) {
      if (requestStarted) {
        // A operação pode ter sido processada,
        // mesmo que a resposta tenha falhado.

        setReceiptNeedsReview(true);

        setReceiptOpen(false);

        setToast({
          type: "warning",

          title: "Confira o recebimento",

          message:
            "Não foi possível confirmar a operação. Consulte o saldo e o histórico antes de tentar novamente.",
        });

        reload();
      }

      throw requestError;

    } finally {
      receiptLock.current = false;

      setReceiptSaving(false);
    }
  }

  // ==========================================
  // CONFIRMAR CONFERÊNCIA
  // ==========================================

  function handleConfirmReview() {
    if (!canConfirmReview) {
      return;
    }

    setReceiptNeedsReview(false);
  }

  // ==========================================
  // IMPRESSÃO
  // ==========================================

  function handlePrint() {
    if (showAccount) {
      window.print();
    }
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="financial-receive-page">

      {/* CABEÇALHO */}

      <ReceivableDetailsHeading
        account={showAccount ? account : null}
        onPrint={handlePrint}
        onEdit={handleEdit}
        editAvailability={editAvailability}
      />

      {/* CARREGAMENTO E ERROS */}

      {loading ? (
        <ReceiveSkeleton />
      ) : (
        <ApiFeedback
          loading={false}
          error={error}
          onRetry={reload}
        />
      )}

      {!loading && !error && !account && (
        <ReceivableEmptyState />
      )}

      {/* ATUALIZAÇÃO DO RECEBIMENTO */}

      {refreshingAfterReceipt && !error && (
        <ReceiveNotice
          title="Atualizando informações"
        >
          <p>
            Aguarde a atualização do saldo
            e do histórico de recebimentos.
          </p>
        </ReceiveNotice>
      )}

      {/* CONTEÚDO FINANCEIRO */}

      {showAccount && (
        <>

          {/* DADOS PARCIAIS */}

          {data?.partialData && (
            <ReceiveNotice>
              <p>
                Algumas informações de categoria
                ou centro de custo não puderam
                ser carregadas.
              </p>
            </ReceiveNotice>
          )}

          {/* CONFERÊNCIA DE OPERAÇÃO */}

          {receiptNeedsReview && (
            <ReceiptReviewNotice
              disabled={!canConfirmReview}
              onConfirm={handleConfirmReview}
            />
          )}

          {/* CARTÃO FINITY RECEIVE */}

          <ReceivableOverview
            account={account}
            financial={financial}
            status={status}
            receiptAvailability={receiptAvailability}
            onRegisterReceipt={handleOpenReceipt}
          />

          {/* INFORMAÇÕES E LINHA DO TEMPO */}

          <div className="receive-details-grid">

            <div className="receive-information-column animate-slide-up animation-delay-1">
              <ReceivableInformation
                account={account}
                status={status}
                categoryName={categoryName}
                costCenterName={costCenterName}
              />

              <CancellationNotice
                status={status}
              />
            </div>

            <aside className="receive-history-column animate-slide-up animation-delay-2">
              <ReceivableAccountHistory
                account={account}
                status={status}
              />
            </aside>

          </div>

          {/* HISTÓRICO DE RECEBIMENTOS */}
          <div className="receive-receipts-section animate-slide-up animation-delay-3">
            <ReceiptHistory
              receipts={data?.receipts}
              financial={financial}
              loading={loading}
              error={data?.receiptsError}
              onRetry={reload}
              onRegisterReceipt={handleOpenReceipt}
              canRegisterReceipt={
                receiptAvailability.allowed
              }
            />
          </div>
        </>
      )}

      {/* MODAL DE RECEBIMENTO */}

      {receiptOpen && account && financial && (
        <ReceiptModal
          key={account.id}
          open={receiptOpen}
          account={account}
          pendingBalance={financial.pendingBalance}
          onClose={handleCloseReceipt}
          onSave={handleRegisterReceipt}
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

export default function ReceivableDetailsPage() {
  const { id: routeId } = useParams();

  const session = getSession();

  const companyId = Number(
    session?.idEmpresa
  );

  const id = Number(routeId);

  const validAccountId =
    /^\d+$/.test(String(routeId ?? "")) &&
    isValidId(id);

  const validSession =
    Boolean(session?.token) &&
    isValidId(companyId);

  if (!validAccountId || !validSession) {
    return (
      <section className="financial-receive-page">
        <ReceivableDetailsHeading />

        <ApiFeedback
          loading={false}
          error={
            !validSession
              ? "Sua sessão não foi identificada. Faça login novamente."
              : "Identificação da conta inválida."
          }
        />

        <ReceivableEmptyState />
      </section>
    );
  }

  return (
    <ReceivableDetailsContent
      key={`${companyId}-${id}`}
      id={id}
      companyId={companyId}
    />
  );
}
