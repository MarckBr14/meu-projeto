
import {
  useEffect,
  useRef,
  useId,
} from "react";

import { X } from "lucide-react";

import "../../styles/ui.css";

// ============================================
// CONFIGURAÇÕES
// ============================================

const MODAL_SIZES = {
  small: "finity-modal-small",
  medium: "finity-modal-medium",
  large: "finity-modal-large",
  "extra-large": "finity-modal-extra-large",
};

// ============================================
// COMPONENTE MODAL
// ============================================

export default function Modal({
  open,
  title,
  description,
  children,
  footer,
  onClose,
  loading = false,
  size = "medium",
  fixedLayout = false,
  className = "",
}) {
  const dialogRef = useRef(null);

  const titleId = useId();
  const descriptionId = useId();

  // ==========================================
  // CLASSES DO MODAL
  // ==========================================

  const modalClassName = [
    "finity-modal",
    MODAL_SIZES[size] || MODAL_SIZES.medium,
    fixedLayout && "finity-modal-fixed-layout",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  // ==========================================
  // CONTROLE DE ABERTURA
  // ==========================================

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // ==========================================
  // EVENTOS
  // ==========================================

  function handleClose() {
    if (loading) {
      return;
    }

    onClose?.();
  }

  function handleCancel(event) {
    event.preventDefault();

    handleClose();
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      handleClose();
    }
  }

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <dialog
      ref={dialogRef}
      className={modalClassName}
      aria-labelledby={titleId}
      aria-describedby={
        description
          ? descriptionId
          : undefined
      }
      aria-busy={loading}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      <div className="finity-modal-container">

        {/* CABEÇALHO */}

        <header className="finity-modal-header">
          <div className="finity-modal-heading">
            <h2 id={titleId}>
              {title}
            </h2>

            {description && (
              <p id={descriptionId}>
                {description}
              </p>
            )}
          </div>

          <button
            type="button"
            className="finity-modal-close"
            onClick={handleClose}
            disabled={loading}
            aria-label="Fechar modal"
          >
            <X size={20} />
          </button>
        </header>

        {/* CONTEÚDO */}

        <div className="finity-modal-body">
          {children}
        </div>

        {/* RODAPÉ */}

        {footer && (
          <footer className="finity-modal-footer">
            {footer}
          </footer>
        )}

      </div>
    </dialog>
  );
}
