import { useNavigate } from "react-router-dom";

import {
  ArrowUpRight,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";

import LoginForm from "../components/LoginForm";
import TypedText from "../components/TypedText";
import BrandLogo from "../components/ui/BrandLogo";

import { signIn } from "../services/auth";

import "../styles/login.css";

// ============================================
// BACKGROUND AURORA
// ============================================

function AuroraBackground() {
  return (
    <div
      className="login-aurora"
      aria-hidden="true"
    >
      <div className="aurora-orb aurora-orb-purple" />
      <div className="aurora-orb aurora-orb-lilac" />
      <div className="aurora-orb aurora-orb-blue" />
    </div>
  );
}

// ============================================
// GRÁFICO DECORATIVO
// ============================================

function FinancialChart() {
  return (
    <svg
      className="login-financial-chart"
      viewBox="0 0 320 120"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="login-chart-gradient"
          x1="0"
          y1="0"
          x2="0"
          y2="120"
          gradientUnits="userSpaceOnUse"
        >
          <stop
            offset="0%"
            stopColor="#B4A0FF"
            stopOpacity="0.45"
          />

          <stop
            offset="100%"
            stopColor="#B4A0FF"
            stopOpacity="0"
          />
        </linearGradient>
      </defs>

      {/* Linhas horizontais */}

      {[25, 55, 85, 115].map((position) => (
        <line
          key={position}
          x1="0"
          y1={position}
          x2="320"
          y2={position}
          stroke="currentColor"
          strokeOpacity="0.12"
          strokeDasharray="4 5"
        />
      ))}

      {/* Preenchimento do gráfico */}

      <path
        className="login-chart-area"
        d="
          M 0 100
          C 20 100, 30 75, 55 82
          S 90 95, 110 65
          S 145 80, 165 50
          S 200 70, 220 35
          S 255 55, 275 25
          S 300 30, 320 8
          L 320 120
          L 0 120
          Z
        "
        fill="url(#login-chart-gradient)"
      />

      {/* Linha principal */}

      <path
        className="login-chart-line"
        d="
          M 0 100
          C 20 100, 30 75, 55 82
          S 90 95, 110 65
          S 145 80, 165 50
          S 200 70, 220 35
          S 255 55, 275 25
          S 300 30, 320 8
        "
        stroke="#D6C4FF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="1"
      />

      <circle
        className="login-chart-point"
        cx="317"
        cy="10"
        r="3"
        fill="#FFFFFF"
      />
    </svg>
  );
}

// ============================================
// CARD FINANCEIRO AUXILIAR
// ============================================

function FinancialFeature({
  icon: Icon,
  title,
  description,
  variant,
}) {
  return (
    <div
      className={`login-feature-card login-feature-${variant}`}
    >
      <div className="login-feature-icon">
        <Icon
          size={20}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>

      <div className="login-feature-content">
        <span>{title}</span>
        <strong>{description}</strong>
      </div>
    </div>
  );
}

// ============================================
// COMPOSIÇÃO FINANCEIRA
// ============================================

function FinancialPreview() {
  return (
    <div
      className="login-financial-preview"
      aria-hidden="true"
    >
      <div className="login-preview-card">
        <div className="login-preview-header">
          <div>
            <span>Sua gestão, mais inteligente</span>
            <h2>Visão financeira</h2>
          </div>

          <div className="login-preview-icon">
            <TrendingUp
              size={21}
              strokeWidth={1.8}
            />
          </div>
        </div>

        <FinancialChart />
      </div>

      <FinancialFeature
        icon={ArrowUpRight}
        title="Receitas"
        description="Acompanhe entradas"
        variant="income"
      />

      <FinancialFeature
        icon={CheckCircle2}
        title="Pagamentos"
        description="Controle suas contas"
        variant="payment"
      />
    </div>
  );
}

// ============================================
// APRESENTAÇÃO INSTITUCIONAL
// ============================================

function LoginIntro() {
  return (
    <section className="login-intro">
      <div className="login-intro-content">
        <div className="login-intro-tag">
          <span className="login-tag-dot" />
          Gestão financeira inteligente
        </div>

        <h1 className="login-intro-title">
          Tenha o controle
          <br className="desktop-break" />

          {" "}das suas{" "}

          <span className="login-typed-text">
            <TypedText />
          </span>
        </h1>

        <p className="login-intro-description">
          Organize seus gastos, acompanhe seus
          pagamentos e tenha uma visão mais clara
          do seu dinheiro.
        </p>
      </div>

      <FinancialPreview />
    </section>
  );
}

// ============================================
// RODAPÉ
// ============================================

function LoginPageFooter() {
  return (
    <footer className="login-page-footer">
      <span>
        © {new Date().getFullYear()} Finity.
        Todos os direitos reservados.
      </span>

      <span className="login-footer-slogan">
        Simplificando sua gestão financeira.
      </span>
    </footer>
  );
}

// ============================================
// PÁGINA PRINCIPAL
// ============================================

export default function LoginPage() {
  const navigate = useNavigate();

  async function handleLogin(credentials) {
    await signIn(credentials);

    navigate("/dashboard", {
      replace: true,
    });
  }

  return (
    <main className="login-page">
      <AuroraBackground />

      <div className="login-shell">
        <header className="login-page-header">
          <BrandLogo size="large" />
        </header>

        <div className="login-page-content">
          <LoginIntro />

          <div className="login-form-container">
            <LoginForm onLogin={handleLogin} />
          </div>
        </div>

        <LoginPageFooter />
      </div>
    </main>
  );
}