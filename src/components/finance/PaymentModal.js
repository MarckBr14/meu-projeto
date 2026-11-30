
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
  Banknote,
  Info,
  LoaderCircle,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

import Modal from "../ui/Modal";

import { formatCurrency } from "../../utils/finance";

import "../../styles/ui.css";
import "../../styles/payment-modal.css";

// ============================================
// CONSTANTES
// ============================================

const PAYMENT_TYPES = {
  FULL: "full",
  PARTIAL: "partial",
};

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

  if (
    !Number.isFinite(amount) ||
    amount < 0
  ) {
    return null;
  }

  const cents = Math.round(amount * 100);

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

function formatAmount(cents) {
  return cents === null
    ? "—"
    : formatCurrency(cents / 100);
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

function getPaymentProgress(account) {
  const original = toCents(
    account?.valorOriginal
  );

  const paid = toCents(
    account?.totalPago
  );

  if (
    original === null ||
    paid === null ||
    original <= 0
  ) {
    return null;
  }

  return Math.min(
    100,
    Math.max(
      0,
      (paid / original) * 100
    )
  );
}

function getUnavailableMessage(
  account,
  balance
) {
  const id = Number(account?.id);

  if (
    !Number.isSafeInteger(id) ||
    id <= 0
  ) {
    return "A conta não foi identificada.";
  }

  if (account.cancelada) {
    return "Esta conta está cancelada.";
  }

  if (balance === null) {
    return "O saldo pendente não está disponível.";
  }

  if (balance <= 0) {
    return "Esta conta não possui saldo pendente.";
  }

  return "";
}

// ============================================
// VALIDAÇÃO DO PAGAMENTO
// ============================================

function validatePayment({
  account,
  amount,
  balance,
  paymentDate,
  paymentType,
}) {
  const unavailableMessage =
    getUnavailableMessage(
      account,
      balance
    );

  if (unavailableMessage) {
    return unavailableMessage;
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

  if (
    paymentType === PAYMENT_TYPES.PARTIAL &&
    amount === balance
  ) {
    return "Para quitar a conta, selecione o pagamento total.";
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
// RESUMO FINANCEIRO
// ============================================

function PaymentBalanceCard({
  account,
  balance,
}) {
  const progress =
    getPaymentProgress(account);

  const formattedProgress =
    progress === null
      ? null
      : new Intl.NumberFormat("pt-BR", {
          maximumFractionDigits: 1,
        }).format(progress);

  return (
    <section
      className="payment-balance-card"
      aria-label="Resumo financeiro da conta"
    >
      <div
        className="payment-card-decoration"
        aria-hidden="true"
      >
        <span />
        <span />
      </div>

      <div className="payment-balance-content">
        <div className="payment-balance-header">
          <span>Saldo pendente</span>

          <div className="payment-balance-icon">
            <Wallet size={19} />
          </div>
        </div>

        <strong className="payment-balance-amount">
          {formatAmount(balance)}
        </strong>

        {progress !== null && (
          <div className="payment-balance-progress">
            <div
              className="payment-balance-progress-bar"
              role="progressbar"
              aria-label="Percentual já pago"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <div
                className="payment-balance-progress-fill"
                style={{
                  width: `${progress}%`,
                }}
              />
            </div>

            <span>
              {formattedProgress}% do compromisso
              já foi pago
            </span>
          </div>
        )}

        {progress === null && (
          <span className="payment-balance-caption">
            Progresso financeiro indisponível
          </span>
        )}
      </div>
    </section>
  );
}

// ============================================
// SELEÇÃO DO TIPO DE PAGAMENTO
// ============================================

function PaymentTypeOption({
  id,
  name,
  value,
  selected,
  title,
  description,
  disabled,
  onChange,
}) {
  const Icon = selected
    ? CheckCircle2
    : Circle;

  return (
    <label
      htmlFor={id}
      className={`payment-type-option ${
        selected ? "is-selected" : ""
      } ${
        disabled ? "is-disabled" : ""
      }`}
    >
      <input
        id={id}
        name={name}
        type="radio"
        value={value}
        checked={selected}
        disabled={disabled}
        onChange={() => onChange(value)}
      />

      <div className="payment-type-option-header">
        <Icon size={18} />

        <strong>{title}</strong>
      </div>

      <span>{description}</span>
    </label>
  );
}

function PaymentTypeSelector({
  value,
  disabled,
  balance,
  onChange,
}) {
  const groupId = useId();

  return (
    <fieldset
      className="payment-type-selector"
      disabled={disabled}
    >
      <legend>Tipo de pagamento</legend>

      <div className="payment-type-options">
        <PaymentTypeOption
          id={`${groupId}-full`}
          name={groupId}
          value={PAYMENT_TYPES.FULL}
          selected={
            value === PAYMENT_TYPES.FULL
          }
          title="Total"
          description="Quitar compromisso"
          disabled={disabled}
          onChange={onChange}
        />

        <PaymentTypeOption
          id={`${groupId}-partial`}
          name={groupId}
          value={PAYMENT_TYPES.PARTIAL}
          selected={
            value === PAYMENT_TYPES.PARTIAL
          }
          title="Parcial"
          description="Informar outro valor"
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
// CAMPO DE VALOR
// ============================================

function PaymentAmount({
  amount,
  balance,
  paymentType,
  disabled,
  onChange,
}) {
  const inputId = useId();

  const isFullPayment =
    paymentType === PAYMENT_TYPES.FULL;

  const formattedAmount =
    formatCurrencyInput(amount);

  const exceedsBalance =
    balance !== null &&
    amount > balance;

  const equalsBalance =
    !isFullPayment &&
    balance !== null &&
    amount > 0 &&
    amount === balance;

  const invalid =
    exceedsBalance || equalsBalance;

  const hint = exceedsBalance
    ? "O valor ultrapassa o saldo pendente."
    : equalsBalance
      ? "Selecione pagamento total para quitar a conta."
      : isFullPayment
        ? "O valor corresponde ao saldo pendente."
        : "Informe o valor efetivamente pago.";

  return (
    <div
      className={`payment-amount-panel ${
        invalid ? "has-error" : ""
      }`}
    >
      <label htmlFor={inputId}>
        Valor do pagamento
      </label>

      <div className="payment-amount-control">
        <span>R$</span>

        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={formattedAmount}
          readOnly={isFullPayment}
          disabled={disabled}
          aria-invalid={invalid}
          aria-describedby={`${inputId}-hint`}
          style={{
            width: `${formattedAmount.length}ch`,
          }}
          onFocus={(event) => {
            if (!isFullPayment) {
              event.target.select();
            }
          }}
          onChange={(event) =>
            onChange(event.target.value)
          }
        />
      </div>

      <span
        id={`${inputId}-hint`}
        className="payment-amount-hint"
      >
        {hint}
      </span>
    </div>
  );
}

// ============================================
// DATA DO PAGAMENTO
// ============================================

function PaymentDate({
  value,
  disabled,
  onChange,
}) {
  const inputId = useId();

  return (
    <div className="payment-date-field">
      <label htmlFor={inputId}>
        Data do pagamento <b>*</b>
      </label>

      <div className="payment-date-control">
        <CalendarDays
          size={18}
          aria-hidden="true"
        />

        <input
          id={inputId}
          type="date"
          value={value}
          max={getToday()}
          disabled={disabled}
          required
          onChange={(event) =>
            onChange(event.target.value)
          }
        />
      </div>

      <small>
        Data em que o pagamento foi realizado.
      </small>
    </div>
  );
}

// ============================================
// PRÉVIA FINANCEIRA
// ============================================

function PaymentResult({
  amount,
  balance,
  paymentType,
}) {
  const validAmount =
    balance !== null &&
    balance > 0 &&
    Number.isSafeInteger(amount) &&
    amount > 0 &&
    amount <= balance &&
    !(
      paymentType === PAYMENT_TYPES.PARTIAL &&
      amount === balance
    );

  const remaining = validAmount
    ? balance - amount
    : null;

  const completed =
    validAmount && remaining === 0;

  return (
    <section
      className="payment-result"
      aria-label="Prévia do pagamento"
      aria-live="polite"
    >
      <div className="payment-result-row">
        <div className="payment-result-label">
          <ArrowRight size={17} />

          <span>
            Saldo após o pagamento
          </span>
        </div>

        <strong
          className={`payment-result-value ${
            completed ? "is-complete" : ""
          }`}
        >
          {formatAmount(remaining)}
        </strong>
      </div>

      {validAmount && (
        <div
          className={`payment-result-feedback ${
            completed ? "success" : "partial"
          }`}
        >
          {completed ? (
            <CheckCircle2 size={17} />
          ) : (
            <Info size={17} />
          )}

          <p>
            {completed
              ? "Este pagamento quitará completamente a conta."
              : "A conta continuará com saldo pendente após este pagamento."}
          </p>
        </div>
      )}
    </section>
  );
}

// ============================================
// AVISO FINANCEIRO
// ============================================

function PaymentNotice() {
  return (
    <div className="payment-register-notice">
      <Info size={16} />

      <p>
        Registre somente pagamentos já realizados.
        Nenhuma transferência bancária será
        efetuada pelo Finity.
      </p>
    </div>
  );
}

// ============================================
// FEEDBACK DE ERRO
// ============================================

function PaymentError({ message }) {
  if (!message) {
    return null;
  }

  return (
    <div
      className="payment-modal-error"
      role="alert"
    >
      <AlertCircle size={18} />

      <span>{message}</span>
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
  const formId = useId();

  const submitLock = useRef(false);

  // ==========================================
  // ESTADOS
  // ==========================================

  const [paymentType, setPaymentType] =
    useState(PAYMENT_TYPES.FULL);

  const [partialAmount, setPartialAmount] =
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

  const accountId = account?.id;

  const balance = toCents(
    pendingBalance
  );

  const amount =
    paymentType === PAYMENT_TYPES.FULL
      ? balance ?? 0
      : partialAmount;

  const unavailableMessage =
    getUnavailableMessage(
      account,
      balance
    );

  const disabled =
    saving || Boolean(unavailableMessage);

  const validationError =
    validatePayment({
      account,
      amount,
      balance,
      paymentDate,
      paymentType,
    });

  const cannotSubmit =
    disabled ||
    Boolean(validationError) ||
    typeof onSave !== "function";

  // ==========================================
  // REINICIALIZAÇÃO
  // ==========================================

  useEffect(() => {
    if (!open) {
      return;
    }

    setPaymentType(PAYMENT_TYPES.FULL);
    setPartialAmount(0);
    setPaymentDate(getToday());
    setError("");
  }, [open, accountId]);

  // ==========================================
  // EVENTOS
  // ==========================================

  function handleTypeChange(value) {
    if (
      disabled ||
      submitLock.current
    ) {
      return;
    }

    if (
      value !== PAYMENT_TYPES.FULL &&
      value !== PAYMENT_TYPES.PARTIAL
    ) {
      return;
    }

    if (
      value === PAYMENT_TYPES.PARTIAL &&
      (balance === null || balance <= 1)
    ) {
      return;
    }

    setPaymentType(value);
    setError("");
  }

  function handleAmountChange(value) {
    if (
      disabled ||
      submitLock.current ||
      paymentType !== PAYMENT_TYPES.PARTIAL
    ) {
      return;
    }

    const cents =
      parseCurrencyInput(value);

    if (cents === null) {
      setError(
        "O valor informado ultrapassa o limite permitido."
      );

      return;
    }

    setPartialAmount(cents);
    setError("");
  }

  function handleDateChange(value) {
    if (
      disabled ||
      submitLock.current
    ) {
      return;
    }

    setPaymentDate(value);
    setError("");
  }

  function handleClose() {
    if (
      saving ||
      submitLock.current
    ) {
      return;
    }

    onClose?.();
  }

  // ==========================================
  // REGISTRO DO PAGAMENTO
  // ==========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      saving ||
      submitLock.current ||
      !open
    ) {
      return;
    }

    setError("");

    const currentValidation =
      validatePayment({
        account,
        amount,
        balance,
        paymentDate,
        paymentType,
      });

    if (currentValidation) {
      setError(currentValidation);
      return;
    }

    if (typeof onSave !== "function") {
      setError(
        "A integração de pagamentos não está disponível."
      );

      return;
    }

    const payload = {
      valorPago: amount / 100,
      dataPagamento: paymentDate,
    };

    submitLock.current = true;

    setSaving(true);

    try {
      await onSave(
        accountId,
        payload
      );

      onClose?.();
    } catch (requestError) {
      setError(
        requestError?.message ||
          "Não foi possível registrar o pagamento."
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
    account?.descricao ||
    "Conta não identificada";

  const formattedAccountId =
    accountId
      ? `#${String(accountId).padStart(5, "0")}`
      : "";

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <Modal
      open={open}
      size="large"
      fixedLayout
      className="finity-payment-modal"
      title="Registrar pagamento"
      description={`${accountDescription}${
        formattedAccountId
          ? ` · ${formattedAccountId}`
          : ""
      }`}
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
            form={formId}
            className="finity-btn finity-btn-primary payment-confirm-button"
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
              : "Confirmar pagamento"}
          </button>
        </>
      }
    >
      <form
        id={formId}
        className="payment-register-form"
        onSubmit={handleSubmit}
        noValidate
        aria-busy={saving}
      >
        <PaymentBalanceCard
          account={account}
          balance={balance}
        />

        <PaymentError
          message={unavailableMessage}
        />

        <PaymentError
          message={error}
        />

        <PaymentTypeSelector
          value={paymentType}
          balance={balance}
          disabled={disabled}
          onChange={handleTypeChange}
        />

        <div className="payment-input-grid">
          <PaymentAmount
            amount={amount}
            balance={balance}
            paymentType={paymentType}
            disabled={disabled}
            onChange={handleAmountChange}
          />

          <PaymentDate
            value={paymentDate}
            disabled={disabled}
            onChange={handleDateChange}
          />
        </div>

        <PaymentResult
          amount={amount}
          balance={balance}
          paymentType={paymentType}
        />

        <PaymentNotice />
      </form>
    </Modal>
  );
}
