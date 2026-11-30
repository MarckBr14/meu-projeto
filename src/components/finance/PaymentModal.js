
import {
  useEffect,
  useState,
} from "react";

import {
  Banknote,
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

const FORM_ID = "payment-form";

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

  const number = Number(value);

  if (!Number.isFinite(number)) {
    return null;
  }

  const cents = Math.round(number * 100);

  return Number.isSafeInteger(cents)
    ? cents
    : null;
}

function parseCurrencyInput(value) {
  const digits = String(value).replace(
    /\D/g,
    ""
  );

  const cents = Number(digits || "0");

  return Number.isSafeInteger(cents)
    ? cents
    : null;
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
  if (
    !value ||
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

// ============================================
// VALIDAÇÃO DO PAGAMENTO
// ============================================

function validatePayment({
  account,
  amount,
  balance,
  paymentDate,
}) {
  if (!account) {
    return "A conta não foi identificada.";
  }

  if (account.cancelada) {
    return "Não é possível pagar uma conta cancelada.";
  }

  if (balance === null) {
    return "O saldo pendente da conta não está disponível.";
  }

  if (balance <= 0) {
    return "Esta conta não possui saldo pendente.";
  }

  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0
  ) {
    return "Informe um valor maior que zero.";
  }

  if (amount > balance) {
    return "O pagamento não pode ultrapassar o saldo pendente.";
  }

  if (!isValidDate(paymentDate)) {
    return "Informe uma data de pagamento válida.";
  }

  if (paymentDate > getToday()) {
    return "A data do pagamento não pode ser futura.";
  }

  return "";
}

// ============================================
// COMPONENTE: RESUMO DA CONTA
// ============================================

function PaymentAccountSummary({
  account,
  balance,
}) {
  return (
    <div className="payment-account-summary">
      <div className="payment-account-heading">
        <span className="payment-account-icon">
          <Wallet size={20} />
        </span>

        <div>
          <small>Conta a pagar</small>

          <strong>
            {account?.descricao ||
              "Conta não identificada"}
          </strong>
        </div>
      </div>

      <div className="payment-account-values">
        <div>
          <small>Valor original</small>

          <strong>
            {account?.valorOriginal == null
              ? "—"
              : formatCurrency(
                  account.valorOriginal
                )}
          </strong>
        </div>

        <div>
          <small>Saldo pendente</small>

          <strong className="payment-pending-value">
            {balance === null
              ? "—"
              : formatCurrency(balance / 100)}
          </strong>
        </div>
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE: CAMPOS DO PAGAMENTO
// ============================================

function PaymentFields({
  amount,
  paymentDate,
  balance,
  disabled,
  onAmountChange,
  onDateChange,
  onFillBalance,
}) {
  return (
    <>
      <div className="finity-field">
        <label htmlFor="payment-amount">
          Valor do pagamento <b>*</b>
        </label>

        <div className="payment-currency-input">
          <span>R$</span>

          <input
            id="payment-amount"
            type="text"
            inputMode="numeric"
            value={formatCurrencyInput(amount)}
            onChange={(event) =>
              onAmountChange(event.target.value)
            }
            disabled={disabled}
            required
          />
        </div>

        <button
          type="button"
          className="payment-fill-balance"
          onClick={onFillBalance}
          disabled={
            disabled ||
            balance === null ||
            balance <= 0
          }
        >
          <Wallet size={14} />

          Preencher saldo total
        </button>
      </div>

      <div className="finity-field">
        <label htmlFor="payment-date">
          Data do pagamento <b>*</b>
        </label>

        <div className="payment-date-input">
          <CalendarDays size={17} />

          <input
            id="payment-date"
            type="date"
            value={paymentDate}
            max={getToday()}
            onChange={(event) =>
              onDateChange(event.target.value)
            }
            disabled={disabled}
            required
          />
        </div>

        <small className="finity-field-hint">
          Informe a data em que o pagamento
          foi efetivamente realizado.
        </small>
      </div>
    </>
  );
}

// ============================================
// COMPONENTE: PRÉVIA DO PAGAMENTO
// ============================================

function PaymentPreview({
  amount,
  balance,
}) {
  const validAmount =
    balance !== null &&
    balance > 0 &&
    amount > 0 &&
    amount <= balance;

  const remaining = validAmount
    ? balance - amount
    : null;

  const fullPayment =
    validAmount && remaining === 0;

  return (
    <div className="payment-preview">
      <h3>Resumo do pagamento</h3>

      <div className="payment-preview-row">
        <span>Valor do pagamento</span>

        <strong>
          {validAmount
            ? formatCurrency(amount / 100)
            : "—"}
        </strong>
      </div>

      <div className="payment-preview-row">
        <span>Saldo após pagamento</span>

        <strong>
          {remaining === null
            ? "—"
            : formatCurrency(remaining / 100)}
        </strong>
      </div>

      <div className="payment-preview-divider" />

      <div className="payment-preview-row">
        <span>Tipo de pagamento</span>

        <strong
          className={
            !validAmount
              ? "payment-status-neutral"
              : fullPayment
                ? "payment-status-success"
                : "payment-status-warning"
          }
        >
          {!validAmount
            ? "Não definido"
            : fullPayment
              ? "Integral"
              : "Parcial"}
        </strong>
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE: AVISO FINANCEIRO
// ============================================

function PaymentNotice() {
  return (
    <div className="payment-notice">
      <Info size={17} />

      <p>
        O registro representa um pagamento
        já realizado e deverá gerar uma
        movimentação financeira de despesa.
        Nenhuma transferência bancária será
        efetuada pelo sistema.
      </p>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function PaymentModal({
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

  const [paymentDate, setPaymentDate] =
    useState(getToday);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  // ==========================================
  // DADOS FINANCEIROS
  // ==========================================

  const balance = toCents(pendingBalance);

  const accountId = account?.id;

  const cancelled =
    account?.cancelada === true;

  const unavailable =
    !accountId ||
    cancelled ||
    balance === null ||
    balance <= 0;

  const disabled =
    saving || unavailable;

  const cannotSubmit =
    disabled ||
    amount <= 0 ||
    amount > balance ||
    !isValidDate(paymentDate) ||
    paymentDate > getToday();

  // ==========================================
  // REINICIALIZAÇÃO DO MODAL
  // ==========================================

  useEffect(() => {
    if (!open) return;

    setAmount(0);
    setPaymentDate(getToday());
    setError("");
  }, [open, accountId]);

  // ==========================================
  // EVENTOS DOS CAMPOS
  // ==========================================

  function handleAmountChange(value) {
    const cents = parseCurrencyInput(value);

    if (cents === null) {
      setError(
        "O valor informado ultrapassa o limite permitido."
      );

      return;
    }

    setAmount(cents);
    setError("");
  }

  function handleDateChange(value) {
    setPaymentDate(value);
    setError("");
  }

  function handleFillBalance() {
    if (balance === null || balance <= 0) {
      return;
    }

    setAmount(balance);
    setError("");
  }

  function handleClose() {
    if (saving) return;

    onClose?.();
  }

  // ==========================================
  // REGISTRO DO PAGAMENTO
  // ==========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (saving || !open) return;

    setError("");

    const validationError = validatePayment({
      account,
      amount,
      balance,
      paymentDate,
    });

    if (validationError) {
      setError(validationError);
      return;
    }

    if (typeof onSave !== "function") {
      setError(
        "A integração de pagamentos ainda não foi configurada."
      );

      return;
    }

    const payload = {
      valorPago: amount / 100,
      dataPagamento: paymentDate,
    };

    try {
      setSaving(true);

      await onSave(accountId, payload);

      onClose?.();
    } catch (requestError) {
      setError(
        requestError?.message ||
          "Não foi possível registrar o pagamento."
      );
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // AVISOS DE INDISPONIBILIDADE
  // ==========================================

  const unavailableMessage = !accountId
    ? "A conta não foi identificada."
    : cancelled
      ? "Esta conta está cancelada."
      : balance === null
        ? "O saldo pendente ainda não está disponível."
        : balance <= 0
          ? "Esta conta não possui saldo pendente."
          : "";

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <Modal
      open={open}
      title="Registrar pagamento"
      description="Informe os dados do pagamento realizado."
      onClose={handleClose}
      loading={saving}
      footer={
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
            className="finity-btn finity-btn-primary"
            disabled={cannotSubmit}
          >
            {saving ? (
              <LoaderCircle
                size={16}
                className="finity-spin"
              />
            ) : (
              <Check size={16} />
            )}

            {saving
              ? "Registrando..."
              : "Confirmar pagamento"}
          </button>
        </>
      }
    >
      <form
        id={FORM_ID}
        className="finity-form payment-form"
        onSubmit={handleSubmit}
        noValidate
        aria-busy={saving}
      >
        <PaymentAccountSummary
          account={account}
          balance={balance}
        />

        {unavailableMessage && (
          <div
            className="finity-form-error"
            role="alert"
          >
            {unavailableMessage}
          </div>
        )}

        {error && (
          <div
            className="finity-form-error"
            role="alert"
          >
            {error}
          </div>
        )}

        <PaymentFields
          amount={amount}
          paymentDate={paymentDate}
          balance={balance}
          disabled={disabled}
          onAmountChange={handleAmountChange}
          onDateChange={handleDateChange}
          onFillBalance={handleFillBalance}
        />

        <PaymentPreview
          amount={amount}
          balance={balance}
        />

        <PaymentNotice />
      </form>
    </Modal>
  );
}
