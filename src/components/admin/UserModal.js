
import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  LoaderCircle,
  Eye,
  EyeOff,
} from "lucide-react";

import Modal from "../ui/Modal";

// ============================================
// CONSTANTES
// ============================================

const FORM_ID = "user-form";

const INITIAL_FORM = {
  nome: "",
  email: "",
  idPerfil: "",
  senha: "",
  confirmarSenha: "",
  ativo: true,
};

// ============================================
// VALIDAÇÃO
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

  if (!Number.isInteger(profileId) || profileId <= 0) {
    return "Selecione um perfil de acesso.";
  }

  const selectedProfile = profiles.find(
    (profile) => Number(profile.id) === profileId
  );

  if (!selectedProfile || !selectedProfile.ativo) {
    return "Selecione um perfil de acesso ativo.";
  }

  if (!isEditing) {
    if (!form.senha.trim() || form.senha.length < 8) {
      return "A senha deve possuir pelo menos 8 caracteres.";
    }

    if (form.senha.length > 100) {
      return "A senha deve possuir até 100 caracteres.";
    }

    if (form.senha !== form.confirmarSenha) {
      return "As senhas informadas não coincidem.";
    }
  }

  return "";
}

// ============================================
// COMPONENTE DE SENHA
// ============================================

function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
  disabled,
  showHint = false,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="finity-field">
      <label htmlFor={id}>
        {label} <span>*</span>
      </label>

      <div className="finity-password-field">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder={placeholder}
          autoComplete="new-password"
          minLength={8}
          maxLength={100}
          disabled={disabled}
          required
        />

        <button
          type="button"
          className="finity-password-toggle"
          onClick={() => setVisible((current) => !current)}
          disabled={disabled}
          aria-label={
            visible ? "Ocultar senha" : "Mostrar senha"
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

      {showHint && (
        <small className="finity-field-hint">
          A senha deve possuir pelo menos 8 caracteres.
        </small>
      )}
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

  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const availableProfiles = profiles.filter(
    (profile) =>
      profile.ativo ||
      (
        isEditing &&
        Number(profile.id) === Number(user.idPerfil)
      )
  );

  useEffect(() => {
    if (!open) return;

    setForm({
      nome: user?.nome ?? "",
      email: user?.email ?? "",
      idPerfil: String(user?.idPerfil ?? ""),
      senha: "",
      confirmarSenha: "",
      ativo: user?.ativo ?? true,
    });

    setError("");
  }, [open, user]);

  function handleChange(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function handleClose() {
    if (loading) return;

    setForm(INITIAL_FORM);
    setError("");
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    const validationError = validateForm(
      form,
      isEditing,
      profiles
    );

    if (validationError) {
      setError(validationError);
      return;
    }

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
        err.message ||
          "Não foi possível salvar o usuário."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      title={
        isEditing ? "Editar usuário" : "Novo usuário"
      }
      description={
        isEditing
          ? "Atualize os dados e as permissões do usuário."
          : "Cadastre um usuário e defina seu perfil de acesso ao Finity."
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
            className="finity-btn finity-btn-primary"
            disabled={loading}
          >
            {loading ? (
              <LoaderCircle
                size={16}
                className="finity-spin"
              />
            ) : (
              <Check size={16} />
            )}

            {loading
              ? "Salvando..."
              : isEditing
                ? "Salvar alterações"
                : "Criar usuário"}
          </button>
        </>
      }
    >
      <form
        id={FORM_ID}
        className="finity-form"
        onSubmit={handleSubmit}
      >
        {error && (
          <div
            className="finity-form-error"
            role="alert"
          >
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Nome */}

        <div className="finity-field">
          <label htmlFor="user-name">
            Nome completo <span>*</span>
          </label>

          <input
            id="user-name"
            type="text"
            placeholder="Digite o nome completo"
            value={form.nome}
            onChange={(event) =>
              handleChange("nome", event.target.value)
            }
            autoComplete="off"
            maxLength={150}
            disabled={loading}
            required
          />
        </div>

        {/* E-mail */}

        <div className="finity-field">
          <label htmlFor="user-email">
            E-mail <span>*</span>
          </label>

          <input
            id="user-email"
            type="email"
            placeholder="usuario@empresa.com.br"
            value={form.email}
            onChange={(event) =>
              handleChange("email", event.target.value)
            }
            autoComplete="off"
            maxLength={320}
            disabled={loading}
            required
          />
        </div>

        {/* Perfil de acesso */}

        <div className="finity-field">
          <label htmlFor="user-profile">
            Perfil de acesso <span>*</span>
          </label>

          <select
            id="user-profile"
            value={form.idPerfil}
            onChange={(event) =>
              handleChange(
                "idPerfil",
                event.target.value
              )
            }
            disabled={loading || isCurrentUser}
            required
          >
            <option value="">
              Selecione um perfil
            </option>

            {availableProfiles.map((profile) => (
              <option
                key={profile.id}
                value={String(profile.id)}
                disabled={!profile.ativo}
              >
                {profile.nome}
                {!profile.ativo ? " (Inativo)" : ""}
              </option>
            ))}
          </select>

          {isCurrentUser && (
            <small className="finity-field-hint">
              Você não pode alterar seu próprio perfil
              de acesso por este formulário.
            </small>
          )}

          {availableProfiles.length === 0 && (
            <small className="finity-field-hint">
              Nenhum perfil de acesso disponível.
            </small>
          )}
        </div>

        {/* Senhas: somente no cadastro */}

        {open && !isEditing && (
          <>
            <PasswordField
              id="user-password"
              label="Senha inicial"
              value={form.senha}
              onChange={(value) =>
                handleChange("senha", value)
              }
              placeholder="Digite uma senha"
              disabled={loading}
              showHint
            />

            <PasswordField
              id="user-confirm-password"
              label="Confirmar senha"
              value={form.confirmarSenha}
              onChange={(value) =>
                handleChange("confirmarSenha", value)
              }
              placeholder="Digite a senha novamente"
              disabled={loading}
            />
          </>
        )}

        {/* Status: somente na edição */}

        {isEditing && (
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
              checked={form.ativo}
              onChange={(event) =>
                handleChange(
                  "ativo",
                  event.target.checked
                )
              }
              disabled={loading || isCurrentUser}
            />

            <span
              className="finity-switch-track"
              aria-hidden="true"
            />
          </label>
        )}
      </form>
    </Modal>
  );
}
