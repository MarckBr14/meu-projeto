import logo from "../../assets/brand/finity-logo-transparent.png";

import "../../styles/brand.css";

// ============================================
// IDENTIDADE VISUAL DO FINITY
// ============================================

export default function BrandLogo({
  size = "medium",
  showName = true,
  showSubtitle = false,
}) {
  return (
    <div className={`finity-brand finity-brand--${size}`}>
      <div className="finity-brand-symbol">
        <img
          src={logo}
          alt={showName ? "" : "Finity"}
          draggable={false}
        />
      </div>

      {showName && (
        <div className="finity-brand-content">
          <span className="finity-brand-name">
            finity<span>.</span>
          </span>

          {showSubtitle && (
            <span className="finity-brand-subtitle">
              Gestão financeira
            </span>
          )}
        </div>
      )}
    </div>
  );
}