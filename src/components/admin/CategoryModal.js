
import { useEffect, useRef, useState } from "react";

import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Circle,
  LoaderCircle,
  AlertCircle,
  Tag,
  Tags,
  Info,
  LockKeyhole,
  Plus,
  Sparkles,
} from "lucide-react";

import Modal from "../ui/Modal";

import { getCategoryIcon } from "../../utils/categoryIcons";

import "../../styles/category-modal.css";

// ============================================
// CONSTANTES
// ============================================

const FORM_ID = "category-form";

const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 300;

const INITIAL_FORM = {
  nome: "",
  tipo: "DESPESA",
  descricao: "",
  ativo: true,
};

const CATEGORY_TYPES = [
  {
    value: "RECEITA",
    label: "Receita",
    description: "Entradas financeiras",
    previewLabel: "Categoria de receita",
    tone: "income",
    icon: ArrowDownLeft,
  },
  {
    value: "DESPESA",
    label: "Despesa",
    description: "Saídas financeiras",
    previewLabel: "Categoria de despesa",
    tone: "expense",
    icon: ArrowUpRight,
  },
];

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function getTypeConfig(type) {
  return (
    CATEGORY_TYPES.find(
      (item) => item.value === type
    ) || {
      label: "Não identificado",
      previewLabel: "Tipo não identificado",
      tone: "neutral",
      icon: Tag,
    }
  );
}

function getInitialForm(category) {
  if (!category) {
    return { ...INITIAL_FORM };
  }

  return {
    nome: category.nome ?? "",
    tipo: String(category.tipo ?? "")
      .trim()
      .toUpperCase(),
    descricao: category.descricao ?? "",
    ativo: category.ativo ?? true,
  };
}

// ============================================
// VALIDAÇÃO DO FORMULÁRIO
// ============================================

function validateForm(form) {
  const errors = {};

  const name = form.nome.trim();
  const description = form.descricao.trim();

  if (name.length < MIN_NAME_LENGTH) {
    errors.nome =
      "Informe um nome com pelo menos 2 caracteres.";
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.nome =
      "O nome deve possuir até 100 caracteres.";
  }

  const validType = CATEGORY_TYPES.some(
    (item) => item.value === form.tipo
  );

  if (!validType) {
    errors.tipo =
      "Selecione um tipo financeiro válido.";
  }

  if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.descricao =
      "A descrição deve possuir até 300 caracteres.";
  }

  return errors;
}

// ============================================
// PRÉVIA DA CATEGORIA
// ============================================

function CategoryPreview({
  form,
  isEditing,
}) {
  const config = getTypeConfig(form.tipo);

  const CategoryIcon = getCategoryIcon(
    form.nome
  );

  const TypeIcon = config.icon;

  return (
    <section
      className={
        `category-modal-preview ${config.tone}`
      }
      aria-label="Prévia da categoria"
    >
      {/* DECORAÇÃO */}

      <div
        className="category-modal-preview-decoration"
        aria-hidden="true"
      >
        <span />
        <span />

        <svg
          viewBox="0 0 280 180"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M130 180C130 90 210 20 280 20"
            stroke="currentColor"
            strokeWidth="1"
          />

          <path
            d="M160 180C160 110 225 50 280 50"
            stroke="currentColor"
            strokeWidth="1"
          />
        </svg>
      </div>

      {/* IDENTIDADE FINITY */}

      <header className="category-modal-preview-brand">
        <strong>finity.</strong>

        <span>ORGANIZE</span>
      </header>

      {/* IDENTIFICAÇÃO */}

      <div className="category-modal-preview-content">
        <div
          key={CategoryIcon.displayName || form.tipo}
          className="category-modal-preview-icon"
        >
          <CategoryIcon
            size={30}
            aria-hidden="true"
          />
        </div>

        <div className="category-modal-preview-identity">
          <h3>
            {form.nome.trim() ||
              "Sua nova categoria"}
          </h3>

          <span className="category-modal-preview-type">
            <TypeIcon size={15} />

            {config.previewLabel}
          </span>
        </div>
      </div>

      {/* DESCRIÇÃO */}

      <p className="category-modal-preview-description">
        {form.descricao.trim() ||
          "A descrição da categoria aparecerá aqui."}
      </p>

      {/* RODAPÉ */}

      <footer className="category-modal-preview-footer">
        <span className="category-modal-preview-live">
          <span aria-hidden="true" />

          Prévia em tempo real
        </span>

        <span>
          {isEditing
            ? form.ativo
              ? "Categoria ativa"
              : "Categoria inativa"
            : "Nova categoria"}
        </span>
      </footer>
    </section>
  );
}

// ============================================
// SEÇÃO DO FORMULÁRIO
// ============================================

function FormSection({
  number,
  title,
  description,
  children,
}) {
  return (
    <section className="category-modal-section">
      <header className="category-modal-section-heading">
        <span className="category-modal-section-number">
          {number}
        </span>

        <div>
          <h3>{title}</h3>

          <p>{description}</p>
        </div>
      </header>

      <div className="category-modal-section-content">
        {children}
      </div>
    </section>
  );
}

// ============================================
// ERRO INDIVIDUAL DO CAMPO
// ============================================

function FieldError({ id, message }) {
  if (!message) {
    return null;
  }

  return (
    <small
      id={id}
      className="category-modal-field-error"
      role="alert"
    >
      <AlertCircle size={14} />

      {message}
    </small>
  );
}

// ============================================
// OPÇÃO DE TIPO FINANCEIRO
// ============================================

function CategoryTypeOption({
  option,
  selected,
  disabled,
  onChange,
}) {
  const Icon = option.icon;

  return (
    <label
      className={[
        "category-modal-type-option",
        option.tone,
        selected ? "is-selected" : "",
        disabled ? "is-disabled" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <input
        type="radio"
        name="category-type"
        value={option.value}
        checked={selected}
        onChange={() =>
          onChange(option.value)
        }
        disabled={disabled}
        className="category-modal-type-radio"
      />

      <div className="category-modal-type-header">
        <div className="category-modal-type-icon">
          <Icon
            size={24}
            aria-hidden="true"
          />
        </div>

        <span
          className="category-modal-type-indicator"
          aria-hidden="true"
        >
          {selected ? (
            <CheckCircle2 size={19} />
          ) : (
            <Circle size={19} />
          )}
        </span>
      </div>

      <div className="category-modal-type-content">
        <strong>{option.label}</strong>

        <small>
          {option.description}
        </small>
      </div>
    </label>
  );
}

// ============================================
// SELETOR DO TIPO FINANCEIRO
// ============================================

function CategoryTypeSelector({
  value,
  loading,
  isEditing,
  error,
  onChange,
}) {
  return (
    <fieldset
      className="category-modal-type-fieldset"
      aria-describedby={
        error
          ? "category-type-error"
          : "category-type-hint"
      }
      aria-invalid={Boolean(error)}
    >
      <legend>
        Tipo financeiro <span>*</span>
      </legend>

      <div className="category-modal-type-options">
        {CATEGORY_TYPES.map((option) => (
          <CategoryTypeOption
            key={option.value}
            option={option}
            selected={value === option.value}
            disabled={loading || isEditing}
            onChange={onChange}
          />
        ))}
      </div>

      <div
        id="category-type-hint"
        className="category-modal-type-hint"
      >
        {isEditing ? (
          <LockKeyhole size={15} />
        ) : (
          <Info size={15} />
        )}

        <span>
          {isEditing
            ? "O tipo financeiro não pode ser alterado após o cadastro."
            : "Escolha como esta categoria será utilizada nas suas movimentações."}
        </span>
      </div>

      <FieldError
        id="category-type-error"
        message={error}
      />
    </fieldset>
  );
}

// ============================================
// CAMPO DE NOME
// ============================================

function CategoryNameField({
  value,
  loading,
  error,
  onChange,
}) {
  const CategoryIcon = getCategoryIcon(value);

  return (
    <div className="category-modal-field">
      <label htmlFor="category-name">
        Nome da categoria <span>*</span>
      </label>

      <div
        className={
          `category-modal-input-control ${
            error ? "has-error" : ""
          }`
        }
      >
        <CategoryIcon
          size={19}
          aria-hidden="true"
        />

        <input
          id="category-name"
          type="text"
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder="Ex.: Licenças de software"
          minLength={MIN_NAME_LENGTH}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          required
          disabled={loading}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error
              ? "category-name-error"
              : "category-name-hint"
          }
        />
      </div>

      <div className="category-modal-field-footer">
        <small id="category-name-hint">
          Utilize um nome claro e objetivo.
        </small>

        <small className="category-modal-character-count">
          {value.length}/{MAX_NAME_LENGTH}
        </small>
      </div>

      <FieldError
        id="category-name-error"
        message={error}
      />
    </div>
  );
}

// ============================================
// CAMPO DE DESCRIÇÃO
// ============================================

function CategoryDescriptionField({
  value,
  loading,
  error,
  onChange,
}) {
  return (
    <div className="category-modal-field">
      <label htmlFor="category-description">
        Descrição <small>(opcional)</small>
      </label>

      <textarea
        id="category-description"
        className={
          `category-modal-textarea ${
            error ? "has-error" : ""
          }`
        }
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        placeholder="Descreva a finalidade desta categoria..."
        rows={3}
        maxLength={MAX_DESCRIPTION_LENGTH}
        disabled={loading}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error
            ? "category-description-error"
            : "category-description-count"
        }
      />

      <div className="category-modal-field-footer">
        <small>
          Facilite a identificação pela equipe.
        </small>

        <small
          id="category-description-count"
          className="category-modal-character-count"
        >
          {value.length}/{MAX_DESCRIPTION_LENGTH}
        </small>
      </div>

      <FieldError
        id="category-description-error"
        message={error}
      />
    </div>
  );
}

// ============================================
// INFORMAÇÃO SOBRE ÍCONES INTELIGENTES
// ============================================

function CategoryIconNotice() {
  return (
    <div className="category-modal-icon-notice">
      <div className="category-modal-notice-icon">
        <Sparkles size={18} />
      </div>

      <div>
        <strong>Identificação inteligente</strong>

        <p>
          O ícone da categoria é definido
          automaticamente a partir do nome
          informado.
        </p>
      </div>
    </div>
  );
}

// ============================================
// STATUS DA CATEGORIA
// ============================================

function CategoryStatusField({
  active,
  loading,
  onChange,
}) {
  return (
    <div
      className={
        `category-modal-status-card ${
          active ? "is-active" : "is-inactive"
        }`
      }
    >
      <label className="finity-switch-field">
        <div>
          <strong>Categoria ativa</strong>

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
          disabled={loading}
        />

        <span
          className="finity-switch-track"
          aria-hidden="true"
        />
      </label>

      <div
        className="category-modal-status-feedback"
        role="status"
      >
        {active ? (
          <CheckCircle2 size={15} />
        ) : (
          <Info size={15} />
        )}

        <span>
          {active
            ? "Disponível para novas movimentações."
            : "Indisponível para novas movimentações."}
        </span>
      </div>
    </div>
  );
}

// ============================================
// MENSAGEM DE ERRO DA API
// ============================================

function FormError({ message }) {
  if (!message) {
    return null;
  }

  return (
    <div
      className="category-modal-error"
      role="alert"
    >
      <AlertCircle size={19} />

      <span>{message}</span>
    </div>
  );
}

// ============================================
// MODAL PRINCIPAL
// ============================================

export default function CategoryModal({
  open,
  category,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(category);

  const [form, setForm] =
    useState(INITIAL_FORM);

  const [fieldErrors, setFieldErrors] =
    useState({});

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const submitLock = useRef(false);

  const formRef = useRef(null);

  // ==========================================
  // INICIALIZAÇÃO DO FORMULÁRIO
  // ==========================================

  useEffect(() => {
    if (!open) {
      return;
    }

    setForm(getInitialForm(category));

    setFieldErrors({});
    setError("");
  }, [open, category]);

  // ==========================================
  // ALTERAÇÃO DOS CAMPOS
  // ==========================================

  function handleChange(field, value) {
    if (submitLock.current) {
      return;
    }

    if (field === "tipo" && isEditing) {
      return;
    }

    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setFieldErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };

      delete next[field];

      return next;
    });

    setError("");
  }

  // ==========================================
  // FECHAMENTO DO MODAL
  // ==========================================

  function handleClose() {
    if (loading || submitLock.current) {
      return;
    }

    setForm({ ...INITIAL_FORM });
    setFieldErrors({});
    setError("");

    onClose();
  }

  // ==========================================
  // FOCO NO PRIMEIRO CAMPO INVÁLIDO
  // ==========================================

  function focusInvalidField(errors) {
    const selectors = {
      tipo: 'input[name="category-type"]:not(:disabled)',
      nome: "#category-name",
      descricao: "#category-description",
    };

    const firstField = [
      "tipo",
      "nome",
      "descricao",
    ].find((field) => errors[field]);

    if (!firstField) {
      return;
    }

    const element = formRef.current?.querySelector(
      selectors[firstField]
    );

    element?.focus();
  }

  // ==========================================
  // SALVAR CATEGORIA
  // ==========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading || submitLock.current) {
      return;
    }

    const errors = validateForm(form);

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setError(
        "Confira os campos indicados antes de continuar."
      );

      focusInvalidField(errors);

      return;
    }

    submitLock.current = true;

    setLoading(true);
    setError("");

    try {
      const payload = {
        nome: form.nome.trim(),

        tipo: isEditing
          ? category.tipo
          : form.tipo,

        descricao:
          form.descricao.trim() || null,

        ativo: form.ativo,
      };

      await onSave(payload);

      setForm({ ...INITIAL_FORM });
      setFieldErrors({});

      onClose();
    } catch (err) {
      setError(
        err?.message ||
          "Não foi possível salvar a categoria."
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
          ? "Editar categoria"
          : "Nova categoria"
      }
      description={
        isEditing
          ? "Atualize as informações da sua categoria."
          : "Organize suas receitas e despesas."
      }
      onClose={handleClose}
      loading={loading}
      footer={
        <>
          <button
            type="button"
            className="finity-btn finity-btn-secondary"
            onClick={handleClose}
            disabled={loading}
          >
            Cancelar
          </button>

          <button
            type="submit"
            form={FORM_ID}
            className="finity-btn finity-btn-primary category-modal-submit"
            disabled={loading}
          >
            {loading ? (
              <LoaderCircle
                size={17}
                className="finity-spin"
              />
            ) : isEditing ? (
              <Check size={17} />
            ) : (
              <Plus size={17} />
            )}

            {loading
              ? "Salvando..."
              : isEditing
                ? "Salvar alterações"
                : "Criar categoria"}
          </button>
        </>
      }
    >
      <form
        ref={formRef}
        id={FORM_ID}
        className="category-modal-form"
        onSubmit={handleSubmit}
        noValidate
      >
        {/* PRÉVIA DINÂMICA */}

        <CategoryPreview
          form={form}
          isEditing={isEditing}
        />

        <FormError message={error} />

        {/* TIPO FINANCEIRO */}

        <FormSection
          number="01"
          title="Tipo financeiro"
          description="Defina a finalidade desta categoria."
        >
          <CategoryTypeSelector
            value={form.tipo}
            loading={loading}
            isEditing={isEditing}
            error={fieldErrors.tipo}
            onChange={(value) =>
              handleChange("tipo", value)
            }
          />
        </FormSection>

        {/* IDENTIFICAÇÃO */}

        <FormSection
          number="02"
          title="Identificação da categoria"
          description="Personalize as informações da categoria."
        >
          <CategoryNameField
            value={form.nome}
            loading={loading}
            error={fieldErrors.nome}
            onChange={(value) =>
              handleChange("nome", value)
            }
          />

          <CategoryDescriptionField
            value={form.descricao}
            loading={loading}
            error={fieldErrors.descricao}
            onChange={(value) =>
              handleChange("descricao", value)
            }
          />

          <CategoryIconNotice />
        </FormSection>

        {/* DISPONIBILIDADE */}

        {isEditing && (
          <FormSection
            number="03"
            title="Disponibilidade"
            description="Gerencie a utilização desta categoria."
          >
            <CategoryStatusField
              active={form.ativo}
              loading={loading}
              onChange={(value) =>
                handleChange("ativo", value)
              }
            />
          </FormSection>
        )}
      </form>
    </Modal>
  );
}
