
import { useEffect, useRef, useState } from "react";

import {
  AlertCircle,
  Check,
  CheckCircle2,
  Circle,
  LoaderCircle,
  Eye,
  EyeOff,
  UserRound,
  UserRoundPlus,
  UsersRound,
  ShieldCheck,
  LockKeyhole,
  Mail,
  Info,
} from "lucide-react";

import {
  ROLES,
  isAdmin,
  getRoleName,
} from "../../config/permissions";

import Modal from "../ui/Modal";
import Select from "../ui/Select";

import "../../styles/user-modal.css";

// ============================================
// CONSTANTES
// ============================================

const FORM_ID = "user-form";

const MIN_PASSWORD_LENGTH = 15;
const MAX_PASSWORD_LENGTH = 100;

const INITIAL_FORM = {
  nome: "",
  email: "",
  idPerfil: String(ROLES.OPERATIONAL),
  senha: "",
  confirmarSenha: "",
  ativo: true,
};

const COMMON_PASSWORDS = new Set([
  "12345678",
  "123456789",
  "1234567890",
  "123456789012345",
  "1234567890123456",
  "password",
  "password123",
  "senha123",
  "administrador",
  "administrator",
  "qwerty123456789",
  "finity123456789",
]);

const PASSWORD_LEVELS = [
  { label: "Não preenchida", tone: "empty" },
  { label: "Fraca", tone: "weak" },
  { label: "Insuficiente", tone: "medium" },
  { label: "Adequada", tone: "good" },
  { label: "Forte", tone: "strong" },
];

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function getInitials(name) {
  const parts = String(name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!parts.length) {
    return "";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return (
    parts[0].charAt(0) +
    parts[parts.length - 1].charAt(0)
  ).toUpperCase();
}

function getPasswordLength(password) {
  return Array.from(password).length;
}

function isCommonPassword(password) {
  const normalized = password
    .trim()
    .toLowerCase();

  return (
    COMMON_PASSWORDS.has(normalized) ||
    /^(.)\1+$/u.test(normalized) ||
    /^(1234567890|0123456789)+$/.test(normalized) ||
    /^(password|senha|admin|finity|qwerty)[\d!@#$%]*$/.test(
      normalized
    )
  );
}

// ============================================
// ANÁLISE DA SENHA
// ============================================

function analyzePassword(password) {
  const length = getPasswordLength(password);

  const hasMinimumLength =
    length >= MIN_PASSWORD_LENGTH;

  const hasValidLength =
    length <= MAX_PASSWORD_LENGTH;

  const hasContent =
    password.trim().length > 0;

  const isPredictable =
    isCommonPassword(password);

  const recommendations = [
    {
      id: "uppercase",
      label: "Uma letra maiúscula",
      valid: /\p{Lu}/u.test(password),
    },
    {
      id: "lowercase",
      label: "Uma letra minúscula",
      valid: /\p{Ll}/u.test(password),
    },
    {
      id: "number",
      label: "Um número",
      valid: /\p{N}/u.test(password),
    },
    {
      id: "special",
      label: "Um caractere especial",
      valid: /[\p{P}\p{S}]/u.test(password),
    },
  ];

  const variety = recommendations.filter(
    (item) => item.valid
  ).length;

  const requirements = [
    {
      id: "length",
      label: `Pelo menos ${MIN_PASSWORD_LENGTH} caracteres`,
      valid: hasMinimumLength,
    },
    {
      id: "predictability",
      label: "Não ser uma senha comum ou repetitiva",
      valid: hasContent && !isPredictable,
    },
  ];

  const valid =
    hasContent &&
    hasMinimumLength &&
    hasValidLength &&
    !isPredictable;

  let score = 0;

  if (password.length > 0) {
    if (!hasContent || isPredictable || !hasValidLength) {
      score = 1;
    } else if (!hasMinimumLength) {
      score = length >= 8 ? 2 : 1;
    } else if (length >= 20 || variety >= 3) {
      score = 4;
    } else {
      score = 3;
    }
  }

  return {
    length,
    valid,
    score,
    requirements,
    recommendations,
    ...PASSWORD_LEVELS[score],
  };
}

// ============================================
// VALIDAÇÃO DO FORMULÁRIO
// ============================================

function validateForm(form, isEditing, profiles) {
  const nome = form.nome.trim();
  const email = form.email.trim();

  if (!nome) {
    return "Informe o nome completo do usuário.";
  }

  if (nome.length > 150) {
    return "O nome deve possuir até 150 caracteres.";
  }

  if (!email) {
    return "Informe o e-mail do usuário.";
  }

  if (
    email.length > 320 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return "Informe um e-mail válido.";
  }

  const profileId = Number(form.idPerfil);

  if (
    ![
      ROLES.ADMIN,
      ROLES.OPERATIONAL,
    ].includes(profileId)
  ) {
    return "Selecione um perfil de acesso válido.";
  }

  const selectedProfile = profiles.find(
    (profile) =>
      Number(profile.id) === profileId
  );

  if (!selectedProfile || !selectedProfile.ativo) {
    return "Selecione um perfil de acesso ativo.";
  }

  if (!isEditing) {
    const password = analyzePassword(form.senha);

    if (!form.senha.trim()) {
      return "Informe a senha inicial do usuário.";
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      return `A senha deve possuir pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
    }

    if (password.length > MAX_PASSWORD_LENGTH) {
      return `A senha deve possuir até ${MAX_PASSWORD_LENGTH} caracteres.`;
    }

    if (!password.valid) {
      return "Escolha uma senha menos previsível e mais segura.";
    }

    if (form.senha !== form.confirmarSenha) {
      return "As senhas informadas não coincidem.";
    }
  }

  return "";
}

// ============================================
// PRÉVIA DO USUÁRIO
// ============================================

function UserPreview({
  form,
  profiles,
  isEditing,
  isCurrentUser,
}) {
  const initials = getInitials(form.nome);

  const profile = profiles.find(
    (item) =>
      Number(item.id) === Number(form.idPerfil)
  );

  const ProfileIcon = isAdmin(form.idPerfil)
  ? ShieldCheck
  : UserRound;

  return (
    <div className="user-modal-preview">
      <div
        className="user-modal-preview-decoration"
        aria-hidden="true"
      >
        <span />
        <span />
      </div>

      <div className="user-modal-preview-brand">
        <strong>finity.</strong>

        <span>TEAM</span>
      </div>

      <div className="user-modal-preview-content">
        <div className="user-modal-preview-avatar">
          {initials ? (
            <span>{initials}</span>
          ) : (
            <UserRound size={28} />
          )}
        </div>

        <div className="user-modal-preview-info">
          <div className="user-modal-preview-name">
            <strong>
              {form.nome.trim() || "Novo membro"}
            </strong>

            {isCurrentUser && (
              <span className="user-modal-preview-current">
                Você
              </span>
            )}
          </div>

          <span>
            {form.email.trim() ||
              "Informações do usuário"}
          </span>

          <div className="user-modal-preview-role">
            <ProfileIcon size={14} />

            {profile
              ? getRoleName(profile.id)
              : "Perfil não definido"}
          </div>
        </div>

        <UsersRound
          size={26}
          className="user-modal-preview-icon"
          aria-hidden="true"
        />
      </div>

      <footer className="user-modal-preview-footer">
        <span className="user-modal-preview-live">
          <span />

          Prévia em tempo real
        </span>

        <span>
          {isEditing
            ? form.ativo
              ? "Usuário ativo"
              : "Usuário inativo"
            : "Novo cadastro"}
        </span>
      </footer>
    </div>
  );
}

// ============================================
// CABEÇALHO DAS SEÇÕES
// ============================================

function FormSection({
  number,
  title,
  description,
  children,
}) {
  return (
    <section className="user-modal-section">
      <header className="user-modal-section-heading">
        <span className="user-modal-section-number">
          {number}
        </span>

        <div>
          <h3>{title}</h3>

          <p>{description}</p>
        </div>
      </header>

      <div className="user-modal-section-content">
        {children}
      </div>
    </section>
  );
}

// ============================================
// CAMPO DE TEXTO
// ============================================

function TextField({
  id,
  label,
  icon: Icon,
  type = "text",
  value,
  onChange,
  placeholder,
  maxLength,
  disabled,
}) {
  return (
    <div className="user-modal-field">
      <label htmlFor={id}>
        {label} <span>*</span>
      </label>

      <div className="user-modal-input-control">
        <Icon size={18} aria-hidden="true" />

        <input
          id={id}
          type={type}
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete="off"
          disabled={disabled}
          required
        />
      </div>
    </div>
  );
}

// ============================================
// CAMPO DE SENHA
// ============================================

function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
  disabled,
  invalid = false,
  describedBy,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="user-modal-field">
      <label htmlFor={id}>
        {label} <span>*</span>
      </label>

      <div
        className={
          `user-modal-input-control user-modal-password-control ${
            invalid ? "has-error" : ""
          }`
        }
      >
        <LockKeyhole
          size={18}
          aria-hidden="true"
        />

        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder={placeholder}
          autoComplete="new-password"
          disabled={disabled}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          required
        />

        <button
          type="button"
          className="user-modal-password-toggle"
          onClick={() =>
            setVisible((current) => !current)
          }
          disabled={disabled}
          aria-label={
            visible
              ? "Ocultar senha"
              : "Mostrar senha"
          }
          aria-pressed={visible}
        >
          {visible ? (
            <EyeOff size={18} />
          ) : (
            <Eye size={18} />
          )}
        </button>
      </div>
    </div>
  );
}

// ============================================
// REGRA DE SEGURANÇA
// ============================================

function PasswordRule({ rule }) {
  const Icon = rule.valid
    ? CheckCircle2
    : Circle;

  return (
    <li
      className={
        `user-modal-password-rule ${
          rule.valid ? "is-valid" : ""
        }`
      }
    >
      <Icon size={15} aria-hidden="true" />

      <span>{rule.label}</span>

      <span className="user-modal-sr-only">
        {rule.valid ? "Atendido" : "Não atendido"}
      </span>
    </li>
  );
}

// ============================================
// INDICADOR DE SEGURANÇA
// ============================================

function PasswordStrength({ analysis }) {
  return (
    <div
      id="user-password-strength"
      className={
        `user-modal-password-strength ${analysis.tone}`
      }
    >
      <div className="user-modal-strength-heading">
        <span>Segurança da senha</span>

        <strong role="status">
          {analysis.label}
        </strong>
      </div>

      <div
        className="user-modal-strength-bars"
        aria-hidden="true"
      >
        {[1, 2, 3, 4].map((level) => (
          <span
            key={level}
            className={
              level <= analysis.score
                ? "is-filled"
                : ""
            }
          />
        ))}
      </div>

      <div className="user-modal-password-rules">
        <h4>Requisitos obrigatórios</h4>

        <ul>
          {analysis.requirements.map((rule) => (
            <PasswordRule
              key={rule.id}
              rule={rule}
            />
          ))}
        </ul>

        <div className="user-modal-rules-divider" />

        <h4>Recomendações adicionais</h4>

        <ul className="user-modal-recommendations">
          {analysis.recommendations.map((rule) => (
            <PasswordRule
              key={rule.id}
              rule={rule}
            />
          ))}
        </ul>
      </div>

      <div className="user-modal-password-length">
        <span>
          Prefira senhas longas e exclusivas.
        </span>

        <span>
          {analysis.length}/{MAX_PASSWORD_LENGTH}
        </span>
      </div>
    </div>
  );
}

// ============================================
// CONFIRMAÇÃO DE SENHA
// ============================================

function PasswordConfirmation({
  password,
  confirmation,
}) {
  if (!confirmation) {
    return null;
  }

  const matches = password === confirmation;

  const Icon = matches
    ? CheckCircle2
    : AlertCircle;

  return (
    <div
      id="user-password-confirmation"
      className={
        `user-modal-password-confirmation ${
          matches ? "success" : "error"
        }`
      }
      role="status"
    >
      <Icon size={15} />

      <span>
        {matches
          ? "As senhas coincidem."
          : "As senhas não coincidem."}
      </span>
    </div>
  );
}

// ============================================
// CAMPOS DE SEGURANÇA
// ============================================

function PasswordFields({
  form,
  loading,
  onChange,
}) {
  const analysis = analyzePassword(form.senha);

  const hasMismatch =
    form.confirmarSenha.length > 0 &&
    form.senha !== form.confirmarSenha;

  return (
    <div className="user-modal-password-fields">
      <PasswordField
        id="user-password"
        label="Senha inicial"
        value={form.senha}
        onChange={(value) =>
          onChange("senha", value)
        }
        placeholder="Crie uma senha segura"
        disabled={loading}
        invalid={
          analysis.length > MAX_PASSWORD_LENGTH
        }
        describedBy="user-password-strength"
      />

      <PasswordStrength analysis={analysis} />

      <PasswordField
        id="user-confirm-password"
        label="Confirmar senha"
        value={form.confirmarSenha}
        onChange={(value) =>
          onChange("confirmarSenha", value)
        }
        placeholder="Digite a senha novamente"
        disabled={loading}
        invalid={hasMismatch}
        describedBy={
          form.confirmarSenha
            ? "user-password-confirmation"
            : undefined
        }
      />

      <PasswordConfirmation
        password={form.senha}
        confirmation={form.confirmarSenha}
      />

      <div className="user-modal-security-notice">
        <Info size={18} />

        <p>
          Utilize uma senha exclusiva para o Finity.
          Evite nomes, datas de nascimento e
          sequências fáceis de adivinhar.
        </p>
      </div>
    </div>
  );
}

// ============================================
// PERFIL DE ACESSO
// ============================================

function ProfileField({
  value,
  profiles,
  loading,
  isCurrentUser,
  onChange,
}) {
  const options = profiles.map((profile) => ({
    value: String(profile.id),
    label: profile.ativo
      ? profile.nome
      : `${profile.nome} (Inativo)`,
    disabled: !profile.ativo,
  }));

  return (
    <div className="user-modal-profile-field">
      <Select
        label="Perfil de acesso"
        value={value}
        options={options}
        onChange={onChange}
        placeholder="Selecione um perfil"
        disabled={
          loading ||
          isCurrentUser ||
          options.length === 0
        }
        required
        className="user-modal-profile-select"
      />

      {isCurrentUser && (
        <div className="user-modal-field-notice">
          <ShieldCheck size={15} />

          <span>
            Você não pode alterar seu próprio
            perfil de acesso.
          </span>
        </div>
      )}

      {options.length === 0 && (
        <div className="user-modal-field-notice">
          <AlertCircle size={15} />

          <span>
            Nenhum perfil de acesso disponível.
          </span>
        </div>
      )}
    </div>
  );
}

// ============================================
// STATUS DO USUÁRIO
// ============================================

function UserStatusField({
  active,
  loading,
  isCurrentUser,
  onChange,
}) {
  return (
    <div className="user-modal-status-card">
      <label className="finity-switch-field">
        <div>
          <strong>Usuário ativo</strong>

          <small>
            {isCurrentUser
              ? "Você não pode inativar sua própria conta."
              : "Permitir que este usuário acesse o sistema."}
          </small>
        </div>

        <input
          type="checkbox"
          role="switch"
          checked={active}
          onChange={(event) =>
            onChange(event.target.checked)
          }
          disabled={loading || isCurrentUser}
        />

        <span
          className="finity-switch-track"
          aria-hidden="true"
        />
      </label>
    </div>
  );
}

// ============================================
// MENSAGEM DE ERRO
// ============================================

function FormError({ message }) {
  if (!message) {
    return null;
  }

  return (
    <div
      className="user-modal-error"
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

export default function UserModal({
  open,
  user,
  profiles = [],
  currentUserId,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(user);

  const isCurrentUser =
    isEditing &&
    currentUserId != null &&
    Number(user.id) === Number(currentUserId);

  const [form, setForm] =
    useState(INITIAL_FORM);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const submitLock = useRef(false);

  const availableProfiles = profiles
    .filter((profile) =>
      [
        ROLES.ADMIN,
        ROLES.OPERATIONAL,
      ].includes(Number(profile.id))
    )
    .filter(
      (profile) =>
        profile.ativo === true ||
        (
          isEditing &&
          Number(profile.id) === Number(user.idPerfil)
        )
    )
    .map((profile) => ({
      ...profile,
      nome: getRoleName(profile.id),
    }))
    .sort(
      (a, b) => Number(a.id) - Number(b.id)
    );

  // ==========================================
  // INICIALIZAÇÃO
  // ==========================================

  useEffect(() => {
    if (!open) {
      return;
    }

    setForm({
      nome: user?.nome ?? "",
      email: user?.email ?? "",

      idPerfil: String(
        user?.idPerfil ?? ROLES.OPERATIONAL
      ),

      senha: "",
      confirmarSenha: "",
      ativo: user?.ativo ?? true,
    });

    setError("");
  }, [open, user]);

  // ==========================================
  // ALTERAÇÃO DOS CAMPOS
  // ==========================================

  function handleChange(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    setError("");
  }

  // ==========================================
  // FECHAMENTO
  // ==========================================

  function handleClose() {
    if (loading || submitLock.current) {
      return;
    }

    setForm(INITIAL_FORM);
    setError("");

    onClose();
  }

  // ==========================================
  // SALVAR USUÁRIO
  // ==========================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading || submitLock.current) {
      return;
    }

    const validationError = validateForm(
      form,
      isEditing,
      profiles
    );

    if (validationError) {
      setError(validationError);
      return;
    }

    submitLock.current = true;

    setLoading(true);
    setError("");

    try {
      const payload = {
        nome: form.nome.trim(),
        email: form.email.trim().toLowerCase(),
        idPerfil: Number(form.idPerfil),
      };

      if (isEditing) {
        payload.ativo = isCurrentUser
          ? user.ativo
          : form.ativo;

        if (isCurrentUser) {
          payload.idPerfil = Number(user.idPerfil);
        }
      } else {
        payload.senha = form.senha;
      }

      await onSave(payload);

      setForm(INITIAL_FORM);

      onClose();
    } catch (err) {
      setError(
        err?.message ||
          "Não foi possível salvar o usuário."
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
          ? "Editar usuário"
          : "Novo usuário"
      }
      description={
        isEditing
          ? "Atualize as informações e os acessos deste membro."
          : "Adicione um novo membro à sua equipe."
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
            className="finity-btn finity-btn-primary user-modal-submit"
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
              <UserRoundPlus size={17} />
            )}

            {loading
              ? "Salvando..."
              : isEditing
                ? "Salvar alterações"
                : "Cadastrar usuário"}
          </button>
        </>
      }
    >
      <form
        id={FORM_ID}
        className="user-modal-form"
        onSubmit={handleSubmit}
        noValidate
      >
        <UserPreview
          form={form}
          profiles={profiles}
          isEditing={isEditing}
          isCurrentUser={isCurrentUser}
        />

        <FormError message={error} />

        {/* INFORMAÇÕES PESSOAIS */}

        <FormSection
          number="01"
          title="Informações pessoais"
          description="Identifique o membro da equipe."
        >
          <TextField
            id="user-name"
            label="Nome completo"
            icon={UserRound}
            value={form.nome}
            onChange={(value) =>
              handleChange("nome", value)
            }
            placeholder="Digite o nome completo"
            maxLength={150}
            disabled={loading}
          />

          <TextField
            id="user-email"
            label="E-mail"
            icon={Mail}
            type="email"
            value={form.email}
            onChange={(value) =>
              handleChange("email", value)
            }
            placeholder="usuario@empresa.com.br"
            maxLength={320}
            disabled={loading}
          />
        </FormSection>

        {/* ACESSO E SEGURANÇA */}

        <FormSection
          number="02"
          title="Acesso e segurança"
          description="Defina as permissões de acesso ao sistema."
        >
          <ProfileField
            value={form.idPerfil}
            profiles={availableProfiles}
            loading={loading}
            isCurrentUser={isCurrentUser}
            onChange={(value) =>
              handleChange("idPerfil", value)
            }
          />

          {open && !isEditing && (
            <PasswordFields
              form={form}
              loading={loading}
              onChange={handleChange}
            />
          )}

          {isEditing && (
            <UserStatusField
              active={form.ativo}
              loading={loading}
              isCurrentUser={isCurrentUser}
              onChange={(value) =>
                handleChange("ativo", value)
              }
            />
          )}
        </FormSection>
      </form>
    </Modal>
  );
}
