import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  CalendarDays,
  Check,
  Info,
  LoaderCircle,
  Wallet,
} from "lucide-react";

import Modal from "../ui/Modal";

import {
  formatCurrency,
} from "../../utils/finance";

import "../../styles/ui.css";

// ============================================
// CONSTANTES
// ============================================

const FORM_ID = "receipt-form";

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function getToday() {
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

function toCents(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) {
    return null;
  }

  const cents = Math.round(amount * 100);

  return Number.isSafeInteger(cents)
    ? cents
    : null;
}

function parseCurrencyInput(value) {
  const digits = String(value)
    .replace(/\D/g, "");

  const cents = Number(digits || 0);

  return Number.isSafeInteger(cents)
    ? cents
    : 0;
}

function formatCurrencyInput(cents) {
  return (cents / 100).toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  );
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

// ============================================
// VALIDAÇÃO DO RECEBIMENTO
// ============================================

function validateReceipt({
  account,
  balance,
  amount,
  receiptDate,
}) {
  if (!account?.id) {
    return "A conta não foi identificada.";
  }

  const status = String(
    account.situacao ?? ""
  ).trim().toLowerCase();

  if (
    account.cancelada ||
    status === "cancelada"
  ) {
    return "Não é possível receber uma conta cancelada.";
  }

  if (
    status === "recebida" ||
    status === "quitada"
  ) {
    return "Esta conta já foi totalmente recebida.";
  }

  if (
    balance === null ||
    balance <= 0
  ) {
    return "Esta conta não possui saldo disponível para recebimento.";
  }

  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0
  ) {
    return "Informe um valor de recebimento válido.";
  }

  if (amount > balance) {
    return "O valor recebido não pode ser superior ao saldo pendente.";
  }

  if (!isValidDate(receiptDate)) {
    return "Informe uma data de recebimento válida.";
  }

  if (receiptDate > getToday()) {
    return "A data do recebimento não pode ser futura.";
  }

  return null;
}

// ============================================
// COMPONENTE: RESUMO DA CONTA
// ============================================

function ReceiptAccountSummary({
  account,
  balance,
}) {
  const originalAmount = toCents(
    account?.valorOriginal
  );

  return (
    <div className="receipt-account-summary">

      <div className="receipt-account-heading">

        <div className="receipt-account-icon">
          <Wallet size={23} />
        </div>

        <div>
          <span>Conta a receber</span>

          <strong>
            {account?.descricao ||
              "Conta sem descrição"}
          </strong>
        </div>

      </div>

      <div className="receipt-account-values">

        <div>
          <span>Valor original</span>

          <strong>
            {originalAmount === null
              ? "—"
              : formatCurrency(
                  originalAmount / 100
                )}
          </strong>
        </div>

        <div>
          <span>Saldo pendente</span>

          <strong className="receipt-pending-value">
            {balance === null
              ? "—"
              : formatCurrency(
                  balance / 100
                )}
          </strong>
        </div>

      </div>
    </div>
  );
}

// ============================================
// COMPONENTE: CAMPOS DO FORMULÁRIO
// ============================================

function ReceiptFields({
  amount,
  receiptDate,
  balance,
  disabled,
  onAmountChange,
  onDateChange,
  onFillBalance,
}) {
  return (
    <>
      {/* VALOR RECEBIDO */}

      <div className="finity-field">

        <div className="receipt-field-heading">

          <label htmlFor="receipt-amount">
            Valor recebido *
          </label>

          <button
            type="button"
            className="receipt-fill-button"
            onClick={onFillBalance}
            disabled={
              disabled ||
              balance === null ||
              balance <= 0
            }
          >
            Receber saldo total
          </button>

        </div>

        <div className="receipt-currency-input">

          <span>R$</span>

          <input
            id="receipt-amount"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={formatCurrencyInput(amount)}
            onChange={onAmountChange}
            disabled={disabled}
            required
          />

        </div>

        <small className="finity-field-hint">
          Informe o valor recebido nesta operação.
        </small>

      </div>

      {/* DATA DO RECEBIMENTO */}

      <div className="finity-field">

        <label htmlFor="receipt-date">
          Data do recebimento *
        </label>

        <div className="receipt-date-input">

          <CalendarDays size={18} />

          <input
            id="receipt-date"
            type="date"
            value={receiptDate}
            max={getToday()}
            onChange={onDateChange}
            disabled={disabled}
            required
          />

        </div>

        <small className="finity-field-hint">
          Data em que o valor foi efetivamente recebido.
        </small>

      </div>
    </>
  );
}

// ============================================
// COMPONENTE: PRÉVIA DO RECEBIMENTO
// ============================================

function ReceiptPreview({
  amount,
  balance,
}) {
  const validAmount =
    balance !== null &&
    amount > 0 &&
    amount <= balance;

  const remainingBalance =
    validAmount
      ? balance - amount
      : null;

  const fullyReceived =
    validAmount &&
    remainingBalance === 0;

  return (
    <div className="receipt-preview">

      <h3>Resumo do recebimento</h3>

      <div className="receipt-preview-row">

        <span>Saldo atual</span>

        <strong>
          {balance === null
            ? "—"
            : formatCurrency(
                balance / 100
              )}
        </strong>

      </div>

      <div className="receipt-preview-row">

        <span>Valor a receber</span>

        <strong className="receipt-preview-income">
          {formatCurrency(amount / 100)}
        </strong>

      </div>

      <div className="receipt-preview-divider" />

      <div className="receipt-preview-row">

        <span>Saldo após recebimento</span>

        <strong>
          {remainingBalance === null
            ? "—"
            : formatCurrency(
                remainingBalance / 100
              )}
        </strong>

      </div>

      <div className="receipt-preview-row">

        <span>Situação prevista</span>

        <span
          className={
            `receipt-preview-status ${
              !validAmount
                ? "neutral"
                : fullyReceived
                  ? "complete"
                  : "partial"
            }`
          }
        >
          {!validAmount
            ? "Aguardando valor"
            : fullyReceived
              ? "Recebida"
              : "Parcial"}
        </span>

      </div>
    </div>
  );
}

// ============================================
// COMPONENTE: AVISO INFORMATIVO
// ============================================

function ReceiptNotice() {
  return (
    <div className="receipt-notice">

      <Info size={18} />

      <p>
        Após a confirmação, o recebimento será
        registrado no sistema e o saldo da
        conta será atualizado conforme os
        dados retornados pela API.
      </p>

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
  // ==========================================
  // ESTADOS
  // ==========================================

  const [amount, setAmount] =
    useState(0);

  const [receiptDate, setReceiptDate] =
    useState(getToday);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState(null);

  const submitLock = useRef(false);

  // ==========================================
  // DADOS DA CONTA
  // ==========================================

  const accountId = account?.id;

  const balance = toCents(
    pendingBalance
  );

  const status = String(
    account?.situacao ?? ""
  ).trim().toLowerCase();

  const unavailable =
    !accountId ||
    Boolean(account?.cancelada) ||
    status === "cancelada" ||
    status === "recebida" ||
    status === "quitada" ||
    balance === null ||
    balance <= 0;

  const disabled =
    saving || unavailable;

  const cannotSubmit =
    disabled ||
    amount <= 0 ||
    amount > balance ||
    !isValidDate(receiptDate) ||
    receiptDate > getToday();

  // ==========================================
  // RESET DO FORMULÁRIO
  // ==========================================

  useEffect(() => {
    if (!open) {
      return;
    }

    setAmount(0);
    setReceiptDate(getToday());
    setError(null);
  }, [open, accountId]);

  // ==========================================
  // ALTERAÇÃO DO VALOR
  // ==========================================

  function handleAmountChange(event) {
    const cents = parseCurrencyInput(
      event.target.value
    );

    setAmount(cents);
    setError(null);
  }

  // ==========================================
  // ALTERAÇÃO DA DATA
  // ==========================================

  function handleDateChange(event) {
    setReceiptDate(event.target.value);
    setError(null);
  }

  // ==========================================
  // PREENCHER SALDO TOTAL
  // ==========================================

  function handleFillBalance() {
    if (
      balance === null ||
      balance <= 0 ||
      disabled
    ) {
      return;
    }

    setAmount(balance);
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

    const validationError = validateReceipt({
      account,
      balance,
      amount,
      receiptDate,
    });

    if (validationError) {
      setError(validationError);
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
      await onSave(
        accountId,
        payload
      );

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
  // RODAPÉ DO MODAL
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
        form={FORM_ID}
        className="finity-btn finity-btn-primary receipt-submit-button"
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
      description="Informe os dados do recebimento desta conta."
      onClose={handleClose}
      loading={saving}
      footer={footer}
    >
      <form
        id={FORM_ID}
        className="finity-form receipt-form"
        onSubmit={handleSubmit}
      >

        <ReceiptAccountSummary
          account={account}
          balance={balance}
        />

        {error && (
          <div
            className="finity-form-error"
            role="alert"
          >
            <Info size={18} />

            <span>{error}</span>
          </div>
        )}

        {unavailable && (
          <div
            className="finity-form-error"
            role="alert"
          >
            <Info size={18} />

            <span>
              Esta conta não está disponível
              para novos recebimentos.
            </span>
          </div>
        )}

        <ReceiptFields
          amount={amount}
          receiptDate={receiptDate}
          balance={balance}
          disabled={disabled}
          onAmountChange={handleAmountChange}
          onDateChange={handleDateChange}
          onFillBalance={handleFillBalance}
        />

        <ReceiptPreview
          amount={amount}
          balance={balance}
        />

        <ReceiptNotice />

      </form>
    </Modal>
  );
}