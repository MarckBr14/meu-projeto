
import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import {
  Wallet,
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  Info,
  LoaderCircle,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

import Modal from "../ui/Modal";

import { formatCurrency } from "../../utils/finance";

import "../../styles/ui.css";
import "../../styles/receipt-modal.css";

// ============================================
// CONSTANTES
// ============================================

const RECEIPT_TYPES = {
  FULL: "full",
  PARTIAL: "partial",
};

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function getToday() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1)
    .padStart(2, "0");
  const day = String(today.getDate())
    .padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function toCents(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    return null;
  }

  const cents = Math.round(amount * 100);

  return Number.isSafeInteger(cents)
    ? cents
    : null;
}

function parseCurrencyInput(value) {
  const digits = String(value).replace(/\D/g, "");

  const cents = Number(digits || 0);

  return Number.isSafeInteger(cents)
    ? cents
    : null;
}

function formatCurrencyInput(cents) {
  return (cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatAmount(cents) {
  return cents === null
    ? "—"
    : formatCurrency(cents / 100);
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function getReceiptProgress(account) {
  const original = toCents(account?.valorOriginal);
  const received = toCents(account?.totalRecebido);

  if (
    original === null ||
    original <= 0 ||
    received === null ||
    received > original
  ) {
    return null;
  }

  return Math.min(
    100,
    Math.max(0, (received / original) * 100)
  );
}

function getUnavailableMessage(account, balance) {
  const id = Number(account?.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return "A conta não foi identificada.";
  }

  const status = String(account?.situacao ?? "")
    .trim()
    .toLowerCase();

  if (account.cancelada || status === "cancelada") {
    return "Não é possível receber uma conta cancelada.";
  }

  if (status === "recebida" || status === "quitada") {
    return "Esta conta já foi totalmente recebida.";
  }

  if (balance === null || balance <= 0) {
    return "Esta conta não possui saldo disponível para recebimento.";
  }

  return null;
}

// ============================================
// VALIDAÇÕES
// ============================================

function getAmountError(amount, balance, receiptType) {
  if (balance === null || balance <= 0) {
    return null;
  }

  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return "Informe um valor de recebimento válido.";
  }

  if (amount > balance) {
    return "O valor não pode ser superior ao saldo pendente.";
  }

  if (
    receiptType === RECEIPT_TYPES.PARTIAL &&
    amount === balance
  ) {
    return "Para receber todo o saldo, selecione recebimento total.";
  }

  return null;
}

function getDateError(receiptDate) {
  if (!isValidDate(receiptDate)) {
    return "Informe uma data válida.";
  }

  if (receiptDate > getToday()) {
    return "A data não pode ser futura.";
  }

  return null;
}

function validateReceipt({
  account,
  balance,
  amount,
  receiptDate,
  receiptType,
}) {
  return (
    getUnavailableMessage(account, balance) ||
    getAmountError(amount, balance, receiptType) ||
    getDateError(receiptDate)
  );
}

// ============================================
// COMPONENTE: CARTÃO FINANCEIRO
// ============================================

function ReceiptBalanceCard({ account, balance }) {
  const progress = getReceiptProgress(account);

  const formattedProgress =
    progress === null
      ? null
      : progress.toLocaleString("pt-BR", {
          maximumFractionDigits: 1,
        });

  return (
    <section className="receipt-balance-card">
      <div
        className="receipt-card-decoration"
        aria-hidden="true"
      >
        <span />
        <span />
        <span />
      </div>

      <div className="receipt-balance-content">
        <div className="receipt-balance-header">
          <span>Saldo disponível para recebimento</span>

          <div className="receipt-balance-icon">
            <Wallet size={21} />
          </div>
        </div>

        <strong className="receipt-balance-amount">
          {formatAmount(balance)}
        </strong>

        {progress !== null ? (
          <div className="receipt-balance-progress">
            <div
              className="receipt-balance-track"
              role="progressbar"
              aria-label="Progresso do recebimento"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div
                className="receipt-balance-fill"
                style={{ width: `${progress}%` }}
              />
            </div>

            <span>
              {formattedProgress}% da receita já foi recebida
            </span>
          </div>
        ) : (
          <span className="receipt-balance-caption">
            Progresso do recebimento indisponível.
          </span>
        )}
      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: OPÇÃO DE RECEBIMENTO
// ============================================

function ReceiptTypeOption({
  value,
  name,
  title,
  description,
  selected,
  disabled,
  onChange,
}) {
  const Icon = selected ? CheckCircle2 : Circle;

  const className = [
    "receipt-type-option",
    selected && "is-selected",
    disabled && "is-disabled",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <label className={className}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={selected}
        disabled={disabled}
        onChange={() => onChange(value)}
      />

      <div className="receipt-type-option-header">
        <Icon size={19} aria-hidden="true" />

        <strong>{title}</strong>
      </div>

      <span>{description}</span>
    </label>
  );
}

// ============================================
// COMPONENTE: SELETOR DE RECEBIMENTO
// ============================================

function ReceiptTypeSelector({
  value,
  balance,
  disabled,
  onChange,
}) {
  const name = useId();

  return (
    <fieldset className="receipt-type-selector">
      <legend>Tipo de recebimento</legend>

      <div className="receipt-type-options">
        <ReceiptTypeOption
          name={name}
          value={RECEIPT_TYPES.FULL}
          title="Recebimento total"
          description="Receber todo o saldo"
          selected={value === RECEIPT_TYPES.FULL}
          disabled={disabled}
          onChange={onChange}
        />

        <ReceiptTypeOption
          name={name}
          value={RECEIPT_TYPES.PARTIAL}
          title="Recebimento parcial"
          description="Receber parte do saldo"
          selected={value === RECEIPT_TYPES.PARTIAL}
          disabled={
            disabled ||
            balance === null ||
            balance <= 1
          }
          onChange={onChange}
        />
      </div>
    </fieldset>
  );
}

// ============================================
// COMPONENTE: VALOR RECEBIDO
// ============================================

function ReceiptAmount({
  amount,
  balance,
  receiptType,
  disabled,
  onChange,
}) {
  const inputId = useId();
  const hintId = useId();

  const isFull = receiptType === RECEIPT_TYPES.FULL;

  const formattedAmount = formatCurrencyInput(amount);

  const amountError = getAmountError(
    amount,
    balance,
    receiptType
  );

  const showError = amount > 0 && Boolean(amountError);

  return (
    <div
      className={
        `receipt-amount-panel ${
          showError ? "has-error" : ""
        }`
      }
    >
      <label htmlFor={inputId}>
        Valor recebido *
      </label>

      <div className="receipt-amount-control">
        <span aria-hidden="true">R$</span>

        <input
          id={inputId}
          className="receipt-amount-input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={formattedAmount}
          onChange={onChange}
          onFocus={(event) => {
            if (!isFull) {
              event.target.select();
            }
          }}
          readOnly={isFull}
          disabled={disabled}
          aria-invalid={showError}
          aria-describedby={hintId}
          style={{
            width: `${formattedAmount.length}ch`,
          }}
          required
        />
      </div>

      <small id={hintId}>
        {showError
          ? amountError
          : isFull
            ? "Todo o saldo disponível."
            : "Informe o valor recebido."}
      </small>
    </div>
  );
}

// ============================================
// COMPONENTE: DATA DO RECEBIMENTO
// ============================================

function ReceiptDate({
  value,
  disabled,
  onChange,
}) {
  const inputId = useId();
  const hintId = useId();

  const dateError = getDateError(value);

  return (
    <div
      className={
        `receipt-date-field ${
          dateError ? "has-error" : ""
        }`
      }
    >
      <label htmlFor={inputId}>
        Data do recebimento *
      </label>

      <div className="receipt-date-control">
        <CalendarDays size={19} aria-hidden="true" />

        <input
          id={inputId}
          type="date"
          value={value}
          max={getToday()}
          onChange={onChange}
          disabled={disabled}
          aria-invalid={Boolean(dateError)}
          aria-describedby={hintId}
          required
        />
      </div>

      <small id={hintId}>
        {dateError || "Data efetiva da entrada."}
      </small>
    </div>
  );
}

// ============================================
// COMPONENTE: RESULTADO PREVISTO
// ============================================

function ReceiptResult({
  amount,
  balance,
  receiptType,
  unavailable,
}) {
  const validAmount =
    !unavailable &&
    balance !== null &&
    balance > 0 &&
    !getAmountError(amount, balance, receiptType);

  const remainingBalance = validAmount
    ? balance - amount
    : null;

  const fullyReceived =
    validAmount && remainingBalance === 0;

  return (
    <section
      className="receipt-result"
      aria-live="polite"
    >
      <div className="receipt-result-row">
        <span>
          <ArrowRight size={17} />

          Saldo após recebimento
        </span>

        <strong>
          {formatAmount(remainingBalance)}
        </strong>
      </div>

      {validAmount && (
        <div
          className={
            `receipt-result-feedback ${
              fullyReceived ? "complete" : "partial"
            }`
          }
        >
          {fullyReceived ? (
            <CheckCircle2 size={19} />
          ) : (
            <Info size={19} />
          )}

          <div>
            <strong>
              {fullyReceived
                ? "Recebimento completo"
                : "Recebimento parcial"}
            </strong>

            <p>
              {fullyReceived
                ? "A conta será totalmente recebida."
                : "A conta continuará com saldo pendente."}
            </p>
          </div>
        </div>
      )}

      {!validAmount && (
        <div className="receipt-result-feedback neutral">
          <Info size={19} />

          <div>
            <p>
              {unavailable
                ? "Recebimento indisponível."
                : "Informe um valor válido para visualizar o saldo restante."}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

// ============================================
// COMPONENTE: AVISO INFORMATIVO
// ============================================

function ReceiptNotice() {
  return (
    <div className="receipt-operation-notice">
      <Info size={17} />

      <p>
        Registre somente valores que já foram
        efetivamente recebidos. Esta operação não
        realiza transferências bancárias.
      </p>
    </div>
  );
}

// ============================================
// COMPONENTE: MENSAGEM DE ERRO
// ============================================

function ReceiptError({ message }) {
  if (!message) {
    return null;
  }

  return (
    <div
      className="receipt-operation-error"
      role="alert"
    >
      <AlertCircle size={19} />

      <span>{message}</span>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function ReceiptModal({
  open,
  account,
  pendingBalance,
  onClose,
  onSave,
}) {
  const formId = useId();

  const submitLock = useRef(false);

  // ==========================================
  // ESTADOS
  // ==========================================

  const [receiptType, setReceiptType] =
    useState(RECEIPT_TYPES.FULL);

  const [partialAmount, setPartialAmount] =
    useState(0);

  const [receiptDate, setReceiptDate] =
    useState(getToday);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState(null);

  // ==========================================
  // DADOS FINANCEIROS
  // ==========================================

  const accountId = account?.id;

  const balance = toCents(pendingBalance);

  const amount =
    receiptType === RECEIPT_TYPES.FULL
      ? balance ?? 0
      : partialAmount;

  const unavailableMessage =
    getUnavailableMessage(account, balance);

  const disabled =
    saving || Boolean(unavailableMessage);

  const validationError = validateReceipt({
    account,
    balance,
    amount,
    receiptDate,
    receiptType,
  });

  const cannotSubmit =
    !open ||
    disabled ||
    Boolean(validationError) ||
    typeof onSave !== "function";

  // ==========================================
  // RESET DO FORMULÁRIO
  // ==========================================

  useEffect(() => {
    if (!open) {
      return;
    }

    setReceiptType(RECEIPT_TYPES.FULL);
    setPartialAmount(0);
    setReceiptDate(getToday());
    setError(null);
  }, [open, accountId]);

  // ==========================================
  // ALTERAÇÃO DO TIPO
  // ==========================================

  function handleTypeChange(type) {
    if (disabled || submitLock.current) {
      return;
    }

    if (!Object.values(RECEIPT_TYPES).includes(type)) {
      return;
    }

    if (
      type === RECEIPT_TYPES.PARTIAL &&
      (balance === null || balance <= 1)
    ) {
      return;
    }

    setReceiptType(type);
    setError(null);
  }

  // ==========================================
  // ALTERAÇÃO DO VALOR
  // ==========================================

  function handleAmountChange(event) {
    if (
      disabled ||
      submitLock.current ||
      receiptType === RECEIPT_TYPES.FULL
    ) {
      return;
    }

    const cents = parseCurrencyInput(
      event.target.value
    );

    if (cents === null) {
      return;
    }

    setPartialAmount(cents);
    setError(null);
  }

  // ==========================================
  // ALTERAÇÃO DA DATA
  // ==========================================

  function handleDateChange(event) {
    if (disabled || submitLock.current) {
      return;
    }

    setReceiptDate(event.target.value);
    setError(null);
  }

  // ==========================================
  // FECHAR MODAL
  // ==========================================

  function handleClose() {
    if (saving || submitLock.current) {
      return;
    }

    onClose?.();
  }

  // ==========================================
  // REGISTRAR RECEBIMENTO
  // ==========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      !open ||
      saving ||
      submitLock.current
    ) {
      return;
    }

    const currentValidationError = validateReceipt({
      account,
      balance,
      amount,
      receiptDate,
      receiptType,
    });

    if (currentValidationError) {
      setError(currentValidationError);
      return;
    }

    if (typeof onSave !== "function") {
      setError(
        "O serviço de recebimento não está disponível."
      );

      return;
    }

    const payload = {
      valorRecebido: amount / 100,
      dataRecebimento: receiptDate,
    };

    submitLock.current = true;

    setSaving(true);
    setError(null);

    try {
      await onSave(accountId, payload);

      onClose?.();
    } catch (requestError) {
      setError(
        requestError?.message ||
          "Não foi possível registrar o recebimento."
      );
    } finally {
      submitLock.current = false;

      setSaving(false);
    }
  }

  // ==========================================
  // IDENTIFICAÇÃO DA CONTA
  // ==========================================

  const accountDescription =
    account?.descricao || "Conta a receber";

  const accountCode = accountId
    ? `#${String(accountId).padStart(5, "0")}`
    : "";

  const modalDescription = accountCode
    ? `${accountDescription} · ${accountCode}`
    : accountDescription;

  // ==========================================
  // RODAPÉ
  // ==========================================

  const footer = (
    <>
      <button
        type="button"
        className="finity-btn finity-btn-secondary"
        onClick={handleClose}
        disabled={saving}
      >
        Cancelar
      </button>

      <button
        type="submit"
        form={formId}
        className="finity-btn finity-btn-primary receipt-confirm-button"
        disabled={cannotSubmit}
      >
        {saving ? (
          <LoaderCircle
            size={17}
            className="finity-spin"
          />
        ) : (
          <Check size={17} />
        )}

        {saving
          ? "Registrando..."
          : "Confirmar recebimento"}
      </button>
    </>
  );

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <Modal
      open={open}
      title="Registrar recebimento"
      description={modalDescription}
      onClose={handleClose}
      loading={saving}
      footer={footer}
    >
      <form
        id={formId}
        className="receipt-register-form"
        onSubmit={handleSubmit}
        noValidate
        aria-busy={saving}
      >
        <ReceiptBalanceCard
          account={account}
          balance={balance}
        />

        <ReceiptError
          message={unavailableMessage}
        />

        <ReceiptError
          message={error}
        />

        <ReceiptTypeSelector
          value={receiptType}
          balance={balance}
          disabled={disabled}
          onChange={handleTypeChange}
        />

        <div className="receipt-fields-grid">
          <ReceiptAmount
            amount={amount}
            balance={balance}
            receiptType={receiptType}
            disabled={disabled}
            onChange={handleAmountChange}
          />

          <ReceiptDate
            value={receiptDate}
            disabled={disabled}
            onChange={handleDateChange}
          />
        </div>

        <ReceiptResult
          amount={amount}
          balance={balance}
          receiptType={receiptType}
          unavailable={Boolean(unavailableMessage)}
        />

        <ReceiptNotice />
      </form>
    </Modal>
  );
}
