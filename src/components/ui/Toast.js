
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from "lucide-react";

import "../../styles/ui.css";

const toastTypes = {
  success: {
    icon: CheckCircle2,
    title: "Sucesso",
  },
  error: {
    icon: AlertCircle,
    title: "Erro",
  },
  warning: {
    icon: AlertTriangle,
    title: "Atenção",
  },
  info: {
    icon: Info,
    title: "Informação",
  },
};

export default function Toast({
  message,
  title,
  type = "success",
  duration = 4000,
  onClose,
}) {
  const [closing, setClosing] = useState(false);

  const config = toastTypes[type] || toastTypes.info;
  const Icon = config.icon;

  useEffect(() => {
    if (!message) return;

    setClosing(false);

    const timer = setTimeout(() => {
      setClosing(true);
    }, duration);

    return () => clearTimeout(timer);
  }, [message, duration]);

  useEffect(() => {
    if (!closing) return;

    const timer = setTimeout(() => {
      onClose();
    }, 250);

    return () => clearTimeout(timer);
  }, [closing, onClose]);

  if (!message) return null;

  return createPortal(
    <div
      className={`finity-toast ${type} ${
        closing ? "closing" : ""
      }`}
      style={{
        "--toast-duration": `${duration}ms`,
      }}
    >
      <div className="finity-toast-content">
        <div className="finity-toast-icon">
          <Icon size={20} strokeWidth={2} />
        </div>

        <div
          className="finity-toast-text"
          role={type === "error" ? "alert" : "status"}
        >
          <strong>{title || config.title}</strong>
          <p>{message}</p>
        </div>

        <button
          type="button"
          className="finity-toast-close"
          onClick={() => setClosing(true)}
          aria-label="Fechar notificação"
        >
          <X size={16} />
        </button>
      </div>

      <div className="finity-toast-progress">
        <div
          key={message}
          className="finity-toast-progress-bar"
        />
      </div>
    </div>,
    document.body
  );
}
