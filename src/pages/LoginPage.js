import { useNavigate } from "react-router-dom";
import LoginForm from "../components/LoginForm";
import TypedText from "../components/TypedText";
import { signIn } from "../services/auth";
import "../styles/login.css";

export default function LoginPage() {
  const navigate = useNavigate();

  async function handleLogin(credentials) {
    await signIn(credentials);
    navigate("/");
  }

  return (
    <main className="login-page">
      <section className="login-intro">
        <h1>
          Tenha o controle das suas <TypedText />
        </h1>

        <p>
          Organize seus gastos, acompanhe seus pagamentos
          <br className="desktop-break" />
          e tenha uma visão mais clara do seu dinheiro.
        </p>
      </section>

      <div className="login-form-container">
        <LoginForm onLogin={handleLogin} />
      </div>
    </main>
  );
}
