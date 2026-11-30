
import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import {
  AlertCircle,
  Check,
  LoaderCircle,
  Building2,
  Network,
  Sparkles,
  Info,
  FileText,
  ShieldCheck,
} from "lucide-react";

import Modal from "../ui/Modal";

import {
  getCostCenterIdentity,
} from "../../utils/costCenterIcons";

import "../../styles/cost-center-modal.css";

// ============================================
// CONSTANTES
// ============================================

const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 300;

const INITIAL_FORM = {
  nome: "",
  descricao: "",
  ativo: true,
};

const INITIAL_ERRORS = {
  nome: "",
  descricao: "",
};

// ============================================
// VALIDAÇÃO
// ============================================

function validateForm(form) {
  const errors = {
    ...INITIAL_ERRORS,
  };

  const nome = form.nome.trim();
  const descricao = form.descricao.trim();

  if (!nome) {
    errors.nome =
      "Informe o nome do centro de custo.";
  } else if (nome.length > MAX_NAME_LENGTH) {
    errors.nome =
      `O nome deve possuir até ${MAX_NAME_LENGTH} caracteres.`;
  }

  if (
    descricao.length > MAX_DESCRIPTION_LENGTH
  ) {
    errors.descricao =
      `A descrição deve possuir até ${MAX_DESCRIPTION_LENGTH} caracteres.`;
  }

  return errors;
}

// ============================================
// ERRO DO CAMPO
// ============================================

function FieldError({ id, message }) {
  if (!message) {
    return null;
  }

  return (
    <span
      id={id}
      className="structure-modal-field-error"
      role="alert"
    >
      <AlertCircle size={14} />

      {message}
    </span>
  );
}

// ============================================
// STATUS DA PRÉVIA
// ============================================

function PreviewStatus({ active }) {
  return (
    <span
      className={`structure-preview-status ${
        active ? "is-active" : "is-inactive"
      }`}
    >
      <span aria-hidden="true" />

      {active ? "Ativo" : "Inativo"}
    </span>
  );
}

// ============================================
// IDENTIDADE VISUAL EM TEMPO REAL
// ============================================

function CostCenterPreview({ form }) {
  const identity = getCostCenterIdentity(
    form.nome
  );

  const Icon = identity.icon;

  const name =
    form.nome.trim() || "Nome da área";

  const description =
    form.descricao.trim() ||
    "A descrição da sua área aparecerá aqui.";

  const className = [
    "structure-modal-preview",
    `preview-${identity.tone}`,
    !form.ativo ? "is-inactive" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      className={className}
      aria-label="Prévia do centro de custo"
    >
      <div
        className="structure-preview-accent"
        aria-hidden="true"
      />

      <div className="structure-preview-content">
        <header className="structure-preview-header">
          <span className="structure-preview-eyebrow">
            <Network size={14} />

            Identidade do centro
          </span>

          <div
            className="structure-preview-brand"
            aria-label="Finity Structure"
          >
            <strong>finity.</strong>

            <span>STRUCTURE</span>
          </div>
        </header>

        <div className="structure-preview-identity">
          <div
            key={identity.tone}
            className="structure-preview-icon"
          >
            <Icon
              key={Icon.displayName || Icon.name}
              size={28}
              aria-hidden="true"
            />
          </div>

          <div className="structure-preview-name">
            <span>Centro de custo</span>

            <h3>{name}</h3>
          </div>

          <PreviewStatus
            active={form.ativo}
          />
        </div>

        <p
          className={`structure-preview-description ${
            !form.descricao.trim()
              ? "is-placeholder"
              : ""
          }`}
        >
          {description}
        </p>

        <footer className="structure-preview-footer">
          <div className="structure-preview-automatic">
            <Sparkles size={15} />

            <span>
              Identidade visual automática
            </span>
          </div>

          <div className="structure-preview-live">
            <span aria-hidden="true" />

            Prévia ao vivo
          </div>
        </footer>
      </div>
    </section>
  );
}

// ============================================
// CABEÇALHO DOS CAMPOS
// ============================================

function FormSectionHeading({
  icon: Icon,
  title,
  description,
}) {
  return (
    <header className="structure-modal-section-heading">
      <div className="structure-modal-section-icon">
        <Icon size={19} />
      </div>

      <div>
        <h3>{title}</h3>

        <p>{description}</p>
      </div>
    </header>
  );
}

// ============================================
// CAMPO DE NOME
// ============================================

function CostCenterNameField({
  id,
  value,
  error,
  disabled,
  onChange,
  onBlur,
}) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div
      className={`structure-modal-field ${
        error ? "has-error" : ""
      }`}
    >
      <label htmlFor={id}>
        Nome do centro de custo

        <span className="structure-required">
          *
        </span>
      </label>

      <div className="structure-modal-input-control">
        <Building2
          size={18}
          aria-hidden="true"
        />

        <input
          id={id}
          name="nome"
          type="text"
          placeholder="Ex.: Tecnologia da Informação"
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          onBlur={onBlur}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          disabled={disabled}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={
            error
              ? `${hintId} ${errorId}`
              : hintId
          }
        />
      </div>

      <small
        id={hintId}
        className="structure-modal-hint"
      >
        Utilize um nome que facilite a
        identificação da área.
      </small>

      <FieldError
        id={errorId}
        message={error}
      />
    </div>
  );
}

// ============================================
// CAMPO DE DESCRIÇÃO
// ============================================

function CostCenterDescriptionField({
  id,
  value,
  error,
  disabled,
  onChange,
  onBlur,
}) {
  const errorId = `${id}-error`;
  const counterId = `${id}-counter`;

  const nearLimit =
    value.length >=
    MAX_DESCRIPTION_LENGTH * 0.9;

  return (
    <div
      className={`structure-modal-field ${
        error ? "has-error" : ""
      }`}
    >
      <label htmlFor={id}>
        Descrição

        <small>(opcional)</small>
      </label>

      <div className="structure-modal-textarea-control">
        <FileText
          size={18}
          aria-hidden="true"
        />

        <textarea
          id={id}
          name="descricao"
          placeholder="Descreva a finalidade deste centro de custo..."
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          onBlur={onBlur}
          rows={3}
          maxLength={MAX_DESCRIPTION_LENGTH}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error
              ? `${counterId} ${errorId}`
              : counterId
          }
        />
      </div>

      <div className="structure-description-footer">
        <small className="structure-modal-hint">
          Explique a responsabilidade desta área.
        </small>

        <span
          id={counterId}
          className={`structure-character-count ${
            nearLimit ? "near-limit" : ""
          }`}
        >
          {value.length}/{MAX_DESCRIPTION_LENGTH}
        </span>
      </div>

      <FieldError
        id={errorId}
        message={error}
      />
    </div>
  );
}

// ============================================
// STATUS DO CENTRO DE CUSTO
// ============================================

function CostCenterStatusField({
  active,
  disabled,
  onChange,
}) {
  return (
    <div className="structure-modal-status-section">
      <FormSectionHeading
        icon={ShieldCheck}
        title="Disponibilidade"
        description="Controle a utilização desta área."
      />

      <label
        className={`finity-switch-field structure-modal-switch ${
          active ? "is-active" : "is-inactive"
        }`}
      >
        <div className="structure-switch-content">
          <strong>
            Centro de custo ativo
          </strong>

          <small>
            Permitir a utilização em novas
            movimentações financeiras.
          </small>
        </div>

        <input
          type="checkbox"
          role="switch"
          checked={active}
          onChange={(event) =>
            onChange(event.target.checked)
          }
          disabled={disabled}
        />

        <span
          className="finity-switch-track"
          aria-hidden="true"
        />
      </label>

      {!active && (
        <div
          className="structure-modal-inactive-notice"
          role="status"
        >
          <Info size={16} />

          <p>
            Este centro ficará marcado como
            inativo. As movimentações já
            vinculadas não serão alteradas
            por este formulário.
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================
// ORIENTAÇÃO AO USUÁRIO
// ============================================

function CostCenterNotice() {
  return (
    <div className="structure-modal-notice">
      <Info
        size={19}
        aria-hidden="true"
      />

      <p>
        Os centros de custo ajudam a identificar
        quais áreas da empresa estão associadas
        às movimentações financeiras.
      </p>
    </div>
  );
}

// ============================================
// ERRO DE PERSISTÊNCIA
// ============================================

function CostCenterSaveError({ message }) {
  if (!message) {
    return null;
  }

  return (
    <div
      className="finity-form-error structure-modal-save-error"
      role="alert"
    >
      <AlertCircle size={19} />

      <span>{message}</span>
    </div>
  );
}

// ============================================
// AÇÕES DO MODAL
// ============================================

function CostCenterModalActions({
  formId,
  loading,
  isEditing,
  onClose,
}) {
  return (
    <>
      <button
        type="button"
        className="finity-btn finity-btn-secondary"
        onClick={onClose}
        disabled={loading}
      >
        Cancelar
      </button>

      <button
        type="submit"
        form={formId}
        className="finity-btn finity-btn-primary structure-modal-submit"
        disabled={loading}
      >
        {loading ? (
          <LoaderCircle
            size={17}
            className="finity-spin"
          />
        ) : (
          <Check size={17} />
        )}

        {loading
          ? "Salvando..."
          : isEditing
            ? "Salvar alterações"
            : "Criar centro de custo"}
      </button>
    </>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function CostCenterModal({
  open,
  costCenter,
  onClose,
  onSave,
}) {
  const uniqueId = useId();

  const formId =
    `cost-center-form-${uniqueId}`;

  const nameId =
    `${formId}-name`;

  const descriptionId =
    `${formId}-description`;

  const isEditing = Boolean(costCenter);

  const submitLock = useRef(false);

  // ==========================================
  // ESTADOS
  // ==========================================

  const [form, setForm] =
    useState(INITIAL_FORM);

  const [fieldErrors, setFieldErrors] =
    useState(INITIAL_ERRORS);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  // ==========================================
  // INICIALIZAÇÃO DO FORMULÁRIO
  // ==========================================

  useEffect(() => {
    if (!open) {
      return;
    }

    setForm({
      nome: costCenter?.nome ?? "",
      descricao: costCenter?.descricao ?? "",
      ativo: costCenter?.ativo ?? true,
    });

    setFieldErrors(INITIAL_ERRORS);
    setError("");
  }, [open, costCenter]);

  // ==========================================
  // ALTERAÇÃO DOS CAMPOS
  // ==========================================

  function handleChange(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }

      return {
        ...current,
        [field]: "",
      };
    });

    setError("");
  }

  // ==========================================
  // VALIDAÇÃO INDIVIDUAL
  // ==========================================

  function handleBlur(field) {
    const errors = validateForm(form);

    setFieldErrors((current) => ({
      ...current,
      [field]: errors[field] ?? "",
    }));
  }

  // ==========================================
  // FECHAMENTO SEGURO
  // ==========================================

  function handleClose() {
    if (submitLock.current || loading) {
      return;
    }

    onClose?.();
  }

  // ==========================================
  // PERSISTÊNCIA DOS DADOS
  // ==========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      !open ||
      loading ||
      submitLock.current
    ) {
      return;
    }

    const errors = validateForm(form);

    setFieldErrors(errors);
    setError("");

    const firstInvalidField = Object.keys(
      errors
    ).find((field) => errors[field]);

    if (firstInvalidField) {
      const invalidInput =
        event.currentTarget.elements.namedItem(
          firstInvalidField
        );

      invalidInput?.focus();

      return;
    }

    const payload = {
      nome: form.nome.trim(),
      descricao:
        form.descricao.trim() || null,
      ativo: form.ativo,
    };

    submitLock.current = true;
    setLoading(true);

    try {
      await onSave(payload);

      onClose?.();
    } catch (err) {
      setError(
        err?.message ||
          "Não foi possível salvar o centro de custo."
      );
    } finally {
      submitLock.current = false;
      setLoading(false);
    }
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <Modal
      open={open}
      title={
        isEditing
          ? "Editar centro de custo"
          : "Novo centro de custo"
      }
      description={
        isEditing
          ? "Atualize as informações da sua estrutura empresarial."
          : "Organize a estrutura financeira da sua empresa."
      }
      onClose={handleClose}
      loading={loading}
      footer={
        <CostCenterModalActions
          formId={formId}
          loading={loading}
          isEditing={isEditing}
          onClose={handleClose}
        />
      }
    >
      <form
        id={formId}
        className="structure-modal-form"
        onSubmit={handleSubmit}
        aria-busy={loading}
        noValidate
      >
        <CostCenterSaveError
          message={error}
        />

        <CostCenterPreview
          form={form}
        />

        <section className="structure-modal-fields">
          <FormSectionHeading
            icon={Building2}
            title="Informações da área"
            description="Identifique o centro de custo da empresa."
          />

          <CostCenterNameField
            id={nameId}
            value={form.nome}
            error={fieldErrors.nome}
            disabled={loading}
            onChange={(value) =>
              handleChange("nome", value)
            }
            onBlur={() =>
              handleBlur("nome")
            }
          />

          <CostCenterDescriptionField
            id={descriptionId}
            value={form.descricao}
            error={fieldErrors.descricao}
            disabled={loading}
            onChange={(value) =>
              handleChange("descricao", value)
            }
            onBlur={() =>
              handleBlur("descricao")
            }
          />
        </section>

        {isEditing && (
          <CostCenterStatusField
            active={form.ativo}
            disabled={loading}
            onChange={(value) =>
              handleChange("ativo", value)
            }
          />
        )}

        <CostCenterNotice />
      </form>
    </Modal>
  );
}
