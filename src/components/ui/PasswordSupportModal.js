import {
  KeyRound,
  LockKeyhole,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

import Modal from "./Modal";
import "../../styles/password-support.css";

// ============================================
// CONFIGURAÇÕES DO MODAL
// ============================================

const SUPPORT_MODES = {
  recovery: {
    icon: KeyRound,
    title: "Esqueceu sua senha?",
    subtitle: "Recupere o acesso à sua conta.",
    description:
      "Entre em contato com o administrador da sua organização para receber orientações sobre a recuperação do seu acesso.",
    buttonLabel: "Voltar ao login",
  },

  change: {
    icon: LockKeyhole,
    title: "Segurança da sua conta",
    subtitle: "Proteja suas credenciais de acesso.",
    description:
      "A alteração de senha ainda não está disponível diretamente pela plataforma. Caso precise atualizar suas credenciais, entre em contato com o administrador da sua organização.",
    buttonLabel: "Entendi",
  },
};

// ============================================
// IDENTIDADE VISUAL
// ============================================

function SecurityBrand({ icon: Icon }) {
  return (
    <div
      className="password-support-brand"
      aria-hidden="true"
    >
      <div className="password-support-decoration">
        <span />
        <span />
        <span />
      </div>

      <div className="password-support-signature">
        <strong>finity.</strong>
        <span>SECURITY</span>
      </div>

      <div className="password-support-symbol">
        <Icon
          size={32}
          strokeWidth={1.7}
        />
      </div>
    </div>
  );
}

// ============================================
// ORIENTAÇÃO DE SEGURANÇA
// ============================================

function SecurityNotice() {
  return (
    <div className="password-support-notice">
      <div className="password-support-notice-icon">
        <ShieldCheck
          size={21}
          aria-hidden="true"
        />
      </div>

      <div className="password-support-notice-content">
        <strong>Segurança em primeiro lugar</strong>

        <p>
          Nunca compartilhe sua senha com outras
          pessoas, inclusive administradores.
        </p>
      </div>
    </div>
  );
}

// ============================================
// CONTEÚDO DO MODAL
// ============================================

function PasswordSupportContent({ config }) {
  return (
    <div className="password-support-content">
      <SecurityBrand icon={config.icon} />

      <div className="password-support-message animate-slide-up">
        <h3>{config.subtitle}</h3>

        <p>{config.description}</p>
      </div>

      <SecurityNotice />
    </div>
  );
}

// ============================================
// AÇÕES DO MODAL
// ============================================

function PasswordSupportActions({
  label,
  onClose,
}) {
  return (
    <div className="password-support-actions">
      <button
        type="button"
        className="password-support-button"
        onClick={onClose}
      >
        <span>{label}</span>

        <ArrowRight
          size={17}
          aria-hidden="true"
        />
      </button>
    </div>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function PasswordSupportModal({
  open = false,
  mode = "recovery",
  onClose,
}) {
  const config =
    SUPPORT_MODES[mode] ||
    SUPPORT_MODES.recovery;

  return (
    <Modal
      open={open}
      title={config.title}
      onClose={onClose}
      footer={
        <PasswordSupportActions
          label={config.buttonLabel}
          onClose={onClose}
        />
      }
    >
      <PasswordSupportContent config={config} />
    </Modal>
  );
}