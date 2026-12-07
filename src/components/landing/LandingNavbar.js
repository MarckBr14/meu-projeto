
import {
  useEffect,
  useRef,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  ArrowUpRight,
  Menu,
  X,
} from "lucide-react";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "motion/react";

import logo from "../../assets/brand/finity-logo-transparent.png";

import "../../styles/landing/navbar.css";

// ============================================
// LINKS DE NAVEGAÇÃO
// ============================================

const NAVIGATION_LINKS = [
  {
    label: "Produto",
    href: "#produto",
  },
  {
    label: "Recursos",
    href: "#recursos",
  },
  {
    label: "Ecossistema",
    href: "#ecossistema",
  },
];

// ============================================
// CONFIGURAÇÃO DAS ANIMAÇÕES
// ============================================

const EASE = [0.22, 1, 0.36, 1];

// ============================================
// IDENTIDADE VISUAL
// ============================================

function NavbarBrand({ onClick }) {
  return (
    <a
      href="#inicio"
      className="fusion-navbar-brand"
      aria-label="Finity, início"
      onClick={onClick}
    >
      <span className="fusion-navbar-logo">
        <img
          src={logo}
          alt=""
          aria-hidden="true"
        />
      </span>

      <span className="fusion-navbar-brand-name">
        finity<span>.</span>
      </span>
    </a>
  );
}

// ============================================
// NAVEGAÇÃO DESKTOP
// ============================================

function DesktopNavigation() {
  return (
    <nav
      className="fusion-navbar-navigation"
      aria-label="Navegação principal"
    >
      {NAVIGATION_LINKS.map((item) => (
        <a
          key={item.href}
          href={item.href}
          className="fusion-navbar-link"
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}

// ============================================
// BOTÃO DE ACESSO
// ============================================

function NavbarAccessButton({ onClick }) {
  return (
    <Link
      to="/login"
      className="
        fusion-button
        fusion-button-primary
        fusion-navbar-access
      "
      onClick={onClick}
    >
      Entrar

      <ArrowUpRight
        size={16}
        strokeWidth={2}
        aria-hidden="true"
      />
    </Link>
  );
}

// ============================================
// MENU MOBILE
// ============================================

function MobileNavigation({
  open,
  onClose,
  reducedMotion,
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.nav
          id="fusion-mobile-navigation"
          className="fusion-mobile-navigation"
          aria-label="Navegação mobile"
          initial={{
            opacity: 0,
            y: reducedMotion ? 0 : -12,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          exit={{
            opacity: 0,
            y: reducedMotion ? 0 : -8,
          }}
          transition={{
            duration: reducedMotion ? 0 : 0.25,
            ease: EASE,
          }}
        >
          <div className="fusion-mobile-links">
            {NAVIGATION_LINKS.map((item, index) => (
              <motion.a
                key={item.href}
                href={item.href}
                className="fusion-mobile-link"
                onClick={onClose}
                initial={{
                  opacity: 0,
                  x: reducedMotion ? 0 : -8,
                }}
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                transition={{
                  duration: reducedMotion ? 0 : 0.3,
                  delay: reducedMotion
                    ? 0
                    : index * 0.05,
                }}
              >
                {item.label}

                <ArrowUpRight
                  size={18}
                  aria-hidden="true"
                />
              </motion.a>
            ))}
          </div>

          <div className="fusion-mobile-footer">
            <NavbarAccessButton onClick={onClose} />
          </div>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export default function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);

  const navbarRef = useRef(null);

  const menuButtonRef = useRef(null);

  const reducedMotion = useReducedMotion();

  // Identifica a posição da página.
  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 32);
    }

    handleScroll();

    window.addEventListener(
      "scroll",
      handleScroll,
      { passive: true }
    );

    return () => {
      window.removeEventListener(
        "scroll",
        handleScroll
      );
    };
  }, []);

  // Fecha o menu ao retornar para desktop.
  useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(min-width: 769px)"
    );

    function handleResize(event) {
      if (event.matches) {
        setMenuOpen(false);
      }
    }

    mediaQuery.addEventListener(
      "change",
      handleResize
    );

    return () => {
      mediaQuery.removeEventListener(
        "change",
        handleResize
      );
    };
  }, []);

  // Fecha o menu com Escape ou clique externo.
  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    function handlePointerDown(event) {
      if (
        navbarRef.current &&
        !navbarRef.current.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    }

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    document.addEventListener(
      "pointerdown",
      handlePointerDown
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );

      document.removeEventListener(
        "pointerdown",
        handlePointerDown
      );
    };
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
  }

  const navbarClassName = [
    "fusion-navbar",
    scrolled ? "is-scrolled" : "",
    menuOpen ? "is-menu-open" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <motion.header
      ref={navbarRef}
      className={navbarClassName}
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: -24,
            }
      }
      animate={{
        opacity: 1,
        y: 0,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.7,
        ease: EASE,
      }}
    >
      <div className="fusion-navbar-shell">
        <NavbarBrand onClick={closeMenu} />

        <DesktopNavigation />

        <div className="fusion-navbar-actions">
          <NavbarAccessButton />
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          className="fusion-navbar-toggle"
          aria-label={
            menuOpen
              ? "Fechar menu"
              : "Abrir menu"
          }
          aria-expanded={menuOpen}
          aria-controls={
            menuOpen
              ? "fusion-mobile-navigation"
              : undefined
          }
          onClick={() =>
            setMenuOpen((previous) => !previous)
          }
        >
          {menuOpen ? (
            <X size={23} aria-hidden="true" />
          ) : (
            <Menu size={23} aria-hidden="true" />
          )}
        </button>
      </div>

      <MobileNavigation
        open={menuOpen}
        onClose={closeMenu}
        reducedMotion={reducedMotion}
      />
    </motion.header>
  );
}
