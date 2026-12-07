
import { useEffect } from "react";
import Lenis from "lenis";

import "lenis/dist/lenis.css";

// ============================================
// FINITY FUSION — SMOOTH SCROLL
// ============================================

const SCROLL_CONFIG = {
  duration: 1.8,
  smoothWheel: true,
  wheelMultiplier: 0.9,
  touchMultiplier: 1,
  syncTouch: false,
  autoRaf: true,

  easing: (t) =>
    t < 0.5
      ? 4 * t * t * t
      : 1 - Math.pow(-2 * t + 2, 3) / 2,
};

// ============================================
// CONFIGURAÇÕES RESPONSIVAS
// ============================================

function getScrollOffset() {
  return window.innerWidth <= 768 ? -85 : -110;
}

// ============================================
// HOOK
// ============================================

export default function useSmoothScroll() {
  useEffect(() => {
    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    let lenis = null;

    // Inicializa a rolagem suave.
    function initialize() {
      if (lenis || motionPreference.matches) {
        return;
      }

      lenis = new Lenis(SCROLL_CONFIG);
    }

    // Remove a instância e suas animações.
    function destroy() {
      lenis?.destroy();
      lenis = null;
    }

    // Respeita as preferências de acessibilidade.
    function handleMotionPreference() {
      if (motionPreference.matches) {
        destroy();
      } else {
        initialize();
      }
    }

    // Controla a navegação entre as seções.
    function handleAnchorClick(event) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const anchor = event.target.closest('a[href^="#"]');

      if (!anchor || !anchor.closest(".fusion-landing")) {
        return;
      }

      const href = anchor.getAttribute("href");

      if (!href || href === "#") {
        return;
      }

      const target = document.getElementById(href.slice(1));

      if (!target || !lenis) {
        return;
      }

      event.preventDefault();

      lenis.scrollTo(target, {
        offset: getScrollOffset(),
        duration: SCROLL_CONFIG.duration,

        onComplete: () => {
          if (window.location.hash !== href) {
            window.history.pushState(null, "", href);
          }
        },
      });
    }

    initialize();

    document.addEventListener("click", handleAnchorClick);

    motionPreference.addEventListener(
      "change",
      handleMotionPreference
    );

    // Limpeza ao sair da Landing Page.
    return () => {
      document.removeEventListener(
        "click",
        handleAnchorClick
      );

      motionPreference.removeEventListener(
        "change",
        handleMotionPreference
      );

      destroy();
    };
  }, []);
}
