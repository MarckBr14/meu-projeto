import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

function LoginForm({ onLogin }) {
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await onLogin({ email: form.get("email"), senha: form.get("senha") });
    } catch (requestError) {
      setError(requestError.message || "Não foi possível entrar. Confira seus dados e tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="login-card">
      <header className="login-header">
        <h2>Bem-vindo ao Finity</h2>
        <p>Acesse sua conta para continuar.</p>
      </header>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="senha">Senha</label>

          <div className="password-field">
            <input
              id="senha"
              name="senha"
              type={mostrarSenha ? "text" : "password"}
              autoComplete="current-password"
              required
            />

            <button
              className="toggle-password"
              type="button"
              onClick={() => setMostrarSenha((visivel) => !visivel)}
              aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
            >
              {mostrarSenha ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </div>

        <div className="forgot-password">
          <a href="#recuperar-senha">Esqueceu sua senha?</a>
        </div>

        {error && <p className="login-error" role="alert">{error}</p>}

        <button className="login-button" type="submit" disabled={loading}>
          {loading ? "Entrando…" : "Entrar"}
        </button>
      </form>

      <footer className="login-footer">
        <p>Ainda não possui uma conta?</p>
        <a href="#cadastro">Entre em contato</a>
      </footer>
    </section>
  );
}

export default LoginForm;



