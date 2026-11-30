import {
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  Wallet,
  Check,
  CheckCircle2,
  CalendarDays,
  Info,
  AlertCircle,
  LoaderCircle,
  ArrowRight,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";

import Select from "../components/ui/Select";
import Skeleton from "../components/ui/Skeleton";
import Toast from "../components/ui/Toast";

import PayablePlanner from "../components/finance/PayablePlanner";
import FormProgress from "../components/finance/FormProgress";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";

import { asArray } from "../utils/finance";

import "../styles/forms.css";
import "../styles/ui.css";
import "../styles/financial-form.css";
import "../styles/financial-planner.css";

// ============================================
// CONSTANTES
// ============================================

const PAYABLES_ROUTE = "/contas-a-pagar";

const MAX_DESCRIPTION_LENGTH = 255;

const MAX_AMOUNT_CENTS = 999999999999;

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

function isValidAmount(value) {
  return (
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= MAX_AMOUNT_CENTS
  );
}

function isValidDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function isCancelled(account) {
  return (
    account?.cancelada === true ||
    String(
      account?.statusConta ??
      account?.situacao ??
      ""
    ).trim().toUpperCase() === "CANCELADA"
  );
}

function parseCurrencyInput(value) {
  const digits = String(value).replace(/\D/g, "");

  const amount = Number(digits || "0");

  if (
    !Number.isSafeInteger(amount) ||
    amount > MAX_AMOUNT_CENTS
  ) {
    return null;
  }

  return amount;
}

function formatCurrencyInput(cents) {
  return (cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// ============================================
// ESTADO INICIAL
// ============================================

function createInitialForm(account = null) {
  if (!account) {
    return {
      descricao: "",
      valorCentavos: 0,
      dataEmissao: getToday(),
      dataVencimento: "",
      idCategoria: "",
      idCentroCusto: "",
    };
  }

  return {
    descricao: String(account.descricao ?? ""),

    valorCentavos: Math.round(
      Number(account.valorOriginal) * 100
    ),

    dataEmissao: String(
      account.dataEmissao ?? ""
    ).slice(0, 10),

    dataVencimento: String(
      account.dataVencimento ?? ""
    ).slice(0, 10),

    idCategoria: String(
      account.idCategoria ?? ""
    ),

    idCentroCusto: String(
      account.idCentroCusto ?? ""
    ),
  };
}

// ============================================
// OPÇÕES DOS SELECTS
// ============================================

function createSelectOptions(
  items,
  currentValue,
  emptyLabel,
  unavailableLabel
) {
  const options = [
    {
      value: "",
      label: emptyLabel,
    },

    ...items.map(item => ({
      value: String(item.id),
      label: item.nome,
    })),
  ];

  if (
    currentValue &&
    !options.some(
      option => option.value === currentValue
    )
  ) {
    options.push({
      value: currentValue,
      label: unavailableLabel,
      disabled: true,
    });
  }

  return options;
}

// ============================================
// VALIDAÇÃO
// ============================================

function validateFields({
  form,
  categories,
  centers,
  companyId,
}) {
  const errors = {};

  if (!isValidId(companyId)) {
    errors.session =
      "Sua sessão não foi identificada.";
  }

  const description = form.descricao.trim();

  if (!description) {
    errors.descricao =
      "Informe a descrição do compromisso.";
  } else if (
    description.length > MAX_DESCRIPTION_LENGTH
  ) {
    errors.descricao =
      "A descrição deve possuir até 255 caracteres.";
  }

  if (!isValidAmount(form.valorCentavos)) {
    errors.valorCentavos =
      "Informe um valor válido e maior que zero.";
  }

  if (!isValidDate(form.dataEmissao)) {
    errors.dataEmissao =
      "Informe uma data de emissão válida.";
  }

  if (!isValidDate(form.dataVencimento)) {
    errors.dataVencimento =
      "Informe uma data de vencimento válida.";
  } else if (
    isValidDate(form.dataEmissao) &&
    form.dataVencimento < form.dataEmissao
  ) {
    errors.dataVencimento =
      "O vencimento não pode ser anterior à emissão.";
  }

  const validCategory = categories.some(
    category =>
      String(category.id) === form.idCategoria
  );

  if (!validCategory) {
    errors.idCategoria =
      "Selecione uma categoria de despesa válida.";
  }

  if (
    form.idCentroCusto &&
    !centers.some(
      center =>
        String(center.id) === form.idCentroCusto
    )
  ) {
    errors.idCentroCusto =
      "Selecione um centro de custo válido.";
  }

  return errors;
}

// ============================================
// PROGRESSO DO FORMULÁRIO
// ============================================

function getProgress(form, validationErrors) {
  const requiredFields = [
    "descricao",
    "valorCentavos",
    "dataEmissao",
    "dataVencimento",
    "idCategoria",
  ];

  const completed = requiredFields.filter(
    field => !validationErrors[field]
  ).length;

  return {
    completed,
    total: requiredFields.length,
  };
}

// ============================================
// PAYLOAD DA API
// ============================================

function buildPayload(form, companyId, editing) {
  return {
    ...(!editing
      ? { idEmpresa: companyId }
      : {}),

    idCategoria: Number(form.idCategoria),

    tipoCategoria: "DESPESA",

    idCentroCusto: form.idCentroCusto
      ? Number(form.idCentroCusto)
      : null,

    descricao: form.descricao.trim(),

    valorOriginal: form.valorCentavos / 100,

    dataEmissao: form.dataEmissao,

    dataVencimento: form.dataVencimento,
  };
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadPageData({
  companyId,
  editing,
  id,
  signal,
}) {
  let account = null;

  if (editing) {
    account = await finityApi.payable(id, {
      signal,
    });

    if (
      !account ||
      Number(account.id) !== id ||
      !belongsToCompany(account, companyId)
    ) {
      throw new Error(
        "Conta a pagar não encontrada."
      );
    }

    if (isCancelled(account)) {
      throw new Error(
        "Contas canceladas não podem ser editadas."
      );
    }

    const cents = Math.round(
      Number(account.valorOriginal) * 100
    );

    if (!isValidAmount(cents)) {
      throw new Error(
        "O valor desta conta é inválido ou excede os limites do formulário."
      );
    }
  }

  const [categories, centers] =
    await Promise.all([
      finityApi.categories({ signal }),
      finityApi.costCenters({ signal }),
    ]);

  return {
    account,
    categories,
    centers,
  };
}

// ============================================
// CABEÇALHO
// ============================================

function PlannerHeading({ editing }) {
  return (
    <header className="planner-page-heading animate-fade-in">
      <span className="planner-page-eyebrow">
        <CalendarDays size={15} />

        Planejamento financeiro
      </span>

      <h1>
        {editing
          ? "Editar conta a pagar"
          : "Novo compromisso"}
      </h1>

      <p>
        {editing
          ? "Atualize as informações do seu compromisso financeiro."
          : "Planeje suas despesas e mantenha suas contas em dia."}
      </p>
    </header>
  );
}

// ============================================
// CABEÇALHO DAS SEÇÕES
// ============================================

function PlannerSectionHeading({
  number,
  title,
  description,
  completed,
}) {
  return (
    <div className="planner-form-section-heading">
      <span
        className={[
          "planner-section-number",
          completed ? "is-complete" : "",
        ].filter(Boolean).join(" ")}
        aria-hidden="true"
      >
        {completed ? (
          <Check size={18} />
        ) : (
          number
        )}
      </span>

      <div className="planner-section-heading-text">
        <h2>{title}</h2>

        <p>{description}</p>
      </div>
    </div>
  );
}

// ============================================
// ERRO DE CAMPO
// ============================================

function FieldError({ id, message }) {
  if (!message) return null;

  return (
    <span
      id={id}
      className="planner-field-error"
      role="alert"
    >
      <AlertCircle size={13} />

      {message}
    </span>
  );
}

// ============================================
// SEÇÃO 01 — COMPROMISSO
// ============================================

function CommitmentSection({
  form,
  errors,
  disabled,
  completed,
  onChange,
  onAmountChange,
}) {
  const formattedAmount = formatCurrencyInput(
    form.valorCentavos
  );

  return (
    <section className="planner-form-section">
      <PlannerSectionHeading
        number="01"
        title="O compromisso"
        description="O que você precisa pagar?"
        completed={completed}
      />

      <div className="planner-section-fields">
        <div className="planner-field">
          <label htmlFor="payable-description">
            Descrição da conta <b>*</b>
          </label>

          <textarea
            id="payable-description"
            className={[
              "planner-description-input",
              errors.descricao ? "has-error" : "",
            ].filter(Boolean).join(" ")}
            value={form.descricao}
            maxLength={MAX_DESCRIPTION_LENGTH}
            placeholder="Ex.: Licença mensal de software"
            rows={2}
            onChange={event =>
              onChange(
                "descricao",
                event.target.value
              )
            }
            disabled={disabled}
            required
            aria-invalid={Boolean(errors.descricao)}
            aria-describedby={
              errors.descricao
                ? "payable-description-error"
                : undefined
            }
          />

          <div className="planner-field-meta">
            <small>
              Identifique o compromisso financeiro.
            </small>

            <small className="planner-character-count">
              {form.descricao.length}/
              {MAX_DESCRIPTION_LENGTH}
            </small>
          </div>

          <FieldError
            id="payable-description-error"
            message={errors.descricao}
          />
        </div>

        <div
          className={[
            "planner-amount-panel",
            errors.valorCentavos
              ? "has-error"
              : "",
          ].filter(Boolean).join(" ")}
        >
          <div className="planner-amount-heading">
            <label htmlFor="payable-amount">
              Valor do compromisso <b>*</b>
            </label>

            <span className="planner-amount-icon">
              <Wallet size={20} />
            </span>
          </div>

          <div className="planner-amount-control">
            <span className="planner-currency-symbol">
              R$
            </span>

            <input
              id="payable-amount"
              className="planner-amount-input"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={formattedAmount}
              style={{
                width: `${formattedAmount.length}ch`,
              }}
              onChange={event =>
                onAmountChange(event.target.value)
              }
              onFocus={event =>
                event.target.select()
              }
              disabled={disabled}
              required
              aria-invalid={Boolean(
                errors.valorCentavos
              )}
              aria-describedby={
                errors.valorCentavos
                  ? "payable-amount-error"
                  : undefined
              }
            />
          </div>

          <small className="planner-amount-hint">
            Informe o valor original da conta.
          </small>

          <FieldError
            id="payable-amount-error"
            message={errors.valorCentavos}
          />
        </div>
      </div>
    </section>
  );
}

// ============================================
// CAMPO DE DATA
// ============================================

function PlannerDateField({
  id,
  label,
  value,
  min,
  max,
  disabled,
  error,
  onChange,
}) {
  return (
    <div className="planner-field">
      <label htmlFor={id}>
        {label} <b>*</b>
      </label>

      <input
        id={id}
        className={[
          "planner-date-input",
          error ? "has-error" : "",
        ].filter(Boolean).join(" ")}
        type="date"
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        required
        onChange={event =>
          onChange(event.target.value)
        }
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${id}-error` : undefined
        }
      />

      <FieldError
        id={`${id}-error`}
        message={error}
      />
    </div>
  );
}

// ============================================
// SEÇÃO 02 — PLANEJAMENTO
// ============================================

function PlanningSection({
  form,
  errors,
  disabled,
  completed,
  onChange,
}) {
  return (
    <section className="planner-form-section">
      <PlannerSectionHeading
        number="02"
        title="Planejamento"
        description="Quando será o pagamento?"
        completed={completed}
      />

      <div className="planner-fields-grid">
        <PlannerDateField
          id="payable-issue-date"
          label="Data de emissão"
          value={form.dataEmissao}
          max={form.dataVencimento || undefined}
          disabled={disabled}
          error={errors.dataEmissao}
          onChange={value =>
            onChange("dataEmissao", value)
          }
        />

        <PlannerDateField
          id="payable-due-date"
          label="Data de vencimento"
          value={form.dataVencimento}
          min={form.dataEmissao || undefined}
          disabled={disabled}
          error={errors.dataVencimento}
          onChange={value =>
            onChange("dataVencimento", value)
          }
        />
      </div>

      <div className="planner-section-hint">
        <CalendarDays size={15} />

        <span>
          O vencimento será utilizado para acompanhar
          os prazos do compromisso financeiro.
        </span>
      </div>
    </section>
  );
}

// ============================================
// SEÇÃO 03 — ORGANIZAÇÃO
// ============================================

function OrganizationSection({
  form,
  categories,
  centers,
  errors,
  disabled,
  completed,
  onChange,
}) {
  const categoryOptions = useMemo(
    () => createSelectOptions(
      categories,
      form.idCategoria,
      "Selecione uma categoria",
      "Categoria indisponível"
    ),
    [categories, form.idCategoria]
  );

  const centerOptions = useMemo(
    () => createSelectOptions(
      centers,
      form.idCentroCusto,
      "Não informado",
      "Centro de custo indisponível"
    ),
    [centers, form.idCentroCusto]
  );

  return (
    <section className="planner-form-section">
      <PlannerSectionHeading
        number="03"
        title="Organização"
        description="Classifique sua despesa."
        completed={completed}
      />

      <div className="planner-fields-grid">
        <div className="planner-field">
          <Select
            label="Categoria"
            value={form.idCategoria}
            options={categoryOptions}
            placeholder="Selecione uma categoria"
            disabled={
              disabled || categories.length === 0
            }
            required
            error={errors.idCategoria}
            onChange={value =>
              onChange("idCategoria", value)
            }
          />

          <small className="planner-field-hint">
            {categories.length === 0
              ? "Nenhuma categoria de despesa ativa disponível."
              : "Somente categorias de despesa."}
          </small>
        </div>

        <div className="planner-field">
          <Select
            label="Centro de custo"
            value={form.idCentroCusto}
            options={centerOptions}
            disabled={disabled}
            error={errors.idCentroCusto}
            onChange={value =>
              onChange("idCentroCusto", value)
            }
          />

          <small className="planner-field-hint">
            Campo opcional.
          </small>
        </div>
      </div>
    </section>
  );
}

// ============================================
// AVISO FINANCEIRO
// ============================================

function PlannerNotice({ editing }) {
  return (
    <section className="planner-notice animate-slide-up animation-delay-3">
      <span className="planner-notice-icon">
        <Info size={19} />
      </span>

      <div className="planner-notice-content">
        <h3>Como funciona?</h3>

        <p>
          {editing
            ? "A edição atualiza os dados do compromisso, mas não realiza nenhum pagamento."
            : "O cadastro registra um compromisso financeiro. Você poderá registrar os pagamentos posteriormente."}
        </p>
      </div>
    </section>
  );
}

// ============================================
// FEEDBACK DO FORMULÁRIO
// ============================================

function PlannerFeedback({ message, success }) {
  if (!message) return null;

  const Icon = success
    ? CheckCircle2
    : AlertCircle;

  return (
    <div
      className={[
        "planner-feedback",
        success ? "is-success" : "is-error",
      ].join(" ")}
      role={success ? "status" : "alert"}
    >
      <Icon size={19} />

      <p>{message}</p>
    </div>
  );
}

// ============================================
// AÇÕES DO FORMULÁRIO
// ============================================

function PlannerActions({
  editing,
  saving,
  saved,
  disabled,
  backRoute,
}) {
  return (
    <footer className="planner-form-actions">
      <span className="planner-required-note">
        <b>*</b> Campos obrigatórios
      </span>

      <div className="planner-action-buttons">
        {saving || saved ? (
          <span
            className="planner-cancel-button is-disabled"
            aria-disabled="true"
          >
            Cancelar
          </span>
        ) : (
          <Link
            to={backRoute}
            className="planner-cancel-button"
          >
            Cancelar
          </Link>
        )}

        <button
          type="submit"
          className="planner-save-button"
          disabled={disabled}
        >
          {saving ? (
            <LoaderCircle
              size={17}
              className="animate-spin"
            />
          ) : (
            <Check size={17} />
          )}

          {saving
            ? "Salvando..."
            : saved
              ? "Conta salva"
              : editing
                ? "Salvar alterações"
                : "Salvar conta"}

          {!saving && !saved && (
            <ArrowRight
              size={16}
              className="planner-save-arrow"
            />
          )}
        </button>
      </div>
    </footer>
  );
}

// ============================================
// SKELETON
// ============================================

function PlannerSkeleton() {
  return (
    <div
      className="planner-layout"
      aria-busy="true"
      aria-label="Carregando formulário"
    >
      <div className="planner-form-card">
        {[1, 2, 3].map(section => (
          <div
            className="planner-form-section"
            key={section}
          >
            <div className="planner-form-section-heading">
              <Skeleton
                variant="rounded"
                width={38}
                height={38}
              />

              <div className="planner-skeleton-text">
                <Skeleton
                  width="45%"
                  height={16}
                />

                <Skeleton
                  width="70%"
                  height={12}
                />
              </div>
            </div>

            <Skeleton
              variant="rounded"
              height={section === 1 ? 68 : 46}
            />

            <Skeleton
              variant="rounded"
              height={section === 1 ? 110 : 46}
            />
          </div>
        ))}
      </div>

      <aside className="planner-aside">
        <Skeleton
          variant="rounded"
          height={450}
        />

        <Skeleton
          variant="rounded"
          height={115}
        />

        <Skeleton
          variant="rounded"
          height={90}
        />
      </aside>
    </div>
  );
}

// ============================================
// FORMULÁRIO PRINCIPAL
// ============================================

function PayableForm({
  data,
  companyId,
  editing,
  id,
  backRoute,
}) {
  const navigate = useNavigate();

  const submitLock = useRef(false);

  const [form, setForm] = useState(
    () => createInitialForm(data.account)
  );

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [toast, setToast] = useState(null);

  // ==========================================
  // CATEGORIAS E CENTROS DE CUSTO
  // ==========================================

  const categories = useMemo(
    () => asArray(data.categories)
      .filter(category =>
        belongsToCompany(category, companyId) &&
        category.ativo === true &&
        String(category.tipo)
          .trim()
          .toUpperCase() === "DESPESA"
      )
      .sort((a, b) =>
        String(a.nome ?? "").localeCompare(
          String(b.nome ?? ""),
          "pt-BR"
        )
      ),
    [data.categories, companyId]
  );

  const centers = useMemo(
    () => asArray(data.centers)
      .filter(center =>
        belongsToCompany(center, companyId) &&
        center.ativo === true
      )
      .sort((a, b) =>
        String(a.nome ?? "").localeCompare(
          String(b.nome ?? ""),
          "pt-BR"
        )
      ),
    [data.centers, companyId]
  );

  const selectedCategory = categories.find(
    category =>
      String(category.id) === form.idCategoria
  );

  const selectedCenter = centers.find(
    center =>
      String(center.id) === form.idCentroCusto
  );

  const missingCategory = Boolean(
    form.idCategoria && !selectedCategory
  );

  const missingCenter = Boolean(
    form.idCentroCusto && !selectedCenter
  );

  // ==========================================
  // VALIDAÇÃO E PROGRESSO
  // ==========================================

  const validationErrors = useMemo(
    () => validateFields({
      form,
      categories,
      centers,
      companyId,
    }),
    [form, categories, centers, companyId]
  );

  const progress = getProgress(
    form,
    validationErrors
  );

  const commitmentComplete =
    !validationErrors.descricao &&
    !validationErrors.valorCentavos;

  const planningComplete =
    !validationErrors.dataEmissao &&
    !validationErrors.dataVencimento;

  const organizationComplete =
    !validationErrors.idCategoria &&
    !validationErrors.idCentroCusto;

  const disabled = saving || saved;

  const cannotSubmit =
    disabled || categories.length === 0;

  // ==========================================
  // ALTERAÇÃO DOS CAMPOS
  // ==========================================

  function handleChange(field, value) {
    if (disabled) return;

    setForm(current => ({
      ...current,
      [field]: value,
    }));

    setErrors(current => {
      const next = { ...current };

      delete next[field];

      if (field === "dataEmissao") {
        delete next.dataVencimento;
      }

      return next;
    });

    setFormError("");
  }

  function handleAmountChange(value) {
    const amount = parseCurrencyInput(value);

    if (amount === null) {
      setErrors(current => ({
        ...current,
        valorCentavos:
          "O valor ultrapassa o limite permitido.",
      }));

      return;
    }

    handleChange("valorCentavos", amount);
  }

  // ==========================================
  // TOAST E NAVEGAÇÃO
  // ==========================================

  const closeToast = useCallback(
    () => setToast(null),
    []
  );

  const finishRegistration = useCallback(
    () => {
      setToast(null);

      navigate(backRoute, {
        replace: true,
      });
    },
    [navigate, backRoute]
  );

  const successMessage = editing
    ? "Conta a pagar atualizada com sucesso."
    : "Conta a pagar cadastrada com sucesso.";

  // ==========================================
  // ENVIO DO FORMULÁRIO
  // ==========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      cannotSubmit ||
      submitLock.current
    ) {
      return;
    }

    setFormError("");

    const currentErrors = validateFields({
      form,
      categories,
      centers,
      companyId,
    });

    setErrors(currentErrors);

    if (Object.keys(currentErrors).length > 0) {
      setFormError(
        "Revise os campos destacados antes de salvar."
      );

      return;
    }

    if (
      Number(getSession()?.idEmpresa) !== companyId
    ) {
      setFormError(
        "Sua sessão foi alterada. Abra o formulário novamente."
      );

      return;
    }

    const payload = buildPayload(
      form,
      companyId,
      editing
    );

    submitLock.current = true;

    setSaving(true);

    try {
      if (editing) {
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
            "Conta a pagar não encontrada."
          );
        }

        if (isCancelled(currentAccount)) {
          throw new Error(
            "Contas canceladas não podem ser editadas."
          );
        }

        await finityApi.updatePayable(
          id,
          payload
        );
      } else {
        await finityApi.createPayable(payload);
      }

      setSaved(true);

      setToast({
        type: "success",
        title: editing
          ? "Conta atualizada"
          : "Conta cadastrada",
        message: successMessage,
      });
    } catch (requestError) {
      const message =
        requestError?.message ||
        "Não foi possível salvar a conta.";

      setFormError(message);

      setToast({
        type: "error",
        title: editing
          ? "Erro na edição"
          : "Erro no cadastro",
        message,
      });

      submitLock.current = false;
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // INTERFACE
  // ==========================================

  return (
    <>
      <div className="planner-layout">
        <form
          className="planner-form-card animate-slide-up"
          onSubmit={handleSubmit}
          noValidate
          aria-busy={saving}
        >
          {formError && (
            <PlannerFeedback
              message={formError}
              success={false}
            />
          )}

          {saved && (
            <PlannerFeedback
              message={successMessage}
              success
            />
          )}

          {(missingCategory || missingCenter) && (
            <PlannerFeedback
              message="A categoria ou o centro de custo vinculado está indisponível. Atualize a classificação antes de salvar."
              success={false}
            />
          )}

          <CommitmentSection
            form={form}
            errors={errors}
            disabled={disabled}
            completed={commitmentComplete}
            onChange={handleChange}
            onAmountChange={handleAmountChange}
          />

          <PlanningSection
            form={form}
            errors={errors}
            disabled={disabled}
            completed={planningComplete}
            onChange={handleChange}
          />

          <OrganizationSection
            form={form}
            categories={categories}
            centers={centers}
            errors={errors}
            disabled={disabled}
            completed={organizationComplete}
            onChange={handleChange}
          />

          <PlannerActions
            editing={editing}
            saving={saving}
            saved={saved}
            disabled={cannotSubmit}
            backRoute={backRoute}
          />
        </form>

        <aside className="planner-aside">
          <PayablePlanner
            amount={form.valorCentavos / 100}
            description={form.descricao}
            issueDate={form.dataEmissao}
            dueDate={form.dataVencimento}
            category={selectedCategory?.nome}
            costCenter={selectedCenter?.nome}
          />

          <FormProgress
            completed={progress.completed}
            total={progress.total}
          />

          <PlannerNotice editing={editing} />
        </aside>
      </div>

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          duration={3000}
          onClose={
            saved
              ? finishRegistration
              : closeToast
          }
        />
      )}
    </>
  );
}

// ============================================
// CARREGADOR DA PÁGINA
// ============================================

function PayablePageLoader({
  companyId,
  editing,
  id,
  validId,
}) {
  const validCompany = isValidId(companyId);

  const backRoute =
    editing && validId
      ? `${PAYABLES_ROUTE}/${id}`
      : PAYABLES_ROUTE;

  const loader = useCallback(
    async ({ signal }) => {
      if (!validCompany || !validId) {
        return null;
      }

      return loadPageData({
        companyId,
        editing,
        id,
        signal,
      });
    },
    [
      validCompany,
      validId,
      companyId,
      editing,
      id,
    ]
  );

  const {
    data,
    loading,
    error,
    reload,
  } = useApiResource(loader);

  const pageError = !validCompany
    ? "Sua sessão não foi identificada. Faça login novamente."
    : !validId
      ? "Identificação da conta inválida."
      : error;

  return (
    <section className="financial-planner-page">
      <PlannerHeading editing={editing} />

      {pageError ? (
        <div className="planner-form-card planner-error-state">
          <ApiFeedback
            error={pageError}
            onRetry={
              validCompany && validId
                ? reload
                : undefined
            }
          />

          <Link
            to={backRoute}
            className="planner-cancel-button"
          >
            Voltar para contas a pagar
          </Link>
        </div>
      ) : loading || !data ? (
        <PlannerSkeleton />
      ) : (
        <PayableForm
          data={data}
          companyId={companyId}
          editing={editing}
          id={id}
          backRoute={backRoute}
        />
      )}
    </section>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function NewPayablePage() {
  const { id: routeId } = useParams();

  const companyId = Number(
    getSession()?.idEmpresa
  );

  const editing = routeId !== undefined;

  const id = Number(routeId);

  const validId =
    !editing ||
    (
      /^\d+$/.test(routeId) &&
      isValidId(id)
    );

  return (
    <PayablePageLoader
      key={`${companyId}:${routeId ?? "nova"}`}
      companyId={companyId}
      editing={editing}
      id={id}
      validId={validId}
    />
  );
}