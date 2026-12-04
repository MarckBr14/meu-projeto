import { useEffect, useRef } from "react";
import Typed from "typed.js";

// ============================================
// CONFIGURAÇÕES DA ANIMAÇÃO
// ============================================

const TYPED_WORDS = [
  "finanças.",
  "contas.",
  "despesas.",
];

const TYPED_OPTIONS = {
  strings: TYPED_WORDS,
  typeSpeed: 85,
  backSpeed: 45,
  backDelay: 2800,
  startDelay: 500,
  smartBackspace: true,
  loop: true,
  showCursor: false,
  autoInsertCss: false,
};

// ============================================
// COMPONENTE
// ============================================

export default function TypedText() {
  const typedElement = useRef(null);

  useEffect(() => {
    const element = typedElement.current;

    if (!element) {
      return;
    }

    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    let typingEffect = null;

    function configureAnimation() {
      typingEffect?.destroy();
      typingEffect = null;

      element.textContent = "";

      if (motionPreference.matches) {
        element.textContent = TYPED_WORDS[0];
        return;
      }

      typingEffect = new Typed(
        element,
        TYPED_OPTIONS
      );
    }

    configureAnimation();

    motionPreference.addEventListener(
      "change",
      configureAnimation
    );

    return () => {
      typingEffect?.destroy();

      motionPreference.removeEventListener(
        "change",
        configureAnimation
      );
    };
  }, []);

  return (
    <span className="typed-text-container">
      <span className="login-sr-only">
        finanças.
      </span>

      <span
        className="typed-text-visual"
        aria-hidden="true"
      >
        <span
          ref={typedElement}
          className="login-typed-word"
        />

        <span className="login-typed-cursor">
          |
        </span>
      </span>
    </span>
  );
}