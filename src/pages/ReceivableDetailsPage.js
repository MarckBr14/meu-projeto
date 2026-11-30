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
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import ReceiptModal from "../components/finance/ReceiptModal";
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

const RECEIVABLES_ROUTE = "/contas-a-receber";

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

function formatOptionalCurrency(value) {
  return value === null ||
    value === undefined
    ? "—"
    : formatCurrency(value);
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

// ============================================
// INFORMAÇÕES FINANCEIRAS
// ============================================

function getFinancialValues(account) {
  return {
    originalAmount:
      getOptionalAmount(
        account.valorOriginal
      ),

    receivedAmount:
      getOptionalAmount(
        account.totalRecebido
      ),

    pendingBalance:
      getOptionalAmount(
        account.saldoPendente
      ),
  };
}

// ============================================
// STATUS DA CONTA
// ============================================

function getReceivableStatus(account) {
  const state = normalizeText(
    account.situacao
  );

  if (
    account.cancelada ||
    state === "cancelada"
  ) {
    return {
      label: "Cancelada",
      group: "Cancelada",
      className: "cancelled",
      icon: Ban,
    };
  }

  if (
    state === "recebida" ||
    state === "quitada"
  ) {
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

  if (
    state === "pendente" ||
    state === "a vencer"
  ) {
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
    label:
      account.situacao ||
      "Não apurado",

    group: "NaoApurado",
    className: "unknown",
    icon: Info,
  };
}

// ============================================
// DISPONIBILIDADE DA EDIÇÃO
// ============================================

function getEditAvailability({
  account,
  financial,
  status,
  busy = false,
}) {
  if (busy) {
    return {
      allowed: false,
      reason: "Aguarde a atualização da conta",
    };
  }

  if (!account || !financial || !status) {
    return {
      allowed: false,
      reason: "Conta indisponível",
    };
  }

  if (
    account.cancelada ||
    status.group === "Cancelada"
  ) {
    return {
      allowed: false,
      reason: "Conta cancelada",
    };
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
    return {
      allowed: false,
      reason: "Conta totalmente recebida",
    };
  }

  if (
    received === null ||
    pending === null
  ) {
    return {
      allowed: false,
      reason: "Informações financeiras indisponíveis",
    };
  }

  const validStatuses = [
    "pendente",
    "a vencer",
    "vencida",
    "parcial",
  ];

  if (
    !validStatuses.includes(
      normalizeText(account.situacao)
    )
  ) {
    return {
      allowed: false,
      reason: "Situação não permite edição",
    };
  }

  if (
    typeof finityApi.updateReceivable !== "function"
  ) {
    return {
      allowed: false,
      reason: "Serviço de atualização indisponível",
    };
  }

  if (
    status.group === "Parcial" ||
    received > 0
  ) {
    return {
      allowed: true,
      reason: "Editar informações permitidas",
    };
  }

  return {
    allowed: true,
    reason: "Alterar informações da conta",
  };
}

// ============================================
// DISPONIBILIDADE DO RECEBIMENTO
// ============================================

function getReceiptAvailability({
  account,
  financial,
  status,
  busy = false,
}) {
  if (busy) {
    return {
      allowed: false,
      reason: "Atualizando informações...",
    };
  }

  if (!account || !financial || !status) {
    return {
      allowed: false,
      reason: "Conta indisponível",
    };
  }

  if (status.group === "Cancelada") {
    return {
      allowed: false,
      reason: "Conta cancelada",
    };
  }

  if (status.group === "Recebida") {
    return {
      allowed: false,
      reason: "Conta totalmente recebida",
    };
  }

  if (status.group === "NaoApurado") {
    return {
      allowed: false,
      reason: "Situação não identificada",
    };
  }

  if (financial.pendingBalance === null) {
    return {
      allowed: false,
      reason: "Saldo pendente indisponível",
    };
  }

  if (financial.pendingBalance <= 0) {
    return {
      allowed: false,
      reason: "Conta sem saldo pendente",
    };
  }

  if (!isValidId(account.idCategoria)) {
    return {
      allowed: false,
      reason: "Categoria não identificada",
    };
  }

  if (
    typeof finityApi.registerReceipt !== "function"
  ) {
    return {
      allowed: false,
      reason: "Serviço indisponível",
    };
  }

  return {
    allowed: true,
    reason: "Registrar entrada de dinheiro",
  };
}

// ============================================
// VALIDAÇÃO DO RECEBIMENTO
// ============================================

function validateReceiptPayload(
  receipt,
  financial
) {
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
// RECURSOS RELACIONADOS
// ============================================

function getRelatedName(
  items,
  id,
  companyId
) {
  if (!isValidId(id)) {
    return "Não informado";
  }

  const item = asArray(items).find(
    (entry) =>
      Number(entry.id) === Number(id) &&
      belongsToCompany(entry, companyId)
  );

  return item?.nome ||
    "Não identificado";
}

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

// ============================================
// HISTÓRICO DE RECEBIMENTOS
// ============================================

async function loadReceiptHistory({
  id,
  companyId,
  signal,
}) {
  try {
    const receipts =
      await finityApi.receipts(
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
        isValidId(receipt.id) &&
        belongsToCompany(
          receipt,
          companyId
        ) &&
        Number(receipt.idContaReceber) === id
    );

    if (!validReceipts) {
      throw new Error(
        "O histórico contém registros incompatíveis com esta conta."
      );
    }

    return {
      data: receipts,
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
        "Não foi possível carregar os recebimentos.",
    };
  }
}

// ============================================
// CARREGAMENTO DA PÁGINA
// ============================================

async function loadPageData({
  id,
  companyId,
  signal,
}) {
  const account =
    await finityApi.receivable(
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

    categories:
      categories.data,

    costCenters:
      costCenters.data,

    receipts:
      receipts.data,

    receiptsError:
      receipts.error,

    partialData: Boolean(
      categories.error ||
      costCenters.error
    ),
  };
}

// ============================================
// COMPONENTE: CABEÇALHO
// ============================================

function ReceivableDetailsHeading({
  account,
  onPrint,
}) {
  return (
    <div className="form-page-heading">

      <div>
        <h1>Detalhes da Conta a Receber</h1>

        <p>
          Consulte as informações e acompanhe
          os recebimentos desta conta.
        </p>
      </div>

      <div className="form-heading-actions">

        <Link
          to={RECEIVABLES_ROUTE}
          className="finity-btn finity-btn-secondary"
        >
          <ArrowLeft size={16} />

          Voltar
        </Link>

        <button
          type="button"
          className="finity-btn finity-btn-secondary"
          onClick={onPrint}
          disabled={!account}
        >
          <Printer size={16} />

          Imprimir
        </button>

      </div>
    </div>
  );
}

// ============================================
// COMPONENTE: STATUS
// ============================================

function ReceivableStatus({ status }) {
  const Icon = status.icon;

  return (
    <span
      className={
        `receivable-status ${status.className}`
      }
    >
      <Icon size={14} />

      {status.label}
    </span>
  );
}

// ============================================
// COMPONENTE: RESUMO PRINCIPAL
// ============================================

function ReceivableHero({
  account,
  financial,
  status,
  categoryName,
  costCenterName,
}) {
  return (
    <section className="form-card detail-hero">

      <div className="detail-hero-value">

        <div className="detail-type-icon receivable-hero-icon">
          <Wallet size={27} />
        </div>

        <div>
          <span>Conta a Receber</span>

          <strong className="receivable-hero-amount">
            {formatOptionalCurrency(
              financial.originalAmount
            )}
          </strong>

          <p>
            {account.descricao ||
              "Sem descrição"}
          </p>
        </div>

      </div>

      <div className="detail-hero-meta">

        <div className="detail-date">
          <CalendarDays size={18} />

          <div>
            <span>Vencimento</span>

            <strong>
              {formatDate(
                account.dataVencimento
              )}
            </strong>
          </div>
        </div>

        <div className="detail-date">
          <Clock3 size={18} />

          <div>
            <span>Situação</span>

            <ReceivableStatus
              status={status}
            />
          </div>
        </div>

        <div className="detail-date">
          <Tag size={18} />

          <div>
            <span>Categoria</span>

            <strong>{categoryName}</strong>
          </div>
        </div>

        <div className="detail-date">
          <Building2 size={18} />

          <div>
            <span>Centro de custo</span>

            <strong>{costCenterName}</strong>
          </div>
        </div>

      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: CARD FINANCEIRO
// ============================================

function FinancialItem({
  icon: Icon,
  label,
  value,
  variant,
}) {
  return (
    <article
      className={
        `receivable-financial-item ${variant}`
      }
    >
      <div className="receivable-financial-label">
        <Icon size={18} />

        <span>{label}</span>
      </div>

      <strong>
        {formatOptionalCurrency(value)}
      </strong>
    </article>
  );
}

// ============================================
// COMPONENTE: RESUMO FINANCEIRO
// ============================================

function ReceivableFinancialSummary({
  financial,
}) {
  const unavailable =
    Object.values(financial)
      .some((value) => value === null);

  return (
    <section className="form-card receivable-financial-card">

      <div className="receivable-card-heading">
        <Wallet size={20} />

        <div>
          <h2>Resumo financeiro</h2>

          <p className="form-hint">
            Acompanhe os valores desta conta.
          </p>
        </div>
      </div>

      <div className="receivable-financial-grid">

        <FinancialItem
          icon={Wallet}
          label="Valor original"
          value={financial.originalAmount}
          variant="original"
        />

        <FinancialItem
          icon={CheckCircle2}
          label="Total recebido"
          value={financial.receivedAmount}
          variant="received"
        />

        <FinancialItem
          icon={Clock3}
          label="Saldo pendente"
          value={financial.pendingBalance}
          variant="pending"
        />

      </div>

      {unavailable && (
        <div className="detail-info-banner">
          <Info size={18} />

          <p>
            Algumas informações financeiras
            não foram disponibilizadas pela API.
          </p>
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
  value,
  icon: Icon,
}) {
  return (
    <div className="detail-field">

      <span>
        {Icon && <Icon size={15} />}

        {label}
      </span>

      <strong>
        {value ?? "Não informado"}
      </strong>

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
    <section className="form-card detail-information">

      <h2>Informações da conta</h2>

      <p className="form-hint">
        Dados de identificação e
        classificação financeira.
      </p>

      <div className="detail-description">
        <span>Descrição</span>

        <p>
          {account.descricao ||
            "Nenhuma descrição informada."}
        </p>
      </div>

      <div className="detail-fields">

        <DetailField
          label="Código da conta"
          value={
            `#${String(account.id)
              .padStart(5, "0")}`
          }
          icon={FileText}
        />

        <DetailField
          label="Tipo de operação"
          value="Receita"
          icon={Wallet}
        />

        <DetailField
          label="Data de emissão"
          value={formatDate(
            account.dataEmissao
          )}
          icon={CalendarDays}
        />

        <DetailField
          label="Data de vencimento"
          value={formatDate(
            account.dataVencimento
          )}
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
          value={formatDateTime(
            account.dataCadastro
          )}
          icon={CalendarDays}
        />

      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: AVISO DE CANCELAMENTO
// ============================================

function CancellationNotice({ status }) {
  if (status.group !== "Cancelada") {
    return null;
  }

  return (
    <section className="form-card cancellation-card">

      <Ban size={22} />

      <div>
        <h2>Conta cancelada</h2>

        <p>
          Esta conta foi cancelada e
          não está disponível para
          novos recebimentos.
        </p>
      </div>

    </section>
  );
}

// ============================================
// COMPONENTE: ITEM DE RECEBIMENTO
// ============================================

function ReceiptItem({ receipt }) {
  const amount = getOptionalAmount(
    receipt.valorRecebido
  );

  return (
    <article className="receipt-history-item">

      <div className="receipt-history-icon">
        <Banknote size={21} />
      </div>

      <div className="receipt-history-information">

        <strong>
          Recebimento #{String(receipt.id)
            .padStart(5, "0")}
        </strong>

        <span>
          <CalendarDays size={14} />

          {formatDate(
            receipt.dataRecebimento
          )}
        </span>

        <small>
          Recebimento registrado
        </small>

      </div>

      <div className="receipt-history-value">

        <strong>
          {formatOptionalCurrency(amount)}
        </strong>

        {isValidId(
          receipt.idMovimentacao
        ) && (
          <Link
            to={
              `/movimentacoes/${receipt.idMovimentacao}`
            }
          >
            Ver movimentação

            <ArrowUpRight size={14} />
          </Link>
        )}

      </div>
    </article>
  );
}

// ============================================
// COMPONENTE: HISTÓRICO DE RECEBIMENTOS
// ============================================

function ReceivableReceiptHistory({
  receipts,
  error,
  onRetry,
  onRegisterReceipt,
  canRegisterReceipt,
}) {
  const available =
    Array.isArray(receipts);

  const sortedReceipts = useMemo(
    () =>
      available
        ? [...receipts].sort((a, b) => {
            const dateA =
              Date.parse(
                a.dataRecebimento
              ) || 0;

            const dateB =
              Date.parse(
                b.dataRecebimento
              ) || 0;

            return (
              dateB - dateA ||
              Number(b.id) - Number(a.id)
            );
          })
        : [],
    [receipts, available]
  );

  return (
    <section className="form-card receivable-receipt-history">

      <div className="receivable-card-heading">

        <Receipt size={21} />

        <div>
          <h2>Histórico de recebimentos</h2>

          <p className="form-hint">
            Recebimentos vinculados a esta conta.
          </p>
        </div>

        {available && !error && (
          <span className="receipt-history-count">
            {sortedReceipts.length}
          </span>
        )}

      </div>

      {error ? (

        <div
          className="receipt-history-error"
          role="alert"
        >
          <Info size={22} />

          <p>{error}</p>

          <button
            type="button"
            className="finity-btn finity-btn-secondary"
            onClick={onRetry}
          >
            <RefreshCw size={15} />

            Tentar novamente
          </button>
        </div>

      ) : !available ? (

        <div className="receipt-history-empty">
          <Info size={28} />

          <h3>Histórico indisponível</h3>

          <p>
            Não foi possível consultar
            os recebimentos desta conta.
          </p>
        </div>

      ) : sortedReceipts.length === 0 ? (

        <div className="receipt-history-empty">

          <div className="receipt-empty-icon">
            <Receipt size={29} />
          </div>

          <h3>
            Nenhum recebimento registrado
          </h3>

          <p>
            Os recebimentos realizados
            aparecerão neste histórico.
          </p>

          {canRegisterReceipt && (
            <button
              type="button"
              className="finity-btn finity-btn-primary"
              onClick={onRegisterReceipt}
            >
              <Banknote size={16} />

              Registrar recebimento
            </button>
          )}

        </div>

      ) : (

        <div className="receipt-history-list">
          {sortedReceipts.map((receipt) => (
            <ReceiptItem
              key={receipt.id}
              receipt={receipt}
            />
          ))}
        </div>

      )}

    </section>
  );
}

// ============================================
// COMPONENTE: AÇÕES RÁPIDAS
// ============================================

function ReceivableQuickActions({
  status,
  editAvailability,
  receiptAvailability,
  onEdit,
  onRegisterReceipt,
  onPrint,
}) {
  const cancelled =
    status.group === "Cancelada";

  return (
    <section className="form-card quick-actions">

      <h2>Ações rápidas</h2>

      {/* EDITAR CONTA */}

      <button
        type="button"
        onClick={onEdit}
        disabled={!editAvailability.allowed}
        title={editAvailability.reason}
      >
        <Pencil size={18} />

        <span>
          <strong>Editar conta</strong>

          <small>
            {editAvailability.reason}
          </small>
        </span>
      </button>

      {/* REGISTRAR RECEBIMENTO */}

      <button
        type="button"
        className="quick-action-receipt"
        onClick={onRegisterReceipt}
        disabled={!receiptAvailability.allowed}
        title={receiptAvailability.reason}
      >
        <Banknote size={18} />

        <span>
          <strong>
            Registrar recebimento
          </strong>

          <small>
            {receiptAvailability.reason}
          </small>
        </span>
      </button>

      {/* CANCELAR CONTA */}

      <button
        type="button"
        className="quick-action-danger"
        disabled
      >
        <Ban size={18} />

        <span>
          <strong>Cancelar conta</strong>

          <small>
            {cancelled
              ? "Conta já cancelada"
              : "Integração em preparação"}
          </small>
        </span>
      </button>

      {/* IMPRIMIR CONTA */}

      <button
        type="button"
        className="quick-action-print"
        onClick={onPrint}
      >
        <Printer size={18} />

        <span>
          <strong>Imprimir conta</strong>

          <small>
            Gerar uma versão para impressão
          </small>
        </span>
      </button>

    </section>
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
    <section className="form-card history-card">

      <h2>Histórico da conta</h2>

      <div className="history-item history-success">

        <CheckCircle2 size={18} />

        <div>
          <strong>Conta cadastrada</strong>

          <span>
            {formatDateTime(
              account.dataCadastro
            )}
          </span>

          <p className="history-description">
            Registro de criação da conta
            a receber.
          </p>
        </div>

      </div>

      {status.group === "Cancelada" && (
        <div className="history-item history-error">

          <Ban size={18} />

          <div>
            <strong>Conta cancelada</strong>

            <span>
              {account.dataCancelamento
                ? formatDateTime(
                    account.dataCancelamento
                  )
                : "Data não informada"}
            </span>

            <p className="history-description">
              {account.motivoCancelamento ||
                "Motivo não disponibilizado."}
            </p>
          </div>

        </div>
      )}

      <div className="history-footer">
        <Info size={14} />

        <span>
          Histórico baseado nas informações
          disponibilizadas pela API.
        </span>
      </div>

    </section>
  );
}

// ============================================
// COMPONENTE: ESTADO VAZIO
// ============================================

function ReceivableEmptyState() {
  return (
    <section className="form-card">

      <div className="finity-empty-state">

        <div className="finity-empty-icon">
          <SearchX size={30} />
        </div>

        <h3>Conta não encontrada</h3>

        <p>
          Não foi possível localizar
          a conta a receber solicitada.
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
// COMPONENTE: CONTEÚDO DA PÁGINA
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
  // CONTA
  // ==========================================

  const account =
    data?.account &&
    Number(data.account.id) === id &&
    belongsToCompany(
      data.account,
      companyId
    )
      ? data.account
      : null;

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
    Boolean(
      account &&
      financial &&
      status
    );

  const refreshingAfterReceipt =
    awaitingRefresh &&
    (
      loading ||
      Boolean(error) ||
      data === previousData.current
    );

  const receiptAvailability =
    receiptNeedsReview
      ? {
          allowed: false,
          reason: "Confira o último recebimento",
        }
      : getReceiptAvailability({
          account,
          financial,
          status,

          busy:
            loading ||
            Boolean(error) ||
            receiptSaving ||
            refreshingAfterReceipt,
        });

   // ==========================================
// DISPONIBILIDADE DA EDIÇÃO
// ==========================================

const editAvailability = getEditAvailability({
  account,
  financial,
  status,

  busy:
    loading ||
    Boolean(error) ||
    receiptOpen ||
    receiptSaving ||
    refreshingAfterReceipt ||
    receiptNeedsReview,
});

// ==========================================
// EDITAR CONTA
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
  // ABRIR MODAL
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

  // ==========================================
  // FECHAR MODAL
  // ==========================================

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

    // VALIDAR SESSÃO ATUAL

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
      // ======================================
      // CONSULTAR CONTA ATUALIZADA
      // ======================================

      const currentAccount =
        await finityApi.receivable(id);

      if (
        !currentAccount ||
        Number(currentAccount.id) !== id ||
        !belongsToCompany(
          currentAccount,
          companyId
        )
      ) {
        throw new Error(
          "Não foi possível validar a conta selecionada."
        );
      }

      // ======================================
      // VALIDAR SALDO ATUAL
      // ======================================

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

      // ======================================
      // REGISTRAR NA API
      // ======================================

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

      // ======================================
      // BLOQUEAR ATÉ ATUALIZAR OS DADOS
      // ======================================

      previousData.current = data;

      setAwaitingRefresh(true);

      // ======================================
      // FECHAR MODAL
      // ======================================

      setReceiptOpen(false);

      // ======================================
      // EXIBIR TOAST DE SUCESSO
      // ======================================

      setToast({
        type: "success",

        title: "Recebimento registrado",

        message:
          `${formatCurrency(receipt.valorRecebido)} recebido com sucesso.`,
      });

      // ======================================
      // ATUALIZAR DADOS DA PÁGINA
      // ======================================

      reload();

    } catch (requestError) {
      if (requestStarted) {
        // A requisição pode ter sido processada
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
  // LIBERAR APÓS CONFERÊNCIA
  // ==========================================

  function handleConfirmReview() {
    if (
      !showAccount ||
      data?.receiptsError ||
      !Array.isArray(data?.receipts) ||
      receiptSaving ||
      refreshingAfterReceipt
    ) {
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
    <section className="form-page detail-page receivable-details-page">

      <ReceivableDetailsHeading
        account={
          showAccount
            ? account
            : null
        }
        onPrint={handlePrint}
      />

      <ApiFeedback
        loading={loading}
        error={error}
        onRetry={reload}
      />

      {!loading &&
        !error &&
        !account && (
          <ReceivableEmptyState />
        )}

      {showAccount && (
        <>
          {/* AVISO DE DADOS PARCIAIS */}

          {data?.partialData && (
            <div className="detail-info-banner">
              <Info size={18} />

              <p>
                Algumas informações de categoria
                ou centro de custo não puderam
                ser carregadas.
              </p>
            </div>
          )}

          {/* ATUALIZAÇÃO APÓS RECEBIMENTO */}

          {refreshingAfterReceipt && (
            <div
              className="detail-info-banner"
              role="status"
            >
              <RefreshCw
                size={18}
                className="finity-spin"
              />

              <p>
                Atualizando saldo e histórico
                de recebimentos...
              </p>
            </div>
          )}

          {/* CONFERÊNCIA DE OPERAÇÃO */}

          {receiptNeedsReview && (
            <div
              className="detail-info-banner"
              role="alert"
            >
              <Info size={18} />

              <div>
                <p>
                  Confira se o último recebimento
                  aparece no histórico antes de
                  realizar outra operação.
                </p>

                <button
                  type="button"
                  className="finity-btn finity-btn-secondary"
                  onClick={handleConfirmReview}
                  disabled={
                    Boolean(data?.receiptsError) ||
                    !Array.isArray(data?.receipts) ||
                    refreshingAfterReceipt
                  }
                >
                  Conferi o histórico
                </button>
              </div>
            </div>
          )}

          <div className="detail-grid">

            {/* CONTEÚDO PRINCIPAL */}

            <div className="detail-main">

              <ReceivableHero
                account={account}
                financial={financial}
                status={status}
                categoryName={categoryName}
                costCenterName={costCenterName}
              />

              <ReceivableFinancialSummary
                financial={financial}
              />

              <ReceivableInformation
                account={account}
                status={status}
                categoryName={categoryName}
                costCenterName={costCenterName}
              />

              <CancellationNotice
                status={status}
              />

              <ReceivableReceiptHistory
                receipts={data?.receipts}
                error={data?.receiptsError}
                onRetry={reload}
                onRegisterReceipt={handleOpenReceipt}
                canRegisterReceipt={
                  receiptAvailability.allowed
                }
              />

            </div>

            {/* PAINEL LATERAL */}

            <aside className="detail-aside">

              <ReceivableQuickActions
                status={status}
                editAvailability={
                    editAvailability
                }
                receiptAvailability={
                    receiptAvailability
                }
                onEdit={handleEdit}
                onRegisterReceipt={
                    handleOpenReceipt
                }
                onPrint={handlePrint}
              />

              <ReceivableAccountHistory
                account={account}
                status={status}
              />

            </aside>

          </div>
        </>
      )}

      {/* ======================================
          MODAL DE RECEBIMENTO
      ====================================== */}

      {receiptOpen && account && financial && (
        <ReceiptModal
          key={account.id}
          open={receiptOpen}
          account={account}
          pendingBalance={
            financial.pendingBalance
          }
          onClose={handleCloseReceipt}
          onSave={handleRegisterReceipt}
        />
      )}

      {/* ======================================
          TOAST
      ====================================== */}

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
    /^\d+$/.test(
      String(routeId ?? "")
    ) &&
    isValidId(id);

  const validSession =
    Boolean(session?.token) &&
    isValidId(companyId);

  if (!validAccountId || !validSession) {
    return (
      <section className="form-page detail-page receivable-details-page">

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