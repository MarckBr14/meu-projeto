
import { useEffect, useRef, useId } from "react";
import { X } from "lucide-react";
import "../../styles/ui.css";

export default function Modal({
  open,
  title,
  description,
  children,
  footer,
  onClose,
  loading = false,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleClose() {
    if (!loading) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="finity-modal"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div className="finity-modal-container">
        <header className="finity-modal-header">
          <div>
            <h2 id={titleId}>{title}</h2>

            {description && (
              <p id={descriptionId}>{description}</p>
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

        <div className="finity-modal-body">
          {children}
        </div>

        {footer && (
          <footer className="finity-modal-footer">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  );
}
