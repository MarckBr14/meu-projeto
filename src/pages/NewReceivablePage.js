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
  CalendarDays,
  Check,
  Clock3,
  FileText,
  Info,
  Lightbulb,
  LoaderCircle,
  Wallet,
} from "lucide-react";

import ApiFeedback from "../components/api/ApiFeedback";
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

const FORM_ID = "receivable-form";

const MAX_DESCRIPTION_LENGTH = 255;

const MAX_AMOUNT_CENTS = 999999999999;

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
  const date = String(value ?? "")
    .slice(0, 10);

  return isValidDate(date)
    ? date
    : "";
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

  return Math.round(
    (due - issue) / 86400000
  );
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

// ============================================
// FORMATAÇÃO MONETÁRIA
// ============================================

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

function parseCurrencyInput(value) {
  const digits = String(value)
    .replace(/\D/g, "");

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
  return (cents / 100).toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }
  );
}

// ============================================
// REGRAS DE EDIÇÃO
// ============================================

function getEditRules(account) {
  // MODO DE CADASTRO

  if (!account) {
    return {
      allowed: true,
      financialLocked: false,
      reason: null,
    };
  }

  const status = normalizeText(
    account.situacao
  );

  const received = toCents(
    account.totalRecebido
  );

  const pending = toCents(
    account.saldoPendente
  );

  // CONTA CANCELADA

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

  // CONTA TOTALMENTE RECEBIDA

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

  // INFORMAÇÕES FINANCEIRAS INDISPONÍVEIS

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

  // CONTA PARCIALMENTE RECEBIDA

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

  // CONTA EM ABERTO

  return {
    allowed: true,
    financialLocked: false,
    reason: null,
  };
}

// ============================================
// ESTADO INICIAL DO FORMULÁRIO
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
    descricao:
      String(account.descricao ?? ""),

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
      : finityApi.receivable(
          id,
          { signal }
        ),
  ]);

  if (
    id !== null &&
    (
      !account ||
      Number(account.id) !== id ||
      !belongsToCompany(
        account,
        companyId
      )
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
// VALIDAÇÃO DO FORMULÁRIO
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

  const description =
    form.descricao.trim();

  if (!description) {
    return "Informe a descrição da conta.";
  }

  if (
    description.length >
    MAX_DESCRIPTION_LENGTH
  ) {
    return "A descrição deve possuir até 255 caracteres.";
  }

  if (
    !Number.isSafeInteger(
      form.valorCentavos
    ) ||
    form.valorCentavos <= 0 ||
    form.valorCentavos > MAX_AMOUNT_CENTS
  ) {
    return "Informe um valor a receber válido.";
  }

  if (!isValidDate(form.dataEmissao)) {
    return "Informe uma data de emissão válida.";
  }

  if (!isValidDate(form.dataVencimento)) {
    return "Informe uma data de vencimento válida.";
  }

  if (
    form.dataVencimento <
    form.dataEmissao
  ) {
    return "O vencimento não pode ser anterior à emissão.";
  }

  const validCategory = categories.some(
    (category) =>
      String(category.id) ===
      String(form.idCategoria) &&
      (
        category.ativo === true ||
        String(account?.idCategoria) ===
          String(category.id)
      )
  );

  if (!validCategory) {
    return "Selecione uma categoria de receita válida.";
  }

  if (form.idCentroCusto) {
    const validCostCenter =
      costCenters.some(
        (center) =>
          String(center.id) ===
          String(form.idCentroCusto) &&
          (
            center.ativo === true ||
            String(account?.idCentroCusto) ===
              String(center.id)
          )
      );

    if (!validCostCenter) {
      return "Selecione um centro de custo válido.";
    }
  }

  // VALIDAR REGRAS DE EDIÇÃO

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
            form[field] !==
            originalForm[field]
        );

      if (changedProtectedField) {
        return "Os dados financeiros protegidos desta conta não podem ser alterados.";
      }
    }
  }

  return null;
}

// ============================================
// MONTAGEM DO PAYLOAD
// ============================================

function buildPayload(form, companyId) {
  return {
    idEmpresa: companyId,

    idCategoria: Number(
      form.idCategoria
    ),

    tipoCategoria: "RECEITA",

    idCentroCusto:
      form.idCentroCusto
        ? Number(form.idCentroCusto)
        : null,

    descricao:
      form.descricao.trim(),

    valorOriginal:
      form.valorCentavos / 100,

    dataEmissao:
      form.dataEmissao,

    dataVencimento:
      form.dataVencimento,
  };
}

// ============================================
// COMPONENTE: CABEÇALHO
// ============================================

function ReceivableHeading({
  editing = false,
  saving = false,
  disabled = false,
  backRoute = RECEIVABLES_ROUTE,
}) {
  return (
    <div className="form-page-heading">

      <div>
        <h1>
          {editing
            ? "Editar Conta a Receber"
            : "Nova Conta a Receber"}
        </h1>

        <p>
          {editing
            ? "Atualize as informações da conta a receber."
            : "Cadastre uma nova receita prevista para sua empresa."}
        </p>
      </div>

      <div className="form-heading-actions">

        {saving ? (
          <button
            type="button"
            className="finity-btn finity-btn-secondary"
            disabled
          >
            <ArrowLeft size={16} />

            Voltar
          </button>
        ) : (
          <Link
            to={backRoute}
            className="finity-btn finity-btn-secondary"
          >
            <ArrowLeft size={16} />

            Voltar
          </Link>
        )}

        <button
          type="submit"
          form={FORM_ID}
          className="finity-btn finity-btn-primary"
          disabled={disabled || saving}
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
            ? "Salvando..."
            : editing
              ? "Salvar alterações"
              : "Salvar conta"}
        </button>

      </div>
    </div>
  );
}

// ============================================
// COMPONENTE: IDENTIFICAÇÃO DA OPERAÇÃO
// ============================================

function ReceivableIdentification() {
  return (
    <section className="form-section">

      <h2>Tipo de operação</h2>

      <p className="form-hint">
        Identificação da operação financeira.
      </p>

      <div className="receivable-identification">

        <div className="receivable-identification-icon">
          <Wallet size={25} />
        </div>

        <div>
          <strong>Conta a Receber</strong>

          <p>
            Entrada financeira prevista
            para a empresa.
          </p>
        </div>

        <span className="receivable-type-badge">
          Receita
        </span>

      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: DADOS FINANCEIROS
// ============================================

function ReceivableFields({
  form,
  categories,
  costCenters,
  disabled,
  financialLocked,
  onChange,
  onAmountChange,
}) {
  const financialDisabled =
    disabled || financialLocked;

  return (
    <section className="form-section">

      <h2>Informações da conta</h2>

      <p className="form-hint">
        Informe os valores, datas e
        classificações da receita.
      </p>

      <div className="form-fields receivable-fields">

        {/* VALOR ORIGINAL */}

        <label className="receivable-amount-field">
          Valor a receber *

          <div className="input-with-icon receivable-currency-input">
            <span>R$</span>

            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={formatCurrencyInput(
                form.valorCentavos
              )}
              disabled={financialDisabled}
              onChange={(event) =>
                onAmountChange(
                  event.target.value
                )
              }
              required
            />
          </div>

          {financialLocked && (
            <small className="finity-field-hint">
              Valor protegido por recebimentos
              já registrados.
            </small>
          )}
        </label>

        {/* DATA DE EMISSÃO */}

        <label>
          Data de emissão *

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

        {/* DATA DE VENCIMENTO */}

        <label>
          Data de vencimento *

          <input
            type="date"
            value={form.dataVencimento}
            min={form.dataEmissao || undefined}
            disabled={disabled}
            onChange={(event) =>
              onChange(
                "dataVencimento",
                event.target.value
              )
            }
            required
          />
        </label>

        {/* CATEGORIA */}

        <label>
          Categoria *

          <select
            value={form.idCategoria}
            disabled={financialDisabled}
            onChange={(event) =>
              onChange(
                "idCategoria",
                event.target.value
              )
            }
            required
          >
            <option value="">
              Selecione uma categoria
            </option>

            {categories.map((category) => (
              <option
                key={category.id}
                value={category.id}
                disabled={
                  category.ativo !== true
                }
              >
                {category.nome}

                {category.ativo !== true
                  ? " (Inativa)"
                  : ""}
              </option>
            ))}
          </select>
        </label>

        {/* CENTRO DE CUSTO */}

        <label>
          Centro de custo

          <select
            value={form.idCentroCusto}
            disabled={financialDisabled}
            onChange={(event) =>
              onChange(
                "idCentroCusto",
                event.target.value
              )
            }
          >
            <option value="">
              Não informado
            </option>

            {costCenters.map((center) => (
              <option
                key={center.id}
                value={center.id}
                disabled={
                  center.ativo !== true
                }
              >
                {center.nome}

                {center.ativo !== true
                  ? " (Inativo)"
                  : ""}
              </option>
            ))}
          </select>
        </label>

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
    <section className="form-section">

      <h2>Descrição da conta</h2>

      <p className="form-hint">
        Adicione informações para identificar
        facilmente esta receita.
      </p>

      <div className="form-fields">

        <label className="description-label">
          Descrição *

          <textarea
            rows={4}
            maxLength={MAX_DESCRIPTION_LENGTH}
            placeholder="Ex.: Recebimento de serviços prestados..."
            value={value}
            disabled={disabled}
            onChange={(event) =>
              onChange(event.target.value)
            }
            required
          />

          <span className="character-count">
            {value.length}/
            {MAX_DESCRIPTION_LENGTH}
          </span>
        </label>

      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: PRÉVIA DA CONTA
// ============================================

function ReceivablePreview({
  form,
  category,
  costCenter,
  account,
  editing,
}) {
  const term = calculateTerm(
    form.dataEmissao,
    form.dataVencimento
  );

  const amount =
    form.valorCentavos / 100;

  const received =
    toCents(account?.totalRecebido);

  const remaining =
    received === null
      ? null
      : form.valorCentavos - received;

  return (
    <section className="form-card preview-card">

      <h2>Prévia da conta</h2>

      <p className="form-hint">
        {editing
          ? "Confira as informações antes de salvar as alterações."
          : "Confira as informações antes de finalizar o cadastro."}
      </p>

      <div className="preview-summary receivable-preview">

        <div>
          <span>Tipo de operação</span>

          <strong className="preview-type type-income">
            Conta a Receber
          </strong>
        </div>

        <div>
          <span>Valor original</span>

          <strong className="preview-amount type-income">
            {formatCurrency(amount)}
          </strong>
        </div>

        {editing && (
          <>
            <div>
              <span>Total recebido</span>

              <strong className="type-income">
                {received === null
                  ? "—"
                  : formatCurrency(
                      received / 100
                    )}
              </strong>
            </div>

            <div>
              <span>Saldo pendente previsto</span>

              <strong>
                {remaining === null ||
                  remaining < 0
                  ? "—"
                  : formatCurrency(
                      remaining / 100
                    )}
              </strong>
            </div>
          </>
        )}

        <div>
          <span>Data de emissão</span>

          <strong>
            {form.dataEmissao
              ? formatDate(
                  form.dataEmissao
                )
              : "Não informada"}
          </strong>
        </div>

        <div>
          <span>Vencimento</span>

          <strong>
            {form.dataVencimento
              ? formatDate(
                  form.dataVencimento
                )
              : "Não informado"}
          </strong>
        </div>

        <div>
          <span>Prazo da conta</span>

          <strong>
            {term === null || term < 0
              ? "—"
              : `${term} ${
                  term === 1
                    ? "dia"
                    : "dias"
                }`}
          </strong>
        </div>

        <div>
          <span>Categoria</span>

          <strong>
            {category?.nome ||
              "Não selecionada"}
          </strong>
        </div>

        <div>
          <span>Centro de custo</span>

          <strong>
            {costCenter?.nome ||
              "Não informado"}
          </strong>
        </div>

      </div>

      <div className="preview-description">
        <span>Descrição</span>

        <p>
          {form.descricao.trim() ||
            "Nenhuma descrição informada."}
        </p>
      </div>

    </section>
  );
}

// ============================================
// COMPONENTE: AVISO FINANCEIRO
// ============================================

function ReceivableNotice({
  editing,
  financialLocked,
}) {
  return (
    <div className="integration-notice receivable-notice">

      <Info size={19} />

      <div>
        <strong>
          {financialLocked
            ? "Informações financeiras protegidas"
            : editing
              ? "Atualização da conta"
              : "Receita prevista"}
        </strong>

        <p>
          {financialLocked
            ? "Esta conta possui recebimentos registrados. Os campos financeiros protegidos permanecem bloqueados para preservar o histórico."
            : editing
              ? "As alterações serão enviadas à API. A edição não registra um novo recebimento."
              : "O cadastro representa um valor que sua empresa espera receber. A entrada financeira será registrada ao realizar o recebimento da conta."}
        </p>
      </div>

    </div>
  );
}

// ============================================
// COMPONENTE: DICAS
// ============================================

function ReceivableTips() {
  return (
    <section className="form-card tips-card">

      <h2>
        <Lightbulb size={19} />

        Dicas úteis
      </h2>

      <div className="receivable-tip">

        <FileText size={18} />

        <div>
          <strong>
            Descrição objetiva
          </strong>

          <p>
            Utilize uma descrição que
            facilite a identificação
            da receita.
          </p>
        </div>

      </div>

      <div className="receivable-tip">

        <CalendarDays size={18} />

        <div>
          <strong>
            Confira o vencimento
          </strong>

          <p>
            Informe a data prevista
            para receber o valor.
          </p>
        </div>

      </div>

      <div className="receivable-tip">

        <Clock3 size={18} />

        <div>
          <strong>
            Acompanhe os recebimentos
          </strong>

          <p>
            Registre recebimentos
            parciais ou integrais
            conforme forem realizados.
          </p>
        </div>

      </div>

    </section>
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
    <section className="form-card">

      <div className="finity-empty-state">

        <div className="finity-empty-icon">
          <Info size={30} />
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
// COMPONENTE: FORMULÁRIO PRINCIPAL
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

  const editRules =
    getEditRules(account);

  // ==========================================
  // ESTADOS
  // ==========================================

  const [form, setForm] =
    useState(
      () => createInitialForm(account)
    );

  const [saving, setSaving] =
    useState(false);

  const [saved, setSaved] =
    useState(false);

  const [formError, setFormError] =
    useState("");

  const [toast, setToast] =
    useState(null);

  const submitLock = useRef(false);

  // ==========================================
  // CATEGORIAS DE RECEITA
  // ==========================================

  const categories = useMemo(
    () =>
      asArray(data.categories)
        .filter(
          (category) =>
            belongsToCompany(
              category,
              companyId
            ) &&
            String(category.tipo)
              .trim()
              .toUpperCase() === "RECEITA" &&
            (
              category.ativo === true ||
              (
                editing &&
                Number(category.id) ===
                  Number(account?.idCategoria)
              )
            )
        )
        .sort((a, b) =>
          String(a.nome || "")
            .localeCompare(
              String(b.nome || ""),
              "pt-BR"
            )
        ),
    [
      data.categories,
      companyId,
      editing,
      account?.idCategoria,
    ]
  );

  // ==========================================
  // CENTROS DE CUSTO
  // ==========================================

  const costCenters = useMemo(
    () =>
      asArray(data.costCenters)
        .filter(
          (center) =>
            belongsToCompany(
              center,
              companyId
            ) &&
            (
              center.ativo === true ||
              (
                editing &&
                Number(center.id) ===
                  Number(account?.idCentroCusto)
              )
            )
        )
        .sort((a, b) =>
          String(a.nome || "")
            .localeCompare(
              String(b.nome || ""),
              "pt-BR"
            )
        ),
    [
      data.costCenters,
      companyId,
      editing,
      account?.idCentroCusto,
    ]
  );

  // ==========================================
  // DADOS SELECIONADOS
  // ==========================================

  const selectedCategory =
    categories.find(
      (category) =>
        String(category.id) ===
        String(form.idCategoria)
    );

  const selectedCostCenter =
    costCenters.find(
      (center) =>
        String(center.id) ===
        String(form.idCentroCusto)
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

    const cents =
      parseCurrencyInput(value);

    if (cents === null) {
      setFormError(
        "O valor informado excede o limite permitido."
      );

      return;
    }

    handleChange(
      "valorCentavos",
      cents
    );
  }

  // ==========================================
  // FINALIZAÇÃO DO TOAST
  // ==========================================

  const handleCloseToast = useCallback(
    () => {
      setToast(null);

      navigate(
        backRoute,
        { replace: true }
      );
    },
    [navigate, backRoute]
  );

  // ==========================================
  // CADASTRAR OU ATUALIZAR CONTA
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

    const currentSession =
      getSession();

    if (
      !currentSession?.token ||
      Number(currentSession.idEmpresa) !==
        companyId
    ) {
      setFormError(
        "Sua sessão foi alterada. Faça login novamente."
      );

      return;
    }

    // VALIDAR FORMULÁRIO

    const validationError =
      validateForm({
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
        // ====================================
        // CONSULTAR A CONTA ATUALIZADA
        // ====================================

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

        // ====================================
        // VERIFICAR ALTERAÇÕES CONCORRENTES
        // ====================================

        const originalForm =
          createInitialForm(account);

        const currentForm =
          createInitialForm(currentAccount);

        const accountChanged =
          Object.keys(originalForm).some(
            (field) =>
              originalForm[field] !==
              currentForm[field]
          ) ||
          toCents(account.totalRecebido) !==
            toCents(currentAccount.totalRecebido) ||
          toCents(account.saldoPendente) !==
            toCents(currentAccount.saldoPendente) ||
          normalizeText(account.situacao) !==
            normalizeText(currentAccount.situacao) ||
          Boolean(account.cancelada) !==
            Boolean(currentAccount.cancelada);

        if (accountChanged) {
          throw new Error(
            "Esta conta foi alterada desde a abertura do formulário. Atualize a página antes de continuar."
          );
        }

        // ====================================
        // VALIDAR SITUAÇÃO ATUAL
        // ====================================

        const currentValidation =
          validateForm({
            form,
            companyId,
            categories,
            costCenters,
            account: currentAccount,
          });

        if (currentValidation) {
          throw new Error(
            currentValidation
          );
        }

        const latestSession =
          getSession();

        if (
          !latestSession?.token ||
          Number(latestSession.idEmpresa) !==
            companyId
        ) {
          throw new Error(
            "Sua sessão foi alterada. Faça login novamente."
          );
        }

        // ====================================
        // ATUALIZAR CONTA
        // ====================================

        const {
          idEmpresa,
          ...updatePayload
        } = payload;

        await finityApi.updateReceivable(
          id,
          updatePayload
        );

      } else {
        // ====================================
        // CADASTRAR NOVA CONTA
        // ====================================

        await finityApi.createReceivable(
          payload
        );
      }

      // ======================================
      // NOTIFICAÇÃO DE SUCESSO
      // ======================================

      setSaved(true);

      setToast({
        type: "success",

        title:
          editing
            ? "Conta atualizada!"
            : "Conta cadastrada!",

        message:
          editing
            ? "A conta a receber foi atualizada com sucesso."
            : "A conta a receber foi cadastrada com sucesso.",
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
      <section className="form-page new-receivable-page">

        <ReceivableHeading
          editing={editing}
          disabled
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
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <section className="form-page new-receivable-page">

      <ReceivableHeading
        editing={editing}
        saving={saving}
        disabled={cannotSubmit}
        backRoute={backRoute}
      />

      <div className="new-transaction-grid">

        {/* FORMULÁRIO PRINCIPAL */}

        <form
          id={FORM_ID}
          className="form-card transaction-form"
          onSubmit={handleSubmit}
          noValidate
          aria-busy={saving}
        >

          {formError && (
            <div
              className="finity-form-error"
              role="alert"
            >
              {formError}
            </div>
          )}

          <ReceivableIdentification />

          {/* AVISO DE CAMPOS PROTEGIDOS */}

          {editRules.financialLocked && (
            <section className="form-section">

              <div className="integration-notice receivable-notice">

                <Info size={19} />

                <div>
                  <strong>
                    Conta parcialmente recebida
                  </strong>

                  <p>
                    {editRules.reason}
                  </p>
                </div>

              </div>
            </section>
          )}

          {/* AUSÊNCIA DE CATEGORIAS */}

          {categories.length === 0 && (
            <section className="form-section">

              <div
                className="finity-form-error"
                role="alert"
              >
                Nenhuma categoria de receita
                disponível foi encontrada.

                {" "}

                <Link to="/categorias">
                  Gerenciar categorias.
                </Link>

              </div>
            </section>
          )}

          <ReceivableFields
            form={form}
            categories={categories}
            costCenters={costCenters}
            disabled={disabled}
            financialLocked={
              editRules.financialLocked
            }
            onChange={handleChange}
            onAmountChange={
              handleAmountChange
            }
          />

          <ReceivableDescription
            value={form.descricao}
            disabled={disabled}
            onChange={(value) =>
              handleChange(
                "descricao",
                value
              )
            }
          />

        </form>

        {/* PAINEL LATERAL */}

        <aside className="form-aside">

          <ReceivablePreview
            form={form}
            category={selectedCategory}
            costCenter={selectedCostCenter}
            account={account}
            editing={editing}
          />

          <ReceivableNotice
            editing={editing}
            financialLocked={
              editRules.financialLocked
            }
          />

          <ReceivableTips />

        </aside>

      </div>

      {/* NOTIFICAÇÃO DE SUCESSO */}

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
// COMPONENTE: CARREGAMENTO DA PÁGINA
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

  if (
    loading ||
    error ||
    !data
  ) {
    return (
      <section className="form-page new-receivable-page">

        <ReceivableHeading
          editing={editing}
          disabled
          backRoute={backRoute}
        />

        <ApiFeedback
          loading={loading || (!data && !error)}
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

  const editing =
    routeId !== undefined;

  const id = editing
    ? Number(routeId)
    : null;

  // ==========================================
  // VALIDAR SESSÃO
  // ==========================================

  const validCompany =
    Boolean(session?.token) &&
    isValidId(companyId);

  // ==========================================
  // VALIDAR IDENTIFICAÇÃO DA CONTA
  // ==========================================

  const validAccountId =
    !editing ||
    (
      /^\d+$/.test(
        String(routeId)
      ) &&
      isValidId(id)
    );

  if (
    !validCompany ||
    !validAccountId
  ) {
    return (
      <section className="form-page new-receivable-page">

        <ReceivableHeading
          editing={editing}
          disabled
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