import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  AlertCircle,
  Info,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import Select from "../components/ui/Select";
import Skeleton from "../components/ui/Skeleton";

import FinancialPreview from "../components/finance/FinancialPreview";
import FormProgress from "../components/finance/FormProgress";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";

import {
  asArray,
  formatDate,
} from "../utils/finance";

import "../styles/financial-form.css";

// ============================================
// CONSTANTES
// ============================================

const MAX_DESCRIPTION_LENGTH = 255;
const MAX_AMOUNT_CENTS = 999999999999;

const TRANSACTION_TYPES = [
  {
    value: "RECEITA",
    label: "Entrada",
    description: "Valores recebidos",
    variant: "income",
    icon: ArrowDownLeft,
  },
  {
    value: "DESPESA",
    label: "Saída",
    description: "Valores pagos",
    variant: "expense",
    icon: ArrowUpRight,
  },
];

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

function createInitialForm() {
  return {
    tipo: "RECEITA",
    valorCentavos: 0,
    dataMovimentacao: getToday(),
    idCategoria: "",
    idCentroCusto: "",
    descricao: "",
  };
}

function isValidId(value) {
  return Number.isInteger(value) && value > 0;
}

function belongsToCompany(item, companyId) {
  return Number(item.idEmpresa) === companyId;
}

function isValidAmount(cents) {
  return (
    Number.isSafeInteger(cents) &&
    cents > 0 &&
    cents <= MAX_AMOUNT_CENTS
  );
}

function parseCurrencyInput(value) {
  const digits = String(value).replace(/\D/g, "");

  if (!digits) return 0;

  const cents = Number(digits);

  if (
    !Number.isSafeInteger(cents) ||
    cents > MAX_AMOUNT_CENTS
  ) {
    return null;
  }

  return cents;
}

function formatCurrencyInput(cents) {
  return (cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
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

function createSelectOptions(items) {
  return items.map((item) => ({
    value: String(item.id),
    label: item.nome,
  }));
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadPageData({ signal }) {
  const [categories, centers] = await Promise.all([
    finityApi.categories({ signal }),
    finityApi.costCenters({ signal }),
  ]);

  return {
    categories,
    centers,
  };
}

// ============================================
// VALIDAÇÃO DOS CAMPOS
// ============================================

function validateFields({
  form,
  categories,
  centers,
  companyId,
  currentUserId,
}) {
  const errors = {};

  if (
    !isValidId(companyId) ||
    !isValidId(currentUserId)
  ) {
    errors.session =
      "Sua sessão não foi identificada. Faça login novamente.";
  }

  const validType = TRANSACTION_TYPES.some(
    (type) => type.value === form.tipo
  );

  if (!validType) {
    errors.tipo = "Selecione o tipo de movimentação.";
  }

  if (!isValidAmount(form.valorCentavos)) {
    errors.valorCentavos =
      "Informe um valor válido maior que zero.";
  }

  if (!isValidDate(form.dataMovimentacao)) {
    errors.dataMovimentacao = "Informe uma data válida.";
  }

  const selectedCategory = categories.find(
    (category) =>
      String(category.id) === form.idCategoria
  );

  if (
    !selectedCategory ||
    !selectedCategory.ativo ||
    selectedCategory.tipo !== form.tipo ||
    !belongsToCompany(selectedCategory, companyId)
  ) {
    errors.idCategoria =
      "Selecione uma categoria válida.";
  }

  if (form.idCentroCusto) {
    const selectedCenter = centers.find(
      (center) =>
        String(center.id) === form.idCentroCusto
    );

    if (
      !selectedCenter ||
      !selectedCenter.ativo ||
      !belongsToCompany(selectedCenter, companyId)
    ) {
      errors.idCentroCusto =
        "Selecione um centro de custo válido.";
    }
  }

  const description = form.descricao.trim();

  if (!description) {
    errors.descricao =
      "Informe a descrição da movimentação.";
  } else if (
    description.length > MAX_DESCRIPTION_LENGTH
  ) {
    errors.descricao =
      `Utilize até ${MAX_DESCRIPTION_LENGTH} caracteres.`;
  }

  return errors;
}

// ============================================
// PREPARAÇÃO DO PAYLOAD
// ============================================

function buildPayload(form, companyId, currentUserId) {
  return {
    idEmpresa: companyId,
    idUsuario: currentUserId,
    idCategoria: Number(form.idCategoria),

    idCentroCusto: form.idCentroCusto
      ? Number(form.idCentroCusto)
      : null,

    tipo: form.tipo,
    valor: form.valorCentavos / 100,
    dataMovimentacao: form.dataMovimentacao,
    descricao: form.descricao.trim(),
  };
}

// ============================================
// PROGRESSO DO PREENCHIMENTO
// ============================================

function getProgress(form, selectedCategory) {
  const requiredFields = [
    isValidAmount(form.valorCentavos),
    Boolean(selectedCategory),
    isValidDate(form.dataMovimentacao),
    Boolean(form.descricao.trim()) &&
      form.descricao.trim().length <= MAX_DESCRIPTION_LENGTH,
  ];

  return {
    completed: requiredFields.filter(Boolean).length,
    total: requiredFields.length,
  };
}

// ============================================
// CABEÇALHO
// ============================================

function TransactionHeading() {
  return (
    <header className="flow-page-heading animate-fade-in">
      <div className="flow-heading-content">
        <h1>Nova movimentação</h1>

        <p>
          Registre uma entrada ou saída nas finanças
          da sua empresa.
        </p>
      </div>

      <div
        className="flow-heading-icon"
        aria-hidden="true"
      >
        <ArrowLeftRight size={23} strokeWidth={1.8} />
      </div>
    </header>
  );
}

// ============================================
// MENSAGEM DE ERRO DO CAMPO
// ============================================

function FieldError({ id, message }) {
  if (!message) return null;

  return (
    <span
      id={id}
      className="flow-field-error"
      role="alert"
    >
      <AlertCircle size={13} aria-hidden="true" />

      {message}
    </span>
  );
}

// ============================================
// SELETOR DO TIPO DE MOVIMENTAÇÃO
// ============================================

function TransactionType({
  value,
  onChange,
  disabled,
  error,
}) {
  return (
    <fieldset
      className="flow-type-section"
      disabled={disabled}
    >
      <legend>O que vamos registrar?</legend>

      <p className="flow-section-description">
        Escolha a natureza da movimentação.
      </p>

      <div className="flow-type-selector">
        {TRANSACTION_TYPES.map((option) => {
          const Icon = option.icon;
          const selected = value === option.value;

          return (
            <label
              key={option.value}
              className={[
                "flow-type-option",
                option.variant,
                selected ? "is-selected" : "",
              ].filter(Boolean).join(" ")}
            >
              <input
                className="flow-type-radio"
                type="radio"
                name="tipo"
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
              />

              <span
                className="flow-type-icon"
                aria-hidden="true"
              >
                <Icon size={21} strokeWidth={1.8} />
              </span>

              <span className="flow-type-text">
                <strong>{option.label}</strong>
                <small>{option.description}</small>
              </span>

              <span
                className="flow-type-indicator"
                aria-hidden="true"
              >
                {selected && <Check size={12} />}
              </span>
            </label>
          );
        })}
      </div>

      <FieldError message={error} />
    </fieldset>
  );
}

// ============================================
// CAMPO MONETÁRIO
// ============================================

function TransactionAmount({
  value,
  type,
  onChange,
  disabled,
  error,
}) {
  const income = type === "RECEITA";

  function handleAmountChange(event) {
    const cents = parseCurrencyInput(event.target.value);

    if (cents !== null) {
      onChange(cents);
    }
  }

  return (
    <section
      className={[
        "flow-amount-section",
        income ? "income" : "expense",
        error ? "has-error" : "",
      ].filter(Boolean).join(" ")}
    >
      <label
        htmlFor="flow-transaction-amount"
        className="flow-amount-label"
      >
        Qual é o valor?
      </label>

      <div className="flow-amount-control">
        <span
          className="flow-currency-symbol"
          aria-hidden="true"
        >
          R$
        </span>

        <input
          id="flow-transaction-amount"
          className="flow-amount-input"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          spellCheck={false}
          required
          disabled={disabled}
          value={formatCurrencyInput(value)}
          style={{
            width: `${formatCurrencyInput(value).length}ch`,
          }}
          onChange={handleAmountChange}
          onFocus={(event) => event.target.select()}
          aria-label="Valor da movimentação em reais"
          aria-invalid={Boolean(error)}
          aria-describedby={
            error
              ? "flow-amount-error"
              : "flow-amount-hint"
          }
        />
      </div>

      <p
        id="flow-amount-hint"
        className="flow-amount-hint"
      >
        {income
          ? "Valor que entra nas finanças da empresa."
          : "Valor que sai das finanças da empresa."}
      </p>

      <FieldError
        id="flow-amount-error"
        message={error}
      />
    </section>
  );
}

// ============================================
// INFORMAÇÕES DA MOVIMENTAÇÃO
// ============================================

function TransactionFields({
  form,
  categories,
  centers,
  disabled,
  errors,
  onChange,
}) {
  const categoryOptions = createSelectOptions(categories);

  const centerOptions = [
    {
      value: "",
      label: "Sem centro de custo",
    },
    ...createSelectOptions(centers),
  ];

  const income = form.tipo === "RECEITA";

  return (
    <section className="flow-fields-section">
      <div className="flow-section-heading">
        <h2>Detalhes da movimentação</h2>

        <p>
          Organize as informações para facilitar
          suas consultas futuras.
        </p>
      </div>

      <div className="flow-fields-grid">
        {/* Categoria */}

        <div className="flow-field">
          <Select
            label="Categoria"
            required
            value={form.idCategoria}
            options={categoryOptions}
            placeholder="Selecione uma categoria"
            disabled={
              disabled || categories.length === 0
            }
            error={errors.idCategoria}
            onChange={(value) =>
              onChange("idCategoria", value)
            }
          />

          {!disabled && categories.length === 0 && (
            <small className="flow-field-hint">
              Nenhuma categoria ativa para este tipo
              de movimentação.
            </small>
          )}
        </div>

        {/* Data */}

        <div className="flow-field">
          <label htmlFor="flow-transaction-date">
            Data da movimentação
            <span className="flow-required"> *</span>
          </label>

          <input
            id="flow-transaction-date"
            className="flow-input"
            type="date"
            required
            disabled={disabled}
            value={form.dataMovimentacao}
            aria-invalid={Boolean(errors.dataMovimentacao)}
            aria-describedby={
              errors.dataMovimentacao
                ? "flow-date-error"
                : undefined
            }
            onChange={(event) =>
              onChange(
                "dataMovimentacao",
                event.target.value
              )
            }
          />

          <FieldError
            id="flow-date-error"
            message={errors.dataMovimentacao}
          />
        </div>

        {/* Centro de custo */}

        <div className="flow-field flow-field-full">
          <Select
            label="Centro de custo"
            value={form.idCentroCusto}
            options={centerOptions}
            disabled={disabled}
            error={errors.idCentroCusto}
            onChange={(value) =>
              onChange("idCentroCusto", value)
            }
          />

          <small className="flow-field-hint">
            Opcional. Identifique a área ou projeto
            relacionado à movimentação.
          </small>
        </div>

        {/* Descrição */}

        <div className="flow-field flow-field-full">
          <label htmlFor="flow-transaction-description">
            Descrição
            <span className="flow-required"> *</span>
          </label>

          <textarea
            id="flow-transaction-description"
            className="flow-textarea"
            required
            rows={3}
            disabled={disabled}
            maxLength={MAX_DESCRIPTION_LENGTH}
            value={form.descricao}
            aria-invalid={Boolean(errors.descricao)}
            aria-describedby={
              errors.descricao
                ? "flow-description-error flow-character-count"
                : "flow-character-count"
            }
            placeholder={
              income
                ? "Ex.: Recebimento de um cliente..."
                : "Ex.: Pagamento de um fornecedor..."
            }
            onChange={(event) =>
              onChange("descricao", event.target.value)
            }
          />

          <div className="flow-description-footer">
            <FieldError
              id="flow-description-error"
              message={errors.descricao}
            />

            <small
              id="flow-character-count"
              className="flow-character-count"
            >
              {form.descricao.length}/{MAX_DESCRIPTION_LENGTH}
            </small>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================
// AVISO DE PREPARAÇÃO
// ============================================

function PreparationNotice() {
  return (
    <section className="flow-preparation-notice">
      <div
        className="flow-notice-icon"
        aria-hidden="true"
      >
        <Info size={18} />
      </div>

      <div className="flow-notice-content">
        <h2>Modo de preparação</h2>

        <p>
          Preencha e valide os dados da movimentação.
          Nenhum registro será salvo no servidor.
        </p>
      </div>
    </section>
  );
}

// ============================================
// ORIENTAÇÃO FINANCEIRA
// ============================================

function FinancialGuidance() {
  return (
    <div className="flow-financial-guidance">
      <Info size={15} aria-hidden="true" />

      <p>
        Evite registrar novamente valores já
        contabilizados em pagamentos ou recebimentos.
      </p>
    </div>
  );
}

// ============================================
// FEEDBACK DA VALIDAÇÃO
// ============================================

function ValidationFeedback({ validated, error }) {
  if (!validated && !error) return null;

  const Icon = validated
    ? CheckCircle2
    : AlertCircle;

  return (
    <div
      className={[
        "flow-validation-feedback",
        validated ? "is-success" : "is-error",
      ].join(" ")}
      role={validated ? "status" : "alert"}
    >
      <Icon size={20} aria-hidden="true" />

      <div>
        <strong>
          {validated
            ? "Tudo certo com sua movimentação!"
            : "Revise as informações"}
        </strong>

        <p>
          {validated
            ? "Dados validados. Nenhum registro foi salvo."
            : error}
        </p>
      </div>
    </div>
  );
}

// ============================================
// AÇÕES DO FORMULÁRIO
// ============================================

function TransactionActions({
  disabled,
  validated,
}) {
  return (
    <footer className="flow-form-actions">
      <Link
        className="flow-secondary-button"
        to="/movimentacoes"
      >
        Cancelar
      </Link>

      <button
        className="flow-primary-button"
        type="submit"
        disabled={disabled}
      >
        {validated
          ? "Validar novamente"
          : "Validar movimentação"}

        <ArrowRight
          size={17}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </button>
    </footer>
  );
}

// ============================================
// SKELETON DO FORMULÁRIO
// ============================================

function TransactionFormSkeleton() {
  return (
    <div
      className="flow-layout"
      aria-busy="true"
      aria-label="Carregando formulário"
    >
      <div className="flow-form-card flow-skeleton-card">
        <Skeleton width="42%" height={18} />
        <Skeleton width="65%" height={12} />

        <div className="flow-skeleton-grid">
          <Skeleton variant="rounded" height={72} />
          <Skeleton variant="rounded" height={72} />
        </div>

        <Skeleton variant="rounded" height={156} />

        <Skeleton width="40%" height={18} />

        <div className="flow-skeleton-grid">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="flow-skeleton-field"
            >
              <Skeleton width="45%" height={12} />
              <Skeleton variant="rounded" height={44} />
            </div>
          ))}
        </div>

        <Skeleton variant="rounded" height={100} />
        <Skeleton variant="rounded" height={48} />
      </div>

      <aside className="flow-aside">
        <Skeleton variant="rounded" height={300} />
        <Skeleton variant="rounded" height={100} />
        <Skeleton variant="rounded" height={90} />
      </aside>
    </div>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function NewTransactionPage() {
  const session = getSession();

  const companyId = Number(session?.idEmpresa);
  const currentUserId = Number(session?.idUsuario);

  const validSession =
    isValidId(companyId) &&
    isValidId(currentUserId);

  const loader = useCallback(
    ({ signal }) =>
      validSession
        ? loadPageData({ signal })
        : Promise.resolve(null),
    [validSession]
  );

  const {
    data,
    loading,
    error,
    reload,
  } = useApiResource(loader);

  const [form, setForm] = useState(createInitialForm);

  const [fieldErrors, setFieldErrors] = useState({});

  const [formError, setFormError] = useState("");

  const [validated, setValidated] = useState(false);

  // ==========================================
  // DADOS DERIVADOS
  // ==========================================

  const categories = useMemo(
    () =>
      validSession
        ? asArray(data?.categories).filter(
            (category) =>
              category.ativo &&
              category.tipo === form.tipo &&
              belongsToCompany(category, companyId)
          )
        : [],
    [data, companyId, form.tipo, validSession]
  );

  const centers = useMemo(
    () =>
      validSession
        ? asArray(data?.centers).filter(
            (center) =>
              center.ativo &&
              belongsToCompany(center, companyId)
          )
        : [],
    [data, companyId, validSession]
  );

  const selectedCategory = categories.find(
    (category) =>
      String(category.id) === form.idCategoria
  );

  const selectedCenter = centers.find(
    (center) =>
      String(center.id) === form.idCentroCusto
  );

  const progress = getProgress(form, selectedCategory);

  const pageError = !validSession
    ? "Sua sessão não foi identificada. Faça login novamente."
    : error;

  const disabled = loading || Boolean(pageError);

  // ==========================================
  // ALTERAÇÕES DO FORMULÁRIO
  // ==========================================

  function clearFeedback() {
    setFormError("");
    setValidated(false);
  }

  function clearFieldErrors(fields) {
    setFieldErrors((current) => {
      const next = { ...current };

      fields.forEach((field) => {
        delete next[field];
      });

      return next;
    });
  }

  function handleChange(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    clearFieldErrors([field]);
    clearFeedback();
  }

  function handleTypeChange(type) {
    if (type === form.tipo) return;

    setForm((current) => ({
      ...current,
      tipo: type,
      idCategoria: "",
    }));

    clearFieldErrors(["tipo", "idCategoria"]);
    clearFeedback();
  }

  // ==========================================
  // VALIDAÇÃO DA MOVIMENTAÇÃO
  // ==========================================

  function handleSubmit(event) {
    event.preventDefault();

    if (disabled) return;

    clearFeedback();

    const errors = validateFields({
      form,
      categories,
      centers,
      companyId,
      currentUserId,
    });

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setFormError(
        errors.session ||
          "Confira os campos destacados antes de continuar."
      );

      return;
    }

    const payload = buildPayload(
      form,
      companyId,
      currentUserId
    );

    /*
     * Modo de preparação.
     *
     * O payload está pronto para a futura
     * integração com o endpoint de cadastro.
     *
     * Nenhuma requisição POST é realizada.
     */

    if (payload.valor > 0) {
      setValidated(true);
    }
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="financial-flow-page">
      <TransactionHeading />

      {loading && !pageError ? (
        <TransactionFormSkeleton />
      ) : (
        <>
          {pageError && (
            <ApiFeedback
              loading={false}
              error={pageError}
              onRetry={validSession ? reload : undefined}
            />
          )}

          <div className="flow-layout">
            <form
              className="flow-form-card animate-slide-up"
              onSubmit={handleSubmit}
              noValidate
            >
              <TransactionType
                value={form.tipo}
                disabled={disabled}
                error={fieldErrors.tipo}
                onChange={handleTypeChange}
              />

              <TransactionAmount
                value={form.valorCentavos}
                type={form.tipo}
                disabled={disabled}
                error={fieldErrors.valorCentavos}
                onChange={(value) =>
                  handleChange("valorCentavos", value)
                }
              />

              <TransactionFields
                form={form}
                categories={categories}
                centers={centers}
                disabled={disabled}
                errors={fieldErrors}
                onChange={handleChange}
              />

              <FinancialGuidance />

              <ValidationFeedback
                validated={validated}
                error={formError}
              />

              <TransactionActions
                disabled={
                  disabled || categories.length === 0
                }
                validated={validated}
              />
            </form>

            <aside className="flow-aside">
              <div className="flow-aside-content">
                <FinancialPreview
                  type={form.tipo}
                  amount={form.valorCentavos / 100}
                  category={
                    selectedCategory?.nome ||
                    "Não selecionada"
                  }
                  costCenter={
                    selectedCenter?.nome ||
                    "Não informado"
                  }
                  date={
                    isValidDate(form.dataMovimentacao)
                      ? formatDate(form.dataMovimentacao)
                      : "Não informada"
                  }
                  description={form.descricao.trim()}
                />

                <FormProgress
                  completed={progress.completed}
                  total={progress.total}
                />

                <PreparationNotice />
              </div>
            </aside>
          </div>
        </>
      )}
    </section>
  );
}