import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  LockKeyhole,
  Monitor,
} from "lucide-react";

import dashboardWeb from "../../assets/landing/dashboard-web.png";

// ============================================
// BARRA SUPERIOR DO NAVEGADOR
// ============================================

function BrowserToolbar() {
  return (
    <div className="fusion-browser-toolbar">
      <div
        className="fusion-browser-controls"
        aria-hidden="true"
      >
        <span />
        <span />
        <span />
      </div>

      <div className="fusion-browser-address">
        <LockKeyhole
          size={12}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span>myfinity.netlify.app</span>
      </div>

      <div className="fusion-browser-platform">
        <Monitor
          size={14}
          strokeWidth={1.8}
          aria-hidden="true"
        />

        <span>Web</span>
      </div>
    </div>
  );
}

// ============================================
// FINITY WEB PREVIEW
// ============================================

export default function WebPreview() {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className="fusion-web-preview"
      initial={
        reducedMotion
          ? false
          : {
              opacity: 0,
              y: 60,
              scale: 0.96,
            }
      }
      whileInView={{
        opacity: 1,
        y: 0,
        scale: 1,
      }}
      viewport={{
        once: true,
        amount: 0.15,
      }}
      transition={{
        duration: reducedMotion ? 0 : 1.2,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <div
        className="fusion-web-glow"
        aria-hidden="true"
      />

      <div className="fusion-browser-frame">
        <BrowserToolbar />

        <div className="fusion-browser-screen">
          <img
            src={dashboardWeb}
            alt="Dashboard do Finity Web com indicadores financeiros, fluxo de caixa e despesas por categoria."
            className="fusion-web-image"
            decoding="async"
            draggable={false}
          />
        </div>

        <div
          className="fusion-browser-reflection"
          aria-hidden="true"
        />
      </div>
    </motion.div>
  );
}