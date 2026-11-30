
import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  FileText,
  Lightbulb,
  Wallet,
  AlertCircle,
  Info,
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

// ============================================
// CONSTANTES
// ============================================

const FORM_ID = "transaction-form";

const MAX_DESCRIPTION_LENGTH = 255;

const MAX_AMOUNT_CENTS = 999999999999;

const TRANSACTION_TYPES = [
  {
    value: "RECEITA",
    label: "Entrada",
    description: "Receitas e valores recebidos.",
    className: "income",
    icon: ArrowUp,
  },
  {
    value: "DESPESA",
    label: "Saída",
    description: "Despesas e valores pagos.",
    className: "expense",
    icon: ArrowDown,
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

function belongsToCompany(item, companyId) {
  return Number(item.idEmpresa) === companyId;
}

function isValidId(value) {
  return (
    Number.isInteger(value) &&
    value > 0
  );
}

function parseCurrencyInput(value) {
  const digits = String(value).replace(
    /\D/g,
    ""
  );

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
// CARREGAMENTO DOS DADOS
// ============================================

async function loadPageData({ signal }) {
  const [categories, centers] =
    await Promise.all([
      finityApi.categories({ signal }),
      finityApi.costCenters({ signal }),
    ]);

  return {
    categories,
    centers,
  };
}

// ============================================
// VALIDAÇÃO DO FORMULÁRIO
// ============================================

function validateForm({
  form,
  categories,
  centers,
  companyId,
  currentUserId,
}) {
  if (
    !isValidId(companyId) ||
    !isValidId(currentUserId)
  ) {
    return "Sua sessão não foi identificada. Faça login novamente.";
  }

  const validType = TRANSACTION_TYPES.some(
    (type) => type.value === form.tipo
  );

  if (!validType) {
    return "Selecione o tipo de movimentação.";
  }

  if (
    !Number.isSafeInteger(form.valorCentavos) ||
    form.valorCentavos <= 0 ||
    form.valorCentavos > MAX_AMOUNT_CENTS
  ) {
    return "Informe um valor válido maior que zero.";
  }

  if (!isValidDate(form.dataMovimentacao)) {
    return "Informe uma data válida.";
  }

  const selectedCategory = categories.find(
    (category) =>
      String(category.id) === form.idCategoria
  );

  if (
    !selectedCategory ||
    !selectedCategory.ativo ||
    selectedCategory.tipo !== form.tipo ||
    !belongsToCompany(
      selectedCategory,
      companyId
    )
  ) {
    return "Selecione uma categoria válida para o tipo de movimentação.";
  }

  if (form.idCentroCusto) {
    const selectedCenter = centers.find(
      (center) =>
        String(center.id) === form.idCentroCusto
    );

    if (
      !selectedCenter ||
      !selectedCenter.ativo ||
      !belongsToCompany(
        selectedCenter,
        companyId
      )
    ) {
      return "Selecione um centro de custo válido.";
    }
  }

  const description = form.descricao.trim();

  if (!description) {
    return "Informe a descrição da movimentação.";
  }

  if (
    description.length >
    MAX_DESCRIPTION_LENGTH
  ) {
    return `A descrição deve possuir até ${MAX_DESCRIPTION_LENGTH} caracteres.`;
  }

  return "";
}

// ============================================
// MONTAGEM DO PAYLOAD
// ============================================

function buildPayload(
  form,
  companyId,
  currentUserId
) {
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
// COMPONENTE: TIPO DE MOVIMENTAÇÃO
// ============================================

function TransactionType({
  value,
  onChange,
  disabled,
}) {
  return (
    <section className="form-section">
      <h2>Tipo de movimentação</h2>

      <p className="form-hint">
        Selecione se será uma entrada ou saída.
      </p>

      <div
        className="type-choice"
        role="group"
        aria-label="Tipo de movimentação"
      >
        {TRANSACTION_TYPES.map((option) => {
          const Icon = option.icon;

          const selected =
            value === option.value;

          return (
            <button
              key={option.value}
              className={[
                "type-option",
                option.className,
                selected ? "selected" : "",
              ].filter(Boolean).join(" ")}
              type="button"
              aria-pressed={selected}
              disabled={disabled}
              onClick={() =>
                onChange(option.value)
              }
            >
              <span className="type-option-icon">
                <Icon size={20} />
              </span>

              <span>
                <strong>{option.label}</strong>

                <small>
                  {option.description}
                </small>
              </span>

              <i
                className="choice-radio"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: INFORMAÇÕES PRINCIPAIS
// ============================================

function TransactionFields({
  form,
  categories,
  centers,
  disabled,
  onChange,
}) {
  function handleAmountChange(event) {
    const cents = parseCurrencyInput(
      event.target.value
    );

    if (cents === null) return;

    onChange("valorCentavos", cents);
  }

  return (
    <>
      <section className="form-section">
        <h2>Informações principais</h2>

        <p className="form-hint">
          Preencha os dados financeiros da
          movimentação.
        </p>

        <div className="form-fields">
          <label>
            Valor <b>*</b>

            <div className="input-with-icon">
              <Wallet size={15} />

              <span>R$</span>

              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                required
                disabled={disabled}
                value={formatCurrencyInput(
                  form.valorCentavos
                )}
                onChange={handleAmountChange}
                placeholder="0,00"
                aria-label="Valor da movimentação"
              />
            </div>
          </label>

          <label>
            Data <b>*</b>

            <div className="input-with-icon">
              <CalendarDays size={15} />

              <input
                type="date"
                required
                disabled={disabled}
                value={form.dataMovimentacao}
                onChange={(event) =>
                  onChange(
                    "dataMovimentacao",
                    event.target.value
                  )
                }
              />
            </div>
          </label>

          <label>
            Categoria <b>*</b>

            <select
              required
              disabled={
                disabled ||
                categories.length === 0
              }
              value={form.idCategoria}
              onChange={(event) =>
                onChange(
                  "idCategoria",
                  event.target.value
                )
              }
            >
              <option value="">
                Selecione uma categoria
              </option>

              {categories.map((category) => (
                <option
                  key={category.id}
                  value={String(category.id)}
                >
                  {category.nome}
                </option>
              ))}
            </select>

            {!disabled &&
              categories.length === 0 && (
                <small className="form-hint">
                  Nenhuma categoria ativa para
                  este tipo de movimentação.
                </small>
              )}
          </label>

          <label>
            Centro de custo

            <select
              disabled={
                disabled ||
                centers.length === 0
              }
              value={form.idCentroCusto}
              onChange={(event) =>
                onChange(
                  "idCentroCusto",
                  event.target.value
                )
              }
            >
              <option value="">
                Sem centro de custo
              </option>

              {centers.map((center) => (
                <option
                  key={center.id}
                  value={String(center.id)}
                >
                  {center.nome}
                </option>
              ))}
            </select>

            <small className="form-hint">
              Campo opcional.
            </small>
          </label>
        </div>
      </section>

      <section className="form-section">
        <label className="description-label">
          Descrição <b>*</b>

          <span>
            Informe uma descrição clara sobre
            a movimentação.
          </span>

          <textarea
            required
            disabled={disabled}
            maxLength={MAX_DESCRIPTION_LENGTH}
            value={form.descricao}
            onChange={(event) =>
              onChange(
                "descricao",
                event.target.value
              )
            }
            placeholder="Ex: Pagamento de fornecedor, venda de serviço..."
          />

          <small className="character-count">
            {form.descricao.length}/
            {MAX_DESCRIPTION_LENGTH}
          </small>
        </label>
      </section>
    </>
  );
}

// ============================================
// COMPONENTE: RESUMO DA MOVIMENTAÇÃO
// ============================================

function TransactionPreview({
  form,
  selectedCategory,
  selectedCenter,
}) {
  const type =
    TRANSACTION_TYPES.find(
      (item) => item.value === form.tipo
    ) ?? TRANSACTION_TYPES[0];

  const Icon = type.icon;

  return (
    <section className="form-card preview-card">
      <h2>Resumo da movimentação</h2>

      <p className="form-hint">
        Confira as informações antes de salvar.
      </p>

      <div className="preview-summary">
        <div
          className={`preview-type ${type.className}`}
        >
          <Icon size={18} />

          <span>
            <small>Tipo</small>
            <strong>{type.label}</strong>
          </span>
        </div>

        <div>
          <small>Valor</small>

          <strong
            className={`preview-amount ${type.className}`}
          >
            {formatCurrency(
              form.valorCentavos / 100
            )}
          </strong>
        </div>

        <div>
          <small>Data</small>

          <strong>
            {formatDate(
              form.dataMovimentacao
            )}
          </strong>
        </div>

        <div>
          <small>Categoria</small>

          <strong>
            {selectedCategory?.nome ||
              "Não selecionada"}
          </strong>
        </div>

        <div>
          <small>Centro de custo</small>

          <strong>
            {selectedCenter?.nome ||
              "Não informado"}
          </strong>
        </div>

        <div>
          <small>Descrição</small>

          <strong className="preview-description">
            {form.descricao.trim() ||
              "Não informada"}
          </strong>
        </div>
      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: DICAS
// ============================================

function TransactionTips() {
  const tips = [
    "Registre receitas como entradas e despesas como saídas.",
    "Utilize categorias para organizar suas finanças.",
    "O centro de custo permite analisar gastos por área ou projeto.",
    "Informe uma descrição clara para facilitar consultas futuras.",
    "Evite registrar novamente valores já contabilizados em pagamentos ou recebimentos.",
  ];

  return (
    <section className="form-card tips-card">
      <h2>
        <Lightbulb size={17} />
        Dicas de preenchimento
      </h2>

      <p className="form-hint">
        Mantenha seus registros organizados.
      </p>

      <ul>
        {tips.map((tip) => (
          <li key={tip}>
            <FileText size={14} />
            {tip}
          </li>
        ))}
      </ul>
    </section>
  );
}

// ============================================
// COMPONENTE: AVISO DE INTEGRAÇÃO
// ============================================

function IntegrationNotice() {
  return (
    <section className="form-card integration-notice">
      <h2>
        <Info size={17} />
        Modo de preparação
      </h2>

      <p className="form-hint">
        Você pode preencher e validar os dados
        da movimentação. O registro definitivo
        estará disponível após a integração
        com o servidor.
      </p>
    </section>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function NewTransactionPage() {
  const session = getSession();

  const companyId = Number(
    session?.idEmpresa
  );

  const currentUserId = Number(
    session?.idUsuario
  );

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

  const [form, setForm] = useState(
    createInitialForm
  );

  const [formError, setFormError] =
    useState("");

  const [validated, setValidated] =
    useState(false);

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
              belongsToCompany(
                category,
                companyId
              )
          )
        : [],
    [
      data,
      companyId,
      form.tipo,
      validSession,
    ]
  );

  const centers = useMemo(
    () =>
      validSession
        ? asArray(data?.centers).filter(
            (center) =>
              center.ativo &&
              belongsToCompany(
                center,
                companyId
              )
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

  const pageError = !validSession
    ? "Sua sessão não foi identificada. Faça login novamente."
    : error;

  const disabled =
    loading || Boolean(pageError);

  // ==========================================
  // ALTERAÇÕES DO FORMULÁRIO
  // ==========================================

  function clearFeedback() {
    setFormError("");
    setValidated(false);
  }

  function handleChange(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    clearFeedback();
  }

  function handleTypeChange(type) {
    if (type === form.tipo) return;

    setForm((current) => ({
      ...current,
      tipo: type,
      idCategoria: "",
    }));

    clearFeedback();
  }

  // ==========================================
  // VALIDAÇÃO E PREPARAÇÃO DO ENVIO
  // ==========================================

  function handleSubmit(event) {
    event.preventDefault();

    if (disabled) return;

    clearFeedback();

    const validationError = validateForm({
      form,
      categories,
      centers,
      companyId,
      currentUserId,
    });

    if (validationError) {
      setFormError(validationError);
      return;
    }

    const payload = buildPayload(
      form,
      companyId,
      currentUserId
    );

    /*
     * Integração futura:
     *
     * O payload está preparado com base
     * no modelo Movimentacao da API.
     *
     * Após implementar o endpoint,
     * adicionaremos a requisição POST,
     * o Toast e o retorno à listagem.
     */

    if (payload.valor > 0) {
      setValidated(true);
    }
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="form-page">
      <div className="form-page-heading">
        <div>
          <h1>Nova Movimentação</h1>

          <p>
            Registre uma nova entrada ou saída
            no seu fluxo financeiro.
          </p>
        </div>

        <div className="form-heading-actions">
          <Link
            className="secondary-action"
            to="/movimentacoes"
          >
            <ArrowLeft size={15} />
            Voltar
          </Link>

          <button
            className="primary-action"
            form={FORM_ID}
            type="submit"
            disabled={
              disabled ||
              categories.length === 0
            }
          >
            <Check size={15} />
            Validar movimentação
          </button>
        </div>
      </div>

      <div className="new-transaction-grid">
        <form
          id={FORM_ID}
          className="form-card transaction-form"
          onSubmit={handleSubmit}
          noValidate
        >
          <ApiFeedback
            loading={loading}
            error={pageError}
            onRetry={reload}
          />

          {formError && (
            <div
              className="finity-form-error"
              role="alert"
            >
              <AlertCircle size={18} />
              <span>{formError}</span>
            </div>
          )}

          {validated && (
            <div
              className="transaction-validation-feedback"
              role="status"
            >
              <Info size={18} />

              <span>
                Dados validados corretamente.
                Nenhuma movimentação foi salva
                no servidor.
              </span>
            </div>
          )}

          <TransactionType
            value={form.tipo}
            onChange={handleTypeChange}
            disabled={disabled}
          />

          <TransactionFields
            form={form}
            categories={categories}
            centers={centers}
            disabled={disabled}
            onChange={handleChange}
          />
        </form>

        <aside className="form-aside">
          <TransactionPreview
            form={form}
            selectedCategory={selectedCategory}
            selectedCenter={selectedCenter}
          />

          <IntegrationNotice />

          <TransactionTips />
        </aside>
      </div>
    </section>
  );
}
