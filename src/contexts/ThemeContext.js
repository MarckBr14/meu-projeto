
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

// ============================================
// CONSTANTES
// ============================================

export const THEMES = Object.freeze({
  LIGHT: "light",
  DARK: "dark",
  SYSTEM: "system",
});

const DEFAULT_THEME = THEMES.LIGHT;

const STORAGE_KEY = "finity.theme";

const SYSTEM_THEME_QUERY =
  "(prefers-color-scheme: dark)";

const VALID_THEMES = Object.values(THEMES);

// ============================================
// CONTEXTO
// ============================================

const ThemeContext = createContext(null);

// ============================================
// FUNÇÕES AUXILIARES
// ============================================

function isValidTheme(theme) {
  return VALID_THEMES.includes(theme);
}

function getStoredTheme() {
  if (typeof window === "undefined") {
    return DEFAULT_THEME;
  }

  try {
    const storedTheme =
      window.localStorage.getItem(STORAGE_KEY);

    return isValidTheme(storedTheme)
      ? storedTheme
      : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

function persistTheme(theme) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      theme
    );
  } catch {
    // O tema continua funcionando mesmo quando
    // o armazenamento local está indisponível.
  }
}

function getSystemTheme() {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return THEMES.LIGHT;
  }

  return window.matchMedia(SYSTEM_THEME_QUERY)
    .matches
    ? THEMES.DARK
    : THEMES.LIGHT;
}

function resolveTheme(theme, systemTheme) {
  return theme === THEMES.SYSTEM
    ? systemTheme
    : theme;
}

function applyTheme(theme) {
  if (typeof document === "undefined") {
    return;
  }

  const root = document.documentElement;

  root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
}

// ============================================
// THEME PROVIDER
// ============================================

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(
    getStoredTheme
  );

  const [systemTheme, setSystemTheme] = useState(
    getSystemTheme
  );

  // Tema efetivamente aplicado à interface.
  const resolvedTheme = resolveTheme(
    theme,
    systemTheme
  );

  const isDark = resolvedTheme === THEMES.DARK;

  // ==========================================
  // ALTERAÇÃO DO TEMA
  // ==========================================

  const setTheme = useCallback((nextTheme) => {
    if (!isValidTheme(nextTheme)) {
      return;
    }

    setThemeState(nextTheme);
  }, []);

  // ==========================================
  // APLICAÇÃO E PERSISTÊNCIA
  // ==========================================

  useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    persistTheme(theme);
  }, [theme]);

  // ==========================================
  // MONITORAMENTO DO TEMA DO SISTEMA
  // ==========================================

  useEffect(() => {
    if (
      typeof window.matchMedia !== "function"
    ) {
      return undefined;
    }

    const mediaQuery = window.matchMedia(
      SYSTEM_THEME_QUERY
    );

    function handleSystemThemeChange(event) {
      setSystemTheme(
        event.matches
          ? THEMES.DARK
          : THEMES.LIGHT
      );
    }

    handleSystemThemeChange(mediaQuery);

    mediaQuery.addEventListener(
      "change",
      handleSystemThemeChange
    );

    return () => {
      mediaQuery.removeEventListener(
        "change",
        handleSystemThemeChange
      );
    };
  }, []);

  // ==========================================
  // SINCRONIZAÇÃO ENTRE ABAS
  // ==========================================

  useEffect(() => {
    function handleStorageChange(event) {
      if (
        event.key !== STORAGE_KEY &&
        event.key !== null
      ) {
        return;
      }

      setThemeState(getStoredTheme());
    }

    window.addEventListener(
      "storage",
      handleStorageChange
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleStorageChange
      );
    };
  }, []);

  // ==========================================
  // VALORES DISPONÍVEIS NO CONTEXTO
  // ==========================================

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      systemTheme,
      isDark,
      setTheme,
    }),
    [
      theme,
      resolvedTheme,
      systemTheme,
      isDark,
      setTheme,
    ]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// ============================================
// HOOK PERSONALIZADO
// ============================================

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      "useTheme deve ser utilizado dentro de um ThemeProvider."
    );
  }

  return context;
}
