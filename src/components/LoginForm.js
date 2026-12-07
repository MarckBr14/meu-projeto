
import { useRef, useState } from "react";

import {
  Mail,
  Lock,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import PasswordSupportModal from "./ui/PasswordSupportModal";

// ============================================
// MENSAGEM PADRÃO DE ERRO
// ============================================

const DEFAULT_ERROR_MESSAGE =
  "Não foi possível entrar. Confira seus dados e tente novamente.";

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function LoginForm({ onLogin }) {
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [passwordSupportOpen, setPasswordSupportOpen] =
    useState(false);

  const submitLock = useRef(false);

  // ============================================
  // AUTENTICAÇÃO
  // ============================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitLock.current) {
      return;
    }

    const form = new FormData(event.currentTarget);

    const email = String(form.get("email") ?? "").trim();
    const senha = String(form.get("senha") ?? "");

    if (!email || !senha) {
      setError("Preencha seu e-mail e sua senha.");
      return;
    }

    submitLock.current = true;

    setLoading(true);
    setError("");

    try {
      await onLogin({
        email,
        senha,
      });
    } catch (requestError) {
      setError(
        requestError?.message || DEFAULT_ERROR_MESSAGE
      );
    } finally {
      submitLock.current = false;
      setLoading(false);
    }
  }

  // ============================================
  // CONTROLE DE VISIBILIDADE DA SENHA
  // ============================================

  function togglePasswordVisibility() {
    setMostrarSenha((visivel) => !visivel);
  }

  function clearError() {
    if (error) {
      setError("");
    }
  }

  // ============================================
  // FINITY SECURITY
  // ============================================

  function openPasswordSupport() {
    if (submitLock.current) {
      return;
    }

    setMostrarSenha(false);
    setPasswordSupportOpen(true);
  }

  function closePasswordSupport() {
    setPasswordSupportOpen(false);
  }

  // ============================================
  // INTERFACE
  // ============================================

  return (
    <>
      <section
        className="login-card"
        aria-labelledby="login-title"
      >
        {/* CABEÇALHO */}

        <header className="login-header">
          <div
            className="login-header-icon"
            aria-hidden="true"
          >
            <LockKeyhole
              size={25}
              strokeWidth={1.8}
            />
          </div>

          <h2 id="login-title">
            Bem-vindo ao Finity
          </h2>

          <p>
            Acesse sua conta para continuar.
          </p>
        </header>

        {/* FORMULÁRIO */}

        <form
          className="login-form"
          onSubmit={handleSubmit}
          aria-busy={loading}
          aria-describedby={
            error ? "login-error-message" : undefined
          }
        >
          {/* E-MAIL */}

          <div className="form-group">
            <label htmlFor="email">
              E-mail
            </label>

            <div className="login-input-wrapper">
              <Mail
                className="login-input-icon"
                size={18}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              <input
                id="email"
                name="email"
                type="email"
                placeholder="Digite seu e-mail"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                disabled={loading}
                onChange={clearError}
                required
              />
            </div>
          </div>

          {/* SENHA */}

          <div className="form-group">
            <label htmlFor="senha">
              Senha
            </label>

            <div className="login-input-wrapper password-field">
              <Lock
                className="login-input-icon"
                size={18}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              <input
                id="senha"
                name="senha"
                type={mostrarSenha ? "text" : "password"}
                placeholder="Digite sua senha"
                autoComplete="current-password"
                disabled={loading}
                onChange={clearError}
                required
              />

              <button
                className="toggle-password"
                type="button"
                onClick={togglePasswordVisibility}
                disabled={loading}
                aria-label={
                  mostrarSenha
                    ? "Ocultar senha"
                    : "Mostrar senha"
                }
                aria-controls="senha"
              >
                {mostrarSenha ? (
                  <EyeOff
                    size={18}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                ) : (
                  <Eye
                    size={18}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            {/* RECUPERAÇÃO DE ACESSO */}

            <div className="login-password-support">
              <button
                type="button"
                className="login-forgot-password"
                onClick={openPasswordSupport}
                disabled={loading}
                aria-haspopup="dialog"
              >
                Esqueci minha senha
              </button>
            </div>
          </div>

          {/* MENSAGEM DE ERRO */}

          {error && (
            <div
              id="login-error-message"
              className="login-error"
              role="alert"
            >
              <AlertCircle
                size={18}
                strokeWidth={1.8}
                aria-hidden="true"
              />

              <span>{error}</span>
            </div>
          )}

          {/* BOTÃO DE AUTENTICAÇÃO */}

          <button
            className="login-button"
            type="submit"
            disabled={loading}
          >
            {loading ? (
              <>
                <LoaderCircle
                  className="login-button-spinner"
                  size={19}
                  aria-hidden="true"
                />

                <span>Entrando...</span>
              </>
            ) : (
              <>
                <span>Entrar na plataforma</span>

                <ArrowRight
                  size={18}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </>
            )}
          </button>
        </form>

        {/* RODAPÉ */}

        <footer className="login-footer">
          <p>Ainda não possui uma conta?</p>

          <span className="login-contact-text">
            Solicite acesso ao seu administrador.
          </span>
        </footer>
      </section>

      {/* FINITY SECURITY */}

      <PasswordSupportModal
        open={passwordSupportOpen}
        mode="recovery"
        onClose={closePasswordSupport}
      />
    </>
  );
}
