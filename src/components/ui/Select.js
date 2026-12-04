import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import {
  ChevronDown,
  Check,
} from "lucide-react";

import "../../styles/select.css";

// ============================================
// FINITY — SELECT
// ============================================

export default function Select({
  label,
  value,
  options = [],
  onChange,
  placeholder = "Selecione uma opção",
  disabled = false,
  required = false,
  error,
  name,
  className = "",
}) {
  const id = useId();

  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const isOpen = open && !disabled;

  const selectedIndex = options.findIndex(
    (option) => option.value === value
  );

  const selectedOption = options[selectedIndex];

  const triggerId = `${id}-trigger`;
  const labelId = `${id}-label`;
  const listId = `${id}-list`;
  const errorId = `${id}-error`;

  // ==========================================
  // FECHAMENTO AO CLICAR FORA
  // ==========================================

  useEffect(() => {
    if (!isOpen) return;

    function handleOutsideClick(event) {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );
    };
  }, [isOpen]);

  // ==========================================
  // VISIBILIDADE DA OPÇÃO ATIVA
  // ==========================================

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;

    optionRefs.current[activeIndex]?.scrollIntoView({
      block: "nearest",
    });
  }, [isOpen, activeIndex]);

  useEffect(() => {
    if (disabled) {
      setOpen(false);
    }
  }, [disabled]);

  // ==========================================
  // FUNÇÕES AUXILIARES
  // ==========================================

  function findEnabledIndex(start, direction) {
    for (
      let index = start;
      index >= 0 && index < options.length;
      index += direction
    ) {
      if (!options[index].disabled) {
        return index;
      }
    }

    return -1;
  }

  function openMenu(direction = 1) {
    if (disabled) return;

    const hasEnabledSelection =
      selectedIndex >= 0 &&
      !selectedOption?.disabled;

    const initialIndex = hasEnabledSelection
      ? selectedIndex
      : findEnabledIndex(
          direction === 1
            ? 0
            : options.length - 1,
          direction
        );

    setActiveIndex(initialIndex);
    setOpen(true);
  }

  function closeMenu(restoreFocus = false) {
    setOpen(false);
    setActiveIndex(-1);

    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }

  function toggleMenu() {
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  }

  // ==========================================
  // SELEÇÃO
  // ==========================================

  function selectOption(index) {
    const option = options[index];

    if (!option || option.disabled || disabled) {
      return;
    }

    onChange?.(option.value);

    closeMenu(true);
  }

  // ==========================================
  // NAVEGAÇÃO PELO TECLADO
  // ==========================================

  function moveActiveOption(direction) {
    const start =
      activeIndex < 0
        ? direction === 1
          ? 0
          : options.length - 1
        : activeIndex + direction;

    const nextIndex = findEnabledIndex(
      start,
      direction
    );

    if (nextIndex >= 0) {
      setActiveIndex(nextIndex);
    }
  }

  function handleKeyDown(event) {
    if (disabled) return;

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();

        if (!isOpen) {
          openMenu(1);
        } else {
          moveActiveOption(1);
        }

        break;

      case "ArrowUp":
        event.preventDefault();

        if (!isOpen) {
          openMenu(-1);
        } else {
          moveActiveOption(-1);
        }

        break;

      case "Enter":
      case " ":
        event.preventDefault();

        if (!isOpen) {
          openMenu();
        } else if (activeIndex >= 0) {
          selectOption(activeIndex);
        }

        break;

      case "Escape":
        if (isOpen) {
          event.preventDefault();
          event.stopPropagation();

          closeMenu(true);
        }

        break;

      case "Tab":
        closeMenu();
        break;

      case "Home":
        if (isOpen) {
          event.preventDefault();

          setActiveIndex(
            findEnabledIndex(0, 1)
          );
        }

        break;

      case "End":
        if (isOpen) {
          event.preventDefault();

          setActiveIndex(
            findEnabledIndex(
              options.length - 1,
              -1
            )
          );
        }

        break;

      default:
        break;
    }
  }

  // ==========================================
  // CLASSES VISUAIS
  // ==========================================

  const rootClasses = [
    "finity-select",
    isOpen ? "is-open" : "",
    disabled ? "is-disabled" : "",
    error ? "has-error" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  // ==========================================
  // RENDERIZAÇÃO
  // ==========================================

  return (
    <div
      ref={rootRef}
      className={rootClasses}
      onBlur={(event) => {
        if (
          !event.currentTarget.contains(
            event.relatedTarget
          )
        ) {
          closeMenu();
        }
      }}
    >
      {/* Label */}

      {label && (
        <label
          id={labelId}
          htmlFor={triggerId}
          className="finity-select-label"
        >
          {label}

          {required && (
            <span
              className="finity-select-required"
              aria-hidden="true"
            >
              *
            </span>
          )}
        </label>
      )}

      <div className="finity-select-control">

        {/* Campo principal */}

        <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          role="combobox"
          className="finity-select-trigger"
          disabled={disabled}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls={isOpen ? listId : undefined}
          aria-labelledby={
            label ? labelId : undefined
          }
          aria-label={
            label ? undefined : placeholder
          }
          aria-required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? errorId : undefined
          }
          aria-activedescendant={
            isOpen &&
            activeIndex >= 0 &&
            options[activeIndex]
              ? `${id}-option-${activeIndex}`
              : undefined
          }
          onClick={toggleMenu}
          onKeyDown={handleKeyDown}
        >
          <span
            className={[
              "finity-select-value",
              !selectedOption
                ? "is-placeholder"
                : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {selectedOption
              ? selectedOption.label
              : placeholder}
          </span>

          <ChevronDown
            size={17}
            strokeWidth={1.8}
            className="finity-select-chevron"
            aria-hidden="true"
          />
        </button>

        {/* Menu de opções */}

        {isOpen && (
          <ul
            id={listId}
            role="listbox"
            className="finity-select-menu"
            aria-labelledby={
              label ? labelId : undefined
            }
            aria-label={
              label ? undefined : placeholder
            }
          >
            {options.length === 0 ? (
              <li
                role="presentation"
                className="finity-select-empty"
              >
                Nenhuma opção disponível
              </li>
            ) : (
              options.map((option, index) => {
                const isSelected =
                  option.value === value;

                const isActive =
                  index === activeIndex;

                const optionClasses = [
                  "finity-select-option",
                  isSelected ? "is-selected" : "",
                  isActive ? "is-active" : "",
                  option.disabled
                    ? "is-disabled"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <li
                    key={option.value}
                    id={`${id}-option-${index}`}
                    ref={(element) => {
                      optionRefs.current[index] =
                        element;
                    }}
                    role="option"
                    className={optionClasses}
                    aria-selected={isSelected}
                    aria-disabled={
                      Boolean(option.disabled)
                    }
                    onPointerMove={() => {
                      if (!option.disabled) {
                        setActiveIndex(index);
                      }
                    }}
                    onMouseDown={(event) => {
                      event.preventDefault();
                    }}
                    onClick={() => {
                      selectOption(index);
                    }}
                  >
                    <span className="finity-select-option-label">
                      {option.label}
                    </span>

                    {isSelected && (
                      <Check
                        size={16}
                        strokeWidth={2}
                        className="finity-select-check"
                        aria-hidden="true"
                      />
                    )}
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>

      {/* Compatibilidade com FormData */}

      {name && (
        <input
          type="hidden"
          name={name}
          value={value ?? ""}
          disabled={disabled}
        />
      )}

      {/* Mensagem de validação */}

      {error && (
        <span
          id={errorId}
          className="finity-select-error"
          role="alert"
        >
          {error}
        </span>
      )}
    </div>
  );
}