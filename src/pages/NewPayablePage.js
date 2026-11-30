
import {
  useCallback,
  useMemo,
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

const FORM_ID = "payable-form";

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

function createInitialForm() {
  return {
    descricao: "",
    valorCentavos: 0,
    dataEmissao: getToday(),
    dataVencimento: "",
    idCategoria: "",
    idCentroCusto: "",
  };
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

function parseCurrencyInput(value) {
  const digits = String(value).replace(
    /\D/g,
    ""
  );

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
}) {
  if (!isValidId(companyId)) {
    return "Sua sessão não foi identificada.";
  }

  if (!form.descricao.trim()) {
    return "Informe a descrição da conta.";
  }

  if (
    form.descricao.trim().length >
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
    return "Informe um valor original válido e maior que zero.";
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
      String(form.idCategoria)
  );

  if (!validCategory) {
    return "Selecione uma categoria de despesa válida.";
  }

  if (form.idCentroCusto) {
    const validCenter = centers.some(
      (center) =>
        String(center.id) ===
        String(form.idCentroCusto)
    );

    if (!validCenter) {
      return "Selecione um centro de custo válido.";
    }
  }

  return "";
}

// ============================================
// PAYLOAD DA API
// ============================================

function buildPayload(form, companyId, editing) {
  return {
    ...(!editing ? { idEmpresa: companyId } : {}),

    idCategoria: Number(
      form.idCategoria
    ),

    tipoCategoria: "DESPESA",

    idCentroCusto: form.idCentroCusto
      ? Number(form.idCentroCusto)
      : null,

    descricao: form.descricao.trim(),

    valorOriginal:
      form.valorCentavos / 100,

    dataEmissao: form.dataEmissao,

    dataVencimento:
      form.dataVencimento,
  };
}

// ============================================
// COMPONENTE: CABEÇALHO
// ============================================

function PayableHeading({
  saving,
  disabled,
  editing,
  backRoute,
}) {
  return (
    <div className="form-page-heading">
      <div>
        <h1>{editing ? "Editar Conta a Pagar" : "Nova Conta a Pagar"}</h1>

        <p>
          {editing
            ? "Atualize as informações do compromisso financeiro."
            : "Cadastre um novo compromisso financeiro."}
        </p>
      </div>

      <div className="form-heading-actions">
        <Link
          className="secondary-action"
          to={backRoute}
        >
          <ArrowLeft size={15} />
          Voltar
        </Link>

        <button
          className="primary-action"
          type="submit"
          form={FORM_ID}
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
            : editing ? "Salvar alterações" : "Salvar conta"}
        </button>
      </div>
    </div>
  );
}

// ============================================
// COMPONENTE: IDENTIFICAÇÃO DA CONTA
// ============================================

function PayableIdentification() {
  return (
    <section className="form-section">
      <div className="payable-identification">
        <span className="payable-identification-icon">
          <Wallet size={22} />
        </span>

        <div>
          <h2>Conta a pagar</h2>

          <p className="form-hint">
            Registro de um compromisso
            financeiro futuro ou existente.
          </p>
        </div>
      </div>
    </section>
  );
}

// ============================================
// COMPONENTE: CAMPOS FINANCEIROS
// ============================================

function PayableFields({
  form,
  categories,
  centers,
  disabled,
  onChange,
  onAmountChange,
}) {
  return (
    <section className="form-section">
      <h2>Informações da conta</h2>

      <p className="form-hint">
        Preencha os dados do compromisso
        financeiro.
      </p>

      <div className="form-fields payable-fields">
        {/* VALOR ORIGINAL */}

        <label className="payable-amount-field">
          Valor original <b>*</b>

          <div className="input-with-icon">
            <Wallet size={16} />

            <span>R$</span>

            <input
              type="text"
              inputMode="numeric"
              value={formatCurrencyInput(
                form.valorCentavos
              )}
              onChange={(event) =>
                onAmountChange(
                  event.target.value
                )
              }
              disabled={disabled}
              required
            />
          </div>
        </label>

        {/* DATA DE EMISSÃO */}

        <label>
          Data de emissão <b>*</b>

          <div className="input-with-icon">
            <CalendarDays size={16} />

            <input
              type="date"
              value={form.dataEmissao}
              max={
                form.dataVencimento ||
                undefined
              }
              onChange={(event) =>
                onChange(
                  "dataEmissao",
                  event.target.value
                )
              }
              disabled={disabled}
              required
            />
          </div>
        </label>

        {/* DATA DE VENCIMENTO */}

        <label>
          Data de vencimento <b>*</b>

          <div className="input-with-icon">
            <CalendarDays size={16} />

            <input
              type="date"
              value={form.dataVencimento}
              min={
                form.dataEmissao ||
                undefined
              }
              onChange={(event) =>
                onChange(
                  "dataVencimento",
                  event.target.value
                )
              }
              disabled={disabled}
              required
            />
          </div>
        </label>

        {/* CATEGORIA */}

        <label>
          Categoria <b>*</b>

          <select
            value={form.idCategoria}
            onChange={(event) =>
              onChange(
                "idCategoria",
                event.target.value
              )
            }
            disabled={
              disabled ||
              categories.length === 0
            }
            required
          >
            <option value="">
              Selecione uma categoria
            </option>

            {form.idCategoria && !categories.some(item => String(item.id) === form.idCategoria) && (
              <option value={form.idCategoria} disabled>Categoria indisponível</option>
            )}

            {categories.map((category) => (
              <option
                key={category.id}
                value={category.id}
              >
                {category.nome}
              </option>
            ))}
          </select>

          <small className="form-hint">
            {categories.length === 0
              ? "Nenhuma categoria de despesa ativa disponível."
              : "Somente categorias de despesa."}
          </small>
        </label>

        {/* CENTRO DE CUSTO */}

        <label>
          Centro de custo

          <select
            value={form.idCentroCusto}
            onChange={(event) =>
              onChange(
                "idCentroCusto",
                event.target.value
              )
            }
            disabled={disabled}
          >
            <option value="">
              Não informado
            </option>

            {form.idCentroCusto && !centers.some(item => String(item.id) === form.idCentroCusto) && (
              <option value={form.idCentroCusto} disabled>Centro de custo indisponível</option>
            )}

            {centers.map((center) => (
              <option
                key={center.id}
                value={center.id}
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
  );
}

// ============================================
// COMPONENTE: DESCRIÇÃO
// ============================================

function PayableDescription({
  value,
  disabled,
  onChange,
}) {
  return (
    <section className="form-section">
      <label className="description-label">
        Descrição <b>*</b>

        <span>
          Identifique o compromisso financeiro
          de forma clara e objetiva.
        </span>

        <textarea
          value={value}
          maxLength={MAX_DESCRIPTION_LENGTH}
          placeholder="Ex.: Pagamento mensal de licenças de software..."
          onChange={(event) =>
            onChange(event.target.value)
          }
          disabled={disabled}
          required
        />

        <small className="character-count">
          {value.length}/
          {MAX_DESCRIPTION_LENGTH} caracteres
        </small>
      </label>
    </section>
  );
}

// ============================================
// COMPONENTE: RESUMO DA CONTA
// ============================================

function PayablePreview({
  form,
  category,
  center,
}) {
  const term = calculateTerm(
    form.dataEmissao,
    form.dataVencimento
  );

  return (
    <section className="form-card preview-card">
      <h2>Resumo da conta</h2>

      <p className="form-hint">
        Confira os dados antes de salvar.
      </p>

      <div className="preview-summary">
        <div className="preview-type expense">
          <Wallet size={22} />

          <span>
            <small>Tipo de registro</small>
            <strong>Conta a pagar</strong>
          </span>
        </div>

        <div>
          <small>Valor original</small>

          <strong className="preview-amount expense">
            {formatCurrency(
              form.valorCentavos / 100
            )}
          </strong>
        </div>

        <div>
          <small>Data de emissão</small>

          <strong>
            {formatDate(form.dataEmissao)}
          </strong>
        </div>

        <div>
          <small>Data de vencimento</small>

          <strong>
            {formatDate(
              form.dataVencimento
            )}
          </strong>
        </div>

        <div>
          <small>
            Prazo entre emissão e vencimento
          </small>

          <strong>
            {term === null
              ? "—"
              : term < 0
                ? "Período inválido"
                : `${term} ${term === 1 ? "dia" : "dias"}`}
          </strong>
        </div>

        <div>
          <small>Categoria</small>

          <strong>
            {category?.nome ||
              "Não selecionada"}
          </strong>
        </div>

        <div>
          <small>Centro de custo</small>

          <strong>
            {center?.nome ||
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
// COMPONENTE: AVISO FINANCEIRO
// ============================================

function PayableNotice({ editing }) {
  return (
    <section className="form-card integration-notice">
      <h2>
        <Info size={17} />
        Informação importante
      </h2>

      <p className="form-hint">
        {editing
          ? "A edição atualiza os dados da conta a pagar."
          : "O cadastro de uma conta a pagar registra um compromisso financeiro."}
        Nenhum pagamento será realizado
        nesta operação.
      </p>
    </section>
  );
}

// ============================================
// COMPONENTE: DICAS
// ============================================

function PayableTips() {
  return (
    <section className="form-card tips-card">
      <h2>
        <Lightbulb size={17} />
        Dicas importantes
      </h2>

      <ul>
        <li>
          <Wallet size={15} />

          Confira o valor original antes
          de salvar a conta.
        </li>

        <li>
          <Clock3 size={15} />

          Verifique a data de vencimento
          para evitar atrasos.
        </li>

        <li>
          <FileText size={15} />

          Utilize uma descrição que facilite
          a identificação da despesa.
        </li>

        <li>
          <Check size={15} />

          Registre os pagamentos separadamente
          quando forem realizados.
        </li>
      </ul>
    </section>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function NewPayablePage() {
  const { id: routeId } = useParams();
  const companyId = Number(getSession()?.idEmpresa);
  const editing = routeId !== undefined;
  const id = Number(routeId);

  return (
    <PayablePageLoader
      key={`${companyId}:${routeId ?? "nova"}`}
      companyId={companyId}
      editing={editing}
      id={id}
      validId={!editing || (/^\d+$/.test(routeId) && isValidId(id))}
    />
  );
}

// Carrega e valida a conta antes de montar o formulário.
function PayablePageLoader({ companyId, editing, id, validId }) {
  const validCompany = isValidId(companyId);
  const backRoute = editing && validId
    ? `${PAYABLES_ROUTE}/${id}`
    : PAYABLES_ROUTE;

  const loader = useCallback(async ({ signal }) => {
    if (!validCompany || !validId) return null;

    let account = null;
    if (editing) {
      account = await finityApi.payable(id, { signal });
      if (!account || Number(account.id) !== id ||
          !belongsToCompany(account, companyId)) {
        throw new Error("Conta a pagar não encontrada.");
      }
      if (account.cancelada ||
          String(account.statusConta ?? account.situacao ?? "").toUpperCase() === "CANCELADA") {
        throw new Error("Contas canceladas não podem ser editadas.");
      }
      const cents = Math.round(Number(account.valorOriginal) * 100);
      if (!Number.isSafeInteger(cents) || cents <= 0 || cents > MAX_AMOUNT_CENTS) {
        throw new Error("O valor desta conta excede os limites do formulário ou é inválido.");
      }
    }

    const resources = await loadPageData({ signal });
    return { ...resources, account };
  }, [validCompany, validId, editing, id, companyId]);

  const { data, loading, error, reload } = useApiResource(loader);
  const pageError = !validCompany
    ? "Sua sessão não foi identificada. Faça login novamente."
    : !validId ? "Identificação da conta inválida." : error;

  if (loading || pageError || !data) {
    return (
      <section className="form-page new-payable-page">
        <PayableHeading editing={editing} backRoute={backRoute} disabled saving={false} />
        <ApiFeedback loading={loading} error={pageError} onRetry={reload} />
      </section>
    );
  }

  return <PayableForm data={data} companyId={companyId} editing={editing} id={id} backRoute={backRoute} />;
}

function createFormFromAccount(account) {
  if (!account) return createInitialForm();
  return {
    descricao: String(account.descricao ?? ""),
    valorCentavos: Math.round(Number(account.valorOriginal) * 100),
    dataEmissao: String(account.dataEmissao ?? "").slice(0, 10),
    dataVencimento: String(account.dataVencimento ?? "").slice(0, 10),
    idCategoria: String(account.idCategoria ?? ""),
    idCentroCusto: String(account.idCentroCusto ?? ""),
  };
}

// O mesmo formulário atende cadastro e edição.
function PayableForm({ data, companyId, editing, id, backRoute }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => createFormFromAccount(data.account));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);

  const categories = useMemo(() => asArray(data.categories)
    .filter(category => belongsToCompany(category, companyId) &&
      category.ativo === true &&
      String(category.tipo).trim().toUpperCase() === "DESPESA")
    .sort((a, b) => String(a.nome ?? "").localeCompare(String(b.nome ?? ""), "pt-BR")),
    [data, companyId]);

  const centers = useMemo(() => asArray(data.centers)
    .filter(center => belongsToCompany(center, companyId) && center.ativo === true)
    .sort((a, b) => String(a.nome ?? "").localeCompare(String(b.nome ?? ""), "pt-BR")),
    [data, companyId]);

  const selectedCategory = categories.find(category => String(category.id) === form.idCategoria);
  const selectedCenter = centers.find(center => String(center.id) === form.idCentroCusto);
  const missingCategory = Boolean(form.idCategoria && !selectedCategory);
  const missingCenter = Boolean(form.idCentroCusto && !selectedCenter);
  const disabled = saving || saved;
  const cannotSubmit = disabled || categories.length === 0;

  function handleChange(field, value) {
    setForm(current => ({ ...current, [field]: value }));
    setFormError("");
  }

  function handleAmountChange(value) {
    const amount = parseCurrencyInput(value);
    if (amount === null) {
      setFormError("O valor informado ultrapassa o limite permitido.");
      return;
    }
    handleChange("valorCentavos", amount);
  }

  const closeToast = useCallback(() => setToast(null), []);
  const finishRegistration = useCallback(() => {
    setToast(null);
    navigate(backRoute, { replace: true });
  }, [navigate, backRoute]);

  const successMessage = editing
    ? "Conta a pagar atualizada com sucesso."
    : "Conta a pagar cadastrada com sucesso.";

  async function handleSubmit(event) {
    event.preventDefault();
    if (cannotSubmit) return;
    setFormError("");
    const validationError = validateForm({ form, categories, centers, companyId });
    if (validationError) {
      setFormError(validationError);
      return;
    }
    if (Number(getSession()?.idEmpresa) !== companyId) {
      setFormError("Sua sessão foi alterada. Abra o formulário novamente.");
      return;
    }
    const payload = buildPayload(form, companyId, editing);
    try {
      setSaving(true);
      if (editing) {
        await finityApi.updatePayable(id, payload);
      } else {
        await finityApi.createPayable(payload);
      }
      setSaved(true);
      setToast({ type: "success", title: editing ? "Conta atualizada" : "Conta cadastrada", message: successMessage });
    } catch (requestError) {
      const message = requestError?.message || "Não foi possível salvar a conta.";
      setFormError(message);
      setToast({ type: "error", title: editing ? "Erro na edição" : "Erro no cadastro", message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="form-page new-payable-page">
      <PayableHeading editing={editing} backRoute={backRoute} saving={saving} disabled={cannotSubmit} />
      <div className="new-transaction-grid">
        <form id={FORM_ID} className="form-card transaction-form payable-form"
          onSubmit={handleSubmit} noValidate aria-busy={saving}>
          {formError && <div className="finity-form-error" role="alert">{formError}</div>}
          {saved && <div className="transaction-validation-feedback" role="status"><Check size={17} />{successMessage}</div>}
          <PayableIdentification />
          {(missingCategory || missingCenter) && (
            <div className="finity-form-error" role="status">
              A categoria ou o centro de custo vinculado não está disponível. Selecione uma categoria ativa e um centro de custo ativo ou não informado antes de salvar.
            </div>
          )}
          <PayableFields form={form} categories={categories} centers={centers}
            disabled={disabled} onChange={handleChange} onAmountChange={handleAmountChange} />
          <PayableDescription value={form.descricao} disabled={disabled}
            onChange={value => handleChange("descricao", value)} />
        </form>
        <aside className="form-aside">
          <PayablePreview form={form} category={selectedCategory} center={selectedCenter} />
          <PayableNotice editing={editing} />
          <PayableTips />
        </aside>
      </div>
      {toast && <Toast type={toast.type} title={toast.title} message={toast.message}
        duration={3000} onClose={saved ? finishRegistration : closeToast} />}
    </section>
  );
}
