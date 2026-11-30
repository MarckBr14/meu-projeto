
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
  ArrowLeft,
  ArrowDownLeft,
  Check,
  Info,
  LockKeyhole,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
import Toast from "../components/ui/Toast";
import Select from "../components/ui/Select";
import Skeleton from "../components/ui/Skeleton";

import CollectPreview from "../components/finance/CollectPreview";
import FormProgress from "../components/finance/FormProgress";

import useApiResource from "../hooks/useApiResource";

import { finityApi } from "../services/finityApi";
import { getSession } from "../services/auth";

import { asArray } from "../utils/finance";

import "../styles/ui.css";
import "../styles/financial-form.css";
import "../styles/financial-collect.css";

// ============================================
// CONSTANTES
// ============================================

const RECEIVABLES_ROUTE = "/contas-a-receber";
const FORM_ID = "receivable-form";

const MAX_DESCRIPTION_LENGTH = 255;
const MAX_AMOUNT_CENTS = 999999999999;
const REQUIRED_FIELDS = 5;

const PROTECTED_FIELDS = [
  "valorCentavos",
  "idCategoria",
  "idCentroCusto",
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

function getDateKey(value) {
  const date = String(value ?? "").slice(0, 10);

  return isValidDate(date) ? date : "";
}

function calculateTerm(issueDate, dueDate) {
  if (
    !isValidDate(issueDate) ||
    !isValidDate(dueDate)
  ) {
    return null;
  }

  const issue = Date.parse(
    `${issueDate}T00:00:00Z`
  );

  const due = Date.parse(
    `${dueDate}T00:00:00Z`
  );

  const term = Math.round(
    (due - issue) / 86400000
  );

  return term >= 0 ? term : null;
}

// ============================================
// FORMATAÇÃO MONETÁRIA
// ============================================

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
  const digits = String(value).replace(/\D/g, "");

  const cents = Number(digits || "0");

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

function isValidAmount(cents) {
  return (
    Number.isSafeInteger(cents) &&
    cents > 0 &&
    cents <= MAX_AMOUNT_CENTS
  );
}

// ============================================
// REGRAS DE EDIÇÃO
// ============================================

function getEditRules(account) {
  if (!account) {
    return {
      allowed: true,
      financialLocked: false,
      reason: null,
    };
  }

  const status = normalizeText(account.situacao);

  const received = toCents(
    account.totalRecebido
  );

  const pending = toCents(
    account.saldoPendente
  );

  if (
    account.cancelada ||
    status === "cancelada"
  ) {
    return {
      allowed: false,
      financialLocked: true,
      reason:
        "Não é possível editar uma conta cancelada.",
    };
  }

  if (
    status === "recebida" ||
    status === "quitada" ||
    pending === 0
  ) {
    return {
      allowed: false,
      financialLocked: true,
      reason:
        "Não é possível editar uma conta totalmente recebida.",
    };
  }

  if (
    received === null ||
    pending === null
  ) {
    return {
      allowed: false,
      financialLocked: true,
      reason:
        "Não foi possível validar a situação financeira desta conta.",
    };
  }

  const validStatuses = [
    "pendente",
    "a vencer",
    "vencida",
    "parcial",
  ];

  if (!validStatuses.includes(status)) {
    return {
      allowed: false,
      financialLocked: true,
      reason:
        "A situação desta conta não permite edição.",
    };
  }

  if (
    status === "parcial" ||
    received > 0
  ) {
    return {
      allowed: true,
      financialLocked: true,
      reason:
        "Esta conta possui recebimentos registrados. O valor original, a categoria e o centro de custo não podem ser alterados.",
    };
  }

  return {
    allowed: true,
    financialLocked: false,
    reason: null,
  };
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

    valorCentavos:
      toCents(account.valorOriginal) ?? 0,

    dataEmissao:
      getDateKey(account.dataEmissao),

    dataVencimento:
      getDateKey(account.dataVencimento),

    idCategoria:
      isValidId(account.idCategoria)
        ? String(account.idCategoria)
        : "",

    idCentroCusto:
      isValidId(account.idCentroCusto)
        ? String(account.idCentroCusto)
        : "",
  };
}

// ============================================
// CARREGAMENTO DOS DADOS
// ============================================

async function loadPageData({
  id,
  companyId,
  signal,
}) {
  const [
    categories,
    costCenters,
    account,
  ] = await Promise.all([
    finityApi.categories({ signal }),

    finityApi.costCenters({ signal }),

    id === null
      ? Promise.resolve(null)
      : finityApi.receivable(id, { signal }),
  ]);

  if (
    id !== null &&
    (
      !account ||
      Number(account.id) !== id ||
      !belongsToCompany(account, companyId)
    )
  ) {
    throw new Error(
      "A conta não foi encontrada ou não pertence à sua empresa."
    );
  }

  return {
    categories,
    costCenters,
    account,
  };
}

// ============================================
// CLASSIFICAÇÕES FINANCEIRAS
// ============================================

function filterClassifications(
  items,
  companyId,
  originalId,
  type = null
) {
  return asArray(items)
    .filter((item) => {
      const validCompany =
        belongsToCompany(item, companyId);

      const validType =
        !type ||
        String(item.tipo)
          .trim()
          .toUpperCase() === type;

      const available =
        item.ativo === true ||
        (
          isValidId(originalId) &&
          Number(item.id) === Number(originalId)
        );

      return (
        validCompany &&
        validType &&
        available
      );
    })
    .sort((a, b) =>
      String(a.nome || "").localeCompare(
        String(b.nome || ""),
        "pt-BR"
      )
    );
}

function createSelectOptions(items) {
  return items.map((item) => ({
    value: String(item.id),

    label:
      item.nome +
      (item.ativo !== true ? " (Inativa)" : ""),

    disabled: item.ativo !== true,
  }));
}

function isAvailableClassification(
  items,
  selectedId,
  originalId
) {
  return items.some(
    (item) =>
      String(item.id) === String(selectedId) &&
      (
        item.ativo === true ||
        String(item.id) === String(originalId)
      )
  );
}

// ============================================
// VALIDAÇÃO
// ============================================

function validateForm({
  form,
  companyId,
  categories,
  costCenters,
  account,
}) {
  if (!isValidId(companyId)) {
    return "Não foi possível identificar sua empresa.";
  }

  const description = form.descricao.trim();

  if (!description) {
    return "Informe a descrição da conta.";
  }

  if (
    description.length > MAX_DESCRIPTION_LENGTH
  ) {
    return "A descrição deve possuir até 255 caracteres.";
  }

  if (!isValidAmount(form.valorCentavos)) {
    return "Informe um valor a receber válido.";
  }

  if (!isValidDate(form.dataEmissao)) {
    return "Informe uma data de emissão válida.";
  }

  if (!isValidDate(form.dataVencimento)) {
    return "Informe uma data de vencimento válida.";
  }

  if (form.dataVencimento < form.dataEmissao) {
    return "O vencimento não pode ser anterior à emissão.";
  }

  if (
    !isAvailableClassification(
      categories,
      form.idCategoria,
      account?.idCategoria
    )
  ) {
    return "Selecione uma categoria de receita válida.";
  }

  if (
    form.idCentroCusto &&
    !isAvailableClassification(
      costCenters,
      form.idCentroCusto,
      account?.idCentroCusto
    )
  ) {
    return "Selecione um centro de custo válido.";
  }

  if (account) {
    const rules = getEditRules(account);

    if (!rules.allowed) {
      return rules.reason;
    }

    const received = toCents(
      account.totalRecebido
    );

    if (
      received !== null &&
      form.valorCentavos < received
    ) {
      return "O valor original não pode ser inferior ao total já recebido.";
    }

    if (rules.financialLocked) {
      const originalForm =
        createInitialForm(account);

      const changedProtectedField =
        PROTECTED_FIELDS.some(
          (field) =>
            form[field] !== originalForm[field]
        );

      if (changedProtectedField) {
        return "Os dados financeiros protegidos desta conta não podem ser alterados.";
      }
    }
  }

  return null;
}

// ============================================
// PROGRESSO DO PREENCHIMENTO
// ============================================

function getCompletedFields(
  form,
  categories,
  account
) {
  const validDescription =
    form.descricao.trim().length > 0 &&
    form.descricao.trim().length <=
      MAX_DESCRIPTION_LENGTH;

  const validIssueDate =
    isValidDate(form.dataEmissao);

  const validDueDate =
    validIssueDate &&
    isValidDate(form.dataVencimento) &&
    form.dataVencimento >= form.dataEmissao;

  const validCategory =
    isAvailableClassification(
      categories,
      form.idCategoria,
      account?.idCategoria
    );

  return [
    validDescription,
    isValidAmount(form.valorCentavos),
    validIssueDate,
    validDueDate,
    validCategory,
  ].filter(Boolean).length;
}

// ============================================
// PAYLOAD
// ============================================

function buildPayload(form, companyId) {
  return {
    idEmpresa: companyId,

    idCategoria: Number(form.idCategoria),

    tipoCategoria: "RECEITA",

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
// CONTROLE DE SESSÃO E CONCORRÊNCIA
// ============================================

function hasValidSession(companyId) {
  const session = getSession();

  return (
    Boolean(session?.token) &&
    Number(session.idEmpresa) === companyId
  );
}

function hasAccountChanged(original, current) {
  const originalForm =
    createInitialForm(original);

  const currentForm =
    createInitialForm(current);

  return (
    Object.keys(originalForm).some(
      (field) =>
        originalForm[field] !== currentForm[field]
    ) ||

    toCents(original.totalRecebido) !==
      toCents(current.totalRecebido) ||

    toCents(original.saldoPendente) !==
      toCents(current.saldoPendente) ||

    normalizeText(original.situacao) !==
      normalizeText(current.situacao) ||

    Boolean(original.cancelada) !==
      Boolean(current.cancelada)
  );
}

// ============================================
// COMPONENTE: CABEÇALHO
// ============================================

function ReceivableHeading({
  editing = false,
  saving = false,
  backRoute = RECEIVABLES_ROUTE,
}) {
  return (
    <header className="collect-heading animate-fade-in">

      <div className="collect-heading-content">

        <span className="collect-eyebrow">
          <ArrowDownLeft size={15} />

          Planejamento de receitas
        </span>

        <h1>
          {editing
            ? "Editar conta a receber"
            : "Nova conta a receber"}
        </h1>

        <p>
          {editing
            ? "Atualize as informações da sua receita prevista."
            : "Organize suas receitas futuras e acompanhe seus recebimentos."}
        </p>

      </div>

      {saving ? (
        <button
          type="button"
          className="finity-btn finity-btn-secondary"
          disabled
        >
          <ArrowLeft size={17} />
          Voltar
        </button>
      ) : (
        <Link
          to={backRoute}
          className="finity-btn finity-btn-secondary"
        >
          <ArrowLeft size={17} />
          Voltar
        </Link>
      )}

    </header>
  );
}

// ============================================
// COMPONENTE: SEÇÃO DO FORMULÁRIO
// ============================================

function CollectSection({
  number,
  title,
  description,
  children,
}) {
  return (
    <section className="collect-section">

      <header className="collect-section-heading">

        <span
          className="collect-section-number"
          aria-hidden="true"
        >
          {number}
        </span>

        <div>
          <h2>{title}</h2>

          <p>{description}</p>
        </div>

      </header>

      <div className="collect-section-content">
        {children}
      </div>

    </section>
  );
}

// ============================================
// COMPONENTE: DESCRIÇÃO
// ============================================

function ReceivableDescription({
  value,
  disabled,
  onChange,
}) {
  return (
    <div className="collect-description-field">

      <label htmlFor="collect-description">
        Descrição da receita
        <span className="collect-required"> *</span>
      </label>

      <textarea
        id="collect-description"
        rows={2}
        maxLength={MAX_DESCRIPTION_LENGTH}
        placeholder="Ex.: Consultoria de dezembro..."
        value={value}
        disabled={disabled}
        onChange={(event) =>
          onChange(event.target.value)
        }
        required
      />

      <span className="collect-character-count">
        {value.length}/{MAX_DESCRIPTION_LENGTH}
      </span>

    </div>
  );
}

// ============================================
// COMPONENTE: VALOR FINANCEIRO
// ============================================

function ReceivableAmount({
  value,
  disabled,
  financialLocked,
  onChange,
}) {
  return (
    <div
      className={`collect-amount-panel ${
        financialLocked ? "is-locked" : ""
      }`}
    >

      <div className="collect-amount-content">

        <label htmlFor="collect-amount">
          Valor previsto
          <span className="collect-required"> *</span>
        </label>

        <div className="collect-amount-control">

          <span>R$</span>

          <input
            id="collect-amount"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={formatCurrencyInput(value)}
            disabled={disabled || financialLocked}
            onFocus={(event) =>
              event.target.select()
            }
            onChange={(event) =>
              onChange(event.target.value)
            }
            required
          />

        </div>

        <small>
          {financialLocked
            ? "Valor original protegido."
            : "Informe o valor total que espera receber."}
        </small>

      </div>

      <div
        className="collect-amount-icon"
        aria-hidden="true"
      >
        {financialLocked ? (
          <LockKeyhole size={24} />
        ) : (
          <ArrowDownLeft size={28} />
        )}
      </div>

    </div>
  );
}

// ============================================
// COMPONENTE: DATAS
// ============================================

function ReceivableDates({
  form,
  disabled,
  onChange,
}) {
  const invalidPeriod =
    isValidDate(form.dataEmissao) &&
    isValidDate(form.dataVencimento) &&
    form.dataVencimento < form.dataEmissao;

  return (
    <div className="collect-fields-grid">

      <label className="collect-field">

        <span>
          Data de emissão
          <span className="collect-required"> *</span>
        </span>

        <input
          type="date"
          value={form.dataEmissao}
          disabled={disabled}
          onChange={(event) =>
            onChange(
              "dataEmissao",
              event.target.value
            )
          }
          required
        />

      </label>

      <label className="collect-field">

        <span>
          Data de vencimento
          <span className="collect-required"> *</span>
        </span>

        <input
          type="date"
          value={form.dataVencimento}
          min={form.dataEmissao || undefined}
          disabled={disabled}
          aria-invalid={invalidPeriod}
          aria-describedby={
            invalidPeriod
              ? "collect-date-error"
              : undefined
          }
          onChange={(event) =>
            onChange(
              "dataVencimento",
              event.target.value
            )
          }
          required
        />

      </label>

      {invalidPeriod && (
        <small
          id="collect-date-error"
          className="collect-field-error"
          role="alert"
        >
          O vencimento não pode ser anterior à emissão.
        </small>
      )}

    </div>
  );
}

// ============================================
// COMPONENTE: CLASSIFICAÇÃO
// ============================================

function ReceivableClassification({
  form,
  categories,
  costCenters,
  disabled,
  financialLocked,
  onChange,
}) {
  const categoryOptions =
    createSelectOptions(categories);

  const costCenterOptions = [
    {
      value: "",
      label: "Não informado",
    },

    ...createSelectOptions(costCenters),
  ];

  const financialDisabled =
    disabled || financialLocked;

  return (
    <div className="collect-fields-grid">

      <Select
        label="Categoria"
        value={form.idCategoria}
        options={categoryOptions}
        placeholder="Selecione uma categoria"
        disabled={financialDisabled}
        onChange={(value) =>
          onChange("idCategoria", value)
        }
        required
      />

      <Select
        label="Centro de custo"
        value={form.idCentroCusto}
        options={costCenterOptions}
        placeholder="Não informado"
        disabled={financialDisabled}
        onChange={(value) =>
          onChange("idCentroCusto", value)
        }
      />

      {financialLocked && (
        <small className="collect-protected-hint">
          <LockKeyhole size={13} />

          Classificações protegidas por recebimentos
          já registrados.
        </small>
      )}

    </div>
  );
}

// ============================================
// COMPONENTE: AVISOS
// ============================================

function CollectNotice({
  editing,
  financialLocked,
}) {
  return (
    <div className="collect-notice">

      <div className="collect-notice-icon">
        {financialLocked ? (
          <LockKeyhole size={19} />
        ) : (
          <Info size={19} />
        )}
      </div>

      <div>

        <strong>
          {financialLocked
            ? "Informações protegidas"
            : editing
              ? "Atualização da receita"
              : "Receita prevista"}
        </strong>

        <p>
          {financialLocked
            ? "Os campos financeiros permanecem bloqueados para preservar os recebimentos registrados."
            : editing
              ? "A edição atualiza a conta, mas não registra um novo recebimento."
              : "A entrada financeira será registrada somente quando o recebimento desta conta for realizado."}
        </p>

      </div>

    </div>
  );
}

function CollectError({ children }) {
  return (
    <div
      className="collect-error"
      role="alert"
    >
      <AlertCircle size={18} />

      <div>{children}</div>
    </div>
  );
}

// ============================================
// COMPONENTE: AÇÕES
// ============================================

function CollectActions({
  editing,
  saving,
  saved,
  disabled,
  backRoute,
}) {
  return (
    <footer className="collect-actions">

      <span className="collect-actions-hint">
        * Campos obrigatórios
      </span>

      <div className="collect-action-buttons">

        {saving || saved ? (
          <button
            type="button"
            className="finity-btn finity-btn-secondary"
            disabled
          >
            Cancelar
          </button>
        ) : (
          <Link
            to={backRoute}
            className="finity-btn finity-btn-secondary"
          >
            Cancelar
          </Link>
        )}

        <button
          type="submit"
          form={FORM_ID}
          className="finity-btn finity-btn-primary"
          disabled={disabled}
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
            ? "Salvando..."
            : saved
              ? "Salvo com sucesso"
              : editing
                ? "Salvar alterações"
                : "Cadastrar receita"}

        </button>

      </div>

    </footer>
  );
}

// ============================================
// COMPONENTE: EDIÇÃO BLOQUEADA
// ============================================

function ReceivableBlockedState({
  reason,
  backRoute,
}) {
  return (
    <section className="collect-form-card">

      <div className="finity-empty-state">

        <div className="finity-empty-icon">
          <LockKeyhole size={28} />
        </div>

        <h3>Edição indisponível</h3>

        <p>{reason}</p>

        <Link
          to={backRoute}
          className="finity-btn finity-btn-secondary"
        >
          <ArrowLeft size={16} />
          Voltar
        </Link>

      </div>

    </section>
  );
}

// ============================================
// COMPONENTE: SKELETON
// ============================================

function CollectSkeleton() {
  return (
    <div
      className="collect-layout"
      role="status"
      aria-label="Carregando formulário"
    >

      <div className="collect-form-card collect-skeleton">

        {[1, 2, 3].map((section) => (
          <div
            className="collect-skeleton-section"
            key={section}
          >

            <div className="collect-skeleton-heading">

              <Skeleton
                variant="rounded"
                width={40}
                height={40}
              />

              <div>

                <Skeleton
                  width={170}
                  height={16}
                />

                <Skeleton
                  width={220}
                  height={12}
                />

              </div>

            </div>

            <Skeleton
              variant="rounded"
              height={section === 1 ? 80 : 46}
            />

            <Skeleton
              variant="rounded"
              height={section === 1 ? 110 : 46}
            />

          </div>
        ))}

      </div>

      <aside className="collect-aside">

        <Skeleton
          variant="rounded"
          height={380}
        />

        <Skeleton
          variant="rounded"
          height={120}
        />

        <Skeleton
          variant="rounded"
          height={95}
        />

      </aside>

    </div>
  );
}

// ============================================
// FORMULÁRIO PRINCIPAL
// ============================================

function ReceivableForm({
  id,
  companyId,
  data,
}) {
  const navigate = useNavigate();

  const account = data.account;
  const editing = id !== null;

  const backRoute = editing
    ? `${RECEIVABLES_ROUTE}/${id}`
    : RECEIVABLES_ROUTE;

  const editRules = getEditRules(account);

  // ==========================================
  // ESTADOS
  // ==========================================

  const [form, setForm] = useState(
    () => createInitialForm(account)
  );

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);

  const submitLock = useRef(false);

  // ==========================================
  // CLASSIFICAÇÕES
  // ==========================================

  const categories = useMemo(
    () =>
      filterClassifications(
        data.categories,
        companyId,
        account?.idCategoria,
        "RECEITA"
      ),
    [
      data.categories,
      companyId,
      account?.idCategoria,
    ]
  );

  const costCenters = useMemo(
    () =>
      filterClassifications(
        data.costCenters,
        companyId,
        account?.idCentroCusto
      ),
    [
      data.costCenters,
      companyId,
      account?.idCentroCusto,
    ]
  );

  const selectedCategory = categories.find(
    (category) =>
      String(category.id) === form.idCategoria
  );

  const selectedCostCenter = costCenters.find(
    (center) =>
      String(center.id) === form.idCentroCusto
  );

  // ==========================================
  // CONTROLE DA INTERFACE
  // ==========================================

  const disabled =
    saving ||
    saved ||
    !editRules.allowed;

  const cannotSubmit =
    disabled ||
    categories.length === 0;

  const completedFields = getCompletedFields(
    form,
    categories,
    account
  );

  const term = calculateTerm(
    form.dataEmissao,
    form.dataVencimento
  );

  const receivedCents = editing
    ? toCents(account?.totalRecebido)
    : null;

  const remainingCents =
    receivedCents === null ||
    form.valorCentavos < receivedCents
      ? null
      : form.valorCentavos - receivedCents;

  // ==========================================
  // ALTERAÇÃO DOS CAMPOS
  // ==========================================

  function handleChange(field, value) {
    if (
      disabled ||
      submitLock.current
    ) {
      return;
    }

    if (
      editRules.financialLocked &&
      PROTECTED_FIELDS.includes(field)
    ) {
      return;
    }

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setFormError("");
  }

  function handleAmountChange(value) {
    if (
      disabled ||
      editRules.financialLocked
    ) {
      return;
    }

    const cents = parseCurrencyInput(value);

    if (cents === null) {
      setFormError(
        "O valor informado excede o limite permitido."
      );

      return;
    }

    handleChange("valorCentavos", cents);
  }

  // ==========================================
  // FINALIZAÇÃO DO TOAST
  // ==========================================

  const handleCloseToast = useCallback(
    () => {
      setToast(null);

      navigate(backRoute, {
        replace: true,
      });
    },
    [navigate, backRoute]
  );

  // ==========================================
  // CADASTRO E ATUALIZAÇÃO
  // ==========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      submitLock.current ||
      cannotSubmit
    ) {
      return;
    }

    setFormError("");

    if (!hasValidSession(companyId)) {
      setFormError(
        "Sua sessão foi alterada. Faça login novamente."
      );

      return;
    }

    const validationError = validateForm({
      form,
      companyId,
      categories,
      costCenters,
      account,
    });

    if (validationError) {
      setFormError(validationError);
      return;
    }

    submitLock.current = true;
    setSaving(true);

    try {
      const payload = buildPayload(
        form,
        companyId
      );

      if (editing) {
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

        if (
          hasAccountChanged(
            account,
            currentAccount
          )
        ) {
          throw new Error(
            "Esta conta foi alterada desde a abertura do formulário. Atualize a página antes de continuar."
          );
        }

        const currentValidation = validateForm({
          form,
          companyId,
          categories,
          costCenters,
          account: currentAccount,
        });

        if (currentValidation) {
          throw new Error(currentValidation);
        }

        if (!hasValidSession(companyId)) {
          throw new Error(
            "Sua sessão foi alterada. Faça login novamente."
          );
        }

        const {
          idEmpresa,
          ...updatePayload
        } = payload;

        await finityApi.updateReceivable(
          id,
          updatePayload
        );
      } else {
        await finityApi.createReceivable(
          payload
        );
      }

      setSaved(true);

      setToast({
        type: "success",

        title: editing
          ? "Conta atualizada!"
          : "Receita cadastrada!",

        message: editing
          ? "A conta a receber foi atualizada com sucesso."
          : "Sua receita prevista foi cadastrada com sucesso.",
      });

    } catch (requestError) {
      setFormError(
        requestError?.message ||
        (
          editing
            ? "Não foi possível atualizar a conta."
            : "Não foi possível cadastrar a conta."
        )
      );
    } finally {
      setSaving(false);
      submitLock.current = false;
    }
  }

  // ==========================================
  // EDIÇÃO BLOQUEADA
  // ==========================================

  if (!editRules.allowed) {
    return (
      <section className="financial-collect-page">

        <ReceivableHeading
          editing={editing}
          backRoute={backRoute}
        />

        <ReceivableBlockedState
          reason={editRules.reason}
          backRoute={backRoute}
        />

      </section>
    );
  }

  // ==========================================
  // INTERFACE
  // ==========================================

  return (
    <section className="financial-collect-page">

      <ReceivableHeading
        editing={editing}
        saving={saving || saved}
        backRoute={backRoute}
      />

      <div className="collect-layout">

        {/* FORMULÁRIO PRINCIPAL */}

        <form
          id={FORM_ID}
          className="collect-form-card animate-slide-up"
          onSubmit={handleSubmit}
          noValidate
          aria-busy={saving}
        >

          {editRules.financialLocked && (
            <div className="collect-lock-notice">

              <LockKeyhole size={20} />

              <div>
                <strong>
                  Conta parcialmente recebida
                </strong>

                <p>{editRules.reason}</p>
              </div>

            </div>
          )}

          {categories.length === 0 && (
            <CollectError>
              Nenhuma categoria de receita disponível
              foi encontrada.{" "}

              <Link to="/categorias">
                Gerenciar categorias.
              </Link>
            </CollectError>
          )}

          {/* 01 — SUA RECEITA */}

          <CollectSection
            number="01"
            title="Sua receita"
            description="O que sua empresa espera receber?"
          >

            <ReceivableDescription
              value={form.descricao}
              disabled={disabled}
              onChange={(value) =>
                handleChange("descricao", value)
              }
            />

            <ReceivableAmount
              value={form.valorCentavos}
              disabled={disabled}
              financialLocked={
                editRules.financialLocked
              }
              onChange={handleAmountChange}
            />

          </CollectSection>

          {/* 02 — PREVISÃO */}

          <CollectSection
            number="02"
            title="Previsão de recebimento"
            description="Defina quando a receita deverá entrar."
          >

            <ReceivableDates
              form={form}
              disabled={disabled}
              onChange={handleChange}
            />

          </CollectSection>

          {/* 03 — ORGANIZAÇÃO */}

          <CollectSection
            number="03"
            title="Organização financeira"
            description="Classifique a origem da receita."
          >

            <ReceivableClassification
              form={form}
              categories={categories}
              costCenters={costCenters}
              disabled={disabled}
              financialLocked={
                editRules.financialLocked
              }
              onChange={handleChange}
            />

          </CollectSection>

          {formError && (
            <CollectError>
              {formError}
            </CollectError>
          )}

          <CollectActions
            editing={editing}
            saving={saving}
            saved={saved}
            disabled={cannotSubmit}
            backRoute={backRoute}
          />

        </form>

        {/* PAINEL LATERAL */}

        <aside className="collect-aside">

          <CollectPreview
            amount={form.valorCentavos / 100}
            description={form.descricao.trim()}
            issueDate={form.dataEmissao}
            dueDate={form.dataVencimento}
            term={term}
            category={selectedCategory?.nome}
            costCenter={selectedCostCenter?.nome}
            editing={editing}
            received={
              receivedCents === null
                ? null
                : receivedCents / 100
            }
            remaining={
              remainingCents === null
                ? null
                : remainingCents / 100
            }
          />

          <FormProgress
            completed={completedFields}
            total={REQUIRED_FIELDS}
          />

          <CollectNotice
            editing={editing}
            financialLocked={
              editRules.financialLocked
            }
          />

        </aside>

      </div>

      {toast && (
        <Toast
          type={toast.type}
          title={toast.title}
          message={toast.message}
          duration={2500}
          onClose={handleCloseToast}
        />
      )}

    </section>
  );
}

// ============================================
// CARREGAMENTO DA PÁGINA
// ============================================

function ReceivablePageLoader({
  id,
  companyId,
}) {
  const editing = id !== null;

  const backRoute = editing
    ? `${RECEIVABLES_ROUTE}/${id}`
    : RECEIVABLES_ROUTE;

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

  if (loading || (!data && !error)) {
    return (
      <section className="financial-collect-page">

        <ReceivableHeading
          editing={editing}
          backRoute={backRoute}
        />

        <CollectSkeleton />

      </section>
    );
  }

  if (error) {
    return (
      <section className="financial-collect-page">

        <ReceivableHeading
          editing={editing}
          backRoute={backRoute}
        />

        <ApiFeedback
          loading={false}
          error={error}
          onRetry={reload}
        />

      </section>
    );
  }

  return (
    <ReceivableForm
      key={`${companyId}-${id ?? "new"}`}
      id={id}
      companyId={companyId}
      data={data}
    />
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function NewReceivablePage() {
  const { id: routeId } = useParams();

  const session = getSession();

  const companyId = Number(
    session?.idEmpresa
  );

  const editing = routeId !== undefined;

  const id = editing
    ? Number(routeId)
    : null;

  const validCompany =
    Boolean(session?.token) &&
    isValidId(companyId);

  const validAccountId =
    !editing ||
    (
      /^\d+$/.test(String(routeId)) &&
      isValidId(id)
    );

  if (
    !validCompany ||
    !validAccountId
  ) {
    return (
      <section className="financial-collect-page">

        <ReceivableHeading
          editing={editing}
        />

        <ApiFeedback
          loading={false}
          error={
            !validCompany
              ? "Sua sessão não foi identificada. Faça login novamente."
              : "Identificação da conta inválida."
          }
        />

      </section>
    );
  }

  return (
    <ReceivablePageLoader
      key={`${companyId}-${id ?? "new"}`}
      id={id}
      companyId={companyId}
    />
  );
}
