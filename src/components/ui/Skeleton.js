import "../../styles/skeleton.css";

// ============================================
// FORMATOS DISPONÍVEIS
// ============================================

const VARIANTS = {
  text: "skeleton-text",
  rectangular: "skeleton-rectangular",
  rounded: "skeleton-rounded",
  circular: "skeleton-circular",
};

// ============================================
// COMPONENTE REUTILIZÁVEL
// ============================================

export default function Skeleton({
  variant = "text",
  width,
  height,
  className = "",
  animated = true,
}) {
  const variantClass =
    VARIANTS[variant] ?? VARIANTS.text;

  const classes = [
    "finity-skeleton",
    variantClass,
    animated ? "animate-shimmer" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span
      className={classes}
      style={{
        width,
        height,
      }}
      aria-hidden="true"
    />
  );
}